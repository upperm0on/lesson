// Lab 4 — the ABC trade-off cube: Generality × Precision × Realism.
import { createStage, THREE, col } from '../core/stage3d.js';
import { esc } from '../ui/format.js';

const L = 4; // axis length

export function mount({ canvas, controls }, ctx) {
  const { methods, axes, budget } = ctx.data;
  const S = createStage(canvas, { camera: [8.5, 6.5, 9.5], target: [1.6, 1.4, 1.6], minDistance: 6, autoRotate: false });
  const toV = (g, p, r) => new THREE.Vector3(g * L, p * L, r * L);

  // axes
  const axisCols = ['part-find', 'part-test', 'part-think'];
  axes.forEach((a, i) => {
    const dir = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)][i];
    S.scene.add(new THREE.ArrowHelper(dir, new THREE.Vector3(), L + 0.6, col(axisCols[i]), 0.3, 0.16));
    const lab = S.label(`<b>${esc(a.label)}</b><small>${esc(a.kid)}</small>`, 'axis-label');
    lab.position.copy(dir.clone().multiplyScalar(L + 1.1)); S.scene.add(lab);
  });
  // faint cube frame
  const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(L, L, L)), new THREE.LineBasicMaterial({ color: col('line') }));
  box.position.set(L / 2, L / 2, L / 2); S.scene.add(box);
  // the trade-off plane g+p+r = budget
  const tri = new THREE.BufferGeometry().setFromPoints([toV(budget, 0, 0), toV(0, budget, 0), toV(0, 0, budget)]);
  tri.computeVertexNormals();
  S.scene.add(new THREE.Mesh(tri, new THREE.MeshBasicMaterial({ color: col('hot'), transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false })));
  const triEdge = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([toV(budget, 0, 0), toV(0, budget, 0), toV(0, 0, budget)]), new THREE.LineBasicMaterial({ color: col('hot'), transparent: true, opacity: 0.5 }));
  S.scene.add(triEdge);

  // methods
  const ms = methods.map((m) => {
    const c = col(m.kind === 'empirical' ? 'accent' : 'part-listen');
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, emissive: c, emissiveIntensity: 0.05 }));
    mesh.position.copy(toV(m.g, m.p, m.r)); S.scene.add(mesh);
    const lab = S.label(esc(m.name), 'method-label'); lab.position.set(0, 0.38, 0); mesh.add(lab);
    // drop line to floor for depth cues
    const drop = new THREE.Line(new THREE.BufferGeometry().setFromPoints([mesh.position.clone(), mesh.position.clone().setY(0)]), new THREE.LineDashedMaterial({ color: col('line'), dashSize: 0.1, gapSize: 0.08 }));
    drop.computeLineDistances(); S.scene.add(drop);
    const o = { m, mesh, lab };
    S.pick(mesh, () => setFrom(m));
    return o;
  });

  // the user's probe
  const probe = new THREE.Mesh(new THREE.SphereGeometry(0.26, 32, 20), new THREE.MeshStandardMaterial({ color: col('hot'), emissive: col('hot'), emissiveIntensity: 0.6 }));
  S.scene.add(probe);
  const link = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: col('hot') }));
  S.scene.add(link);

  const v = { g: 0.33, p: 0.33, r: 0.33 };
  const visited = new Set();
  let nearest = null;

  controls.innerHTML = `
    ${axes.map((a, i) => `<label class="slider" style="--c:var(--${axisCols[i]})"><span><b>${esc(a.label)}</b> <small>${esc(a.kid)}</small></span>
      <input type="range" min="0" max="1" step="0.01" data-ax="${a.id}"><output data-out="${a.id}"></output></label>`).join('')}
    <p class="muted small">Budget: the three can add up to at most ${budget}. That is the dilemma.</p>
    <div class="method-card" id="mcard" aria-live="polite"></div>
    <div class="row gap"><button class="btn primary" id="use">Use for my proposal</button><span class="muted small" id="seen"></span></div>`;
  const inputs = [...controls.querySelectorAll('[data-ax]')];

  function enforce(changed) {
    const sum = v.g + v.p + v.r;
    if (sum <= budget) return;
    const others = ['g', 'p', 'r'].filter((k) => k !== changed);
    const rest = others.reduce((a, k) => a + v[k], 0);
    const allowed = Math.max(0, budget - v[changed]);
    others.forEach((k) => { v[k] = rest > 0 ? (v[k] / rest) * allowed : allowed / 2; });
  }
  function setFrom(m) { v.g = m.g; v.p = m.p; v.r = m.r; update(); }
  function update() {
    inputs.forEach((inp) => { inp.value = v[inp.dataset.ax]; controls.querySelector(`[data-out="${inp.dataset.ax}"]`).textContent = Math.round(v[inp.dataset.ax] * 100); });
    const pv = toV(v.g, v.p, v.r);
    probe.position.copy(pv);
    nearest = ms.reduce((best, o) => (o.mesh.position.distanceTo(pv) < best.mesh.position.distanceTo(pv) ? o : best));
    ms.forEach((o) => { const on = o === nearest; o.mesh.material.emissiveIntensity = on ? 0.9 : 0.05; o.mesh.scale.setScalar(on ? 1.5 : 1); o.lab.element.classList.toggle('on', on); });
    link.geometry.setFromPoints([pv, nearest.mesh.position]);
    const m = nearest.m;
    visited.add(m.name);
    controls.querySelector('#mcard').innerHTML = `<p class="eyebrow">${m.kind === 'empirical' ? 'Empirical strategy' : 'Non-empirical strategy'}</p><h3>${esc(m.name)}</h3><p>${esc(m.what)}</p><p class="eg"><b>In CS:</b> ${esc(m.eg)}</p>`;
    controls.querySelector('#seen').textContent = `${visited.size} / ${methods.length} methods visited`;
    if (visited.size >= 3) ctx.complete('You explored the trade-off');
  }
  inputs.forEach((inp) => inp.addEventListener('input', () => { v[inp.dataset.ax] = +inp.value; enforce(inp.dataset.ax); update(); }));
  controls.querySelector('#use').addEventListener('click', () => {
    const lost = ['g', 'p', 'r'].reduce((a, k) => (v[k] < v[a] ? k : a), 'g');
    const lostName = axes.find((a) => a.id === lost).label;
    const prev = ctx.proposal('method');
    ctx.save('method', `${nearest.m.name} — trading away ${lostName.toLowerCase()}.${prev ? `\n${prev}` : ''}`);
  });
  update();
  return S;
}
