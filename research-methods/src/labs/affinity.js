// Lab 8 — affinity wall: code sticky notes into themes, then compare coders (Cohen's κ).
import { createStage, THREE, col, textTexture, ease } from '../core/stage3d.js';
import { token } from '../core/theme.js';
import { esc } from '../ui/format.js';

const NW = 2.3, NH = 1.7;
const THEME_COLS = ['part-test', 'part-find', 'part-think', 'part-share'];

export function mount({ canvas, controls }, ctx) {
  const { themes, notes } = ctx.data;
  const S = createStage(canvas, { camera: [0, -0.4, 12], target: [0, -0.4, 0], minDistance: 6, maxDistance: 26 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(20, 13), new THREE.MeshBasicMaterial({ color: col('bg-2'), toneMapped: false }));
  wall.position.z = -0.1; wall.receiveShadow = true; S.scene.add(wall);

  // theme columns along the bottom
  const colX = (i) => (i - (themes.length - 1) / 2) * 3.4;
  const trays = themes.map((t, i) => {
    const tray = new THREE.Mesh(new THREE.BoxGeometry(3, 0.25, 0.6), S.mat(THEME_COLS[i]));
    tray.position.set(colX(i), -4.6, 0.2); tray.castShadow = true; S.scene.add(tray);
    const lab = S.label(`<b>${esc(t.label)}</b>`, 'tray-label'); lab.position.set(0, -0.45, 0); tray.add(lab);
    S.pick(tray, () => place(i));
    return { tray, items: [] };
  });

  const bg = token('paper'), fg = '#1b1b22';
  const ns = notes.map((n, i) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(NW, NH), new THREE.MeshStandardMaterial({ map: textTexture(n.t, { w: 512, h: 380, bg, fg, font: '600 34px Inter, sans-serif', pad: 30 }), roughness: 0.85 }));
    const c = i % 4, r = Math.floor(i / 4);
    const home = new THREE.Vector3((c - 1.5) * 2.55, 2.9 - r * 1.9, 0.05);
    mesh.position.copy(home); mesh.rotation.z = ((i * 37) % 9 - 4) * 0.012; mesh.castShadow = true;
    S.scene.add(mesh);
    const o = { n, i, mesh, home, theme: null };
    S.pick(mesh, () => pick(o), (on) => { if (o !== sel) mesh.position.z = on ? 0.2 : (o.theme == null ? 0.05 : mesh.position.z); });
    return o;
  });

  controls.innerHTML = `
    <div class="qcard"><span class="qcard-n" id="sn">Pick a note</span><p id="st">Click a sticky note on the wall.</p></div>
    <button class="btn ghost" id="nextNote">Pick the next uncoded note</button>
    <div class="theme-btns">${themes.map((t, i) => `<button class="btn chip" data-t="${i}" style="--c:var(--${THEME_COLS[i]})" disabled>${esc(t.label)}</button>`).join('')}</div>
    <div class="meter"><span class="bar"><i id="pb"></i></span><span id="pc">0 / ${notes.length} coded</span></div>
    <div id="kappa" aria-live="polite"></div>`;
  const $ = (s) => controls.querySelector(s);
  controls.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => place(+b.dataset.t)));
  $('#nextNote').addEventListener('click', () => { const o = ns.find((x) => x.theme == null && x !== sel); if (o) pick(o); });

  let sel = null;
  function pick(o) {
    if (sel && sel !== o) S.tween(200, (k) => { sel.mesh.scale.setScalar(1.15 - 0.15 * k); });
    sel = o;
    S.tween(220, (k) => { o.mesh.scale.setScalar(1 + 0.15 * k); o.mesh.position.z = 0.05 + 0.5 * k; }, ease.back);
    $('#sn').textContent = `Note ${o.i + 1}${o.theme != null ? ` · now in “${themes[o.theme].label}”` : ''}`;
    $('#st').textContent = `“${o.n.t}”`;
    controls.querySelectorAll('[data-t]').forEach((b) => (b.disabled = false));
  }
  function layoutTray(ti) {
    trays[ti].items.forEach((o, k) => {
      const target = new THREE.Vector3(colX(ti) + ((k % 2) - 0.5) * 1.5, -3.95 + Math.floor(k / 2) * 0.6, 0.12 + k * 0.01);
      const from = o.mesh.position.clone(), s0 = o.mesh.scale.x;
      S.tween(450, (e) => { o.mesh.position.lerpVectors(from, target, e); o.mesh.scale.setScalar(s0 + (0.6 - s0) * e); }, ease.inOut);
    });
  }
  function place(ti) {
    if (!sel) return;
    const o = sel; sel = null;
    if (o.theme != null) { trays[o.theme].items = trays[o.theme].items.filter((x) => x !== o); layoutTray(o.theme); }
    o.theme = ti; trays[ti].items.push(o); layoutTray(ti);
    controls.querySelectorAll('[data-t]').forEach((b) => (b.disabled = true));
    const done = ns.filter((x) => x.theme != null).length;
    $('#pb').style.width = `${(done / ns.length) * 100}%`;
    $('#pc').textContent = `${done} / ${ns.length} coded`;
    $('#sn').textContent = 'Pick a note'; $('#st').textContent = done < ns.length ? 'Click the next sticky note.' : 'All coded — compare with a second coder below. Click any note to re-code it.';
    if (done === ns.length) kappa();
  }
  function kappa() {
    const ids = themes.map((t) => t.id);
    const n = ns.length;
    const agree = ns.filter((o) => ids[o.theme] === o.n.ref).length;
    const po = agree / n;
    const pe = ids.reduce((a, id, i) => a + (ns.filter((o) => o.theme === i).length / n) * (ns.filter((o) => o.n.ref === id).length / n), 0);
    const k = pe === 1 ? 1 : (po - pe) / (1 - pe);
    const band = k > 0.8 ? 'almost perfect' : k > 0.6 ? 'substantial' : k > 0.4 ? 'moderate' : k > 0.2 ? 'fair' : 'slight';
    const diffs = ns.filter((o) => ids[o.theme] !== o.n.ref);
    $('#kappa').innerHTML = `<div class="kappa"><p class="eyebrow">You vs. a second coder</p>
      <p class="score"><b>κ = ${k.toFixed(2)}</b><span>${band} agreement · raw ${Math.round(po * 100)}%</span></p>
      <p class="muted small">κ removes the agreement you’d get by luck (expected ${Math.round(pe * 100)}%).</p>
      ${diffs.length ? `<p class="small"><b>Disagreements to discuss:</b></p><ul class="diffs">${diffs.map((o) => `<li>“${esc(o.n.t)}” — you: ${esc(themes[o.theme].label)}, coder 2: ${esc(themes.find((t) => t.id === o.n.ref).label)}</li>`).join('')}</ul><p class="muted small">Disagreeing isn’t failing — talking it through is how codebooks get sharper.</p>` : '<p class="small ok">Full agreement!</p>'}</div>`;
    ctx.complete('All notes coded');
  }
  return S;
}
