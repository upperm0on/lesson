// Lab 2 · The byte bench (2D). Part one: bytes A and B added column by column, with a number circle whose
// "seam" (where + 1 goes wrong) moves between the unsigned and signed readings. Part two: fractions on a zoomed number line.
// Simplified: 8 bits instead of the usual 32 or 64, and an addition that always wraps.
import { createSvgStage, reducedMotion } from '../core/stage2d.js';
import { missionList } from '../core/chart2d.js';
import { fmt } from '../ui/format.js';
import { add, double, flip, range, readByte, signed, sumCheck, unsigned } from '../sim/m2.js';

const PLACE = [128, 64, 32, 16, 8, 4, 2, 1];
const neg = (n) => String(n).replace('-', '−');
const CX = 118, CW = 62, GAP = 7;                    // bit columns
const cx = (i) => CX + i * (CW + GAP);

/** Carry into each column, left to right, plus the one that leaves the byte. */
function carries(a, b) {
  const into = Array(8).fill(0); let c = 0;
  for (let i = 7; i >= 0; i--) { into[i] = c; c = +a[i] + +b[i] + c > 1 ? 1 : 0; }
  return { into, out: c };
}

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const S = createSvgStage(canvas, { width: 860, height: 790 });
  const col = S.color, g = S.group();
  let a = D.a, b = D.b, view = 'unsigned', tab = 'bytes', shownCols = 0, busy = false, alive = true;   // shownCols: sum columns revealed, from the right
  let pending = null, frac = { x: 0.1, y: 0.2, res: null }, built = false, sawMiss = false, ready = 0;
  let rolled = false, flipped = false;

  const txt = (x, y, s, { size = 17, w = 400, f = 'ink-2', an = 'middle' } = {}) => S.el('text', { x, y, 'text-anchor': an, style: `font-size:${size}px;font-weight:${w};fill:${col(f)}`, text: s }, g);
  const rect = (x, y, w, h, { fill = 'surface', stroke = 'line', op = 1, sw = 1.5, dash = '', r = 9 } = {}, at = {}) => S.el('rect', { x, y, width: w, height: h, rx: r, style: `fill:${col(fill)};fill-opacity:${op};stroke:${col(stroke)};stroke-width:${sw}${dash ? `;stroke-dasharray:${dash}` : ''}`, ...at }, g);
  const line = (x1, y1, x2, y2, stroke = 'line', sw = 1.5, dash = '') => S.el('line', { x1, y1, x2, y2, style: `stroke:${col(stroke)};stroke-width:${sw}${dash ? `;stroke-dasharray:${dash}` : ''}` }, g);
  const val = (bits) => (view === 'signed' ? signed(bits) : unsigned(bits));
  const adding = () => ms.has('build');

  function cell(i, y, bit, { name, h = 54, hot = false } = {}) {
    const on = bit === '1';
    const n = rect(cx(i), y, CW, h, { fill: on ? 'gold' : 'bg-2', op: on ? 0.5 : 1, stroke: hot ? 'hot' : 'line', sw: hot ? 2.5 : 1.5 });
    const t = txt(cx(i) + CW / 2, y + h / 2 + 8, bit, { size: 23, w: 700, f: on ? 'ink' : 'muted' });
    if (!name) return;
    t.style.pointerEvents = 'none';
    n.setAttribute('data-bit', `${name}${i}`); n.setAttribute('role', 'button');
    n.setAttribute('aria-label', `${name}, place ${view === 'signed' && !i ? -128 : PLACE[i]}, now ${bit}`);
    n.classList.add('pickable'); n.setAttribute('tabindex', '0');
  }

  function wheel(x, y, r, v) {
    const s = view === 'signed', ang = (n) => ((s ? (n + 256) % 256 : n) / 256) * 2 * Math.PI;
    const pt = (t, rr) => [x + rr * Math.sin(t), y - rr * Math.cos(t)];
    S.el('circle', { cx: x, cy: y, r, style: `fill:none;stroke:${col('silver')};stroke-width:14` }, g);
    const seam = s ? Math.PI * (255 / 256) : -Math.PI / 256;
    line(...pt(seam, r - 16), ...pt(seam, r + 16), 'bad', 4);
    const labs = s ? [[0, '0'], [64, '64'], [122, '127'], [-122, '−128'], [-64, '−64']] : [[6, '0'], [64, '64'], [128, '128'], [192, '192'], [250, '255']];
    labs.forEach(([n, t]) => { const [px, py] = pt(ang(n), r + 32); txt(px, py + 5, t, { size: 17, w: 600, f: 'ink' }); });
    const [px, py] = pt(ang(v), r); const [qx, qy] = pt(ang(v), 30);
    line(qx, qy, px, py, 'accent', 3); S.el('circle', { cx: px, cy: py, r: 9, style: `fill:${col('accent')}` }, g);
    txt(x, y + 7, neg(v), { size: 20, w: 700, f: 'ink' });
    txt(x, y + r + 70, 'red mark: where + 1 goes wrong', { size: 17, f: 'bad' });
  }

  function drawBytes() {
    const s = view === 'signed', A = adding(), R = add(a, b), K = carries(a, b), full = shownCols === 8;
    PLACE.forEach((p, i) => txt(cx(i) + CW / 2, 22, s && !i ? '−128' : String(p), { size: 17, w: 600, f: s && !i ? 'hot' : 'muted' }));
    txt(CX - 14, 22, 'worth', { size: 17, an: 'end', f: 'muted' });
    const y0 = A ? 66 : 40;
    txt(CX - 14, y0 + 34, 'A', { size: 18, w: 700, an: 'end', f: 'ink' });
    [...a].forEach((bit, i) => cell(i, y0, bit, { name: 'A', hot: s && !i }));
    txt(690, y0 + 35, `= ${neg(val(a))}`, { size: 22, w: 700, an: 'start', f: 'ink' });
    if (!A) {
      const on = PLACE.filter((_, i) => a[i] === '1');
      txt(390, 134, on.length ? `${on.join(' + ')} = ${unsigned(a)}` : 'all switches off: 0', { size: 18, w: 600, f: 'ink' });
      const r = readByte(a);
      txt(430, 214, 'The same byte, read in four ways', { size: 17, w: 600, f: 'ink' });
      [['whole number', String(r.unsigned)], ['hexadecimal', `0x${r.hex}`], ['letter (ASCII)', r.char === ' ' ? 'space' : r.char ?? '(none)'], ['shade of grey', null]].forEach(([n, v], i) => {
        const x = 24 + i * 207;
        rect(x, 236, 192, 156, { fill: 'bg-2' });
        if (v == null) S.el('rect', { x: x + 16, y: 254, width: 160, height: 84, rx: 6, style: `fill:${r.grey};stroke:${col('line')}` }, g);
        else txt(x + 96, 308, v, { size: v.length > 4 ? 22 : 38, w: 700, f: v === '(none)' ? 'muted' : 'ink' });
        txt(x + 96, 372, n, { size: 17 });
      });
      txt(430, 476, 'Where this byte sits among all its values', { size: 17, w: 600, f: 'ink' });
      const X = S.scale([0, 255], [60, 800]);
      line(60, 560, 800, 560, 'ink-2', 2);
      [0, 64, 128, 192, 255].forEach((n) => { line(X(n), 550, X(n), 570, 'ink-2', 2); txt(X(n), 598, String(n), { size: 17, f: 'muted' }); });
      S.el('circle', { cx: X(r.unsigned), cy: 560, r: 10, style: `fill:${col('accent')}` }, g); txt(X(r.unsigned), 534, String(r.unsigned), { size: 18, w: 700, f: 'accent' });
      txt(430, 680, 'Eight switches give 256 patterns: 0 to 255, and no more.', { size: 17 });
      return;
    }
    // carries, B, sum
    for (let i = 0; i < 8; i++) if (K.into[i] && shownCols > 7 - i - 1) txt(cx(i) + CW / 2, 54, '1', { size: 18, w: 700, f: 'hot' });
    txt(CX - 14, 54, 'carry', { size: 17, an: 'end', f: 'hot' });
    txt(CX - 14, 164, '+ B', { size: 18, w: 700, an: 'end', f: 'ink' });
    [...b].forEach((bit, i) => cell(i, 130, bit, { name: 'B', hot: s && !i }));
    txt(690, 165, `= ${neg(val(b))}`, { size: 22, w: 700, an: 'start', f: 'ink' });
    line(40, 196, 668, 196, 'ink-2', 2.5);
    txt(CX - 14, 243, full && R.carryOut ? '' : 'sum', { size: 18, w: 700, an: 'end', f: 'ink' });
    for (let i = 0; i < 8; i++) {
      if (shownCols > 7 - i) cell(i, 208, R.bits[i], { hot: s && !i });
      else rect(cx(i), 208, CW, 54, { dash: '4 4' });
    }
    if (full && R.carryOut) { rect(46, 208, 52, 54, { stroke: 'bad', dash: '4 4' }); txt(72, 243, '1', { size: 23, w: 700, f: 'bad' }); txt(72, 282, 'lost', { size: 17, w: 600, f: 'bad' }); }
    if (full) txt(690, 243, `= ${neg(val(R.bits))}`, { size: 22, w: 700, an: 'start', f: 'ink' });
    // verdict card and wheel
    const truth = val(a) + val(b), fits = truth === val(R.bits), [lo, hi] = range(8)[view];
    rect(10, 330, 420, 400, { fill: 'bg-2', r: 14 });
    txt(34, 372, `Reading: ${view}`, { size: 18, w: 700, an: 'start', f: 'ink' });
    txt(34, 402, `A byte can hold ${neg(lo)} to ${hi}`, { size: 17, an: 'start' });
    if (full) {
      txt(34, 462, 'True answer', { size: 17, an: 'start', f: 'muted' }); txt(34, 490, `${neg(val(a))} + ${val(b) < 0 ? `(${neg(val(b))})` : val(b)} = ${neg(truth)}`, { size: 20, w: 600, an: 'start', f: 'ink' });
      txt(34, 542, 'What the byte holds', { size: 17, an: 'start', f: 'muted' }); txt(34, 570, neg(val(R.bits)), { size: 20, w: 600, an: 'start', f: 'ink' });
      rect(34, 612, 372, 88, { fill: fits ? 'good' : 'bad', op: 0.14, stroke: fits ? 'good' : 'bad' });
      txt(220, 650, fits ? 'It fits, so the answer is correct' : 'Overflow: it does not fit', { size: 17, w: 600, f: 'ink' });
      txt(220, 678, fits ? `${neg(truth)} is between ${neg(lo)} and ${hi}` : `${neg(truth)} is outside ${neg(lo)} to ${hi}`, { size: 17 });
    } else txt(34, 480, busy ? 'Adding from the right…' : 'Press Add to work it out', { size: 18, an: 'start', f: 'muted' });
    wheel(646, 512, 124, full ? val(R.bits) : val(a));
  }

  const short = (e) => (e.length > 48 ? `${e.slice(0, 46)}…` : e);
  function drawFractions() {
    const { x, y, res } = frac, c = target();
    const rows = [[`you type ${x}`, double(x).exact, x], [`you type ${y}`, double(y).exact, y], ...(res ? [[`${x} + ${y}`, double(x + y).exact, null], [`you type ${c}`, double(c).exact, c]] : [])];
    txt(24, 34, 'What is really stored', { size: 18, w: 700, an: 'start', f: 'ink' });
    rows.forEach(([n, e, typed], i) => {
      const yy = 50 + i * 70, exact = typed == null ? null : e === String(typed);
      rect(10, yy, 840, 60, { fill: 'bg-2' });
      txt(22, yy + 39, n, { size: 18, w: 600, an: 'start', f: 'ink' });
      txt(172, yy + 39, short(e), { size: 17, an: 'start', f: 'ink' });
      if (typed != null) txt(840, yy + 39, exact ? 'exact' : 'rounded', { size: 17, w: 600, an: 'end', f: exact ? 'good' : 'bad' });
    });
    if (!res) { txt(430, 340, 'Press Compare to add them.', { size: 17, f: 'muted' }); return; }
    const step = 2 ** (double(c).exponent - 52), k = Math.sign(x + y - c) * res.steps, X = (n) => 430 + n * 120, Y = 484;
    txt(430, 388, 'The number line, magnified until single steps show', { size: 18, w: 600, f: 'ink' });
    line(40, Y, 820, Y, 'ink-2', 2);
    for (let n = -3; n <= 3; n++) line(X(n), Y - 10, X(n), Y + 10, 'ink-2', 2);
    S.el('circle', { cx: X(0), cy: Y, r: 11, style: `fill:${col('part-find')}` }, g); txt(X(0), Y + 44, `${c} as stored`, { size: 17, w: 600, f: 'part-find' });
    S.el('circle', { cx: X(k), cy: Y, r: k ? 11 : 6, style: `fill:${col('hot')}` }, g); txt(X(k), Y - 26, `${x} + ${y}`, { size: 17, w: 600, f: 'hot' });
    txt(430, 578, `Between two marks no number exists. One step here is about ${step.toFixed(17)}.`, { size: 17 });
    rect(180, 612, 500, 72, { fill: res.equal ? 'good' : 'bad', op: 0.14, stroke: res.equal ? 'good' : 'bad' });
    txt(430, 655, `${x} + ${y} == ${c}  is  ${res.equal ? 'true' : `false: ${res.steps} step${res.steps > 1 ? 's' : ''} apart`}`, { size: 18, w: 600, f: 'ink' });
  }
  const target = () => Math.round((frac.x + frac.y) * 1000) / 1000;
  function draw() {
    const f = g.contains(document.activeElement) ? document.activeElement.getAttribute('data-bit') : null;
    S.clear(g); (tab === 'bytes' ? drawBytes : drawFractions)();
    if (f) g.querySelector(`[data-bit="${f}"]`)?.focus();
  }

  // ── controls
  controls.innerHTML = `<style>#ms li:not(.now):not(.done){display:none}#ms li.done{padding:3px 10px}#ms li.done span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}</style><ul class="missions" id="ms"></ul><div class="readout" id="read" aria-live="polite"></div><div id="act" class="lab-controls"></div><button class="btn chip" id="reset">Reset the numbers</button>`;
  const read = controls.querySelector('#read'), act = controls.querySelector('#act');
  // After the first action, keep the current mission, the reason and the controls in view inside the side panel.
  let spoke = 0;
  const say = (s) => {
    read.innerHTML = fmt(s);
    if (spoke++) requestAnimationFrame(() => {
      const box = controls.closest('.lab-panel'), at = controls.querySelector('#ms .now') || read;
      if (box) box.scrollTop += at.getBoundingClientRect().top - box.getBoundingClientRect().top - 14;
    });
  };
  const ms = missionList(controls.querySelector('#ms'), [
    { id: 'build', text: 'Clear the byte and make **100** with three switches. Then flip **one** switch to turn the letter `d` into `D`.' },
    { id: 'roll', text: 'Unsigned: find the A for which **A + 1 gives 0**, like the odometer. Then read the same sum as **signed**.' },
    { id: 'neg', text: 'Signed: make **+ 1** turn a positive number **negative**. Then read the same sum as **unsigned**.' },
    { id: 'frac', text: 'See **0.1 + 0.2** miss 0.3. Then find a sum where **both** numbers are stored exactly.' },
  ], () => ctx.complete('You know what a byte can hold, and what it cannot.'));

  function ui() {
    const f = act.contains(document.activeElement) ? document.activeElement : null, same = f && (f.id ? `#${f.id}` : f.dataset.view ? `[data-view="${f.dataset.view}"]` : f.dataset.tab ? `[data-tab="${f.dataset.tab}"]` : null);
    const dis = busy || pending ? 'disabled' : '';
    const tabs = ms.has('neg') ? `<div class="toggle-row"><button class="chip-opt" data-tab="bytes" aria-pressed="${tab === 'bytes'}" ${dis}>Whole numbers</button><button class="chip-opt" data-tab="frac" aria-pressed="${tab === 'frac'}" ${dis}>Fractions</button></div>` : '';
    let h = tabs;
    if (pending) h += `<div><p style="font-weight:600;margin-bottom:6px">${pending.q}</p><div class="toggle-row">${pending.opts.map((o) => `<button class="chip-opt" data-pred="${o}">${o}</button>`).join('')}</div></div>`;
    if (tab === 'bytes') {
      if (!adding()) h += '<button class="btn chip" id="clear">Clear the byte</button>';
      else h += `<div class="toggle-row" role="group" aria-label="Reading"><button class="chip-opt" data-view="unsigned" aria-pressed="${view === 'unsigned'}" ${dis}>Read as unsigned</button><button class="chip-opt" data-view="signed" aria-pressed="${view === 'signed'}" ${dis}>Read as signed</button></div>
        <div class="toggle-row"><button class="btn primary" id="add" ${dis}>Add A + B</button><button class="btn chip" id="allOn" ${dis}>All of A on</button><button class="btn chip" id="clear" ${dis}>Clear A</button></div>`;
    } else {
      const sel = (id, v) => `<select id="${id}" ${dis} style="font:inherit;padding:6px 10px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--ink)">${D.fractions.map((n) => `<option ${n === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
      h += `<div class="toggle-row" style="align-items:center"><label>First ${sel('fx', frac.x)}</label> + <label>Second ${sel('fy', frac.y)}</label></div><button class="btn primary" id="cmp" ${dis}>Compare with ${target()}</button>`;
    }
    act.innerHTML = h;
    if (same) act.querySelector(same)?.focus({ preventScroll: true });
  }
  const refresh = () => { draw(); ui(); };

  function onBit(id) {
    if (busy || pending) return;
    const i = +id[1];
    if (id[0] === 'A') a = flip(a, i); else b = flip(b, i);
    shownCols = 0;
    if (!adding()) {
      const was = built; if (a === '01100100') { built = true; ready = 0; }
      if (built && a === '01000100') {
        ms.done('build'); a = '01100100'; b = D.b;
        say('`d` is 100 and `D` is 68. Only the **32** switch changed: that one bit separates small letters from capitals. Now a second byte, **B = 1**, has joined. Press **Add** to see 100 + 1, then look for the A that rolls over.');
      } else if (built && !was) say('64 + 32 + 4 = **100**. Read as text it is `d`. Now flip one switch to get `D`.');
      else if (built) say(`That gives ${unsigned(a)}${readByte(a).char ? `, the letter \`${readByte(a).char}\`` : ''}. Capital \`D\` is 32 less than \`d\`. Start from 100 and flip a single switch.`);
      else say(`The **${PLACE[i]}** switch is ${a[i] === '1' ? 'on: it adds' : 'off: it no longer adds'} ${PLACE[i]}. The byte is ${unsigned(a)}.`);
    } else say(`A is **${neg(val(a))}** and B is **${neg(val(b))}** when read as ${view}. Press **Add** to work out the sum.`);
    refresh();
  }

  async function runAdd() {
    busy = true; shownCols = 0; ui();
    for (let n = 1; n <= 8; n++) { shownCols = n; draw(); if (!reducedMotion) await new Promise((r) => setTimeout(r, 130)); if (!alive) return; }
    busy = false; const R = add(a, b);
    const isRoll = a === '11111111' && b === '00000001', isNeg = a === '01111111' && b === '00000001';
    let s = view === 'unsigned'
      ? (R.carryOut ? `The carry left the last place and there is **no ninth switch**, so 256 was lost: ${unsigned(a) + unsigned(b)} − 256 = **${R.unsigned}**.` : `No carry left the byte, so **${R.unsigned}** is the true answer.`)
      : (R.signedOverflow ? `The true answer, ${neg(signed(a) + signed(b))}, does not fit in −128 to 127. The byte reads **${neg(R.signed)}**.` : `The true answer, **${neg(R.signed)}**, fits in −128 to 127${R.carryOut ? '. A carry was lost, and it did no harm in this reading' : ''}.`);
    if (isRoll) { rolled = view === 'unsigned' || rolled; s += view === 'unsigned' ? ' This is the **odometer**. Now switch the reading to **signed** without changing any bits.' : ' Read it as unsigned too.'; }
    if (isNeg && ms.has('roll')) { flipped = view === 'signed' || flipped; s += view === 'signed' ? ' The carry landed on the **−128 place**. Now read the same bits as **unsigned**.' : ' Now read it as signed.'; }
    say(s); refresh();
  }
  function setView(v) {
    view = v;
    const isRoll = a === '11111111' && b === '00000001' && shownCols === 8, isNeg = a === '01111111' && b === '00000001' && shownCols === 8;
    if (isRoll && v === 'signed' && rolled) { ms.done('roll'); say('Read as signed, `11111111` is **−1**, and −1 + 1 = 0 is **correct**. The bits are the same; only the reading decides whether something went wrong. The red mark on the circle has moved. Can you cross it?'); }
    else if (isNeg && ms.has('roll') && v === 'unsigned' && flipped) { ms.done('neg'); say('Read as unsigned, the same sum is 127 + 1 = **128**, which is correct. Each reading has its own weak spot. Now open **Fractions**.'); }
    else say(v === 'signed' ? 'The first place is now worth **−128**. No bit has changed. The red mark has moved to between 127 and −128.' : 'The first place is worth **128** again. The red mark is between 255 and 0.');
    if (isRoll && v === 'unsigned') rolled = true;
    if (isNeg && v === 'signed') flipped = true;
    refresh();
  }
  const asked = new Set();
  function wantAdd() {
    const k = `${a}${view}`;
    if (b === '00000001' && !asked.has(k) && ((a === '11111111' && view === 'unsigned') || (a === '01111111' && view === 'signed'))) {
      asked.add(k);
      pending = { go: runAdd, right: view === 'signed' ? '−128' : '0', q: view === 'signed' ? 'Predict: what will the signed byte hold after 127 + 1?' : 'Predict: what will the byte hold after 255 + 1?', opts: view === 'signed' ? ['128', '0', '−128'] : ['256', '0', '255'] };
      say('Make a prediction first.'); ui(); return;
    }
    runAdd();
  }
  function compare() {
    const { x, y } = frac, c = target(), r = sumCheck(x, y, c), ex = (n) => double(n).exact === String(n);
    frac.res = r;
    if (!r.equal) { if ([x, y].sort().join() === '0.1,0.2') sawMiss = true; say(`The computer added the two **stored** values and rounded the result again. It landed ${r.steps} step${r.steps > 1 ? 's' : ''} away from the stored ${c}, so \`==\` says **false**. Now look for two numbers marked **exact**.`); }
    else if (ex(x) && ex(y)) { if (sawMiss) ms.done('frac'); say(`Both numbers are made of halves, quarters or eighths, so they are stored **exactly** and the sum is exact.${sawMiss ? '' : ' Now try 0.1 + 0.2.'}`); }
    else say(`\`==\` says **true**, but look at the labels: at least one number was **rounded**. The small errors happened to disappear when the sum was rounded. Find a pair where both are exact.`);
    refresh();
  }

  S.on(g, 'click', (e) => { const n = e.target.closest('[data-bit]'); if (n) onBit(n.getAttribute('data-bit')); });
  S.on(g, 'keydown', (e) => { const n = e.target.closest('[data-bit]'); if (n && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onBit(n.getAttribute('data-bit')); } });
  S.on(controls, 'change', (e) => { if (e.target.id === 'fx') frac.x = +e.target.value; else if (e.target.id === 'fy') frac.y = +e.target.value; else return; frac.res = null; say('Look at the labels **exact** and **rounded** before you compare.'); refresh(); });
  S.on(controls, 'click', (e) => {
    const t = e.target.closest('button'); if (!t || busy) return;
    if (t.dataset.pred) { const p = pending; pending = null; toastPred(t.dataset.pred === p.right); p.go(); return; }
    if (t.id === 'reset') { pending = null; a = D.a; b = D.b; view = 'unsigned'; shownCols = 0; built = false; frac = { x: 0.1, y: 0.2, res: null }; say(tab === 'bytes' ? 'Back to the worked example: the byte holds **100**.' : 'Back to 0.1 + 0.2.'); refresh(); return; }
    if (pending) return;
    if (t.id === 'clear') { a = '00000000'; shownCols = 0; say(adding() ? 'A is 0.' : 'All switches are off. Which three places add up to 100?'); refresh(); }
    if (t.id === 'allOn') { a = '11111111'; shownCols = 0; say(`Every switch of A is on: read as ${view}, that is **${neg(val(a))}**.`); refresh(); }
    if (t.id === 'add') wantAdd();
    if (t.dataset.view) setView(t.dataset.view);
    if (t.dataset.tab) { tab = t.dataset.tab; say(tab === 'frac' ? 'Two fractions, as a 64-bit computer stores them. Notice the word **rounded** beside 0.1. Do you expect 0.1 + 0.2 to equal 0.3? Press **Compare**.' : 'Back to the byte.'); refresh(); }
    if (t.id === 'cmp') compare();
  });
  const toastPred = (ok) => ctx.toast(ok ? 'You predicted it.' : 'Not that one. Watch the carries.', ok ? 'good' : undefined);

  say('The byte holds **100**, from the worked example. Click a switch to flip it, or press **Clear the byte** and build 100 yourself.');
  refresh();
  return { dispose() { alive = false; S.dispose(); } };
}
