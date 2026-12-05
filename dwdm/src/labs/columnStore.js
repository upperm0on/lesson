// Lab 5 — Rows vs columns on disk (2D). The same 72 values are packed into six disk pages,
// either row by row or column by column. Run a query and count the pages it has to read.
import { createSvgStage, ease } from '../core/stage2d.js';
import { esc, fmt } from '../ui/format.js';

const COL_COLORS = ['muted', 'part-listen', 'part-think', 'part-find', 'part-share', 'part-test'];
const PRODUCTS = ['Rice', 'Milo', 'Sugar', 'Bread'];

/** Pure: which pages and how many values a query reads. */
export function cost(D, st, q) {
  const N = D.regions.length, C = D.cols.length;
  const needCols = q.cols === 'all' ? D.cols.map((_, i) => i) : q.cols.map((c) => D.cols.indexOf(c));
  const needRows = q.rows === 'all' ? D.regions.map((_, i) => i) : q.rows;
  if (q.id === 'agg' && st.mv) return { pages: new Set(['mv']), values: 8 };
  const pages = new Set();
  for (let r = 0; r < N; r++) for (let c = 0; c < C; c++) if (needRows.includes(r) && needCols.includes(c)) pages.add(st.layout === 'row' ? Math.floor(r / 2) : c);
  const runs = D.regions.filter((v, i) => i === 0 || D.regions[i - 1] !== v).length;
  const perPage = (p) => (st.layout === 'col' && st.compress && D.cols[p] === 'Region' ? runs : 12);
  return { pages, values: [...pages].reduce((s, p) => s + perPage(p), 0) };
}

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const { cols, regions, queries } = D;
  const N = regions.length, C = cols.length;
  const S = createSvgStage(canvas, { width: 800, height: 560 });
  const col = (t) => S.color(t);
  const value = (r, c) => [String(1001 + r), `Apr ${3 + Math.floor(r / 4)}`, regions[r], PRODUCTS[r % 4], String(1 + (r % 4)), `GH₵ ${40 + ((r * 37) % 90)}`][c];
  const PW = 120, PX = (p) => 15 + p * 130, PY = 70, LH = 25;

  const pageG = S.group(), valG = S.group(), mvG = S.group();
  const pages = Array.from({ length: 6 }, (_, p) => {
    const g = S.el('g', {}, pageG);
    const rect = S.el('rect', { x: PX(p), y: PY, width: PW, height: 12 * LH + 40, rx: 10, style: `fill:${col('surface')};stroke:${col('line')};stroke-width:1.5` }, g);
    const title = S.el('text', { x: PX(p) + PW / 2, y: PY + 22, 'text-anchor': 'middle', style: 'font-size:12px;font-weight:600', text: '' }, g);
    const badge = S.el('text', { x: PX(p) + PW / 2, y: PY - 10, 'text-anchor': 'middle', style: `font-size:12px;font-weight:600;fill:${col('hot')};opacity:0`, text: 'READ' }, g);
    return { rect, title, badge };
  });
  S.el('text', { x: 400, y: 30, 'text-anchor': 'middle', style: `font-size:13px;fill:${col('muted')}`, text: 'Disk pages: each holds 12 values. Reading a page costs the same however many of its values you need.' }, S.svg);

  // one node per value; it slides between pages when the layout changes
  const vals = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < C; c++) {
    const g = S.el('g', {}, valG);
    S.el('rect', { x: 0, y: -15, width: PW - 16, height: 21, rx: 4, style: `fill:${col(COL_COLORS[c])};fill-opacity:.16` }, g);
    S.el('rect', { x: 0, y: -15, width: 4, height: 21, rx: 2, style: `fill:${col(COL_COLORS[c])}` }, g);
    S.el('text', { x: 10, y: 0, style: `font-size:11px;fill:${col('ink-2')}`, text: value(r, c) }, g);
    vals.push({ r, c, g, x: 0, y: 0, o: 1 });
  }
  const runLabels = S.group();

  const st = { layout: 'row', compress: false, mv: false };
  const target = (v) => {
    if (st.layout === 'row') { const p = Math.floor(v.r / 2), k = (v.r % 2) * C + v.c; return { x: PX(p) + 8, y: PY + 50 + k * LH, o: 1 }; }
    let k = v.r;
    if (st.compress && cols[v.c] === 'Region') {
      const firsts = regions.map((x, i) => (i === 0 || regions[i - 1] !== x ? i : -1)).filter((i) => i >= 0);
      const head = firsts.filter((i) => i <= v.r).at(-1);
      k = firsts.indexOf(head);
      return { x: PX(v.c) + 8, y: PY + 50 + k * LH, o: head === v.r ? 1 : 0 };
    }
    return { x: PX(v.c) + 8, y: PY + 50 + k * LH, o: 1 };
  };
  let busy = false;
  const layout = async () => {
    busy = true;
    S.clear(runLabels);
    pages.forEach((pg, p) => { pg.title.textContent = st.layout === 'row' ? `page ${p + 1}: rows ${p * 2 + 1}–${p * 2 + 2}` : `page ${p + 1}: ${cols[p]}`; });
    const from = vals.map((v) => ({ x: v.x, y: v.y, o: v.o })), to = vals.map(target);
    await S.tween(700, (k) => vals.forEach((v, i) => {
      v.x = from[i].x + (to[i].x - from[i].x) * k; v.y = from[i].y + (to[i].y - from[i].y) * k; v.o = from[i].o + (to[i].o - from[i].o) * k;
      v.g.setAttribute('transform', `translate(${v.x},${v.y})`); v.g.style.opacity = v.o;
    }), ease.inOut);
    if (st.layout === 'col' && st.compress) {
      const p = cols.indexOf('Region');
      const firsts = regions.map((x, i) => (i === 0 || regions[i - 1] !== x ? i : -1)).filter((i) => i >= 0);
      firsts.forEach((f, k) => { let n = 0; for (let i = f; i < N && regions[i] === regions[f]; i++) n++; S.el('text', { x: PX(p) + PW - 10, y: PY + 50 + k * LH, 'text-anchor': 'end', style: `font-size:11px;font-weight:600;fill:${col('part-think')}`, text: `×${n}` }, runLabels); });
    }
    drawMv(); light(null);
    busy = false;
  };
  const drawMv = () => {
    S.clear(mvG);
    if (!st.mv) return;
    const totals = {}; regions.forEach((r, i) => { totals[r] = (totals[r] || 0) + 40 + ((i * 37) % 90); });
    const y0 = PY + 12 * LH + 60;
    S.el('rect', { x: 250, y: y0, width: 300, height: 96, rx: 10, style: `fill:${col('bg-2')};stroke:${col('part-test')};stroke-width:1.5`, 'data-mv': '1' }, mvG);
    S.el('text', { x: 262, y: y0 + 20, style: 'font-size:12px;font-weight:600', text: 'Materialised view: total amount by region' }, mvG);
    Object.entries(totals).forEach(([r, t], i) => S.el('text', { x: 262 + (i % 2) * 140, y: y0 + 46 + Math.floor(i / 2) * 22, style: `font-size:12px;fill:${col('ink-2')}`, text: `${r}: GH₵ ${t}` }, mvG));
  };
  const light = (set) => {
    pages.forEach((pg, p) => {
      const on = set && set.has(p);
      pg.rect.style.stroke = col(on ? 'hot' : 'line'); pg.rect.style.strokeWidth = on ? 3 : 1.5; pg.badge.style.opacity = on ? 1 : 0;
      pg.rect.style.fill = set && !on ? col('bg-2') : col('surface');
    });
    const mvRect = mvG.querySelector('[data-mv]'); if (mvRect) mvRect.style.strokeWidth = set && set.has('mv') ? 4 : 1.5;
  };

  controls.innerHTML = `
    <div class="ctl-group"><span class="slot-l">Storage layout</span><div class="toggle-row">
      <button class="chip-opt" data-l="row">Row store</button><button class="chip-opt" data-l="col">Column store</button></div></div>
    <div class="ctl-group"><span class="slot-l">Run a query</span>
      ${queries.map((q) => `<button class="btn chip" data-q="${q.id}"><b>${esc(q.label)}</b></button>`).join('')}</div>
    <div class="stats"><div class="stat"><span>Pages read</span><b id="pg">–</b></div><div class="stat"><span>Values read</span><b id="vr">–</b></div></div>
    <table class="mini" id="score"><tr><th></th><th>Row store</th><th>Column store</th></tr>${queries.map((q) => `<tr><th>${esc(q.label)}</th><td data-cell="${q.id}-row">·</td><td data-cell="${q.id}-col">·</td></tr>`).join('')}</table>
    <div class="ctl-group" id="extras" hidden><span class="slot-l">Now speed it up further</span><div class="toggle-row">
      <button class="chip-opt" id="cmp">Compress Region (run-length)</button><button class="chip-opt" id="mvb">Add a materialised view</button></div></div>
    <div class="readout" id="read">This is a <b>row store</b>: each page holds two whole sales. Run a query.</div>`;
  const $ = (s) => controls.querySelector(s);
  const runs = new Set();
  const sync = () => {
    controls.querySelectorAll('[data-l]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.l === st.layout)));
    $('#cmp').setAttribute('aria-pressed', String(st.compress)); $('#cmp').disabled = st.layout !== 'col';
    $('#mvb').setAttribute('aria-pressed', String(st.mv));
    $('#extras').hidden = !['agg-row', 'agg-col', 'one-row', 'one-col'].every((k) => runs.has(k));
  };
  controls.querySelectorAll('[data-l]').forEach((b) => b.addEventListener('click', () => { if (busy) return; st.layout = b.dataset.l; if (st.layout === 'row') st.compress = false; sync(); layout(); $('#read').innerHTML = st.layout === 'row' ? 'Row store: each page holds two whole sales.' : 'Column store: each page holds one column for all twelve sales. Same values, new arrangement.'; }));
  $('#cmp').addEventListener('click', () => { if (busy) return; st.compress = !st.compress; if (st.compress) runs.add('compress'); sync(); layout(); $('#read').innerHTML = fmt(st.compress ? 'The Region column is sorted, so **Ashanti ×4, Greater Accra ×4, Northern ×2, Volta ×2** fits in 4 entries instead of 12.' : 'Compression off.'); goal(); });
  $('#mvb').addEventListener('click', () => { if (busy) return; st.mv = !st.mv; sync(); drawMv(); light(null); $('#read').innerHTML = fmt(st.mv ? 'A summary table, refreshed every night. Run **Total amount by region** again.' : 'View removed.'); });

  controls.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => {
    if (busy) return;
    const q = queries.find((x) => x.id === b.dataset.q);
    const res = cost(D, st, q);
    light(res.pages);
    const useMv = res.pages.has('mv');
    $('#pg').textContent = res.pages.size; $('#vr').textContent = res.values;
    if (!useMv) { $(`[data-cell="${q.id}-${st.layout}"]`).textContent = `${res.pages.size} page${res.pages.size > 1 ? 's' : ''}`; runs.add(`${q.id}-${st.layout}`); } else runs.add('mv');
    const why = useMv ? 'Answered from the materialised view: **one small page, 8 values**. The big table was not touched.'
      : st.layout === 'row' ? (q.id === 'agg' ? 'Every page holds whole rows, so **all 6 pages** are read, including Order, Date, Product and Qty that the query never uses.' : 'The whole order sits together on **one page**. This is why the till uses a row store.')
        : (q.id === 'agg' ? `Only the **Region** and **Amount** pages are read.${st.compress ? ' And Region is compressed to 4 entries.' : ''}` : 'One sale is spread across **every column page**: all 6 must be opened to rebuild it.');
    $('#read').innerHTML = `<code>${esc(q.sql)}</code><br>${fmt(why)}`;
    sync(); goal();
  }));
  function goal() {
    if (['agg-row', 'agg-col', 'one-row', 'one-col', 'compress', 'mv'].every((n) => runs.has(n))) ctx.complete('Rows vs columns, compression and views explored');
  }
  sync(); layout();
  return S;
}
