// Lab 6 — the medallion refinery: raw events → bronze → silver → gold, then route requests.
import { createStage, THREE, col, ease, rand } from '../core/stage3d.js';
import { esc, fmt } from '../ui/format.js';

export function mount({ canvas, controls }, ctx) {
  const { layers, requests } = ctx.data;
  const S = createStage(canvas, { camera: [-1, 8, 13], target: [0.5, 1.6, 0], minDistance: 7 });
  S.ground(44);

  // lake
  const lake = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.16, 48), S.mat('lake', { transparent: true, opacity: 0.75, roughness: 0.2 }));
  lake.position.set(-5.5, 0.08, 0.5); S.scene.add(lake);
  const ll = S.label('<b>Data lake</b><small>cheap object storage</small>', 'pill'); ll.position.set(-5.5, 0.2, 3.1); S.scene.add(ll);
  // stepped platforms
  const plat = {};
  layers.forEach((L, i) => {
    const h = 0.6 + i * 1.3, x = -1.8 + i * 3.4;
    const m = new THREE.Mesh(new THREE.BoxGeometry(3, h, 3), S.mat(L.color, { metalness: 0.35, roughness: 0.35 }));
    m.position.set(x, h / 2, 0); m.castShadow = true; m.receiveShadow = true; S.scene.add(m);
    const l = S.label(`<b>${esc(L.name)}</b><small>${esc(L.note)}</small>`, 'pill'); l.position.set(x, h + (i === 2 ? 1.2 : 0.9), 0); S.scene.add(l);
    plat[L.id] = { m, top: new THREE.Vector3(x, h, 0), L };
    S.pick(m, () => route(L.id), (on) => { m.material.emissive = on ? col(L.color) : new THREE.Color(0); m.material.emissiveIntensity = on ? 0.25 : 0; });
  });

  let items = [];
  const clear = () => { items.forEach((o) => S.scene.remove(o)); items = []; };
  let stage = 0;          // 0 nothing, 1 bronze, 2 silver, 3 gold
  let busy = false;

  async function ingest() {
    clear(); busy = true; sync();
    const geos = [new THREE.IcosahedronGeometry(0.17), new THREE.TetrahedronGeometry(0.2), new THREE.DodecahedronGeometry(0.16)];
    const mats = ['part-test', 'part-share', 'part-listen', 'part-find'].map((c) => S.mat(c));
    const top = plat.bronze.top;
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(geos[i % 3], mats[i % 4]); m.castShadow = true;
      m.userData.bad = i % 4 === 3;  // ~25% duplicates / invalid
      const from = new THREE.Vector3(-5.5 + rand(-1, 1), 6, 0.5 + rand(-1, 1));
      const mid = new THREE.Vector3(-5.5 + rand(-1, 1), 0.3, 0.5 + rand(-1, 1));
      const to = new THREE.Vector3(top.x + rand(-1.1, 1.1), top.y + 0.2, rand(-1.1, 1.1));
      m.position.copy(from); S.scene.add(m); items.push(m);
      S.tween(900, (k) => { if (k < 0.5) m.position.lerpVectors(from, mid, k * 2); else { m.position.lerpVectors(mid, to, (k - 0.5) * 2); m.position.y += Math.sin((k - 0.5) * 2 * Math.PI) * 1.2; } m.rotation.x += 0.1; }, (k) => k);
      await new Promise((r) => setTimeout(r, 50));
    }
    await new Promise((r) => setTimeout(r, 950));
    stage = 1; busy = false; sync('Raw events landed in <b>bronze</b>, exactly as received — duplicates, broken records and all.');
  }
  async function toSilver() {
    busy = true; sync();
    const top = plat.silver.top;
    const good = items.filter((m) => !m.userData.bad), bad = items.filter((m) => m.userData.bad);
    bad.forEach((m) => { const s0 = m.position.clone(); S.tween(500, (k) => { m.scale.setScalar(1 - k); m.position.y = s0.y + k * 0.8; }); });
    const cube = new THREE.BoxGeometry(0.3, 0.3, 0.3), mat = S.mat('silver', { metalness: 0.4, roughness: 0.3 });
    await new Promise((r) => setTimeout(r, 400));
    good.forEach((m, i) => {
      const from = m.position.clone(), to = new THREE.Vector3(top.x - 1 + (i % 5) * 0.5, top.y + 0.16 + Math.floor(i / 15) * 0.32, -0.9 + Math.floor((i % 15) / 5) * 0.6);
      m.geometry = cube; m.material = mat; m.rotation.set(0, 0, 0);
      S.tween(800, (k) => { m.position.lerpVectors(from, to, k); m.position.y += Math.sin(k * Math.PI) * 1.2; }, ease.inOut);
    });
    await new Promise((r) => setTimeout(r, 850));
    bad.forEach((m) => S.scene.remove(m)); items = good;
    stage = 2; busy = false;
    sync(`<b>Silver:</b> ${bad.length} duplicates and invalid records removed (logged, not lost — bronze still has them). The rest are cleaned and conformed into tidy tables.`);
  }
  async function toGold() {
    busy = true; sync();
    const top = plat.gold.top;
    const bars = [];
    const geo = new THREE.BoxGeometry(0.9, 0.32, 0.45), mat = S.mat('gold', { metalness: 0.6, roughness: 0.25 });
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(geo, mat); b.castShadow = true; b.scale.setScalar(0.01);
      b.position.set(top.x - 0.6 + (i % 2) * 1.2, top.y + 0.18, -0.4 + Math.floor(i / 2) * 0.8); S.scene.add(b); bars.push(b);
    }
    items.forEach((m, i) => {
      const from = m.position.clone(), to = bars[i % 4].position.clone();
      S.tween(800, (k) => { m.position.lerpVectors(from, to, k); m.position.y += Math.sin(k * Math.PI) * 1.4; m.scale.setScalar(1 - k * 0.9); }, ease.inOut);
    });
    await new Promise((r) => setTimeout(r, 820));
    items.forEach((m) => S.scene.remove(m)); items = bars;
    await S.tween(400, (k) => bars.forEach((b) => b.scale.setScalar(Math.max(0.01, k))), ease.back);
    stage = 3; busy = false;
    sync('<b>Gold:</b> joined and aggregated into a few trusted, business-ready tables — e.g. daily revenue per region. This is where your star schema lives.');
    check();
  }

  // ── requests
  let ri = 0; const got = [];
  controls.innerHTML = `
    <div class="ctl-group"><span class="slot-l">1 · Refine a batch</span>
      <div class="toggle-row"><button class="btn chip" id="ing">Ingest raw events</button><button class="btn chip" id="sil">Refine → Silver</button><button class="btn chip" id="gol">Refine → Gold</button></div></div>
    <div class="readout" id="read">Start by pouring raw events into the lake.</div>
    <div class="ctl-group" id="req" hidden><span class="slot-l">2 · Which layer should serve this?</span>
      <div class="dots" id="dots">${requests.map(() => '<span></span>').join('')}</div>
      <div class="qcard"><span class="qcard-n" id="qn"></span><p id="qt"></p></div>
      <div class="door-btns">${layers.map((L) => `<button class="btn chip" style="--c:var(--${L.color})" data-layer="${L.id}">${esc(L.name)}</button>`).join('')}</div>
      <div class="feedback" id="fb" aria-live="polite"></div></div>`;
  const $ = (s) => controls.querySelector(s);
  function sync(msg) {
    if (msg) $('#read').innerHTML = msg;
    $('#ing').disabled = busy; $('#sil').disabled = busy || stage !== 1; $('#gol').disabled = busy || stage !== 2;
    $('#req').hidden = stage < 3 && ri === 0;
    const done = ri >= requests.length;
    $('#qn').textContent = done ? 'All routed' : `Request ${ri + 1} of ${requests.length}`;
    $('#qt').innerHTML = done ? 'Every request went to the right layer.' : fmt(requests[ri].q);
    controls.querySelectorAll('[data-layer]').forEach((b) => { b.disabled = done; });
    $('#dots').innerHTML = requests.map((_, k) => `<span class="${k === ri && !done ? 'cur' : got[k] === true ? 'ok' : got[k] === false ? 'no' : ''}"></span>`).join('');
  }
  function route(id) {
    if ($('#req').hidden || ri >= requests.length) return;
    const r = requests[ri], ok = r.a === id;
    if (got[ri] == null) got[ri] = ok;
    const m = plat[id].m;
    S.tween(300, (k) => m.scale.set(1, 1 + Math.sin(k * Math.PI) * (ok ? 0.06 : -0.04), 1));
    $('#fb').innerHTML = ok ? `<div class="fb ok"><b>Yes.</b> ${fmt(r.why)}</div>` : '<div class="fb no"><b>Not that layer.</b> Does the request need the untouched original, clean detail, or a trusted business number?</div>';
    if (ok) ri++;
    sync(); check();
  }
  function check() { if (stage >= 3 && ri >= requests.length) ctx.complete('Refined to gold and routed every request'); }
  $('#ing').addEventListener('click', () => { if (!busy) { sync(); ingest().then(() => sync()); } });
  $('#sil').addEventListener('click', () => { if (!busy) toSilver(); });
  $('#gol').addEventListener('click', () => { if (!busy) toGold(); });
  controls.querySelectorAll('[data-layer]').forEach((b) => b.addEventListener('click', () => route(b.dataset.layer)));
  sync();
  return S;
}
