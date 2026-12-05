// Lab 9 — decision tree (CART, Gini) on two features, drawn as a 2D scatter plot: every split is a
// line across the plot and a new node in the tree. Split by hand or grow to a depth; watch overfitting.
import { createSvgStage } from '../core/stage2d.js';
import { rng } from '../core/rng.js';
import { esc } from '../ui/format.js';

const gini = (ys) => { if (!ys.length) return 0; const p = ys.filter((y) => y === 0).length / ys.length; return 1 - p * p - (1 - p) * (1 - p); };
const majority = (ys) => (ys.filter((y) => y === 0).length >= ys.length / 2 ? 0 : 1);

export function makeData({ nTrain, nTest, noise, seed }) {
  const R = rng(seed);
  const gen = (n, test) => Array.from({ length: n }, () => {
    const x = [R.range(0, 10), R.range(0, 10)];
    let y = (x[0] > 3 && x[1] > 2) || x[0] > 7 ? 0 : 1;
    if (R.next() < noise) y = 1 - y;
    return { x, y, test };
  });
  return [...gen(nTrain, false), ...gen(nTest, true)];
}
export function bestSplit(pts, b) {
  const ys = pts.map((p) => p.y), g0 = gini(ys);
  let best = null;
  for (let f = 0; f < 2; f++) {
    const vals = [...new Set(pts.map((p) => p.x[f]))].sort((a, c) => a - c);
    for (let i = 1; i < vals.length; i++) {
      const t = (vals[i - 1] + vals[i]) / 2;
      if (t <= b[f][0] || t >= b[f][1]) continue;
      const L = pts.filter((p) => p.x[f] < t).map((p) => p.y), Rr = pts.filter((p) => p.x[f] >= t).map((p) => p.y);
      const g = (L.length * gini(L) + Rr.length * gini(Rr)) / pts.length;
      if (!best || g0 - g > best.gain + 1e-12) best = { f, t, gain: g0 - g };
    }
  }
  return best;
}

export function mount({ canvas, controls }, ctx) {
  const { features, classes, target } = ctx.data;
  const pts = makeData(ctx.data);
  const train = pts.filter((p) => !p.test), test = pts.filter((p) => p.test);
  const S = createSvgStage(canvas, { width: 800, height: 560 });
  const col = (t) => S.color(t);
  const PX = 70, PY = 24, PS = 470;                      // plot square
  const sx = (v) => PX + (v / 10) * PS, sy = (v) => PY + PS - (v / 10) * PS;
  const plotG = S.group(), regionG = S.group(plotG), lineG = S.group(plotG), ptG = S.group(plotG), selG = S.group(plotG), treeG = S.group();
  S.el('rect', { x: PX, y: PY, width: PS, height: PS, style: `fill:none;stroke:${col('ink-2')};stroke-width:1.5` }, plotG);
  for (let v = 0; v <= 10; v += 2) {
    S.el('text', { x: sx(v), y: PY + PS + 18, 'text-anchor': 'middle', style: `font-size:12px;fill:${col('muted')}`, text: String(v) }, plotG);
    S.el('text', { x: PX - 8, y: sy(v) + 4, 'text-anchor': 'end', style: `font-size:12px;fill:${col('muted')}`, text: String(v) }, plotG);
  }
  S.el('text', { x: PX + PS / 2, y: PY + PS + 40, 'text-anchor': 'middle', style: 'font-size:13px;font-weight:600', text: `${features[0].name} (${features[0].unit}) →` }, plotG);
  S.el('text', { x: 22, y: PY + PS / 2, 'text-anchor': 'middle', transform: `rotate(-90 22 ${PY + PS / 2})`, style: 'font-size:13px;font-weight:600', text: `${features[1].name} (${features[1].unit}) →` }, plotG);
  pts.forEach((p) => S.el('circle', { cx: sx(p.x[0]), cy: sy(p.x[1]), r: p.test ? 4 : 4.5, style: p.test ? `fill:${col('surface')};stroke:${col(classes[p.y].color)};stroke-width:1.6` : `fill:${col(classes[p.y].color)};fill-opacity:.85` }, ptG));
  S.el('text', { x: PX + PS, y: 16, 'text-anchor': 'end', style: `font-size:11px;fill:${col('muted')}`, text: 'solid = training · hollow = test (never seen in training)' }, plotG);
  // tree
  let root, selected = null;
  const newNode = (bounds, depth) => ({ bounds, depth, pts: train.filter((p) => p.x[0] >= bounds[0][0] && p.x[0] < bounds[0][1] && p.x[1] >= bounds[1][0] && p.x[1] < bounds[1][1]) });
  function split(n, f, t) {
    const bl = n.bounds.map((r) => r.slice()), br = n.bounds.map((r) => r.slice());
    bl[f][1] = t; br[f][0] = t;
    n.split = { f, t }; n.l = newNode(bl, n.depth + 1); n.r = newNode(br, n.depth + 1);
  }
  const leaves = (n) => (n.split ? [...leaves(n.l), ...leaves(n.r)] : [n]);
  const depthOf = (n) => (n.split ? 1 + Math.max(depthOf(n.l), depthOf(n.r)) : 0);
  const predict = (n, x) => (n.split ? predict(x[n.split.f] < n.split.t ? n.l : n.r, x) : majority(n.pts.map((p) => p.y)));
  const acc = (set) => set.filter((p) => predict(root, p.x) === p.y).length / set.length;
  function grow(n, maxD) { if (n.depth >= maxD || gini(n.pts.map((p) => p.y)) === 0 || n.pts.length < 2) return; const b = bestSplit(n.pts, n.bounds); if (!b || b.gain <= 0) return; split(n, b.f, b.t); grow(n.l, maxD); grow(n.r, maxD); }
  const fresh = () => newNode([[0, 10], [0, 10]], 0);
  const box = ([[x0, x1], [y0, y1]]) => ({ x: sx(x0), y: sy(y1), width: sx(x1) - sx(x0), height: sy(y0) - sy(y1) });
  function draw() {
    S.clear(regionG); S.clear(lineG);
    leaves(root).forEach((lf) => {
      const r = S.el('rect', { ...box(lf.bounds), style: `fill:${col(classes[majority(lf.pts.map((p) => p.y))].color)};fill-opacity:.12;stroke:none` }, regionG);
      S.pick(r, () => { selected = lf; sync(); drawSel(); });
    });
    (function lines(n) {
      if (!n.split) return;
      const { f, t } = n.split, [[x0, x1], [y0, y1]] = n.bounds, w = Math.max(1, 3.2 - n.depth * 0.5);
      S.el('line', f === 0 ? { x1: sx(t), x2: sx(t), y1: sy(y0), y2: sy(y1) } : { x1: sx(x0), x2: sx(x1), y1: sy(t), y2: sy(t) }, lineG).setAttribute('style', `stroke:${col('ink')};stroke-width:${w}`);
      lines(n.l); lines(n.r);
    }(root));
    drawTree(); drawSel();
  }
  function drawSel() {
    S.clear(selG);
    if (!selected || selected.split) return;
    S.el('rect', { ...box(selected.bounds), style: `fill:none;stroke:${col('hot')};stroke-width:2.5` }, selG);
    if (mode === 'hand' && st.t > selected.bounds[st.f][0] && st.t < selected.bounds[st.f][1]) {
      const [[x0, x1], [y0, y1]] = selected.bounds;
      S.el('line', st.f === 0 ? { x1: sx(st.t), x2: sx(st.t), y1: sy(y0), y2: sy(y1) } : { x1: sx(x0), x2: sx(x1), y1: sy(st.t), y2: sy(st.t) }, selG).setAttribute('style', `stroke:${col('hot')};stroke-width:2.5;stroke-dasharray:6 4`);
    }
  }
  /** The tree itself, drawn on the right while it is small enough to read. */
  function drawTree() {
    S.clear(treeG);
    const X0 = 560, X1 = 795, d = depthOf(root);
    S.el('text', { x: (X0 + X1) / 2, y: 40, 'text-anchor': 'middle', style: 'font-size:13px;font-weight:600', text: 'The tree' }, treeG);
    if (d > 3) {
      S.el('text', { x: (X0 + X1) / 2, y: 200, 'text-anchor': 'middle', style: `font-size:13px;fill:${col('bad')};font-weight:600`, text: `${leaves(root).length} leaves, depth ${d}` }, treeG);
      S.el('text', { x: (X0 + X1) / 2, y: 222, 'text-anchor': 'middle', style: `font-size:12px;fill:${col('muted')}`, text: 'too big for a loan officer' }, treeG);
      S.el('text', { x: (X0 + X1) / 2, y: 240, 'text-anchor': 'middle', style: `font-size:12px;fill:${col('muted')}`, text: 'to read, and a sign of' }, treeG);
      S.el('text', { x: (X0 + X1) / 2, y: 258, 'text-anchor': 'middle', style: `font-size:12px;fill:${col('muted')}`, text: 'memorising noise' }, treeG);
      return;
    }
    (function node(n, x0, x1, y) {
      const x = (x0 + x1) / 2;
      if (n.split) {
        const lab = `${n.split.f ? 'years' : 'income'} < ${n.split.t.toFixed(1)}?`;
        [[n.l, x0, x], [n.r, x, x1]].forEach(([c, a, b]) => S.el('line', { x1: x, y1: y + 12, x2: (a + b) / 2, y2: y + 78, style: `stroke:${col('muted')};stroke-width:1.2` }, treeG));
        S.el('rect', { x: x - 48, y: y - 12, width: 96, height: 24, rx: 6, style: `fill:${col('surface')};stroke:${col('ink-2')}` }, treeG);
        S.el('text', { x, y: y + 4, 'text-anchor': 'middle', style: 'font-size:10.5px;font-weight:600', text: lab }, treeG);
        S.el('text', { x: (x0 + x) / 2 - 4, y: y + 44, 'text-anchor': 'end', style: `font-size:10px;fill:${col('muted')}`, text: 'yes' }, treeG);
        S.el('text', { x: (x + x1) / 2 + 4, y: y + 44, style: `font-size:10px;fill:${col('muted')}`, text: 'no' }, treeG);
        node(n.l, x0, x, y + 90); node(n.r, x, x1, y + 90);
      } else {
        const ys = n.pts.map((p) => p.y), m = majority(ys);
        S.el('rect', { x: x - 26, y: y - 12, width: 52, height: 24, rx: 12, style: `fill:${col(classes[m].color)};fill-opacity:.85` }, treeG);
        S.el('text', { x, y: y + 4, 'text-anchor': 'middle', style: `font-size:10px;font-weight:600;fill:${col('accent-ink')}`, text: `${ys.filter((v) => v === m).length}/${ys.length}` }, treeG);
      }
    }(root, X0, X1, 70));
  }
  function treeText(n, pad = '') {
    if (!n.split) { const ys = n.pts.map((p) => p.y); return `${pad}→ ${classes[majority(ys)].name} (${ys.filter((y) => y === majority(ys)).length}/${ys.length})\n`; }
    const nm = features[n.split.f].name.toLowerCase(), t = n.split.t.toFixed(1);
    return `${pad}${nm} < ${t}?\n${pad}├ yes:\n${treeText(n.l, pad + '│  ')}${pad}└ no:\n${treeText(n.r, pad + '   ')}`;
  }

  // accuracy-vs-depth curve (precomputed with the same greedy growth)
  const curve = Array.from({ length: 11 }, (_, d) => { const r = fresh(); grow(r, d); const save = root; root = r; const a = [acc(train), acc(test)]; root = save; return a; });

  let mode = 'auto', seenOverfit = false;
  const st = { f: 0, t: 5 };
  controls.innerHTML = `
    <div class="ctl-group"><span class="slot-l">Mode</span><div class="toggle-row"><button class="chip-opt" data-mode="auto">Grow automatically</button><button class="chip-opt" data-mode="hand">Split by hand</button></div></div>
    <div id="autoBox"><label class="slider"><span><b>Maximum depth</b> <small>questions in a row</small></span><input type="range" min="0" max="10" step="1" value="0" id="depth"><output id="depthO"></output></label>
      <svg id="curve" viewBox="0 0 300 110" width="100%" role="img" aria-label="Train and test accuracy by depth"></svg></div>
    <div id="handBox" hidden>
      <p class="muted small">Click a region of the plot to select a leaf, choose a feature and threshold, then split.</p>
      <div class="toggle-row">${features.map((f, i) => `<button class="chip-opt" data-f="${i}">${esc(f.name)}</button>`).join('')}</div>
      <label class="slider"><span><b>Threshold</b></span><input type="range" min="0" max="10" step="0.1" value="5" id="thr"><output id="thrO"></output></label>
      <p class="small" id="gain"></p>
      <div class="toggle-row"><button class="btn primary sm" id="doSplit">Split this leaf</button><button class="btn ghost sm" id="best">Use best split</button><button class="btn ghost sm" id="reset">Reset tree</button></div></div>
    <div class="stats"><div class="stat"><span>Train accuracy</span><b id="trA"></b></div><div class="stat"><span>Test accuracy</span><b id="teA"></b><small>never seen in training</small></div></div>
    <div class="readout" id="read"></div>
    <div class="tree-txt" id="tree"></div>`;
  const $ = (s) => controls.querySelector(s);

  function drawCurve(d) {
    const x = (i) => 24 + i * 26, y = (a) => 100 - (a - 0.5) * 180;
    const path = (k) => curve.map((a, i) => `${i ? 'L' : 'M'}${x(i)},${y(a[k])}`).join(' ');
    $('#curve').innerHTML = `<line x1="24" x2="284" y1="${y(target)}" y2="${y(target)}" stroke="var(--good)" stroke-dasharray="3 3"/>
      <text x="286" y="${y(target) + 3}" font-size="9" fill="var(--good)" text-anchor="end" dy="-5">${target * 100}%</text>
      <path d="${path(0)}" fill="none" stroke="var(--ink-2)" stroke-width="2"/><path d="${path(1)}" fill="none" stroke="var(--hot)" stroke-width="2"/>
      <line x1="${x(d)}" x2="${x(d)}" y1="8" y2="100" stroke="var(--muted)"/>
      <text x="24" y="10" font-size="9" fill="var(--ink-2)">— train</text><text x="70" y="10" font-size="9" fill="var(--hot)">— test</text>
      <text x="154" y="109" font-size="9" fill="var(--muted)" text-anchor="middle">depth 0 … 10</text>`;
  }
  function sync() {
    controls.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    $('#autoBox').hidden = mode !== 'auto'; $('#handBox').hidden = mode !== 'hand';
    controls.querySelectorAll('[data-f]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.f === st.f)));
    $('#thrO').textContent = st.t.toFixed(1);
    const tr = acc(train), te = acc(test), d = depthOf(root);
    $('#trA').textContent = `${Math.round(tr * 100)}%`; $('#teA').textContent = `${Math.round(te * 100)}%`;
    $('#tree').textContent = treeText(root);
    if (mode === 'auto') { $('#depthO').textContent = $('#depth').value; drawCurve(+$('#depth').value); }
    if (mode === 'hand' && selected && !selected.split) {
      const ys = selected.pts.map((p) => p.y);
      const L = selected.pts.filter((p) => p.x[st.f] < st.t).map((p) => p.y), Rr = selected.pts.filter((p) => p.x[st.f] >= st.t).map((p) => p.y);
      const g = ys.length ? gini(ys) - (L.length * gini(L) + Rr.length * gini(Rr)) / ys.length : 0;
      $('#gain').innerHTML = `Leaf: ${ys.length} borrowers, Gini ${gini(ys).toFixed(3)}. This split → ${L.length} | ${Rr.length}, Gini drops by <b>${g.toFixed(3)}</b>.`;
    } else if (mode === 'hand') $('#gain').textContent = 'No leaf selected.';
    if (tr - te >= 0.1 && d >= 5) seenOverfit = true;
    $('#read').innerHTML = tr - te >= 0.1 && d >= 5
      ? `<b>Overfitting:</b> depth ${d}, train ${Math.round(tr * 100)}% but test only ${Math.round(te * 100)}%. The tree is carving out boxes around noisy borrowers.`
      : te >= target ? `<b>Test accuracy ${Math.round(te * 100)}%</b> with ${leaves(root).length} leaves — simple and general.${seenOverfit ? '' : ' Now push the depth up and watch what happens to test accuracy.'}`
        : `Depth ${d}, ${leaves(root).length} leaf${leaves(root).length > 1 ? 'ves' : ''}. Keep going.`;
    if (te >= target && seenOverfit) ctx.complete('Good test accuracy — and overfitting spotted');
  }
  function rebuildAuto() { root = fresh(); grow(root, +$('#depth').value); selected = null; draw(); sync(); }
  controls.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => { mode = b.dataset.mode; if (mode === 'hand') { root = fresh(); selected = root; draw(); } else rebuildAuto(); sync(); drawSel(); }));
  $('#depth').addEventListener('input', rebuildAuto);
  controls.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => { st.f = +b.dataset.f; sync(); drawSel(); }));
  $('#thr').addEventListener('input', (e) => { st.t = +e.target.value; sync(); drawSel(); });
  $('#doSplit').addEventListener('click', () => {
    if (!selected || selected.split || st.t <= selected.bounds[st.f][0] || st.t >= selected.bounds[st.f][1]) { ctx.toast('Pick a leaf and a threshold inside it', 'bad'); return; }
    split(selected, st.f, st.t); selected = selected.l; draw(); sync();
  });
  $('#best').addEventListener('click', () => {
    if (!selected || selected.split) return;
    const b = bestSplit(selected.pts, selected.bounds); if (!b) { ctx.toast('This leaf is already pure'); return; }
    st.f = b.f; st.t = +b.t.toFixed(1); $('#thr').value = st.t; sync(); drawSel();
  });
  $('#reset').addEventListener('click', () => { root = fresh(); selected = root; draw(); sync(); });
  rebuildAuto();
  return S;
}
