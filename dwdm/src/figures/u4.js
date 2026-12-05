// Units 4–5 drawings: trees, evaluation, clustering, outliers, privacy.
import { svg, box, arrow, text, rect, dot, path, grid, line, person, c } from './kit.js';

// tiny deterministic random so drawings never change between loads
const rnd = (seed) => () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const gauss = (r) => { const u = r() || 1e-9, v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

// ── Module 9 ─────────────────────────────────────────────
/** A loan decision as a tree of yes/no questions. */
export const treeFlow = () => svg(300, 210, [
  box(80, 8, 140, 36, { label: 'Income > 3k?', stroke: 'part-test' }),
  line(120, 44, 60, 80), line(180, 44, 240, 80),
  text(80, 64, 'yes', { size: 11, fill: 'muted' }), text(222, 64, 'no', { size: 11, fill: 'muted' }),
  box(14, 80, 92, 34, { label: 'Repays', fill: 'good', weight: 600 }),
  box(170, 80, 124, 36, { label: 'Member > 2 yrs?', stroke: 'part-test' }),
  line(200, 116, 160, 150), line(264, 116, 270, 150),
  text(168, 138, 'yes', { size: 11, fill: 'muted' }), text(282, 138, 'no', { size: 11, fill: 'muted' }),
  box(116, 150, 86, 34, { label: 'Repays', fill: 'good' }), box(222, 150, 74, 34, { label: 'Defaults', fill: 'bad' }),
  text(150, 204, 'read it top to bottom, like a form', { size: 12, fill: 'muted' }),
]);

/** Good split vs bad split: purity. */
export const giniSplit = () => {
  const grp = (x, y, g, b) => [...Array(g)].map((_, i) => dot(x + (i % 4) * 12, y + Math.floor(i / 4) * 12, 4.5, 'good')).concat([...Array(b)].map((_, i) => dot(x + ((g + i) % 4) * 12, y + Math.floor((g + i) / 4) * 12, 4.5, 'bad')));
  return svg(300, 200, [
    text(75, 18, 'Split A', { weight: 600 }), text(225, 18, 'Split B', { weight: 600 }),
    ...grp(18, 36, 4, 4), ...grp(84, 36, 4, 4),
    text(75, 100, 'both sides still 50/50', { size: 11, fill: 'bad' }), text(75, 116, 'Gini 0.50', { size: 12, fill: 'bad', weight: 600 }),
    ...grp(168, 36, 7, 1), ...grp(234, 36, 1, 7),
    text(225, 100, 'each side nearly pure', { size: 11, fill: 'good' }), text(225, 116, 'Gini 0.22', { size: 12, fill: 'good', weight: 600 }),
    line(150, 24, 150, 130, { stroke: 'line' }),
    text(150, 160, 'the tree picks the split', { size: 13 }), text(150, 178, 'that leaves the least mixing', { size: 13 }),
  ]);
};

/** Train vs test accuracy as the tree grows deeper (the shape the lab shows). */
export const overfitCurve = () => {
  const d = [1, 2, 3, 4, 5, 6, 7, 8], tr = [0.74, 0.84, 0.89, 0.92, 0.95, 0.97, 0.99, 1.0], te = [0.72, 0.82, 0.87, 0.86, 0.83, 0.81, 0.79, 0.78];
  const X = (v) => 40 + (v - 1) * 34, Y = (a) => 170 - (a - 0.65) * 380;
  return svg(300, 210, [
    line(40, 30, 40, 172, { stroke: 'line' }), line(40, 172, 284, 172, { stroke: 'line' }),
    path(d.map((v, i) => `${i ? 'L' : 'M'}${X(v)},${Y(tr[i])}`).join(' '), { stroke: 'part-test', width: 2.5 }),
    path(d.map((v, i) => `${i ? 'L' : 'M'}${X(v)},${Y(te[i])}`).join(' '), { stroke: 'part-share', width: 2.5 }),
    text(250, Y(1) - 6, 'old data', { size: 11, fill: 'part-test' }), text(250, Y(0.78) + 16, 'new data', { size: 11, fill: 'part-share' }),
    line(X(3), 30, X(3), 172, { stroke: 'good', dash: '4 3' }), text(X(3), 24, 'stop here', { size: 11, fill: 'good', weight: 600 }),
    text(160, 194, 'tree depth →', { size: 12, fill: 'muted' }), text(20, 100, 'acc', { size: 11, fill: 'muted' }),
  ]);
};

/** Candidate cut points between sorted values. */
export const cutPoints = () => svg(640, 120, [
  ...[[1.2, 'bad'], [1.8, 'bad'], [2.4, 'bad'], [2.9, 'good'], [3.5, 'good'], [4.1, 'bad'], [5.0, 'good'], [6.2, 'good']].map(([v, f], i, a) => [
    dot(40 + v * 90, 50, 8, f), text(40 + v * 90, 80, v.toFixed(1), { size: 11, fill: 'muted' }),
    i < a.length - 1 ? line(40 + ((v + a[i + 1][0]) / 2) * 90, 30, 40 + ((v + a[i + 1][0]) / 2) * 90, 70, { stroke: i === 2 ? 'part-test' : 'line', width: i === 2 ? 2.5 : 1.2, dash: i === 2 ? '' : '3 3' }) : '',
  ]).flat(),
  text(320, 108, 'income (GH₵ k), sorted: try a cut between every pair, keep the purest (here 2.65)', { size: 12, fill: 'muted' }),
]);

/** A random forest: many different trees vote. */
export const forest = () => {
  const tree = (x, col) => [line(x, 36, x - 16, 62), line(x, 36, x + 16, 62), dot(x, 32, 7, 'part-test'), dot(x - 16, 66, 6, col), dot(x + 16, 66, 6, col === 'good' ? 'bad' : 'good')];
  return svg(640, 130, [
    ...[0, 1, 2, 3, 4, 5, 6].map((i) => tree(60 + i * 74, i === 2 || i === 5 ? 'bad' : 'good')).flat(),
    ...[0, 1, 2, 3, 4, 5, 6].map((i) => text(60 + i * 74, 96, i === 2 || i === 5 ? 'defaults' : 'repays', { size: 11, fill: i === 2 || i === 5 ? 'bad' : 'good' })),
    text(320, 122, '5 of 7 trees vote “repays”, so the forest says repays', { size: 13, weight: 600 }),
  ]);
};

// ── Module 10 ────────────────────────────────────────────
/** 1,000 transfers, 50 fraud: the lazy detector is 95% "accurate". */
export const lazyDetector = () => {
  const parts = [];
  for (let i = 0; i < 1000; i++) { const x = 14 + (i % 50) * 5.6, y = 14 + Math.floor(i / 50) * 7.6; parts.push(rect(x, y, 4.4, 6, { fill: i % 20 === 7 ? 'part-test' : 'part-share', op: i % 20 === 7 ? 0.95 : 0.35, r: 1 })); }
  parts.push(text(150, 182, 'Detector: “nothing is fraud”', { weight: 600, size: 13 }));
  parts.push(text(150, 200, '950 right → 95% accurate · 0 of 50 frauds caught', { size: 12, fill: 'bad' }));
  return svg(300, 208, parts);
};

/** The confusion matrix. */
export const confusionMatrix = () => svg(300, 210, [
  text(180, 16, 'we said', { size: 12, fill: 'muted' }),
  text(130, 36, 'fraud', { size: 12, weight: 600 }), text(230, 36, 'honest', { size: 12, weight: 600 }),
  text(22, 82, 'fraud', { size: 12, weight: 600 }), text(22, 152, 'honest', { size: 12, weight: 600 }),
  text(14, 116, 'truth', { size: 12, fill: 'muted' }),
  ...[[80, 46, 'TP', 'caught', 'good'], [182, 46, 'FN', 'slipped past', 'bad'], [80, 116, 'FP', 'wrongly blocked', 'warn'], [182, 116, 'TN', 'let through', 'muted']].map(([x, y, l, sb, col]) => [
    rect(x, y, 100, 66, { fill: col, op: 0.16, stroke: col, r: 8 }), text(x + 50, y + 30, l, { weight: 600, size: 16, fill: col }), text(x + 50, y + 50, sb, { size: 11, fill: 'ink-2' }),
  ]).flat(),
  text(180, 202, 'every decision lands in one box', { size: 12, fill: 'muted' }),
]);

/** Precision vs recall as two questions about the blocked set. */
export const precRecall = () => svg(300, 210, [
  path('M40,100 a70,70 0 1,0 140,0 a70,70 0 1,0 -140,0', { fill: 'part-test', stroke: 'part-test', op: 0.18 }),
  text(70, 26, 'all fraud', { size: 12, fill: 'part-test', weight: 600 }),
  path('M120,100 a60,60 0 1,0 120,0 a60,60 0 1,0 -120,0', { fill: 'part-share', stroke: 'part-share', op: 0.18 }),
  text(220, 36, 'blocked', { size: 12, fill: 'part-share', weight: 600 }),
  text(150, 106, 'caught', { size: 12, weight: 600 }),
  text(150, 186, 'Recall: how much of the left circle we caught', { size: 11 }),
  text(150, 202, 'Precision: how much of the right circle is fraud', { size: 11 }),
]);

/** Two overlapping score distributions and a threshold. */
export const thresholdHist = () => {
  const bins = 24, legit = [], fraud = [];
  for (let b = 0; b < bins; b++) { const x = (b + 0.5) / bins; legit.push(950 * Math.exp(-((x - 0.3) ** 2) / (2 * 0.13 ** 2))); fraud.push(50 * 6 * Math.exp(-((x - 0.72) ** 2) / (2 * 0.12 ** 2))); }
  const m = Math.max(...legit), bw = 560 / bins, T = 0.55;
  return svg(640, 200, [
    ...legit.map((v, b) => rect(40 + b * bw, 160 - (v / m) * 120, bw - 2, (v / m) * 120, { fill: 'part-share', op: 0.45, r: 1 })),
    ...fraud.map((v, b) => rect(40 + b * bw, 160 - (v / m) * 120, bw - 2, (v / m) * 120, { fill: 'part-test', op: 0.75, r: 1 })),
    line(40, 160, 600, 160, { stroke: 'line' }),
    line(40 + T * 560, 20, 40 + T * 560, 164, { stroke: 'ink', width: 2.5 }), text(40 + T * 560, 16, 'threshold', { size: 12, weight: 600 }),
    text(40 + T * 560 + 8, 40, 'block →', { anchor: 'start', size: 12 }), text(40 + T * 560 - 8, 40, '← let through', { anchor: 'end', size: 12 }),
    text(320, 186, 'fraud score →   blue = honest transfers, orange = fraud (scaled up to be visible)', { size: 12, fill: 'muted' }),
  ]);
};

/** Train / validation / test split. */
export const dataSplits = () => svg(640, 110, [
  rect(20, 30, 360, 40, { fill: 'part-share', op: 0.35, r: 6 }), text(200, 55, 'Train: fit the model', { size: 13, weight: 600 }),
  rect(384, 30, 120, 40, { fill: 'part-listen', op: 0.4, r: 6 }), text(444, 55, 'Validation: tune', { size: 12, weight: 600 }),
  rect(508, 30, 112, 40, { fill: 'part-test', op: 0.45, r: 6 }), text(564, 55, 'Test: once', { size: 12, weight: 600 }),
  text(564, 92, 'lock this away until the end', { size: 11, fill: 'muted' }),
]);

// ── Module 11 ────────────────────────────────────────────
const blobs = (seed) => { const r = rnd(seed), out = []; [[70, 70, 'part-find'], [200, 60, 'part-listen'], [140, 150, 'part-think']].forEach(([cx, cy, col]) => { for (let i = 0; i < 16; i++) out.push([cx + gauss(r) * 18, cy + gauss(r) * 14, col]); }); return out; };

/** Labelled vs unlabelled data. */
export const labelsVsNone = () => {
  const pts = blobs(3);
  return svg(300, 200, [
    text(75, 18, 'Classification', { weight: 600, size: 13 }), text(225, 18, 'Clustering', { weight: 600, size: 13 }),
    ...pts.map(([x, y, col]) => dot(x * 0.5 + 10, y * 0.7 + 30, 3.5, col)),
    ...pts.map(([x, y]) => dot(x * 0.5 + 160, y * 0.7 + 30, 3.5, 'muted')),
    line(150, 24, 150, 160, { stroke: 'line' }),
    text(75, 176, 'answers given', { size: 12, fill: 'muted' }), text(225, 176, 'no answers: find the heaps', { size: 12, fill: 'muted' }),
  ]);
};

/** k-means in three pictures: drop centres, assign, move. */
export const kmeansSteps = () => {
  const pts = blobs(5), cents = [[90, 120], [120, 60], [210, 100]], cols = ['part-find', 'part-listen', 'part-think'];
  const near = (p, cs) => cs.reduce((b, cc, i) => (Math.hypot(p[0] - cc[0], p[1] - cc[1]) < Math.hypot(p[0] - cs[b][0], p[1] - cs[b][1]) ? i : b), 0);
  const asg = pts.map((p) => near(p, cents));
  const moved = cents.map((_, k) => { const m = pts.filter((_, i) => asg[i] === k); return m.length ? [m.reduce((s, p) => s + p[0], 0) / m.length, m.reduce((s, p) => s + p[1], 0) / m.length] : cents[k]; });
  const panel = (ox, title, showCol, cs, arrows) => [
    rect(ox, 24, 200, 150, { fill: 'surface', stroke: 'line', r: 8 }), text(ox + 100, 16, title, { size: 13, weight: 600 }),
    ...pts.map((p, i) => dot(ox + p[0] * 0.75 + 5, p[1] * 0.75 + 30, 3.5, showCol ? cols[asg[i]] : 'muted')),
    ...(arrows ? cents.map((cc, k) => arrow(ox + cc[0] * 0.75 + 5, cc[1] * 0.75 + 30, ox + moved[k][0] * 0.75 + 5, moved[k][1] * 0.75 + 30, { stroke: 'ink' })) : []),
    ...cs.map((cc, k) => path(`M${ox + cc[0] * 0.75 + 5 - 7},${cc[1] * 0.75 + 30} l7,-7 l7,7 l-7,7 z`, { fill: cols[k], stroke: 'ink', width: 1.5 })),
  ];
  return svg(640, 200, [
    ...panel(8, '1. Drop k = 3 centres', false, cents, false),
    ...panel(220, '2. Join the nearest centre', true, cents, false),
    ...panel(432, '3. Move centres to the middle', true, moved, true),
    text(320, 194, 'repeat 2 and 3 until nothing changes', { size: 12, fill: 'muted' }),
  ]);
};

/** DBSCAN's three kinds of point. */
export const dbscanPoints = () => svg(300, 200, [
  path('M70,90 a40,40 0 1,0 80,0 a40,40 0 1,0 -80,0', { stroke: 'part-find', dash: '4 3', fill: 'part-find', op: 0.08 }),
  ...[[110, 90], [94, 76], [126, 80], [100, 108], [124, 104], [140, 92]].map(([x, y], i) => dot(x, y, i ? 5 : 7, 'part-find')),
  dot(180, 96, 5, 'part-find', { hollow: true }), dot(250, 40, 5, 'muted'),
  text(110, 150, 'core: many neighbours', { size: 12 }), text(188, 120, 'border', { size: 12, anchor: 'start' }), text(250, 26, 'noise', { size: 12 }),
  text(150, 186, 'dashed circle = radius ε', { size: 12, fill: 'muted' }),
]);

/** Rings: k-means slices them, DBSCAN follows them. */
export const ringsCompare = () => {
  const r = rnd(9), pts = [];
  for (let i = 0; i < 70; i++) { const a = r() * Math.PI * 2, rad = (i % 2 ? 60 : 24) + gauss(r) * 3; pts.push([Math.cos(a) * rad, Math.sin(a) * rad, i % 2]); }
  return svg(640, 190, [
    text(160, 18, 'k-means (k = 2): a straight border', { weight: 600, size: 13 }),
    ...pts.map(([x, y]) => dot(160 + x, 100 + y, 3.5, x < 0 ? 'part-find' : 'part-listen')), line(160, 30, 160, 172, { stroke: 'bad', dash: '4 3' }),
    text(480, 18, 'DBSCAN: follows the density', { weight: 600, size: 13 }),
    ...pts.map(([x, y, k]) => dot(480 + x, 100 + y, 3.5, k ? 'part-find' : 'part-listen')),
    text(160, 186, 'cuts each ring in half ✗', { size: 12, fill: 'bad' }), text(480, 186, 'inner ring, outer ring ✓', { size: 12, fill: 'good' }),
  ]);
};

/** The elbow: error drops fast, then slowly. */
export const elbow = () => {
  const e = [100, 52, 24, 20, 17, 15, 13.5];
  const X = (k) => 50 + (k - 1) * 40, Y = (v) => 160 - v * 1.3;
  return svg(300, 200, [
    line(50, 20, 50, 162, { stroke: 'line' }), line(50, 162, 300 - 20, 162, { stroke: 'line' }),
    path(e.map((v, i) => `${i ? 'L' : 'M'}${X(i + 1)},${Y(v)}`).join(' '), { stroke: 'part-find', width: 2.5 }),
    ...e.map((v, i) => dot(X(i + 1), Y(v), 4, i === 2 ? 'hot' : 'part-find')),
    text(X(3) + 10, Y(24) - 12, 'elbow: k = 3', { anchor: 'start', size: 12, fill: 'hot', weight: 600 }),
    text(160, 186, 'k →', { size: 12, fill: 'muted' }), text(26, 90, 'error', { size: 11, fill: 'muted' }),
  ]);
};

/** RFM customer segments described in words. */
export const rfm = () => svg(640, 140, [
  ...[['Champions', 'bought recently, often, a lot', 'part-find'], ['At risk', 'used to buy often, gone quiet', 'warn'], ['New', 'first purchase this month', 'part-share'], ['Bargain hunters', 'only buy on discount', 'part-listen']]
    .map(([h, s, col], i) => [rect(10 + i * 156, 20, 148, 90, { fill: col, op: 0.15, stroke: col, r: 10 }), text(84 + i * 156, 54, h, { weight: 600 }), text(84 + i * 156, 76, s, { size: 11, fill: 'ink-2' })]).flat(),
  text(320, 132, 'a cluster is only useful once you can say what it is, and what offer it gets', { size: 12, fill: 'muted' }),
]);

// ── Module 12 ────────────────────────────────────────────
/** Few cuts isolate an odd point; many cuts needed in the crowd. */
export const isolationCuts = () => {
  const r = rnd(21), pts = Array.from({ length: 40 }, () => [80 + gauss(r) * 22, 100 + gauss(r) * 22]);
  return svg(320, 220, [
    rect(10, 20, 300, 170, { fill: 'surface', stroke: 'line', r: 8 }),
    ...pts.map(([x, y]) => dot(x, y, 3.5, 'part-share', { op: 0.7 })), dot(260, 50, 6, 'hot'),
    line(210, 20, 210, 190, { stroke: 'hot', width: 2 }), line(210, 78, 310, 78, { stroke: 'hot', width: 2 }),
    text(262, 112, '2 cuts', { size: 13, fill: 'hot', weight: 600 }),
    ...[[60, 20, 60, 190], [10, 96, 210, 96], [60, 108, 210, 108], [92, 20, 92, 96], [76, 96, 76, 190], [60, 88, 92, 88]].map(([a, b, c2, d]) => line(a, b, c2, d, { stroke: 'part-share', width: 1, dash: '3 2' })),
    text(110, 208, 'someone in the crowd: many cuts', { size: 12, fill: 'muted' }),
    text(262, 208, 'the loner: few', { size: 12, fill: 'hot' }),
  ]);
};

/** Point, contextual and collective anomalies. */
export const anomalyTypes = () => svg(300, 210, [
  text(50, 18, 'point', { weight: 600, size: 13 }),
  ...[30, 34, 28, 36, 32].map((v, i) => rect(14 + i * 14, 150 - v, 10, v, { fill: 'part-share', op: 0.5, r: 1 })), rect(84, 30, 10, 120, { fill: 'hot', r: 1 }),
  text(150, 18, 'contextual', { weight: 600, size: 13 }),
  path('M110,130 q20,-60 40,-60 q20,0 40,60', { stroke: 'part-share', width: 2 }), dot(116, 92, 5, 'hot'), text(116, 80, '3 a.m.', { size: 11, fill: 'hot' }),
  text(250, 18, 'collective', { weight: 600, size: 13 }),
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => rect(214 + i * 9, 120 - (i > 2 && i < 7 ? 20 : 34) , 6, i > 2 && i < 7 ? 20 : 34, { fill: i > 2 && i < 7 ? 'hot' : 'part-share', op: 0.7, r: 1 })),
  text(50, 172, 'huge amount', { size: 11, fill: 'muted' }), text(150, 172, 'normal amount,', { size: 11, fill: 'muted' }), text(150, 186, 'odd time', { size: 11, fill: 'muted' }),
  text(250, 172, 'small transfers,', { size: 11, fill: 'muted' }), text(250, 186, 'one after another', { size: 11, fill: 'muted' }),
]);

/** z-score on amount alone misses the 3 a.m. transfer. */
export const zscoreMiss = () => {
  const r = rnd(33), amts = Array.from({ length: 60 }, () => 80 + gauss(r) * 30);
  return svg(300, 200, [
    line(20, 120, 284, 120, { stroke: 'line' }),
    ...amts.map((a, i) => dot(20 + a * 1.1, 112 - (i % 6) * 8, 3.5, 'part-share', { op: 0.6 })),
    dot(20 + 85 * 1.1, 64, 6, 'hot'), text(20 + 85 * 1.1, 52, 'GH₵ 85 at 3 a.m.', { size: 11, fill: 'hot' }),
    dot(272, 112, 6, 'hot'), text(268, 96, 'GH₵ 230', { size: 11, fill: 'hot', anchor: 'end' }),
    line(20 + 170 * 1.1, 30, 20 + 170 * 1.1, 124, { stroke: 'ink', dash: '4 3' }), text(20 + 170 * 1.1, 26, '|z| > 3', { size: 11 }),
    text(150, 150, 'amount only: the GH₵ 230 is caught,', { size: 12 }),
    text(150, 168, 'the 3 a.m. transfer looks perfectly normal', { size: 12, fill: 'bad' }),
  ]);
};

/** Path length in an isolation tree. */
export const isoTree = () => svg(640, 170, [
  ...[[320, 20], [200, 60], [440, 60], [140, 100], [260, 100], [100, 140], [180, 140]].map(([x, y], i, a) => dot(x, y, 7, 'part-share')),
  line(320, 20, 200, 60), line(320, 20, 440, 60), line(200, 60, 140, 100), line(200, 60, 260, 100), line(140, 100, 100, 140), line(140, 100, 180, 140),
  dot(440, 60, 9, 'hot'), text(456, 64, 'odd transfer: isolated at depth 1', { anchor: 'start', size: 12, fill: 'hot', weight: 600 }),
  dot(100, 140, 9, 'part-share'), text(84, 164, 'ordinary transfer: depth 3+', { size: 12, fill: 'muted' }),
  text(560, 140, 'short path = anomaly', { size: 13, weight: 600 }),
]);

// ── Module 13 ────────────────────────────────────────────
/** Sweeney's linkage attack: two "harmless" tables joined on quasi-identifiers. */
export const linkage = () => svg(640, 220, [
  text(140, 18, 'Hospital data (no names)', { weight: 600, size: 13 }),
  grid(10, 28, [['Birth date', 'Town', 'Sex', 'Diagnosis'], ['1991-03-14', 'Cape Coast', 'F', 'Diabetes'], ['1988-07-02', 'Elmina', 'M', 'Malaria']], { colW: [80, 80, 36, 70], hi: { '1,0': 'mark', '1,1': 'mark', '1,2': 'mark', '1,3': 'hot' } }),
  text(500, 18, 'Public list (with names)', { weight: 600, size: 13 }),
  grid(370, 28, [['Name', 'Birth date', 'Town', 'Sex'], ['Ama Owusu', '1991-03-14', 'Cape Coast', 'F'], ['Kojo Asare', '1979-11-30', 'Winneba', 'M']], { colW: [76, 76, 76, 30], hi: { '1,1': 'mark', '1,2': 'mark', '1,3': 'mark', '1,0': 'hot' } }),
  arrow(280, 50, 366, 50, { label: 'join' }),
  box(170, 130, 300, 50, { label: 'Ama Owusu has diabetes', sub: 'no name was ever in the hospital file', stroke: 'hot' }),
  text(320, 210, 'birth date + town + sex together point to one person', { size: 12, fill: 'muted' }),
]);

/** k-anonymity holds, but a homogeneous group still leaks the secret. */
export const crowds = () => svg(300, 210, [
  text(75, 18, 'k = 3, all same', { weight: 600, size: 13 }), text(225, 18, 'k = 3, varied', { weight: 600, size: 13 }),
  ...[0, 1, 2].map((i) => [person(40 + i * 34, 40), text(40 + i * 34, 108, 'HIV+', { size: 11, fill: 'bad', weight: 600 })]).flat(),
  ...[['Malaria', 'part-share'], ['Asthma', 'part-find'], ['HIV+', 'bad']].map(([d, col], i) => [person(182 + i * 44, 40), text(182 + i * 44, 108, d, { size: 10, fill: col, weight: 600 })]).flat(),
  line(150, 24, 150, 140, { stroke: 'line' }),
  text(75, 136, 'you know Ama is here', { size: 11, fill: 'muted' }), text(75, 152, '→ you know her diagnosis', { size: 11, fill: 'bad' }),
  text(225, 136, 'you know Ama is here', { size: 11, fill: 'muted' }), text(225, 152, '→ still 3 possibilities', { size: 11, fill: 'good' }),
  text(150, 190, 'ℓ-diversity asks for variety in each crowd', { size: 12 }),
]);

/** Differential privacy: noise hides whether one person is in the data. */
export const dpNoise = () => svg(640, 170, [
  text(160, 20, 'True counts', { weight: 600 }), text(480, 20, 'Released with noise', { weight: 600 }),
  rect(80, 140 - 102, 60, 102, { fill: 'part-share', op: 0.6 }), text(110, 158, 'with Ama: 102', { size: 12 }),
  rect(180, 140 - 101, 60, 101, { fill: 'part-share', op: 0.35 }), text(210, 158, 'without: 101', { size: 12 }),
  rect(400, 140 - 99, 60, 99, { fill: 'part-find', op: 0.6 }), text(430, 158, '99 ± a little', { size: 12 }),
  rect(500, 140 - 104, 60, 104, { fill: 'part-find', op: 0.35 }), text(530, 158, '104 ± a little', { size: 12 }),
  text(320, 80, '→', { size: 28, fill: 'muted' }),
  text(480, 32, 'the noise is bigger than one person’s effect', { size: 11, fill: 'muted' }),
]);

/** Fairness: compare error rates per group. */
export const fairness = () => svg(640, 150, [
  text(20, 24, 'Loan model: honest applicants wrongly refused', { anchor: 'start', weight: 600 }),
  ...[['Greater Accra', 0.06], ['Ashanti', 0.07], ['Northern', 0.19], ['Upper East', 0.21]].map(([g, v], i) => [
    text(130, 56 + i * 24, g, { anchor: 'end', size: 12 }), rect(140, 44 + i * 24, v * 2000, 16, { fill: v > 0.1 ? 'bad' : 'part-share', op: 0.7, r: 3 }), text(146 + v * 2000, 57 + i * 24, `${Math.round(v * 100)}%`, { anchor: 'start', size: 12, weight: 600 }),
  ]).flat(),
  text(620, 140, 'illustrative: check every group, not just the overall error', { anchor: 'end', size: 11, fill: 'muted' }),
]);
