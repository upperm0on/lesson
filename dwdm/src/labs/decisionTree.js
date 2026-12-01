// Lab 9 — decision tree (CART, Gini) on two features: split by hand or grow to a depth; watch overfitting.
import { createStage, THREE, col } from '../core/stage3d.js';
import { rng } from '../core/rng.js';
import { esc } from '../ui/format.js';

const SZ = 9;                               // floor size in world units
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
  const S = createStage(canvas, { camera: [0, 11, 11], target: [0, 0, 0.5], minDistance: 7 });
  S.ground(30, -0.01);
  const toW = (v, f) => (v / 10) * SZ - SZ / 2;

  // axes labels
  const lx = S.label(`<b>${esc(features[0].name)} →</b>`, 'axis-label'); lx.position.set(0, 0, SZ / 2 + 0.9); S.scene.add(lx);
  const lz = S.label(`<b>${esc(features[1].name)} →</b>`, 'axis-label'); lz.position.set(-SZ / 2 - 1.2, 0, 0); S.scene.add(lz);

  // points
  const geo = new THREE.SphereGeometry(0.13, 14, 10);
  const solid = classes.map((c) => S.mat(c.color));
  const hollow = classes.map((c) => new THREE.MeshStandardMaterial({ color: col(c.color), transparent: true, opacity: 0.35 }));
  pts.forEach((p) => { const m = new THREE.Mesh(geo, (p.test ? hollow : solid)[p.y]); m.position.set(toW(p.x[0]), 0.16, toW(p.x[1])); m.castShadow = !p.test; S.scene.add(m); });

  // tree
  let root, selected = null, preview = null;
  const deco = new THREE.Group(); S.scene.add(deco);
  const leafMats = classes.map((c) => new THREE.MeshBasicMaterial({ color: col(c.color), transparent: true, opacity: 0.16, side: THREE.DoubleSide }));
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

  let unpicks = [];
  function draw() {
    unpicks.forEach((u) => u()); unpicks = [];
    deco.traverse((o) => { if (o.isCSS2DObject) o.element.remove(); }); deco.clear();
    leaves(root).forEach((lf) => {
      const [[x0, x1], [z0, z1]] = lf.bounds;
      const w = toW(x1) - toW(x0), d = toW(z1) - toW(z0);
      const tile = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.985, d * 0.985), leafMats[majority(lf.pts.map((p) => p.y))]);
      tile.rotation.x = -Math.PI / 2; tile.position.set((toW(x0) + toW(x1)) / 2, 0.02, (toW(z0) + toW(z1)) / 2);
      deco.add(tile);
      unpicks.push(S.pick(tile, () => { selected = lf; sync(); drawSel(); }));
    });
    (function walls(n) {
      if (!n.split) return;
      const { f, t } = n.split, [[x0, x1], [z0, z1]] = n.bounds, h = Math.max(0.3, 1.6 - n.depth * 0.25);
      const len = f === 0 ? toW(z1) - toW(z0) : toW(x1) - toW(x0);
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(len, h), new THREE.MeshStandardMaterial({ color: col('ink-2'), transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
      if (f === 0) { wall.rotation.y = Math.PI / 2; wall.position.set(toW(t), h / 2, (toW(z0) + toW(z1)) / 2); } else wall.position.set((toW(x0) + toW(x1)) / 2, h / 2, toW(t));
      deco.add(wall); walls(n.l); walls(n.r);
    }(root));
    drawSel();
  }
  const selBox = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 0.05, 1)), new THREE.LineBasicMaterial({ color: col('hot') }));
  S.scene.add(selBox);
  function drawSel() {
    selBox.visible = !!selected && !selected.split;
    if (selBox.visible) { const [[x0, x1], [z0, z1]] = selected.bounds; selBox.scale.set(toW(x1) - toW(x0), 1, toW(z1) - toW(z0)); selBox.position.set((toW(x0) + toW(x1)) / 2, 0.04, (toW(z0) + toW(z1)) / 2); }
    if (preview) { S.scene.remove(preview); preview = null; }
    if (selBox.visible && mode === 'hand') {
      const f = st.f, t = st.t, [[x0, x1], [z0, z1]] = selected.bounds;
      if (t > selected.bounds[f][0] && t < selected.bounds[f][1]) {
        preview = new THREE.Mesh(new THREE.PlaneGeometry(f === 0 ? toW(z1) - toW(z0) : toW(x1) - toW(x0), 1.4), new THREE.MeshBasicMaterial({ color: col('hot'), transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
        if (f === 0) { preview.rotation.y = Math.PI / 2; preview.position.set(toW(t), 0.7, (toW(z0) + toW(z1)) / 2); } else preview.position.set((toW(x0) + toW(x1)) / 2, 0.7, toW(t));
        S.scene.add(preview);
      }
    }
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
      <p class="muted small">Click a coloured floor tile to select a leaf, choose a feature and threshold, then split.</p>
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
