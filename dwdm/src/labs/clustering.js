// Lab 11 — k-means (step by step) vs DBSCAN on blobs and rings.
import { createStage, THREE, col } from '../core/stage3d.js';
import { rng } from '../core/rng.js';
import { esc } from '../ui/format.js';

const PALETTE = ['part-think', 'part-find', 'part-test', 'part-share', 'part-listen', 'hot'];
const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

export function makeSets({ blobs, rings }) {
  const R = rng(19);
  const centres = [[-3, 1.4, -1.5], [2.6, 2.6, -1], [0, 1.2, 2.8]];
  const B = centres.flatMap((c, g) => Array.from({ length: blobs.n }, () => ({ p: c.map((v, i) => v + R.gauss() * (i === 1 ? 0.45 : 0.75)), g })));
  const ring = (r, n, g) => Array.from({ length: n }, () => { const a = R.next() * Math.PI * 2, rr = r + R.gauss() * 0.14; return { p: [Math.cos(a) * rr, 1.5 + R.gauss() * 0.12, Math.sin(a) * rr], g }; });
  const nIn = Math.round(rings.n * 0.32);
  return { blobs: B, rings: [...ring(1.4, nIn, 0), ...ring(4, rings.n - nIn, 1)] };
}
/** Harmonic mean of purity and inverse purity; noise (-1) counts as wrong. */
export function matchScore(A, truth) {
  const n = A.length, tab = {};
  A.forEach((a, i) => { if (a < 0) return; (tab[a] ??= {}); tab[a][truth[i]] = (tab[a][truth[i]] || 0) + 1; });
  const pur = Object.values(tab).reduce((s, m) => s + Math.max(...Object.values(m)), 0) / n;
  const classes = [...new Set(truth)];
  const inv = classes.reduce((s, c) => s + Math.max(0, ...Object.values(tab).map((m) => m[c] || 0)), 0) / n;
  return pur + inv ? (2 * pur * inv) / (pur + inv) : 0;
}
export function dbscan(P, eps, minPts) {
  const e2 = eps * eps, A = Array(P.length).fill(undefined);
  const nb = (i) => P.map((_, j) => j).filter((j) => d2(P[i], P[j]) <= e2);
  let c = 0;
  for (let i = 0; i < P.length; i++) {
    if (A[i] !== undefined) continue;
    const N = nb(i);
    if (N.length < minPts) { A[i] = -1; continue; }
    A[i] = c; const queue = N.filter((j) => j !== i);
    while (queue.length) {
      const j = queue.shift();
      if (A[j] === -1) A[j] = c;
      if (A[j] !== undefined) continue;
      A[j] = c;
      const Nj = nb(j); if (Nj.length >= minPts) queue.push(...Nj);
    }
    c++;
  }
  return A;
}

export function mount({ canvas, controls }, ctx) {
  const sets = makeSets(ctx.data);
  const S = createStage(canvas, { camera: [0, 9, 12], target: [0, 1.5, 0], minDistance: 6 });
  S.ground(30, -0.01);
  const geo = new THREE.SphereGeometry(0.12, 12, 8);
  const mats = PALETTE.map((c) => S.mat(c)), noiseMat = new THREE.MeshStandardMaterial({ color: col('muted'), transparent: true, opacity: 0.45 }), plain = S.mat('ink-2');
  const cGeo = new THREE.SphereGeometry(0.38, 24, 16);
  let meshes = [], cents = [];
  const st = { set: 'blobs', algo: 'kmeans', k: 3, eps: 0.7, minPts: 4, A: null, C: null, phase: 'none' };
  const done = new Set();
  const pts = () => sets[st.set];

  function rebuildPoints() {
    meshes.forEach((m) => S.scene.remove(m));
    meshes = pts().map(({ p }) => { const m = new THREE.Mesh(geo, plain); m.position.set(...p); m.castShadow = true; S.scene.add(m); return m; });
  }
  function drawCentroids() {
    cents.forEach((c) => S.scene.remove(c)); cents = [];
    if (st.algo !== 'kmeans' || !st.C) return;
    cents = st.C.map((c, j) => {
      const m = new THREE.Mesh(cGeo, new THREE.MeshStandardMaterial({ color: col(PALETTE[j]), transparent: true, opacity: 0.55, emissive: col(PALETTE[j]), emissiveIntensity: 0.3 }));
      m.position.set(...c); S.scene.add(m); return m;
    });
  }
  function paint() {
    meshes.forEach((m, i) => { const a = st.A?.[i]; m.material = a == null ? plain : a < 0 ? noiseMat : mats[a % mats.length]; });
    drawCentroids(); score();
  }

  // k-means pieces
  const R = rng(7);
  function initKm() {
    const P = pts().map((x) => x.p);
    const C = [P[Math.floor(R.next() * P.length)].slice()];
    while (C.length < st.k) {
      const d = P.map((p) => Math.min(...C.map((c) => d2(p, c))));
      let t = R.next() * d.reduce((a, b) => a + b, 0), i = 0; while (t > d[i] && i < P.length - 1) { t -= d[i]; i++; }
      C.push(P[i].slice());
    }
    st.C = C; st.A = null; st.phase = 'init'; paint();
    say('Centres placed with <b>k-means++</b> (spread far apart). Now <b>Assign</b>.');
  }
  function assign() {
    const P = pts().map((x) => x.p); let changed = 0;
    const A = P.map((p, i) => { let b = 0, bd = Infinity; st.C.forEach((c, j) => { const d = d2(p, c); if (d < bd) { bd = d; b = j; } }); if (st.A?.[i] !== b) changed++; return b; });
    st.A = A; st.phase = 'assigned'; paint();
    say(changed ? `Each point joins its nearest centre. <b>${changed}</b> point${changed > 1 ? 's' : ''} changed colour. Now <b>Update</b>.` : '<b>Converged:</b> no point changed cluster.');
    return changed;
  }
  function update() {
    const P = pts().map((x) => x.p);
    const from = st.C.map((c) => c.slice());
    st.C = st.C.map((c, j) => { const m = P.filter((_, i) => st.A[i] === j); return m.length ? [0, 1, 2].map((d) => m.reduce((s, p) => s + p[d], 0) / m.length) : c; });
    st.phase = 'updated'; drawCentroids();
    cents.forEach((m, j) => S.tween(500, (k) => m.position.set(...from[j].map((v, d) => v + (st.C[j][d] - v) * k))));
    say('Each centre moves to the middle of its points. Assign again.');
  }
  function runAll() { if (!st.C) initKm(); for (let i = 0; i < 50; i++) { if (st.phase !== 'assigned') { if (!assign()) break; } update(); } assign(); }
  function runDb() { st.A = dbscan(pts().map((x) => x.p), st.eps, st.minPts); paint(); const nc = Math.max(-1, ...st.A) + 1, nn = st.A.filter((a) => a < 0).length; say(`DBSCAN found <b>${nc}</b> cluster${nc === 1 ? '' : 's'} and <b>${nn}</b> noise point${nn === 1 ? '' : 's'} (grey).`); }

  function score() {
    const s = st.A ? matchScore(st.A, pts().map((x) => x.g)) : null;
    $('#score').textContent = s == null ? '–' : `${Math.round(s * 100)}%`;
    if (s != null && s >= ctx.data.target) {
      if (st.set === 'blobs' && st.algo === 'kmeans') done.add('blobs');
      if (st.set === 'rings' && st.algo === 'dbscan') done.add('rings');
    }
    $('#hint').innerHTML = st.set === 'rings' && st.algo === 'kmeans' && st.A ? '<div class="fb no">k-means draws straight borders halfway between centres, so it cuts both rings into pieces. Try <b>DBSCAN</b>.</div>' : '';
    syncMissions();
    if (done.size === 2) ctx.complete('Right algorithm for each shape');
  }

  controls.innerHTML = `
    <ul class="missions" id="ms"></ul>
    <div class="ctl-group"><span class="slot-l">Dataset</span><div class="toggle-row"><button class="chip-opt" data-set="blobs">Blobs</button><button class="chip-opt" data-set="rings">Rings</button></div></div>
    <div class="ctl-group"><span class="slot-l">Algorithm</span><div class="toggle-row"><button class="chip-opt" data-algo="kmeans">k-means</button><button class="chip-opt" data-algo="dbscan">DBSCAN</button></div></div>
    <div id="kmBox"><label class="slider"><span><b>k</b> <small>number of clusters</small></span><input type="range" min="2" max="6" step="1" value="3" id="k"><output id="kO"></output></label>
      <div class="toggle-row" style="margin-top:8px"><button class="btn ghost sm" id="init">1 · Place centres</button><button class="btn ghost sm" id="asg">2 · Assign</button><button class="btn ghost sm" id="upd">3 · Update</button><button class="btn primary sm" id="all">Run to the end</button></div></div>
    <div id="dbBox" hidden><label class="slider"><span><b>Radius ε</b> <small>how close is a neighbour</small></span><input type="range" min="0.2" max="3" step="0.05" value="0.7" id="eps"><output id="epsO"></output></label>
      <label class="slider"><span><b>minPts</b> <small>neighbours to be “dense”</small></span><input type="range" min="2" max="12" step="1" value="4" id="mp"><output id="mpO"></output></label></div>
    <div class="stats"><div class="stat wide"><span>Match with the hidden true groups</span><b id="score">–</b></div></div>
    <div class="readout" id="read"></div>
    <div id="hint"></div>`;
  const $ = (s) => controls.querySelector(s);
  const say = (html) => { $('#read').innerHTML = html; };
  function syncMissions() {
    $('#ms').innerHTML = `<li class="${done.has('blobs') ? 'done' : 'now'}"><span><b>Blobs:</b> run k-means until it matches ≥ ${ctx.data.target * 100}%.</span></li>
      <li class="${done.has('rings') ? 'done' : done.has('blobs') ? 'now' : ''}"><span><b>Rings:</b> try k-means first, then separate the rings with DBSCAN.</span></li>`;
  }
  function sync() {
    controls.querySelectorAll('[data-set]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.set === st.set)));
    controls.querySelectorAll('[data-algo]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.algo === st.algo)));
    $('#kmBox').hidden = st.algo !== 'kmeans'; $('#dbBox').hidden = st.algo !== 'dbscan';
    $('#kO').textContent = st.k; $('#epsO').textContent = st.eps.toFixed(2); $('#mpO').textContent = st.minPts;
    $('#asg').disabled = !st.C; $('#upd').disabled = st.phase !== 'assigned';
  }
  function resetRun() { st.A = null; st.C = null; st.phase = 'none'; paint(); if (st.algo === 'dbscan') runDb(); else say('Press <b>Place centres</b>, then step through Assign and Update.'); sync(); }
  controls.querySelectorAll('[data-set]').forEach((b) => b.addEventListener('click', () => { st.set = b.dataset.set; rebuildPoints(); resetRun(); }));
  controls.querySelectorAll('[data-algo]').forEach((b) => b.addEventListener('click', () => { st.algo = b.dataset.algo; resetRun(); }));
  $('#k').addEventListener('input', (e) => { st.k = +e.target.value; resetRun(); });
  $('#init').addEventListener('click', () => { initKm(); sync(); });
  $('#asg').addEventListener('click', () => { assign(); sync(); });
  $('#upd').addEventListener('click', () => { update(); sync(); });
  $('#all').addEventListener('click', () => { runAll(); sync(); });
  $('#eps').addEventListener('input', (e) => { st.eps = +e.target.value; sync(); runDb(); });
  $('#mp').addEventListener('input', (e) => { st.minPts = +e.target.value; sync(); runDb(); });
  rebuildPoints(); resetRun(); syncMissions();
  return S;
}
