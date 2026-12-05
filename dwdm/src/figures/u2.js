// Unit 2 drawings: OLAP cube, fast storage, lakes & lakehouses.
import { svg, box, arrow, text, rect, dot, path, grid, line, c } from './kit.js';
import { WB_SNAPSHOT } from '../data/worldbank-snapshot.js';

// ── Module 4 ─────────────────────────────────────────────
/** Isometric cube of cells, drawn back-to-front. o: { hiCell, slice, dice, color } */
const cubeSvg = (ox, oy, n, s, o) => {
  // draw back-to-front so nearer faces cover farther ones
  const parts = [];
  const P = (x, y, z) => [ox + (x - z) * s * 0.87, oy + (x + z) * s * 0.5 - y * s];
  const face = (pts, fill, op) => path(`M${pts.map((p) => p.join(',')).join(' L')} Z`, { fill, stroke: 'surface', width: 1.2, op });
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let z = 0; z < n; z++) {
    const on = (o.slice == null || y === o.slice) && (!o.dice || (x < o.dice[0] && z < o.dice[1]));
    const hi = o.hiCell && o.hiCell.join() === [x, y, z].join();
    if (!(x === n - 1 || z === n - 1 || y === n - 1) && !o.solidSlice) continue;
    const fill = hi ? 'hot' : on ? (o.color || 'part-find') : 'line', op = on || hi ? 0.85 : 0.45;
    if (y === n - 1 || (o.solidSlice && y === o.slice)) parts.push(face([P(x, y + 1, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], fill, op));
    if (x === n - 1) parts.push(face([P(x + 1, y, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x + 1, y, z + 1)], fill, op * 0.8));
    if (z === n - 1) parts.push(face([P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], fill, op * 0.65));
  }
  return parts;
};

/** One cell = one combination of region, period and sector. */
export const cubeCell = () => svg(300, 210, [
  ...cubeSvg(130, 78, 3, 28, { hiCell: [2, 1, 2] }),
  text(70, 196, 'region', { fill: 'muted', size: 13 }), text(196, 196, 'period', { fill: 'muted', size: 13 }), text(30, 100, 'sector', { fill: 'muted', size: 13 }),
  arrow(250, 66, 172, 118, { stroke: 'hot' }),
  text(292, 56, 'one number', { anchor: 'end', size: 13, weight: 600, fill: 'hot' }),
]);

/** Geography hierarchy: countries roll up into regions, regions into the world. */
export const geoHierarchy = () => svg(300, 200, [
  box(110, 10, 80, 32, { label: 'World', stroke: 'part-find' }),
  ...[['Sub-Saharan Africa', 70], ['Europe', 230]].map(([r, x]) => [line(150, 42, x, 74), box(x - 62, 74, 124, 32, { label: r, weight: 400 })]).flat(),
  ...[['Ghana', 20], ['Nigeria', 70], ['Kenya', 120]].map(([n, x]) => [line(70, 106, x + 22, 140), box(x, 140, 46, 28, { label: n, weight: 400, r: 6 })]).flat(),
  text(150, 192, 'roll up ↑   drill down ↓', { size: 13, fill: 'muted' }),
]);

/** The five OLAP moves as small before → after pictures. */
export const fiveMoves = () => svg(640, 180, [
  ...[
    ['Roll-up', 'fewer, bigger groups', [[0, 0, 4, 1], [0, 1, 4, 1]], [[0, 0, 1, 2]]],
    ['Drill-down', 'more, smaller groups', [[0, 0, 1, 2]], [[0, 0, 4, 1], [0, 1, 4, 1]]],
    ['Slice', 'fix one dimension', null, null],
    ['Dice', 'keep a sub-cube', null, null],
    ['Pivot', 'swap the axes', null, null],
  ].map(([name, sub], i) => {
    const x = 12 + i * 126;
    const parts = [box(x, 10, 116, 150, { fill: 'surface' }), text(x + 58, 32, name, { weight: 600, size: 14 }), text(x + 58, 150, sub, { size: 11, fill: 'muted' })];
    const g = (gx, gy, cols, rows, fill = 'part-find', hi = null) => Array.from({ length: cols * rows }, (_, k) => rect(gx + (k % cols) * 14, gy + Math.floor(k / cols) * 14, 12, 12, { fill: hi && hi(k % cols, Math.floor(k / cols)) ? 'hot' : fill, op: hi && !hi(k % cols, Math.floor(k / cols)) ? 0.25 : 0.7, r: 2 }));
    if (i === 0) parts.push(...g(x + 14, 50, 4, 4), arrow(x + 74, 78, x + 84, 78), ...g(x + 88, 64, 1, 2));
    if (i === 1) parts.push(...g(x + 14, 64, 1, 2), arrow(x + 32, 78, x + 44, 78), ...g(x + 50, 50, 4, 4));
    if (i === 2) parts.push(...g(x + 30, 50, 4, 4, 'part-find', (cx, cy) => cy === 1));
    if (i === 3) parts.push(...g(x + 30, 50, 4, 4, 'part-find', (cx, cy) => cx > 0 && cx < 3 && cy < 2));
    if (i === 4) parts.push(...g(x + 14, 58, 4, 2), arrow(x + 72, 72, x + 84, 72), ...g(x + 88, 50, 2, 4));
    return parts;
  }).flat(),
]);

/** GROUP BY ROLLUP(region, country): detail rows, subtotals, grand total. */
export const rollupTable = () => svg(640, 200, [
  grid(20, 14, [['region', 'country', 'value added'], ['Sub-Saharan Africa', 'Ghana', '76'], ['Sub-Saharan Africa', 'Kenya', '107'], ['Sub-Saharan Africa', '(all)', '1,812'], ['South Asia', '(all)', '3,870'], ['(all)', '(all)', '102,450']],
    { colW: [170, 110, 110], hi: { '3,1': 'bg-2', '3,2': 'bg-2', '4,1': 'bg-2', '4,2': 'bg-2', '5,0': 'mark', '5,1': 'mark', '5,2': 'mark' } }),
  text(420, 40, 'detail rows', { anchor: 'start', size: 13, fill: 'muted' }),
  text(420, 112, 'subtotals per region', { anchor: 'start', size: 13, fill: 'muted' }),
  text(420, 160, 'grand total', { anchor: 'start', size: 13, fill: 'muted' }),
  text(20, 190, 'illustrative numbers in US$ billions', { anchor: 'start', size: 11, fill: 'muted' }),
]);

/** The lattice of cuboids for three dimensions: 2³ = 8 group-bys. */
export const cuboidLattice = () => {
  const lv = [['()'], ['(region)', '(time)', '(sector)'], ['(region, time)', '(region, sector)', '(time, sector)'], ['(region, time, sector)']];
  const pos = lv.map((row, r) => row.map((_, i) => [320 + (i - (row.length - 1) / 2) * 190, 24 + r * 58]));
  const parts = [];
  for (let r = 0; r < 3; r++) pos[r].forEach(([x1, y1], i) => pos[r + 1].forEach(([x2, y2], j) => { if (r === 0 || r === 2 || lv[r + 1][j].includes(lv[r][i].slice(1, -1))) parts.push(line(x1, y1 + 14, x2, y2 - 14, { stroke: 'line' })); }));
  lv.forEach((row, r) => row.forEach((l, i) => parts.push(box(pos[r][i][0] - 82, pos[r][i][1] - 14, 164, 28, { label: l, weight: r === 0 || r === 3 ? 600 : 400, stroke: r === 3 ? 'part-find' : 'line', r: 14 }))));
  parts.push(text(560, 30, 'apex: grand total', { size: 12, fill: 'muted' }), text(560, 198, 'base: full detail', { size: 12, fill: 'muted' }));
  return svg(640, 220, parts);
};

/** Flow vs stock: summing value added over years is fine, summing population is not. */
export const flowStock = () => svg(640, 170, [
  text(160, 22, 'Flow (value added): add it up', { weight: 600 }),
  ...[30, 34, 38].map((v, i) => [rect(60 + i * 60, 140 - v * 2.4, 40, v * 2.4, { fill: 'part-find', op: 0.7 }), text(80 + i * 60, 158, `${2021 + i}`, { size: 12, fill: 'muted' })]).flat(),
  text(270, 90, '= 102 this period ✓', { size: 13, fill: 'good', weight: 600 }),
  text(480, 22, 'Stock (population): don’t add', { weight: 600 }),
  ...[33, 34, 35].map((v, i) => [rect(380 + i * 60, 140 - v * 2.4, 40, v * 2.4, { fill: 'part-think', op: 0.6 }), text(400 + i * 60, 158, `${2021 + i}`, { size: 12, fill: 'muted' })]).flat(),
  text(560, 80, '= 102 million', { size: 13, fill: 'bad', weight: 600, anchor: 'start' }),
  text(560, 98, 'people? ✗', { size: 13, fill: 'bad', weight: 600, anchor: 'start' }),
  text(480, 40, 'use the latest year, or an average', { size: 12, fill: 'muted' }),
]);

/** Real data: Ghana's value added by sector, from the World Bank snapshot the OLAP lab uses. */
export const ghanaSectors = () => {
  const row = WB_SNAPSHOT.countries.find((r) => r[0] === 'GHA');
  const years = WB_SNAPSHOT.years, sectors = WB_SNAPSHOT.sectors, cols = ['part-listen', 'part-test', 'part-find'];
  const max = Math.max(...years.map((_, i) => sectors.reduce((s, _, k) => s + (row[3][k][i] || 0), 0)));
  const W = 640, H = 240, x0 = 50, y0 = 200, bw = (W - x0 - 20) / years.length;
  const parts = [text(x0, 18, 'Ghana: value added by sector (US$ billions, current)', { anchor: 'start', weight: 600, size: 13 })];
  [0, 25, 50, 75].forEach((v) => { const y = y0 - (v / max) * 160; parts.push(line(x0, y, W - 16, y, { stroke: 'line', width: 1 }), text(x0 - 6, y + 4, String(v), { anchor: 'end', size: 11, fill: 'muted' })); });
  years.forEach((yr, i) => {
    let acc = 0;
    sectors.forEach((_, k) => { const v = row[3][k][i] || 0; const h = (v / max) * 160; parts.push(rect(x0 + i * bw + 2, y0 - acc - h, bw - 4, h, { fill: cols[k], op: 0.8, r: 1 })); acc += h; });
    if (i % 4 === 0) parts.push(text(x0 + i * bw + bw / 2, y0 + 16, String(yr), { size: 11, fill: 'muted' }));
  });
  sectors.forEach((s, k) => parts.push(rect(x0 + k * 120, 222, 12, 12, { fill: cols[k], op: 0.8, r: 2 }), text(x0 + 18 + k * 120, 232, s, { anchor: 'start', size: 12 })));
  parts.push(text(W - 16, 232, WB_SNAPSHOT.source, { anchor: 'end', size: 10, fill: 'muted' }));
  return svg(W, H, parts);
};

// ── Module 5 ─────────────────────────────────────────────
const COLS = ['Order', 'Date', 'Region', 'Qty', 'Amount'];
/** Row layout vs column layout: what a "total amount" query has to read. */
export const rowVsCol = ({ mode = 'both' } = {}) => {
  const cell = (x, y, ci, read) => rect(x, y, 22, 14, { fill: ['part-think', 'part-listen', 'part-find', 'part-share', 'part-test'][ci], op: read ? 0.85 : 0.15, r: 2 });
  const parts = [];
  if (mode !== 'col') {
    parts.push(text(150, 20, 'Row store: pages hold whole rows', { weight: 600, size: 13 }));
    for (let p = 0; p < 4; p++) { parts.push(rect(20 + p * 68, 30, 62, 78, { fill: 'surface', stroke: 'muted', r: 4 })); for (let r = 0; r < 2; r++) for (let ci = 0; ci < 5; ci++) parts.push(cell(24 + p * 68 + (ci % 2) * 28, 34 + r * 37 + Math.floor(ci / 2) * 12, ci, true)); }
    parts.push(text(150, 126, 'SUM(amount) reads all 4 pages', { size: 12, fill: 'bad' }));
  }
  if (mode !== 'row') {
    const ox = mode === 'col' ? 0 : 320;
    parts.push(text(ox + 150, 20, 'Column store: pages hold one column', { weight: 600, size: 13 }));
    for (let ci = 0; ci < 5; ci++) { const x = ox + 14 + ci * 58; parts.push(rect(x, 30, 52, 78, { fill: 'surface', stroke: ci === 4 ? 'hot' : 'muted', r: 4, width: ci === 4 ? 2.5 : 1.5 })); for (let r = 0; r < 4; r++) parts.push(cell(x + 15, 36 + r * 17, ci, ci === 4)); parts.push(text(x + 26, 122, COLS[ci], { size: 10, fill: 'muted' })); }
    parts.push(text(ox + 150, 140, 'SUM(amount) reads 1 page', { size: 12, fill: 'good' }));
  }
  return svg(mode === 'both' ? 640 : 300, 150, parts);
};

/** Run-length encoding of a sorted column. */
export const rle = () => svg(300, 200, [
  text(70, 20, 'sorted column', { size: 13, fill: 'muted' }),
  ...['Ashanti', 'Ashanti', 'Ashanti', 'Ashanti', 'Volta', 'Volta', 'Northern'].map((v, i) => [rect(20, 30 + i * 22, 100, 20, { fill: v === 'Ashanti' ? 'part-think' : v === 'Volta' ? 'part-find' : 'part-listen', op: 0.3 }), text(70, 44 + i * 22, v, { size: 12 })]).flat(),
  arrow(130, 100, 168, 100),
  text(232, 20, 'stored as', { size: 13, fill: 'muted' }),
  ...[['Ashanti × 4', 'part-think'], ['Volta × 2', 'part-find'], ['Northern × 1', 'part-listen']].map(([v, f], i) => [rect(176, 56 + i * 30, 112, 24, { fill: f, op: 0.3 }), text(232, 73 + i * 30, v, { size: 12, weight: 600 })]).flat(),
  text(232, 172, '7 values → 3 pairs', { size: 13, fill: 'good', weight: 600 }),
]);

/** A materialised view: the summary is stored, so the query skips the big table. */
export const matView = () => svg(300, 200, [
  rect(10, 30, 120, 130, { fill: 'bg-2', stroke: 'line', r: 6 }),
  ...Array.from({ length: 10 }, (_, i) => line(20, 44 + i * 11, 120, 44 + i * 11, { stroke: 'muted', width: 1 })),
  text(70, 178, '50 million sales', { size: 12, fill: 'muted' }),
  arrow(134, 100, 176, 100), text(155, 120, 'nightly', { size: 11, fill: 'muted' }),
  grid(180, 40, [['Region', 'Total'], ['Ashanti', '8.1m'], ['Volta', '2.3m']], { colW: [64, 50], rowH: 22 }),
  text(237, 128, 'stored summary', { size: 12, fill: 'muted' }),
  arrow(237, 170, 237, 134, { stroke: 'good' }),
  text(237, 190, 'query answered here', { size: 12, fill: 'good', weight: 600 }),
]);

/** Inserting one new row: one page in a row store, a page per column in a column store. */
export const insertCost = () => svg(640, 140, [
  text(150, 20, 'Till inserts one sale', { weight: 600, size: 13 }),
  text(150, 40, 'row store: touch 1 page ✓', { size: 13, fill: 'good' }),
  rect(110, 54, 80, 60, { fill: 'surface', stroke: 'good', r: 4, width: 2.5 }),
  rect(116, 98, 68, 10, { fill: 'good', op: 0.6, r: 2 }),
  text(470, 20, 'Same insert', { weight: 600, size: 13 }),
  text(470, 40, 'column store: touch 5 pages ✗', { size: 13, fill: 'bad' }),
  ...[0, 1, 2, 3, 4].map((i) => [rect(360 + i * 46, 54, 40, 60, { fill: 'surface', stroke: 'bad', r: 4, width: 2 }), rect(364 + i * 46, 100, 32, 8, { fill: 'bad', op: 0.6, r: 2 })]).flat(),
]);

// ── Module 6 ─────────────────────────────────────────────
/** Medallion layers with what each holds. */
export const medallion = () => svg(640, 220, [
  ...[
    ['Bronze', 'bronze', 'raw, as received', ['{"amt":"12.50","rgn":"Gt. Accra"}', '{"amt":"12.50","rgn":"Gt. Accra"}', '{"amt":"abc"}']],
    ['Silver', 'silver', 'clean, typed, de-duplicated', ['12.50 · Greater Accra', '8.00 · Ashanti']],
    ['Gold', 'gold', 'business-ready totals', ['Greater Accra · GH₵ 12.50', 'Ashanti · GH₵ 8.00']],
  ].map(([n, tok, sub, rows], i) => {
    const x = 10 + i * 214;
    return [
      rect(x, 10, 196, 196, { fill: tok, op: 0.18, stroke: tok, r: 10 }),
      text(x + 98, 36, n, { weight: 600, size: 16 }), text(x + 98, 56, sub, { size: 12, fill: 'muted' }),
      ...rows.map((r, j) => [rect(x + 10, 72 + j * 34, 176, 26, { fill: 'surface', r: 4 }), text(x + 18, 89 + j * 34, r, { anchor: 'start', size: 11, fill: 'ink-2' })]).flat(),
      i < 2 ? arrow(x + 198, 108, x + 212, 108) : '',
    ];
  }).flat(),
]);

/** Lakehouse stack: open files + table format + many engines. */
export const lakehouseStack = () => svg(300, 210, [
  ...['SQL / BI', 'Python / ML', 'Streaming'].map((s, i) => box(12 + i * 96, 10, 86, 34, { label: s, weight: 400 })),
  ...[0, 1, 2].map((i) => arrow(55 + i * 96, 46, 55 + i * 96, 70)),
  box(12, 72, 278, 44, { label: 'Table format', sub: 'transactions · schema · history', stroke: 'part-find' }),
  box(12, 126, 278, 40, { label: 'Open files (Parquet) on cheap storage', fill: 'lake', weight: 600 }),
  text(150, 196, 'one copy of the data, many tools', { size: 13, fill: 'muted' }),
]);

/** Two-tier (lake + warehouse copy) vs lakehouse (one copy). */
export const twoTierVsLakehouse = () => svg(640, 200, [
  text(160, 22, 'Before: two copies drift apart', { weight: 600 }),
  box(30, 50, 110, 60, { label: 'Data lake', fill: 'lake' }), arrow(142, 80, 178, 80, { label: 'copy' }), box(180, 50, 110, 60, { label: 'Warehouse' }),
  text(85, 132, 'data science', { size: 12, fill: 'muted' }), text(235, 132, 'BI reports', { size: 12, fill: 'muted' }),
  text(160, 170, 'stale · double cost · two answers', { size: 13, fill: 'bad' }),
  line(320, 20, 320, 190, { stroke: 'line' }),
  text(480, 22, 'Lakehouse: one copy', { weight: 600 }),
  box(400, 50, 160, 60, { label: 'Lakehouse', sub: 'open tables', fill: 'lake' }),
  text(480, 132, 'data science and BI read the same tables', { size: 12, fill: 'muted' }),
  text(480, 170, 'one truth', { size: 13, fill: 'good', weight: 600 }),
]);

/** Cloud warehouses separate storage from compute. */
export const storageCompute = () => svg(640, 170, [
  ...['Finance team', 'Marketing', 'Data science'].map((s, i) => [box(40 + i * 200, 14, 160, 50, { label: s, sub: 'own compute cluster', stroke: 'part-share' }), arrow(120 + i * 200, 66, 320, 110)]).flat(),
  box(140, 112, 360, 46, { label: 'One shared storage layer', fill: 'bg-2', stroke: 'part-find' }),
]);
