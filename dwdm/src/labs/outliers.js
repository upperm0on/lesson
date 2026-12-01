// Lab 12 — anomalies in mobile money transfers: z-score vs Isolation Forest, plus "isolate this point".
import { createStage, THREE, col } from '../core/stage3d.js';
import { rng, clamp } from '../core/rng.js';
import { esc } from '../ui/format.js';

const BOX = 8;
const cN = (n) => (n > 2 ? 2 * (Math.log(n - 1) + 0.5772156649) - (2 * (n - 1)) / n : n === 2 ? 1 : 0);

export function makeTransfers({ n, planted, seed }) {
  const R = rng(seed);
  const T = Array.from({ length: n }, () => ({
    amount: Math.round(Math.exp(5 + R.gauss() * 0.6)), hour: clamp(14 + R.gauss() * 3.5, 6, 23), km: Math.min(120, -Math.log(1 - R.next()) * 8), odd: false,
  }));
  for (let i = 0; i < planted; i++) {
    const big = i < planted / 3;
    T.push(big ? { amount: Math.round(R.range(6000, 20000)), hour: clamp(13 + R.gauss() * 3, 8, 20), km: R.range(1, 15), odd: 'huge amount' }
      : { amount: Math.round(R.range(90, 300)), hour: R.range(1, 4.5), km: R.range(220, 450), odd: 'normal amount, 3 a.m., far from home' });
  }
  return T;
}
export const feats = (t) => [Math.log(t.amount), t.hour, Math.log1p(t.km)];

export function isolationForest(X, { trees, sample, seed }) {
  const R = rng(seed), lim = Math.ceil(Math.log2(sample)), D = X[0].length;
  const build = (idx, h) => {
    if (h >= lim || idx.length <= 1) return { size: idx.length };
    const f = Math.floor(R.next() * D);
    const vals = idx.map((i) => X[i][f]); const lo = Math.min(...vals), hi = Math.max(...vals);
    if (lo === hi) return { size: idx.length };
    const t = R.range(lo, hi);
    return { f, t, l: build(idx.filter((i) => X[i][f] < t), h + 1), r: build(idx.filter((i) => X[i][f] >= t), h + 1) };
  };
  const forest = Array.from({ length: trees }, () => {
    const idx = []; while (idx.length < Math.min(sample, X.length)) idx.push(Math.floor(R.next() * X.length));
    return build(idx, 0);
  });
  const path = (node, x, h) => (node.f == null ? h + cN(node.size) : path(x[node.f] < node.t ? node.l : node.r, x, h + 1));
  return X.map((x) => 2 ** (-(forest.reduce((s, tr) => s + path(tr, x, 0), 0) / trees) / cN(Math.min(sample, X.length))));
}

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const T = makeTransfers(D), X = T.map(feats);
  const iso = isolationForest(X, D);
  const mu = T.reduce((s, t) => s + t.amount, 0) / T.length, sd = Math.sqrt(T.reduce((s, t) => s + (t.amount - mu) ** 2, 0) / T.length);
  const zs = T.map((t) => Math.abs((t.amount - mu) / sd));
  const mins = [0, 1, 2].map((d) => Math.min(...X.map((x) => x[d]))), maxs = [0, 1, 2].map((d) => Math.max(...X.map((x) => x[d])));
  const W = (x) => x.map((v, d) => ((v - mins[d]) / (maxs[d] - mins[d])) * BOX);

  const S = createStage(canvas, { camera: [13, 9, 13], target: [BOX / 2, BOX / 2.5, BOX / 2], minDistance: 6, fitAspect: 1.9 });
  S.ground(40, -0.02);
  const axisMat = new THREE.LineBasicMaterial({ color: col('ink-2') });
  [['Amount (log GH₵)', [BOX, 0, 0]], ['Hour of day', [0, BOX, 0]], ['Distance from home (log km)', [0, 0, BOX]]].forEach(([name, e]) => {
    S.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(...e)]), axisMat));
    const l = S.label(`<b>${esc(name)}</b>`, 'axis-label'); l.position.set(...e.map((x) => x * 1.1)); S.scene.add(l);
  });
  const geo = new THREE.SphereGeometry(0.11, 12, 8);
  const meshes = T.map((t, i) => { const m = new THREE.Mesh(geo, S.mat('accent')); m.position.set(...W(X[i])); S.scene.add(m); S.pick(m, () => isolate(i), (on) => m.scale.setScalar(on ? 1.8 : 1)); return m; });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 8, 24), new THREE.MeshBasicMaterial({ color: col('ink') }));
  ring.visible = false; S.scene.add(ring);
  S.tick(() => { if (ring.visible) ring.lookAt(S.camera.position); });
  const flagMat = S.mat('hot', { emissive: col('hot'), emissiveIntensity: 0.35 }), okMat = S.mat('accent'), dimMat = new THREE.MeshStandardMaterial({ color: col('accent'), transparent: true, opacity: 0.35 });

  // isolation animation
  const cutGroup = new THREE.Group(); S.scene.add(cutGroup);
  const isoBox = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: col('hot') }));
  isoBox.visible = false; S.scene.add(isoBox);
  let anim = 0;
  const isolated = { normal: null, odd: null };
  async function isolate(i) {
    const my = ++anim; const R = rng(1000 + i + Math.floor(Math.random() * 1000));
    cutGroup.clear(); ring.visible = true; ring.position.copy(meshes[i].position);
    let lo = [...mins], hi = [...maxs], inside = X.map((_, j) => j), cuts = 0;
    isoBox.visible = true;
    const showBox = () => { const a = W(lo), b = W(hi); isoBox.scale.set(...b.map((v, d) => Math.max(0.05, v - a[d]))); isoBox.position.set(...a.map((v, d) => (v + b[d]) / 2)); };
    showBox();
    while (inside.length > 1 && cuts < 60) {
      const f = Math.floor(R.next() * 3), t = R.range(lo[f], hi[f]);
      const mine = X[i][f] < t;
      if (mine) hi[f] = t; else lo[f] = t;
      inside = inside.filter((j) => (mine ? X[j][f] < t : X[j][f] >= t));
      cuts++;
      const p = new THREE.Mesh(new THREE.PlaneGeometry(BOX, BOX), new THREE.MeshBasicMaterial({ color: col('hot'), transparent: true, opacity: 0.08, side: THREE.DoubleSide }));
      const wpos = ((t - mins[f]) / (maxs[f] - mins[f])) * BOX;
      if (f === 0) { p.rotation.y = Math.PI / 2; p.position.set(wpos, BOX / 2, BOX / 2); } else if (f === 1) { p.rotation.x = Math.PI / 2; p.position.set(BOX / 2, wpos, BOX / 2); } else p.position.set(BOX / 2, BOX / 2, wpos);
      cutGroup.add(p); showBox();
      $('#read').innerHTML = `Cut ${cuts}: <b>${inside.length}</b> transfer${inside.length > 1 ? 's' : ''} still in the box with it…`;
      await new Promise((r) => setTimeout(r, 160));
      if (my !== anim) return;
    }
    const t = T[i];
    const kind = t.odd ? 'odd' : 'normal';
    isolated[kind] = cuts;
    $('#read').innerHTML = `GH₵ ${t.amount.toLocaleString()} at ${String(Math.floor(t.hour)).padStart(2, '0')}:${String(Math.floor((t.hour % 1) * 60)).padStart(2, '0')}, ${Math.round(t.km)} km from home.<br>
      Isolated in <b>${cuts} cut${cuts > 1 ? 's' : ''}</b>. Isolation Forest score ${iso[i].toFixed(2)} ${t.odd ? `· <b>planted fraud</b> (${esc(t.odd)})` : '· a normal transfer'}.
      ${isolated.normal && isolated.odd ? `<br>Normal: ${isolated.normal} cuts vs odd: ${isolated.odd} cuts. (Random — the forest averages 100 trees.)` : `<br>Now click a ${t.odd ? 'normal transfer from the main cloud' : 'lonely point far from the cloud'}.`}`;
    check();
  }

  const st = { method: 'iso', pct: 5 };
  controls.innerHTML = `
    <ul class="missions" id="ms"></ul>
    <div class="ctl-group"><span class="slot-l">Detector</span><div class="toggle-row"><button class="chip-opt" data-m="z">z-score on amount</button><button class="chip-opt" data-m="iso">Isolation Forest (all 3)</button></div></div>
    <label class="slider" style="--c:var(--hot)"><span><b>Flag the top</b> <small>% most suspicious</small></span><input type="range" min="1" max="15" step="1" value="5" id="pct"><output id="pctO"></output></label>
    <div class="stats"><div class="stat"><span>Flagged</span><b id="fl"></b></div><div class="stat"><span>Planted frauds caught</span><b id="cg"></b></div></div>
    <div class="readout" id="read">Click any ball to watch random cuts isolate it.</div>`;
  const $ = (s) => controls.querySelector(s);
  let caughtShare = 0, flaggedShare = 0;
  function update() {
    const score = st.method === 'iso' ? iso : zs;
    const k = Math.round((st.pct / 100) * T.length);
    const top = new Set(score.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0]).slice(0, k).map(([, i]) => i));
    const planted = T.filter((t) => t.odd).length, caught = T.filter((t, i) => t.odd && top.has(i)).length;
    caughtShare = caught / planted; flaggedShare = k / T.length;
    meshes.forEach((m, i) => { m.material = top.has(i) ? flagMat : st.pct ? dimMat : okMat; });
    controls.querySelectorAll('[data-m]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === st.method)));
    $('#pctO').textContent = `${st.pct}%`; $('#fl').textContent = `${k} of ${T.length}`; $('#cg').textContent = `${caught} of ${planted}`;
    const missedCtx = T.filter((t, i) => t.odd && !t.odd.startsWith('huge') && !top.has(i)).length;
    if (st.method === 'z') $('#read').innerHTML = `z-score looks only at amount. It catches the huge transfers but misses <b>${missedCtx}</b> normal-sized transfers made at 3 a.m. far from home.`;
    check();
  }
  function check() {
    const goal3 = st.method === 'iso' && caughtShare >= 0.8 && flaggedShare <= 0.06;
    $('#ms').innerHTML = `<li class="${isolated.normal ? 'done' : 'now'}"><span>Isolate a <b>normal</b> transfer (click one in the crowd).</span></li>
      <li class="${isolated.odd ? 'done' : isolated.normal ? 'now' : ''}"><span>Isolate an <b>odd</b> one (click a lonely ball).</span></li>
      <li class="${goal3 ? 'done' : ''}"><span>With Isolation Forest, catch ≥ 80% of planted frauds while flagging ≤ 6%.</span></li>`;
    if (isolated.normal && isolated.odd && goal3) ctx.complete('Isolated and caught the odd ones');
  }
  controls.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => { st.method = b.dataset.m; update(); }));
  $('#pct').addEventListener('input', (e) => { st.pct = +e.target.value; update(); });
  update();
  return S;
}
