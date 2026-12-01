// Lab 1 — sort questions onto the Prove / Build / Observe islands.
import { createStage, THREE, col, ease } from '../core/stage3d.js';
import { esc, fmt } from '../ui/format.js';

const COLORS = { prove: 'part-think', build: 'part-test', observe: 'part-find' };
const POS = { prove: [-4.3, 0, 0.6], build: [0, 0, -2.8], observe: [4.3, 0, 0.6] };

export function mount({ canvas, controls }, ctx) {
  const { doors, questions } = ctx.data;
  const S = createStage(canvas, { camera: [0, 7.5, 11.5], target: [0, 0.6, 0] });
  S.ground();

  const islands = {};
  for (const d of doors) {
    const g = new THREE.Group();
    g.position.set(...POS[d.id]);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2, 0.7, 56), S.mat(COLORS[d.id], { roughness: 0.4 }));
    base.position.y = 0.35; base.castShadow = base.receiveShadow = true; g.add(base);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.72, 0.06, 56), S.mat('surface'));
    top.position.y = 0.72; g.add(top);
    // icon per door
    const icon = new THREE.Group(); icon.position.y = 1.5;
    if (d.id === 'prove') {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.6), S.mat(COLORS[d.id], { flatShading: true, metalness: 0.2 }));
      icon.add(m);
    } else if (d.id === 'build') {
      [[0, 0, 0, 0.9], [0.1, 0.55, 0.05, 0.65], [-0.05, 1.0, 0, 0.42]].forEach(([x, y, z, s]) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(s, 0.45, s), S.mat(COLORS[d.id])); b.position.set(x, y - 0.4, z); b.rotation.y = y; b.castShadow = true; icon.add(b);
      });
    } else {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 20), S.mat('surface'));
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), S.mat(COLORS[d.id]));
      iris.position.z = 0.3; eye.add(iris);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 10, 48), S.mat(COLORS[d.id]));
      icon.add(eye, ring);
      S.tick((dt, t) => { eye.rotation.y = Math.sin(t * 0.8) * 0.6; });
    }
    icon.children.forEach((c) => (c.castShadow = true));
    g.add(icon);
    const lab = S.label(`<b>${esc(d.name)}</b><small>${esc(d.note)}</small>`, 'island-label');
    lab.position.y = 2.7; g.add(lab);
    S.scene.add(g);
    islands[d.id] = { g, base, icon };
    S.pick(g, () => answer(d.id), (on) => S.tween(180, (k) => g.scale.setScalar(on ? 1 + 0.06 * k : 1.06 - 0.06 * k)));
    S.tick((dt, t) => { icon.position.y = 1.5 + Math.sin(t * 1.5 + POS[d.id][0]) * 0.08; icon.rotation.y += dt * 0.4; });
  }

  // the question token
  const tokenHome = new THREE.Vector3(0, 1.6, 3.2);
  const token = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 2), new THREE.MeshStandardMaterial({ color: col('hot'), emissive: col('hot'), emissiveIntensity: 0.35, roughness: 0.3 }));
  token.position.copy(tokenHome); token.castShadow = true; S.scene.add(token);
  let floating = true;
  S.tick((dt, t) => { if (floating) { token.position.y = tokenHome.y + Math.sin(t * 2) * 0.12; token.rotation.y += dt; } });

  controls.innerHTML = `
    <div class="qcard" aria-live="polite"><span class="qcard-n" id="qn"></span><p id="qt"></p></div>
    <div class="door-btns">${doors.map((d) => `<button class="btn chip" data-door="${d.id}" style="--c:var(--${COLORS[d.id]})">${esc(d.name)}</button>`).join('')}</div>
    <div class="feedback" id="fb"></div>
    <div class="dots" id="dots"></div>`;
  const $ = (s) => controls.querySelector(s);
  controls.querySelectorAll('[data-door]').forEach((b) => b.addEventListener('click', () => answer(b.dataset.door)));

  let i = 0, busy = false;
  const results = [];
  function draw() {
    $('#dots').innerHTML = questions.map((q, k) => `<span class="${k === i ? 'cur' : results[k] === true ? 'ok' : results[k] === false ? 'no' : ''}"></span>`).join('');
    if (i >= questions.length) {
      const firstTry = results.filter((r) => r === true).length;
      $('#qn').textContent = 'Done';
      $('#qt').innerHTML = `You sorted all six — <b>${firstTry}</b> right first time.`;
      controls.querySelector('.door-btns').hidden = true;
      token.visible = false;
      ctx.complete('All six questions sorted');
      return;
    }
    $('#qn').textContent = `Question ${i + 1} / ${questions.length}`;
    $('#qt').innerHTML = fmt(questions[i].q);
  }

  async function answer(door) {
    if (busy || i >= questions.length) return;
    busy = true; floating = false;
    const q = questions[i];
    const ok = q.a === door;
    const isl = islands[door];
    const from = token.position.clone();
    const to = isl.g.position.clone().add(new THREE.Vector3(0, 1.0, 0));
    const mid = from.clone().lerp(to, 0.5).add(new THREE.Vector3(0, 3, 0));
    const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
    await S.tween(650, (k) => token.position.copy(curve.getPoint(k)), ease.inOut);
    if (ok) {
      isl.base.material.emissive = col('good');
      await S.tween(500, (k) => { isl.base.material.emissiveIntensity = Math.sin(k * Math.PI) * 0.6; token.scale.setScalar(1 - k); });
      if (results[i] === undefined) results[i] = true;
      $('#fb').innerHTML = `<div class="fb ok"><b>Yes — ${esc(door)}.</b> ${fmt(q.why)}</div>`;
      i += 1;
      token.position.copy(tokenHome); token.scale.setScalar(0.01);
      draw();
      await S.tween(350, (k) => token.scale.setScalar(k), ease.back);
    } else {
      results[i] = false;
      const x0 = isl.g.position.x;
      await S.tween(420, (k) => { isl.g.position.x = x0 + Math.sin(k * Math.PI * 6) * 0.15 * (1 - k); });
      isl.g.position.x = x0;
      $('#fb').innerHTML = `<div class="fb no"><b>Not ${esc(door)}.</b> Think: what kind of evidence would answer it — a proof, a working thing, or observations? Try again.</div>`;
      const back = new THREE.QuadraticBezierCurve3(token.position.clone(), mid, tokenHome);
      await S.tween(550, (k) => token.position.copy(back.getPoint(k)), ease.inOut);
      draw();
    }
    floating = true; busy = false;
  }
  draw();
  return S;
}
