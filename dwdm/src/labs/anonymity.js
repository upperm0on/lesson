// Lab 13 — k-anonymity & ℓ-diversity by generalising quasi-identifiers; an attacker tries to find Ama.
import { createStage, THREE, col, ease } from '../core/stage3d.js';
import { esc } from '../ui/format.js';

const AGE_LEVELS = ['Exact', '5-year bands', '10-year bands', '20-year bands', 'Hide (*)'];
const PLACE_LEVELS = ['Town', 'Region', 'Hide (*)'];
const GENDER_LEVELS = ['Keep', 'Hide (*)'];
const DX_COLS = { Malaria: 'part-test', Diabetes: 'part-think', Hypertension: 'part-share', Asthma: 'part-find', Typhoid: 'part-listen' };

export function generalise(r, lv, regions) {
  const band = (w) => { const lo = Math.floor(r.age / w) * w; return `${lo}–${lo + w - 1}`; };
  const age = [String(r.age), band(5), band(10), band(20), '*'][lv.age];
  const place = [r.town, regions[r.town], '*'][lv.place];
  const gender = [r.gender, '*'][lv.gender];
  return { age, place, gender, key: `${age} · ${place} · ${gender}` };
}

export function mount({ canvas, controls }, ctx) {
  const { records, regions, attacker, targetK, targetL, maxLoss, lossWeights: wt } = ctx.data;
  const S = createStage(canvas, { camera: [0, 10, 10], target: [0, 0.5, 0.3], minDistance: 6, fitAspect: 1.6 });
  S.ground(40, -0.01);
  const cardGeo = new THREE.BoxGeometry(1.5, 0.14, 0.95);
  const cards = records.map((r) => {
    const m = new THREE.Mesh(cardGeo, S.mat(DX_COLS[r.dx] || 'muted')); m.castShadow = true;
    const l = S.label('', 'tagline'); l.position.set(0, 0.12, 0.55); m.add(l);
    S.scene.add(m); return { r, m, l };
  });
  const stackLabels = new THREE.Group(); S.scene.add(stackLabels);
  const lv = { age: 0, place: 0, gender: 0 };
  let stats = {};

  function layout() {
    stackLabels.traverse((o) => { if (o.isCSS2DObject) o.element.remove(); }); stackLabels.clear();
    const groups = new Map();
    cards.forEach((c) => { const g = generalise(c.r, lv, regions); c.g = g; if (!groups.has(g.key)) groups.set(g.key, []); groups.get(g.key).push(c); });
    const keys = [...groups.keys()];
    const cols = keys.length <= 4 ? keys.length : Math.ceil(Math.sqrt(keys.length * 1.6));
    const target = generalise({ age: attacker.age, town: attacker.town, gender: attacker.gender }, lv, regions).key;
    keys.forEach((k, gi) => {
      const x = ((gi % cols) - (cols - 1) / 2) * 4.2, z = (Math.floor(gi / cols) - (Math.ceil(keys.length / cols) - 1) / 2) * 3;
      const list = groups.get(k);
      list.forEach((c, ci) => {
        const from = c.m.position.clone(), to = new THREE.Vector3(x, 0.08 + ci * 0.18, z);
        S.tween(600, (t) => { c.m.position.lerpVectors(from, to, t); c.m.position.y += Math.sin(t * Math.PI) * 0.6; }, ease.inOut);
        c.l.element.textContent = ''; c.l.visible = false;
      });
      const dxs = new Set(list.map((c) => c.r.dx));
      const isTarget = k === target;
      const many = keys.length > 6 && !isTarget;
      const l = S.label(many ? `<small>k = ${list.length}</small>` : `<b>${esc(k)}</b><br><small>k = ${list.length} · ℓ = ${dxs.size}</small>`, 'pill wrap');
      l.position.set(x, 0.35 + list.length * 0.18, z);
      if (isTarget) l.element.style.boxShadow = '0 0 0 2px var(--hot)';
      stackLabels.add(l);
    });
    // frame however many stacks there are
    const rows = Math.ceil(keys.length / cols), span = Math.max(cols * 4.2, rows * 3 * 1.4);
    const dir = S.camera.position.clone().sub(S.controls.target).normalize();
    const want = Math.max(10, span * 1.05) * Math.max(1, 1.6 / (S.camera.aspect || 1.6));
    const from = S.camera.position.clone(), to = S.controls.target.clone().add(dir.multiplyScalar(want));
    S.tween(600, (t) => S.camera.position.lerpVectors(from, to, t));
    const sizes = [...groups.values()].map((g) => g.length), divs = [...groups.values()].map((g) => new Set(g.map((c) => c.r.dx)).size);
    const loss = (wt.age * lv.age) / (AGE_LEVELS.length - 1) + (wt.place * lv.place) / (PLACE_LEVELS.length - 1) + (wt.gender * lv.gender) / (GENDER_LEVELS.length - 1);
    const match = groups.get(target) || [];
    stats = { k: Math.min(...sizes), l: Math.min(...divs), loss, match };
    sync();
  }

  controls.innerHTML = `
    <div class="readout"><b>The attacker knows:</b> ${esc(attacker.name)} is ${attacker.age}, lives in ${esc(attacker.town)}, ${attacker.gender === 'F' ? 'female' : 'male'}, and is in this hospital’s data.</div>
    <div class="ctl-group"><span class="slot-l">Age</span><div class="toggle-row">${AGE_LEVELS.map((x, i) => `<button class="chip-opt" data-age="${i}">${x}</button>`).join('')}</div></div>
    <div class="ctl-group"><span class="slot-l">Place</span><div class="toggle-row">${PLACE_LEVELS.map((x, i) => `<button class="chip-opt" data-place="${i}">${x}</button>`).join('')}</div></div>
    <div class="ctl-group"><span class="slot-l">Gender</span><div class="toggle-row">${GENDER_LEVELS.map((x, i) => `<button class="chip-opt" data-gender="${i}">${x}</button>`).join('')}</div></div>
    <div class="stats"><div class="stat" id="kS"><span>k (smallest crowd)</span><b id="k"></b><small>need ≥ ${targetK}</small></div>
      <div class="stat" id="lS"><span>ℓ (fewest diagnoses in a crowd)</span><b id="l"></b><small>need ≥ ${targetL}</small></div>
      <div class="stat wide" id="lossS"><span>Information lost</span><b id="loss"></b><small>at most ${maxLoss * 100}% — researchers still need detail</small></div></div>
    <div class="readout" id="atk"></div>`;
  const $ = (s) => controls.querySelector(s);
  function sync() {
    ['age', 'place', 'gender'].forEach((d) => controls.querySelectorAll(`[data-${d}]`).forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset[d] === lv[d]))));
    $('#k').textContent = stats.k; $('#l').textContent = stats.l; $('#loss').textContent = `${Math.round(stats.loss * 100)}%`;
    const okK = stats.k >= targetK, okL = stats.l >= targetL, okLoss = stats.loss <= maxLoss + 1e-9;
    $('#kS').className = `stat ${okK ? 'good' : 'bad'}`; $('#lS').className = `stat ${okL ? 'good' : 'bad'}`; $('#lossS').className = `stat wide ${okLoss ? 'good' : 'bad'}`;
    const m = stats.match, dx = new Set(m.map((c) => c.r.dx));
    $('#atk').innerHTML = m.length === 1 ? `<div class="fb no"><b>Re-identified.</b> Only one record matches what the attacker knows — ${esc(attacker.name)} has <b>${esc(m[0].r.dx)}</b>.</div>`
      : dx.size === 1 ? `<div class="fb no"><b>Leak by homogeneity.</b> ${m.length} records match, but they all have ${esc([...dx][0])} — so the attacker learns it anyway.</div>`
        : `<div class="fb ok"><b>Hidden in a crowd of ${m.length}</b> with ${dx.size} different diagnoses. The attacker can only guess.</div>`;
    if (okK && okL && okLoss) ctx.complete(`k = ${stats.k}, ℓ = ${stats.l}, ${Math.round(stats.loss * 100)}% detail lost`);
  }
  ['age', 'place', 'gender'].forEach((d) => controls.querySelectorAll(`[data-${d}]`).forEach((b) => b.addEventListener('click', () => { lv[d] = +b.dataset[d]; layout(); })));
  cards.forEach((c, i) => c.m.position.set((i % 4) * 2 - 3, 0.08, Math.floor(i / 4) * 1.5 - 1.5));
  layout();
  return S;
}
