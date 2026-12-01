// Lab 2 — ETL conveyor: switch on transforms, run a load, count dirty records.
import { createStage, THREE, col } from '../core/stage3d.js';
import { esc } from '../ui/format.js';

const BELT_X0 = -4.6, BELT_X1 = 4.6, WH_X = 6.6;

export function mount({ canvas, controls }, ctx) {
  const { sources, steps, records } = ctx.data;
  const S = createStage(canvas, { camera: [0, 8, 12], target: [0, 0.6, 0.5], minDistance: 8, fitAspect: 1.95 });
  S.ground(44);

  // sources
  const srcPos = {};
  sources.forEach((s, i) => {
    const z = (i - 1) * 2.4;
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 1.8, 24), S.mat(s.color)); tower.position.set(-7, 0.9, z); tower.castShadow = true;
    const l = S.label(esc(s.name), 'pill'); l.position.set(-7, 2.3, z);
    S.scene.add(tower, l); srcPos[s.id] = new THREE.Vector3(-7, 1.9, z);
  });
  // belt
  const belt = new THREE.Mesh(new THREE.BoxGeometry(BELT_X1 - BELT_X0 + 0.6, 0.2, 1.2), S.mat('ink-2', { roughness: 0.9 }));
  belt.position.set((BELT_X0 + BELT_X1) / 2, 0.1, 0); belt.receiveShadow = true; S.scene.add(belt);
  const stage = S.label('staging', 'tagline'); stage.position.set(0, -0.2, 1); S.scene.add(stage);
  // warehouse
  const wh = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 3), S.mat('surface')); wh.position.set(WH_X + 0.4, 1.1, 0); wh.castShadow = true;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 3.2), S.mat('part-think')); roof.position.set(WH_X + 0.4, 2.3, 0);
  const whl = S.label('<b>Warehouse</b>', 'pill'); whl.position.set(WH_X + 0.4, 3, 0);
  S.scene.add(wh, roof, whl);
  // quarantine bin
  const bin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 1.1), S.mat('warn', { transparent: true, opacity: 0.85 })); bin.position.set(2.2, 0.25, 2.6);
  const binl = S.label('quarantine', 'tagline'); binl.position.set(2.2, 0.9, 2.6); S.scene.add(bin, binl);

  // gates
  const on = new Set();
  const gates = steps.map((st, i) => {
    const x = BELT_X0 + 1 + i * ((BELT_X1 - BELT_X0 - 2) / (steps.length - 1));
    const g = new THREE.Group(); g.position.x = x;
    const m = S.mat('muted', { transparent: true, opacity: 0.35 });
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6, 0.12), m); a.position.set(0, 0.8, -0.75);
    const b = a.clone(); b.position.z = 0.75;
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 1.7), m); top.position.y = 1.6;
    g.add(a, b, top);
    const l = S.label(esc(st.short || st.label), 'tagline'); l.position.set(0, i % 2 ? 2.5 : 1.95, 0); g.add(l);
    S.scene.add(g);
    S.pick(g, () => toggle(st.id));
    return { x, g, m, st };
  });
  function paintGates() {
    gates.forEach(({ m, st }) => { const isOn = on.has(st.id); m.color = col(isOn ? 'accent' : 'muted'); m.opacity = isOn ? 1 : 0.35; });
    controls.querySelectorAll('[data-step]').forEach((b) => b.setAttribute('aria-pressed', String(on.has(b.dataset.step))));
  }
  function toggle(id) { if (running) return; on.has(id) ? on.delete(id) : on.add(id); paintGates(); }

  controls.innerHTML = `
    <div class="ctl-group"><span class="slot-l">Transform steps</span>
      <div class="toggle-row">${steps.map((s) => `<button class="chip-opt" data-step="${s.id}" aria-pressed="false" title="${esc(s.note)}">${esc(s.label)}</button>`).join('')}</div></div>
    <button class="btn primary" id="run">Run load</button>
    <div class="stats">
      <div class="stat good"><span>Loaded clean</span><b id="sOk">–</b></div>
      <div class="stat bad"><span>Dirty in warehouse</span><b id="sBad">–</b></div>
      <div class="stat"><span>Duplicates removed</span><b id="sDup">–</b></div>
      <div class="stat"><span>Quarantined</span><b id="sQ">–</b></div>
    </div>
    <div class="readout" id="log">Press <b>Run load</b> to send ${records.length} records through.</div>`;
  const $ = (s) => controls.querySelector(s);
  controls.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => toggle(b.dataset.step)));
  paintGates();

  const boxGeo = new THREE.BoxGeometry(0.42, 0.32, 0.42), badgeGeo = new THREE.SphereGeometry(0.1, 12, 8);
  let movers = [], running = false;
  const clearBoxes = () => { movers.forEach((m) => S.scene.remove(m.g)); movers = []; };

  $('#run').addEventListener('click', () => {
    if (running) return;
    running = true; $('#run').disabled = true; clearBoxes();
    const stepFor = (issue) => steps.findIndex((s) => s.fixes === issue);
    let whSlot = 0;
    movers = records.map((r, i) => {
      const g = new THREE.Group();
      const box = new THREE.Mesh(boxGeo, S.mat(sources.find((s) => s.id === r.src).color)); box.castShadow = true; g.add(box);
      let badge = null;
      if (r.issue) { badge = new THREE.Mesh(badgeGeo, S.mat('bad', { emissive: col('bad'), emissiveIntensity: 0.4 })); badge.position.y = 0.3; g.add(badge); }
      g.position.copy(srcPos[r.src]); g.visible = false; S.scene.add(g);
      const si = r.issue ? stepFor(r.issue) : -1;
      const fixed = si >= 0 && on.has(steps[si].id);
      const fate = !r.issue ? 'ok' : !fixed ? 'bad' : r.issue === 'dup' ? 'dup' : r.issue === 'key' ? 'q' : 'ok';
      return { g, badge, r, fate, fixAt: fixed ? gates[si].x : null, start: i * 0.32, t: 0, slot: fate === 'ok' || fate === 'bad' ? whSlot++ : -1 };
    });
    const qSlots = { n: 0 };
    const off = S.tick((dt) => {
      let alive = 0;
      for (const m of movers) {
        m.t += dt;
        const k = m.t - m.start;
        if (k < 0) { alive++; continue; }
        m.g.visible = true;
        const p = m.g.position;
        if (k < 0.5) { // hop from source onto belt
          const s = k / 0.5; const a = srcPos[m.r.src];
          p.set(a.x + (BELT_X0 - a.x) * s, a.y + (0.36 - a.y) * s + Math.sin(s * Math.PI) * 0.8, a.z * (1 - s));
          alive++; continue;
        }
        const x = BELT_X0 + (k - 0.5) * 2.6;
        if (m.fixAt != null && x >= m.fixAt && !m.done) {
          if (m.fate === 'dup') { m.done = 'fall'; m.fallT = 0; }
          else if (m.fate === 'q') { m.done = 'q'; m.qT = 0; m.qFrom = p.clone(); m.qTo = new THREE.Vector3(1.7 + (qSlots.n % 3) * 0.48, 0.66 + Math.floor(qSlots.n / 3) * 0.34, 2.6); qSlots.n++; }
          else { m.done = 'fixed'; if (m.badge) m.badge.visible = false; }
        }
        if (m.done === 'fall') { m.fallT += dt; p.y -= dt * 2.4; p.z += dt * 1.5; m.g.rotation.x += dt * 4; if (m.fallT > 0.8) m.g.visible = false; else alive++; continue; }
        if (m.done === 'q') { m.qT = Math.min(1, m.qT + dt * 2); p.lerpVectors(m.qFrom, m.qTo, m.qT); p.y += Math.sin(m.qT * Math.PI) * 0.6; if (m.qT < 1) alive++; continue; }
        if (x < WH_X - 0.6) { p.set(x, 0.36, 0); alive++; continue; }
        // park in warehouse stack
        const tgt = new THREE.Vector3(WH_X - 1.2 + (m.slot % 4) * 0.48, 0.18 + Math.floor(m.slot / 4) * 0.36, 1.85);
        p.lerp(tgt, Math.min(1, dt * 8));
        if (p.distanceTo(tgt) > 0.02) alive++;
      }
      if (!alive) { off(); finish(); }
    });
  });

  function finish() {
    const cnt = (f) => movers.filter((m) => m.fate === f).length;
    const bad = cnt('bad');
    $('#sOk').textContent = cnt('ok'); $('#sBad').textContent = bad; $('#sDup').textContent = cnt('dup'); $('#sQ').textContent = cnt('q');
    const rows = movers.map((m) => `<span class="rec ${m.fate === 'bad' ? 'bad' : m.fate === 'q' ? 'q' : m.fate === 'dup' ? 'q' : 'ok'}">${esc(m.r.text)}</span>`);
    $('#log').innerHTML = bad
      ? `<b>${bad} dirty record${bad > 1 ? 's' : ''} got in.</b> Look at the red ones and switch on the step that fixes them.<div class="toggle-row" style="margin-top:8px">${rows.filter((r) => r.includes('rec bad')).join('')}</div>`
      : `<b>Clean load.</b> Every record in the warehouse agrees on dates, money and names. Duplicates removed, and records with no product ID quarantined with a reason, not lost.`;
    if (!bad) ctx.complete('Clean load — zero dirty records');
    running = false; $('#run').disabled = false;
  }
  return S;
}
