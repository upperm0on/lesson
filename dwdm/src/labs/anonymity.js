// Lab 13 — k-anonymity & ℓ-diversity (2D). The released table is drawn grouped into crowds of rows
// that look identical; generalise quasi-identifiers until the attacker can't single Ama out.
import { createSvgStage, ease } from '../core/stage2d.js';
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
  const S = createSvgStage(canvas, { width: 800, height: 560 });
  const col = (t) => S.color(t);
  const TX = 150, CW = [130, 150, 90, 140], RH = 28, GAP = 12;
  const xs = CW.reduce((a, w) => [...a, a[a.length - 1] + w], [0]).map((v) => TX + v);
  ['Age', 'Place', 'Gender', 'Diagnosis (secret)'].forEach((h, i) => S.el('text', { x: xs[i] + 10, y: 26, style: `font-size:13px;font-weight:600;fill:${col(i === 3 ? 'bad' : 'ink')}`, text: h }, S.svg));
  S.el('text', { x: TX + 255, y: 548, 'text-anchor': 'middle', style: `font-size:12px;fill:${col('muted')}`, text: 'Released table. Rows that look identical form a crowd; k = crowd size, ℓ = different secrets inside it.' }, S.svg);
  const groupG = S.group(), rowG = S.group();
  const rows = records.map((r) => {
    const g = S.el('g', {}, rowG);
    S.el('rect', { x: TX, y: 0, width: xs[4] - TX, height: RH - 4, rx: 5, style: `fill:${col('surface')};stroke:${col('line')}` }, g);
    const cells = [0, 1, 2].map((i) => S.el('text', { x: xs[i] + 10, y: 17, style: 'font-size:12.5px', text: '' }, g));
    S.el('rect', { x: xs[3] + 8, y: 4, width: CW[3] - 16, height: RH - 12, rx: 8, style: `fill:${col(DX_COLS[r.dx] || 'muted')};fill-opacity:.2` }, g);
    S.el('text', { x: xs[3] + 16, y: 17, style: `font-size:12px;font-weight:600;fill:${col(DX_COLS[r.dx] || 'muted')}`, text: r.dx }, g);
    return { r, g, cells, y: 40 + records.indexOf(r) * RH };
  });
  const lv = { age: 0, place: 0, gender: 0 };
  let stats = {};

  async function layout() {
    S.clear(groupG);
    const groups = new Map();
    rows.forEach((c) => { const g = generalise(c.r, lv, regions); c.gen = g; if (!groups.has(g.key)) groups.set(g.key, []); groups.get(g.key).push(c); });
    const target = generalise({ age: attacker.age, town: attacker.town, gender: attacker.gender }, lv, regions).key;
    const gapNow = groups.size > 9 ? 4 : GAP;
    let y = 40;
    const moves = [];
    [...groups.entries()].forEach(([k, list]) => {
      const top = y, dxs = new Set(list.map((c) => c.r.dx)), isT = k === target;
      list.forEach((c) => { moves.push([c, c.y, y]); c.y = y; c.cells.forEach((t, i) => { t.textContent = [c.gen.age, c.gen.place, c.gen.gender][i]; }); y += RH; });
      const h = y - top - 4;
      S.el('path', { d: `M${TX - 10},${top + 2} h-6 v${h - 4} h6`, style: `fill:none;stroke:${col(isT ? 'hot' : 'muted')};stroke-width:${isT ? 2.5 : 1.5}` }, groupG);
      const bad = list.length < targetK || dxs.size < targetL;
      S.el('text', { x: TX - 22, y: top + h / 2 + 4, 'text-anchor': 'end', style: `font-size:12px;font-weight:600;fill:${col(bad ? 'bad' : 'good')}`, text: `k=${list.length} ℓ=${dxs.size}` }, groupG);
      if (isT) S.el('rect', { x: TX - 3, y: top - 3, width: xs[4] - TX + 6, height: h + 6, rx: 7, style: `fill:none;stroke:${col('hot')};stroke-width:2.5` }, groupG);
      if (isT) S.el('text', { x: xs[4] + 10, y: top + 16, style: `font-size:12px;font-weight:600;fill:${col('hot')}`, text: '← Ama could be' }, groupG);
      if (isT) S.el('text', { x: xs[4] + 10, y: top + 32, style: `font-size:12px;font-weight:600;fill:${col('hot')}`, text: list.length === 1 ? 'only this row' : `any of these ${list.length}` }, groupG);
      y += gapNow;
    });
    S.tween(500, (t) => moves.forEach(([c, a, b]) => c.g.setAttribute('transform', `translate(0,${a + (b - a) * t})`)), ease.inOut);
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
  rows.forEach((c) => c.g.setAttribute('transform', `translate(0,${c.y})`));
  layout();
  return S;
}
