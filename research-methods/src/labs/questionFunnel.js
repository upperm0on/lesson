// Lab 2 — fog of ideas squeezed through three rings into a beam.
import { createStage, THREE, col, rand } from '../core/stage3d.js';
import { esc } from '../ui/format.js';

const RING_Y = [3.2, 1.2, -0.8];
const WIDE = 3.2, SHARP = 0.55, TOP_R = 4.2, BOTTOM = -4;

export function mount({ canvas, controls }, ctx) {
  const { slots, template } = ctx.data;
  const S = createStage(canvas, { camera: [0, 2.2, 13], target: [0, 0.4, 0], minDistance: 6 });
  const choice = Object.fromEntries(slots.map((s) => [s.id, null]));
  const radii = RING_Y.map(() => WIDE);
  const target = [...radii];

  // rings
  const rings = RING_Y.map((y, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 12, 96), new THREE.MeshStandardMaterial({ color: col('muted'), roughness: 0.4 }));
    m.rotation.x = Math.PI / 2; m.position.y = y; S.scene.add(m);
    const lab = S.label(esc(slots[i].label), 'ring-label'); lab.position.set(WIDE + 0.8, y, 0); S.scene.add(lab);
    return { m, lab };
  });
  // translucent walls between rings
  const wallMat = new THREE.MeshStandardMaterial({ color: col('accent'), transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false });
  const walls = [0, 1].map(() => { const w = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 64, 1, true), wallMat); S.scene.add(w); return w; });
  function rebuildWalls() {
    walls.forEach((w, i) => {
      w.geometry.dispose();
      const h = RING_Y[i] - RING_Y[i + 1];
      w.geometry = new THREE.CylinderGeometry(radii[i], radii[i + 1], h, 64, 1, true);
      w.position.y = (RING_Y[i] + RING_Y[i + 1]) / 2;
    });
    rings.forEach((r, i) => { r.m.scale.set(radii[i], radii[i], 1); r.lab.position.x = radii[i] + 0.7; });
  }

  // particles
  const N = 900;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3), colr = new Float32Array(N * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colr, 3));
  const P = Array.from({ length: N }, () => spawn({}, true));
  function spawn(p, anywhere = false) {
    p.th = rand(0, Math.PI * 2); p.r0 = Math.sqrt(Math.random()) * TOP_R; p.y = anywhere ? rand(BOTTOM, 6) : rand(5, 6.5); p.v = rand(0.9, 1.6); p.r = p.r0; return p;
  }
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.075, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false }));
  S.scene.add(pts);
  const cFog = col('muted'), cBeam = col('hot'), tmp = new THREE.Color();

  // the light "target" at the bottom
  const spot = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: col('hot'), transparent: true, opacity: 0.25 }));
  spot.rotation.x = -Math.PI / 2; spot.position.y = BOTTOM; S.scene.add(spot);

  const allowed = (y) => {
    if (y > RING_Y[0]) return TOP_R + (radii[0] - TOP_R) * Math.min(1, (6 - y) / (6 - RING_Y[0]));
    for (let i = 0; i < 2; i++) if (y > RING_Y[i + 1]) { const k = (RING_Y[i] - y) / (RING_Y[i] - RING_Y[i + 1]); return radii[i] + (radii[i + 1] - radii[i]) * k; }
    return radii[2];
  };
  const sharpness = () => slots.filter((s) => choice[s.id] && !choice[s.id].vague).length / slots.length;

  S.tick((dt) => {
    let changed = false;
    for (let i = 0; i < 3; i++) { const d = target[i] - radii[i]; if (Math.abs(d) > 0.002) { radii[i] += d * Math.min(1, dt * 5); changed = true; } }
    if (changed) rebuildWalls();
    const sh = sharpness();
    tmp.copy(cFog).lerp(cBeam, sh);
    for (let i = 0; i < N; i++) {
      const p = P[i];
      p.y -= p.v * dt * (1 + sh * 0.8);
      const R = allowed(p.y) * 0.92;
      p.r += ((p.r0 / TOP_R) * R - p.r) * Math.min(1, dt * 8);
      if (p.y < BOTTOM) spawn(p);
      pos[i * 3] = Math.cos(p.th) * p.r; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = Math.sin(p.th) * p.r;
      const below = p.y < RING_Y[0] ? 1 : 0;
      colr[i * 3] = below ? tmp.r : cFog.r; colr[i * 3 + 1] = below ? tmp.g : cFog.g; colr[i * 3 + 2] = below ? tmp.b : cFog.b;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    const sr = radii[2] * 0.95; spot.scale.set(sr, sr, 1); spot.material.opacity = 0.12 + sh * 0.45;
  });
  rebuildWalls();

  controls.innerHTML = `
    ${slots.map((s) => `<div class="slot"><span class="slot-l">${esc(s.label)}</span><div class="chips">
      ${s.options.map((o, oi) => `<button class="chip-opt" data-slot="${s.id}" data-oi="${oi}">${esc(o.t)}</button>`).join('')}</div></div>`).join('')}
    <div class="meter"><span class="bar"><i id="sharp"></i></span><span id="sharpL">Beam: foggy</span></div>
    <label class="field"><span>Your question (edit freely)</span><textarea id="rq" rows="3"></textarea></label>
    <button class="btn primary" id="saveRq" disabled>Save as my research question</button>`;
  const rq = controls.querySelector('#rq');
  let edited = false;
  rq.addEventListener('input', () => { edited = true; });
  function compose() {
    return template.replace(/\{(\w+)\}/g, (_, k) => choice[k]?.t ?? `[${k}]`);
  }
  controls.querySelectorAll('.chip-opt').forEach((b) => b.addEventListener('click', () => {
    const s = slots.find((x) => x.id === b.dataset.slot);
    choice[s.id] = s.options[+b.dataset.oi];
    controls.querySelectorAll(`[data-slot="${s.id}"]`).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const i = slots.indexOf(s);
    target[i] = choice[s.id].vague ? WIDE : SHARP + (2 - i) * 0.35;
    // a vague choice upstream keeps everything below wide too
    for (let k = 1; k < 3; k++) if (target[k] > target[k - 1] && choice[slots[k].id]) target[k] = target[k - 1];
    const sh = sharpness();
    controls.querySelector('#sharp').style.width = `${sh * 100}%`;
    controls.querySelector('#sharpL').textContent = sh === 1 ? 'Beam: sharp ✓' : sh > 0.5 ? 'Beam: getting focused' : 'Beam: foggy';
    if (!edited) rq.value = compose();
    const ready = slots.every((x) => choice[x.id]);
    controls.querySelector('#saveRq').disabled = !ready;
    if (sh === 1) ctx.complete('Sharp research question built');
  }));
  controls.querySelector('#saveRq').addEventListener('click', () => ctx.save('rq', rq.value));
  return S;
}
