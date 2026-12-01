// Lab 4 — a real OLAP cube (World Bank value added: geography × time × sector).
// Roll-up, drill-down, slice, dice and pivot change which cells are drawn.
import { createStage, THREE, col } from '../core/stage3d.js';
import { loadSectorCube } from '../core/worldbank.js';
import { esc, fmt } from '../ui/format.js';

const SP = 1.15;                        // grid spacing
const SECTOR_COL = ['good', 'part-test', 'accent'];
const DIM_NAME = { geo: 'Geography', time: 'Time', sector: 'Sector' };
const AXES = [['geo', 'time', 'sector'], ['time', 'geo', 'sector'], ['geo', 'sector', 'time'], ['sector', 'geo', 'time'], ['time', 'sector', 'geo'], ['sector', 'time', 'geo']];

const money = (v) => (v >= 1000 ? `US$ ${(v / 1000).toFixed(v >= 10000 ? 0 : 1)} tn` : `US$ ${v >= 10 ? v.toFixed(0) : v.toFixed(1)} bn`);

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const S = createStage(canvas, { camera: [9, 9, 14], target: [0, 1.5, 0], minDistance: 6, maxDistance: 70 });
  S.ground(80, -0.02);
  controls.innerHTML = '<div class="readout">Loading live World Bank data…</div>';
  let alive = true;
  loadSectorCube().then(({ data, live }) => { if (alive) build(data, live); });
  const baseDispose = S.dispose; S.dispose = () => { alive = false; baseDispose(); };
  return S;

  function build(W, live) {
    const yi = (y) => y - W.years[0];
    const regionIds = Object.keys(D.shortRegion).filter((r) => W.regions[r]);
    const byRegion = Object.fromEntries(regionIds.map((r) => [r, W.countries.filter((c) => c[2] === r)]));
    const cTotal = (c) => c[3].reduce((a, s) => a + s.reduce((x, v) => x + (v || 0), 0), 0);

    const st = { geo: 'region', drill: D.focusRegion, time: 'period', sector: 'each', slice: null, dice: { geo: new Set(), time: new Set() }, axes: 0, diceOpen: false };
    const done = new Set();

    // ── members of each dimension at the current level
    function geoMembers() {
      if (st.geo === 'world') return [{ key: 'W', label: 'World', countries: W.countries }];
      if (st.geo === 'region') return regionIds.map((r) => ({ key: r, label: D.shortRegion[r], countries: byRegion[r] }));
      const list = [...byRegion[st.drill]].sort((a, b) => cTotal(b) - cTotal(a));
      let top = list.slice(0, 10);
      const focus = list.find((c) => c[0] === D.focusCountry);
      if (focus && !top.includes(focus)) top = [...top.slice(0, 9), focus];
      return top.map((c) => ({ key: c[0], label: c[1], countries: [c] }));
    }
    function timeMembers() {
      if (st.time === 'all') return [{ key: 'all', label: `${W.years[0]}–${W.years.at(-1)}`, years: W.years }];
      if (st.time === 'period') return D.periods.map(([a, b]) => ({ key: `${a}`, label: `${a}–${String(b).slice(2)}`, years: W.years.filter((y) => y >= a && y <= b) }));
      return W.years.map((y) => ({ key: `${y}`, label: `${y}`, years: [y] }));
    }
    function sectorMembers() {
      if (st.slice != null) return [{ key: `s${st.slice}`, label: W.sectors[st.slice], idx: [st.slice] }];
      if (st.sector === 'total') return [{ key: 'tot', label: 'All sectors', idx: [0, 1, 2] }];
      return W.sectors.map((s, i) => ({ key: `s${i}`, label: s, idx: [i] }));
    }
    const diced = (dim, arr) => (st.dice[dim].size ? arr.filter((m) => st.dice[dim].has(m.key)) : arr);
    const value = (g, t, s) => {
      let v = 0;
      for (const c of g.countries) for (const k of s.idx) { const row = c[3][k]; for (const y of t.years) v += row[yi(y)] || 0; }
      return v;
    };

    // ── drawing
    let group = null, unpicks = [];
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mats = {};
    const matFor = (s) => { const k = s.idx.length > 1 ? 'part-think' : SECTOR_COL[s.idx[0]]; return (mats[k] ??= S.mat(k, { roughness: 0.35 })); };
    const hi = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: col('hot'), wireframe: true }));
    hi.visible = false; S.scene.add(hi);

    function draw() {
      unpicks.forEach((u) => u()); unpicks = [];
      if (group) { group.traverse((o) => { if (o.isCSS2DObject) o.element.remove(); }); S.scene.remove(group); }
      group = new THREE.Group(); S.scene.add(group);
      const M = { geo: diced('geo', geoMembers()), time: diced('time', timeMembers()), sector: sectorMembers() };
      const [ax, az, ay] = AXES[st.axes];
      const A = M[ax], B = M[az], C = M[ay];
      const cells = [];
      for (const a of A) for (const b of B) for (const c of C) {
        const pick = { geo: null, time: null, sector: null }; pick[ax] = a; pick[az] = b; pick[ay] = c;
        cells.push({ a, b, c, m: pick, v: value(pick.geo, pick.time, pick.sector) });
      }
      const max = Math.max(...cells.map((x) => x.v), 1e-9);
      const ox = (A.length - 1) / 2, oz = (B.length - 1) / 2;
      cells.forEach((cell) => {
        const ia = A.indexOf(cell.a), ib = B.indexOf(cell.b), ic = C.indexOf(cell.c);
        const size = cell.v > 0 ? 0.18 + 0.8 * Math.cbrt(cell.v / max) : 0.06;
        const mesh = new THREE.Mesh(geo, matFor(cell.m.sector));
        mesh.scale.setScalar(size * SP * 0.9);
        mesh.position.set((ia - ox) * SP, 0.6 + ic * SP, (ib - oz) * SP);
        mesh.castShadow = true;
        group.add(mesh);
        unpicks.push(S.pick(mesh, () => readCell(cell), (on) => { hi.visible = on; if (on) { hi.position.copy(mesh.position); hi.scale.setScalar(SP * 0.98); } }));
      });
      // axis labels
      const lab = (txt, p, cls = 'tagline') => { const l = S.label(txt, cls); l.position.copy(p); group.add(l); };
      const every = (n) => Math.max(1, Math.ceil(n / 8));
      A.forEach((m, i) => { if (i % every(A.length) === 0) lab(esc(m.label), new THREE.Vector3((i - ox) * SP, 0.02, (B.length - oz) * SP + 0.2)); });
      B.forEach((m, i) => { if (i % every(B.length) === 0) lab(esc(m.label), new THREE.Vector3((A.length - ox) * SP + 0.4, 0.02, (i - oz) * SP)); });
      C.forEach((m, i) => lab(esc(m.label), new THREE.Vector3((-1 - ox) * SP - 0.3, 0.6 + i * SP, (-oz) * SP)));
      lab(`<b>${DIM_NAME[ax]} →</b>`, new THREE.Vector3(0, 0.02, (B.length - oz) * SP + 1.1), 'pill');
      lab(`<b>${DIM_NAME[az]} →</b>`, new THREE.Vector3((A.length - ox) * SP + 2.2, 0.02, 0), 'pill');
      lab(`<b>${DIM_NAME[ay]} ↑</b>`, new THREE.Vector3((-1 - ox) * SP - 0.3, 0.9 + C.length * SP, (-oz) * SP), 'pill');
      // frame the cube
      const span = Math.max(A.length, B.length, C.length * 1.3) * SP;
      const dist = Math.max(10, span * 1.35);
      const dir = S.camera.position.clone().sub(S.controls.target).normalize();
      S.controls.target.set(0, 0.6 + (C.length * SP) / 2, 0);
      S.camera.position.copy(S.controls.target).add(dir.multiplyScalar(dist));
      // what we're looking at
      const total = cells.reduce((s, c) => s + c.v, 0);
      $('#what').innerHTML = `${cells.length} cell${cells.length > 1 ? 's' : ''} · total ${money(total)}`;
      if (st.time === 'all' && st.geo === 'region') {
        const best = [...cells].sort((x, y) => y.v - x.v)[0];
        $('#read').innerHTML = `Rolled up over all years. Biggest cell: <b>${esc(best.m.geo.label)}</b> · ${esc(best.m.sector.label)} — ${money(best.v)}.`;
      }
    }

    function readCell(cell) {
      const { geo: g, time: t, sector: s } = cell.m;
      const missing = g.countries.reduce((n, c) => n + s.idx.reduce((m, k) => m + t.years.filter((y) => c[3][k][yi(y)] == null).length, 0), 0);
      $('#read').innerHTML = `<b>${esc(g.label)}</b> · ${esc(t.label)} · ${esc(s.label)}<br>${money(cell.v)} value added${missing ? ` <span class="muted">(${missing} country-years missing)</span>` : ''}`;
      if (g.key === D.focusCountry) $('#read').innerHTML += '<br>🇬🇭 That’s Ghana.';
    }

    // ── controls
    const chip = (grp, v, label) => `<button class="chip-opt" data-${grp}="${v}">${label}</button>`;
    controls.innerHTML = `
      <p class="muted small">${live ? '<span class="live-dot"></span> Live' : 'Offline snapshot'} · ${esc(W.source)} · ${esc(W.unit)}</p>
      <ul class="missions" id="missions"></ul>
      <div class="ctl-group"><span class="slot-l">Geography · roll up / drill down</span><div class="toggle-row">
        ${chip('geo', 'world', 'World')}${chip('geo', 'region', 'Regions')}${chip('geo', 'country', 'Countries in…')}</div>
        <select id="drill" class="search" aria-label="Region to drill into">${regionIds.map((r) => `<option value="${r}">${esc(W.regions[r])}</option>`).join('')}</select></div>
      <div class="ctl-group"><span class="slot-l">Time · roll up / drill down</span><div class="toggle-row">
        ${chip('time', 'all', 'All years')}${chip('time', 'period', '5-year periods')}${chip('time', 'year', 'Single years')}</div></div>
      <div class="ctl-group"><span class="slot-l">Sector</span><div class="toggle-row">
        ${chip('sector', 'total', 'Total')}${chip('sector', 'each', 'By sector')}</div></div>
      <div class="ctl-group"><span class="slot-l">Slice · fix sector to one value</span><div class="toggle-row">
        ${chip('slice', 'off', 'No slice')}${W.sectors.map((s, i) => chip('slice', i, esc(s))).join('')}</div></div>
      <div class="ctl-group"><span class="slot-l">Dice · keep a sub-block</span>
        <div class="toggle-row"><button class="chip-opt" id="diceBtn" aria-pressed="false">Choose members…</button><button class="chip-opt" id="diceClear">Clear dice</button></div>
        <div id="dicePanel" hidden></div></div>
      <button class="btn ghost" id="pivot">⟳ Pivot axes</button>
      <p class="muted small" id="what"></p>
      <div class="readout" id="read">Click any cell to read its value.</div>`;
    const $ = (s) => controls.querySelector(s);
    $('#drill').value = st.drill;

    function sync() {
      controls.querySelectorAll('[data-geo]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.geo === st.geo)));
      controls.querySelectorAll('[data-time]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.time === st.time)));
      controls.querySelectorAll('[data-sector]').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.sector === st.sector)); b.disabled = st.slice != null; });
      controls.querySelectorAll('[data-slice]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.slice === (st.slice == null ? 'off' : String(st.slice)))));
      $('#drill').hidden = st.geo !== 'country';
      $('#diceBtn').setAttribute('aria-pressed', String(st.diceOpen));
      $('#dicePanel').hidden = !st.diceOpen;
      if (st.diceOpen) {
        const g = geoMembers(), t = timeMembers();
        $('#dicePanel').innerHTML = `<span class="slot-l">${DIM_NAME.geo}</span><div class="toggle-row">${g.map((m) => `<button class="chip-opt" data-dg="${m.key}" aria-pressed="${st.dice.geo.has(m.key)}">${esc(m.label)}</button>`).join('')}</div>
          <span class="slot-l">${DIM_NAME.time}</span><div class="toggle-row">${t.length > 12 ? '<span class="muted small">Roll time up to periods to dice it.</span>' : t.map((m) => `<button class="chip-opt" data-dt="${m.key}" aria-pressed="${st.dice.time.has(m.key)}">${esc(m.label)}</button>`).join('')}</div>`;
        $('#dicePanel').querySelectorAll('[data-dg]').forEach((b) => b.addEventListener('click', () => { flip(st.dice.geo, b.dataset.dg); update(); }));
        $('#dicePanel').querySelectorAll('[data-dt]').forEach((b) => b.addEventListener('click', () => { flip(st.dice.time, b.dataset.dt); update(); }));
      }
      // missions
      const now = D.missions.find((m) => !done.has(m.id));
      $('#missions').innerHTML = D.missions.map((m) => `<li class="${done.has(m.id) ? 'done' : m === now ? 'now' : ''}"><span><b>${esc(m.op)}.</b> ${fmt(m.text)}</span></li>`).join('');
    }
    const flip = (set, k) => (set.has(k) ? set.delete(k) : set.add(k));
    function check() {
      const added = [];
      const add = (id) => { if (!done.has(id)) { done.add(id); added.push(id); } };
      if (st.time === 'all' && st.geo === 'region') add('rollup');
      if (st.geo === 'country' && st.drill === D.focusRegion) add('drill');
      if (st.slice === 0) add('slice');
      const ng = st.dice.geo.size, nt = st.dice.time.size;
      if (st.geo === 'region' && st.time === 'period' && ng >= 2 && ng <= 3 && nt >= 2 && nt <= 3) add('dice');
      if (st.pivoted) add('pivot');
      added.forEach((id) => ctx.toast(`✓ ${D.missions.find((m) => m.id === id).op} done`));
      if (added.length && done.size === D.missions.length) ctx.complete('All five OLAP moves done');
    }
    function update() { check(); sync(); draw(); }
    const resetDice = () => { st.dice.geo.clear(); st.dice.time.clear(); };

    controls.querySelectorAll('[data-geo]').forEach((b) => b.addEventListener('click', () => { st.geo = b.dataset.geo; st.dice.geo.clear(); update(); }));
    $('#drill').addEventListener('change', (e) => { st.drill = e.target.value; st.dice.geo.clear(); update(); });
    controls.querySelectorAll('[data-time]').forEach((b) => b.addEventListener('click', () => { st.time = b.dataset.time; st.dice.time.clear(); update(); }));
    controls.querySelectorAll('[data-sector]').forEach((b) => b.addEventListener('click', () => { st.sector = b.dataset.sector; update(); }));
    controls.querySelectorAll('[data-slice]').forEach((b) => b.addEventListener('click', () => { st.slice = b.dataset.slice === 'off' ? null : +b.dataset.slice; update(); }));
    $('#diceBtn').addEventListener('click', () => { st.diceOpen = !st.diceOpen; sync(); });
    $('#diceClear').addEventListener('click', () => { resetDice(); update(); });
    $('#pivot').addEventListener('click', () => { st.axes = (st.axes + 1) % AXES.length; st.pivoted = true; update(); });
    update();
  }
}
