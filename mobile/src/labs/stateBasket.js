// Lab 5 — The basket counter that won't count (code + phone, 2D).
// Three ways to hold the basket count: a plain variable (the screen never changes), observable state owned by the
// button (the button updates but the top-bar badge has its own count and disagrees), and hoisted state (one owner
// passes the count down to both). The parts of the screen that redraw on each tap flash.
import { createSvgStage } from '../core/stage2d.js';
import { phone, codeLabLayout } from '../core/phone2d.js';
import { missionList } from '../core/chart2d.js';
import { setCode, lang } from '../ui/code.js';
import { store } from '../core/state.js';
import { fmt } from '../ui/format.js';

/** Pure model of one screen (testable in Node). Returns what each tap redraws. */
export function createBasket(mode, language) {
  const s = { mode, language, memory: 0, button: 0, badge: 0, redraws: { bar: 0, card: 0, button: 0 } };
  return {
    s,
    tap() {
      s.memory += 1;
      if (mode === 'plain') return [];                                   // nobody is told: nothing redraws
      if (mode === 'state') { s.button = s.memory; s.redraws.button++; return ['button']; }
      s.button = s.badge = s.memory; s.redraws.button++; s.redraws.bar++;  // hoisted: one owner feeds both
      return ['bar', 'button'];
    },
    /** Something else makes the screen redraw (a theme change, a parent recomposing). */
    redrawAll() {
      s.redraws.bar++; s.redraws.card++; s.redraws.button++;
      if (mode === 'plain' && s.language === 'kotlin') s.memory = 0;         // `var count = 0` runs again
      return ['bar', 'card', 'button'];
    },
  };
}

const NAMES = { kotlin: { bar: 'BasketBar', card: 'ProductCard', button: 'AddButton' }, java: { bar: 'badge', card: 'productCard', button: 'addButton' } };

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const L = codeLabLayout(canvas);
  if (matchMedia('(min-width: 1081px)').matches) canvas.style.gridTemplateColumns = 'minmax(0, .95fr) minmax(0, 1.05fr)';
  const S = createSvgStage(L.stage, { width: 320, height: 600 });
  const col = (t) => S.color(t);
  const LG = () => (lang() === 'java' ? 'java' : 'kotlin');
  let mode = D.modes[0], B = createBasket(mode, LG()), taps = 0, hl = 'mode';

  L.code.innerHTML = '<div id="sbCode"></div>';
  const codeEl = L.code.querySelector('#sbCode');
  const snippet = () => {
    const kBar = mode === 'hoisted'
      ? ['@Composable', `${hl === 'tap' ? '>> ' : ''}fun BasketBar(count: Int) {                  // just shows what it is given`]
      : ['@Composable', 'fun BasketBar() {', '    var count by remember { mutableStateOf(0) }   // its own count: nobody changes it'];
    const kotlin = {
      plain: [
        '@Composable',
        'fun MarketScreen() {',
        '    Scaffold(topBar = { BasketBar() }) { ProductCard(rice); AddButton() }',
        '}',
        ...kBar,
        '    TopAppBar(actions = { BadgedBox(badge = { Badge { Text("$count") } }) { … } })',
        '}',
        '@Composable',
        'fun AddButton() {',
        '!!     var count = 0                     // plain variable: not watched, reset on every recomposition',
        `${hl === 'tap' ? '>> ' : ''}    Button(onClick = { count++ }) { Text("Add to basket ($count)") }`,
        '}',
      ],
      state: [
        '@Composable',
        'fun MarketScreen() {',
        '    Scaffold(topBar = { BasketBar() }) { ProductCard(rice); AddButton() }',
        '}',
        ...kBar,
        '    TopAppBar(actions = { BadgedBox(badge = { Badge { Text("$count") } }) { … } })',
        '}',
        '@Composable',
        'fun AddButton() {',
        '>>     var count by remember { mutableStateOf(0) }   // watched and kept, but only the button sees it',
        '    Button(onClick = { count++ }) { Text("Add to basket ($count)") }',
        '}',
      ],
      hoisted: [
        '@Composable',
        'fun MarketScreen() {',
        '>>     var count by rememberSaveable { mutableStateOf(0) }   // the one owner',
        '    Scaffold(topBar = { BasketBar(count) }) {',
        '        ProductCard(rice)                             // doesn\'t read count: skipped',
        '>>         AddButton(count = count, onAdd = { count++ })  // state down, event up',
        '    }',
        '}',
        ...kBar,
        '    TopAppBar(actions = { BadgedBox(badge = { Badge { Text("$count") } }) { … } })',
        '}',
        '@Composable',
        'fun AddButton(count: Int, onAdd: () -> Unit) {',
        '    Button(onClick = onAdd) { Text("Add to basket ($count)") }',
        '}',
      ],
    }[mode];
    const java = {
      plain: [
        'private int count = 0;',
        '',
        'addButton.setOnClickListener(v -> {',
        `${hl === 'tap' ? '>> ' : ''}    count++;                     // the field changes…`,
        '!!     // …but nobody calls setText, so the screen still says 0',
        '});',
      ],
      state: [
        'private int count = 0;        // the button\'s count',
        'private int badgeCount = 0;   // the badge\'s own count: never changes',
        '',
        'addButton.setOnClickListener(v -> {',
        '    count++;',
        '>>     addButton.setText("Add to basket (" + count + ")");',
        '});',
      ],
      hoisted: [
        'private int count = 0;        // one owner',
        '',
        'addButton.setOnClickListener(v -> onAdd());',
        'private void onAdd() { count++; render(); }',
        '',
        '>> private void render() {      // everything is drawn from count',
        '>>     badge.setText(String.valueOf(count));',
        '>>     addButton.setText("Add to basket (" + count + ")");',
        '}',
      ],
    }[mode];
    return { kotlin: kotlin.join('\n'), java: java.join('\n') };
  };

  // ── stage: phone + "what redrew" counters
  const P = phone(S, { cx: 160, cy: 226, height: 446, title: 'Pocket Market', onLayout: () => drawScreen() });
  const top = S.group(), fx = S.group(), counters = S.group();
  const boxes = {};                                     // root-coordinate boxes of the three parts

  function drawScreen() {
    P.clear(); S.clear(top);
    const s = B.s;
    // badge on the app bar (outside P.screen, so draw it in root coordinates)
    const bx = P.origin.x + P.w - 26, by = P.origin.y - 20;
    S.el('text', { x: bx, y: by + 7, 'text-anchor': 'middle', style: `font-size:20px;fill:${col('ink')}`, text: '🧺' }, top);
    S.el('circle', { cx: bx + 11, cy: by - 9, r: 9, style: `fill:${col('bad')}` }, top);
    S.el('text', { x: bx + 11, y: by - 5, 'text-anchor': 'middle', style: `font-size:11px;font-weight:700;fill:${col('accent-ink')}`, text: String(s.badge) }, top);
    boxes.bar = { x: P.origin.x, y: P.origin.y - 40, w: P.w, h: 40 };
    // product card
    P.rect(12, 14, P.w - 24, 210, { fill: 'surface', stroke: 'line', r: 12 });
    P.rect(24, 26, P.w - 48, 110, { fill: 'bg-2', stroke: 'none', r: 8 });
    P.text(P.w / 2, 92, '🌾', { anchor: 'middle', size: 40 });
    P.text(24, 162, 'Rice (5 kg)', { size: 15, weight: 600 });
    P.text(24, 184, 'Makola market · today', { size: 11, fill: 'muted' });
    P.text(24, 210, 'GH₵ 85', { size: 16, weight: 700, fill: 'accent' });
    boxes.card = { x: P.origin.x + 12, y: P.origin.y + 14, w: P.w - 24, h: 210 };
    // the button
    const btn = P.button(12, 244, P.w - 24, 44, `Add to basket (${s.button})`, () => tap(), { id: 'add' });
    btn.setAttribute('aria-label', 'Add to basket');
    boxes.button = { x: P.origin.x + 12, y: P.origin.y + 244, w: P.w - 24, h: 44 };
    P.text(P.w / 2, 322, s.badge === s.button ? '' : `Badge says ${s.badge}, button says ${s.button}`, { anchor: 'middle', size: 11, weight: 600, fill: 'bad' });
  }

  function drawCounters() {
    S.clear(counters);
    const N = NAMES[LG()], y = 474;
    S.el('text', { x: 8, y, style: `font-size:13px;font-weight:600;fill:${col('ink')}`, text: LG() === 'kotlin' ? 'Recompositions since the app started' : 'Views redrawn since the app started' }, counters);
    ['bar', 'card', 'button'].forEach((k, i) => {
      const x = 8 + i * 103;
      S.el('rect', { x, y: y + 10, width: 98, height: 50, rx: 10, style: `fill:${col('bg-2')}` }, counters);
      S.el('text', { x: x + 10, y: y + 29, style: `font-size:11px;fill:${col('muted')}`, text: N[k] }, counters);
      S.el('text', { x: x + 10, y: y + 51, style: `font-size:18px;font-weight:700;fill:${col('ink')}`, text: `× ${B.s.redraws[k]}` }, counters);
    });
    S.el('text', { x: 8, y: y + 86, style: `font-size:14px;font-weight:600;fill:${col('ink')}`, text: `count in memory = ${B.s.memory}` }, counters);
    S.el('text', { x: 312, y: y + 86, 'text-anchor': 'end', style: `font-size:12px;fill:${col('muted')}`, text: `on screen: ${B.s.button}` }, counters);
  }

  function flash(parts) {
    S.clear(fx);
    const word = LG() === 'kotlin' ? 'recomposed' : 'redrawn';
    parts.forEach((p) => {
      const b = boxes[p];
      const g = S.el('g', {}, fx);
      S.el('rect', { x: b.x - 3, y: b.y - 3, width: b.w + 6, height: b.h + 6, rx: 8, style: `fill:none;stroke:${col('hot')};stroke-width:2.5;stroke-dasharray:6 4` }, g);
      S.el('text', { x: b.x + b.w - 4, y: b.y + b.h + 14, 'text-anchor': 'end', style: `font-size:11px;font-weight:700;fill:${col('hot')}`, text: `${NAMES[LG()][p]} ${word}` }, g);
      S.tween(1400, (k) => g.setAttribute('opacity', k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4));
    });
  }

  function render() {
    drawScreen(); drawCounters();
    setCode(codeEl, snippet(), { compact: true });
    controls.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  }

  controls.innerHTML = `
    <ul class="missions" id="ms"></ul>
    <p class="cl-label" style="margin:0">Where the basket count lives</p>
    <div class="toggle-row">
      <button class="chip-opt" data-mode="plain">plain variable</button>
      <button class="chip-opt" data-mode="state">observable state <small>mutableStateOf / setText</small></button>
      <button class="chip-opt" data-mode="hoisted">hoisted <small>one owner</small></button>
    </div>
    <div class="toggle-row">
      <button class="btn chip" id="tap">Tap “Add to basket”</button>
      <button class="btn chip" id="redraw">Something else redraws the screen</button>
    </div>
    <div class="readout" id="read"></div>`;
  const read = controls.querySelector('#read');
  const say = (h) => { read.innerHTML = fmt(h); };
  const ms = missionList(controls.querySelector('#ms'), [
    { id: 'plain', text: 'With a **plain variable**, tap 3 times. Does the screen change?' },
    { id: 'state', text: 'Switch to **observable state** and tap. Which parts redraw? Do the badge and the button agree?' },
    { id: 'hoist', text: '**Hoist** the count so that after **3 taps** the badge and the button agree.' },
  ], () => ctx.complete('You can make the screen follow your data.'));

  function tap() {
    const parts = B.tap(); taps++;
    hl = 'tap';
    render(); flash(parts);
    const s = B.s, k = LG() === 'kotlin';
    if (mode === 'plain') {
      say(`**count in memory = ${s.memory}**, but the screen still says **0**. ${k
        ? 'A plain `var` is not State, so Compose was never told: **nothing recomposed**. And if anything does recompose AddButton, `var count = 0` runs again and **resets it to 0**. Try “Something else redraws”.'
        : 'The field changed, but a TextView only shows what you last passed to `setText`, and nobody called it.'}`);
      if (taps >= 3) ms.done('plain');
    } else if (mode === 'state') {
      say(`The button says **${s.button}**: ${k ? 'it read a `mutableStateOf`, so Compose **recomposed only AddButton**. ProductCard and BasketBar were skipped.' : '`setText` redrew **only the button**.'} But the badge says **${s.badge}**: it has **its own count** that nobody changes. Two owners, two answers.`);
      ms.done('state');
    } else {
      say(`Badge **${s.badge}**, button **${s.button}**: they agree, because there is **one owner** of the count ${k ? '(MarketScreen) passing it down. Both readers recomposed; ProductCard doesn’t read count, so it was skipped.' : 'and `render()` draws both from it.'}`);
      if (s.memory >= 3) ms.done('hoist');
    }
  }
  function setMode(m) {
    mode = m; B = createBasket(mode, LG()); taps = 0; hl = 'mode';
    S.clear(fx);
    render();
    say({
      plain: 'Rebuilt with the count in a **plain variable**. Tap the button (on the phone or here) and watch the screen and “count in memory”.',
      state: 'Rebuilt with **observable state** owned by the button. Tap and watch what flashes.',
      hoisted: 'Rebuilt with the count **hoisted** to the screen: state goes down to the badge and the button, the tap event goes up.',
    }[m]);
  }
  controls.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
  controls.querySelector('#tap').addEventListener('click', tap);
  controls.querySelector('#redraw').addEventListener('click', () => {
    const before = B.s.memory;
    const parts = B.redrawAll();
    hl = 'redraw';
    render(); flash(parts);
    const k = LG() === 'kotlin';
    if (mode === 'plain') say(k ? `Everything recomposed, so \`var count = 0\` ran again: count in memory went from **${before} to 0**. A plain variable inside a composable **can’t even keep its value**.` : `Everything redrew, but the TextView still shows **0**: the field is ${before}, and redrawing doesn’t call \`setText\`.`);
    else say(`Everything redrew and the counts **stayed**: ${k ? '`remember` keeps state across recompositions.' : 'the fields keep their values.'}`);
  });
  // language tabs change the names and the explanation
  const unsub = store.sub(() => { if (B.s.language !== LG()) { B.s.language = LG(); render(); } });

  setMode(mode);
  return { dispose() { unsub(); S.dispose(); } };
}
