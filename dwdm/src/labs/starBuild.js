// Lab 3 — Build the star (2D schema diagram). Send each receipt column to the fact table or a
// dimension; the schema drawing fills in. Then flip to a snowflake and count the joins.
import { createSvgStage } from '../core/stage2d.js';
import { esc, fmt } from '../ui/format.js';

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const S = createSvgStage(canvas, { width: 800, height: 560 });
  const col = (t) => S.color(t);
  const W = 176, H = 112;
  const tables = {
    fact: { name: 'Sales (fact)', x: 400, y: 330, color: 'part-think', items: [] },
    product: { x: 400, y: 176 }, store: { x: 640, y: 330 }, date: { x: 400, y: 484 }, customer: { x: 160, y: 330 },
  };
  D.dims.forEach((d) => Object.assign(tables[d.id], { name: d.name, color: d.color, items: [] }));
  const subs = {}; // snowflake sub-dimensions, keyed by column name
  const subPos = { Category: [640, 176], Brand: [160, 176], Region: [640, 484] };

  const linkG = S.group(), boxG = S.group();
  let shape = 'star', placed = 0, current = 0;

  const header = S.group();
  S.el('rect', { x: 20, y: 14, width: 760, height: 66, rx: 12, style: `fill:${col('paper')};stroke:${col('line')}` }, header);
  S.el('text', { x: 36, y: 38, style: `font-size:12px;fill:${col('muted')}`, text: `Grain: ${D.grain}` }, header);
  const curText = S.el('text', { x: 36, y: 66, style: 'font-size:20px;font-weight:600', text: '' }, header);
  const hint = S.el('text', { x: 764, y: 66, 'text-anchor': 'end', style: `font-size:13px;fill:${col('muted')}`, text: 'click the table it belongs in ↓' }, header);

  const draw = () => {
    S.clear(linkG); S.clear(boxG);
    const F = tables.fact;
    const all = Object.entries(tables).filter(([id]) => id !== 'fact');
    all.forEach(([, t]) => S.el('line', { x1: F.x, y1: F.y, x2: t.x, y2: t.y, style: `stroke:${col('muted')};stroke-width:1.5` }, linkG));
    if (shape === 'snow') Object.values(subs).forEach((s) => S.el('line', { x1: s.from.x, y1: s.from.y, x2: s.x, y2: s.y, style: `stroke:${col('muted')};stroke-width:1.5;stroke-dasharray:5 3` }, linkG));
    const boxes = Object.entries(tables).map(([id, t]) => ({ id, ...t, items: shape === 'snow' ? t.items.filter((n) => !subs[n]) : t.items }));
    if (shape === 'snow') Object.entries(subs).forEach(([n, s]) => boxes.push({ id: `sub-${n}`, name: n, x: s.x, y: s.y, color: s.color, items: [n.toLowerCase() + ' name'], sub: true }));
    boxes.forEach((b) => {
      const g = S.el('g', { 'data-table': b.id }, boxG);
      S.el('rect', { x: b.x - W / 2, y: b.y - H / 2, width: W, height: H, rx: 10, style: `fill:${col(b.id === 'fact' ? 'bg-2' : 'surface')};stroke:${col(b.color)};stroke-width:${b.id === 'fact' ? 2.5 : 1.8}` }, g);
      S.el('rect', { x: b.x - W / 2, y: b.y - H / 2, width: W, height: 24, rx: 10, style: `fill:${col(b.color)};fill-opacity:.18` }, g);
      S.el('text', { x: b.x, y: b.y - H / 2 + 17, 'text-anchor': 'middle', style: 'font-size:13px;font-weight:600', text: b.name }, g);
      b.items.slice(0, 5).forEach((n, i) => S.el('text', { x: b.x - W / 2 + 10, y: b.y - H / 2 + 42 + i * 16, style: `font-size:12px;fill:${col('ink-2')}`, text: n }, g));
      if (b.items.length > 5) S.el('text', { x: b.x + W / 2 - 8, y: b.y + H / 2 - 8, 'text-anchor': 'end', style: `font-size:11px;fill:${col('muted')}`, text: `+${b.items.length - 5}` }, g);
      if (!b.sub && current < D.columns.length) S.pick(g, () => place(b.id));
      b.el = g;
    });
    curText.textContent = current < D.columns.length ? `“${D.columns[current].name}”` : 'All 12 columns placed';
    hint.textContent = current < D.columns.length ? `column ${current + 1} of ${D.columns.length} · click the table it belongs in ↓` : shape === 'star' ? 'now switch to a snowflake →' : `${4 + Object.keys(subs).length} joins to reach every describer`;
  };

  controls.innerHTML = `
    <div class="ctl-group"><span class="slot-l">Send this column to…</span>
      <div class="toggle-row" id="to">${[['fact', 'Fact table'], ...D.dims.map((d) => [d.id, d.name])].map(([id, l]) => `<button class="btn chip" data-to="${id}">${esc(l)}</button>`).join('')}</div></div>
    <div class="ctl-group" id="shapeRow" hidden><span class="slot-l">Shape</span>
      <div class="seg" role="group"><button data-shape="star" aria-pressed="true">Star</button><button data-shape="snow" aria-pressed="false">Snowflake</button></div></div>
    <div class="readout" id="fb">Is <b>${esc(D.columns[0].name)}</b> a number you add up (fact), or a word you group by (which dimension)?</div>`;
  const $ = (s) => controls.querySelector(s);
  controls.querySelectorAll('[data-to]').forEach((b) => b.addEventListener('click', () => place(b.dataset.to)));

  function place(to) {
    if (current >= D.columns.length) return;
    const c = D.columns[current];
    if (to !== c.a) {
      const wrongWhy = to === 'fact' ? 'You can’t add it up: it describes the sale.' : c.a === 'fact' ? 'It’s a number you add up, so it belongs in the fact table.' : `It describes the ${c.a}, not the ${to}.`;
      $('#fb').innerHTML = `<div class="fb no"><b>Not quite.</b> ${fmt(wrongWhy)}</div>`;
      const box = boxG.querySelector(`[data-table="${to}"] rect`);
      if (box) { box.style.stroke = col('bad'); setTimeout(() => draw(), 500); }
      return;
    }
    tables[to].items.push(c.name);
    if (c.snow) subs[c.name] = { x: subPos[c.snow][0], y: subPos[c.snow][1], from: tables[to], color: tables[to].color };
    current++; placed++;
    $('#fb').innerHTML = `<div class="fb ok"><b>Yes.</b> ${fmt(c.why)}</div>` + (current < D.columns.length ? `<p class="muted small" style="margin-top:8px">Next: <b>${esc(D.columns[current].name)}</b></p>` : '');
    if (current === D.columns.length) {
      $('#to').querySelectorAll('button').forEach((b) => (b.disabled = true));
      $('#shapeRow').hidden = false;
      $('#fb').innerHTML += `<div class="fb ok" style="margin-top:8px"><b>Star complete.</b> 3 measures in the middle, 9 describers around them, every one a single join away. Now try <b>Snowflake</b>.</div>`;
    }
    draw();
  }
  controls.querySelectorAll('[data-shape]').forEach((b) => b.addEventListener('click', () => {
    shape = b.dataset.shape;
    controls.querySelectorAll('[data-shape]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    draw();
    if (shape === 'snow') {
      $('#fb').innerHTML = fmt('**Snowflake:** Category, Brand and Region moved into their own tables. Each value is stored once (no repeats), but a report by region now needs **two joins** instead of one. Kimball’s advice: prefer the star unless you have a strong reason.');
      ctx.complete('Star built, snowflake compared');
    } else $('#fb').innerHTML = fmt('**Star:** fewer tables, more repetition, simpler and faster queries.');
  }));
  draw();
  return S;
}
