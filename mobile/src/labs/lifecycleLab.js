// Lab 6 — Turn, leave, come back (code + phone, 2D).
// The student acts like a real user (rotate, Home, a call, the system killing the app) and watches which
// lifecycle callbacks fire, in order, in Logcat and on a timeline, and what happens to the text they typed.
// This is the reference "code + device" lab: codeLabLayout → code column (two-language code + log) | SVG stage (phone).
import { createSvgStage } from '../core/stage2d.js';
import { phone, codeLabLayout } from '../core/phone2d.js';
import { missionList } from '../core/chart2d.js';
import { setCode } from '../ui/code.js';
import { esc, fmt } from '../ui/format.js';

const CALLBACKS = ['onCreate', 'onStart', 'onResume', 'onPause', 'onStop', 'onDestroy', 'onRestart'];

/** Pure model of one Activity's lifecycle (testable in Node). */
export function createModel(actions) {
  const s = { state: 'none', instance: 0, alive: true, text: '', saved: null, saveState: false, log: [] };
  const fire = (names) => names.forEach((n) => {
    if (n === 'onCreate') {
      s.instance += 1;
      // a new instance starts empty unless the saved-instance-state Bundle is restored
      s.text = s.saveState && s.saved != null ? s.saved : '';
    }
    if (n === 'onStop' && s.saveState) s.saved = s.text;       // onSaveInstanceState runs around onStop
    s.state = { onCreate: 'created', onStart: 'started', onResume: 'resumed', onPause: 'paused', onStop: 'stopped', onDestroy: 'destroyed', onRestart: 'stopped' }[n] || s.state;
    s.log.push({ n, inst: s.instance, savedIn: n === 'onCreate' && s.saveState && s.saved != null });
  });
  return {
    s,
    can: (a) => ({
      launch: s.state === 'none', type: s.state === 'resumed', rotate: s.state === 'resumed', home: s.state === 'resumed',
      back_to_app: s.state === 'stopped' && s.alive, call: s.state === 'resumed', end_call: s.state === 'paused',
      kill: s.state === 'stopped' && s.alive, relaunch_after_kill: !s.alive,
    }[a]),
    act(a) {
      if (a === 'kill') { s.alive = false; s.state = 'dead'; s.log.push({ n: '(process killed, no callback)', inst: s.instance }); if (!s.saveState) s.saved = null; return; }
      if (a === 'relaunch_after_kill') s.alive = true;
      if (a === 'rotate' && !s.saveState) s.saved = null;
      fire(actions[a]);
    },
    type(t) { s.text = t; },
  };
}

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const L = codeLabLayout(canvas);
  const S = createSvgStage(L.stage, { width: 520, height: 620 });
  const col = (t) => S.color(t);
  const M = createModel(D.actions);
  let lastAction = '';

  // ── code column: the Activity, with the callback that just ran highlighted, then Logcat
  L.code.innerHTML = '<div id="lcCode"></div><p class="cl-label">Logcat · tag:Life</p><div class="log" id="lcLog" aria-live="polite"></div>';
  const codeEl = L.code.querySelector('#lcCode'), logEl = L.code.querySelector('#lcLog');
  const snippet = (hl) => {
    const mark = (name) => (name === hl ? '>> ' : '');
    const save = M.s.saveState;
    return {
      kotlin: [
        'class MainActivity : ComponentActivity() {',
        `${mark('onCreate')}    override fun onCreate(saved: Bundle?) {`,
        '        super.onCreate(saved)',
        save ? '        setContent { var draft by rememberSaveable { mutableStateOf("") } … }' : '        setContent { var draft by remember { mutableStateOf("") } … }',
        '    }',
        ...['onStart', 'onResume', 'onPause', 'onStop', 'onDestroy', 'onRestart'].map((n) => `${mark(n)}    override fun ${n}() { super.${n}(); Log.d("Life", "${n}") }`),
        '}',
      ].join('\n'),
      java: [
        'public class MainActivity extends AppCompatActivity {',
        `${mark('onCreate')}    @Override protected void onCreate(Bundle saved) {`,
        '        super.onCreate(saved);',
        save ? '        if (saved != null) draft.setText(saved.getString("draft"));' : '        // draft text is only in the EditText field',
        '    }',
        ...(save ? ['    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); out.putString("draft", draft.getText().toString()); }'] : []),
        ...['onStart', 'onResume', 'onPause', 'onStop', 'onDestroy', 'onRestart'].map((n) => `${mark(n)}    @Override protected void ${n}() { super.${n}(); Log.d("Life", "${n}"); }`),
        '}',
      ].join('\n'),
    };
  };

  // ── stage: phone (top) and a timeline of the last action's callbacks (bottom)
  const P = phone(S, { cx: 260, cy: 230, height: 410, title: 'Pocket Market', onLayout: () => drawScreen() });
  const tl = S.group();
  S.el('text', { x: 20, y: 488, style: `font-size:13px;font-weight:600;fill:${col('ink')}`, text: 'Callbacks for the last action' }, tl);
  const tlBody = S.group(tl);

  function drawScreen() {
    if (!P.screen) return;
    P.clear();
    const s = M.s;
    if (s.state === 'none' || s.state === 'dead' || s.state === 'stopped' || s.state === 'destroyed') {
      // the launcher / another app is in front
      P.rect(0, 0, P.w, P.h, { fill: 'bg-2', stroke: 'none', r: 0 });
      P.text(P.w / 2, P.h / 2 - 8, s.state === 'dead' ? 'Home screen' : s.state === 'none' ? 'Home screen' : 'Home screen', { anchor: 'middle', size: 14, weight: 600, fill: 'muted' });
      P.text(P.w / 2, P.h / 2 + 14, s.state === 'dead' ? 'Pocket Market’s process was killed' : s.state === 'none' ? 'Tap Launch to open the app' : 'Pocket Market is in the background', { anchor: 'middle', size: 11, fill: 'muted' });
      P.setTitle('Launcher');
      return;
    }
    P.setTitle('Pocket Market');
    P.text(14, 26, `Activity instance #${s.instance}`, { size: 12, fill: 'muted' });
    P.text(14, 58, 'New price', { size: 12, fill: 'ink-2' });
    P.field(14, 66, P.w - 28, s.text, { hint: 'Type a price…' });
    P.text(14, 136, `State: ${s.state}`, { size: 13, weight: 600, fill: s.state === 'resumed' ? 'good' : 'warn' });
    if (s.state === 'paused') {
      P.rect(10, P.h - 120, P.w - 20, 92, { fill: 'ink', stroke: 'none', r: 14 });
      P.text(P.w / 2, P.h - 88, 'Incoming call · Abena', { anchor: 'middle', size: 13, weight: 600, fill: 'bg' });
      P.text(P.w / 2, P.h - 64, 'Your app is partly hidden: paused', { anchor: 'middle', size: 11, fill: 'bg' });
    }
  }

  function drawTimeline(entries) {
    S.clear(tlBody);
    entries.forEach((e, i) => {
      const x = 20 + (i % 3) * 164, y = 500 + Math.floor(i / 3) * 40;
      const isCb = CALLBACKS.includes(e.n);
      const fill = !isCb ? 'bad' : e.n === 'onDestroy' ? 'bad' : e.n === 'onCreate' ? 'accent' : 'ink-2';
      const g = S.el('g', { opacity: 0 }, tlBody);
      S.el('rect', { x, y, width: 156, height: 32, rx: 8, style: `fill:${col('surface')};stroke:${col(fill)};stroke-width:1.5` }, g);
      S.el('text', { x: x + 10, y: y + 21, style: `font-size:12px;font-weight:600;fill:${col(fill)}`, text: `${i + 1}. ${isCb ? e.n : 'killed: no callback'}` }, g);
      if (isCb) S.el('text', { x: x + 150, y: y + 21, 'text-anchor': 'end', style: `font-size:11px;fill:${col('muted')}`, text: `#${e.inst}` }, g);
      setTimeout(() => g.setAttribute('opacity', 1), 140 * i);
    });
  }

  function render(newEntries = []) {
    drawScreen();
    drawTimeline(newEntries);
    setCode(codeEl, snippet(newEntries.filter((e) => CALLBACKS.includes(e.n)).pop()?.n), { compact: true });
    logEl.innerHTML = M.s.log.slice(-14).map((e) => CALLBACKS.includes(e.n)
      ? `<div class="${e.n === 'onDestroy' ? 'w' : 'd'}">D/Life: ${esc(e.n)}${e.n === 'onCreate' ? `  saved=${e.savedIn}` : ''}</div>`
      : `<div class="e">I/ActivityManager: Killing com.pocketmarket (cached): low memory</div>`).join('');
    logEl.scrollTop = logEl.scrollHeight;
    syncButtons();
  }

  // ── controls
  const ACTIONS = [
    ['launch', 'Launch the app'], ['type', 'Type a price'], ['rotate', 'Rotate ⟳'], ['home', 'Press Home'], ['back_to_app', 'Back to the app'],
    ['call', 'Phone call comes in'], ['end_call', 'End the call'], ['kill', 'Android kills it (low memory)'], ['relaunch_after_kill', 'Open it again'],
  ];
  controls.innerHTML = `
    <ul class="missions" id="ms"></ul>
    <div class="toggle-row" id="acts">${ACTIONS.map(([a, l]) => `<button class="chip-opt" data-act="${a}">${esc(l)}</button>`).join('')}</div>
    <div class="toggle-row"><button class="chip-opt" id="save" aria-pressed="false">Save the draft in saved state</button></div>
    <div class="readout" id="read">Start by launching the app.</div>`;
  const read = controls.querySelector('#read');
  const ms = missionList(controls.querySelector('#ms'), [
    { id: 'rotate', text: 'Type a price, then **rotate**. What happened to the Activity, and to your text?' },
    { id: 'home', text: 'Press **Home**, then go **back to the app**. Was it destroyed?' },
    { id: 'call', text: 'Take a **phone call** and end it. Which callbacks ran?' },
    { id: 'save', text: 'Turn on **saved state**, type, and rotate or let Android **kill** it and reopen. Does the text survive now?' },
  ], () => ctx.complete('You can predict the lifecycle.'));

  function syncButtons() {
    controls.querySelectorAll('[data-act]').forEach((b) => { b.disabled = !M.can(b.dataset.act) && !(b.dataset.act === 'type' && M.s.state === 'resumed'); });
  }

  const say = (h) => { read.innerHTML = fmt(h); };
  controls.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => {
    const a = b.dataset.act;
    if (a === 'type') { M.type(D.typed); render(); say(`You typed “${D.typed}”. It lives in instance #${M.s.instance}.`); lastAction = 'type'; return; }
    const before = M.s.log.length, textBefore = M.s.text, instBefore = M.s.instance;
    if (a === 'rotate') P.setLandscape(!P.landscape);
    M.act(a);
    const entries = M.s.log.slice(before);
    render(entries);
    if (a === 'rotate') {
      const kept = M.s.text && M.s.text === textBefore;
      say(kept ? `Instance #${instBefore} was destroyed and #${M.s.instance} created, **but the draft came back** from saved state.`
        : `Instance #${instBefore} was **destroyed** and a new #${M.s.instance} created. ${textBefore ? 'Your text was in the old one: **gone**.' : 'Type something first to see what is lost.'}`);
      if (textBefore && !M.s.saveState) ms.done('rotate');
      if (textBefore && kept) ms.done('save');
    } else if (a === 'home') say('**onPause → onStop.** The Activity is hidden but still alive. Nothing is destroyed yet.');
    else if (a === 'back_to_app') { say(`**onRestart → onStart → onResume.** Same instance #${M.s.instance}, so your text is still there.`); if (lastAction === 'home') ms.done('home'); }
    else if (a === 'call') say('Only **onPause**: the call covers part of the screen, so your Activity isn’t in front, but it is still visible.');
    else if (a === 'end_call') { say('Only **onResume**. A call is the lightest interruption.'); ms.done('call'); }
    else if (a === 'kill') say('The whole process was killed. **No callback ran**: Android doesn’t warn you. Anything not saved by onStop is gone.');
    else if (a === 'relaunch_after_kill') {
      say(M.s.text ? `A new process and instance #${M.s.instance}. **saved=true**: the draft was restored from saved state.` : `A new process and instance #${M.s.instance}, started from nothing. The draft is gone.`);
      if (M.s.text && M.s.saveState) ms.done('save');
    } else if (a === 'launch') say('**onCreate → onStart → onResume.** The app is in front and you can type.');
    lastAction = a;
  }));
  controls.querySelector('#save').addEventListener('click', (e) => {
    M.s.saveState = !M.s.saveState;
    e.currentTarget.setAttribute('aria-pressed', String(M.s.saveState));
    render();
    say(M.s.saveState ? 'Now the draft goes into the **saved-instance-state Bundle** (Kotlin: `rememberSaveable`; Java: `onSaveInstanceState`). Look at the code.' : 'Saved state is off: the draft lives only in the Activity.');
  });

  render();
  return S;
}
