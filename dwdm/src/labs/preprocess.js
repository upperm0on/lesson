// Lab 7 — preprocessing: missing values, duplicates, errors and scale decide what k-means "sees".
import { createStage, THREE, col } from '../core/stage3d.js';
import { rng } from '../core/rng.js';
import { esc } from '../ui/format.js';

const BOX = 8, CLUSTER_COLS = ['part-think', 'part-find', 'part-test'];

export function kmeans(P, k, seed = 3, iters = 30) {
  const R = rng(seed); let best = null;
  for (let run = 0; run < 6; run++) {
    // k-means++ seeding
    const C = [P[Math.floor(R.next() * P.length)].slice()];
    while (C.length < k) {
      const d = P.map((p) => Math.min(...C.map((c) => dist2(p, c))));
      let t = R.next() * d.reduce((a, b) => a + b, 0), i = 0;
      while (t > d[i] && i < P.length - 1) { t -= d[i]; i++; }
      C.push(P[i].slice());
    }
    let A = [];
    for (let it = 0; it < iters; it++) {
      A = P.map((p) => { let bi = 0, bd = Infinity; C.forEach((c, j) => { const d = dist2(p, c); if (d < bd) { bd = d; bi = j; } }); return bi; });
      C.forEach((c, j) => { const m = P.filter((_, i) => A[i] === j); if (m.length) c.forEach((_, d) => { c[d] = m.reduce((s, p) => s + p[d], 0) / m.length; }); });
    }
    const sse = P.reduce((s, p, i) => s + dist2(p, C[A[i]]), 0);
    if (!best || sse < best.sse) best = { A, C, sse };
  }
  return best;
}
export const dist2 = (a, b) => a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0);
/** Share of points whose cluster's majority true label matches theirs. */
export function purity(A, truth) {
  const by = {}; A.forEach((a, i) => { (by[a] ??= {}); by[a][truth[i]] = (by[a][truth[i]] || 0) + 1; });
  return Object.values(by).reduce((s, m) => s + Math.max(...Object.values(m)), 0) / A.length;
}

export function mount({ canvas, controls }, ctx) {
  const { axes, groups, missing, duplicates, outliers, steps } = ctx.data;
  const R = rng(42);
  let recs = [];
  groups.forEach((g, gi) => { for (let i = 0; i < g.n; i++) recs.push({ v: g.mean.map((m, d) => Math.max(d === 0 ? 150 : 1, m + R.gauss() * g.sd[d])), g: gi }); });
  recs.forEach((r) => { r.v[1] = Math.round(r.v[1]); r.v[2] = Math.max(0, Math.round(r.v[2])); r.v[0] = Math.round(r.v[0] / 10) * 10; });
  for (let i = 0; i < missing; i++) recs[(i * 11 + 3) % recs.length].missing = true;
  const dups = Array.from({ length: duplicates }, (_, i) => ({ ...recs[(i * 7 + 5) % recs.length], dup: true, v: recs[(i * 7 + 5) % recs.length].v.slice() }));
  recs = recs.concat(dups, outliers.map((v, i) => ({ v: v.slice(), g: i === 0 ? 1 : 2, error: true })));

  const st = { done: new Set(), view: 'algo' };
  const S = createStage(canvas, { camera: [11, 8, 13], target: [BOX / 2, BOX / 3, BOX / 2], minDistance: 6 });
  S.ground(40, -0.02);
  // axes
  const axisMat = new THREE.LineBasicMaterial({ color: col('ink-2') });
  [[BOX, 0, 0], [0, BOX, 0], [0, 0, BOX]].forEach((e, i) => {
    S.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(...e)]), axisMat));
    const l = S.label(`<b>${esc(axes[i])}</b>`, 'axis-label'); l.position.set(...e.map((x) => x * 1.08)); S.scene.add(l);
  });
  const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(BOX, BOX, BOX)), new THREE.LineBasicMaterial({ color: col('line') }));
  box.position.set(BOX / 2, BOX / 2, BOX / 2); S.scene.add(box);

  const geo = new THREE.SphereGeometry(0.16, 16, 10);
  const mats = CLUSTER_COLS.map((c) => S.mat(c, { roughness: 0.4 }));
  const flagMat = new THREE.MeshBasicMaterial({ color: col('bad'), wireframe: true });
  recs.forEach((r) => {
    r.mesh = new THREE.Mesh(geo, mats[0]); r.mesh.castShadow = true; S.scene.add(r.mesh);
    if (r.missing || r.dup || r.error) { r.flag = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 6), flagMat); r.mesh.add(r.flag); }
  });

  // current feature values for a record (what the algorithm sees)
  const medianAge = (() => { const a = recs.filter((r) => !r.missing && !r.error).map((r) => r.v[1]).sort((x, y) => x - y); return a[a.length >> 1]; })();
  const live = () => recs.filter((r) => !(r.dup && st.done.has('dups')) && !(r.error && st.done.has('noise')));
  const feat = (r) => [r.v[0], r.missing ? (st.done.has('missing') ? medianAge : 0) : r.v[1], r.v[2]];
  function coords(list) {
    const F = list.map(feat);
    const mins = [0, 1, 2].map((d) => Math.min(...F.map((f) => f[d]))), maxs = [0, 1, 2].map((d) => Math.max(...F.map((f) => f[d])));
    if (st.done.has('scale')) return F.map((f) => f.map((v, d) => (v - mins[d]) / (maxs[d] - mins[d] || 1)));
    return F;
  }
  function display(list, F) {
    if (st.view === 'chart' || st.done.has('scale')) {
      const mins = [0, 1, 2].map((d) => Math.min(...F.map((f) => f[d]))), maxs = [0, 1, 2].map((d) => Math.max(...F.map((f) => f[d])));
      return F.map((f) => f.map((v, d) => ((v - mins[d]) / (maxs[d] - mins[d] || 1)) * BOX));
    }
    const k = BOX / Math.max(...F.flat());   // equal units on every axis
    return F.map((f) => f.map((v) => v * k));
  }

  let lastPurity = 0;
  function update() {
    const list = live(), F = coords(list), P = display(list, F);
    const km = kmeans(F, 3);
    lastPurity = purity(km.A, list.map((r) => r.g));
    // stable colours: map cluster → majority true group
    const map = {}; km.A.forEach((a, i) => { (map[a] ??= [0, 0, 0])[list[i].g]++; });
    const colourOf = (a) => map[a].indexOf(Math.max(...map[a]));
    recs.forEach((r) => { r.mesh.visible = list.includes(r); });
    list.forEach((r, i) => {
      const to = new THREE.Vector3(P[i][0], P[i][1], P[i][2]), from = r.mesh.position.clone();
      r.mesh.material = mats[colourOf(km.A[i])];
      if (r.flag) r.flag.visible = !((r.missing && st.done.has('missing')) || (r.error && st.done.has('noise')));
      S.tween(700, (k) => r.mesh.position.lerpVectors(from, to, k));
    });
    sync();
    if (st.done.size === steps.length && lastPurity >= 0.9) ctx.complete('Clean data — k-means found the real groups');
  }

  controls.innerHTML = `
    <div class="ctl-group"><span class="slot-l">View</span><div class="toggle-row">
      <button class="chip-opt" data-view="algo">As k-means sees it (equal units)</button><button class="chip-opt" data-view="chart">As a chart (each axis stretched)</button></div></div>
    <ol class="missions" id="steps"></ol>
    <div class="stats"><div class="stat"><span>Customers used</span><b id="n">–</b></div><div class="stat"><span>k-means matches real groups</span><b id="pur">–</b></div></div>
    <div class="readout" id="read">Red cages mark problem records. Start with step 1.</div>`;
  const $ = (s) => controls.querySelector(s);
  function sync() {
    const next = steps.find((s) => !st.done.has(s.id));
    $('#steps').innerHTML = steps.map((s) => `<li class="${st.done.has(s.id) ? 'done' : s === next ? 'now' : ''}"><span><b>${esc(s.label)}</b> <span class="muted">· ${esc(s.note)}</span>${s === next ? `<br><button class="btn primary sm" data-step="${s.id}" style="margin-top:6px">Apply</button>` : ''}</span></li>`).join('');
    $('#steps').querySelector('[data-step]')?.addEventListener('click', (e) => apply(e.target.dataset.step));
    controls.querySelectorAll('[data-view]').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.view === st.view)); b.disabled = st.done.has('scale'); });
    $('#n').textContent = live().length;
    $('#pur').textContent = `${Math.round(lastPurity * 100)}%`;
  }
  function apply(id) {
    const s = steps.find((x) => x.id === id); st.done.add(id);
    const extra = { scale: ` Now age and visits count as much as income — k-means matches the real groups ${0}%.` }[id] || '';
    update();
    $('#read').innerHTML = `<b>${esc(s.label)}.</b> ${esc(s.kid)}${extra.replace('0%', `${Math.round(lastPurity * 100)}%`)}`;
  }
  controls.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => { st.view = b.dataset.view; update(); }));
  update();
  return S;
}
