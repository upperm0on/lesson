// Lab 13 — A day in the life of a phone (2D, 24-hour timeline).
// Akua's day is drawn as lanes (screen, Wi-Fi, charger, the app's process, the system's batch windows).
// The student schedules the nightly price sync as a plain thread or with WorkManager + constraints,
// plays the day, and sees when the job runs, what it costs (mobile data, battery) and whether the
// notification reaches her, on a small phone beside the timeline.
import { createSvgStage } from '../core/stage2d.js';
import { phone } from '../core/phone2d.js';
import { missionList } from '../core/chart2d.js';
import { setCode } from '../ui/code.js';
import { esc, fmt } from '../ui/format.js';

const ENQUEUE_AT = 8;            // Akua opens Pocket Market at 07:00; the app schedules the sync at 08:00
const THREAD_AT = 23;            // the plain thread sleeps until 23:00

const inR = (ranges, t) => ranges.some(([a, b]) => t >= a && t < b);
export const hhmm = (h) => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

/**
 * Pure model: when does the sync run and what does it cost?
 * thread: lives in the app's process, so it dies when the process dies (swipedAt).
 * WorkManager: stored outside the process; eligible at the first moment every constraint holds;
 * if that moment falls while the phone lies idle at night, unplugged and screen off (Doze), the system runs
 * it in the next maintenance window instead of at once. On the charger there is no Doze, so it runs promptly.
 */
export function simulate({ mode, unmetered, charging }, d, step = 0.05) {
  if (mode === 'thread') return { runAt: null, plannedAt: THREAD_AT, diedAt: d.swipedAt };
  const ok = (t) => (!unmetered || inR(d.wifi, t)) && (!charging || inR(d.charging, t));
  let eligible = null;
  for (let t = ENQUEUE_AT; t < 24; t = Math.round((t + step) * 1000) / 1000) if (ok(t)) { eligible = t; break; }
  if (eligible == null) return { runAt: null, eligible: null };
  const idleNight = (t) => !inR(d.screenOn, t) && !inR(d.charging, t) && (t >= 21 || t < 7);   // Doze needs the phone unplugged
  let runAt = eligible, batched = false;
  if (idleNight(eligible)) {
    runAt = d.dozeWindows.find((w) => w >= eligible && ok(w)) ?? null;
    batched = true;
  }
  if (runAt == null) return { runAt: null, eligible };
  const onWifi = inR(d.wifi, runAt), onCharger = inR(d.charging, runAt);
  return { runAt, eligible, batched, onWifi, onCharger, mobileMb: onWifi ? 0 : d.mbPerSync };
}

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  // canvas: timeline + phone on top, code underneath
  canvas.innerHTML = '<div id="wlStage" style="position:absolute;left:0;right:0;top:0;height:60%"></div><div id="wlCode" style="position:absolute;left:0;right:0;bottom:0;height:40%;overflow:auto;padding:10px 14px;border-top:1px solid var(--line)"></div>';
  const stageHost = canvas.querySelector('#wlStage'), codeEl = canvas.querySelector('#wlCode');
  const S = createSvgStage(stageHost, { width: 700, height: 400 });
  const col = (t) => S.color(t);
  const st = { mode: 'thread', unmetered: false, charging: false, channel: false, focus: 'rules', played: null, playing: false };

  // ── timeline geometry
  const X0 = 100, X1 = 492, x = S.scale([0, 24], [X0, X1]);
  const LANES = [
    ['screen', 'Screen on', 'ink-2'], ['wifi', 'Wi-Fi', 'accent'], ['charge', 'Charging', 'good'],
    ['proc', 'App process', 'part-think'], ['doze', 'Batch windows', 'muted'], ['sync', 'Price sync', 'hot'],
  ];
  const laneY = (i) => 46 + i * 38;
  const base = S.group(), marks = S.group(), cursorG = S.group();
  S.el('text', { x: X0, y: 22, style: `font-size:14px;font-weight:600;fill:${col('ink')}`, text: 'Akua’s day' }, base);
  // night shading
  [[0, 7], [21, 24]].forEach(([a, b]) => S.el('rect', { x: x(a), y: 30, width: x(b) - x(a), height: 260, style: `fill:${col('bg-2')}` }, base));
  S.el('text', { x: x(3.5), y: 42, 'text-anchor': 'middle', style: `font-size:11px;fill:${col('muted')}`, text: 'night' }, base);
  S.el('text', { x: x(22.5), y: 42, 'text-anchor': 'middle', style: `font-size:11px;fill:${col('muted')}`, text: 'night' }, base);
  LANES.forEach(([, label], i) => {
    S.el('text', { x: X0 - 10, y: laneY(i) + 18, 'text-anchor': 'end', style: `font-size:12px;font-weight:600;fill:${col('ink-2')}`, text: label }, base);
    S.el('line', { x1: X0, x2: X1, y1: laneY(i) + 28, y2: laneY(i) + 28, style: `stroke:${col('line')};stroke-width:1` }, base);
  });
  const bars = (ranges, i, tok) => ranges.forEach(([a, b]) => S.el('rect', { x: x(a), y: laneY(i) + 6, width: x(b) - x(a), height: 18, rx: 5, style: `fill:${col(tok)};opacity:.85` }, base));
  bars(D.screenOn, 0, 'ink-2'); bars(D.wifi, 1, 'accent'); bars(D.charging, 2, 'good');
  // gaps in Wi-Fi = mobile data
  [[7.5, 17]].forEach(([a, b]) => { S.el('rect', { x: x(a), y: laneY(1) + 10, width: x(b) - x(a), height: 10, rx: 4, style: `fill:none;stroke:${col('bad')};stroke-dasharray:4 3` }, base); S.el('text', { x: x((a + b) / 2), y: laneY(1) + 19, 'text-anchor': 'middle', style: `font-size:10px;fill:${col('bad')}`, text: 'mobile data (paid bundle)' }, base); });
  // the app's own process: open at 07:00, swiped away at swipedAt
  S.el('rect', { x: x(7), y: laneY(3) + 6, width: x(D.swipedAt) - x(7), height: 18, rx: 5, style: `fill:${col('part-think')};opacity:.85` }, base);
  S.el('text', { x: x(D.swipedAt) + 4, y: laneY(3) + 20, style: `font-size:13px;font-weight:700;fill:${col('bad')}`, text: '✕' }, base);
  S.el('text', { x: x(D.swipedAt) + 18, y: laneY(3) + 19, style: `font-size:10px;fill:${col('bad')}`, text: `swiped away ${hhmm(D.swipedAt)}: process killed` }, base);
  S.el('line', { x1: x(ENQUEUE_AT), x2: x(ENQUEUE_AT), y1: laneY(3) + 2, y2: laneY(3) + 28, style: `stroke:${col('ink')};stroke-width:2` }, base);
  S.el('text', { x: x(ENQUEUE_AT), y: laneY(3) - 1, 'text-anchor': 'middle', style: `font-size:10px;fill:${col('ink-2')}`, text: 'job scheduled' }, base);
  D.dozeWindows.forEach((w) => S.el('rect', { x: x(w) - 3, y: laneY(4) + 8, width: 6, height: 14, rx: 2, style: `fill:${col('muted')}` }, base));
  // hour axis
  for (let h = 0; h <= 24; h += 3) {
    S.el('line', { x1: x(h), x2: x(h), y1: 290, y2: 296, style: `stroke:${col('ink-2')}` }, base);
    S.el('text', { x: x(h), y: 310, 'text-anchor': 'middle', style: `font-size:11px;fill:${col('muted')}`, text: hhmm(h) }, base);
  }
  S.el('line', { x1: X0, x2: X1, y1: 290, y2: 290, style: `stroke:${col('ink-2')};stroke-width:1.5` }, base);
  const summary = S.el('g', {}, base);

  // cursor
  const cur = S.el('line', { x1: X0, x2: X0, y1: 30, y2: 294, style: `stroke:${col('hot')};stroke-width:2;opacity:0` }, cursorG);
  const curT = S.el('text', { x: X0, y: 326, 'text-anchor': 'middle', style: `font-size:12px;font-weight:600;fill:${col('hot')};opacity:0`, text: '' }, cursorG);

  // ── small phone beside the timeline
  const P = phone(S, { cx: 600, cy: 184, height: 360, appBar: false, onLayout: () => drawPhone(phoneT) });
  const clockEl = [...P.root.querySelectorAll('text')].find((t) => t.textContent === '12:30');
  let phoneT = 0, notified = false, syncing = false;
  function drawPhone(t) {
    P.clear();
    const on = inR(D.screenOn, t);
    if (clockEl) clockEl.textContent = hhmm(t);
    P.statusRight.textContent = `${inR(D.wifi, t) ? 'Wi-Fi' : '4G'} ${inR(D.charging, t) ? '⚡' : '▮'}`;
    P.rect(0, 0, P.w, P.h, { fill: on ? 'phone-screen' : 'phone-body', stroke: 'none', r: 0 });
    P.text(P.w / 2, 70, hhmm(t), { anchor: 'middle', size: 30, weight: 600, fill: on ? 'ink' : 'muted' });
    P.text(P.w / 2, 92, on ? 'Akua is using the phone' : inR(D.charging, t) ? 'Screen off · charging' : 'Screen off', { anchor: 'middle', size: 10.5, fill: 'muted' });
    if (syncing) P.text(P.w / 2, P.h - 24, '↓ syncing prices…', { anchor: 'middle', size: 11, fill: 'accent' });
    if (notified) {
      P.rect(4, 110, P.w - 8, 62, { fill: 'surface', stroke: 'line', r: 12 });
      P.text(12, 130, 'Pocket Market · now', { size: 9.5, fill: 'muted' });
      P.text(12, 150, 'Today’s prices are ready', { size: 10.5, weight: 600 });
      P.text(12, 165, 'Tap to see them', { size: 10, fill: 'ink-2' });
    }
  }

  // ── code
  function snippet() {
    const hl = (k) => (st.focus === k ? '>> ' : '');
    if (st.mode === 'thread') {
      const dead = st.played?.mode === 'thread';
      return {
        kotlin: [
          '// started when Akua opens the app (08:00)',
          'thread {',
          `${dead ? '!! ' : '>> '}    Thread.sleep(millisUntil(23, 0))        // wait in the app's process until 23:00${dead ? ' — killed at 09:00' : ''}`,
          '    repo.downloadTodaysPrices()',
          '    notifyPricesReady(ctx)',
          '}',
        ].join('\n'),
        java: [
          '// started when Akua opens the app (08:00)',
          'new Thread(() -> {',
          `${dead ? '!! ' : '>> '}    SystemClock.sleep(millisUntil(23, 0));   // wait in the app's process until 23:00${dead ? ' — killed at 09:00' : ''}`,
          '    repo.downloadTodaysPrices();',
          '    notifyPricesReady(ctx);',
          '}).start();',
        ].join('\n'),
      };
    }
    const kArgs = [st.unmetered && 'requiredNetworkType = NetworkType.UNMETERED', st.charging && 'requiresCharging = true'].filter(Boolean).join(', ');
    const jArgs = [st.unmetered && '.setRequiredNetworkType(NetworkType.UNMETERED)', st.charging && '.setRequiresCharging(true)'].filter(Boolean).join('');
    const chan = st.channel ? '' : '   // the user turned the "prices" channel OFF';
    return {
      kotlin: `class PriceSyncWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result = try {
        repo.downloadTodaysPrices()
${hl('notify')}        notifyPricesReady(applicationContext)        // posts on channel "prices"${chan}
        Result.success()
    } catch (e: IOException) { Result.retry() }   // try again later with backoff
}

${hl('rules')}val rules = Constraints(${kArgs})${kArgs ? '' : '   // no rules: run at the first chance'}
val daily = PeriodicWorkRequestBuilder<PriceSyncWorker>(1, TimeUnit.DAYS).setConstraints(rules).build()
WorkManager.getInstance(ctx).enqueueUniquePeriodicWork("price-sync", ExistingPeriodicWorkPolicy.KEEP, daily)`,
      java: `public class PriceSyncWorker extends Worker {
    public PriceSyncWorker(Context c, WorkerParameters p) { super(c, p); }
    @Override public Result doWork() {                  // already off the main thread
        try { repo.downloadTodaysPrices();
${hl('notify')}              notifyPricesReady(getApplicationContext());   // posts on channel "prices"${chan}
              return Result.success(); }
        catch (IOException e) { return Result.retry(); }
    }
}

${hl('rules')}Constraints rules = new Constraints.Builder()${jArgs}.build();${jArgs ? '' : '   // no rules'}
PeriodicWorkRequest daily = new PeriodicWorkRequest.Builder(PriceSyncWorker.class, 1, TimeUnit.DAYS).setConstraints(rules).build();
WorkManager.getInstance(ctx).enqueueUniquePeriodicWork("price-sync", ExistingPeriodicWorkPolicy.KEEP, daily);`,
    };
  }

  function drawMarks(r, upTo = 24) {
    S.clear(marks);
    const y = laneY(5);
    if (st.mode === 'thread') {
      S.el('line', { x1: x(THREAD_AT), x2: x(THREAD_AT), y1: y + 4, y2: y + 26, style: `stroke:${col('muted')};stroke-width:2;stroke-dasharray:3 3` }, marks);
      S.el('text', { x: x(THREAD_AT) - 6, y: y + 19, 'text-anchor': 'end', style: `font-size:10px;fill:${col('muted')}`, text: 'thread planned 23:00' }, marks);
      if (upTo >= THREAD_AT) {
        S.el('text', { x: x(THREAD_AT) + 4, y: y + 21, style: `font-size:15px;font-weight:700;fill:${col('bad')}`, text: '✕' }, marks);
        S.el('text', { x: x(THREAD_AT) - 6, y: y + 37, 'text-anchor': 'end', style: `font-size:10px;font-weight:600;fill:${col('bad')}`, text: 'never ran: its process died at 09:00' }, marks);
      }
      return;
    }
    if (r.runAt == null) {
      if (upTo >= 24) S.el('text', { x: X0 + 6, y: y + 19, style: `font-size:11px;font-weight:600;fill:${col('warn')}`, text: 'constraints never held today: it will wait for tomorrow' }, marks);
      return;
    }
    if (r.batched && r.eligible != null) {
      S.el('line', { x1: x(r.eligible), x2: x(r.runAt), y1: y + 15, y2: y + 15, style: `stroke:${col('muted')};stroke-width:1.5;stroke-dasharray:3 3` }, marks);
      S.el('circle', { cx: x(r.eligible), cy: y + 15, r: 3, style: `fill:${col('muted')}` }, marks);
    }
    if (upTo < r.runAt) return;
    const tok = r.onWifi ? 'good' : 'bad';
    S.el('rect', { x: x(r.runAt) - 5, y: y + 4, width: 10, height: 22, rx: 3, style: `fill:${col(tok)}` }, marks);
    S.el('rect', { x: x(r.runAt) - 3, y: laneY(3) + 6, width: 8, height: 18, rx: 3, style: `fill:${col('part-think')}` }, marks);
    const right = r.runAt < 16;
    S.el('text', { x: x(r.runAt) + (right ? 10 : -10), y: y + 19, 'text-anchor': right ? 'start' : 'end', style: `font-size:11px;font-weight:600;fill:${col(tok)}`, text: `ran ${hhmm(r.runAt)} · ${r.onWifi ? 'Wi-Fi, 0 MB of bundle' : `${D.mbPerSync} MB of mobile data`}` }, marks);
    S.el('text', { x: x(r.runAt) + (right ? 10 : -10), y: y + 34, 'text-anchor': right ? 'start' : 'end', style: `font-size:10px;fill:${col(r.onCharger ? 'good' : 'warn')}`, text: r.onCharger ? 'on the charger: no battery cost' : 'on battery while unplugged' }, marks);
  }

  function drawSummary(r) {
    S.clear(summary);
    const lines = [];
    if (!r) lines.push(['muted', 'Choose how the job is scheduled, then press Play the day.']);
    else if (st.mode === 'thread') lines.push(['bad', 'Plain thread: never ran. Swiping the app away killed its process, and the thread with it.']);
    else if (r.runAt == null) lines.push(['warn', 'WorkManager kept the job, but its constraints never all held today.']);
    else {
      lines.push([r.onWifi ? 'good' : 'bad', `WorkManager ran it at ${hhmm(r.runAt)} on ${r.onWifi ? 'Wi-Fi' : 'mobile data'}${r.onCharger ? ', charging' : ', on battery'}${r.batched ? ` (eligible ${hhmm(r.eligible)}, run in the next batch window)` : ''}.`]);
      lines.push(['ink-2', st.channel ? 'Notification: “Today’s prices are ready” on channel “Price updates”.' : 'Notification: none. The “Price updates” channel is off.']);
    }
    lines.forEach(([tok, t], i) => S.el('text', { x: 6, y: 376 + i * 16, style: `font-size:12.5px;font-weight:${i ? 400 : 600};fill:${col(tok)}`, text: t }, summary));
  }

  function render() {
    setCode(codeEl, snippet(), { compact: true });
    controls.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === st.mode)));
    for (const k of ['unmetered', 'charging', 'channel']) {
      const b = $(`#${k}`); b.setAttribute('aria-pressed', String(st[k]));
      b.disabled = st.playing || (k !== 'channel' && st.mode === 'thread');
    }
    controls.querySelectorAll('[data-mode]').forEach((b) => { b.disabled = st.playing; });
    $('#play').disabled = st.playing;
    const r = simulate(st, D);
    if (!st.playing) { drawMarks(r, st.played ? 24 : -1); drawSummary(st.played ? r : null); }
  }

  async function play() {
    const r = simulate(st, D);
    st.playing = true; notified = false; syncing = false; st.played = null;
    render(); drawSummary(null); S.clear(marks);
    cur.style.opacity = 1; curT.style.opacity = 1;
    say(st.mode === 'thread' ? 'Playing the day… watch 09:00 and 23:00.' : 'Playing the day… watch when the sync runs and which lanes are on at that moment.');
    await S.tween(4200, (k) => {
      const t = Math.min(23.99, k * 24);
      cur.setAttribute('x1', x(t)); cur.setAttribute('x2', x(t));
      curT.setAttribute('x', x(t)); curT.textContent = hhmm(t);
      if (r.runAt != null && t >= r.runAt && !syncing && !notified) { syncing = true; setTimeout(() => { syncing = false; notified = st.channel; drawPhone(phoneT); }, 350); }
      phoneT = t; drawPhone(t); drawMarks(r, t);
    }, (k) => k);
    st.playing = false; st.played = { ...st };
    cur.style.opacity = 0; curT.style.opacity = 0;
    phoneT = r.runAt ?? 23.99; syncing = false; notified = r.runAt != null && st.mode === 'work' && st.channel;
    drawPhone(phoneT);
    render();
    explain(r);
  }

  function explain(r) {
    if (st.mode === 'thread') { say(`**The thread never ran.** It was waiting inside Pocket Market’s process. At ${hhmm(D.swipedAt)} Akua swiped the app away, Android killed the process, and every thread in it died. Nothing remembers the job.`); ms.done('thread'); return; }
    if (r.runAt == null) { say('WorkManager **kept** the job (it is stored on disk, outside the process), but today the constraints never all held. It will wait for tomorrow.'); return; }
    const where = r.onWifi ? 'on **Wi-Fi**' : `on **mobile data**: ${D.mbPerSync} MB of Akua’s paid bundle`;
    const power = r.onCharger ? 'on the **charger**' : 'on **battery**';
    let msg = `WorkManager survived the swipe and ran the job at **${hhmm(r.runAt)}**, ${where}, ${power}.`;
    if (!st.unmetered && !st.charging) msg += ' With **no constraints** it ran at the first chance, right away. Add **Unmetered network** and **Requires charging**.';
    else if (r.batched) msg += ` It was allowed from ${hhmm(r.eligible)}, but the phone was idle for the night, so the system ran it in the next **batch window** with other apps’ work. “Daily” means about once a day, not an exact minute.`;
    else if (!r.onCharger) msg += ' It waited for Wi-Fi, but still used the battery. Add **Requires charging** to push it to the night.';
    msg += st.channel ? ' The notification reached the shade.' : ' **No notification**: the user switched the “Price updates” channel off, and an app can’t switch it back on.';
    say(msg);
    if (st.unmetered && st.charging && r.onWifi && r.onCharger) ms.done('work');
    if (st.channel) ms.done('notify');
  }

  // ── controls
  controls.innerHTML = `
    <ul class="missions" id="ms"></ul>
    <div><span class="slot-l">Schedule the nightly sync with…</span><div class="toggle-row">
      <button class="chip-opt" data-mode="thread">a plain thread at 23:00</button><button class="chip-opt" data-mode="work">WorkManager</button></div></div>
    <div><span class="slot-l">Constraints (WorkManager only)</span><div class="toggle-row">
      <button class="chip-opt" id="unmetered">Unmetered network <small>Wi-Fi</small></button><button class="chip-opt" id="charging">Requires charging</button></div></div>
    <div><span class="slot-l">Notification channel “Price updates”</span><div class="toggle-row">
      <button class="chip-opt" id="channel">Channel on</button></div></div>
    <button class="btn primary" id="play">▶ Play the day</button>
    <div class="readout" id="read">Pick how the job is scheduled, then press <b>Play the day</b>.</div>`;
  const $ = (q) => controls.querySelector(q);
  const read = $('#read');
  const say = (h) => { read.innerHTML = fmt(h); };
  const ms = missionList($('#ms'), [
    { id: 'thread', text: 'Schedule it as a **plain thread** and play the day. Does it run after Akua swipes the app away?' },
    { id: 'work', text: 'Use **WorkManager** with **Unmetered** + **Charging**, so it runs at night on Wi-Fi.' },
    { id: 'notify', text: 'Turn the **channel on** and play again: get “Today’s prices are ready” on the phone.' },
  ], () => ctx.complete('Your sync runs at the right time and tells Akua.'));

  controls.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => { st.mode = b.dataset.mode; st.focus = 'rules'; st.played = null; notified = false; drawPhone(phoneT); render(); say(st.mode === 'thread' ? 'A thread started from the app, sleeping until 23:00. Press **Play the day**.' : 'WorkManager stores the request on disk and runs it when its **constraints** hold. Choose constraints, then **Play the day**.'); }));
  for (const k of ['unmetered', 'charging']) $(`#${k}`).addEventListener('click', () => { st[k] = !st[k]; st.focus = 'rules'; st.played = null; render(); say(k === 'unmetered' ? (st.unmetered ? '**UNMETERED**: only on a network that isn’t counted against a bundle (Wi-Fi).' : 'Any network, including paid mobile data.') : (st.charging ? '**requiresCharging**: only while plugged in.' : 'Charging not required: it may run on battery.')); });
  $('#channel').addEventListener('click', () => { st.channel = !st.channel; st.focus = 'notify'; st.played = null; notified = false; drawPhone(phoneT); render(); say(st.channel ? 'The **Price updates** channel is on: notifications on it will show. (On Android 13+ the app also needs POST_NOTIFICATIONS.)' : 'The user turned the channel **off** in Settings → Notifications. Posts to it are silently dropped.'); });
  $('#play').addEventListener('click', () => play());

  drawPhone(0);
  render();
  return S;
}
