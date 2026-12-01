// Lab — ways of knowing on trial. Predict which fail each check, then run it.
// Only the scientific method survives all three; it then reveals the research cycle.
import { createStage, THREE, col, ease } from '../core/stage3d.js';
import { esc, fmt } from '../ui/format.js';

const SHAPES = [
  () => new THREE.BoxGeometry(0.9, 0.9, 0.9),
  () => new THREE.ConeGeometry(0.6, 1.1, 5),
  () => new THREE.OctahedronGeometry(0.62),
  () => new THREE.TorusKnotGeometry(0.34, 0.12, 80, 10),
  () => new THREE.IcosahedronGeometry(0.62, 0),
];

export function mount({ canvas, controls }, ctx) {
  const { ways, checks, cycle } = ctx.data;
  const S = createStage(canvas, { camera: [0, 5.6, 13.5], target: [0, 1.6, 0], fitAspect: 1.7 });
  S.ground();

  const P = {};
  ways.forEach((w, i) => {
    const u = i - (ways.length - 1) / 2;
    const g = new THREE.Group();
    g.position.set(u * 2.7, 0, -Math.abs(u) * 0.7);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 1.2, 40), S.mat('surface'));
    base.position.y = 0.6; base.castShadow = base.receiveShadow = true; g.add(base);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.12, 40), S.mat(w.color));
    band.position.y = 1.1; g.add(band);
    const gem = new THREE.Mesh(SHAPES[i % SHAPES.length](), S.mat(w.color, { roughness: 0.3, metalness: 0.15, emissive: col(w.color), emissiveIntensity: 0.12 }));
    gem.position.y = 2; gem.castShadow = true; g.add(gem);
    const mark = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.06, 10, 48), new THREE.MeshBasicMaterial({ color: col('bad'), toneMapped: false }));
    mark.rotation.x = -Math.PI / 2; mark.position.y = 0.04; mark.visible = false; g.add(mark);
    const lab = S.label(`<b>${esc(w.name)}</b><small>${esc(w.kid)}</small>`, 'island-label way-label');
    lab.position.y = i % 2 ? 3.5 : 2.95; g.add(lab);
    S.scene.add(g);
    P[w.id] = { w, g, gem, mark, base, lab, out: false, picked: false };
    S.tick((dt, t) => { if (!P[w.id].out) { gem.rotation.y += dt * 0.6; gem.position.y = 2 + Math.sin(t * 1.4 + i) * 0.08; } });
    S.pick(g, () => toggle(w.id), (on) => { if (!P[w.id].out) gem.scale.setScalar(on ? 1.12 : 1); });
  });

  // the scanner: a glowing ring that sweeps the row
  const scan = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.05, 8, 64), new THREE.MeshBasicMaterial({ color: col('accent'), transparent: true, opacity: 0.85, toneMapped: false }));
  scan.rotation.x = -Math.PI / 2; scan.visible = false; S.scene.add(scan);

  controls.innerHTML = `
    <div class="qcard" aria-live="polite"><span class="qcard-n" id="cn"></span><p id="cq"></p></div>
    <p class="muted small" id="hint">Click the pedestals (or the buttons) you think <b>fail</b> this check. Then run it.</p>
    <div class="chips" id="picks">${ways.map((w) => `<button class="chip-opt" data-w="${w.id}" aria-pressed="false">${esc(w.name)}</button>`).join('')}</div>
    <button class="btn primary" id="run">Run the check</button>
    <div class="feedback" id="fb"></div>
    <div class="dots" id="dots"></div>`;
  const $ = (s) => controls.querySelector(s);
  controls.querySelectorAll('[data-w]').forEach((b) => b.addEventListener('click', () => toggle(b.dataset.w)));

  let ci = 0, busy = false;
  const score = [];
  function toggle(id) {
    const p = P[id]; if (busy || p.out || ci >= checks.length) return;
    p.picked = !p.picked; p.mark.visible = p.picked;
    controls.querySelector(`[data-w="${id}"]`).setAttribute('aria-pressed', String(p.picked));
  }
  function draw() {
    $('#dots').innerHTML = checks.map((c, k) => `<span class="${k === ci ? 'cur' : score[k] === true ? 'ok' : score[k] === false ? 'no' : ''}"></span>`).join('');
    controls.querySelectorAll('[data-w]').forEach((b) => { const p = P[b.dataset.w]; b.disabled = p.out; b.hidden = p.out; b.setAttribute('aria-pressed', String(p.picked)); });
    if (ci >= checks.length) {
      $('#cn').textContent = 'All checks run';
      $('#cq').innerHTML = fmt(ctx.data.finale);
      $('#run').hidden = true; $('#hint').hidden = true; $('#picks').hidden = true;
      return;
    }
    $('#cn').textContent = `Check ${ci + 1} / ${checks.length}`;
    $('#cq').innerHTML = fmt(checks[ci].q);
  }

  $('#run').addEventListener('click', async () => {
    if (busy || ci >= checks.length) return;
    busy = true;
    const c = checks[ci];
    const alive = ways.filter((w) => !P[w.id].out);
    const fails = alive.filter((w) => !c.pass.includes(w.id)).map((w) => w.id);
    const guessed = alive.filter((w) => P[w.id].picked).map((w) => w.id);
    const right = alive.filter((w) => fails.includes(w.id) === guessed.includes(w.id)).length;
    score[ci] = right === alive.length;
    // sweep
    scan.position.copy(P[alive[0].id].g.position).setY(0.05); scan.visible = true;
    for (const w of alive) {
      const p = P[w.id];
      const from = scan.position.clone(), to = p.g.position.clone().setY(0.05);
      await S.tween(260, (k) => scan.position.lerpVectors(from, to, k), ease.inOut);
      await S.tween(220, (k) => { scan.position.y = 0.05 + Math.sin(k * Math.PI) * 2.6; });
      if (fails.includes(w.id)) {
        p.out = true; p.mark.visible = false; p.lab.element.classList.add('is-out');
        p.gem.material = S.mat('line'); p.base.material = S.mat('bg-2');
        S.tween(500, (k) => { p.g.position.y = -k * 0.9; p.gem.rotation.z = k * 0.9; }, ease.inOut);
      } else {
        p.gem.material.emissiveIntensity = 0.5;
        S.tween(600, (k) => { p.gem.material.emissiveIntensity = 0.5 - k * 0.38; });
      }
    }
    scan.visible = false;
    alive.forEach((w) => { P[w.id].picked = false; P[w.id].mark.visible = false; });
    const lines = fails.map((id) => `<li><b>${esc(P[id].w.name)}</b> — ${fmt(c.why[id] || P[id].w.weak)}</li>`).join('');
    $('#fb').innerHTML = `<div class="fb ${score[ci] ? 'ok' : 'no'}"><b>${score[ci] ? 'Spot on.' : `${right} of ${alive.length} predicted right.`}</b> ${fmt(c.result)}${lines ? `<ul class="why-list">${lines}</ul>` : ''}</div>`;
    ci += 1;
    if (ci >= checks.length) { showCycle(); ctx.complete('Only the scientific method survived'); }
    draw();
    busy = false;
  });

  // reward: the research cycle orbits the last pedestal standing
  function showCycle() {
    const sci = Object.values(P).find((p) => !p.out); if (!sci) return;
    Object.values(P).forEach((p) => { p.lab.visible = false; });
    const from = sci.g.position.clone(), to = new THREE.Vector3(0, 0, 2.6);
    S.tween(900, (k) => sci.g.position.lerpVectors(from, to, k), ease.inOut);
    const ring = new THREE.Group(); ring.position.set(0, 2, 2.6); S.scene.add(ring);
    const torus = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.035, 8, 96), new THREE.MeshBasicMaterial({ color: col('accent'), toneMapped: false }));
    torus.rotation.x = Math.PI / 2; ring.add(torus);
    const nodes = cycle.map((name, i) => {
      const n = new THREE.Group();
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 12), S.mat('accent', { emissive: col('accent'), emissiveIntensity: 0.4 }));
      n.add(dot);
      const l = S.label(`${i + 1} · ${esc(name)}`, 'ring-label cycle-label'); l.position.y = 0.38; n.add(l);
      ring.add(n); return n;
    });
    S.tween(900, (k) => ring.scale.setScalar(k), ease.back);
    S.tick((dt, t) => nodes.forEach((n, i) => {
      const a = (i / nodes.length) * Math.PI * 2 + t * 0.25;
      n.position.set(Math.cos(a) * 2.1, 0, Math.sin(a) * 2.1);
    }));
  }

  draw();
  return S;
}
