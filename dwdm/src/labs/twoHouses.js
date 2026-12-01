// Lab 1 — route each request to the Till (OLTP) or the Warehouse (OLAP).
import { createStage, THREE, ease } from '../core/stage3d.js';
import { esc, fmt } from '../ui/format.js';

export function mount({ canvas, controls }, ctx) {
  const { houses, tasks } = ctx.data;
  const S = createStage(canvas, { camera: [0, 6.5, 13], target: [0, 1.2, 0], minDistance: 7 });
  S.ground(40);

  // ── buildings
  const built = {};
  function shop(h, x) {
    const g = new THREE.Group(); g.position.x = x;
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 2), S.mat('surface')); body.position.y = 0.9;
    const awn = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.12, 1.1), S.mat(h.color)); awn.position.set(0, 1.7, 1.2); awn.rotation.x = 0.25;
    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 0.4), S.mat(h.color)); counter.position.set(0, 0.3, 1.2);
    const till = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.3), S.mat('ink')); till.position.set(0.5, 0.75, 1.2);
    [body, awn, counter, till].forEach((m) => { m.castShadow = true; g.add(m); });
    return g;
  }
  function warehouse(h, x) {
    const g = new THREE.Group(); g.position.x = x;
    const body = new THREE.Mesh(new THREE.BoxGeometry(4, 2.6, 3), S.mat('surface')); body.position.y = 1.3;
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 4.1, 24, 1, false, 0, Math.PI), S.mat(h.color));
    roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 2; roof.position.y = 2.6; roof.scale.set(1, 1, 0.55);
    g.add(body, roof);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.3), S.mat(j % 2 ? 'paper' : h.color, { roughness: 0.8 }));
      box.position.set(-1.35 + j * 0.9, 0.35 + i * 0.6, 1.56); g.add(box);
    }
    g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    return g;
  }
  houses.forEach((h, i) => {
    const x = i === 0 ? -4.2 : 3.8;
    const g = i === 0 ? shop(h, x) : warehouse(h, x);
    const lab = S.label(`<b>${esc(h.name)}</b><small>${esc(h.note)}</small>`, 'pill'); lab.position.set(0, i === 0 ? 2.6 : 4, 0); g.add(lab);
    S.scene.add(g);
    built[h.id] = { g, x, stack: 0, color: h.color };
    S.pick(g, () => answer(h.id), (on) => S.tween(160, (k) => g.scale.setScalar(on ? 1 + 0.04 * k : 1.04 - 0.04 * k)));
  });

  // ── the request packet
  const packet = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), S.mat('hot', { emissive: new THREE.Color(0xff5a2e), emissiveIntensity: 0.35 }));
  packet.castShadow = true; S.scene.add(packet);
  const home = new THREE.Vector3(0, 2.4, 1.5);
  packet.position.copy(home);
  S.tick((dt, t) => { if (!busy) { packet.rotation.y += dt; packet.position.y = home.y + Math.sin(t * 2) * 0.15; } });

  let i = 0, busy = false;
  const got = [];
  controls.innerHTML = `
    <div class="dots" id="dots">${tasks.map(() => '<span></span>').join('')}</div>
    <div class="qcard"><span class="qcard-n" id="qn"></span><p id="qt"></p></div>
    <div class="door-btns">${houses.map((h) => `<button class="btn chip" style="--c:var(--${h.color})" data-h="${h.id}">${esc(h.name)}</button>`).join('')}</div>
    <div class="feedback" id="fb" aria-live="polite"></div>`;
  const $ = (s) => controls.querySelector(s);
  controls.querySelectorAll('[data-h]').forEach((b) => b.addEventListener('click', () => answer(b.dataset.h)));

  function show() {
    const done = i >= tasks.length;
    $('#qn').textContent = done ? 'All routed' : `Request ${i + 1} of ${tasks.length}`;
    $('#qt').innerHTML = done ? 'Every request went to the right building.' : fmt(tasks[i].q);
    controls.querySelectorAll('[data-h]').forEach((b) => { b.disabled = done; });
    packet.visible = !done;
    $('#dots').innerHTML = tasks.map((_, k) => `<span class="${k === i && !done ? 'cur' : got[k] === true ? 'ok' : got[k] === false ? 'no' : ''}"></span>`).join('');
  }

  async function answer(id) {
    if (busy || i >= tasks.length) return;
    busy = true;
    const task = tasks[i], ok = task.a === id, b = built[id];
    const from = packet.position.clone(), to = new THREE.Vector3(b.x, 1.4, 1.6);
    await S.tween(520, (k) => { packet.position.lerpVectors(from, to, k); packet.position.y += Math.sin(k * Math.PI) * 1.6; }, ease.inOut);
    if (got[i] == null) got[i] = ok;
    if (ok) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.5), S.mat(b.color));
      crate.position.set(b.x + (b.stack % 3 - 1) * 0.6, 0.15 + Math.floor(b.stack / 3) * 0.32, 2.9); crate.castShadow = true;
      S.scene.add(crate); b.stack++;
      $('#fb').innerHTML = `<div class="fb ok"><b>Right.</b> ${fmt(task.why)}</div>`;
      i++;
    } else {
      await S.tween(400, (k) => { packet.position.lerpVectors(to, from, k); }, ease.out);
      $('#fb').innerHTML = `<div class="fb no"><b>Not that one.</b> Think: is it one quick change right now, or a big read over history?</div>`;
    }
    packet.position.copy(home);
    busy = false;
    show();
    if (i >= tasks.length) ctx.complete(`Routed all ${tasks.length} requests`);
  }
  show();
  return S;
}
