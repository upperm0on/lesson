// Lab 10 — threshold a fraud score (2D histograms). Drag the threshold line; watch the confusion
// matrix, precision/recall and the ROC curve move.
import { createSvgStage } from '../core/stage2d.js';
import { rng, clamp } from '../core/rng.js';
import { esc } from '../ui/format.js';


export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const R = rng(5);
  const legit = Array.from({ length: D.nLegit }, () => clamp(D.legit.mean + R.gauss() * D.legit.sd, 0, 0.999));
  const fraud = Array.from({ length: D.nFraud }, () => clamp(D.fraud.mean + R.gauss() * D.fraud.sd, 0, 0.999));
  const S = createSvgStage(canvas, { width: 800, height: 560 });
  const col = (t) => S.color(t);
  const X0 = 70, X1 = 770, sx = (v) => X0 + v * (X1 - X0);
  const hist = (arr) => { const h = Array(D.bins).fill(0); arr.forEach((s) => h[Math.min(D.bins - 1, Math.floor(s * D.bins))]++); return h; };
  const bw = (X1 - X0) / D.bins;
  const shade = S.group(), barsG = S.group(), ui = S.group();
  const bars = [];
  // two panels, each with its own count axis: 950 honest vs 50 fraud would hide the fraud on one scale
  [[hist(legit), 'part-share', 40, 200, `Honest transfers (${D.nLegit})`], [hist(fraud), 'part-test', 270, 130, `Fraud (${D.nFraud})`]].forEach(([h, c, top, ht, title]) => {
    const max = Math.max(...h), base = top + ht;
    S.el('text', { x: X0, y: top - 8, style: `font-size:13px;font-weight:600;fill:${col(c)}`, text: title }, ui);
    S.el('line', { x1: X0, x2: X1, y1: base, y2: base, style: `stroke:${col('ink-2')};stroke-width:1.2` }, ui);
    S.el('text', { x: X0 - 8, y: top + 10, 'text-anchor': 'end', style: `font-size:11px;fill:${col('muted')}`, text: String(max) }, ui);
    S.el('text', { x: X0 - 8, y: base, 'text-anchor': 'end', style: `font-size:11px;fill:${col('muted')}`, text: '0' }, ui);
    h.forEach((n, i) => { const bh = (n / max) * ht; const r = S.el('rect', { x: X0 + i * bw + 1, y: base - bh, width: bw - 2, height: bh, rx: 2, style: `fill:${col(c)}` }, barsG); bars.push({ r, lo: i / D.bins }); });
  });
  [0, 0.25, 0.5, 0.75, 1].forEach((v) => S.el('text', { x: sx(v), y: 420, 'text-anchor': 'middle', style: `font-size:12px;fill:${col('muted')}`, text: v.toFixed(2) }, ui));
  S.el('text', { x: (X0 + X1) / 2, y: 440, 'text-anchor': 'middle', style: 'font-size:13px;font-weight:600', text: 'fraud score from the model →' }, ui);
  const blockZone = S.el('rect', { y: 24, height: 380, style: `fill:${col('hot')};fill-opacity:.07` }, shade);
  const tLine = S.el('line', { y1: 20, y2: 406, style: `stroke:${col('ink')};stroke-width:3;cursor:ew-resize` }, ui);
  const tHandle = S.el('circle', { cy: 20, r: 9, style: `fill:${col('ink')};cursor:ew-resize` }, ui);
  const tText = S.el('text', { y: 14, style: `font-size:12px;font-weight:600;fill:${col('hot')}`, text: 'blocked →' }, ui);
  // the four boxes, drawn big
  const cells = [['TP', 'caught fraud', 'good'], ['FN', 'fraud let through', 'bad'], ['FP', 'honest blocked', 'warn'], ['TN', 'honest let through', 'part-share']].map(([n, l, c], i) => {
    const x = X0 + i * 178;
    S.el('rect', { x, y: 462, width: 166, height: 82, rx: 10, style: `fill:${col(c)};fill-opacity:.14;stroke:${col(c)};stroke-width:1.5` }, ui);
    const v = S.el('text', { x: x + 14, y: 500, style: `font-size:24px;font-weight:600;fill:${col(c)}`, text: '' }, ui);
    S.el('text', { x: x + 14, y: 526, style: `font-size:12px;fill:${col('ink-2')}`, text: `${n} · ${l}` }, ui);
    return { n, v };
  });
  // drag the threshold on the plot itself
  let drag = false;
  const local = (e) => { const p = S.svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(S.svg.getScreenCTM().inverse()); };
  const toScore = (e) => Math.min(1, Math.max(0, (local(e).x - X0) / (X1 - X0)));
  S.on(S.svg, 'pointerdown', (e) => { if (local(e).y > 410) return; drag = true; $('#t').value = toScore(e).toFixed(2); update(); });
  S.on(window, 'pointermove', (e) => { if (drag) { $('#t').value = toScore(e).toFixed(2); update(); } });
  S.on(window, 'pointerup', () => { drag = false; });
  // ROC
  const thresholds = Array.from({ length: 101 }, (_, i) => i / 100);
  const rate = (arr, t) => arr.filter((s) => s >= t).length / arr.length;
  const roc = thresholds.map((t) => [rate(legit, t), rate(fraud, t)]);
  const auc = roc.slice(0, -1).reduce((a, [x, y], i) => a + (x - roc[i + 1][0]) * (y + roc[i + 1][1]) / 2, 0);

  const done = new Set();
  controls.innerHTML = `
    <label class="slider" style="--c:var(--hot)"><span><b>Threshold</b> <small>block if score ≥ this</small></span><input type="range" min="0" max="1" step="0.01" value="0.5" id="t"><output id="tO"></output></label>
    <ul class="missions" id="ms"></ul>
    <table class="mini"><tr><th></th><th>Blocked</th><th>Let through</th></tr>
      <tr><th>Fraud</th><td class="hit" id="tp"></td><td class="miss" id="fn"></td></tr>
      <tr><th>Honest</th><td class="miss" id="fp"></td><td class="hit" id="tn"></td></tr></table>
    <div class="stats"><div class="stat"><span>Accuracy</span><b id="acc"></b></div><div class="stat"><span>Precision</span><b id="pre"></b></div><div class="stat"><span>Recall</span><b id="rec"></b></div><div class="stat"><span>F1</span><b id="f1"></b></div></div>
    <svg id="roc" viewBox="0 0 300 150" width="100%" role="img" aria-label="ROC curve"></svg>
    <div class="readout" id="read"></div>`;
  const $ = (s) => controls.querySelector(s);
  const pct = (x) => (Number.isFinite(x) ? `${Math.round(x * 100)}%` : '—');

  function update() {
    const t = +$('#t').value;
    const TP = fraud.filter((s) => s >= t).length, FN = D.nFraud - TP, FP = legit.filter((s) => s >= t).length, TN = D.nLegit - FP;
    const acc = (TP + TN) / (D.nLegit + D.nFraud), pre = TP + FP ? TP / (TP + FP) : NaN, rec = TP / D.nFraud, f1 = pre + rec ? (2 * pre * rec) / (pre + rec) : NaN;
    $('#tO').textContent = t.toFixed(2);
    [tLine].forEach((l) => { l.setAttribute('x1', sx(t)); l.setAttribute('x2', sx(t)); }); tHandle.setAttribute('cx', sx(t));
    tText.setAttribute('x', Math.min(sx(t) + 14, X1 - 70));
    blockZone.setAttribute('x', sx(t)); blockZone.setAttribute('width', Math.max(0, X1 - sx(t)));
    bars.forEach(({ r, lo }) => { r.style.fillOpacity = lo + 1e-9 >= t - 1 / D.bins / 2 ? 0.9 : 0.3; });
    const counts = { TP, FP, FN, TN };
    cells.forEach(({ n, v }) => { v.textContent = counts[n]; });
    Object.entries({ tp: TP, fn: FN, fp: FP, tn: TN }).forEach(([k, v]) => { $(`#${k}`).textContent = v; });
    $('#acc').textContent = pct(acc); $('#pre').textContent = pct(pre); $('#rec').textContent = pct(rec); $('#f1').textContent = pct(f1);
    // ROC
    const X = (v) => 30 + v * 250, Y = (v) => 135 - v * 120, fpr = FP / D.nLegit;
    $('#roc').innerHTML = `<rect x="30" y="15" width="250" height="120" fill="none" stroke="var(--line)"/>
      <line x1="30" y1="135" x2="280" y2="15" stroke="var(--line)" stroke-dasharray="3 3"/>
      <path d="${roc.map(([x, y], i) => `${i ? 'L' : 'M'}${X(x)},${Y(y)}`).join(' ')}" fill="none" stroke="var(--ink-2)" stroke-width="2"/>
      <circle cx="${X(fpr)}" cy="${Y(rec)}" r="5" fill="var(--hot)"/>
      <text x="155" y="148" font-size="9" fill="var(--muted)" text-anchor="middle">false positive rate (honest blocked)</text>
      <text x="10" y="75" font-size="9" fill="var(--muted)" transform="rotate(-90 10 75)" text-anchor="middle">recall</text>
      <text x="275" y="128" font-size="10" fill="var(--ink-2)" text-anchor="end">ROC · AUC ${auc.toFixed(2)}</text>`;
    // missions
    if (TP + FP === 0) done.add('trap');
    if (rec >= D.targetRecall && pre >= D.targetPrecision) done.add('balance');
    $('#ms').innerHTML = `<li class="${done.has('trap') ? 'done' : 'now'}"><span><b>The accuracy trap.</b> Slide the threshold all the way right so nothing is blocked. Read the accuracy — and the recall.</span></li>
      <li class="${done.has('balance') ? 'done' : done.has('trap') ? 'now' : ''}"><span><b>A useful detector.</b> Reach recall ≥ ${D.targetRecall * 100}% with precision ≥ ${D.targetPrecision * 100}%.</span></li>`;
    $('#read').innerHTML = TP + FP === 0
      ? `<b>${pct(acc)} accurate — and useless.</b> It blocks nothing, so it catches 0 of ${D.nFraud} frauds. With rare fraud, accuracy hides failure.`
      : `Blocking ${TP + FP} transfers: <b>${TP}</b> real fraud, <b>${FP}</b> honest customers wrongly blocked, <b>${FN}</b> frauds slipped through.${rec >= D.targetRecall && pre >= D.targetPrecision ? ' A sensible balance.' : ''}`;
    if (done.has('trap') && done.has('balance')) ctx.complete('Beat the accuracy trap');
  }
  $('#t').addEventListener('input', update);
  update();
  return S;
}
