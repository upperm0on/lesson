// Unit 3 drawings: modules 8–11 (ViewModel & architecture, storage, threads, network).
// drawings: see tools/DRAWINGS.md
import { svg, box, arrow, text, rect, dot, path, grid, line, c } from './kit.js';

// ── local helpers (not exported) ─────────────────────────
/** A phone outline; returns parts. Screen is inset by 5 px (top/bottom 12). */
const phoneShape = (x, y, w, h) => [
  rect(x, y, w, h, { fill: 'phone-body', r: 12 }),
  rect(x + 5, y + 12, w - 10, h - 24, { fill: 'phone-screen', r: 4 }),
];
/** Vertical text, read bottom-to-top. */
const vtext = (x, y, s, { fill = 'muted', size = 12, weight = 400 } = {}) =>
  `<text x="${x}" y="${y}" transform="rotate(-90 ${x} ${y})" text-anchor="middle" style="fill:${c(fill)};font-size:${size}px;font-weight:${weight}">${s}</text>`;
/** Polyline with an arrowhead at the end. pts: [[x,y], ...]. */
const elbow = (pts, { stroke = 'ink-2', dash = '' } = {}) =>
  `<polyline points="${pts.map((p) => p.join(',')).join(' ')}" marker-end="url(#ah)" style="fill:none;stroke:${c(stroke)};stroke-width:1.6${dash ? `;stroke-dasharray:${dash}` : ''}"/>`;
/** A green tick or a red cross centred on (x, y). */
const mark = (x, y, ok, s = 7) => ok
  ? path(`M${x - s},${y} l${s * 0.7},${s * 0.8} l${s * 1.3},${-s * 1.6}`, { stroke: 'good', width: 3 })
  : path(`M${x - s * 0.8},${y - s * 0.8} l${s * 1.6},${s * 1.6} M${x + s * 0.8},${y - s * 0.8} l${-s * 1.6},${s * 1.6}`, { stroke: 'bad', width: 3 });
/** A database cylinder. */
const cylinder = (x, y, w, h, { fill = 'surface', stroke = 'part-find' } = {}) => [
  path(`M${x},${y + 8} v${h - 16} a${w / 2},8 0 0,0 ${w},0 v${-(h - 16)}`, { fill, stroke, width: 1.6 }),
  path(`M${x},${y + 8} a${w / 2},8 0 1,0 ${w},0 a${w / 2},8 0 1,0 ${-w},0`, { fill: 'bg-2', stroke, width: 1.6 }),
];
/** A server rack. */
const server = (x, y, w, h) => [
  rect(x, y, w, h, { fill: 'bg-2', stroke: 'ink-2', r: 6 }),
  ...[0, 1, 2].map((k) => [line(x + 8, y + 14 + k * (h - 20) / 3, x + w - 16, y + 14 + k * (h - 20) / 3, { stroke: 'muted' }), dot(x + w - 9, y + 14 + k * (h - 20) / 3, 2.5, 'good')]).flat(),
];

// ── Module 8 · ViewModel & architecture ──────────────────
/** The ViewModel's life spans two Activities across a rotation. */
export const vmOutlives = () => svg(300, 200, [
  text(20, 30, 'Activity #1', { anchor: 'start', size: 12, fill: 'muted' }),
  rect(20, 38, 112, 26, { fill: 'part-share', op: 0.35, stroke: 'part-share', r: 6 }),
  mark(124, 51, false, 6),
  text(268, 30, 'Activity #2', { anchor: 'end', size: 12, fill: 'muted' }),
  rect(144, 38, 124, 26, { fill: 'part-share', op: 0.35, stroke: 'part-share', r: 6 }),
  line(138, 12, 138, 150, { stroke: 'hot', dash: '4 3' }),
  text(138, 166, 'rotate', { size: 12, fill: 'hot', weight: 600 }),
  rect(20, 92, 248, 30, { fill: 'accent', op: 0.85, r: 6 }),
  text(80, 112, 'ViewModel', { fill: 'accent-ink', weight: 600, size: 13 }),
  line(268, 84, 268, 130, { stroke: 'ink-2', width: 2 }),
  text(268, 146, 'user leaves', { anchor: 'end', size: 12, fill: 'ink-2' }),
  text(278, 112, '✕', { size: 13, fill: 'ink-2', anchor: 'start' }),
  arrow(20, 186, 280, 186, { stroke: 'muted' }),
  text(20, 180, 'time', { anchor: 'start', size: 12, fill: 'muted' }),
  text(230, 180, 'onCleared()', { size: 12, fill: 'ink-2' }),
]);

/** Three layers, small. */
export const layersMini = () => svg(300, 200, [
  box(56, 10, 188, 52, { label: 'UI', sub: 'screen + ViewModel', stroke: 'part-share' }),
  rect(56, 76, 188, 40, { fill: 'surface', stroke: 'muted', r: 10, dash: '5 4' }),
  text(150, 101, 'Domain (optional)', { size: 13, fill: 'muted' }),
  box(56, 130, 188, 52, { label: 'Data', sub: 'repository → Room, network', stroke: 'part-find' }),
  arrow(28, 182, 28, 14, { stroke: 'good' }), vtext(18, 98, 'state up', { fill: 'good' }),
  arrow(272, 14, 272, 182, { stroke: 'accent' }), vtext(290, 98, 'events down', { fill: 'accent' }),
]);

/** Google's recommended app architecture. */
export const architecture = () => svg(640, 316, [
  // UI layer
  rect(20, 14, 470, 88, { fill: 'surface', stroke: 'part-share', r: 12, width: 2 }),
  text(36, 36, 'UI layer', { anchor: 'start', weight: 600, fill: 'part-share' }),
  box(36, 48, 190, 42, { label: 'Activity / composables', weight: 400 }),
  box(280, 48, 190, 42, { label: 'ViewModel' }),
  arrow(230, 62, 276, 62), arrow(276, 78, 230, 78),
  // Domain
  rect(20, 116, 470, 60, { fill: 'surface', stroke: 'muted', r: 12, dash: '6 4' }),
  text(36, 138, 'Domain layer', { anchor: 'start', weight: 600, fill: 'muted' }),
  text(36, 156, '(optional)', { anchor: 'start', size: 12, fill: 'muted' }),
  box(280, 126, 190, 40, { label: 'Use cases', weight: 400, stroke: 'muted' }),
  // Data
  rect(20, 190, 470, 114, { fill: 'surface', stroke: 'part-find', r: 12, width: 2 }),
  text(36, 212, 'Data layer', { anchor: 'start', weight: 600, fill: 'part-find' }),
  box(280, 200, 190, 38, { label: 'Repository' }),
  box(250, 258, 110, 36, { label: 'Room', sub: '', weight: 400 }),
  box(374, 258, 110, 36, { label: 'Network', weight: 400 }),
  arrow(340, 238, 310, 256), arrow(410, 238, 428, 256),
  line(375, 90, 375, 126, { stroke: 'muted', dash: '3 3' }), line(375, 166, 375, 200, { stroke: 'muted', dash: '3 3' }),
  // flows
  arrow(530, 296, 530, 22, { stroke: 'good' }), vtext(518, 160, 'state flows up', { fill: 'good', size: 13, weight: 600 }),
  arrow(590, 22, 590, 296, { stroke: 'accent' }), vtext(612, 160, 'events flow down', { fill: 'accent', size: 13, weight: 600 }),
]);

/** Which home keeps data through rotation and process death. */
export const survivalTable = () => {
  const rows = [['Field in the Activity', 0, 0], ['ViewModel', 1, 0], ['SavedStateHandle (small values)', 1, 1], ['Room database', 1, 1]];
  const x = 40, y = 14, w = [300, 140, 140], rh = 40;
  return svg(640, 222, [
    grid(x, y, [['Where data lives', 'Rotation', 'Process death'], ...rows.map((r) => [r[0], '', ''])], { colW: w, rowH: rh, size: 14 }),
    ...rows.map((r, i) => [mark(x + w[0] + w[1] / 2, y + rh * (i + 1) + rh / 2, !!r[1], 8), mark(x + w[0] + w[1] + w[2] / 2, y + rh * (i + 1) + rh / 2, !!r[2], 8)]).flat(),
  ]);
};

// ── Module 9 · Storage ───────────────────────────────────
/** RAM is wiped with the process; disk is kept. */
export const memoryVsDisk = () => svg(300, 200, [
  rect(10, 12, 134, 120, { fill: 'surface', stroke: 'warn', r: 12, width: 2, dash: '6 4' }),
  text(77, 36, 'Memory (RAM)', { weight: 600, size: 14 }),
  ...['variables', 'ViewModel', 'state'].map((s, i) => text(77, 64 + i * 22, s, { size: 13, fill: 'ink-2' })),
  text(77, 156, 'cleared when the', { size: 12, fill: 'bad' }), text(77, 172, 'process ends', { size: 12, fill: 'bad' }),
  rect(156, 12, 134, 120, { fill: 'bg-2', stroke: 'part-find', r: 12, width: 2 }),
  text(223, 36, 'Disk', { weight: 600, size: 14 }),
  ...['Room', 'DataStore', 'files'].map((s, i) => text(223, 64 + i * 22, s, { size: 13, fill: 'ink-2' })),
  text(223, 156, 'kept', { size: 13, fill: 'good', weight: 600 }),
]);

/** Settings in DataStore, records in Room. */
export const datastoreVsRoom = () => svg(300, 200, [
  text(68, 24, 'DataStore', { weight: 600, size: 14 }),
  grid(8, 38, [['currency', 'GHS'], ['show_usd', 'true']], { colW: [74, 46], rowH: 26, head: false, size: 12 }),
  text(68, 120, 'one value', { size: 12, fill: 'muted' }), text(68, 136, 'per key', { size: 12, fill: 'muted' }),
  text(222, 24, 'Room', { weight: 600, size: 14 }),
  grid(150, 38, [['id', 'name', 'price'], ['1', 'Rice', '85'], ['2', 'Gari', '30'], ['3', 'Oil', '42']], { colW: [28, 56, 60], rowH: 26, size: 12 }),
  text(222, 164, 'rows you search', { size: 12, fill: 'muted' }), text(222, 180, 'and sort', { size: 12, fill: 'muted' }),
  line(140, 30, 140, 186, { stroke: 'line' }),
]);

/** Room's three parts. */
export const roomParts = () => svg(640, 230, [
  // Entity
  rect(16, 20, 150, 150, { fill: 'surface', stroke: 'part-find', r: 12, width: 2 }),
  text(91, 44, '@Entity', { weight: 600, fill: 'code-ann' }), text(91, 62, 'a table', { size: 12, fill: 'muted' }),
  grid(30, 78, [['id', 'name', 'price'], ['', '', ''], ['', '', '']], { colW: [30, 50, 42], rowH: 22, size: 12 }),
  // Dao
  rect(214, 20, 170, 150, { fill: 'surface', stroke: 'part-think', r: 12, width: 2 }),
  text(299, 44, '@Dao', { weight: 600, fill: 'code-ann' }), text(299, 62, 'the queries', { size: 12, fill: 'muted' }),
  ...['getAll()', 'insert(item)', 'delete(item)'].map((s, i) => text(232, 92 + i * 22, s, { anchor: 'start', size: 13, fill: 'ink-2' })),
  // Database
  rect(432, 20, 150, 150, { fill: 'surface', stroke: 'part-share', r: 12, width: 2 }),
  text(507, 44, '@Database', { weight: 600, fill: 'code-ann' }), text(507, 62, 'ties them together', { size: 12, fill: 'muted' }),
  text(507, 100, 'entities = [Item]', { size: 13, fill: 'ink-2' }),
  text(507, 126, 'version = 2', { size: 13, fill: 'hot', weight: 600 }),
  // arrows
  arrow(212, 95, 170, 95), text(191, 86, 'uses', { size: 12, fill: 'muted' }),
  arrow(430, 95, 388, 95), text(409, 86, 'gives', { size: 12, fill: 'muted' }),
  arrow(584, 95, 602, 95), text(620, 100, 'app', { size: 13, weight: 600 }),
  // build-time check
  mark(236, 200, true, 6), text(250, 205, 'SQL checked against the table when you build', { anchor: 'start', size: 13, fill: 'good' }),
]);

const V1 = [['id', 'name', 'price'], ['1', 'Rice', '85'], ['2', 'Gari', '30'], ['3', 'Oil', '42']];
const V2 = V1.map((r, i) => [...r, i ? '' : 'market']);
/** v1 table migrated to v2: same rows, new empty column. */
export const migrationMini = () => svg(300, 200, [
  text(53, 20, 'v1', { weight: 600 }),
  grid(8, 30, V1.map((r) => r.slice(1)), { colW: [46, 44], rowH: 24, size: 12 }),
  arrow(106, 78, 132, 78, { stroke: 'good' }),
  text(215, 20, 'v2', { weight: 600 }),
  grid(140, 30, V2.map((r) => r.slice(1)), { colW: [46, 44, 60], rowH: 24, size: 12, hi: { '0,2': 'mark', '1,2': 'code-hl', '2,2': 'code-hl', '3,2': 'code-hl' } }),
  text(150, 152, 'ADD COLUMN market', { size: 12, fill: 'code-kw', weight: 600 }),
  text(150, 178, 'same 3 rows: Esi’s data kept', { size: 12, fill: 'good' }),
]);

/** The three outcomes of a schema change. */
export const migration = () => {
  const cw = [30, 70, 50, 70];
  return svg(640, 304, [
    text(20, 30, 'Esi’s phone: v1', { anchor: 'start', weight: 600 }),
    grid(20, 40, V1, { colW: cw.slice(0, 3), rowH: 24, size: 13 }),
    line(170, 88, 214, 88, { stroke: 'ink-2' }), line(214, 74, 214, 262, { stroke: 'ink-2' }),
    // 1: migration
    arrow(214, 74, 370, 74, { stroke: 'good' }), text(292, 64, 'Migration(1, 2)', { size: 12, fill: 'good', weight: 600 }),
    text(380, 22, 'v2: data kept', { anchor: 'start', weight: 600, fill: 'good' }),
    grid(380, 30, V2, { colW: cw, rowH: 22, size: 13, hi: { '0,3': 'mark', '1,3': 'code-hl', '2,3': 'code-hl', '3,3': 'code-hl' } }),
    text(380, 136, 'ALTER TABLE items ADD COLUMN market', { anchor: 'start', size: 12, fill: 'code-kw' }),
    // 2: nothing
    arrow(214, 190, 370, 190, { stroke: 'bad' }), text(292, 180, 'no migration', { size: 12, fill: 'bad', weight: 600 }),
    box(376, 168, 244, 44, { label: 'Crash on startup', sub: 'IllegalStateException', stroke: 'bad' }),
    // 3: destructive
    arrow(214, 262, 370, 262, { stroke: 'warn' }), text(292, 252, 'destructive fallback', { size: 12, fill: 'warn', weight: 600 }),
    grid(380, 240, [V2[0]], { colW: cw, rowH: 22, size: 13 }),
    text(380, 284, '0 rows: all her data is gone', { anchor: 'start', size: 12, fill: 'warn' }),
  ]);
};

// ── Module 10 · Threads ──────────────────────────────────
/** One main thread; a long job blocks the queue. */
export const mainQueue = () => svg(300, 200, [
  rect(10, 72, 76, 34, { fill: 'bg-2', stroke: 'ink-2', r: 4 }),
  `<circle cx="48" cy="40" r="9" style="fill:${c('ink-2')}"/>`, path('M34,72 q14,-26 28,0 z', { fill: 'ink-2', stroke: 'none' }),
  text(48, 124, 'main thread', { size: 12, weight: 600 }),
  rect(100, 32, 190, 74, { fill: 'hot', op: 0.2, stroke: 'hot', r: 8, width: 2 }),
  text(195, 66, '3-second job', { size: 14, weight: 600 }),
  text(195, 86, 'blocking', { size: 12, fill: 'hot' }),
  arrow(98, 88, 88, 88),
  ...['tap', 'frame', 'tap', 'frame'].map((s, i) => [rect(66 + i * 58, 146, 50, 30, { fill: 'surface', stroke: 'line', r: 6 }), text(91 + i * 58, 166, s, { size: 12, fill: 'muted' })]).flat(),
  arrow(62, 161, 40, 132, { stroke: 'muted', dash: '3 3' }),
  text(178, 194, 'waiting…', { size: 12, fill: 'muted' }),
]);

/** Frames under 16.7 ms, then jank, then ANR. */
export const frameBudget = () => {
  const base = 160, budget = 44;
  const ok = [26, 32, 22, 36, 30, 24, 34, 28, 38, 26, 30, 24];
  return svg(640, 236, [
    line(40, base - budget, 620, base - budget, { stroke: 'good', dash: '5 4' }),
    text(44, base - budget - 8, '16.7 ms per frame', { anchor: 'start', size: 12, fill: 'good', weight: 600 }),
    ...ok.map((h, i) => rect(48 + i * 16, base - h, 11, h, { fill: 'good', op: 0.75, r: 2 })),
    ...Array.from({ length: 22 }, (_, i) => rect(250 + i * 16, base - 30, 11, 30, { fill: 'surface', stroke: 'bad', r: 2, dash: '3 2' })),
    text(420, 96, 'jank: frames missed', { size: 13, fill: 'bad', weight: 600 }),
    rect(246, base + 10, 374, 22, { fill: 'hot', op: 0.25, stroke: 'hot', r: 4 }),
    text(256, base + 26, 'long job on the main thread', { anchor: 'start', size: 12, fill: 'ink' }),
    text(48, base + 26, 'smooth', { anchor: 'start', size: 12, fill: 'muted' }),
    line(560, 40, 560, base + 40, { stroke: 'bad', width: 2.5 }),
    text(560, 30, '≈ 5 s: ANR', { size: 13, fill: 'bad', weight: 700 }),
    text(250, 60, 'user taps', { size: 12, fill: 'ink-2', anchor: 'start' }), arrow(262, 64, 252, 110, { stroke: 'muted' }),
    arrow(40, base + 50, 620, base + 50, { stroke: 'muted' }), text(620, base + 68, 'time', { anchor: 'end', size: 12, fill: 'muted' }),
  ]);
};

/** Main, IO and Default lanes; a job hops to IO and back. */
export const dispatch = ({ mini = false } = {}) => {
  const W = mini ? 300 : 640, H = mini ? 200 : 250;
  const lx = mini ? 98 : 170, lw = W - lx - 8, lh = mini ? 44 : 56, gap = mini ? 18 : 22, top = mini ? 10 : 16;
  const lanes = [['Main', 'UI', 'part-share'], ['IO', 'disk, network', 'part-find'], ['Default', 'heavy maths', 'part-think']];
  const ly = (i) => top + i * (lh + gap);
  const parts = lanes.map(([n, s, col], i) => [
    rect(lx, ly(i), lw, lh, { fill: col, op: 0.1, stroke: col, r: 8 }),
    text(8, ly(i) + lh / 2 - 1, n, { anchor: 'start', weight: 600, size: mini ? 14 : 15, fill: col }),
    text(8, ly(i) + lh / 2 + 15, s, { anchor: 'start', size: 12, fill: 'muted' }),
  ]).flat();
  if (mini) {
    parts.push(
      box(lx + 6, ly(0) + 8, 48, 28, { label: 'tap', weight: 400 }),
      box(lx + 60, ly(1) + 8, 70, 28, { label: 'load', stroke: 'part-find' }),
      box(lx + 136, ly(0) + 8, 52, 28, { label: 'show', weight: 400 }),
      arrow(lx + 36, ly(0) + 36, lx + 70, ly(1) + 6), arrow(lx + 122, ly(1) + 6, lx + 152, ly(0) + 36, { stroke: 'good' }),
      box(lx + 60, ly(2) + 8, 70, 28, { label: 'sort', weight: 400, stroke: 'line' }),
    );
  } else {
    parts.push(
      box(lx + 10, ly(0) + 10, 110, 36, { label: 'tap Refresh', weight: 400 }),
      box(lx + 342, ly(0) + 10, 110, 36, { label: 'show rates', weight: 400 }),
      box(lx + 186, ly(1) + 10, 140, 36, { label: 'download rates', stroke: 'part-find' }),
      arrow(lx + 80, ly(0) + 46, lx + 200, ly(1) + 8),
      text(lx + 8, ly(1) + 44, 'withContext(Dispatchers.IO)', { anchor: 'start', size: 12, fill: 'code-kw' }),
      arrow(lx + 316, ly(1) + 8, lx + 380, ly(0) + 46, { stroke: 'good' }),
      text(lx + 334, ly(1) + 26, 'result back:', { anchor: 'start', size: 12, fill: 'good' }),
      text(lx + 334, ly(1) + 42, 'return / postValue', { anchor: 'start', size: 12, fill: 'code-kw' }),
      box(lx + 186, ly(2) + 10, 140, 36, { label: 'sort 10,000 prices', weight: 400, stroke: 'line' }),
      text(lx + 322, ly(2) + 33, 'Dispatchers.Default', { anchor: 'start', size: 12, fill: 'code-kw' }),
    );
  }
  return svg(W, H, parts);
};

// ── Module 11 · Network ──────────────────────────────────
/** Request, JSON response, object. */
export const httpExchange = ({ mini = false } = {}) => {
  if (mini) return svg(300, 200, [
    ...phoneShape(10, 10, 46, 88),
    ...server(244, 20, 46, 70),
    arrow(62, 38, 238, 38, { stroke: 'accent' }), text(150, 30, 'GET …/latest/GHS', { size: 12, fill: 'accent' }),
    arrow(238, 72, 62, 72, { stroke: 'good' }), text(150, 90, '200 OK + JSON', { size: 12, fill: 'good' }),
    rect(10, 116, 184, 70, { fill: 'code-bg', stroke: 'line', r: 8 }),
    text(18, 140, '{"base_code": "GHS",', { anchor: 'start', size: 12, fill: 'code-str' }),
    text(18, 162, ' "rates": {"USD": …}}', { anchor: 'start', size: 12, fill: 'code-str' }),
    arrow(196, 151, 212, 151),
    box(216, 128, 76, 46, { label: 'Rates', sub: 'object', stroke: 'part-share' }),
  ]);
  const json = [['{', ''], ['  "result": ', '"success",'], ['  "base_code": ', '"GHS",'], ['  "rates": {', ''], ['    "USD": ', '0.064,'], ['    "EUR": ', '0.055, …'], ['  }', ''], ['}', '']];
  const fields = [['val result: String', 1], ['val base_code: String', 2], ['val rates: Map<String, Double>', 3]];
  return svg(640, 326, [
    ...phoneShape(20, 14, 60, 112),
    ...server(560, 26, 60, 90),
    arrow(88, 48, 552, 48, { stroke: 'accent' }), text(320, 40, 'GET https://open.er-api.com/v6/latest/GHS', { size: 13, fill: 'accent', weight: 600 }),
    arrow(552, 92, 88, 92, { stroke: 'good' }), text(320, 112, '200 OK · body: JSON text', { size: 13, fill: 'good', weight: 600 }),
    rect(20, 140, 250, 176, { fill: 'code-bg', stroke: 'line', r: 8 }),
    ...json.map(([k, v], i) => `<text x="34" y="${162 + i * 20}" style="font-size:13px;white-space:pre"><tspan style="fill:${c(i >= 1 && i <= 3 ? 'accent' : 'ink-2')}">${k.replace(/"/g, '&quot;')}</tspan><tspan style="fill:${c('code-num')}">${v.replace(/"/g, '&quot;')}</tspan></text>`),
    rect(370, 170, 250, 120, { fill: 'surface', stroke: 'part-share', r: 8, width: 2 }),
    text(384, 192, 'data class Rates(', { anchor: 'start', size: 13, fill: 'code-kw', weight: 600 }),
    ...fields.map(([f], i) => text(396, 218 + i * 22, f, { anchor: 'start', size: 13, fill: 'ink-2' })),
    text(384, 282, ')', { anchor: 'start', size: 13, fill: 'code-kw' }),
    ...fields.map(([, j], i) => path(`M272,${158 + j * 20} C320,${158 + j * 20} 300,${214 + i * 22} 390,${214 + i * 22}`, { stroke: 'accent', dash: '4 3' })),
    text(320, 160, 'matched by name', { size: 12, fill: 'accent' }),
  ]);
};

/** Loading, ready, error. */
export const uiStates = ({ mini = false } = {}) => {
  const pw = mini ? 90 : 150, ph = mini ? 156 : 214, gap = mini ? 6 : 60, x0 = mini ? 9 : 35, y0 = 8;
  const W = mini ? 300 : 640, H = mini ? 196 : 262;
  const fs = mini ? 12 : 14;
  const parts = [];
  ['Loading', 'Ready', 'Error'].forEach((name, i) => {
    const x = x0 + i * (pw + gap), cx = x + pw / 2, cy = y0 + ph / 2;
    parts.push(...phoneShape(x, y0, pw, ph));
    if (i === 0) parts.push(`<circle cx="${cx}" cy="${cy - 6}" r="${mini ? 14 : 22}" style="fill:none;stroke:${c('line')};stroke-width:4"/>`,
      path(`M${cx},${cy - 6 - (mini ? 14 : 22)} a${mini ? 14 : 22},${mini ? 14 : 22} 0 0,1 ${mini ? 14 : 22},${mini ? 14 : 22}`, { stroke: 'accent', width: 4 }));
    if (i === 1) {
      ['USD 0.064', 'EUR 0.055', 'GBP 0.048'].forEach((r, k) => parts.push(text(cx, y0 + (mini ? 44 : 60) + k * (mini ? 20 : 30), r, { size: fs, fill: 'ink' })));
      parts.push(rect(cx - (mini ? 38 : 44), y0 + ph - (mini ? 44 : 60), mini ? 76 : 88, mini ? 20 : 24, { fill: 'warn', op: 0.18, stroke: 'warn', r: 10 }),
        text(cx, y0 + ph - (mini ? 30 : 43), 'from cache', { size: 12, fill: 'warn' }));
    }
    if (i === 2) {
      parts.push(text(cx, cy - (mini ? 28 : 30), mini ? 'No' : 'No connection', { size: fs, fill: 'bad', weight: mini ? 400 : 600 }));
      if (mini) parts.push(text(cx, cy - 12, 'connection', { size: fs, fill: 'bad' }));
      parts.push(box(cx - (mini ? 28 : 40), cy + 4, mini ? 56 : 80, mini ? 26 : 34, { label: 'Retry', fill: 'accent', stroke: 'accent', r: 13 }).replace(`fill:${c('ink')};font-weight`, `fill:${c('accent-ink')};font-weight`));
    }
    parts.push(text(cx, y0 + ph + (mini ? 22 : 24), mini ? name : ['Loading', 'Success(rates)', 'Error(message)'][i], { size: mini ? 13 : 14, weight: 600, fill: ['muted', 'good', 'bad'][i] }));
  });
  return svg(W, H, parts);
};

/** UI reads the database; the network only writes into it. */
export const offlineFirst = ({ mini = false } = {}) => {
  if (mini) return svg(300, 200, [
    ...phoneShape(8, 20, 86, 130),
    ...['USD 0.064', 'EUR 0.055'].map((r, k) => text(51, 62 + k * 20, r, { size: 12 })),
    text(51, 172, 'UI', { weight: 600, size: 13 }),
    ...cylinder(124, 46, 66, 78),
    text(157, 92, 'Room', { weight: 600, size: 13 }),
    text(157, 146, 'source of truth', { size: 12, fill: 'part-find' }),
    arrow(122, 85, 98, 85, { stroke: 'good' }),
    ...server(246, 52, 44, 64),
    arrow(244, 85, 192, 85, { stroke: 'muted', dash: '5 4' }),
    mark(218, 85, false, 7),
    text(268, 140, 'offline', { size: 12, fill: 'bad' }),
    text(10, 192, 'screen still shows the saved rates', { size: 12, fill: 'good', anchor: 'start' }),
  ]);
  return svg(640, 256, [
    ...phoneShape(20, 16, 132, 200),
    ...['USD 0.064', 'EUR 0.055', 'GBP 0.048'].map((r, k) => text(86, 66 + k * 26, r, { size: 14 })),
    rect(30, 160, 112, 38, { fill: 'warn', op: 0.15, stroke: 'warn', r: 6 }),
    text(86, 175, 'rates from', { size: 12, fill: 'warn' }), text(86, 191, 'yesterday 18:00', { size: 12, fill: 'warn' }),
    text(86, 240, 'UI', { weight: 600 }),
    ...cylinder(262, 60, 120, 110),
    text(322, 118, 'Room', { weight: 600, size: 15 }),
    text(322, 196, 'single source of truth', { size: 13, fill: 'part-find', weight: 600 }),
    arrow(258, 116, 158, 116, { stroke: 'good' }), text(208, 106, 'observe', { size: 13, fill: 'good' }),
    ...server(540, 70, 80, 90),
    text(580, 184, 'Network (API)', { size: 13, weight: 600 }),
    arrow(534, 116, 388, 116, { stroke: 'muted', dash: '6 4' }), text(461, 106, 'refresh: write only', { size: 13, fill: 'muted' }),
    mark(461, 130, false, 8), text(461, 160, 'offline', { size: 13, fill: 'bad', weight: 600 }),
  ]);
};
