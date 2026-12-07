// Lab 10 — One counter, sixty frames (code + phone + frame timeline, 2D).
// Refresh starts a slow job. On the main thread it blocks drawing (red frames, frozen spinner) and, if the user
// taps and stays blocked for 5 s, Android shows the ANR dialog. In the background the frames stay green.
// Leaving the screen mid-job shows the difference between viewModelScope (cancelled) and a raw thread (leaks).
import { createSvgStage } from '../core/stage2d.js';
import { phone, codeLabLayout } from '../core/phone2d.js';
import { missionList } from '../core/chart2d.js';
import { setCode } from '../ui/code.js';
import { esc, fmt } from '../ui/format.js';

const COL_MS = 100;   // the timeline draws one column per 100 ms (about 6 frames at 60 Hz)

/** Pure model of one Refresh run, advanced by simulated milliseconds (testable in Node). */
export function createRun(D, { mode, scope, dur }) {
  const r = { mode, scope, dur, t: 0, tapAt: null, taps: 0, handled: 0, anrAt: null, anrOpen: false, closed: false,
    left: false, cancelled: false, finished: false, leaked: false, cols: [], events: [] };
  const blocked = () => r.mode === 'main' && !r.closed && !r.finished;
  const windowMs = Math.max(D.windowMs, dur);
  return {
    r, blocked, windowMs,
    /** Advance time; returns a list of things that happened. */
    step(dt) {
      const out = [];
      const t1 = Math.min(windowMs, r.t + dt);
      while (r.cols.length * COL_MS < t1 && r.cols.length < windowMs / COL_MS) {
        const c0 = r.cols.length * COL_MS;
        const busy = r.mode === 'main' && !r.closed && c0 < r.dur;
        r.cols.push(r.closed ? 'off' : busy ? 'miss' : 'ok');
      }
      r.t = t1;
      if (!r.finished && !r.cancelled && !r.closed && r.t >= r.dur) {
        r.finished = true;
        out.push('finished');
        if (r.mode === 'main' && r.taps > r.handled) { r.handled = r.taps; out.push('tapsHandled'); }
        if (r.left && r.scope === 'raw') { r.leaked = true; out.push('leaked'); }
      }
      if (blocked() && r.tapAt != null && r.anrAt == null && r.t - r.tapAt >= D.anrMs) { r.anrAt = r.t; r.anrOpen = true; out.push('anr'); }
      if (r.t >= windowMs && (r.finished || r.cancelled || r.closed)) out.push('end');
      return out;
    },
    tap() {
      r.taps += 1;
      if (blocked()) { if (r.tapAt == null) r.tapAt = r.t; return 'queued'; }
      r.handled += 1; return 'handled';
    },
    leave() {
      r.left = true;
      if (r.scope === 'vm' && !r.finished) { r.cancelled = true; return 'cancelled'; }
      return r.finished ? 'idle' : 'running';
    },
    closeApp() { r.closed = true; r.anrOpen = false; },
    wait() { r.anrOpen = false; },
  };
}

/** A system dialog sized for a small drawn phone (title may be several short lines). */
function sysDialog(S, P, { title, body = [], buttons = [] }) {
  S.clear(P.overlay);
  const col = (t) => S.color(t);
  const { x, y, W, H } = P.frame;
  S.el('rect', { x: x + 12, y: y + 12, width: W - 24, height: H - 24, rx: 16, style: 'fill:rgba(0,0,0,.45)' }, P.overlay);
  const dw = Math.min(W - 36, 240), dh = 26 + title.length * 18 + body.length * 16 + buttons.length * 32 + 8;
  const dx = x + (W - dw) / 2, dy = y + (H - dh) / 2;
  S.el('rect', { x: dx, y: dy, width: dw, height: dh, rx: 12, style: `fill:${col('surface')}` }, P.overlay);
  title.forEach((t, i) => S.el('text', { x: dx + 12, y: dy + 24 + i * 18, style: `font-size:13px;font-weight:600;fill:${col('ink')}`, text: t }, P.overlay));
  body.forEach((t, i) => S.el('text', { x: dx + 12, y: dy + 26 + title.length * 18 + i * 16, style: `font-size:11px;fill:${col('ink-2')}`, text: t }, P.overlay));
  buttons.forEach((b, i) => {
    const g = S.el('g', {}, P.overlay);
    if (b.id) g.dataset.id = b.id;
    const by = dy + 18 + title.length * 18 + body.length * 16 + i * 32;
    S.el('rect', { x: dx + 8, y: by, width: dw - 16, height: 26, rx: 7, style: `fill:${col('bg-2')}` }, g);
    S.el('text', { x: dx + 20, y: by + 17, style: `font-size:12px;font-weight:600;fill:${col('accent')}`, text: b.label }, g);
    S.pick(g, () => { S.clear(P.overlay); b.fn?.(); });
  });
}

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const L = codeLabLayout(canvas);
  canvas.style.gridTemplateColumns = 'minmax(0, 1fr) minmax(0, 1fr)';
  const S = createSvgStage(L.stage, { width: 400, height: 624 });
  const col = (t) => S.color(t);
  const opt = { mode: 'main', scope: 'raw', heavy: false };
  let R = null, screen = 'app', hl = '', timer = 0, last = 0, angle = 0, totals = false;

  // ── code column
  L.code.innerHTML = '<div id="mtCode"></div><p class="cl-label">Logcat</p><div class="log" id="mtLog" aria-live="polite"></div>';
  const codeEl = L.code.querySelector('#mtCode'), logEl = L.code.querySelector('#mtLog');
  const lines = [];
  const stamp = () => (R ? `${(R.r.t / 1000).toFixed(1)}s ` : '');
  const log = (cls, t) => { lines.push(`<div class="${cls}">${esc(stamp() + t)}</div>`); logEl.innerHTML = lines.slice(-12).join(''); logEl.scrollTop = logEl.scrollHeight; };

  function snippet() {
    const m = (k) => (hl === k ? '>> ' : '');
    if (opt.mode === 'main') return {
      kotlin: `class MarketViewModel(private val repo: ItemRepository) : ViewModel() {
    fun refresh() {
        _state.update { it.copy(loading = true) }
>>         val totals = repo.recalculateMonth()   // the slow job, ON the main thread
        _state.update { it.copy(loading = false, totals = totals) }
    }
}`,
      java: `refreshButton.setOnClickListener(v -> {
    spinner.setVisibility(View.VISIBLE);
>>     Totals t = repo.recalculateMonth();     // the slow job, ON the main thread
    totalsView.setText(t.toString());
    spinner.setVisibility(View.GONE);
});`,
    };
    if (opt.scope === 'vm') return {
      kotlin: `class MarketViewModel(private val repo: ItemRepository) : ViewModel() {
    fun refresh() {
${m('run')}        viewModelScope.launch {                       // starts on Main
            _state.update { it.copy(loading = true) }
${m('run')}            val totals = withContext(Dispatchers.IO) {   // runs on a background thread
                repo.recalculateMonth()                  // the slow ${opt.heavy ? 6 : 3}-second job
            }
            _state.update { it.copy(loading = false, totals = totals) }   // back on Main
        }
    }
${m('cancel')}}   // leaving the screen for good cancels viewModelScope, and the job with it`,
      java: `public class MarketViewModel extends ViewModel {
${m('run')}    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private final MutableLiveData<Totals> totals = new MutableLiveData<>();
    private Future<?> job;

    public void refresh() {
${m('run')}        job = io.submit(() -> {
            Totals t = repo.recalculateMonth();     // slow, on a background thread
            totals.postValue(t);                    // postValue: safe from any thread
        });
    }
    @Override protected void onCleared() {
${m('cancel')}        if (job != null) job.cancel(true);         // stop work you no longer need
        io.shutdown();
    }
}`,
    };
    return {
      kotlin: `class MarketActivity : ComponentActivity() {
    fun refresh() {
${m('run')}        GlobalScope.launch(Dispatchers.IO) {        // background, but tied to nothing
            val totals = repo.recalculateMonth()
${m('cancel')}            withContext(Dispatchers.Main) { totalsText.value = totals }   // the screen may be gone
        }
    }
}`,
      java: `public class MarketActivity extends AppCompatActivity {
    void refresh() {
${m('run')}        new Thread(() -> {                          // background, but tied to nothing
            Totals t = repo.recalculateMonth();
${m('cancel')}            runOnUiThread(() -> totalsView.setText(t.toString()));   // the screen may be gone
        }).start();
    }
}`,
    };
  }

  // ── stage: phone (top), frame timeline (bottom)
  const P = phone(S, { cx: 200, cy: 174, height: 330, title: 'Pocket Market' });
  const spin = S.group(P.screen);
  const tl = S.group();

  function drawScreen() {
    P.clear();
    S.clear(spin);
    if (screen !== 'app') {
      P.setTitle('Launcher');
      P.rect(0, 0, P.w, P.h, { fill: 'bg-2', stroke: 'none', r: 0 });
      P.text(P.w / 2, P.h / 2 - 20, 'Home screen', { anchor: 'middle', size: 14, weight: 600, fill: 'muted' });
      P.text(P.w / 2, P.h / 2, screen === 'closed' ? 'app closed after ANR' : 'you left the screen', { anchor: 'middle', size: 12, fill: screen === 'closed' ? 'bad' : 'muted' });
      return;
    }
    P.setTitle('Pocket Market');
    const r = R?.r;
    const running = r && !r.finished && !r.cancelled && !r.closed;
    P.text(12, 22, 'Monthly price totals', { size: 13, weight: 600 });
    P.text(12, 40, totals ? 'Updated just now ✓' : 'Not calculated yet', { size: 12, fill: totals ? 'good' : 'muted' });
    P.button(12, 52, P.w - 24, 36, running ? 'Working…' : 'Refresh', running ? null : () => start(), { id: 'refresh', fill: running ? 'bg-2' : 'accent', ink: running ? 'muted' : 'accent-ink' });
    // spinner lives in its own group so the tick can turn it
    P.screen.appendChild(spin);
    if (running) {
      S.el('circle', { cx: P.w / 2, cy: 118, r: 14, style: `fill:none;stroke:${col('line')};stroke-width:4` }, spin);
      S.el('path', { d: `M ${P.w / 2} 104 A 14 14 0 0 1 ${P.w / 2 + 14} 118`, style: `fill:none;stroke:${col('accent')};stroke-width:4;stroke-linecap:round` }, spin);
      spin.dataset.cx = P.w / 2;
    }
    // the tap area
    const g = S.el('g', {}, P.screen);
    g.dataset.id = 'tap';
    P.rect(12, 146, P.w - 24, 78, { fill: 'phone-bar', stroke: 'line', parent: g });
    P.text(P.w / 2, 178, 'Tap me', { anchor: 'middle', size: 14, weight: 600, fill: 'accent', parent: g });
    const queued = r ? r.taps - r.handled : 0;
    P.text(P.w / 2, 200, queued ? `${queued} tap${queued > 1 ? 's' : ''} waiting…` : `taps handled: ${r ? r.handled : 0}`, { anchor: 'middle', size: 11, fill: queued ? 'warn' : 'muted', parent: g });
    S.pick(g, () => tap());
    if (r && r.anrOpen) sysDialog(S, P, {
      title: ['Pocket Market', 'isn’t responding'],
      buttons: [{ label: 'Close app', id: 'anr-close', fn: () => anrClose() }, { label: 'Wait', id: 'anr-wait', fn: () => anrWait() }],
    });
  }

  function drawTimeline() {
    S.clear(tl);
    const x0 = 34, x1 = 392, base = 552, top = 436, budgetY = base - 40;
    const winMs = R ? R.windowMs : D.windowMs;
    const n = winMs / COL_MS, cw = (x1 - x0) / n;
    S.el('text', { x: 8, y: 372, style: `font-size:14px;font-weight:600;fill:${col('ink')}`, text: 'Frames on the main thread' }, tl);
    S.el('text', { x: 8, y: 390, style: `font-size:11px;fill:${col('muted')}`, text: `each column = ${COL_MS} ms ≈ 6 frames · red = missed the ${D.frameMs} ms budget` }, tl);
    S.el('line', { x1: x0, x2: x1, y1: base, y2: base, style: `stroke:${col('ink-2')}` }, tl);
    S.el('line', { x1: x0, x2: x1, y1: budgetY, y2: budgetY, style: `stroke:${col('warn')};stroke-dasharray:4 3` }, tl);
    S.el('text', { x: x0 - 4, y: budgetY + 4, 'text-anchor': 'end', style: `font-size:10px;fill:${col('warn')}`, text: '16.7' }, tl);
    S.el('text', { x: x0 - 4, y: top + 8, 'text-anchor': 'end', style: `font-size:10px;fill:${col('muted')}`, text: 'ms' }, tl);
    for (let s = 0; s <= winMs / 1000; s++) {
      const x = x0 + (s * 1000 / COL_MS) * cw;
      S.el('line', { x1: x, x2: x, y1: base, y2: base + 4, style: `stroke:${col('ink-2')}` }, tl);
      S.el('text', { x, y: base + 16, 'text-anchor': 'middle', style: `font-size:10px;fill:${col('muted')}`, text: `${s} s` }, tl);
    }
    const r = R?.r;
    if (!r) { S.el('text', { x: (x0 + x1) / 2, y: (top + base) / 2, 'text-anchor': 'middle', style: `font-size:12px;fill:${col('muted')}`, text: 'Tap Refresh to start the clock' }, tl); return; }
    r.cols.forEach((c, i) => {
      if (c === 'off') return;
      const h = c === 'miss' ? base - top : 12 + ((i * 7) % 5) * 2;
      S.el('rect', { x: x0 + i * cw + 0.5, y: base - h, width: Math.max(1, cw - 1), height: h, style: `fill:${col(c === 'miss' ? 'bad' : 'good')}` }, tl);
    });
    // markers: job span, tap, ANR, leave
    const X = (ms) => x0 + (ms / COL_MS) * cw;
    S.el('rect', { x: X(0), y: base + 22, width: X(Math.min(r.dur, winMs)) - X(0), height: 6, rx: 3, style: `fill:${col(r.mode === 'main' ? 'bad' : 'accent')};opacity:.6` }, tl);
    S.el('text', { x: X(0), y: base + 42, style: `font-size:11px;fill:${col('ink-2')}`, text: `job: ${r.dur / 1000} s on ${r.mode === 'main' ? 'Main' : 'a background thread'}${r.cancelled ? ' (cancelled)' : ''}` }, tl);
    const mark = (ms, label, tone) => {
      S.el('line', { x1: X(ms), x2: X(ms), y1: top - 6, y2: base, style: `stroke:${col(tone)};stroke-width:1.5` }, tl);
      S.el('text', { x: X(ms) + 3, y: top - 8, style: `font-size:11px;font-weight:600;fill:${col(tone)}`, text: label }, tl);
    };
    if (r.tapAt != null) mark(r.tapAt, 'tap', 'ink');
    if (r.anrAt != null) mark(r.anrAt, 'ANR', 'bad');
    if (r.leftAt != null) mark(r.leftAt, 'left', 'accent');
    const miss = r.cols.filter((c) => c === 'miss').length * 6, ok = r.cols.filter((c) => c === 'ok').length * 6;
    S.el('text', { x: 8, y: 616, style: `font-size:12px;font-weight:600;fill:${col(miss ? 'bad' : 'good')}`, text: `≈ ${ok} frames on time · ≈ ${miss} missed` }, tl);
  }

  function render() {
    drawScreen(); drawTimeline();
    setCode(codeEl, snippet(), { compact: true });
    const r = R?.r, running = r && !r.finished && !r.cancelled && !r.closed;
    controls.querySelector('#refresh').disabled = running || screen !== 'app';
    controls.querySelector('#leave').disabled = !running || screen !== 'app' || opt.mode === 'main';
    controls.querySelector('#leave').title = opt.mode === 'main' && running ? 'The main thread is busy: even Back has to wait' : '';
    controls.querySelector('#reenter').disabled = screen === 'app';
    controls.querySelectorAll('[data-mode],[data-scope],[data-job]').forEach((b) => { b.disabled = !!running; });
  }

  // spinner: turns only while the main thread is free
  const offTick = S.tick((now) => {
    const dt = last ? now - last : 16; last = now;
    if (!R || !spin.firstChild) return;
    if (!R.blocked()) angle = (angle + dt * 0.4) % 360;
    spin.setAttribute('transform', `rotate(${angle} ${spin.dataset.cx || 0} 118)`);
  });

  function start() {
    if (R && !R.r.finished && !R.r.cancelled && !R.r.closed) return;
    R = createRun(D, { mode: opt.mode, scope: opt.scope, dur: opt.heavy ? 2 * D.jobMs : D.jobMs });
    totals = false; hl = 'run'; lines.length = 0;
    log('d', `D/MarketVM: refresh() on ${opt.mode === 'main' ? 'main' : opt.scope === 'vm' ? 'DefaultDispatcher-worker-1 / pool-1-thread-1' : 'Thread-7'}`);
    say(opt.mode === 'main' ? `The ${R.r.dur / 1000}-second job is running **on the main thread**. Watch the frames and the spinner.${opt.heavy ? ' **Tap the app now**, then wait.' : ' Tap the app while it runs.'}` : 'The job runs on a **background thread**. The main thread is free to draw and to handle taps.');
    clearInterval(timer);
    let prev = performance.now();
    timer = setInterval(() => {
      const now = performance.now(), dt = Math.min(200, now - prev); prev = now;
      for (const e of R.step(dt)) onEvent(e);
      render();
    }, 50);
    render();
  }

  function onEvent(e) {
    const r = R.r;
    if (e === 'finished') {
      if (r.mode === 'main') {
        log('w', `I/Choreographer: Skipped ${Math.round(r.dur / D.frameMs)} frames!  The application may be doing too much work on its main thread.`);
        if (screen === 'app') totals = true;
        say(`Done, but for **${r.dur / 1000} s nothing was drawn**: every frame missed its ${D.frameMs} ms budget and the spinner froze, because the thread that turns it was busy with the job.${r.anrAt != null ? '' : r.dur > D.jobMs ? ' Tap **straight after** Refresh to get the ANR.' : ' Now try the **6-s job** and tap at once.'}`);
      } else if (!r.left) {
        totals = true;
        log('d', 'D/MarketVM: totals posted to the main thread');
        const missed = r.cols.some((c) => c === 'miss');
        say(missed ? 'Done.' : `Done after ${r.dur / 1000} s, and **every frame was green**: the spinner kept turning and taps were handled at once. Only the result was posted back to Main.`);
        if (!missed) ms.done('smooth');
      }
    } else if (e === 'tapsHandled') {
      log('d', `D/Input: tap handled ${((r.dur - r.tapAt) / 1000).toFixed(1)} s late`);
    } else if (e === 'leaked') {
      log('w', 'W/MarketVM: result delivered to a destroyed screen — leaked');
      say('The raw thread **kept running** after you left and then tried to update a screen that no longer exists. It wasted battery and held on to the old screen (a leak). Switch to **viewModelScope** and leave again.');
    } else if (e === 'end') {
      clearInterval(timer);
    } else if (e === 'anr') {
      log('e', 'E/ActivityManager: ANR in com.pocketmarket (com.pocketmarket/.MarketActivity)');
      log('e', `E/ActivityManager: Reason: Input dispatching timed out (no response to a tap for ${D.anrMs / 1000} s)`);
      say(`**ANR.** You tapped at ${(r.tapAt / 1000).toFixed(1)} s and the main thread still hadn’t handled it ${D.anrMs / 1000} s later, so Android offers to **close the app**. Users see this, and Play Console counts it.`);
      ms.done('anr');
    }
  }

  function tap() {
    if (!R) { say('Tap handled at once: the main thread is idle. Press **Refresh** first.'); return; }
    const res = R.tap();
    if (res === 'queued') { log('d', 'D/Input: tap queued: the main thread is busy'); say(`Your tap is **waiting in the queue**. If it waits ${D.anrMs / 1000} s, Android shows “isn’t responding”.`); }
    else say(R.r.mode === 'bg' && !R.r.finished ? 'Tap handled **at once**, even while the job runs: the main thread is free.' : 'Tap handled.');
    render();
  }
  function anrClose() { R.closeApp(); screen = 'closed'; log('e', 'I/ActivityManager: Killing com.pocketmarket: user request after error'); say('The user chose **Close app**: the process was killed, with the job half done.'); render(); }
  function anrWait() { R.wait(); say('The user chose **Wait**. The job is still blocking the main thread.'); render(); }

  // ── controls
  controls.innerHTML = `
    <ul class="missions" id="ms"></ul>
    <div><p class="cl-label" style="margin:0 0 6px">Where does the job run?</p>
      <div class="toggle-row"><button class="chip-opt" data-mode="main" aria-pressed="true">run on Main</button><button class="chip-opt" data-mode="bg" aria-pressed="false">Executor (Java) / Dispatchers.IO (Kotlin)</button></div></div>
    <div><p class="cl-label" style="margin:0 0 6px">Background work is owned by…</p>
      <div class="toggle-row"><button class="chip-opt" data-scope="raw" aria-pressed="true">raw Thread / GlobalScope</button><button class="chip-opt" data-scope="vm" aria-pressed="false">viewModelScope / cancel in onCleared</button></div></div>
    <div><p class="cl-label" style="margin:0 0 6px">Job length</p>
      <div class="toggle-row"><button class="chip-opt" data-job="normal" aria-pressed="true">${D.jobMs / 1000} s</button><button class="chip-opt" data-job="heavy" aria-pressed="false">heavier job: ${2 * D.jobMs / 1000} s</button></div></div>
    <div class="toggle-row"><button class="btn chip" id="refresh">Refresh</button><button class="btn chip" id="leave">Leave the screen (Back)</button><button class="btn chip" id="reenter">Open the screen again</button></div>
    <div class="readout" id="read">Press **Refresh** (here or on the phone). Time runs at real speed: 1 s here is 1 s on the phone.</div>`;
  const read = controls.querySelector('#read');
  function say(h) { read.innerHTML = fmt(h); }
  const ms = missionList(controls.querySelector('#ms'), [
    { id: 'anr', text: 'Run the job **on Main**: frames go red and the spinner freezes. With the **6-s job**, tap the app at once and get the **ANR** dialog.' },
    { id: 'smooth', text: 'Move the job to the **background** and keep every frame green.' },
    { id: 'cancel', text: 'Start the background job and **leave the screen** half-way. Make the work get **cancelled**.' },
  ], () => ctx.complete('You keep the main thread free.'));

  const pick = (attr, v) => controls.querySelectorAll(`[${attr}]`).forEach((x) => x.setAttribute('aria-pressed', String(x.getAttribute(attr) === v)));
  controls.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
    opt.mode = b.dataset.mode; pick('data-mode', opt.mode); hl = 'run'; render();
    say(opt.mode === 'main' ? 'The job runs **on the main thread**, the same one that draws frames and handles taps.' : 'The job runs on a **background thread** (Java: an Executor; Kotlin: `withContext(Dispatchers.IO)`). Only the result comes back to Main.');
  }));
  controls.querySelectorAll('[data-scope]').forEach((b) => b.addEventListener('click', () => {
    opt.scope = b.dataset.scope; pick('data-scope', opt.scope); hl = 'cancel'; render();
    say(opt.scope === 'vm' ? 'The job belongs to the **ViewModel**: Kotlin `viewModelScope` is cancelled in `onCleared`; in Java you keep the `Future` and call `job.cancel(true)` there.' : 'A raw `Thread` or `GlobalScope` belongs to **nobody**: nothing stops it when the screen goes away.');
  }));
  controls.querySelectorAll('[data-job]').forEach((b) => b.addEventListener('click', () => {
    opt.heavy = b.dataset.job === 'heavy'; pick('data-job', b.dataset.job); render();
    say(opt.heavy ? `A ${2 * D.jobMs / 1000}-s job: long enough that a tap at the start waits more than ${D.anrMs / 1000} s.` : `The normal ${D.jobMs / 1000}-s job.`);
  }));
  controls.querySelector('#refresh').addEventListener('click', () => start());
  controls.querySelector('#leave').addEventListener('click', () => {
    const r = R.r;
    const res = R.leave();
    r.leftAt = r.t;
    screen = 'left'; hl = 'cancel';
    log('d', 'D/MarketActivity: onDestroy (finishing) · ViewModel.onCleared()');
    if (res === 'cancelled') {
      log('i', 'D/MarketVM: job cancelled');
      say('You left, the ViewModel was cleared, and **its scope cancelled the job**: no wasted work, nothing left pointing at the old screen. That is structured concurrency.');
      ms.done('cancel');
    } else say('You left the screen, but the raw thread **doesn’t know**. It keeps working… watch Logcat when it finishes.');
    render();
  });
  controls.querySelector('#reenter').addEventListener('click', () => {
    screen = 'app'; totals = false; say('The screen is open again. Press **Refresh** to run the job.'); render();
  });

  render();
  return { dispose() { clearInterval(timer); offTick(); S.dispose(); } };
}
