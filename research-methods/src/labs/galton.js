// Lab 6 — Galton board. Explore the bell curve, then detect a secret tilt.
import { createStage, THREE, col } from '../core/stage3d.js';

const DX = 0.5, DY = 0.5, BALL = 0.11, MAX = 900;

export function mount({ canvas, controls }, ctx) {
  const rows = ctx.data.rows;
  const S = createStage(canvas, { camera: [0, 1.2, 12.5], target: [0, 0.6, 0], minDistance: 6 });
  const topY = 4.2, bottomY = topY - rows * DY - 0.4;
  const bins = rows + 1;
  const binX = (b) => (b - rows / 2) * DX;

  // board
  const back = new THREE.Mesh(new THREE.BoxGeometry(rows * DX + 1.6, topY - bottomY + 3.6, 0.2), S.mat('surface'));
  back.position.set(0, (topY + bottomY) / 2 - 1, -0.3); back.receiveShadow = true; S.scene.add(back);
  const pegGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.4, 10); pegGeo.rotateX(Math.PI / 2);
  const pegMat = S.mat('muted');
  for (let r = 0; r < rows; r++) for (let k = 0; k <= r; k++) {
    const p = new THREE.Mesh(pegGeo, pegMat); p.position.set((k - r / 2) * DX, topY - r * DY, 0); p.castShadow = true; S.scene.add(p);
  }
  for (let b = 0; b <= bins; b++) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2.6, 0.4), S.mat('line'));
    w.position.set(binX(b) - DX / 2, bottomY - 1.3, 0); S.scene.add(w);
  }
  const floor = new THREE.Mesh(new THREE.BoxGeometry(rows * DX + 1, 0.06, 0.4), S.mat('line')); floor.position.set(0, bottomY - 2.6, 0); S.scene.add(floor);
  const fair = S.label('fair middle', 'tick-label'); fair.position.set(0, bottomY - 2.95, 0.2); S.scene.add(fair);

  // balls (instanced)
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(BALL, 14, 10), S.mat('accent', { roughness: 0.25 }), MAX);
  balls.count = 0; balls.castShadow = true; S.scene.add(balls);
  const M = new THREE.Matrix4();
  // expected-curve line
  const curveMat = new THREE.LineBasicMaterial({ color: col('hot') });
  const curve = new THREE.Line(new THREE.BufferGeometry(), curveMat); S.scene.add(curve);

  let p = 0.5, mode = 'explore', secret = 0.5, guessed = false;
  let counts = new Array(bins).fill(0), rights = 0, dropped = 0;
  const live = []; // {idx, path:[x], t, bin}

  function drop(n) {
    for (let i = 0; i < n && dropped < MAX; i++) {
      const pr = mode === 'detective' ? secret : p;
      let k = 0; const path = [0];
      for (let r = 0; r < rows; r++) { if (Math.random() < pr) k++; path.push((k - (r + 1) / 2) * DX); }
      rights += k;
      live.push({ idx: dropped, path, t: -i * 0.04, bin: k });
      dropped++;
    }
    balls.count = dropped;
  }
  S.tick((dt) => {
    for (let i = live.length - 1; i >= 0; i--) {
      const b = live[i];
      b.t += dt * 7;
      let x, y;
      if (b.t < 0) { x = 0; y = topY + 1; }
      else if (b.t < rows) {
        const r = Math.floor(b.t), f = b.t - r;
        x = b.path[r] + (b.path[r + 1] - b.path[r]) * f;
        y = topY + 0.25 - r * DY - f * DY + Math.sin(f * Math.PI) * 0.12;
      } else {
        const h = counts[b.bin];
        const stack = bottomY - 2.6 + BALL + 0.03 + Math.floor(h / 2) * BALL * 1.8;
        x = binX(b.bin) + ((h % 2) - 0.5) * BALL * 1.9;
        y = stack;
        counts[b.bin]++;
        live.splice(i, 1);
        M.makeTranslation(x, Math.min(y, bottomY - 0.1), 0); balls.setMatrixAt(b.idx, M);
        update();
        continue;
      }
      M.makeTranslation(x, y, 0); balls.setMatrixAt(b.idx, M);
    }
    balls.instanceMatrix.needsUpdate = true;
  });

  function expectedCurve() {
    const pr = mode === 'detective' ? 0.5 : p;
    const n = Math.max(dropped, 1);
    const pts = [];
    const C = (nn, k) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (nn - k + i)) / i; return r; };
    for (let k = 0; k <= rows; k += 0.25) {
      const kk = Math.round(k);
      const prob = C(rows, kk) * pr ** kk * (1 - pr) ** (rows - kk);
      const h = Math.ceil((prob * n) / 2) * BALL * 1.8;
      pts.push(new THREE.Vector3(binX(k), bottomY - 2.6 + Math.min(h, 2.5), 0.25));
    }
    curve.geometry.dispose(); curve.geometry = new THREE.BufferGeometry().setFromPoints(pts);
  }

  controls.innerHTML = `
    <div class="seg" role="group" aria-label="Mode"><button data-mode="explore" aria-pressed="true">Explore</button><button data-mode="detective" aria-pressed="false">Detective</button></div>
    <label class="slider" id="tiltWrap"><span><b>Tilt</b> <small>chance to bounce right</small></span><input type="range" min="0.2" max="0.8" step="0.01" value="0.5" id="tilt"><output id="tiltO">0.50</output></label>
    <div class="row gap"><button class="btn chip" data-drop="1">Drop 1</button><button class="btn chip" data-drop="10">Drop 10</button><button class="btn primary" data-drop="100">Drop 100</button><button class="btn ghost" id="clr">Clear</button></div>
    <div class="stats" id="st" aria-live="polite"></div>
    <div id="det" hidden>
      <p class="muted small">The orange line is what a <b>fair</b> board would make. Is this board fair?</p>
      <div class="row gap"><button class="btn chip" data-g="fair">It’s fair</button><button class="btn chip" data-g="tilt">It’s tilted</button></div>
      <div class="feedback" id="gfb"></div>
    </div>`;
  const $ = (s) => controls.querySelector(s);

  function reset() {
    counts = new Array(bins).fill(0); rights = 0; dropped = 0; live.length = 0; balls.count = 0; guessed = false;
    $('#gfb') && ($('#gfb').innerHTML = '');
    update();
  }
  function update() {
    expectedCurve();
    const steps = dropped * rows;
    const settled = counts.reduce((a, b) => a + b, 0);
    if (!dropped) { $('#st').innerHTML = '<p class="muted">Drop some marbles.</p>'; return; }
    const ph = rights / steps;
    const se = Math.sqrt((ph * (1 - ph)) / steps);
    const lo = ph - 1.96 * se, hi = ph + 1.96 * se;
    const meanBin = counts.reduce((a, c, i) => a + c * i, 0) / Math.max(settled, 1);
    const sure = lo > 0.5 || hi < 0.5;
    $('#st').innerHTML = `
      <div class="stat"><span>Marbles</span><b>${dropped}</b></div>
      <div class="stat"><span>Average bin</span><b>${meanBin.toFixed(2)}</b><small>fair = ${rows / 2}</small></div>
      <div class="stat wide"><span>Estimated tilt, 95% CI</span><b>${ph.toFixed(3)}</b><small>[${lo.toFixed(3)} – ${hi.toFixed(3)}]</small>
        <span class="ci"><i style="left:${lo * 100}%;width:${(hi - lo) * 100}%"></i><em style="left:50%"></em></span></div>
      ${mode === 'detective' ? `<p class="small ${sure ? 'ok' : 'muted'}">${sure ? 'The interval no longer includes 0.5 — strong evidence of tilt.' : 'The interval still includes 0.5 (fair). Is that because it’s fair, or because you need more marbles?'}</p>` : ''}`;
  }

  controls.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
    mode = b.dataset.mode;
    controls.querySelectorAll('[data-mode]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $('#tiltWrap').hidden = mode === 'detective';
    $('#det').hidden = mode !== 'detective';
    const t = ctx.data.secretTilts; secret = t[Math.floor(Math.random() * t.length)];
    reset();
  }));
  $('#tilt').addEventListener('input', (e) => { p = +e.target.value; $('#tiltO').textContent = p.toFixed(2); expectedCurve(); });
  controls.querySelectorAll('[data-drop]').forEach((b) => b.addEventListener('click', () => drop(+b.dataset.drop)));
  $('#clr').addEventListener('click', reset);
  controls.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => {
    if (guessed || !dropped) return;
    const truth = secret === 0.5 ? 'fair' : 'tilt';
    const ok = b.dataset.g === truth;
    const steps = dropped * rows, ph = rights / steps, se = Math.sqrt((ph * (1 - ph)) / steps);
    const sure = ph - 1.96 * se > 0.5 || ph + 1.96 * se < 0.5;
    guessed = true;
    $('#gfb').innerHTML = `<div class="fb ${ok ? 'ok' : 'no'}"><b>${ok ? 'Correct!' : 'Not this time.'}</b> The secret tilt was <b>${secret}</b>. ${
      ok && truth === 'tilt' && !sure ? 'You were right, but your interval still included 0.5 — that was partly luck.' :
      !ok && !sure ? 'With so few marbles the evidence was too weak to tell. More data!' :
      truth === 'fair' ? 'Remember: “no evidence of tilt” is not proof of fairness — only that any tilt is small.' : 'Your confidence interval backed you up.'}
      <button class="link-btn" id="again">Try another board</button></div>`;
    $('#again').addEventListener('click', () => controls.querySelector('[data-mode="detective"]').click());
    if (ok) ctx.complete('You read the evidence');
  }));
  update();
  return S;
}
