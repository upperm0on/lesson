// Drawings for modules 1–4: APK, Java/Kotlin, screens, lists. Specs: tools/DRAWINGS.md
import { svg, box, arrow, text, rect, dot, path, line, c } from './kit.js';

// ── local helpers ─────────────────────────────────────────
/** Phone outline; returns the frame. Screen inset: 6 at the sides, 14 top and bottom (swapped when land). */
const phone = (x, y, w, h, { land = false } = {}) => {
  const [sx, sy] = land ? [14, 6] : [6, 14];
  return `${rect(x, y, w, h, { fill: 'phone-body', r: 14 })}${rect(x + sx, y + sy, w - 2 * sx, h - 2 * sy, { fill: 'phone-screen', r: 4 })}`;
};
const screenOf = (x, y, w, h, land = false) => (land ? { x: x + 14, y: y + 6, w: w - 28, h: h - 12 } : { x: x + 6, y: y + 14, w: w - 12, h: h - 28 });
/** Curved arrow (path with arrowhead). */
const curve = (d, { stroke = 'ink-2', dash = '', width = 1.6 } = {}) =>
  `<path d="${d}" marker-end="url(#ah)" style="fill:none;stroke:${c(stroke)};stroke-width:${width}${dash ? `;stroke-dasharray:${dash}` : ''}"/>`;
/** Two-headed arrow. */
const both = (x1, y1, x2, y2, { stroke = 'ink-2' } = {}) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-start="url(#ah)" marker-end="url(#ah)" style="stroke:${c(stroke)};stroke-width:1.6"/>`;
/** Small labelled node (12–13px text), for trees and compact chains. */
const node = (x, y, w, h, label, { fill = 'surface', stroke = 'line', size = 13, weight = 600, sub = '', ink = 'ink' } = {}) => [
  rect(x, y, w, h, { fill, stroke, r: 7 }),
  text(x + w / 2, y + h / 2 + (sub ? -2 : 5), label, { size, weight, fill: ink }),
  sub ? text(x + w / 2, y + h / 2 + 13, sub, { size: 11, fill: 'muted' }) : '',
].join('');
const fileIcon = (x, y, fill = 'surface', stroke = 'ink-2') => path(`M${x},${y} h9 l4,4 v12 h-13 z`, { fill, stroke, width: 1.2 });
const folderIcon = (x, y, fill = 'paper') => path(`M${x},${y + 3} h5 l2,-3 h7 v3 h3 v12 h-17 z`, { fill, stroke: 'ink-2', width: 1.2 });
const lock = (x, y, stroke = 'good') => [
  path(`M${x + 2},${y + 6} v-3 a4,4 0 0 1 8,0 v3`, { stroke, width: 1.6 }),
  rect(x, y + 6, 12, 9, { fill: stroke, r: 2 }),
].join('');
const key = (x, y, stroke = 'warn') => [
  `<circle cx="${x + 5}" cy="${y + 5}" r="4.5" style="fill:none;stroke:${c(stroke)};stroke-width:2"/>`,
  line(x + 9.5, y + 5, x + 22, y + 5, { stroke, width: 2 }),
  line(x + 18, y + 5, x + 18, y + 9, { stroke, width: 2 }),
  line(x + 21, y + 5, x + 21, y + 9, { stroke, width: 2 }),
].join('');
const cross = (x, y, s = 7, stroke = 'bad', width = 2.4) => line(x - s, y - s, x + s, y + s, { stroke, width }) + line(x - s, y + s, x + s, y - s, { stroke, width });

// ── Module 1 · What's inside an APK ──────────────────────
/** An APK is a zip: the fixed files inside, no source. */
export const apkTree = () => {
  const rows = [
    ['file', 'AndroidManifest.xml'],
    ['dex', 'classes.dex'],
    ['folder', 'res/'],
    ['file', 'resources.arsc'],
    ['folder', 'META-INF/'],
  ];
  return svg(300, 200, [
    // the zip
    rect(14, 56, 70, 58, { fill: 'paper', stroke: 'ink-2', r: 6 }),
    path('M14,62 v-10 h24 l6,6 h40', { stroke: 'ink-2', fill: 'paper', width: 1.5 }),
    ...[0, 1, 2, 3, 4, 5].map((i) => rect(45, 60 + i * 8, 8, 4, { fill: i % 2 ? 'ink-2' : 'muted', r: 1 })),
    text(49, 134, 'app.apk', { weight: 600, size: 13 }),
    text(49, 150, '(a zip)', { size: 12, fill: 'muted' }),
    path('M90,85 C100,85 100,30 112,30', { stroke: 'line', width: 1.5 }),
    path('M90,85 C100,85 100,140 112,140', { stroke: 'line', width: 1.5 }),
    ...rows.map(([kind, name], i) => {
      const y = 18 + i * 27;
      if (kind === 'dex') return [rect(112, y - 3, 176, 25, { fill: 'accent', op: 0.14, stroke: 'accent', r: 6 }), fileIcon(119, y + 2, 'accent', 'accent'), text(140, y + 14, name, { anchor: 'start', weight: 700, size: 13, fill: 'accent' }), text(282, y + 14, 'your code', { anchor: 'end', size: 11, fill: 'accent' })].join('');
      return [kind === 'folder' ? folderIcon(118, y + 3) : fileIcon(119, y + 2), text(140, y + 14, name, { anchor: 'start', size: 13, fill: 'ink-2' }), name === 'META-INF/' ? lock(222, y + 1) : ''].join('');
    }),
    line(112, 160, 288, 160, { stroke: 'line', dash: '3 3' }),
    cross(122, 180, 5),
    text(136, 185, 'no .kt or .java files', { anchor: 'start', size: 13, fill: 'bad' }),
  ]);
};

/** Source → bytecode → DEX. */
export const pipelineMini = () => svg(300, 200, [
  text(102, 58, 'kotlinc / javac', { size: 12, fill: 'muted' }),
  text(198, 58, 'D8', { size: 12, fill: 'muted', weight: 600 }),
  node(2, 76, 86, 48, '.kt / .java', { size: 13 }),
  arrow(90, 100, 114, 100),
  node(116, 76, 68, 48, '.class', { size: 13 }),
  arrow(186, 100, 210, 100),
  node(212, 76, 86, 48, 'classes.dex', { size: 12, fill: 'surface', stroke: 'accent', ink: 'accent' }),
  text(45, 146, 'source', { size: 12, fill: 'muted' }),
  text(150, 146, 'bytecode', { size: 12, fill: 'muted' }),
  text(255, 146, 'DEX', { size: 12, fill: 'muted' }),
]);

/** Full build: code and resources, zipped and signed. */
export const buildPipeline = () => svg(640, 320, [
  // code row
  node(6, 20, 120, 36, 'MainActivity.kt'),
  node(6, 70, 120, 36, 'Item.java'),
  arrow(128, 38, 146, 38), arrow(128, 88, 146, 88),
  node(148, 20, 70, 36, 'kotlinc', { fill: 'bg-2' }),
  node(148, 70, 70, 36, 'javac', { fill: 'bg-2' }),
  arrow(220, 38, 240, 52), arrow(220, 88, 240, 74),
  node(242, 35, 76, 56, '.class', { sub: 'bytecode' }),
  arrow(320, 63, 336, 63),
  node(338, 35, 84, 56, 'D8', { fill: 'bg-2', sub: 'R8 in release' }),
  arrow(424, 63, 440, 63),
  node(442, 35, 90, 56, 'classes.dex', { stroke: 'accent', ink: 'accent' }),
  // resources row
  node(6, 176, 120, 36, 'res/'),
  node(6, 226, 120, 36, 'Manifest'),
  arrow(128, 194, 166, 210), arrow(128, 244, 166, 226),
  node(168, 190, 80, 56, 'AAPT2', { fill: 'bg-2' }),
  arrow(250, 218, 440, 218),
  node(442, 190, 90, 56, 'resources', { sub: '.arsc' }),
  // zip, sign, install
  arrow(534, 70, 562, 112), arrow(534, 210, 562, 132),
  node(564, 104, 70, 34, 'zip'),
  arrow(599, 140, 599, 156),
  rect(564, 158, 70, 34, { fill: 'surface', stroke: 'warn', r: 7 }),
  key(570, 170),
  text(612, 180, 'sign', { size: 13, weight: 600 }),
  arrow(599, 194, 599, 210),
  node(564, 212, 70, 34, 'app.apk', { stroke: 'good' }),
  arrow(599, 248, 599, 262),
  rect(584, 264, 30, 50, { fill: 'phone-body', r: 6 }),
  rect(587, 270, 24, 38, { fill: 'phone-screen', r: 2 }),
  text(6, 300, 'Only a signed APK will install.', { anchor: 'start', size: 13, fill: 'muted' }),
]);

/** Android as a stack of layers. full = labelled with examples. */
export const androidStack = ({ mini = false } = {}) => {
  if (mini) {
    const bars = [['Apps', 'accent'], ['Android framework', 'part-think'], ['Native libraries + ART', 'part-find'], ['Linux kernel', 'ink-2']];
    return svg(300, 200, [
      ...bars.map(([label, tone], i) => [
        rect(20, 14 + i * 44, 260, 38, { fill: tone, op: i === 0 ? 0.2 : 0.1, stroke: tone, r: 8 }),
        text(150, 38 + i * 44, label, { size: 14, weight: 600 }),
      ].join('')),
    ]);
  }
  return svg(640, 300, [
    text(20, 24, 'top', { anchor: 'start', size: 12, fill: 'muted' }),
    // apps
    rect(40, 34, 560, 56, { fill: 'accent', op: 0.08, stroke: 'accent', r: 10 }),
    text(56, 67, 'Apps', { anchor: 'start', weight: 600 }),
    node(150, 46, 150, 34, 'Pocket Market', { fill: 'accent', stroke: 'accent', ink: 'accent-ink' }),
    node(312, 46, 100, 34, 'Phone'),
    node(424, 46, 100, 34, 'Chrome'),
    text(560, 68, '…', { size: 16, fill: 'muted' }),
    // framework
    rect(40, 98, 560, 56, { fill: 'part-think', op: 0.08, stroke: 'part-think', r: 10 }),
    text(56, 131, 'Android framework', { anchor: 'start', weight: 600 }),
    text(250, 131, 'Activity · View · LocationManager …', { anchor: 'start', size: 13, fill: 'muted' }),
    // native + ART
    rect(40, 162, 372, 56, { fill: 'part-find', op: 0.08, stroke: 'part-find', r: 10 }),
    text(56, 195, 'Native libraries', { anchor: 'start', weight: 600 }),
    text(200, 195, 'SQLite · OpenGL · media', { anchor: 'start', size: 13, fill: 'muted' }),
    rect(420, 162, 180, 56, { fill: 'part-find', op: 0.16, stroke: 'part-find', r: 10 }),
    text(510, 187, 'ART', { weight: 700 }),
    text(510, 205, 'runs classes.dex', { size: 12, fill: 'muted' }),
    // kernel
    rect(40, 226, 560, 56, { fill: 'bg-2', stroke: 'ink-2', r: 10 }),
    text(56, 259, 'Linux kernel', { anchor: 'start', weight: 600 }),
    text(250, 259, 'drivers · processes · memory', { anchor: 'start', size: 13, fill: 'muted' }),
    text(20, 296, 'bottom', { anchor: 'start', size: 12, fill: 'muted' }),
  ]);
};

// ── Module 2 · Java and Kotlin ───────────────────────────
/** Java and Kotlin meet at bytecode. */
export const twoCompilers = ({ mini = false } = {}) => {
  if (mini) return svg(300, 200, [
    node(6, 28, 108, 36, 'Customer.java', { size: 12 }),
    node(6, 136, 108, 36, 'ItemScreen.kt', { size: 12 }),
    both(40, 68, 40, 132, { stroke: 'part-test' }),
    text(48, 96, 'call each', { anchor: 'start', size: 12, fill: 'part-test' }),
    text(48, 111, 'other', { anchor: 'start', size: 12, fill: 'part-test' }),
    arrow(116, 46, 170, 84),
    arrow(116, 154, 170, 116),
    node(172, 76, 120, 48, '.class', { sub: 'Java bytecode' }),
    arrow(232, 126, 232, 156),
    text(240, 145, 'D8', { anchor: 'start', size: 12, fill: 'muted', weight: 600 }),
    node(172, 158, 120, 34, 'classes.dex', { stroke: 'accent', ink: 'accent' }),
  ]);
  return svg(640, 240, [
    node(20, 36, 150, 44, 'Customer.java'),
    node(20, 160, 150, 44, 'ItemScreen.kt'),
    both(70, 84, 70, 156, { stroke: 'part-test' }),
    text(80, 124, 'call each other', { anchor: 'start', size: 13, fill: 'part-test' }),
    arrow(172, 58, 206, 58), arrow(172, 182, 206, 182),
    node(208, 40, 80, 36, 'javac', { fill: 'bg-2' }),
    node(208, 164, 80, 36, 'kotlinc', { fill: 'bg-2' }),
    arrow(290, 58, 338, 106), arrow(290, 182, 338, 134),
    node(340, 92, 150, 56, 'Java bytecode', { sub: '.class files' }),
    arrow(492, 120, 536, 120, { label: 'D8' }),
    node(538, 92, 92, 56, 'classes.dex', { stroke: 'accent', ink: 'accent', sub: 'one app' }),
  ]);
};

/** String always holds a value; String? might hold null. */
export const nullableBoxes = () => svg(300, 200, [
  text(55, 26, 'String', { weight: 700, size: 15 }),
  rect(10, 40, 90, 58, { fill: 'surface', stroke: 'ink-2', r: 8, width: 2 }),
  text(55, 74, '"Akosua"', { size: 14, fill: 'code-str', weight: 600 }),
  text(55, 120, 'always full', { size: 12, fill: 'muted' }),
  text(206, 26, 'String?', { weight: 700, size: 15 }),
  rect(120, 40, 82, 58, { fill: 'surface', stroke: 'ink-2', r: 8, width: 2, dash: '6 4' }),
  text(161, 74, '"Esi"', { size: 14, fill: 'code-str', weight: 600 }),
  rect(212, 40, 82, 58, { fill: 'bg-2', stroke: 'ink-2', r: 8, width: 2, dash: '6 4' }),
  text(253, 74, 'null', { size: 14, fill: 'muted', weight: 600 }),
  text(206, 120, 'might be empty', { size: 12, fill: 'muted' }),
  rect(130, 140, 152, 46, { fill: 'code-bg', stroke: 'line', r: 8 }),
  text(206, 158, 'check first:', { size: 12, fill: 'muted' }),
  text(186, 178, '?.', { size: 16, weight: 700, fill: 'code-kw' }),
  text(226, 178, '?:', { size: 16, weight: 700, fill: 'code-kw' }),
]);

/** Java POJO (~40 lines) vs one-line Kotlin data class. */
export const pojoVsData = () => {
  const sections = [['fields', 2], ['constructor', 2], ['getters', 2], ['equals, hashCode', 2], ['toString', 2]];
  let y = 44;
  const body = sections.map(([label, n]) => {
    const out = [text(18, y, label, { anchor: 'start', size: 11, fill: 'muted' })];
    for (let i = 0; i < n; i++) out.push(rect(18 + (i % 2) * 8, y + 5 + i * 5, 96 - i * 20, 2.5, { fill: 'line', r: 1 }));
    y += 26;
    return out.join('');
  });
  return svg(300, 200, [
    rect(8, 8, 128, 168, { fill: 'surface', stroke: 'line', r: 8 }),
    text(18, 26, 'Customer.java', { anchor: 'start', size: 12, weight: 700 }),
    ...body,
    text(72, 192, '≈ 40 lines', { size: 13, weight: 600, fill: 'muted' }),
    rect(148, 8, 146, 82, { fill: 'surface', stroke: 'accent', r: 8 }),
    text(158, 26, 'Customer.kt', { anchor: 'start', size: 12, weight: 700 }),
    text(158, 46, 'data class Customer(', { anchor: 'start', size: 12, fill: 'code-kw' }),
    text(166, 62, 'val name: String?,', { anchor: 'start', size: 12, fill: 'ink-2' }),
    text(166, 78, 'val owes: Int)', { anchor: 'start', size: 12, fill: 'ink-2' }),
    text(221, 110, '1 line', { size: 13, weight: 600, fill: 'accent' }),
    text(221, 132, 'getters, equals,', { size: 12, fill: 'muted' }),
    text(221, 148, 'toString: generated', { size: 12, fill: 'muted' }),
  ]);
};

// ── Module 3 · Screens ───────────────────────────────────
/** 48 px shrinks on a sharp screen; 48 dp stays the same size. */
export const dpDensity = () => {
  const side = (x, step, dpi, pxW) => {
    const sx = x + 6, sy = 20, sw = 125, sh = 166;
    const grid = [];
    for (let gx = sx + step; gx < sx + sw; gx += step) grid.push(line(gx, sy, gx, sy + sh, { stroke: 'line', width: 0.6 }));
    for (let gy = sy + step; gy < sy + sh; gy += step) grid.push(line(sx, gy, sx + sw, gy, { stroke: 'line', width: 0.6 }));
    const bx = sx + (sw - 90) / 2;
    return [
      rect(x, 6, 137, 194, { fill: 'phone-body', r: 14 }),
      rect(sx, sy, sw, sh, { fill: 'phone-screen', r: 3 }),
      ...grid,
      text(sx + sw / 2, sy + 18, dpi, { size: 12, weight: 600, fill: 'ink-2' }),
      rect(bx, 54, pxW, pxW / 3, { fill: 'part-test', r: 3 }),
      pxW > 40 ? text(bx + pxW / 2, 54 + pxW / 6 + 5, '48 px', { size: 13, weight: 600, fill: 'accent-ink' })
        : text(bx + pxW + 6, 54 + pxW / 6 + 4, '48 px', { anchor: 'start', size: 12, weight: 600, fill: 'part-test' }),
      text(sx + sw / 2, 112, 'same physical size:', { size: 11, fill: 'muted' }),
      rect(bx, 124, 90, 30, { fill: 'accent', r: 4 }),
      text(bx + 45, 144, '48 dp', { size: 13, weight: 600, fill: 'accent-ink' }),
    ].join('');
  };
  return svg(300, 206, [side(8, 10, '160 dpi', 90), side(155, 10 / 3, '480 dpi', 30)]);
};

/** One phone with a card whose Pay button is tied to the edges. */
const constrainedPhone = (x, y, w, h, { size = 12 } = {}) => {
  const s = screenOf(x, y, w, h);
  const m = 42, by = s.y + s.h - 66, bh = 30, my = by + bh / 2;
  const spring = (x1, x2) => {
    const n = 5, d = (x2 - x1) / (n * 2);
    let p = `M${x1},${my}`;
    for (let i = 0; i < n * 2; i++) p += ` l${d},${i % 2 ? 5 : -5}`;
    return path(p, { stroke: 'part-test', width: 1.4 });
  };
  return [
    phone(x, y, w, h),
    rect(s.x + 10, s.y + 12, s.w - 20, s.h - 24, { fill: 'surface', stroke: 'line', r: 8 }),
    text(s.x + 22, s.y + 38, 'Rice (5 kg)', { anchor: 'start', size, weight: 600 }),
    text(s.x + 22, s.y + 56, 'GH₵ 85', { anchor: 'start', size, fill: 'muted' }),
    arrow(s.x + s.w / 2, s.y + 62, s.x + s.w / 2, by - 2, { stroke: 'part-test' }),
    rect(s.x + m, by, s.w - 2 * m, bh, { fill: 'accent', r: 6 }),
    text(s.x + s.w / 2, my + 5, 'Pay', { size: 13, weight: 600, fill: 'accent-ink' }),
    spring(s.x, s.x + m), spring(s.x + s.w - m, s.x + s.w),
    text(s.x + m / 2, my + 24, '16 dp', { size: 12, fill: 'part-test', weight: 600 }),
    text(s.x + s.w - m / 2, my + 24, '16 dp', { size: 12, fill: 'part-test', weight: 600 }),
  ].join('');
};

export const constraints = ({ mini = false } = {}) => {
  if (mini) return svg(300, 200, [constrainedPhone(50, 2, 200, 196)]);
  return svg(640, 280, [
    constrainedPhone(40, 10, 190, 240, { size: 14 }),
    text(135, 272, 'narrow phone', { size: 14, fill: 'muted' }),
    constrainedPhone(270, 30, 350, 220, { size: 14 }),
    text(445, 272, 'wide phone: same rules, wider button', { size: 14, fill: 'muted' }),
  ]);
};

/** A Compose tree: Column → Text, Text, Button. */
export const treeMini = () => svg(300, 200, [
  node(105, 24, 90, 38, 'Column', { stroke: 'part-think' }),
  ...[['Text', 20], ['Text', 115], ['Button', 210]].map(([l, x]) => [
    line(150, 62, x + 35, 118, { stroke: 'line', width: 2 }),
    node(x, 118, 70, 38, l),
  ].join('')),
  text(150, 186, 'a screen is a tree of UI pieces', { size: 12, fill: 'muted' }),
]);

/** The same card as XML Views and as Compose. */
export const viewVsCompose = () => {
  const tree = (cx, root, mid, kids, tone, note) => [
    node(cx - 75, 44, 150, 36, root, { stroke: tone, fill: 'bg-2', size: 14 }),
    line(cx, 80, cx, 104, { stroke: 'line', width: 2 }),
    node(cx - 85, 104, 170, 36, mid, { stroke: tone, size: 14 }),
    ...kids.map((k, i) => {
      const x = cx - 149 + i * 102;
      return line(cx, 140, x + 45, 172, { stroke: 'line', width: 2 }) + node(x, 172, 94, 36, k, { size: 14 });
    }),
    text(cx, 238, note, { size: 14, fill: 'muted' }),
  ].join('');
  return svg(640, 250, [
    text(160, 24, 'XML Views (Java)', { weight: 700 }),
    tree(160, 'price_card.xml', 'ConstraintLayout', ['TextView', 'TextView', 'Button'], 'part-find', 'XML file + Activity code'),
    line(320, 14, 320, 240, { stroke: 'line', dash: '4 4' }),
    text(480, 24, 'Compose (Kotlin)', { weight: 700 }),
    tree(480, 'PriceCard()', 'Column', ['Text', 'Text', 'Button'], 'part-think', 'Kotlin functions'),
  ]);
};

// ── Module 4 · Lists ─────────────────────────────────────
/** Only ~10 of 1,000 rows are on screen. */
export const listWindow = () => {
  const rows = [];
  for (let i = 0; i < 25; i++) {
    const y = 4 + i * 8;
    const inWin = y >= 56 && y <= 138;
    const dist = inWin ? 0 : Math.min(Math.abs(y - 56), Math.abs(y - 138));
    rows.push(rect(100, y, 100, 5, { fill: inWin ? 'part-share' : 'muted', r: 1.5, op: inWin ? 0.9 : Math.max(0.08, 0.45 - dist / 140) }));
  }
  return svg(300, 200, [
    ...rows,
    rect(90, 42, 120, 112, { fill: 'surface', op: 0, stroke: 'phone-body', r: 12, width: 5 }),
    path('M218,4 h8 v190 h-8', { stroke: 'muted', width: 1.4 }),
    text(234, 96, '1,000', { anchor: 'start', size: 13, weight: 600, fill: 'ink-2' }),
    text(234, 112, 'items', { anchor: 'start', size: 13, fill: 'muted' }),
    arrow(66, 98, 86, 98, { stroke: 'part-share' }),
    text(40, 92, 'visible:', { size: 12, fill: 'muted' }),
    text(40, 108, '~10', { size: 14, weight: 700, fill: 'part-share' }),
  ]);
};

/** Rows leaving the screen go to a pool and come back with new data. */
export const recycleLoop = ({ full = false } = {}) => {
  const items = ['Tomato  30', 'Onion  18', 'Rice  85', 'Yam  12', 'Oil  40'];
  const P = full ? { x: 40, y: 34, w: 170, h: 220 } : { x: 14, y: 22, w: 120, h: 158 };
  const s = screenOf(P.x, P.y, P.w, P.h);
  const rh = (s.h - 8) / items.length;
  const W = full ? 640 : 300, H = full ? 300 : 200, sz = full ? 13 : 12;
  const rowAt = (y, label, opts = {}) => [rect(s.x + 6, y, s.w - 12, rh - 6, { fill: 'surface', stroke: 'line', r: 4, ...opts }), text(s.x + 14, y + rh / 2 + 1, label, { anchor: 'start', size: sz, fill: 'ink-2' })].join('');
  const pool = full ? { x: 300, y: 112, w: 140, h: 64 } : { x: 160, y: 78, w: 84, h: 48 };
  const topRowY = P.y - rh + 4, botRowY = P.y + P.h - 6;
  return svg(W, H, [
    phone(P.x, P.y, P.w, P.h),
    ...items.map((it, i) => rowAt(s.y + 4 + i * rh, it)),
    // row leaving at the top (dashed), new one entering at the bottom
    rowAt(topRowY, 'Gari  25', { stroke: 'muted', dash: '4 3', fill: 'bg-2' }),
    rowAt(botRowY, full ? 'Plantain  20' : 'Fish  60', { stroke: 'accent', fill: 'surface' }),
    rect(pool.x, pool.y, pool.w, pool.h, { fill: 'bg-2', stroke: 'ink-2', r: 10, dash: '5 4' }),
    text(pool.x + pool.w / 2, pool.y + pool.h / 2 + (full ? -2 : 5), full ? 'Recycled' : 'pool', { size: full ? 14 : 13, weight: 600 }),
    full ? text(pool.x + pool.w / 2, pool.y + pool.h / 2 + 16, 'view pool', { size: 14, weight: 600 }) : '',
    curve(`M${s.x + s.w - 4},${topRowY + rh / 2} C${pool.x + pool.w / 2},${topRowY} ${pool.x + pool.w / 2},${topRowY} ${pool.x + pool.w / 2},${pool.y - 3}`, { stroke: 'muted' }),
    curve(`M${pool.x + pool.w / 2},${pool.y + pool.h + 2} C${pool.x + pool.w / 2},${botRowY + rh} ${pool.x + pool.w / 2},${botRowY + rh / 2} ${s.x + s.w - 2},${botRowY + rh / 2 - 3}`, { stroke: 'accent' }),
    full ? [
      text(pool.x + pool.w / 2 + 12, 40, 'off screen → pool', { anchor: 'start', size: 13, fill: 'muted' }),
      text(pool.x + pool.w / 2 + 12, 238, 'onBindViewHolder: bind new data', { anchor: 'start', size: 13, fill: 'accent', weight: 600 }),
      text(pool.x + pool.w / 2 + 12, 256, 'often, cheap', { anchor: 'start', size: 12, fill: 'muted' }),
      text(pool.x + pool.w + 14, pool.y + 22, 'onCreateViewHolder:', { anchor: 'start', size: 13, fill: 'part-test', weight: 600 }),
      text(pool.x + pool.w + 14, pool.y + 40, 'only if pool is empty', { anchor: 'start', size: 12, fill: 'muted' }),
      text(pool.x + pool.w + 14, pool.y + 56, '(rare, costly)', { anchor: 'start', size: 12, fill: 'muted' }),
    ].join('') : [
      text(212, 44, 'off screen', { anchor: 'start', size: 12, fill: 'muted' }),
      text(212, 59, '→ pool', { anchor: 'start', size: 12, fill: 'muted' }),
      text(212, 148, 'bind', { anchor: 'start', size: 12, fill: 'accent', weight: 600 }),
      text(212, 163, 'new data', { anchor: 'start', size: 12, fill: 'accent', weight: 600 }),
    ].join(''),
  ]);
};

/** Old and new lists differ in one row: update one row. */
export const diffMini = () => {
  const names = ['Tomato', 'Onion', 'Rice', 'Yam', 'Oil', 'Gari'];
  const oldP = [30, 18, 85, 12, 40, 25], newP = [30, 18, 92, 12, 40, 25];
  const list = (x, prices, title) => [
    text(x + 50, 16, title, { size: 13, weight: 600, fill: 'muted' }),
    ...names.map((n, i) => {
      const y = 24 + i * 21, changed = i === 2 && title === 'new';
      return [
        text(x - 8, y + 15, String(i), { size: 11, fill: 'muted' }),
        rect(x, y, 100, 18, { fill: changed ? 'mark' : 'surface', stroke: changed ? 'warn' : 'line', r: 3 }),
        text(x + 6, y + 13, n, { anchor: 'start', size: 12, fill: 'ink-2' }),
        text(x + 94, y + 13, String(prices[i]), { anchor: 'end', size: 12, fill: changed ? 'ink' : 'ink-2', weight: changed ? 700 : 400 }),
      ].join('');
    }),
  ].join('');
  return svg(300, 200, [
    list(22, oldP, 'old'),
    list(178, newP, 'new'),
    ...names.map((_, i) => (i === 2 ? arrow(126, 24 + i * 21 + 9, 162, 24 + i * 21 + 9, { stroke: 'accent' }) : text(150, 24 + i * 21 + 14, '=', { size: 13, fill: 'line' }))),
    text(150, 170, 'notifyItemChanged(2)', { size: 13, weight: 700, fill: 'accent' }),
    text(150, 190, 'notifyDataSetChanged: all 6', { size: 12, fill: 'muted' }),
    line(68, 186, 232, 186, { stroke: 'bad', width: 1.4 }),
  ]);
};
