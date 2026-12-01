// Lab 3 — sort receipt columns into a fact table and its dimensions; then snowflake it.
import { createStage, THREE, ease } from '../core/stage3d.js';
import { esc, fmt } from '../ui/format.js';

export function mount({ canvas, controls }, ctx) {
  const { grain, dims, columns } = ctx.data;
  const S = createStage(canvas, { camera: [0, 8.5, 11], target: [0, 0.6, 0.3], minDistance: 7, fitAspect: 1.9 });
  S.ground(40);

  const spots = { fact: new THREE.Vector3(0, 0, 0.4) };
  const corners = [[-4.2, -1.6], [4.2, -1.6], [-4.2, 2.6], [4.2, 2.6]];
  dims.forEach((d, i) => { spots[d.id] = new THREE.Vector3(corners[i][0], 0, corners[i][1]); });
  const colorOf = (id) => (id === 'fact' ? 'hot' : dims.find((d) => d.id === id).color);
  const nameOf = (id) => (id === 'fact' ? 'Sales fact' : dims.find((d) => d.id === id).name);

  // table bases + links
  const bases = {};
  Object.entries(spots).forEach(([id, p]) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(id === 'fact' ? 2.4 : 2, 0.3, 1.3), S.mat(colorOf(id)));
    base.position.copy(p).setY(0.15); base.castShadow = true; S.scene.add(base);
    const l = S.label('', 'pill list');
    l.position.copy(p).setY(-0.05).add(new THREE.Vector3(0, 0, 0.95)); S.scene.add(l);
    bases[id] = { p, n: 0, l };
    if (id !== 'fact') link(spots.fact, p, 'line');
  });
  function link(a, b, c) {
    const d = b.clone().sub(a); const len = d.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, len, 8), S.mat(c));
    m.position.copy(a).add(b).multiplyScalar(0.5).setY(0.15);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    S.scene.add(m); return m;
  }

  // slabs
  const slabGeo = new THREE.BoxGeometry(1.7, 0.26, 1.05);
  const placed = [];
  function addSlab(c, to) {
    const b = bases[to];
    const m = new THREE.Mesh(slabGeo, S.mat(colorOf(to), { roughness: 0.4 }));
    m.castShadow = true;
    const target = b.p.clone().setY(0.45 + b.n * 0.3); b.n++;
    m.position.set(0, 5, 2); S.scene.add(m);
    S.tween(600, (k) => { m.position.lerpVectors(new THREE.Vector3(0, 5, 2), target, k); m.position.y += Math.sin(k * Math.PI) * 1.2; }, ease.inOut);
    placed.push({ c, m, to, home: target });
    relabel();
  }
  function relabel() {
    Object.entries(bases).forEach(([id, b]) => {
      const cols = placed.filter((pl) => pl.to === id && !(snow && pl.c.snow)).map((pl) => `<i>${esc(pl.c.name)}</i>`).join('');
      b.l.element.innerHTML = `<b>${esc(nameOf(id))}</b><small>${id === 'fact' ? 'measures + keys' : 'dimension'}</small>${cols}`;
    });
  }

  // snowflake
  let snow = false; const snowBits = [];
  function setSnow(v) {
    snow = v;
    snowBits.forEach((o) => { if (o.isCSS2DObject) o.element.remove(); S.scene.remove(o); }); snowBits.length = 0;
    const subs = {};
    placed.forEach((pl) => {
      const goSub = snow && pl.c.snow;
      let target = pl.home;
      if (goSub) {
        const parent = bases[pl.to].p;
        const key = pl.c.snow;
        if (!subs[key]) {
          const nth = Object.values(subs).filter((x) => x.parent === pl.to).length;
          const out = parent.clone().add(new THREE.Vector3(Math.sign(parent.x) * 3.4, 0, (nth ? 2.2 : 0) * Math.sign(parent.z) - 0.3));
          subs[key] = { p: out, n: 0, parent: pl.to };
          const base = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.3, 1.2), S.mat(colorOf(pl.to), { transparent: true, opacity: 0.6 }));
          base.position.copy(out).setY(0.15); S.scene.add(base); snowBits.push(base);
          const l = S.label(`<b>${esc(key)}</b><small>sub-dimension</small>${placed.filter((x) => x.c.snow === key).map((x) => `<i>${esc(x.c.name)}</i>`).join('')}`, 'pill list'); l.position.copy(out).add(new THREE.Vector3(0, -0.05, 0.9)); S.scene.add(l); snowBits.push(l);
          snowBits.push(link(parent, out, colorOf(pl.to)));
        }
        target = subs[key].p.clone().setY(0.45 + subs[key].n * 0.3); subs[key].n++;
      }
      const from = pl.m.position.clone();
      S.tween(700, (k) => pl.m.position.lerpVectors(from, target, k), ease.inOut);
    });
    relabel();
    $('#snowNote').innerHTML = snow
      ? 'Snowflake: <b>Brand</b>, <b>Category</b> and <b>Region</b> now live in their own sub-tables. Less repetition, but a query by region needs one extra join.'
      : 'Star: every describer sits in one wide dimension table — simple and fast to query.';
    controls.querySelectorAll('[data-shape]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.shape === 'snow') === snow)));
  }

  let i = 0;
  controls.innerHTML = `
    <div class="readout"><b>Grain:</b> ${esc(grain)}</div>
    <div class="dots" id="dots">${columns.map(() => '<span></span>').join('')}</div>
    <div class="qcard"><span class="qcard-n" id="qn"></span><p id="qt"></p></div>
    <div class="door-btns">
      <button class="btn chip" style="--c:var(--hot)" data-to="fact">Fact · measure</button>
      ${dims.map((d) => `<button class="btn chip" style="--c:var(--${d.color})" data-to="${d.id}">${esc(d.name)}</button>`).join('')}
    </div>
    <div class="feedback" id="fb" aria-live="polite"></div>
    <div class="ctl-group" id="shape" hidden><span class="slot-l">Schema shape</span>
      <div class="toggle-row"><button class="chip-opt" data-shape="star" aria-pressed="true">Star</button><button class="chip-opt" data-shape="snow" aria-pressed="false">Snowflake</button></div>
      <p class="muted small" id="snowNote"></p></div>`;
  const $ = (s) => controls.querySelector(s);
  const misses = [];
  function show() {
    const done = i >= columns.length;
    $('#qn').textContent = done ? 'Schema complete' : `Column ${i + 1} of ${columns.length} · from the receipt`;
    $('#qt').innerHTML = done ? 'All columns placed. Now flip between star and snowflake.' : esc(columns[i].name);
    controls.querySelectorAll('[data-to]').forEach((b) => { b.disabled = done; });
    $('#dots').innerHTML = columns.map((_, k) => `<span class="${k === i && !done ? 'cur' : k < i ? (misses[k] ? 'no' : 'ok') : ''}"></span>`).join('');
    $('#shape').hidden = !done;
  }
  controls.querySelectorAll('[data-to]').forEach((b) => b.addEventListener('click', () => {
    if (i >= columns.length) return;
    const c = columns[i];
    if (b.dataset.to === c.a) {
      addSlab(c, c.a);
      $('#fb').innerHTML = `<div class="fb ok"><b>${esc(nameOf(c.a))}.</b> ${fmt(c.why)}</div>`;
      i++; show();
      if (i >= columns.length) { ctx.complete('Star schema built'); setSnow(false); }
    } else {
      misses[i] = true;
      $('#fb').innerHTML = `<div class="fb no"><b>Not quite.</b> ${c.a === 'fact' ? 'Can you add this number up across receipts? Then it is a measure.' : b.dataset.to === 'fact' ? 'You wouldn’t add this up — you’d group or filter by it. Which thing does it describe?' : `It describes something else. Ask: is it about <i>what</i>, <i>where</i>, <i>when</i> or <i>who</i>?`}</div>`;
    }
  }));
  controls.querySelectorAll('[data-shape]').forEach((b) => b.addEventListener('click', () => setSnow(b.dataset.shape === 'snow')));
  relabel(); show();
  return S;
}
