// Unit 3 drawings: preprocessing (KDD) and association rules.
import { svg, box, arrow, text, rect, dot, path, grid, line, c } from './kit.js';

// ── Module 7 ─────────────────────────────────────────────
/** The bean jar: what a messy dataset looks like before cleaning. */
export const beans = () => {
  const pts = [[40, 60], [70, 90], [55, 130], [100, 60], [120, 110], [150, 80], [90, 150], [170, 140], [140, 40], [200, 100], [60, 175], [190, 60]];
  return svg(320, 230, [
    rect(10, 10, 300, 190, { fill: 'bg-2', r: 16 }),
    ...pts.map(([x, y], i) => path(`M${x - 9},${y} a9,6 0 1,0 18,0 a9,6 0 1,0 -18,0`, { fill: i % 3 ? 'part-listen' : 'bronze', stroke: 'none', op: 0.85 })),
    path('M240,60 a9,6 0 1,0 18,0 a9,6 0 1,0 -18,0', { fill: 'none', stroke: 'muted', dash: '3 2' }),
    text(250, 46, 'empty', { size: 11, fill: 'muted' }),
    path('M232,160 l10,-8 l12,4 l2,12 l-12,6 z', { fill: 'muted', stroke: 'none', op: 0.7 }), text(244, 190, 'stone', { size: 11, fill: 'muted' }),
    path('M126,110 a9,6 0 1,0 18,0 a9,6 0 1,0 -18,0', { fill: 'part-listen', stroke: 'hot', width: 2 }), text(135, 132, 'twice', { size: 11, fill: 'hot' }),
    path('M226,100 a28,18 0 1,0 56,0 a28,18 0 1,0 -56,0', { fill: 'part-test', stroke: 'none', op: 0.8 }), text(254, 134, 'painted big', { size: 11, fill: 'muted' }),
    text(160, 220, 'missing · wrong · duplicated · out of scale', { size: 13, fill: 'ink-2' }),
  ]);
};

/** The four things mining finds. */
export const fourTasks = () => svg(300, 200, [
  ...[
    ['Rules', 'bread → Milo', 0, 0], ['Predictions', 'will they repay?', 1, 0], ['Groups', 'kinds of customer', 0, 1], ['Oddities', 'strange transfers', 1, 1],
  ].map(([h, s, cx, cy]) => {
    const x = 8 + cx * 146, y = 8 + cy * 96;
    const icon = [
      () => [dot(x + 22, y + 30, 7, 'part-think'), arrow(x + 32, y + 30, x + 52, y + 30), dot(x + 62, y + 30, 7, 'part-think')],
      () => [path(`M${x + 16},${y + 44} l14,-22 l14,10 l16,-20`, { stroke: 'part-test', width: 2.5 }), dot(x + 60, y + 12, 4, 'part-test')],
      () => [dot(x + 20, y + 22, 5, 'part-find'), dot(x + 28, y + 30, 5, 'part-find'), dot(x + 52, y + 36, 5, 'part-listen'), dot(x + 60, y + 28, 5, 'part-listen')],
      () => [dot(x + 20, y + 30, 4, 'muted'), dot(x + 28, y + 24, 4, 'muted'), dot(x + 26, y + 36, 4, 'muted'), dot(x + 62, y + 18, 6, 'hot')],
    ][cx + cy * 2]();
    return [rect(x, y, 138, 88, { fill: 'surface', stroke: 'line', r: 10 }), ...icon, text(x + 69, y + 66, h, { weight: 600, size: 14 }), text(x + 69, y + 82, s, { size: 11, fill: 'muted' })];
  }).flat(),
]);

/** The KDD process (Fayyad et al. 1996). */
export const kdd = () => svg(640, 140, [
  ...['Select', 'Clean', 'Transform', 'Mine', 'Interpret'].map((s, i) => [box(10 + i * 126, 30, 106, 50, { label: s, stroke: i === 3 ? 'part-listen' : 'line', fill: i === 3 ? 'bg-2' : 'surface' }), i < 4 ? arrow(118 + i * 126, 55, 134 + i * 126, 55) : '']).flat(),
  path('M570,82 C570,128 70,128 64,84', { stroke: 'muted', dash: '4 4' }),
  text(320, 132, 'go back and repeat when the result makes no sense', { size: 12, fill: 'muted' }),
  text(397, 22, 'the famous part', { size: 12, fill: 'part-listen' }),
]);

/** Why raw scales mislead a distance: income swamps age. */
export const scaleProblem = ({ mode = 'raw' } = {}) => {
  const raw = mode === 'raw';
  return svg(300, 210, [
    text(150, 20, raw ? 'Raw numbers' : 'After min–max scaling', { weight: 600, size: 14 }),
    grid(16, 34, raw ? [['', 'Income', 'Age'], ['Kwesi', '1,200', '20'], ['Auntie Efua', '1,300', '68'], ['Mr Boateng', '1,700', '21']] : [['', 'Income', 'Age'], ['Kwesi', '0.00', '0.00'], ['Auntie Efua', '0.20', '1.00'], ['Mr Boateng', '1.00', '0.02']], { colW: [110, 76, 76], rowH: 24 }),
    text(150, 152, raw ? 'Kwesi is “closest” to Auntie Efua (gap 100)' : 'Kwesi is now closest to Mr Boateng,', { size: 12, fill: raw ? 'bad' : 'good' }),
    text(150, 170, raw ? 'even though she is 48 years older.' : 'the other young customer.', { size: 12, fill: raw ? 'bad' : 'good' }),
    text(150, 196, raw ? 'cedis shout; years whisper' : 'every attribute gets a fair say', { size: 12, fill: 'muted' }),
  ]);
};

/** Median imputation shrinks the spread. */
export const imputation = () => svg(640, 166, [
  text(20, 30, 'Real ages', { anchor: 'start', weight: 600 }),
  ...[19, 22, 25, 31, 38, 44, 52, 60, 67].map((a) => dot(150 + a * 6.5, 26, 6, 'part-find')),
  text(20, 80, 'With 5 blanks', { anchor: 'start', weight: 600 }),
  ...[22, 31, 44, 60].map((a) => dot(150 + a * 6.5, 76, 6, 'part-find')),
  text(20, 130, 'Blanks → median', { anchor: 'start', weight: 600 }),
  ...[22, 31, 44, 60].map((a) => dot(150 + a * 6.5, 126, 6, 'part-find')), ...[0, 1, 2, 3, 4].map((k) => dot(150 + 37.5 * 6.5, 126 - k * 7, 6, 'hot')),
  text(620, 158, 'five fake “37s” pile up in the middle: the spread looks smaller than it is', { anchor: 'end', size: 12, fill: 'hot' }),
]);

/** CRISP-DM cycle. */
export const crispdm = () => {
  const st = ['Business understanding', 'Data understanding', 'Data preparation', 'Modelling', 'Evaluation', 'Deployment'];
  return svg(640, 230, [
    ellipse(),
    ...st.map((s, i) => { const a = -Math.PI / 2 + (i / st.length) * Math.PI * 2; const x = 320 + Math.cos(a) * 230, y = 115 + Math.sin(a) * 82; return box(x - 80, y - 16, 160, 32, { label: s, weight: i === 0 || i === 5 ? 600 : 400, stroke: i === 0 || i === 5 ? 'part-listen' : 'line', r: 16 }); }),
    box(270, 98, 100, 34, { label: 'Data', fill: 'bg-2' }),
  ]);
  function ellipse() { return path('M90,115 a230,82 0 1,0 460,0 a230,82 0 1,0 -460,0', { stroke: 'line', width: 2 }); }
};

// ── Module 8 ─────────────────────────────────────────────
const BASKETS = [['Bread', 'Milo', 'Milk'], ['Bread', 'Milo'], ['Rice', 'Sardines'], ['Bread', 'Sugar'], ['Bread', 'Milo', 'Sugar'], ['Rice', 'Milo'], ['Milk', 'Sugar'], ['Bread', 'Milo', 'Milk'], ['Rice'], ['Milo']];
/** Ten baskets; highlight what support or confidence counts. */
export const baskets = ({ hi = 'support' } = {}) => {
  const parts = [];
  BASKETS.forEach((b, i) => {
    const x = 8 + (i % 5) * 58, y = 12 + Math.floor(i / 5) * 78;
    const both = b.includes('Bread') && b.includes('Milo'), bread = b.includes('Bread');
    const lit = hi === 'support' ? both : bread;
    parts.push(path(`M${x + 4},${y + 18} h44 l-6,40 h-32 z`, { fill: lit ? (hi === 'support' || both ? 'part-listen' : 'line') : 'bg-2', stroke: lit ? 'part-listen' : 'line', op: lit ? 0.45 : 1 }));
    parts.push(path(`M${x + 12},${y + 18} q14,-18 28,0`, { stroke: 'muted', width: 1.5 }));
    b.forEach((it, k) => parts.push(text(x + 26, y + 32 + k * 11, it, { size: 9, fill: 'ink' })));
  });
  parts.push(text(150, 182, hi === 'support' ? 'support(bread & Milo) = 4 / 10 = 40%' : 'confidence(bread → Milo) = 4 / 5 = 80%', { size: 13, weight: 600 }));
  parts.push(text(150, 199, hi === 'support' ? 'baskets with both, out of all baskets' : 'of the 5 bread baskets, 4 also have Milo', { size: 11, fill: 'muted' }));
  return svg(300, 206, parts);
};

/** The itemset lattice; one rare item prunes every superset. */
export const lattice = () => {
  const items = ['A', 'B', 'C', 'D'];
  const lv = [items, ['AB', 'AC', 'AD', 'BC', 'BD', 'CD'], ['ABC', 'ABD', 'ACD', 'BCD']];
  const pos = (r, i) => [150 + (i - (lv[r].length - 1) / 2) * (r === 1 ? 46 : 62), 180 - r * 70];
  const dead = (s) => s.includes('D');
  const parts = [];
  for (let r = 0; r < 2; r++) lv[r].forEach((a, i) => lv[r + 1].forEach((b, j) => { if ([...a].every((ch) => b.includes(ch))) { const [x1, y1] = pos(r, i), [x2, y2] = pos(r + 1, j); parts.push(line(x1, y1 - 12, x2, y2 + 12, { stroke: dead(b) ? 'line' : 'muted', width: 1, dash: dead(b) ? '3 3' : '' })); } }));
  lv.forEach((row, r) => row.forEach((s, i) => { const [x, y] = pos(r, i); parts.push(rect(x - 20, y - 12, 40, 24, { fill: dead(s) ? 'bg-2' : 'part-listen', op: dead(s) ? 1 : 0.35, stroke: s === 'D' ? 'bad' : 'none', r: 12, width: 2 }), text(x, y + 5, s, { size: 12, fill: dead(s) ? 'muted' : 'ink', weight: 600 })); }));
  parts.push(text(150, 206, 'D is rare, so nothing containing D is counted', { size: 12, fill: 'muted' }));
  return svg(300, 212, parts);
};

/** The milk trap: high confidence, but below the base rate (lift < 1). */
export const milkTrap = () => svg(640, 170, [
  text(20, 24, 'Rule: bread → milk', { anchor: 'start', weight: 600, size: 15 }),
  text(20, 62, 'All baskets with milk', { anchor: 'start', size: 13 }), rect(220, 48, 360 * 0.9, 22, { fill: 'part-share', op: 0.6 }), text(220 + 324 + 8, 64, '90%', { anchor: 'start', size: 13, weight: 600 }),
  text(20, 102, 'Bread baskets with milk', { anchor: 'start', size: 13 }), rect(220, 88, 360 * 0.8, 22, { fill: 'part-listen', op: 0.7 }), text(220 + 288 + 8, 104, '80% (confidence)', { anchor: 'start', size: 13, weight: 600 }),
  text(20, 148, 'Lift = 80% ÷ 90% = 0.89. Bread buyers are less likely than average to buy milk.', { anchor: 'start', size: 13, fill: 'bad' }),
]);
