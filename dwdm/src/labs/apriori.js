// Lab 8 — Apriori on a lattice of itemsets: count level by level, prune, then mine rules.
import { createStage, THREE, col, ease } from '../core/stage3d.js';
import { esc } from '../ui/format.js';

const combos = (arr, k) => (k === 0 ? [[]] : arr.flatMap((x, i) => combos(arr.slice(i + 1), k - 1).map((c) => [x, ...c])));
const key = (s) => s.join(' + ');

export function mount({ canvas, controls }, ctx) {
  const { items, baskets, minConf, minLift } = ctx.data;
  const B = baskets.map((b) => new Set(b)), N = B.length;
  const support = (s) => B.filter((b) => s.every((x) => b.has(x))).length;
  const S = createStage(canvas, { camera: [0, 9, 15], target: [0, 3, 0], minDistance: 8 });
  S.ground(40);

  // lattice nodes for sizes 1..3
  const LEVELS = [1, 2, 3].map((k) => combos(items, k));
  const radius = [4.2, 5.8, 7], height = [0.6, 3.2, 5.8];
  const nodes = new Map();
  const geo = new THREE.SphereGeometry(1, 24, 16);
  const ghost = new THREE.MeshStandardMaterial({ color: col('line'), transparent: true, opacity: 0.25 });
  LEVELS.forEach((sets, li) => sets.forEach((s, i) => {
    const a = (i / sets.length) * Math.PI * 2;
    const m = new THREE.Mesh(geo, ghost); m.scale.setScalar(0.16);
    m.position.set(Math.cos(a) * radius[li], height[li], Math.sin(a) * radius[li]);
    S.scene.add(m);
    const lab = S.label(esc(key(s)), li === 0 ? 'pill' : 'tagline'); lab.position.set(0, 1.6, 0); lab.visible = li === 0; m.add(lab);
    const n = { s, m, lab, li, state: 'ghost', sup: support(s) };
    nodes.set(key(s), n);
    S.pick(m, () => read(n), (on) => { if (li > 0) lab.visible = on || n.state === 'freq' && li === 2; });
  }));
  const edges = new THREE.Group(); S.scene.add(edges);
  const frequentMat = (li) => S.mat(['part-listen', 'part-think', 'hot'][li], { roughness: 0.35 });
  const prunedMat = new THREE.MeshStandardMaterial({ color: col('muted'), transparent: true, opacity: 0.5 });

  let minSup = 4, level = 0, counted = 0, freq = [];
  const total = LEVELS.reduce((s, l) => s + l.length, 0);
  function reset() {
    level = 0; counted = 0; freq = [];
    nodes.forEach((n) => { n.state = 'ghost'; n.m.material = ghost; n.m.scale.setScalar(0.16); n.m.position.y = height[n.li]; n.lab.visible = n.li === 0; });
    edges.clear(); sync(); $('#rules').innerHTML = ''; $('#read').innerHTML = 'Press <b>Count level 1</b>.';
  }
  function step() {
    const k = level + 1;
    let cands;
    if (k === 1) cands = LEVELS[0];
    else {
      const prev = new Set(freq.filter((s) => s.length === k - 1).map(key));
      // join + prune: every (k-1)-subset must be frequent
      cands = LEVELS[k - 1].filter((s) => combos(s, k - 1).every((sub) => prev.has(key(sub))));
    }
    const skipped = LEVELS[k - 1].length - cands.length;
    counted += cands.length;
    let nf = 0;
    cands.forEach((s, i) => {
      const n = nodes.get(key(s)); const ok = n.sup >= minSup;
      n.state = ok ? 'freq' : 'pruned'; if (ok) { freq.push(s); nf++; }
      setTimeout(() => {
        n.m.material = ok ? frequentMat(n.li) : prunedMat;
        const s1 = 0.16 + 0.5 * Math.sqrt(n.sup / N);
        S.tween(450, (t) => { n.m.scale.setScalar(0.16 + (s1 - 0.16) * t); if (!ok) n.m.position.y = height[n.li] - t * 0.4; }, ease.back);
        if (ok && n.li > 0) {
          n.lab.visible = n.li === 2;
          combos(s, k - 1).forEach((sub) => {
            const p = nodes.get(key(sub)).m.position;
            const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([p, n.m.position.clone()]), new THREE.LineBasicMaterial({ color: col('ink-2'), transparent: true, opacity: 0.35 }));
            edges.add(line);
          });
        }
      }, i * 40);
    });
    level = k;
    $('#read').innerHTML = `<b>Level ${k}:</b> counted ${cands.length} candidate${cands.length === 1 ? '' : 's'}${k > 1 ? ` — <b>${skipped} skipped without counting</b>, because they contained an infrequent subset` : ''}. ${nf} frequent (support ≥ ${minSup}/${N}).`;
    if (k === 3 || nf === 0) finish();
    sync();
  }
  function finish() {
    level = 3;
    const rules = [];
    freq.filter((s) => s.length > 1).forEach((s) => {
      for (let r = 1; r < s.length; r++) combos(s, r).forEach((A) => {
        const Bs = s.filter((x) => !A.includes(x));
        const conf = support(s) / support(A), lift = conf / (support(Bs) / N);
        rules.push({ A, B: Bs, sup: support(s), conf, lift });
      });
    });
    rules.sort((a, b) => b.lift - a.lift || b.conf - a.conf);
    const confMin = +$('#conf').value;
    const shown = rules.filter((r) => r.conf >= confMin);
    $('#rules').innerHTML = shown.length
      ? `<table class="mini"><tr><th>Rule</th><th>supp</th><th>conf</th><th>lift</th></tr>${shown.map((r, i) => `<tr data-rule="${i}" style="cursor:pointer"><td style="text-align:left">${esc(r.A.join(', '))} → ${esc(r.B.join(', '))}</td><td>${r.sup}/${N}</td><td>${Math.round(r.conf * 100)}%</td><td class="${r.lift >= 1 ? 'hit' : 'miss'}">${r.lift.toFixed(2)}</td></tr>`).join('')}</table>`
      : '<p class="muted small">No rules at this confidence. Lower it, or lower minimum support and run again.</p>';
    $('#rules').querySelectorAll('[data-rule]').forEach((tr) => tr.addEventListener('click', () => pickRule(shown[+tr.dataset.rule])));
    $('#nRules').textContent = `${shown.length} rule${shown.length === 1 ? '' : 's'} with confidence ≥ ${Math.round(confMin * 100)}%. Click one.`;
  }
  function pickRule(r) {
    const all = [...r.A, ...r.B].sort((a, b) => items.indexOf(a) - items.indexOf(b));
    nodes.forEach((n) => { n.m.material.emissive?.set?.(0x000000); });
    [r.A, r.B, all].forEach((s) => { const n = nodes.get(key([...s].sort((a, b) => items.indexOf(a) - items.indexOf(b)))); if (n) { n.m.material = n.m.material.clone(); n.m.material.emissive = col('hot'); n.m.material.emissiveIntensity = 0.5; } });
    const good = r.conf >= minConf && r.lift >= minLift;
    $('#read').innerHTML = `<b>${esc(r.A.join(', '))} → ${esc(r.B.join(', '))}</b><br>
      Support ${r.sup}/${N} · confidence ${Math.round(r.conf * 100)}% · lift ${r.lift.toFixed(2)}.<br>
      ${r.lift > 1.05 ? `People who buy ${esc(r.A.join(' & '))} are <b>${r.lift.toFixed(1)}×</b> as likely to buy ${esc(r.B.join(' & '))} as an average shopper.` : r.lift < 0.95 ? 'Lift below 1: they go together <b>less</b> than chance.' : 'Lift ≈ 1: no more than chance.'}
      ${good ? '' : `<br><span class="muted">Goal needs confidence ≥ ${minConf * 100}% and lift ≥ ${minLift}.</span>`}`;
    if (good) ctx.complete('Found a strong, interesting rule');
  }
  function read(n) {
    $('#read').innerHTML = `<b>{${esc(n.s.join(', '))}}</b> appears in ${n.sup} of ${N} baskets (support ${Math.round((n.sup / N) * 100)}%). ${n.state === 'ghost' ? 'Apriori never had to count it.' : n.state === 'pruned' ? 'Counted, but below minimum support.' : 'Frequent.'}`;
  }

  controls.innerHTML = `
    <label class="slider"><span><b>Minimum support</b> <small>baskets out of ${N}</small></span><input type="range" min="2" max="10" step="1" value="${minSup}" id="sup"><output id="supO"></output></label>
    <button class="btn primary" id="step"></button>
    <div class="stats"><div class="stat"><span>Itemsets counted</span><b id="cnt"></b></div><div class="stat"><span>Brute force would count</span><b>${total}</b></div></div>
    <div class="readout" id="read"></div>
    <label class="slider" id="confWrap"><span><b>Minimum confidence</b></span><input type="range" min="0.3" max="1" step="0.05" value="0.6" id="conf"><output id="confO"></output></label>
    <p class="muted small" id="nRules"></p>
    <div id="rules"></div>`;
  const $ = (s) => controls.querySelector(s);
  function sync() {
    $('#supO').textContent = `${minSup} (${Math.round((minSup / N) * 100)}%)`;
    $('#confO').textContent = `${Math.round(+$('#conf').value * 100)}%`;
    $('#step').textContent = level >= 3 ? 'Done — rules below ↓' : `Count level ${level + 1}`;
    $('#step').disabled = level >= 3;
    $('#cnt').textContent = counted;
    $('#confWrap').hidden = level < 3; $('#nRules').hidden = level < 3;
  }
  $('#sup').addEventListener('input', (e) => { minSup = +e.target.value; reset(); });
  $('#conf').addEventListener('input', () => { sync(); if (level >= 3) finish(); });
  $('#step').addEventListener('click', step);
  reset();
  return S;
}
