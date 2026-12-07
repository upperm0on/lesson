// Drawings for modules 5–7: state, lifecycle, navigation. Specs: tools/DRAWINGS.md
import { svg, arrow, text, rect, path, line, grid, c } from './kit.js';

// ── local helpers ─────────────────────────────────────────
const phone = (x, y, w, h, { land = false } = {}) => {
  const [sx, sy] = land ? [14, 6] : [6, 14];
  return `${rect(x, y, w, h, { fill: 'phone-body', r: 14 })}${rect(x + sx, y + sy, w - 2 * sx, h - 2 * sy, { fill: 'phone-screen', r: 4 })}`;
};
const curve = (d, { stroke = 'ink-2', dash = '', width = 1.6 } = {}) =>
  `<path d="${d}" marker-end="url(#ah)" style="fill:none;stroke:${c(stroke)};stroke-width:${width}${dash ? `;stroke-dasharray:${dash}` : ''}"/>`;
const node = (x, y, w, h, label, { fill = 'surface', stroke = 'line', size = 13, weight = 600, sub = '', ink = 'ink', op = 1, width = 1.5, dash = '' } = {}) => [
  rect(x, y, w, h, { fill, stroke, r: 7, width, dash }),
  `<g style="opacity:${op}">`,
  text(x + w / 2, y + h / 2 + (sub ? -2 : 5), label, { size, weight, fill: ink }),
  sub ? text(x + w / 2, y + h / 2 + 13, sub, { size: 11, fill: 'muted' }) : '',
  '</g>',
].join('');
const cross = (x, y, s = 7, stroke = 'bad', width = 2.4) => line(x - s, y - s, x + s, y + s, { stroke, width }) + line(x - s, y + s, x + s, y - s, { stroke, width });
const tick = (x, y, s = 7, stroke = 'good') => path(`M${x - s},${y} l${s * 0.7},${s * 0.7} l${s * 1.3},${-s * 1.4}`, { stroke, width: 2.6 });

// ── Module 5 · State ─────────────────────────────────────
/** A variable in memory changes; the screen doesn't know. */
export const varVsScreen = () => svg(300, 200, [
  rect(10, 52, 116, 92, { fill: 'bg-2', stroke: 'ink-2', r: 10 }),
  text(68, 74, 'memory', { size: 12, fill: 'muted' }),
  text(68, 108, 'count = 3', { size: 16, weight: 700, fill: 'code-kw' }),
  line(128, 98, 196, 98, { stroke: 'bad', dash: '5 4', width: 2 }),
  cross(162, 98, 9),
  text(162, 128, 'no link', { size: 12, fill: 'bad' }),
  phone(200, 8, 92, 184),
  rect(212, 30, 68, 30, { fill: 'phone-bar', r: 6 }),
  text(246, 50, 'Basket (0)', { size: 12, weight: 600 }),
  ...[0, 1, 2].map((i) => rect(214, 76 + i * 26, 64, 18, { fill: 'line', r: 3 })),
]);

/** Only composables that read count run again. */
export const recompose = ({ full = false } = {}) => {
  const kids = [['TopBar', 'badge', true], ['PhotoCard', '', false], ['PriceList', '', false], ['AddButton', '', true]];
  if (!full) return svg(300, 200, [
    node(6, 76, 104, 40, 'MarketScreen', { size: 12 }),
    rect(18, 134, 80, 26, { fill: 'mark', stroke: 'warn', r: 6 }),
    text(58, 152, 'count 2 → 3', { size: 12, weight: 600 }),
    ...kids.map(([l, , hot], i) => {
      const y = 12 + i * 46;
      return [
        line(110, 96, 140, y + 17, { stroke: 'line', width: 2 }),
        hot ? rect(136, y - 4, 104, 42, { fill: 'accent', op: 0.18, r: 10 }) : '',
        node(140, y, 96, 34, l, { size: 12, stroke: hot ? 'accent' : 'line', width: hot ? 2.2 : 1.5, fill: hot ? 'surface' : 'bg-2', ink: hot ? 'accent' : 'muted', dash: hot ? '' : '4 3' }),
        text(246, y + 22, hot ? 'runs' : 'skipped', { anchor: 'start', size: 12, fill: hot ? 'accent' : 'muted', weight: hot ? 600 : 400 }),
      ].join('');
    }),
  ]);
  const W = 640, kw = 124, gap = 24, kh = 52, ky = 140;
  const x0 = (W - (kids.length * kw + (kids.length - 1) * gap)) / 2;
  return svg(W, 260, [
    rect(20, 40, 120, 40, { fill: 'mark', stroke: 'warn', r: 8 }),
    text(80, 65, 'count: 2 → 3', { size: 14, weight: 700 }),
    node(240, 36, 160, 48, 'MarketScreen', { size: 15 }),
    ...kids.map(([l, sub, hot], i) => {
      const x = x0 + i * (kw + gap);
      return [
        line(320, 84, x + kw / 2, ky, { stroke: 'line', width: 2 }),
        hot ? rect(x - 4, ky - 4, kw + 8, kh + 8, { fill: 'accent', op: 0.18, r: 10 }) : '',
        node(x, ky, kw, kh, l, { size: 15, sub, stroke: hot ? 'accent' : 'line', width: hot ? 2.2 : 1.5, fill: hot ? 'surface' : 'bg-2', ink: hot ? 'accent' : 'muted', dash: hot ? '' : '4 3' }),
        text(x + kw / 2, ky + kh + 26, hot ? 'runs again' : 'skipped', { size: 14, fill: hot ? 'accent' : 'muted', weight: hot ? 600 : 400 }),
      ].join('');
    }),
    text(W / 2, 248, 'Only the composables that read count are re-run.', { size: 14, fill: 'muted' }),
  ]);
};

/** State flows down from one owner; events flow up. */
const udfTree = (ox, oy, s = 1) => {
  const X = (v) => ox + v * s, Y = (v) => oy + v * s;
  return [
    node(X(60), Y(10), 180 * s, 48 * s, 'MarketScreen', { sub: 'owns count', stroke: 'part-think', fill: 'bg-2', size: 13 }),
    node(X(6), Y(140), 120 * s, 44 * s, 'Basket badge', { size: 13 }),
    node(X(174), Y(140), 120 * s, 44 * s, 'Add button', { size: 13 }),
    arrow(X(100), Y(60), X(66), Y(136), { stroke: 'part-share' }),
    arrow(X(180), Y(60), X(200), Y(136), { stroke: 'part-share' }),
    arrow(X(262), Y(136), X(232), Y(62), { stroke: 'part-test', dash: '5 3' }),
    text(X(136), Y(104), 'state: count', { size: 12, fill: 'part-share', weight: 600 }),
    text(X(254), Y(92), 'event:', { anchor: 'start', size: 12, fill: 'part-test' }),
    text(X(254), Y(107), 'onAdd', { anchor: 'start', size: 12, fill: 'part-test', weight: 600 }),
  ].join('');
};

export const udf = ({ full = false } = {}) => {
  if (!full) return svg(300, 200, [udfTree(-6, 2)]);
  return svg(640, 250, [
    tick(30, 22), text(46, 28, 'One owner: badge and button agree', { anchor: 'start', weight: 600, size: 14 }),
    udfTree(4, 44),
    line(324, 14, 324, 240, { stroke: 'line', dash: '4 4' }),
    cross(358, 22, 6), text(372, 28, 'Two owners: they drift apart', { anchor: 'start', weight: 600, size: 14, fill: 'bad' }),
    node(390, 60, 200, 44, 'MarketScreen', { sub: 'owns nothing', fill: 'bg-2' }),
    line(450, 104, 410, 150, { stroke: 'line', width: 2 }), line(530, 104, 570, 150, { stroke: 'line', width: 2 }),
    node(340, 150, 140, 54, 'Basket badge', { sub: 'its own count = 2', stroke: 'bad' }),
    node(500, 150, 130, 54, 'Add button', { sub: 'its own count = 3', stroke: 'bad' }),
    text(485, 232, 'shows 2 and 3 at once', { size: 13, fill: 'bad', weight: 600 }),
  ]);
};

// ── Module 6 · Lifecycle ─────────────────────────────────
/** The Activity lifecycle: states and callbacks. mini = the six callbacks in order. */
export const lifecycle = ({ mini = false } = {}) => {
  if (mini) {
    const top = [['onCreate', 40], ['onStart', 140], ['onResume', 240]];
    const bot = [['onPause', 240], ['onStop', 140], ['onDestroy', 40]];
    return svg(300, 200, [
      arrow(50, 62, 128, 62), arrow(150, 62, 228, 62),
      arrow(230, 142, 152, 142), arrow(130, 142, 52, 142),
      path('M250,62 C292,62 292,142 250,142', { stroke: 'accent', width: 3 }),
      ...top.map(([l, x], i) => `<circle cx="${x}" cy="62" r="9" style="fill:${c(i === 2 ? 'accent' : 'part-find')}"/>` + text(x, 40, l, { size: 13, weight: 600 })),
      ...bot.map(([l, x], i) => `<circle cx="${x}" cy="142" r="9" style="fill:${c(i === 2 ? 'bad' : 'part-test')}"/>` + text(x, 172, l, { size: 13, weight: 600 })),
      text(222, 98, 'in front,', { anchor: 'end', size: 12, fill: 'accent', weight: 600 }),
      text(222, 113, 'interactive', { anchor: 'end', size: 12, fill: 'accent', weight: 600 }),
    ]);
  }
  const st = (x, y, w, l, opts = {}) => node(x, y, w, 50, l, { size: 14, ...opts });
  const lab = (x, y, s, anchor = 'middle', fill = 'ink-2') => text(x, y, s, { anchor, size: 13, fill, weight: 600 });
  return svg(640, 290, [
    `<circle cx="80" cy="16" r="7" style="fill:${c('ink-2')}"/>`,
    arrow(80, 24, 80, 58),
    lab(90, 46, 'onCreate', 'start'),
    st(30, 60, 100, 'Created'),
    arrow(132, 85, 208, 85), lab(170, 76, 'onStart'),
    st(210, 60, 100, 'Started'),
    arrow(312, 85, 398, 85), lab(355, 76, 'onResume'),
    rect(394, 54, 182, 62, { fill: 'accent', op: 0.16, r: 12 }),
    st(400, 60, 170, 'Resumed', { stroke: 'accent', width: 2.2, sub: 'in front, interactive' }),
    arrow(450, 112, 450, 198), lab(442, 160, 'onPause', 'end'),
    arrow(520, 198, 520, 112, { dash: '4 3' }), lab(528, 160, 'onResume', 'start'),
    st(420, 200, 120, '(Paused)', { fill: 'bg-2' }),
    arrow(418, 225, 312, 225), lab(365, 216, 'onStop'),
    st(210, 200, 100, 'Stopped', { fill: 'bg-2' }),
    arrow(260, 198, 260, 112, { dash: '4 3' }), lab(268, 160, 'onRestart', 'start'),
    arrow(208, 225, 132, 225), lab(170, 214, 'onDestroy'),
    st(30, 200, 100, 'Destroyed', { stroke: 'bad' }),
    text(320, 282, 'dashed: coming back to the app', { size: 13, fill: 'muted' }),
  ]);
};

/** Rotation destroys Activity #1 and creates Activity #2 with an empty field. */
export const rotateRebuild = () => svg(300, 200, [
  text(46, 24, 'Activity #1', { size: 12, weight: 600 }),
  phone(10, 34, 72, 124),
  rect(22, 66, 48, 20, { fill: 'surface', stroke: 'accent', r: 3 }),
  text(46, 80, 'Rice 85', { size: 11, fill: 'ink' }),
  cross(46, 120, 14, 'bad', 3.5),
  text(46, 180, 'destroyed', { size: 12, fill: 'bad', weight: 600 }),
  curve('M92,90 C98,52 132,52 138,84', { stroke: 'ink-2', width: 2 }),
  text(115, 108, 'rotate', { size: 12, fill: 'muted' }),
  text(218, 46, 'Activity #2 (new)', { size: 12, weight: 600 }),
  phone(146, 56, 146, 82, { land: true }),
  rect(170, 80, 70, 20, { fill: 'surface', stroke: 'accent', r: 3 }),
  line(176, 84, 176, 96, { stroke: 'accent', width: 1.4 }),
  text(218, 162, 'field is empty', { size: 12, fill: 'muted' }),
]);

/** Low memory: Android kills a background app; returning re-creates it. */
export const processDeath = () => {
  const card = (x, y, label, opts = {}) => node(x, y, 100, 34, label, { size: 12, ...opts });
  return svg(300, 200, [
    text(60, 18, 'Recents', { size: 12, fill: 'muted', weight: 600 }),
    card(10, 28, 'Chrome'),
    card(10, 70, 'Pocket Market', { stroke: 'bad', dash: '4 3', ink: 'muted' }),
    card(10, 112, 'Camera'),
    curve('M112,87 C150,87 150,130 150,146', { stroke: 'bad' }),
    text(66, 172, 'low memory', { size: 13, fill: 'bad', weight: 600 }),
    // bin
    path('M136,152 h30 l-3,34 h-24 z', { fill: 'bg-2', stroke: 'ink-2' }),
    line(132, 151, 170, 151, { stroke: 'ink-2', width: 2 }),
    line(146, 160, 146, 180, { stroke: 'muted', width: 1.2 }), line(156, 160, 156, 180, { stroke: 'muted', width: 1.2 }),
    curve('M172,168 C236,168 242,140 242,94', { stroke: 'good' }),
    text(250, 136, 'user', { anchor: 'start', size: 12, fill: 'good' }),
    text(250, 150, 'returns', { anchor: 'start', size: 12, fill: 'good' }),
    node(190, 44, 104, 46, 'Pocket Market', { size: 12, stroke: 'good', sub: 're-created' }),
  ]);
};

// ── Module 7 · Navigation ────────────────────────────────
/** A pile of screens; Back removes the top. full = navigate vs popBackStack after save. */
export const backstack = ({ full = false } = {}) => {
  if (!full) return svg(300, 200, [
    node(16, 150, 140, 38, 'Home', { fill: 'bg-2' }),
    node(16, 106, 140, 38, 'Item', { stroke: 'part-share' }),
    rect(16, 62, 140, 38, { fill: 'surface', stroke: 'muted', r: 7, dash: '5 4' }),
    node(180, 14, 110, 40, 'Edit', { stroke: 'muted', ink: 'muted' }),
    curve('M118,60 C118,34 140,34 176,34', { stroke: 'accent', width: 2 }),
    text(70, 40, '◀ Back', { size: 14, fill: 'accent', weight: 700 }),
    text(166, 122, '← top now:', { anchor: 'start', size: 12, fill: 'part-share' }),
    text(166, 137, 'the only one', { anchor: 'start', size: 12, fill: 'part-share' }),
    text(166, 152, 'you see', { anchor: 'start', size: 12, fill: 'part-share' }),
  ]);
  const pile = (cx, names, opts = {}) => names.map((n, i) => {
    const o = opts[n + i] || {};
    return node(cx - 75, 214 - i * 46, 150, 40, n, { size: 14, fill: i === names.length - 1 ? 'surface' : 'bg-2', ...o });
  }).join('');
  return svg(640, 300, [
    text(105, 28, 'On Edit, tap Save', { size: 14, weight: 700 }),
    pile(105, ['Home', 'Item', 'Edit'], { Edit2: { stroke: 'accent' } }),
    arrow(186, 150, 226, 150),
    text(320, 28, 'navigate("item/12")', { size: 14, weight: 700, fill: 'bad' }),
    pile(320, ['Home', 'Item', 'Edit', 'Item'], { Edit2: { stroke: 'bad', dash: '4 3', sub: 'stale' } }),
    text(320, 284, 'Back opens the old Edit', { size: 14, fill: 'bad' }),
    line(424, 14, 424, 290, { stroke: 'line', dash: '4 4' }),
    text(535, 28, 'popBackStack()', { size: 14, weight: 700, fill: 'good' }),
    pile(535, ['Home', 'Item'], { Item1: { stroke: 'good' } }),
    rect(460, 122, 150, 40, { fill: 'surface', stroke: 'muted', r: 7, dash: '5 4' }),
    text(535, 147, 'Edit (removed)', { size: 13, fill: 'muted' }),
    text(535, 284, 'Back goes to Home', { size: 14, fill: 'good' }),
  ]);
};

/** Pass the ID; the next screen loads the item. */
export const argsMini = () => {
  const rows = ['Tomato', 'Rice', 'Yam', 'Oil'];
  return svg(300, 200, [
    text(48, 14, 'Home', { size: 12, weight: 600, fill: 'muted' }),
    phone(8, 20, 80, 132),
    ...rows.map((r, i) => [
      rect(20, 40 + i * 24, 56, 18, { fill: r === 'Rice' ? 'mark' : 'surface', stroke: r === 'Rice' ? 'warn' : 'line', r: 3 }),
      text(26, 53 + i * 24, r, { anchor: 'start', size: 11, fill: 'ink-2' }),
    ].join('')),
    arrow(92, 70, 196, 70, { stroke: 'accent' }),
    text(144, 62, 'id = 12', { size: 14, weight: 700, fill: 'accent' }),
    text(246, 14, 'Item', { size: 12, weight: 600, fill: 'muted' }),
    phone(200, 20, 92, 132),
    text(246, 60, 'Rice (5 kg)', { size: 12, weight: 700 }),
    text(246, 78, 'GH₵ 85', { size: 12, fill: 'muted' }),
    node(96, 156, 96, 36, 'Repository', { size: 12, fill: 'bg-2', stroke: 'part-find' }),
    curve('M194,174 C230,174 246,170 246,154', { stroke: 'part-find' }),
    text(232, 188, 'load(12)', { anchor: 'start', size: 12, fill: 'part-find' }),
  ]);
};
