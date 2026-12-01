// Lab 5 — the benchmark race. Confounders (cold cache, run order, background
// load) can make the slower algorithm "win" until the test is made fair.
import { createStage, THREE, col, gauss } from '../core/stage3d.js';
import { esc } from '../ui/format.js';

const X0 = -6, X1 = 6, T0 = 70, T1 = 170;      // time axis (ms) → world x
const tx = (t) => X0 + ((Math.min(T1, Math.max(T0, t)) - T0) / (T1 - T0)) * (X1 - X0);

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const S = createStage(canvas, { camera: [0, 9, 9.5], target: [0, 0.3, 0.3], minDistance: 6 });
  S.ground(30);
  const lanes = { A: { z: -1.2, c: 'accent' }, B: { z: 1.2, c: 'part-test' } };

  // lanes + axis ticks
  for (const [k, l] of Object.entries(lanes)) {
    const lane = new THREE.Mesh(new THREE.BoxGeometry(X1 - X0 + 1, 0.08, 1.6), S.mat('bg-2'));
    lane.position.set(0, 0.04, l.z); lane.receiveShadow = true; S.scene.add(lane);
    const lab = S.label(`<b>Algorithm ${k}</b>`, `lane-label lane-${k}`); lab.position.set(X0 - 1.1, 0.5, l.z); S.scene.add(lab);
  }
  for (let t = 80; t <= 160; t += 20) {
    const lab = S.label(`${t} ms`, 'tick-label'); lab.position.set(tx(t), 0.05, 2.6); S.scene.add(lab);
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 4.4), S.mat('line')); tick.position.set(tx(t), 0.09, 0); S.scene.add(tick);
  }
  const meanBars = {};
  for (const [k, l] of Object.entries(lanes)) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.4, 1.5), new THREE.MeshStandardMaterial({ color: col(l.c), transparent: true, opacity: 0.85 }));
    b.position.set(tx(100), 1.2, l.z); b.visible = false; S.scene.add(b); meanBars[k] = b;
    const ci = new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 1.5), new THREE.MeshStandardMaterial({ color: col(l.c), transparent: true, opacity: 0.25 }));
    ci.position.set(0, 2.45, l.z); ci.visible = false; S.scene.add(ci); meanBars[k + 'ci'] = ci;
  }
  // runners
  const runners = {};
  for (const [k, l] of Object.entries(lanes)) {
    const r = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.5, 6, 16), S.mat(l.c, { roughness: 0.3 }));
    r.position.set(X0, 0.6, l.z); r.castShadow = true; S.scene.add(r); runners[k] = r;
  }
  // dots
  const dotGeo = new THREE.SphereGeometry(0.12, 12, 8);
  let dots = [];
  const clearDots = () => { dots.forEach((d) => { S.scene.remove(d); d.material.dispose(); }); dots = []; };

  controls.innerHTML = `
    <label class="slider"><span><b>Runs per algorithm</b></span><input type="range" min="1" max="40" value="1" id="runs"><output id="runsO">1</output></label>
    <label class="switch"><input type="checkbox" id="warm"><span>Warm-up runs first <small>no cold-cache penalty</small></span></label>
    <label class="switch"><input type="checkbox" id="rand"><span>Shuffle run order <small>A doesn’t always go first</small></span></label>
    <label class="switch"><input type="checkbox" id="quiet"><span>Quiet machine <small>close background apps</small></span></label>
    <button class="btn primary" id="go">Run experiment</button>
    <div class="result" id="res" aria-live="polite"><p class="muted">No runs yet.</p></div>
    <ul class="fair" id="fair"></ul>`;
  const $ = (s) => controls.querySelector(s);
  $('#runs').addEventListener('input', (e) => { $('#runsO').textContent = e.target.value; drawFair(); });
  ['#warm', '#rand', '#quiet'].forEach((s) => $(s).addEventListener('change', drawFair));

  const cfg = () => ({ n: +$('#runs').value, warm: $('#warm').checked, rand: $('#rand').checked, quiet: $('#quiet').checked });
  function drawFair() {
    const c = cfg();
    const rules = [[c.warm, 'Warm-up removes the cold-cache confounder'], [c.rand, 'Shuffled order shares out luck'], [c.quiet, 'Quiet machine cuts noise'], [c.n >= D.fairRuns, `At least ${D.fairRuns} runs`]];
    $('#fair').innerHTML = rules.map(([ok, t]) => `<li class="${ok ? 'ok' : ''}">${ok ? '✓' : '○'} ${esc(t)}</li>`).join('');
  }
  drawFair();

  function measure(alg, first, c) {
    const base = alg === 'A' ? D.trueA : D.trueB;
    let t = base;
    if (!c.warm && first) t += D.coldPenalty;
    if (c.quiet) t += gauss() * D.quietLoad.sd;
    else { t += gauss() * D.noisyLoad.sd; if (Math.random() < D.noisyLoad.spikeP) t += Math.random() * D.noisyLoad.spike; }
    return t;
  }
  const stats = (a) => { const n = a.length, m = a.reduce((x, y) => x + y, 0) / n; const sd = n > 1 ? Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (n - 1)) : 0; return { m, sd, ci: n > 1 ? 1.96 * sd / Math.sqrt(n) : null, n }; };

  let busy = false;
  $('#go').addEventListener('click', async () => {
    if (busy) return; busy = true; $('#go').disabled = true;
    const c = cfg();
    clearDots(); Object.values(meanBars).forEach((b) => (b.visible = false));
    const res = { A: [], B: [] };
    const bins = { A: {}, B: {} };
    const speed = Math.max(60, 900 / c.n);
    for (let i = 0; i < c.n; i++) {
      const aFirst = c.rand ? Math.random() < 0.5 : true;
      const tA = measure('A', aFirst, c), tB = measure('B', !aFirst, c);
      res.A.push(tA); res.B.push(tB);
      // race animation
      const order = aFirst ? ['A', 'B'] : ['B', 'A'];
      for (const k of order) {
        const t = k === 'A' ? tA : tB, r = runners[k];
        await S.tween(speed * (t / 100) * 0.5, (e) => { r.position.x = X0 + (tx(t) - X0) * e; r.position.y = 0.6 + Math.abs(Math.sin(e * 10)) * 0.15; });
        const bin = Math.round(tx(t) / 0.26);
        bins[k][bin] = (bins[k][bin] || 0) + 1;
        const d = new THREE.Mesh(dotGeo, new THREE.MeshStandardMaterial({ color: col(lanes[k].c) }));
        d.position.set(bin * 0.26, 0.2 + (bins[k][bin] - 1) * 0.25, lanes[k].z + 0.45); d.castShadow = true;
        S.scene.add(d); dots.push(d);
        r.position.x = X0;
      }
    }
    const sA = stats(res.A), sB = stats(res.B);
    for (const [k, s] of [['A', sA], ['B', sB]]) {
      meanBars[k].position.x = tx(s.m); meanBars[k].visible = true;
      if (s.ci) { const ci = meanBars[k + 'ci']; ci.visible = true; ci.position.x = tx(s.m); ci.scale.x = Math.max(0.05, tx(s.m + s.ci) - tx(s.m - s.ci)); }
    }
    const winner = sA.m < sB.m ? 'A' : 'B';
    const diff = Math.abs(sA.m - sB.m);
    const fair = c.warm && c.rand && c.quiet && c.n >= D.fairRuns;
    const overlap = sA.ci && sB.ci && Math.abs(sA.m - sB.m) < sA.ci + sB.ci;
    const fmtS = (s) => `${s.m.toFixed(1)} ms${s.ci ? ` ± ${s.ci.toFixed(1)}` : ''}`;
    $('#res').innerHTML = `
      <div class="res-row"><span class="lane-A">A</span><b>${fmtS(sA)}</b></div>
      <div class="res-row"><span class="lane-B">B</span><b>${fmtS(sB)}</b></div>
      <p class="verdict ${fair ? 'ok' : 'warn'}"><b>${winner} looks faster by ${diff.toFixed(1)} ms.</b>
      ${fair ? (winner === 'A' ? ' This is a fair test — and A really is a little faster (true gap: 4 ms).' : ' Fair test, but noise still won this time. Add more runs.')
        : c.n < 2 ? ' One run can’t tell luck from truth.' : !c.warm && !c.rand ? ' But A always ran first on a cold cache — that’s a confounder, not speed!' : ' Some confounders are still loose — check the list below.'}
      ${overlap ? ' The confidence intervals overlap, so be careful claiming a winner.' : ''}</p>`;
    if (fair) ctx.complete('You ran a fair benchmark');
    busy = false; $('#go').disabled = false;
  });
  return S;
}
