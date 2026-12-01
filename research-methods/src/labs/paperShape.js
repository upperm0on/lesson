// Lab 10 — the hourglass paper. Reorder the abstract; each sentence lights its section.
import { createStage, THREE, col, ease } from '../core/stage3d.js';
import { esc } from '../ui/format.js';

const SH = 0.55;

export function mount({ canvas, controls }, ctx) {
  const { sections, sentences } = ctx.data;
  const S = createStage(canvas, { camera: [5.5, 3.2, 9], target: [0, 2, 0], minDistance: 6, autoRotate: true });
  S.ground(30);
  const N = sections.length;
  const slabs = Object.fromEntries(sections.map((s, i) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(s.w, SH * 0.86, 1.6), new THREE.MeshStandardMaterial({ color: col('surface'), roughness: 0.6, transparent: true, opacity: 0.55 }));
    mesh.position.y = (N - 1 - i) * SH + SH / 2; mesh.castShadow = true; mesh.receiveShadow = true;
    S.scene.add(mesh);
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: col('muted') }));
    mesh.add(edge);
    const lab = S.label(esc(s.name), 'slab-label'); lab.position.set(s.w / 2 + 0.25, 0, 0); mesh.add(lab);
    S.pick(mesh, () => info(s));
    return [s.id, { s, mesh, lab, lit: false }];
  }));

  const $ = (q) => controls.querySelector(q);
  let next = 0;
  function info(s) { $('#info').innerHTML = `<p class="eyebrow">${esc(s.name)}</p><p>${esc(s.about)}</p>`; }
  function light(id, on) {
    const sl = slabs[id]; if (sl.lit === on) return; sl.lit = on;
    const c = col('hot'), base = col('surface');
    S.tween(400, (k) => { sl.mesh.material.color.copy(on ? base.clone().lerp(c, k) : c.clone().lerp(base, k)); sl.mesh.material.opacity = on ? 0.55 + 0.45 * k : 1 - 0.45 * k; }, ease.out);
    sl.lab.element.classList.toggle('on', on);
  }
  function setup() {
    next = 0;
    Object.keys(slabs).forEach((id) => light(id, false));
    const order = sentences.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    if (order.every((v, i) => v === i)) order.reverse();
    controls.innerHTML = `
    <ol class="abstract" id="built"></ol>
    <p class="muted small" id="hint">Which sentence should come first?</p>
    <div class="shuffled" id="pool">${order.map((i) => `<button class="sent" data-i="${i}">${esc(sentences[i].t)}</button>`).join('')}</div>
    <div class="section-info" id="info"><p class="muted small">Tip: click a slab in 3D to see what goes in that section.</p></div>
    <button class="btn ghost" id="reset">Shuffle again</button>`;
    controls.querySelectorAll('.sent').forEach((b) => b.addEventListener('click', () => {
      const i = +b.dataset.i;
      if (i === next) {
        const s = sentences[i];
        $('#built').insertAdjacentHTML('beforeend', `<li><span class="role">${esc(s.role)}</span>${esc(s.t)}</li>`);
        b.remove();
        light(s.section, true);
        info(slabs[s.section].s);
        next++;
        if (next === sentences.length) {
          light('title', true); light('discussion', true);
          $('#hint').innerHTML = '<b class="ok">That’s the shape:</b> context → gap → approach → result → implication. Wide, narrow, wide again.';
          ctx.complete('Abstract rebuilt');
        } else $('#hint').textContent = 'Good — what comes next?';
      } else {
        b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 450);
        $('#hint').innerHTML = `Not yet. You need the <b>${esc(sentences[next].role.toLowerCase())}</b> next.`;
      }
    }));
    $('#reset').addEventListener('click', setup);
  }
  setup();
  return S;
}
