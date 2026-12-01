// Lab 10 — threshold a fraud score; watch the confusion matrix, precision/recall and ROC move.
import { createStage, THREE, col } from '../core/stage3d.js';
import { rng, clamp } from '../core/rng.js';
import { esc } from '../ui/format.js';

const W = 12;   // width of the score axis in world units

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const R = rng(5);
  const legit = Array.from({ length: D.nLegit }, () => clamp(D.legit.mean + R.gauss() * D.legit.sd, 0, 0.999));
  const fraud = Array.from({ length: D.nFraud }, () => clamp(D.fraud.mean + R.gauss() * D.fraud.sd, 0, 0.999));
  const S = createStage(canvas, { camera: [1.5, 8, 15], target: [1.5, 1.2, 0], minDistance: 7, fitAspect: 2.3 });
  S.ground(40, -0.01);
  const sx = (s) => s * W - W / 2;

  const hist = (arr) => { const h = Array(D.bins).fill(0); arr.forEach((s) => h[Math.min(D.bins - 1, Math.floor(s * D.bins))]++); return h; };
  const bw = W / D.bins;
  const bars = [];
  [[hist(legit), 'accent', -0.8, 'legit'], [hist(fraud), 'hot', 0.8, 'fraud']].forEach(([h, c, z, kind]) => h.forEach((n, i) => {
    if (!n) return;
    const height = Math.sqrt(n) * 0.42;
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.85, height, 1.2), new THREE.MeshStandardMaterial({ color: col(c), roughness: 0.5, transparent: true, opacity: 1 }));
    m.position.set(sx((i + 0.5) / D.bins), height / 2, z); m.castShadow = true; S.scene.add(m);
    bars.push({ m, lo: i / D.bins, kind });
  }));
  const lab = (html, p, cls = 'pill') => { const l = S.label(html, cls); l.position.set(...p); S.scene.add(l); return l; };
  lab('<b>Honest</b><small>950 transfers</small>', [-W / 2 - 1.6, 0.3, -0.8]);
  lab('<b>Fraud</b><small>50 transfers</small>', [-W / 2 - 1.6, 0.3, 0.8]);
  lab('fraud score 0 → 1 · bar height ∝ √count', [0, 0, 2.2], 'tagline');

  // threshold plane
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(4, 4.2), new THREE.MeshBasicMaterial({ color: col('ink'), transparent: true, opacity: 0.12, side: THREE.DoubleSide }));
  plane.rotation.y = Math.PI / 2; plane.position.y = 2.1; S.scene.add(plane);
  const blockLabel = lab('blocked →', [0, 4.4, 0], 'tagline');

  // 3D confusion matrix
  const cm = new THREE.Group(); cm.position.set(W / 2 + 2.6, 0, 0); S.scene.add(cm);
  const cells = [['TP', 'good', -0.7, -0.7], ['FP', 'warn', 0.7, -0.7], ['FN', 'bad', -0.7, 0.7], ['TN', 'accent', 0.7, 0.7]].map(([n, c, x, z]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1, 1.2), S.mat(c)); m.position.set(x, 0.5, z); m.castShadow = true; cm.add(m);
    const l = S.label('', 'cellv'); l.position.set(0, 0.7, 0); m.add(l);
    return { n, m, l };
  });
  const cml = S.label('<b>Confusion matrix</b>', 'pill'); cml.position.set(0, -0.1, 2); cm.add(cml);

  // ROC
  const thresholds = Array.from({ length: 101 }, (_, i) => i / 100);
  const rate = (arr, t) => arr.filter((s) => s >= t).length / arr.length;
  const roc = thresholds.map((t) => [rate(legit, t), rate(fraud, t)]);
  const auc = roc.slice(0, -1).reduce((a, [x, y], i) => a + (x - roc[i + 1][0]) * (y + roc[i + 1][1]) / 2, 0);

  const done = new Set();
  controls.innerHTML = `
    <label class="slider" style="--c:var(--hot)"><span><b>Threshold</b> <small>block if score ≥ this</small></span><input type="range" min="0" max="1" step="0.01" value="0.5" id="t"><output id="tO"></output></label>
    <ul class="missions" id="ms"></ul>
    <table class="mini"><tr><th></th><th>Blocked</th><th>Let through</th></tr>
      <tr><th>Fraud</th><td class="hit" id="tp"></td><td class="miss" id="fn"></td></tr>
      <tr><th>Honest</th><td class="miss" id="fp"></td><td class="hit" id="tn"></td></tr></table>
    <div class="stats"><div class="stat"><span>Accuracy</span><b id="acc"></b></div><div class="stat"><span>Precision</span><b id="pre"></b></div><div class="stat"><span>Recall</span><b id="rec"></b></div><div class="stat"><span>F1</span><b id="f1"></b></div></div>
    <svg id="roc" viewBox="0 0 300 150" width="100%" role="img" aria-label="ROC curve"></svg>
    <div class="readout" id="read"></div>`;
  const $ = (s) => controls.querySelector(s);
  const pct = (x) => (Number.isFinite(x) ? `${Math.round(x * 100)}%` : '—');

  function update() {
    const t = +$('#t').value;
    const TP = fraud.filter((s) => s >= t).length, FN = D.nFraud - TP, FP = legit.filter((s) => s >= t).length, TN = D.nLegit - FP;
    const acc = (TP + TN) / (D.nLegit + D.nFraud), pre = TP + FP ? TP / (TP + FP) : NaN, rec = TP / D.nFraud, f1 = pre + rec ? (2 * pre * rec) / (pre + rec) : NaN;
    $('#tO').textContent = t.toFixed(2);
    plane.position.x = sx(t); blockLabel.position.x = sx(t) + 1.1;
    bars.forEach(({ m, lo }) => { m.material.opacity = lo + 1e-9 >= t - 1 / D.bins / 2 ? 1 : 0.28; });
    const counts = { TP, FP, FN, TN };
    cells.forEach(({ n, m, l }) => { const h = 0.08 + Math.sqrt(counts[n]) * 0.11; m.scale.y = h; m.position.y = h / 2; l.element.textContent = `${n} ${counts[n]}`; l.position.y = 0.6 / h + 0.1; });
    Object.entries({ tp: TP, fn: FN, fp: FP, tn: TN }).forEach(([k, v]) => { $(`#${k}`).textContent = v; });
    $('#acc').textContent = pct(acc); $('#pre').textContent = pct(pre); $('#rec').textContent = pct(rec); $('#f1').textContent = pct(f1);
    // ROC
    const X = (v) => 30 + v * 250, Y = (v) => 135 - v * 120, fpr = FP / D.nLegit;
    $('#roc').innerHTML = `<rect x="30" y="15" width="250" height="120" fill="none" stroke="var(--line)"/>
      <line x1="30" y1="135" x2="280" y2="15" stroke="var(--line)" stroke-dasharray="3 3"/>
      <path d="${roc.map(([x, y], i) => `${i ? 'L' : 'M'}${X(x)},${Y(y)}`).join(' ')}" fill="none" stroke="var(--ink-2)" stroke-width="2"/>
      <circle cx="${X(fpr)}" cy="${Y(rec)}" r="5" fill="var(--hot)"/>
      <text x="155" y="148" font-size="9" fill="var(--muted)" text-anchor="middle">false positive rate (honest blocked)</text>
      <text x="10" y="75" font-size="9" fill="var(--muted)" transform="rotate(-90 10 75)" text-anchor="middle">recall</text>
      <text x="275" y="128" font-size="10" fill="var(--ink-2)" text-anchor="end">ROC · AUC ${auc.toFixed(2)}</text>`;
    // missions
    if (TP + FP === 0) done.add('trap');
    if (rec >= D.targetRecall && pre >= D.targetPrecision) done.add('balance');
    $('#ms').innerHTML = `<li class="${done.has('trap') ? 'done' : 'now'}"><span><b>The accuracy trap.</b> Slide the threshold all the way right so nothing is blocked. Read the accuracy — and the recall.</span></li>
      <li class="${done.has('balance') ? 'done' : done.has('trap') ? 'now' : ''}"><span><b>A useful detector.</b> Reach recall ≥ ${D.targetRecall * 100}% with precision ≥ ${D.targetPrecision * 100}%.</span></li>`;
    $('#read').innerHTML = TP + FP === 0
      ? `<b>${pct(acc)} accurate — and useless.</b> It blocks nothing, so it catches 0 of ${D.nFraud} frauds. With rare fraud, accuracy hides failure.`
      : `Blocking ${TP + FP} transfers: <b>${TP}</b> real fraud, <b>${FP}</b> honest customers wrongly blocked, <b>${FN}</b> frauds slipped through.${rec >= D.targetRecall && pre >= D.targetPrecision ? ' A sensible balance.' : ''}`;
    if (done.has('trap') && done.has('balance')) ctx.complete('Beat the accuracy trap');
  }
  $('#t').addEventListener('input', update);
  update();
  return S;
}
