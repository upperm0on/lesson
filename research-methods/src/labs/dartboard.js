// Lab 7 — validity vs reliability as darts: bias pushes, noise scatters.
import { createStage, THREE, col, gauss, ease } from '../core/stage3d.js';
import { esc } from '../ui/format.js';

const R = 3, DARTS = 8, BIAS_DIR = new THREE.Vector2(Math.SQRT1_2, Math.SQRT1_2);

export function mount({ canvas, controls }, ctx) {
  const { quadrants } = ctx.data;
  const S = createStage(canvas, { camera: [0, 1.4, 11], target: [0, 1.6, 0], minDistance: 6 });
  S.ground(30, -1.6);
  const board = new THREE.Group(); board.position.set(0, 1.6, 0); S.scene.add(board);
  const ringCols = ['surface', 'part-test', 'surface', 'part-test', 'hot'];
  ringCols.forEach((c, i) => {
    const r = R * (1 - i / ringCols.length);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.2 + i * 0.02, 64), S.mat(c, { roughness: 0.7 }));
    m.rotation.x = Math.PI / 2; m.position.z = i * 0.012; m.castShadow = true; board.add(m);
  });
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.2), S.mat('muted')); stand.position.set(0, -0.1, -0.3); S.scene.add(stand);
  // wind arrow showing the bias
  const arrow = new THREE.ArrowHelper(new THREE.Vector3(BIAS_DIR.x, BIAS_DIR.y, 0), new THREE.Vector3(-3.5, -1.4, 0.4).add(board.position), 1, col('warn'), 0.35, 0.22);
  S.scene.add(arrow);
  // noise halo showing spread
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.98, 1, 64), new THREE.MeshBasicMaterial({ color: col('accent'), transparent: true, opacity: 0.6 }));
  halo.position.z = 0.2; board.add(halo);

  const dartGeo = new THREE.ConeGeometry(0.06, 0.5, 10); dartGeo.rotateX(-Math.PI / 2);
  const flightGeo = new THREE.BoxGeometry(0.22, 0.22, 0.02);
  let darts = [];
  const clear = () => { darts.forEach((d) => board.remove(d)); darts = []; };

  controls.innerHTML = `
    <label class="slider" style="--c:var(--warn)"><span><b>Bias</b> <small>a steady push · systematic error</small></span><input type="range" min="0" max="2" step="0.05" value="0" id="bias"><output id="biasO">0</output></label>
    <label class="slider" style="--c:var(--accent)"><span><b>Noise</b> <small>random scatter · random error</small></span><input type="range" min="0.05" max="1.3" step="0.05" value="0.2" id="noise"><output id="noiseO">0.2</output></label>
    <button class="btn primary" id="throw">Throw ${DARTS} darts</button>
    <div class="quad" id="quad">${quadrants.map((q) => `<div class="q" data-q="${q.id}"><b>${esc(q.label)}</b><small>${esc(q.note)}</small></div>`).join('')}</div>
    <p class="feedback" id="fb" aria-live="polite"></p>`;
  const $ = (s) => controls.querySelector(s);
  const found = new Set();
  const params = () => ({ b: +$('#bias').value, n: +$('#noise').value });
  function sync() {
    const { b, n } = params();
    $('#biasO').textContent = b.toFixed(2); $('#noiseO').textContent = n.toFixed(2);
    arrow.setLength(Math.max(0.05, b * 1.4), 0.35, 0.22); arrow.visible = b > 0.02;
    halo.scale.setScalar(n * 1.6); halo.position.set(BIAS_DIR.x * b, BIAS_DIR.y * b, 0.2);
  }
  $('#bias').addEventListener('input', sync); $('#noise').addEventListener('input', sync); sync();

  let busy = false;
  $('#throw').addEventListener('click', async () => {
    if (busy) return; busy = true;
    clear();
    const { b, n } = params();
    const hits = [];
    for (let i = 0; i < DARTS; i++) {
      const p = new THREE.Vector2(BIAS_DIR.x * b + gauss() * n, BIAS_DIR.y * b + gauss() * n);
      hits.push(p);
      const d = new THREE.Group();
      const tip = new THREE.Mesh(dartGeo, S.mat('ink')); d.add(tip);
      const fl = new THREE.Mesh(flightGeo, S.mat(i % 2 ? 'hot' : 'accent')); fl.position.z = 0.3; d.add(fl);
      board.add(d); darts.push(d);
      const from = new THREE.Vector3(p.x * 0.3, -1.5, 9), to = new THREE.Vector3(p.x, p.y, 0.35);
      S.tween(380, (k) => { d.position.lerpVectors(from, to, k); d.position.y += Math.sin(k * Math.PI) * 1.2; }, ease.inOut);
      await new Promise((r) => setTimeout(r, 110));
    }
    await new Promise((r) => setTimeout(r, 400));
    const c = hits.reduce((a, h) => a.add(h), new THREE.Vector2()).multiplyScalar(1 / DARTS);
    const spread = Math.sqrt(hits.reduce((a, h) => a + h.distanceToSquared(c), 0) / DARTS);
    const valid = c.length() < 0.55, reliable = spread < 0.5;
    const id = valid && reliable ? 'vr' : reliable ? 'r' : valid ? 'v' : 'none';
    found.add(id);
    controls.querySelectorAll('.q').forEach((q) => { q.classList.toggle('found', found.has(q.dataset.q)); q.classList.toggle('now', q.dataset.q === id); });
    const research = { vr: 'Like a well-controlled study with a measure that really captures your idea.', r: 'Like always benchmarking on your own fast laptop: consistent, but pushed off the truth.', v: 'Like too few runs on a noisy machine: right on average, but each result jumps around.', none: 'Biased measure + noisy data. Fix the bias first — more data will not remove it.' }[id];
    $('#fb').innerHTML = `<b>${esc(quadrants.find((q) => q.id === id).label)}.</b> Off-centre by ${c.length().toFixed(2)}, spread ${spread.toFixed(2)}. ${research} <span class="muted">(${found.size}/4 found)</span>`;
    if (found.size === 4) ctx.complete('All four combinations found');
    busy = false;
  });
  return S;
}
