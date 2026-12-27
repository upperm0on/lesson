// Lab 3 · The circuit board (2D). Three benches:
//   build  – place gates in fixed slots and wire them (click a start, click an end) until the column adds
//   chain  – three full adders in a row, stepped one gate delay at a time
//   memory – a D flip-flop with a D switch, a clock switch and its history over time
// Simplified: every gate has the same delay; the flip-flop's inside is hidden; real CPUs usually use faster adders.
import { createSvgStage } from '../core/stage2d.js';
import { missionList } from '../core/chart2d.js';
import { fmt } from '../ui/format.js';
import { GATES, flipFlop, isAdder, ripple, rippleFrames, truthTable } from '../sim/m3.js';

const SLOTS = [[150, 246], [150, 530], [300, 246], [300, 530], [450, 390], [450, 634]];
const GW = 74, GH = 56;
const IN = { a: [78, 262], b: [78, 616], cin: [78, 440] };
const OUT = { sum: [576, 274], carry: [576, 558] };
const NAME = { a: 'A', b: 'B', cin: 'carry in' };

/** Live values while the circuit is unfinished: a wire that depends on something missing (or on a loop) is null. */
export function live(circuit, values) {
  const out = {}, seen = new Set(), by = Object.fromEntries(circuit.gates.map((g) => [g.id, g]));
  const v = (w) => {
    if (w == null) return null;
    if (circuit.inputs.includes(w)) return values[w];
    if (w in out) return out[w];
    if (seen.has(w) || !by[w]) return null;
    seen.add(w);
    const xs = by[w].in.map(v);
    out[w] = xs.some((x) => x == null) ? null : GATES[by[w].type](...xs);
    return out[w];
  };
  circuit.gates.forEach((g) => v(g.id));
  return { wire: v };
}
/** Carry leaving each column at every gate step: the same unit-delay model as rippleFrames, which reports only the sums. */
export function carryFrames(a, b, width) {
  let cols = Array.from({ length: width }, () => ({ x: 0, n1: 0, n2: 0, o: 0 }));
  const frames = [cols.map((k) => k.o)];
  for (let t = 1; t <= 4 * width + 4; t++) {
    cols = cols.map((k, i) => { const A = (a >> i) & 1, B = (b >> i) & 1, c = i ? cols[i - 1].o : 0; return { x: A ^ B, n1: A & B, n2: k.x & c, o: k.n1 | k.n2 }; });
    frames.push(cols.map((k) => k.o));
  }
  return frames;
}

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const S = createSvgStage(canvas, { width: 860, height: 790 });
  const col = S.color, g = S.group();
  const blank = (inputs = ['a', 'b']) => ({ inputs, gates: [], outputs: { sum: null, carry: null } });
  let bench = 'build', C = blank(), val = { a: 1, b: 1, cin: 0 }, sel = null, nextId = 1, tested = null;
  let ch = { a: D.a, b: D.b, t: 0 }, ff = { q: 0, clk: 0 }, d = 0, hist = [{ d: 0, clk: 0, q: 0 }], pending = null, stored = false;
  const seenSums = new Set();

  const txt = (x, y, s, { size = 17, w = 400, f = 'ink-2', an = 'middle' } = {}, at = {}) => S.el('text', { x, y, 'text-anchor': an, style: `font-size:${size}px;font-weight:${w};fill:${col(f)}`, text: s, ...at }, g);
  const rect = (x, y, w, h, { fill = 'surface', stroke = 'line', op = 1, sw = 1.5, dash = '', r = 9 } = {}, at = {}) => S.el('rect', { x, y, width: w, height: h, rx: r, style: `fill:${col(fill)};fill-opacity:${op};stroke:${stroke === 'none' ? 'none' : col(stroke)};stroke-width:${sw}${dash ? `;stroke-dasharray:${dash}` : ''}`, ...at }, g);
  const path = (dd, tok, w = 3, dash = '') => S.el('path', { d: dd, style: `fill:none;stroke:${col(tok)};stroke-width:${w}${dash ? `;stroke-dasharray:${dash}` : ''}` }, g);
  const circ = (x, y, r, fill, stroke = 'ink-2', at = {}, op = 1) => S.el('circle', { cx: x, cy: y, r, style: `fill:${col(fill)};fill-opacity:${op};stroke:${col(stroke)};stroke-width:1.8`, ...at }, g);
  const lamp = (x, y, v, r = 15) => { circ(x, y, r, 'surface'); circ(x, y, r, v ? 'gold' : 'bg-2', 'ink-2', {}, v ? 0.55 : 1); txt(x, y + (r > 20 ? 10 : 6), v == null ? '?' : String(v), { size: r > 20 ? 28 : 17, w: 700, f: v == null ? 'muted' : 'ink' }); };
  const act3 = (attr, value, label) => ({ [attr]: value, role: 'button', tabindex: 0, class: 'pickable', 'aria-label': label });
  const wireTok = (v) => (v == null ? 'line' : v ? 'gold' : 'silver');

  // ── bench 1: build
  const outPin = (id) => { const s = C.gates.find((x) => x.id === id); return s ? [SLOTS[s.slot][0] + GW + 10, SLOTS[s.slot][1] + GH / 2] : IN[id]; };
  const inPin = (dst) => { if (dst.startsWith('out:')) return OUT[dst.slice(4)]; const [id, k] = dst.split(':'), s = C.gates.find((x) => x.id === id), [x, y] = SLOTS[s.slot]; return [x - 12, y + (s.type === 'NOT' ? 28 : +k ? 43 : 13)]; };
  const srcOf = (dst) => { if (dst.startsWith('out:')) return C.outputs[dst.slice(4)]; const [id, k] = dst.split(':'); return C.gates.find((x) => x.id === id).in[+k]; };
  const setDst = (dst, src) => { if (dst.startsWith('out:')) C.outputs[dst.slice(4)] = src; else { const [id, k] = dst.split(':'); C.gates.find((x) => x.id === id).in[+k] = src; } };

  function strip() {
    const R = ripple(D.a, D.b, D.width).columns, half = ms.has('half'), fullOk = ms.has('full');
    txt(20, 28, '3 + 1 from the worked example', { size: 17, w: 600, an: 'start', f: 'ink' });
    ['fours', 'twos', 'ones'].forEach((n, k) => {
      const i = 2 - k, c = R[i], x = 20 + k * 282, known = i === 0 ? half : fullOk;
      rect(x, 40, 254, 116, { fill: i === 0 && !half ? 'gold' : 'bg-2', op: i === 0 && !half ? 0.14 : 1, stroke: i === 0 && !half ? 'gold' : 'line', r: 12 });
      txt(x + 127, 66, `${n}: ${c.a} + ${c.b}${i ? ' + carry in' : ''}`, { size: 17, w: 600, f: 'ink' });
      lamp(x + 78, 100, known ? c.cout : null); lamp(x + 176, 100, known ? c.sum : null);
      txt(x + 78, 144, 'carry', { size: 17 }); txt(x + 176, 144, 'sum', { size: 17 });
    });
  }
  function drawBuild() {
    strip();
    rect(6, 172, 630, 538, { fill: 'bg-2', op: 0.5, r: 14 });
    const L = live(C, val);
    const wires = [...C.gates.flatMap((x) => x.in.map((_, k) => `${x.id}:${k}`)), 'out:sum', 'out:carry'];
    wires.forEach((dst) => {
      const s = srcOf(dst); if (s == null) return;
      const [x1, y1] = outPin(s), [x2, y2] = inPin(dst), m = Math.max(36, Math.abs(x2 - x1) * 0.4), v = L.wire(s);
      path(`M${x1},${y1} C${x1 + m},${y1} ${x2 - m},${y2} ${x2},${y2}`, 'surface', 7); path(`M${x1},${y1} C${x1 + m},${y1} ${x2 - m},${y2} ${x2},${y2}`, wireTok(v), 3.5);
    });
    // empty slots show where the next gate goes
    SLOTS.forEach(([x, y], i) => { if (!C.gates.some((s) => s.slot === i)) rect(x, y, GW, GH, { fill: 'none', op: 0, dash: '4 5' }); });
    C.inputs.forEach((k) => {
      const [x, y] = IN[k];
      rect(20, y - 20, 40, 40, { fill: val[k] ? 'gold' : 'surface', op: val[k] ? 0.55 : 1, stroke: 'ink-2' }, act3('data-in', k, `${NAME[k]} is ${val[k]}. Press to change it`));
      txt(40, y + 7, String(val[k]), { size: 20, w: 700, f: 'ink' }, { 'pointer-events': 'none' });
      txt(24, y - 28, NAME[k], { size: 17, w: 600, an: 'start', f: 'ink' });
      pin('src', k, x, y, L.wire(k), `start a wire at ${NAME[k]}`);
    });
    C.gates.forEach((s) => {
      const [x, y] = SLOTS[s.slot], v = L.wire(s.id), dd = symbol(s.type, x, y);
      S.el('path', { d: dd, style: `fill:${col('surface')};stroke:none` }, g);
      S.el('path', { d: dd, style: `fill:${col('part-think')};fill-opacity:.14;stroke:${col('part-think')};stroke-width:2.2` }, g);
      if (s.type === 'XOR') path(`M${x - 8},${y} q${GW * 0.25},${GH / 2} 0,${GH}`, 'part-think', 2.2);
      txt(x + GW / 2 - (s.type === 'AND' ? 4 : 0), y + GH / 2 + 5, s.type, { size: 17, w: 700, f: 'ink' });
      s.in.forEach((_, k) => { const [px, py] = inPin(`${s.id}:${k}`); pin('dst', `${s.id}:${k}`, px, py, L.wire(s.in[k]), `end a wire at input ${k + 1} of ${s.type}`); });
      const [ox, oy] = outPin(s.id); pin('src', s.id, ox, oy, v, `start a wire at the output of ${s.type}`);
      circ(x + GW / 2, y - 12, 10, 'surface', 'line', act3('data-del', s.id, `remove this ${s.type}`)); txt(x + GW / 2, y - 7, '×', { size: 17, w: 700, f: 'bad' }, { 'pointer-events': 'none' });
    });
    Object.keys(OUT).forEach((k) => { const [x, y] = OUT[k], v = L.wire(C.outputs[k]); path(`M${x},${y} H${x + 24}`, wireTok(v)); lamp(x + 38, y, v); txt(x + 30, y + 42, k, { size: 17, w: 600, f: 'ink' }); pin('dst', `out:${k}`, x, y, v, `end a wire at the ${k} light`); });
    drawTable();
  }
  function pin(kind, id, x, y, v, label) {
    const chosen = sel && sel.kind === kind && sel.id === id, want = sel && sel.kind !== kind;
    if (want) circ(x, y, 14, 'accent', 'none', {}, 0.18);
    circ(x, y, chosen ? 9 : 7, chosen ? 'accent' : v ? 'gold' : 'surface', want || chosen ? 'accent' : 'ink-2');
    S.el('circle', { cx: x, cy: y, r: 14, style: 'fill:transparent', ...act3(kind === 'src' ? 'data-src' : 'data-dst', id, label) }, g);
  }
  function symbol(t, x, y) {
    if (t === 'AND') return `M${x},${y} h${GW - GH / 2} a${GH / 2},${GH / 2} 0 0 1 0,${GH} h${-(GW - GH / 2)} z`;
    if (t === 'NOT') return `M${x},${y} L${x + GW},${y + GH / 2} L${x},${y + GH} z`;
    return `M${x},${y} q${GW * 0.55},0 ${GW},${GH / 2} q${-GW * 0.45},${GH / 2} ${-GW},${GH / 2} q${GW * 0.25},${-GH / 2} 0,${-GH} z`;
  }
  function drawTable() {
    const n = C.inputs.length, rows = truthTable({ inputs: C.inputs, gates: [], outputs: {} }), heads = [...C.inputs.map((k) => (k === 'cin' ? 'in' : k.toUpperCase())), 'car.', 'sum'];
    const w = 206 / heads.length, x0 = 648;
    txt(x0, 192, tested ? 'Every row, tested' : 'What the board must do', { size: 17, w: 600, an: 'start', f: 'ink' });
    heads.forEach((s, i) => { rect(x0 + i * w, 206, w, 34, { fill: 'bg-2', r: 0 }); txt(x0 + (i + 0.5) * w, 229, s, { size: 17, w: 600, f: 'ink' }); });
    rows.forEach((r, ri) => {
      const total = C.inputs.reduce((s, k) => s + r.inputs[k], 0), want = [total >> 1, total & 1], got = tested?.[ri], y = 240 + ri * 34;
      const now = C.inputs.every((k) => r.inputs[k] === val[k]);
      [...C.inputs.map((k) => r.inputs[k]), ...want].forEach((v, i) => {
        const o = i - n, bad = got && o >= 0 && got[o] !== want[o];
        rect(x0 + i * w, y, w, 34, { fill: o >= 0 && got ? (bad ? 'bad' : 'good') : now ? 'mark' : 'surface', op: o >= 0 && got ? 0.18 : 1, r: 0 });
        txt(x0 + (i + 0.5) * w, y + 23, bad ? `${got[o] ?? '?'}≠${v}` : String(v), { size: 17, w: o >= 0 ? 700 : 400, f: bad ? 'bad' : 'ink' });
      });
    });
    const y = 240 + rows.length * 34 + 28;
    if (tested) { txt(x0, y, 'green: the board is right', { size: 17, an: 'start', f: 'good' }); if (!isAdder(C)) txt(x0, y + 24, '0≠1: gives 0, needs 1', { size: 17, an: 'start', f: 'bad' }); }
    else txt(x0, y, 'yellow: inputs set now', { size: 17, an: 'start', f: 'muted' });
    txt(x0, 642, 'gold wire: 1', { size: 17, an: 'start' }); txt(x0, 667, 'grey wire: 0', { size: 17, an: 'start' }); txt(x0, 692, 'faint wire: nothing yet', { size: 17, an: 'start' });
  }

  // ── bench 2: chain
  const settle = () => rippleFrames(ch.a, ch.b, D.width);
  function drawChain() {
    const F = settle(), t = Math.min(ch.t, F.settledAt), K = carryFrames(ch.a, ch.b, D.width)[t], bits = F.frames[t], end = t === F.settledAt && ch.t >= F.settledAt;
    const b3 = (n) => n.toString(2).padStart(D.width, '0');
    txt(430, 32, `${ch.a} + ${ch.b}   (${b3(ch.a)} + ${b3(ch.b)})`, { size: 20, w: 600, f: 'ink' });
    ['fours', 'twos', 'ones'].forEach((n, k) => {
      const i = 2 - k, x = 110 + k * 250, A = (ch.a >> i) & 1, B = (ch.b >> i) & 1, cin = i ? K[i - 1] : 0, s = +bits[k];
      txt(x + 75, 66, n, { size: 17, w: 600, f: 'ink' });
      path(`M${x + 42},104 V136`, wireTok(A)); path(`M${x + 108},104 V136`, wireTok(B)); lamp(x + 42, 90, A); lamp(x + 108, 90, B); txt(x + 75, 97, '+', { size: 18, w: 700 });
      rect(x, 136, 150, 70, { fill: 'surface', r: 12 }); rect(x, 136, 150, 70, { fill: 'part-think', op: 0.12, stroke: 'part-think', r: 12 }); txt(x + 75, 168, 'full adder', { size: 17, w: 600, f: 'ink' }); txt(x + 75, 188, '5 gates', { size: 17 });
      path(`M${x + 75},206 V240`, wireTok(s)); lamp(x + 75, 258, s, 18);
      path(`M${x + (k === 2 ? 190 : 250)},172 H${x + 150}`, wireTok(cin), 5); txt(x + (k === 2 ? 178 : 200), 160, k === 2 ? 'in 0' : `carry ${cin}`, { size: 17, w: 600, f: cin ? 'ink' : 'muted' });
      if (k === 0) { path(`M${x},172 H${x - 50}`, wireTok(K[2]), 5); txt(x - 42, 160, `carry ${K[2]}`, { size: 17, w: 600, f: K[2] ? 'ink' : 'muted' }); }
    });
    txt(20, 264, 'sum', { size: 17, w: 600, an: 'start', f: 'ink' });
    txt(430, 374, 'The three sum lights after each gate step', { size: 17, w: 600, f: 'ink' });
    const w = Math.min(100, 820 / F.frames.length), x0 = 430 - (w * F.frames.length) / 2;
    F.frames.forEach((f, i) => {
      const x = x0 + i * w, vis = i <= t;
      rect(x + 3, 400, w - 6, 140, { fill: vis ? 'bg-2' : 'surface', stroke: i === t ? 'accent' : 'line', sw: i === t ? 2.5 : 1.5, dash: vis ? '' : '4 4' });
      txt(x + w / 2, 430, i ? `step ${i}` : 'start', { size: 17, f: 'muted' });
      if (vis) { txt(x + w / 2, 478, f, { size: 24, w: 700, f: 'ink' }); txt(x + w / 2, 516, `reads ${parseInt(f, 2)}`, { size: 17, f: i === F.settledAt && end ? 'good' : 'ink-2', w: i === F.settledAt && end ? 700 : 400 }); }
    });
    const r = ripple(ch.a, ch.b, D.width);
    rect(110, 570, 640, 120, { fill: end ? 'good' : 'bg-2', op: end ? 0.13 : 1, stroke: end ? 'good' : 'line', r: 12 });
    txt(430, 620, end ? `Settled after ${F.settledAt} gate step${F.settledAt === 1 ? '' : 's'}: ${r.carryOut ? `carry 1, sum ${r.bits}` : r.bits} = ${ch.a + ch.b}` : 'Still settling: do not read the answer yet', { size: 21, w: 600, f: 'ink' });
    txt(430, 656, end ? `${r.carries} carr${r.carries === 1 ? 'y' : 'ies'} made${r.carryOut ? '; the last one is worth 8 and needs a fourth place' : ''}` : 'Every gate takes one step to react to its inputs', { size: 17 });
  }

  // ── bench 3: memory
  function drawMemory() {
    const cy = 116;
    rect(90, 76, 60, 60, { fill: d ? 'gold' : 'surface', op: d ? 0.55 : 1, stroke: 'ink-2' }); txt(120, 115, String(d), { size: 26, w: 700, f: 'ink' }); txt(120, 62, 'D (offered)', { size: 17, w: 600, f: 'ink' });
    rect(90, 188, 60, 60, { fill: ff.clk ? 'gold' : 'surface', op: ff.clk ? 0.55 : 1, stroke: 'ink-2' }); txt(120, 227, String(ff.clk), { size: 26, w: 700, f: 'ink' }); txt(120, 274, 'Clock', { size: 17, w: 600, f: 'ink' });
    path(`M150,106 H330`, wireTok(d), 5); path('M150,218 H330', wireTok(ff.clk), 5);
    rect(330, 70, 210, 184, { fill: 'part-think', op: 0.1, stroke: 'part-think', r: 14 }); txt(435, 150, 'Flip-flop', { size: 20, w: 700, f: 'ink' }); txt(435, 176, 'copies D only when', { size: 17 }); txt(435, 195, 'the clock goes 0 to 1', { size: 17 });
    path(`M540,${cy + 46} H650`, wireTok(ff.q), 5); lamp(686, cy + 46, ff.q, 36); txt(686, cy + 108, 'Q (stored)', { size: 17, w: 600, f: 'ink' });
    // history
    const H = hist.slice(-14), X = (i) => 130 + i * 50;
    txt(20, 340, 'What has happened so far (newest on the right)', { size: 17, w: 600, an: 'start', f: 'ink' });
    [['clk', 'Clock', 'ink-2', 428], ['d', 'D', 'part-find', 530], ['q', 'Q', 'part-think', 632]].forEach(([k, n, tok, y]) => {
      txt(20, y - 8, n, { size: 17, w: 600, an: 'start', f: 'ink' });
      [0, 1].forEach((v) => txt(112, y - v * 36 + 5, String(v), { size: 17, f: 'muted' }));
      let dd = ''; H.forEach((h, i) => { const yy = y - h[k] * 36; dd += i ? ` V${yy} H${X(i + 1)}` : `M${X(0)},${yy} H${X(1)}`; });
      path(dd, tok, 4);
    });
    H.forEach((h, i) => { if (i && !H[i - 1].clk && h.clk) { path(`M${X(i)},382 V646`, 'hot', 2, '5 4'); txt(X(i), 376, 'copy', { size: 17, w: 600, f: 'hot' }); } });
    txt(430, 694, 'Q moves only on an orange line. D may change at any time.', { size: 17 });
  }

  function draw() {
    const e = g.contains(document.activeElement) ? document.activeElement : null, k = e && ['data-src', 'data-dst', 'data-in', 'data-del'].find((n) => e.hasAttribute(n)), q = k && `[${k}="${e.getAttribute(k)}"]`;
    S.clear(g); ({ build: drawBuild, chain: drawChain, memory: drawMemory })[bench]();
    if (q) g.querySelector(q)?.focus();
  }

  // ── controls
  controls.innerHTML = '<style>#ms li:not(.now):not(.done){display:none}#ms li.done{padding:3px 10px}#ms li.done span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}</style><ul class="missions" id="ms"></ul><div class="readout" id="read" aria-live="polite"></div><div id="act" class="lab-controls"></div><button class="btn chip" id="reset">Reset this bench</button>';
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
    { id: 'half', text: 'Build a **half adder** for the ones column, using two gates.' },
    { id: 'full', text: 'Add the **carry in**, so that the board can do every column.' },
    { id: 'chain', text: 'Chain three columns. Let **3 + 1** settle, then a sum that makes **no carry**.' },
    { id: 'store', text: 'Store a **1**, then change D to 0 **without losing it**.' },
  ], () => ctx.complete('You built an adder and a memory from simple rules.'));

  function ui() {
    const f = act.contains(document.activeElement) ? document.activeElement : null, same = f && (f.id ? `#${f.id}` : f.dataset.add ? `[data-add="${f.dataset.add}"]` : f.dataset.bench ? `[data-bench="${f.dataset.bench}"]` : null);
    const open = { build: true, chain: ms.has('full'), memory: ms.has('chain') }, p = pending ? 'disabled' : '';
    let h = open.chain ? `<div class="toggle-row" role="group" aria-label="Bench">${[['build', 'Build'], ['chain', 'Chain'], ['memory', 'Memory']].filter(([k]) => open[k]).map(([k, n]) => `<button class="chip-opt" data-bench="${k}" aria-pressed="${bench === k}" ${p}>${n}</button>`).join('')}</div>` : '';
    if (bench === 'build') {
      const no = C.gates.length >= SLOTS.length ? 'disabled' : '';
      h += `<div><p style="font-weight:600;margin-bottom:6px">Place a gate</p><div class="toggle-row">${['XOR', 'AND', 'OR', 'NOT'].map((t) => `<button class="chip-opt" data-add="${t}" ${no}>${t}</button>`).join('')}</div></div>
        <div class="toggle-row"><button class="btn primary" id="test">Test every row</button><button class="btn chip" id="hint">Give me a hint</button></div>`;
    } else if (bench === 'chain') {
      h += `<label class="slider"><span>A</span><input type="range" id="na" min="0" max="7" value="${ch.a}"><output>${ch.a}</output></label><label class="slider"><span>B</span><input type="range" id="nb" min="0" max="7" value="${ch.b}"><output>${ch.b}</output></label>
        <div class="toggle-row"><button class="btn primary" id="step" ${ch.t >= settle().settledAt ? 'disabled' : ''}>One gate step</button><button class="btn chip" id="again">Back to the start</button></div>`;
    } else {
      h += pending ? `<div><p style="font-weight:600;margin-bottom:6px">Predict: D is now 0. What does Q show?</p><div class="toggle-row"><button class="chip-opt" data-pred="0">0</button><button class="chip-opt" data-pred="1">1</button></div></div>`
        : `<div class="toggle-row"><button class="btn chip" id="dsw">Change D to ${1 - d}</button><button class="btn primary" id="clk">Clock: ${ff.clk} to ${1 - ff.clk}</button></div>`;
    }
    act.innerHTML = h;
    if (same) act.querySelector(same)?.focus({ preventScroll: true });
  }
  const refresh = () => { draw(); ui(); };
  const intro = {
    build: () => say(C.inputs.length === 3 ? 'The board has a third input, **carry in**. Keep what you have and add to it.' : 'The ones column of 3 + 1 is empty. The table on the right shows what your board must do. **Place a gate**, then click a round pin where a wire starts and a pin where it ends.'),
    chain: () => say('Three copies of a full adder, set to **3 + 1**. All wires start at 0. Press **One gate step** and watch the carry move left.'),
    memory: () => say('This flip-flop holds 0. Offer it a 1: change **D**, then move the **clock** from 0 to 1.'),
  };

  function pick(kind, id) {
    if (!sel || sel.kind === kind) {
      sel = { kind, id };
      say(kind === 'src' ? 'Wire started. Now click the pin where it should **end**.' : 'Now click the pin where this wire should **start**.');
    } else {
      const src = kind === 'src' ? id : sel.id, dst = kind === 'dst' ? id : sel.id; sel = null; tested = null;
      const old = srcOf(dst); setDst(dst, src);
      if (hasLoop()) { setDst(dst, old); say('That wire would feed a gate back into itself. Loops are how circuits **remember**, and you will meet one later. An adder must not have one, so the wire was not added.'); }
      else say('Connected. Click A or B to change the inputs and see the wire carry a different bit. When everything is wired, **test every row**.');
    }
    refresh();
  }
  function hasLoop() {
    const by = Object.fromEntries(C.gates.map((x) => [x.id, x]));
    const go = (w, path0) => by[w] ? path0.includes(w) || by[w].in.some((v) => go(v, [...path0, w])) : false;
    return C.gates.some((x) => go(x.id, []));
  }
  function test() {
    const L = truthTable({ inputs: C.inputs, gates: [], outputs: {} }).map((r) => { const l = live(C, r.inputs); return [l.wire(C.outputs.carry), l.wire(C.outputs.sum)]; });
    tested = L;
    const loose = C.gates.some((x) => x.in.some((v) => v == null)), missing = Object.values(C.outputs).some((v) => v == null);
    if (missing) say('One of the lights on the right has no wire yet, so the board gives no answer. Each light needs a wire from a gate.');
    else if (loose) say('One gate has an input with no wire. Connect it, or remove the gate with **×**.');
    else if (isAdder(C)) {
      if (C.inputs.length === 2) {
        ms.done('half'); C = { ...C, inputs: ['a', 'b', 'cin'] }; tested = null; val = { a: 1, b: 0, cin: 1 };
        say('All four rows are right: a **half adder**. It gives 1 + 1 = `10`, so the ones column is done. The twos column also receives a carry, so a third input, **carry in**, has appeared. Keep your two gates. Now add **carry in** to the sum you already have.');
      } else { ms.done('full'); say('All eight rows are right: a **full adder**. It can do any column, so the strip above is complete. Open **Chain** to put three of them in a row.'); }
    } else {
      const rows = truthTable({ inputs: C.inputs, gates: [], outputs: {} }), i = rows.findIndex((r, k) => { const t = Object.values(r.inputs).reduce((s, v) => s + v, 0); return L[k][0] !== t >> 1 || L[k][1] !== (t & 1); });
      const r = rows[i].inputs, t = Object.values(r).reduce((s, v) => s + v, 0); val = { ...val, ...r };
      say(`Not yet. The first wrong row is **${C.inputs.map((k) => `${NAME[k]} ${r[k]}`).join(', ')}**. It has ${t} one${t === 1 ? '' : 's'}, so it needs carry ${t >> 1}, sum ${t & 1}. The board gives carry ${L[i][0]}, sum ${L[i][1]}. The inputs are now set to that row, so you can follow the wires.`);
    }
    sel = null; refresh();
  }
  function hint() {
    if (C.inputs.length === 2) {
      const has = (t) => C.gates.some((x) => x.type === t);
      say(!has('XOR') ? 'Look at the **sum** column: it is 1 when exactly one input is 1. Which gate follows that rule? It is the stair light.' : !has('AND') ? 'Now the **carry** column: it is 1 only when both inputs are 1. Which gate is that?' : 'Both gates need **both** inputs. One pin can start several wires: A goes to XOR and to AND, and so does B. Then wire XOR to **sum** and AND to **carry**.');
    } else {
      const x = C.gates.filter((k) => k.type === 'XOR').length, n = C.gates.filter((k) => k.type === 'AND').length, o = C.gates.some((k) => k.type === 'OR');
      say(x < 2 ? 'You have A + B. Add **carry in** to that sum with a **second half adder**. It starts with another XOR: its inputs are the first XOR’s output and carry in.' : n < 2 ? 'The second half adder also needs its AND, with the same two inputs as the second XOR.' : !o ? 'Either half adder may make a carry. Which gate gives 1 when **at least one** input is 1?' : 'Check the lights: **sum** comes from the second XOR, and **carry** from the OR of the two ANDs.');
    }
  }
  function chainMoved() {
    const F = settle(), r = ripple(ch.a, ch.b, D.width);
    if (ch.t < F.settledAt) {
      const now = parseInt(F.frames[ch.t], 2);
      say(now === ch.a + ch.b ? `The lights read **${now}**, but some gates are still changing, so nobody can be sure yet.` : `Step ${ch.t}. The lights read **${now}**, which is not the answer. ${ch.t < 2 ? 'The gates have only just seen their inputs.' : 'A carry is still on its way to the left.'}`); return;
    }
    if (ch.a === 3 && ch.b === 1) seenSums.add('carry');
    if (ch.a && ch.b && !r.carries) seenSums.add('none');
    let s = `Settled after **${F.settledAt} steps** with ${r.carries} carr${r.carries === 1 ? 'y' : 'ies'}.`;
    if (seenSums.size === 2) { ms.done('chain'); s += ' With no carry to wait for, a sum settles in 2 steps; 3 + 1 needed 5. The clock must allow for the **slowest** case. Now open **Memory**, the part that waits for the clock.'; }
    else if (seenSums.has('carry')) s += ' Now choose two numbers, neither of them 0, with **no column holding two 1s**. Will it settle sooner?';
    else s += ' Set A to 3 and B to 1 to see the worked example.';
    say(s);
  }
  function memAct(kind) {
    const was = { ...ff, d };
    if (kind === 'd') d = 1 - d; else ff = flipFlop(ff, { d, clk: 1 - ff.clk });
    hist.push({ d, clk: ff.clk, q: ff.q });
    if (kind === 'd' && d === 0 && ff.q === 1 && !ms.has('store') && !stored) { stored = true; pending = true; hist.pop(); d = 1; say('You are about to take the 1 away from D. Decide what Q will do **before** you see it.'); refresh(); return; }
    if (kind === 'd') say(ff.q === d ? `D is ${d}. Q already holds ${ff.q}.` : `D is now ${d}, but Q still holds **${ff.q}**. ${ff.clk ? 'The clock is already at 1. It must fall to 0 and rise again before D is copied.' : 'D is only an offer until the clock rises.'}`);
    else if (was.clk === 0) say(`The clock went **0 to 1**, so Q copied D: Q is **${ff.q}**.${ff.q && !ms.has('store') ? ' Now change D back to 0.' : ''}`);
    else say('The clock fell to 0. Nothing is copied on the way down, so Q keeps its bit.');
    refresh();
  }

  S.on(g, 'click', (e) => stageAct(e.target));
  S.on(g, 'keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); stageAct(e.target); } });
  function stageAct(t) {
    const at = (k) => t.getAttribute?.(k);
    if (at('data-src')) pick('src', at('data-src'));
    else if (at('data-dst')) pick('dst', at('data-dst'));
    else if (at('data-in')) { const k = at('data-in'); val[k] = 1 - val[k]; const l = live(C, val), s = l.wire(C.outputs.sum), c = l.wire(C.outputs.carry); say(`${NAME[k]} is now ${val[k]}.${s != null && c != null ? ` The board gives carry ${c}, sum ${s}.` : ' Follow the wire that changed colour.'}`); refresh(); }
    else if (at('data-del')) { const id = at('data-del'); C.gates = C.gates.filter((x) => x.id !== id).map((x) => ({ ...x, in: x.in.map((v) => (v === id ? null : v)) })); Object.keys(C.outputs).forEach((k) => { if (C.outputs[k] === id) C.outputs[k] = null; }); sel = null; tested = null; say('Gate removed, with its wires.'); refresh(); }
  }
  S.on(controls, 'input', (e) => { if (e.target.id !== 'na' && e.target.id !== 'nb') return; ch[e.target.id === 'na' ? 'a' : 'b'] = +e.target.value; ch.t = 0; e.target.nextElementSibling.textContent = e.target.value; controls.querySelector('#step').disabled = settle().settledAt === 0; say(`${ch.a} + ${ch.b}. All wires are back at 0.`); draw(); });
  S.on(controls, 'click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.pred) { pending = null; const ok = b.dataset.pred === '1'; d = 0; hist.push({ d, clk: ff.clk, q: ff.q }); ms.done('store'); say(`${ok ? '**You predicted it.**' : '**Look again:**'} Q still shows **1**. D changed, but the clock did not go from 0 to 1, so nothing was copied. The bit is **stored**. To replace it with the 0, bring the clock down and up again.`); refresh(); return; }
    if (b.id === 'reset') { pending = null; stored = false; sel = null; tested = null; if (bench === 'build') { C = blank(C.inputs); } if (bench === 'chain') ch = { a: D.a, b: D.b, t: 0 }; if (bench === 'memory') { ff = { q: 0, clk: 0 }; d = 0; hist = [{ d: 0, clk: 0, q: 0 }]; } intro[bench](); refresh(); return; }
    if (pending) return;
    if (b.dataset.bench) { bench = b.dataset.bench; sel = null; intro[bench](); refresh(); }
    if (b.dataset.add) {
      const slot = SLOTS.findIndex((_, i) => !C.gates.some((x) => x.slot === i)); if (slot < 0) return;
      const t = b.dataset.add; C.gates.push({ id: `g${nextId++}`, type: t, in: t === 'NOT' ? [null] : [null, null], slot }); tested = null;
      say({ XOR: '**XOR** gives 1 when exactly one input is 1.', AND: '**AND** gives 1 only when both inputs are 1.', OR: '**OR** gives 1 when at least one input is 1.', NOT: '**NOT** turns a 1 into a 0 and a 0 into a 1. An adder can be built without it.' }[t] + ' Now wire its inputs, on the left, and its output, on the right.'); refresh();
    }
    if (b.id === 'test') test();
    if (b.id === 'hint') hint();
    if (b.id === 'step') { ch.t += 1; chainMoved(); refresh(); }
    if (b.id === 'again') { ch.t = 0; say('All wires are back at 0.'); refresh(); }
    if (b.id === 'dsw') memAct('d');
    if (b.id === 'clk') memAct('clk');
  });

  intro.build(); refresh();
  return S;
}
