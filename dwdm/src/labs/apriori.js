// Lab 8 — Apriori on the itemset lattice (2D Hasse diagram, as drawn in every textbook).
// Count level by level; whole branches above a rare set are skipped. Then mine rules.
import { createSvgStage, ease } from '../core/stage2d.js';
import { esc, fmt } from '../ui/format.js';

const combos = (arr, k) => (k === 0 ? [[]] : arr.flatMap((x, i) => combos(arr.slice(i + 1), k - 1).map((c) => [x, ...c])));
const key = (s) => s.join(' + ');

/** Pure Apriori: returns per-level { counted, skipped, frequent } and the frequent sets. */
export function apriori(items, baskets, minSup) {
  const B = baskets.map((b) => new Set(b));
  const support = (s) => B.filter((b) => s.every((x) => b.has(x))).length;
  const levels = [], freq = [];
  for (let k = 1; k <= 3; k++) {
    const all = combos(items, k);
    const prev = new Set(freq.filter((s) => s.length === k - 1).map(key));
    const cands = k === 1 ? all : all.filter((s) => combos(s, k - 1).every((sub) => prev.has(key(sub))));
    const f = cands.filter((s) => support(s) >= minSup);
    freq.push(...f);
    levels.push({ k, all: all.length, counted: cands.length, frequent: f.length, cands });
    if (!f.length) break;
  }
  return { levels, freq, support };
}

export function mount({ canvas, controls }, ctx) {
  const { items, baskets, minConf, minLift } = ctx.data;
  const N = baskets.length;
  const short = Object.fromEntries(items.map((it) => [it, ctx.data.short?.[it] || it.slice(0, 2)]));
  const S = createSvgStage(canvas, { width: 800, height: 560 });
  const col = (t) => S.color(t);
  const LEVELS = [1, 2, 3].map((k) => combos(items, k));
  const Y = [480, 300, 120], LW = [770, 770, 770];
  const pos = (li, i) => [15 + (LW[li] / LEVELS[li].length) * (i + 0.5), Y[li]];
  const B = baskets.map((b) => new Set(b));
  const support = (s) => B.filter((b) => s.every((x) => b.has(x))).length;

  S.el('text', { x: 12, y: Y[2] - 34, style: `font-size:13px;font-weight:600;fill:${col('muted')}`, text: 'Triples (35)' }, S.svg);
  S.el('text', { x: 12, y: Y[1] - 34, style: `font-size:13px;font-weight:600;fill:${col('muted')}`, text: 'Pairs (21)' }, S.svg);
  S.el('text', { x: 12, y: Y[0] - 34, style: `font-size:13px;font-weight:600;fill:${col('muted')}`, text: 'Single items (7)' }, S.svg);
  const legend = S.group();
  [['part-listen', 'frequent'], ['muted', 'counted, too rare'], ['line', 'skipped: never counted']].forEach(([c, l], i) => {
    S.el('circle', { cx: 300 + i * 150, cy: 22, r: 6, style: `fill:${col(c)};fill-opacity:${i === 2 ? 0.3 : 0.8}` }, legend);
    S.el('text', { x: 310 + i * 150, y: 26, style: `font-size:12px;fill:${col('muted')}`, text: l }, legend);
  });
  const edgeG = S.group(), nodeG = S.group();
  const nodes = new Map();
  LEVELS.forEach((sets, li) => sets.forEach((s, i) => {
    const [x, y] = pos(li, i);
    const g = S.el('g', { transform: `translate(${x},${y})` }, nodeG);
    const w = [96, 32, 16][li];
    const shape = li === 2 ? S.el('circle', { r: 7 }, g) : S.el('rect', { x: -w / 2, y: -12, width: w, height: 24, rx: 12 }, g);
    const label = li < 2 ? S.el('text', { y: 4, 'text-anchor': 'middle', style: `font-size:${li ? 10 : 12}px;font-weight:600`, text: li ? s.map((x) => short[x]).join('·') : s[0] }, g) : null;
    S.el('title', { text: `{${s.join(', ')}}` }, g);
    const n = { s, li, g, shape, label, x, y, state: 'ghost', sup: support(s) };
    S.pick(g, () => read(n));
    nodes.set(key(s), n);
  }));
  const paint = (n) => {
    const f = { ghost: ['line', 0.3], freq: [['part-listen', 'part-think', 'hot'][n.li], 0.85], pruned: ['muted', 0.7] }[n.state];
    n.shape.setAttribute('style', `fill:${col(f[0])};fill-opacity:${f[1]};stroke:${col(n.state === 'ghost' ? 'line' : f[0])};stroke-width:1.2${n.state === 'ghost' ? ';stroke-dasharray:3 2' : ''}`);
    if (n.label) n.label.style.fill = n.state === 'freq' ? col('accent-ink') : col(n.state === 'ghost' ? 'muted' : 'ink');
  };

  let minSup = 4, level = 0, counted = 0, freq = [];
  const total = LEVELS.reduce((s, l) => s + l.length, 0);
  function reset() {
    level = 0; counted = 0; freq = [];
    nodes.forEach((n) => { n.state = 'ghost'; paint(n); n.g.style.opacity = 1; });
    S.clear(edgeG); sync(); $('#rules').innerHTML = ''; $('#read').innerHTML = 'Press <b>Count level 1</b>: Apriori counts how many of the 20 baskets contain each single item.';
  }
  async function step() {
    const k = level + 1;
    const prev = new Set(freq.filter((s) => s.length === k - 1).map(key));
    const cands = k === 1 ? LEVELS[0] : LEVELS[k - 1].filter((s) => combos(s, k - 1).every((sub) => prev.has(key(sub))));
    const skipped = LEVELS[k - 1].length - cands.length;
    counted += cands.length;
    let nf = 0;
    $('#step').disabled = true;
    for (const s of cands) {
      const n = nodes.get(key(s)); const ok = n.sup >= minSup;
      n.state = ok ? 'freq' : 'pruned'; if (ok) { freq.push(s); nf++; }
      paint(n);
      if (ok && k > 1) combos(s, k - 1).forEach((sub) => { const p = nodes.get(key(sub)); S.el('line', { x1: p.x, y1: p.y - 12, x2: n.x, y2: n.y + (n.li === 2 ? 7 : 12), style: `stroke:${col('ink-2')};stroke-opacity:.35;stroke-width:1.2` }, edgeG); });
      await S.tween(60, (t) => n.g.setAttribute('transform', `translate(${n.x},${n.y}) scale(${1 + 0.25 * Math.sin(t * Math.PI)})`), ease.out);
    }
    level = k;
    $('#read').innerHTML = fmt(`**Level ${k}:** counted ${cands.length} itemset${cands.length === 1 ? '' : 's'}${k > 1 ? `, and **skipped ${skipped} without counting** because each contains a set that was already too rare` : ''}. ${nf} are frequent (in at least ${minSup} of ${N} baskets).`);
    if (k === 3 || nf === 0) finish();
    sync();
  }
  function finish() {
    level = 3;
    const rules = [];
    freq.filter((s) => s.length > 1).forEach((s) => {
      for (let r = 1; r < s.length; r++) combos(s, r).forEach((A) => {
        const Bs = s.filter((x) => !A.includes(x));
        const conf = support(s) / support(A), lift = conf / (support(Bs) / N);
        rules.push({ A, B: Bs, sup: support(s), conf, lift });
      });
    });
    rules.sort((a, b) => b.lift - a.lift || b.conf - a.conf);
    const confMin = +$('#conf').value;
    const shown = rules.filter((r) => r.conf >= confMin);
    $('#rules').innerHTML = shown.length
      ? `<table class="mini"><tr><th>Rule</th><th>supp</th><th>conf</th><th>lift</th></tr>${shown.map((r, i) => `<tr data-rule="${i}" style="cursor:pointer"><td style="text-align:left">${esc(r.A.join(', '))} → ${esc(r.B.join(', '))}</td><td>${r.sup}/${N}</td><td>${Math.round(r.conf * 100)}%</td><td class="${r.lift >= 1 ? 'hit' : 'miss'}">${r.lift.toFixed(2)}</td></tr>`).join('')}</table>`
      : '<p class="muted small">No rules at this confidence. Lower it, or lower minimum support and run again.</p>';
    $('#rules').querySelectorAll('[data-rule]').forEach((tr) => tr.addEventListener('click', () => pickRule(shown[+tr.dataset.rule])));
    $('#nRules').textContent = `${shown.length} rule${shown.length === 1 ? '' : 's'} with confidence ≥ ${Math.round(confMin * 100)}%. Click one.`;
  }
  function pickRule(r) {
    const sorted = (s) => [...s].sort((a, b) => items.indexOf(a) - items.indexOf(b));
    const hit = new Set([key(sorted(r.A)), key(sorted(r.B)), key(sorted([...r.A, ...r.B]))]);
    nodes.forEach((n) => { n.g.style.opacity = hit.has(key(n.s)) ? 1 : 0.25; });
    const good = r.conf >= minConf && r.lift >= minLift;
    const sA = support(r.A), sB = support(r.B);
    $('#read').innerHTML = fmt(`**${r.A.join(', ')} → ${r.B.join(', ')}**\nSupport: in **${r.sup} of ${N}** baskets. Confidence: ${r.sup} of the ${sA} baskets with ${r.A.join(' & ')} = **${Math.round(r.conf * 100)}%**. Lift: ${Math.round(r.conf * 100)}% ÷ ${Math.round((sB / N) * 100)}% (how often anyone buys ${r.B.join(' & ')}) = **${r.lift.toFixed(2)}**.`).replace('\n', '<br>')
      + `<br>${r.lift > 1.05 ? `So ${esc(r.A.join(' & '))} buyers are <b>${r.lift.toFixed(1)}×</b> as likely as an average shopper to buy ${esc(r.B.join(' & '))}.` : r.lift < 0.95 ? 'Lift below 1: they go together <b>less</b> than chance.' : 'Lift ≈ 1: no more than chance.'}`
      + (good ? '' : `<br><span class="muted">Goal needs confidence ≥ ${minConf * 100}% and lift ≥ ${minLift}.</span>`);
    if (good) ctx.complete('Found a strong, interesting rule');
  }
  function read(n) {
    nodes.forEach((m) => { m.g.style.opacity = 1; });
    $('#read').innerHTML = fmt(`**{${n.s.join(', ')}}** is in ${n.sup} of ${N} baskets (support ${Math.round((n.sup / N) * 100)}%). ${n.state === 'ghost' ? (level ? 'Apriori **never had to count it**.' : 'Not counted yet.') : n.state === 'pruned' ? 'Counted, but below minimum support.' : 'Frequent.'}`);
  }

  controls.innerHTML = `
    <label class="slider"><span><b>Minimum support</b> <small>baskets out of ${N}</small></span><input type="range" min="2" max="10" step="1" value="${minSup}" id="sup"><output id="supO"></output></label>
    <button class="btn primary" id="step"></button>
    <div class="stats"><div class="stat"><span>Itemsets counted</span><b id="cnt"></b></div><div class="stat"><span>Brute force would count</span><b>${total}</b></div></div>
    <div class="readout" id="read"></div>
    <label class="slider" id="confWrap"><span><b>Minimum confidence</b></span><input type="range" min="0.3" max="1" step="0.05" value="0.6" id="conf"><output id="confO"></output></label>
    <p class="muted small" id="nRules"></p>
    <div id="rules"></div>`;
  const $ = (s) => controls.querySelector(s);
  function sync() {
    $('#supO').textContent = `${minSup} (${Math.round((minSup / N) * 100)}%)`;
    $('#confO').textContent = `${Math.round(+$('#conf').value * 100)}%`;
    $('#step').textContent = level >= 3 ? 'Done: rules below ↓' : `Count level ${level + 1}`;
    $('#step').disabled = level >= 3;
    $('#cnt').textContent = counted;
    $('#confWrap').hidden = level < 3; $('#nRules').hidden = level < 3;
  }
  $('#sup').addEventListener('input', (e) => { minSup = +e.target.value; reset(); });
  $('#conf').addEventListener('input', () => { sync(); if (level >= 3) finish(); });
  $('#step').addEventListener('click', step);
  reset();
  return S;
}
