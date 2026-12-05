// Unit 1 drawings: why warehouses, ETL, star schemas.
import { svg, box, arrow, text, rect, dot, path, grid, line, person, c } from './kit.js';

// ── Module 1 ─────────────────────────────────────────────
/** Many tiny writes vs one huge read. */
export const twoJobs = () => svg(300, 200, [
  text(75, 22, 'Till', { weight: 600, size: 16 }),
  ...[0, 1, 2, 3, 4].map((i) => arrow(20, 45 + i * 28, 70, 45 + i * 28, { stroke: 'part-test' })),
  ...[0, 1, 2, 3, 4].map((i) => rect(78, 37 + i * 28, 50, 16, { fill: 'part-test', op: 0.25 })),
  text(75, 192, 'many tiny writes', { size: 13, fill: 'muted' }),
  text(225, 22, 'Warehouse', { weight: 600, size: 16 }),
  ...Array.from({ length: 30 }, (_, i) => rect(170 + (i % 5) * 22, 36 + Math.floor(i / 5) * 22, 18, 16, { fill: 'part-think', op: 0.3 })),
  path('M165,30 h120 v136 h-120 z', { stroke: 'part-think', width: 2, dash: '5 4' }),
  text(225, 192, 'one big read', { size: 13, fill: 'muted' }),
]);

/** The till keeps working; every night a copy goes to the warehouse. */
export const nightlyCopy = () => svg(300, 200, [
  person(36, 60, { label: 'customer' }),
  box(70, 50, 80, 56, { label: 'Till', sub: 'today only', fill: 'bg-2' }),
  arrow(152, 78, 196, 78, { label: 'night' }),
  box(200, 34, 90, 88, { label: 'Warehouse', sub: 'years', stroke: 'part-think' }),
  text(150, 160, 'copied in every night,', { size: 13, fill: 'muted' }),
  text(150, 178, 'cleaned, never edited', { size: 13, fill: 'muted' }),
]);

/** Receipts on the till vs subjects in the warehouse. */
export const bySubject = () => svg(300, 200, [
  text(70, 22, 'Till thinks in', { size: 13, fill: 'muted' }),
  text(70, 40, 'receipts', { weight: 600, size: 15 }),
  ...[0, 1, 2].map((i) => rect(36 + i * 8, 54 + i * 10, 56, 80, { fill: 'paper', stroke: 'line' })),
  ...[0, 1, 2, 3, 4].map((i) => line(60, 84 + i * 10, 100, 84 + i * 10, { stroke: 'muted', width: 1 })),
  text(222, 22, 'Warehouse thinks in', { size: 13, fill: 'muted' }),
  text(222, 40, 'subjects', { weight: 600, size: 15 }),
  ...['Sales', 'Customers', 'Products', 'Time'].map((s, i) => box(160, 52 + i * 34, 124, 28, { label: s, fill: 'surface', stroke: 'part-think', r: 6 })),
]);

/** A price change: the till overwrites, the warehouse keeps history. */
export const overwrite = () => svg(640, 230, [
  text(160, 24, 'Till (OLTP): one row per product', { weight: 600 }),
  grid(40, 40, [['Product', 'Price (GH₵)'], ['Rice 5 kg', '85']], { colW: [140, 100], strike: [1] }),
  grid(40, 100, [['Product', 'Price (GH₵)'], ['Rice 5 kg', '92']], { colW: [140, 100], hi: { '1,1': 'mark' } }),
  text(160, 172, 'The new price overwrites the old one.', { fill: 'muted', size: 13 }),
  text(160, 190, 'Last month’s price is gone.', { fill: 'muted', size: 13 }),
  arrow(300, 110, 340, 110, { label: 'nightly' }),
  text(490, 24, 'Warehouse: one row per price, with dates', { weight: 600 }),
  grid(344, 40, [['Product', 'Price', 'From', 'To'], ['Rice 5 kg', '85', '2025-01-01', '2025-05-31'], ['Rice 5 kg', '92', '2025-06-01', '—']], { colW: [76, 46, 86, 86], hi: { '2,1': 'mark' } }),
  text(490, 136, 'Nothing is overwritten,', { fill: 'muted', size: 13 }),
  text(490, 154, 'so you can still ask “what did rice cost in May?”', { fill: 'muted', size: 13 }),
]);

/** Inmon top-down vs Kimball bottom-up. */
export const inmonKimball = () => svg(640, 240, [
  text(160, 22, 'Inmon: top-down', { weight: 600, size: 15 }),
  box(60, 40, 200, 50, { label: 'Enterprise warehouse', sub: 'one normalised model', stroke: 'part-think' }),
  ...['Sales', 'Finance', 'HR'].map((s, i) => [arrow(160, 92, 70 + i * 90, 140), box(30 + i * 90, 142, 80, 40, { label: s, sub: 'mart' })]).flat(),
  text(160, 214, 'build the whole model first', { fill: 'muted', size: 13 }),
  line(320, 20, 320, 220, { stroke: 'line' }),
  text(480, 22, 'Kimball: bottom-up', { weight: 600, size: 15 }),
  ...['Sales', 'Stock', 'Orders'].map((s, i) => box(360 + i * 90, 50, 80, 40, { label: s, sub: 'mart', stroke: 'part-find' })),
  box(370, 140, 220, 40, { label: 'Shared Date, Product, Store', fill: 'bg-2' }),
  ...[0, 1, 2].map((i) => line(400 + i * 90, 92, 400 + i * 90, 138, { dash: '4 3' })),
  text(480, 214, 'one process at a time, joined by shared dimensions', { fill: 'muted', size: 13 }),
]);

// ── Module 2 ─────────────────────────────────────────────
/** Three friends' score sheets disagree. */
export const threeLists = () => svg(320, 240, [
  ...[
    ['Kofi', ['03/04/25  Gt. Accra 2–1', '10/04/25  Volta 0–0', '10/04/25  Volta 0–0']],
    ['Esi', ['April 3rd  Greater Accra 2–1', 'April 17th  Ashanti 1–3']],
    ['Yaw', ['2025-04-24  ? 2–2']],
  ].map(([who, rows], i) => [
    rect(10, 10 + i * 76, 300, 68, { fill: 'paper', stroke: 'line', r: 6 }),
    text(20, 30 + i * 76, `${who}’s list`, { anchor: 'start', weight: 600, size: 13 }),
    ...rows.map((r, j) => text(20, 48 + i * 76 + j * 15, r, { anchor: 'start', size: 12, fill: 'ink-2' })),
  ]).flat(),
  text(302, 76, 'twice!', { anchor: 'end', fill: 'bad', size: 12, weight: 600 }),
  text(302, 228, 'who played?', { anchor: 'end', fill: 'bad', size: 12, weight: 600 }),
]);

/** Extract → Transform → Load, one stage highlighted. */
export const etlFlow = ({ hi = '' } = {}) => {
  const st = (k) => (hi === k ? 'part-think' : 'line');
  return svg(300, 200, [
    ...['Till', 'MoMo', 'Sheet'].map((s, i) => box(6, 20 + i * 54, 70, 40, { label: s, fill: 'bg-2', stroke: st('e') })),
    ...[0, 1, 2].map((i) => arrow(78, 40 + i * 54, 118, 96, { stroke: hi === 'e' ? 'part-think' : 'ink-2' })),
    box(120, 66, 80, 60, { label: 'Clean', sub: 'staging', stroke: st('t'), fill: hi === 't' ? 'bg-2' : 'surface' }),
    arrow(202, 96, 226, 96, { stroke: hi === 'l' ? 'part-think' : 'ink-2' }),
    box(228, 60, 66, 72, { label: 'DW', stroke: st('l') }),
    text(150, 190, { e: 'Extract: pull from each source', t: 'Transform: make them agree', l: 'Load: write the clean rows' }[hi] || '', { size: 13, fill: 'muted' }),
  ]);
};

/** Classic three-tier warehouse architecture. */
export const threeTier = () => svg(640, 250, [
  text(80, 22, 'Sources', { weight: 600 }),
  ...['Till (POS)', 'Mobile money', 'Spreadsheets', 'External data'].map((s, i) => box(20, 34 + i * 48, 120, 38, { label: s, fill: 'bg-2' })),
  ...[0, 1, 2, 3].map((i) => arrow(142, 53 + i * 48, 178, 128)),
  box(180, 100, 70, 56, { label: 'ETL', stroke: 'part-think' }),
  arrow(252, 128, 282, 128),
  text(355, 22, 'Bottom tier', { weight: 600 }),
  box(284, 60, 140, 70, { label: 'Warehouse', sub: 'integrated history', stroke: 'part-think' }),
  box(284, 140, 66, 40, { label: 'Mart', sub: 'sales' }), box(358, 140, 66, 40, { label: 'Mart', sub: 'finance' }),
  arrow(426, 110, 452, 110),
  text(500, 22, 'Middle tier', { weight: 600 }),
  box(454, 80, 92, 60, { label: 'OLAP server' }),
  arrow(548, 110, 554, 110),
  text(596, 22, 'Top tier', { weight: 600 }),
  ...['Reports', 'Dashboards', 'Mining'].map((s, i) => box(556, 50 + i * 44, 82, 36, { label: s, weight: 400 })),
  rect(20, 210, 614, 28, { fill: 'bg-2', r: 6 }),
  text(327, 229, 'Metadata: what each column means and where it came from (every tier)', { size: 13, fill: 'ink-2' }),
]);

/** Single-source vs multi-source data-quality problems (Rahm & Do 2000). */
export const qualityProblems = () => svg(640, 220, [
  text(160, 22, 'Inside one source', { weight: 600, size: 15 }),
  grid(30, 36, [['Customer', 'Phone', 'Age'], ['Ama Mensah', '024 555 0101', '34'], ['Ama Mensah', '024 555 0101', '34'], ['Kojo Ofori', '', '340']], { colW: [100, 110, 50], hi: { '2,0': 'mark', '2,1': 'mark', '2,2': 'mark', '3,1': 'mark', '3,2': 'mark' } }),
  text(160, 150, 'duplicates · missing values · typos', { fill: 'muted', size: 13 }),
  text(480, 22, 'When sources meet', { weight: 600, size: 15 }),
  grid(350, 36, [['System', 'Region', 'Amount'], ['Till', 'Gt. Accra', 'GH₵ 12.50'], ['MoMo', 'Greater Accra', '1250 p'], ['Web', 'G. Accra', 'USD 1.10']], { colW: [70, 110, 90], hi: { '1,1': 'mark', '2,1': 'mark', '3,1': 'mark', '2,2': 'mark', '3,2': 'mark' } }),
  text(480, 150, 'three names for one region · three units', { fill: 'muted', size: 13 }),
  text(320, 200, 'Only the second kind appears when you integrate — exactly what a warehouse load does.', { size: 13, fill: 'ink-2' }),
]);

/** Bad rows go to quarantine with a reason; every load writes an audit row. */
export const quarantine = () => svg(640, 220, [
  box(20, 70, 110, 60, { label: '12 rows in', fill: 'bg-2' }),
  arrow(132, 100, 200, 100),
  box(202, 64, 110, 72, { label: 'Transform', stroke: 'part-think' }),
  arrow(314, 90, 400, 70, { label: '10 clean' }),
  box(402, 40, 150, 56, { label: 'Warehouse', stroke: 'part-think' }),
  arrow(314, 116, 400, 150, { label: '2 can’t fix', stroke: 'bad' }),
  box(402, 124, 150, 56, { label: 'Quarantine', sub: 'reason: no product ID', stroke: 'bad' }),
  rect(20, 186, 600, 26, { fill: 'bg-2', r: 6 }),
  text(320, 204, 'Audit row: load 2025-04-05 · in 12 · loaded 10 · quarantined 2', { size: 13 }),
]);

/** ETL vs ELT: same cleaning, different place. */
export const etlVsElt = () => svg(640, 180, [
  text(20, 30, 'ETL', { anchor: 'start', weight: 600, size: 16 }),
  box(70, 12, 110, 34, { label: 'Extract', fill: 'bg-2' }), arrow(182, 29, 210, 29),
  box(212, 12, 150, 34, { label: 'Transform', sub: '', stroke: 'part-think' }), arrow(364, 29, 392, 29),
  box(394, 12, 110, 34, { label: 'Load', fill: 'bg-2' }), arrow(506, 29, 534, 29), box(536, 8, 90, 42, { label: 'Warehouse' }),
  text(20, 110, 'ELT', { anchor: 'start', weight: 600, size: 16 }),
  box(70, 92, 110, 34, { label: 'Extract', fill: 'bg-2' }), arrow(182, 109, 210, 109),
  box(212, 92, 110, 34, { label: 'Load raw', fill: 'bg-2' }), arrow(324, 109, 352, 109),
  rect(354, 80, 272, 60, { fill: 'surface', stroke: 'line', r: 10 }),
  text(380, 98, 'Cloud warehouse', { anchor: 'start', size: 12, fill: 'muted' }),
  box(380, 104, 220, 30, { label: 'Transform with SQL', stroke: 'part-think' }),
  text(320, 172, 'The same cleaning steps. ELT just runs them inside the warehouse, after loading.', { size: 13, fill: 'muted' }),
]);

// ── Module 3 ─────────────────────────────────────────────
/** One receipt, coloured by role: numbers (facts), describers (dimensions) or one line (grain). */
export const receiptParts = ({ hi = 'facts' } = {}) => {
  const lines = [['Milo 400g', '2', '58.00'], ['Sugar 1kg', '1', '18.50'], ['Bread (Butterfly)', '1', '15.00']];
  const num = hi === 'facts' ? 'part-think' : 'ink-2', word = hi === 'dims' ? 'part-find' : 'ink-2';
  return svg(300, 210, [
    rect(40, 6, 220, 198, { fill: 'paper', stroke: 'line', r: 4 }),
    text(150, 28, 'MAXI MART · Tamale', { size: 13, weight: 600, fill: word }),
    text(150, 46, 'Sat 3 May 2025 · 10:42', { size: 12, fill: word }),
    ...lines.map(([p, q, a], i) => [
      hi === 'grain' && i === 0 ? rect(46, 60 + i * 26, 208, 22, { fill: 'part-listen', op: 0.3 }) : '',
      text(54, 76 + i * 26, p, { anchor: 'start', size: 12, fill: word }),
      text(190, 76 + i * 26, q, { size: 12, fill: num, weight: hi === 'facts' ? 600 : 400 }),
      text(246, 76 + i * 26, a, { anchor: 'end', size: 12, fill: num, weight: hi === 'facts' ? 600 : 400 }),
    ]).flat(),
    line(54, 146, 246, 146, { stroke: 'muted', dash: '3 3', width: 1 }),
    text(54, 166, 'TOTAL', { anchor: 'start', size: 12, weight: 600 }), text(246, 166, '91.50', { anchor: 'end', size: 12, fill: num, weight: 600 }),
    text(150, 192, 'Loyalty: Gold · Customer 4471', { size: 11, fill: word }),
  ]);
};

/** Kimball's four design steps. */
export const fourSteps = () => svg(640, 120, [
  ...[['1. Process', 'retail sales'], ['2. Grain', 'one receipt line'], ['3. Dimensions', 'product, store, date…'], ['4. Facts', 'qty, amount, discount']]
    .map(([l, s], i) => [box(10 + i * 158, 30, 140, 60, { label: l, sub: s, stroke: i === 1 ? 'hot' : 'part-think' }), i < 3 ? arrow(152 + i * 158, 60, 166 + i * 158, 60) : '']).flat(),
  text(240, 112, 'get the grain wrong and nothing else fits', { fill: 'hot', size: 13 }),
]);

/** Star vs snowflake, side by side. */
export const starVsSnow = () => {
  const dims = [['Product', 0, -95], ['Store', 108, 0], ['Date', 0, 95], ['Customer', -108, 0]];
  const star = (cx, cy) => [
    ...dims.map(([, dx, dy]) => line(cx, cy, cx + dx, cy + dy, { stroke: 'muted', width: 1.5 })),
    box(cx - 50, cy - 28, 100, 56, { label: 'Sales', sub: 'qty · amount', stroke: 'part-think', fill: 'bg-2' }),
    ...dims.map(([n, dx, dy]) => box(cx + dx - 42, cy + dy - 17, 84, 34, { label: n })),
  ];
  return svg(640, 330, [
    text(160, 22, 'Star: every describer one join away', { weight: 600, size: 14 }),
    ...star(160, 160),
    line(320, 30, 320, 310, { stroke: 'line' }),
    text(480, 22, 'Snowflake: describers split further', { weight: 600, size: 14 }),
    line(480, 65, 566, 65, { stroke: 'muted', width: 1.5 }), line(588, 160, 588, 236, { stroke: 'muted', width: 1.5 }),
    ...star(480, 160),
    box(560, 48, 76, 34, { label: 'Category', fill: 'bg-2', stroke: 'part-find' }),
    box(550, 236, 76, 34, { label: 'Region', fill: 'bg-2', stroke: 'part-find' }),
    text(320, 318, 'Same facts. The snowflake saves a little space but needs more joins to answer a question.', { size: 13, fill: 'muted' }),
  ]);
};

/** Dimension hierarchies used by roll-up and drill-down. */
export const hierarchies = () => svg(640, 150, [
  ...[['Day', 'Month', 'Quarter', 'Year'], ['Store', 'City', 'Region', 'Country']].map((h, r) =>
    h.map((n, i) => [box(20 + i * 160, 20 + r * 66, 120, 40, { label: n, stroke: r ? 'part-find' : 'part-listen' }), i < 3 ? arrow(142 + i * 160, 40 + r * 66, 178 + i * 160, 40 + r * 66) : '']).flat()).flat(),
  text(320, 146, 'roll-up walks right →   ← drill-down walks left', { size: 13, fill: 'muted' }),
]);

/** Slowly changing dimension type 2: a move adds a row. */
export const scd2 = () => svg(640, 150, [
  grid(20, 20, [['Key', 'Customer', 'Town', 'Valid from', 'Valid to'], ['101', 'Ama Mensah', 'Kumasi', '2019-02-01', '2024-08-31'], ['245', 'Ama Mensah', 'Accra', '2024-09-01', '—']], { colW: [60, 130, 100, 120, 120], hi: { '2,0': 'mark', '2,2': 'mark' } }),
  text(320, 120, 'Old sales keep key 101 (Kumasi). New sales get key 245 (Accra). History stays true.', { size: 13, fill: 'muted' }),
]);
