// Lab 9 — reproducibility tower. Missing blocks make everything above them fall.
import { createStage, THREE, col, rand, ease } from '../core/stage3d.js';
import { esc } from '../ui/format.js';

const BH = 0.5, BW = 2.4, BD = 1.4;

export function mount({ canvas, controls }, ctx) {
  const { blocks, badges } = ctx.data;
  const S = createStage(canvas, { camera: [6, 4.5, 8.5], target: [0, 2.2, 0], minDistance: 6 });
  S.ground(30);
  const on = new Set(blocks.filter((b) => b.fixed).map((b) => b.id).concat(['code']));
  const palette = ['part-think', 'part-find', 'part-test', 'part-listen', 'part-share'];

  const bs = blocks.map((b, i) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(BW - (i % 2) * 0.15, BH * 0.94, BD), S.mat(palette[i % palette.length], { roughness: 0.5 }));
    mesh.castShadow = mesh.receiveShadow = true;
    const ghost = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: col('muted'), transparent: true, opacity: 0.6 }));
    const g = new THREE.Group(); g.add(mesh, ghost);
    const home = new THREE.Vector3(0, BH / 2 + i * BH, 0);
    g.position.copy(home); S.scene.add(g);
    const lab = S.label(esc(b.name), 'block-label'); lab.position.set(BW / 2 + 0.2, 0, 0); g.add(lab);
    const o = { b, i, g, mesh, ghost, lab, home, vel: new THREE.Vector3(), spin: new THREE.Vector3(), falling: false };
    S.pick(g, () => { if (!b.fixed && !running) toggle(b.id); });
    return o;
  });

  controls.innerHTML = `
    <ul class="blocks">${blocks.map((b) => `<li><label class="switch"><input type="checkbox" data-b="${b.id}" ${on.has(b.id) ? 'checked' : ''} ${b.fixed ? 'disabled' : ''}><span>${esc(b.name)}${b.fixed ? ' <small>always</small>' : ''}</span></label></li>`).join('')}</ul>
    <div class="row gap"><button class="btn primary" id="hand">Hand to another lab</button><button class="btn ghost" id="rebuild">Rebuild</button></div>
    <div class="badges">${badges.map((bd) => `<span class="badge" data-badge="${bd.id}">${esc(bd.name)}</span>`).join('')}</div>
    <p class="feedback" id="fb" aria-live="polite"></p>`;
  const $ = (s) => controls.querySelector(s);
  controls.querySelectorAll('[data-b]').forEach((inp) => inp.addEventListener('change', () => toggle(inp.dataset.b, inp.checked)));

  function toggle(id, val) {
    if (val === undefined) val = !on.has(id);
    val ? on.add(id) : on.delete(id);
    const inp = controls.querySelector(`[data-b="${id}"]`); if (inp) inp.checked = val;
    draw();
  }
  function draw() {
    bs.forEach((o) => {
      const has = on.has(o.b.id);
      o.mesh.visible = has; o.ghost.material.opacity = has ? 0 : 0.6;
      o.lab.element.classList.toggle('off', !has);
    });
  }
  draw();

  let running = false;
  S.tick((dt) => {
    for (const o of bs) {
      if (!o.falling) continue;
      o.vel.y -= 9.8 * dt;
      o.g.position.addScaledVector(o.vel, dt);
      o.g.rotation.x += o.spin.x * dt; o.g.rotation.z += o.spin.z * dt;
      if (o.g.position.y < BH / 2) { o.g.position.y = BH / 2; o.vel.y *= -0.25; o.vel.x *= 0.7; o.vel.z *= 0.7; o.spin.multiplyScalar(0.6); }
    }
  });

  $('#hand').addEventListener('click', async () => {
    if (running) return; running = true;
    const firstGap = bs.find((o) => !on.has(o.b.id));
    const earned = badges.filter((bd) => bd.needs.every((n) => on.has(n)));
    if (!firstGap) {
      await S.tween(900, (k) => bs.forEach((o) => { o.mesh.material.emissive = col('good'); o.mesh.material.emissiveIntensity = Math.sin(k * Math.PI) * 0.5; }));
      $('#fb').innerHTML = '<b>It stands!</b> The other lab rebuilt your results from your artefacts alone.';
    } else {
      bs.filter((o) => o.i > firstGap.i && on.has(o.b.id)).forEach((o) => {
        o.falling = true;
        o.vel.set(rand(-2.5, 2.5), rand(0.5, 2), rand(-2, 2));
        o.spin.set(rand(-3, 3), 0, rand(-3, 3));
      });
      $('#fb').innerHTML = `<b>Wobble… crash.</b> Without <b>${esc(firstGap.b.name.toLowerCase())}</b>, the other lab couldn’t get past that step — everything above it fell.`;
    }
    controls.querySelectorAll('[data-badge]').forEach((el) => el.classList.toggle('earned', earned.some((e) => e.id === el.dataset.badge)));
    if (earned.some((e) => e.id === 'reproduced')) ctx.complete('Results Reproduced badge earned');
    running = false;
  });
  $('#rebuild').addEventListener('click', async () => {
    const moved = bs.filter((o) => o.falling || o.g.position.distanceTo(o.home) > 0.01);
    const from = moved.map((o) => ({ o, p: o.g.position.clone(), r: o.g.rotation.clone() }));
    moved.forEach((o) => (o.falling = false));
    await S.tween(600, (k) => from.forEach(({ o, p, r }) => { o.g.position.lerpVectors(p, o.home, k); o.g.rotation.set(r.x * (1 - k), 0, r.z * (1 - k)); }), ease.inOut);
    bs.forEach((o) => { o.mesh.material.emissiveIntensity = 0; });
    $('#fb').textContent = '';
  });
  return S;
}
