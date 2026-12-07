// Unit 4 drawings: modules 12–14 (permissions & sensors, background work, release).
// drawings: see tools/DRAWINGS.md
import { svg, box, arrow, text, rect, dot, path, line, c } from './kit.js';

// ── local helpers (not exported) ─────────────────────────
const elbow = (pts, { stroke = 'ink-2', dash = '' } = {}) =>
  `<polyline points="${pts.map((p) => p.join(',')).join(' ')}" marker-end="url(#ah)" style="fill:none;stroke:${c(stroke)};stroke-width:1.6${dash ? `;stroke-dasharray:${dash}` : ''}"/>`;
const diamond = (cx, cy, hw, hh, label, { size = 13 } = {}) => [
  path(`M${cx},${cy - hh} L${cx + hw},${cy} L${cx},${cy + hh} L${cx - hw},${cy} Z`, { fill: 'bg-2', stroke: 'ink-2', width: 1.5 }),
  text(cx, cy + 5, label, { size, weight: 600 }),
];
const mark = (x, y, ok, s = 7) => ok
  ? path(`M${x - s},${y} l${s * 0.7},${s * 0.8} l${s * 1.3},${-s * 1.6}`, { stroke: 'good', width: 3 })
  : path(`M${x - s * 0.8},${y - s * 0.8} l${s * 1.6},${s * 1.6} M${x + s * 0.8},${y - s * 0.8} l${-s * 1.6},${s * 1.6}`, { stroke: 'bad', width: 3 });
const lbl = (x, y, s, fill = 'muted', anchor = 'middle') => text(x, y, s, { size: 12, fill, anchor });
const phoneShape = (x, y, w, h) => [
  rect(x, y, w, h, { fill: 'phone-body', r: Math.min(w, h) / 6 }),
  rect(x + 4, y + 4, w - 8, h - 8, { fill: 'phone-screen', r: 3 }),
];
const lock = (x, y, s = 1, col = 'warn') => [
  path(`M${x - 8 * s},${y} v${-8 * s} a${8 * s},${8 * s} 0 0,1 ${16 * s},0 v${8 * s}`, { stroke: col, width: 3 * s }),
  rect(x - 13 * s, y, 26 * s, 20 * s, { fill: col, r: 3 }),
];
const doc = (x, y, w, h, { stroke = 'part-share' } = {}) =>
  path(`M${x},${y} h${w - 14} l14,14 v${h - 14} h${-w} z`, { fill: 'surface', stroke, width: 1.6 });
const seal = (x, y, r = 14) => [
  `<circle cx="${x}" cy="${y}" r="${r}" style="fill:${c('hot')}"/>`,
  path(`M${x - r * 0.4},${y} l${r * 0.3},${r * 0.35} l${r * 0.55},${-r * 0.7}`, { stroke: 'accent-ink', width: 2.2 }),
];

// ── Module 12 · Permissions & sensors ────────────────────
/** The runtime permission flowchart. */
export const permFlow = ({ mini = false } = {}) => {
  if (mini) return svg(300, 196, [
    box(4, 12, 70, 32, { label: 'Tap map', weight: 400 }),
    arrow(74, 28, 84, 28),
    ...diamond(138, 28, 54, 22, 'Granted?', { size: 12 }),
    arrow(192, 28, 220, 28), lbl(206, 20, 'yes', 'good'),
    box(222, 12, 72, 32, { label: 'Use it', stroke: 'good' }),
    arrow(138, 50, 138, 78), lbl(146, 68, 'no', 'muted', 'start'),
    box(88, 80, 100, 32, { label: 'Explain, ask', weight: 400 }),
    elbow([[188, 96], [258, 96], [258, 46]], { stroke: 'good' }), lbl(222, 90, 'allow', 'good'),
    arrow(138, 112, 138, 146), lbl(146, 134, 'deny', 'bad', 'start'),
    box(78, 148, 120, 34, { label: 'Pick a town', stroke: 'warn' }),
    lbl(250, 168, 'still works', 'warn'),
  ]);
  return svg(640, 330, [
    box(16, 22, 110, 40, { label: 'Tap feature', weight: 400 }),
    arrow(126, 42, 158, 42),
    ...diamond(220, 42, 60, 26, 'Granted?'),
    arrow(280, 42, 496, 42, { stroke: 'good' }), lbl(388, 34, 'yes', 'good'),
    box(500, 22, 120, 40, { label: 'Use it', stroke: 'good' }),
    arrow(220, 68, 220, 100), lbl(230, 88, 'no', 'muted', 'start'),
    ...diamond(220, 128, 70, 26, 'Rationale?', { size: 12 }),
    arrow(290, 128, 326, 128), lbl(308, 120, 'yes'),
    box(328, 108, 130, 40, { label: 'Explain why', weight: 400 }),
    arrow(393, 148, 280, 196),
    arrow(220, 154, 220, 186), lbl(230, 174, 'no', 'muted', 'start'),
    box(160, 188, 120, 40, { label: 'Request', sub: 'system dialog', weight: 600 }),
    elbow([[280, 208], [560, 208], [560, 64]], { stroke: 'good' }), lbl(480, 200, 'allow', 'good'),
    arrow(220, 228, 220, 262), lbl(230, 250, 'deny', 'bad', 'start'),
    box(140, 264, 160, 44, { label: 'Fallback', sub: 'pick a town by hand', stroke: 'warn' }),
    rect(340, 246, 284, 66, { fill: 'surface', stroke: 'bad', r: 10, dash: '5 4' }),
    text(482, 270, 'Denied twice: Android stops', { size: 13, fill: 'bad' }),
    text(482, 290, 'showing the dialog → link to Settings', { size: 13, fill: 'bad' }),
    arrow(300, 286, 336, 286, { stroke: 'bad', dash: '4 3' }),
  ]);
};

/** The accelerometer's three axes. */
export const axes = ({ mini = false } = {}) => {
  if (mini) return svg(300, 200, [
    ...phoneShape(112, 34, 76, 136),
    arrow(150, 102, 252, 102, { stroke: 'part-test' }), text(262, 107, 'x', { weight: 700, fill: 'part-test', size: 16 }),
    arrow(150, 102, 150, 10, { stroke: 'part-find' }), text(164, 20, 'y', { weight: 700, fill: 'part-find', size: 16, anchor: 'start' }),
    `<circle cx="150" cy="102" r="10" style="fill:${c('surface')};stroke:${c('part-share')};stroke-width:2.5"/>`, dot(150, 102, 3.5, 'part-share'),
    text(100, 98, 'z', { weight: 700, fill: 'part-share', size: 16, anchor: 'end' }),
    lbl(100, 116, 'out of the', 'part-share', 'end'), lbl(100, 131, 'screen', 'part-share', 'end'),
    lbl(150, 192, 'lying flat: z ≈ 9.8 m/s²', 'ink-2'),
  ]);
  const ground = 196;
  const g = (cx) => [arrow(cx, ground + 8, cx, ground + 40, { stroke: 'muted' }), lbl(cx + 8, ground + 30, 'gravity', 'muted', 'start')];
  return svg(640, 282, [
    line(20, ground, 620, ground, { stroke: 'line', width: 3 }),
    // flat
    text(110, 30, 'z ≈ 9.8', { weight: 700, fill: 'part-share', size: 16 }),
    rect(50, ground - 12, 120, 12, { fill: 'phone-body', r: 3 }), rect(54, ground - 14, 112, 3, { fill: 'phone-screen', r: 1 }),
    arrow(110, ground - 14, 110, 60, { stroke: 'part-share' }), text(122, 78, 'z', { weight: 700, fill: 'part-share', anchor: 'start' }),
    ...g(110), text(110, 274, 'flat on a table', { size: 13, weight: 600 }),
    // upright
    text(320, 30, 'y ≈ 9.8', { weight: 700, fill: 'part-find', size: 16 }),
    ...phoneShape(290, 86, 60, 110),
    arrow(320, 150, 320, 52, { stroke: 'part-find' }), text(332, 66, 'y', { weight: 700, fill: 'part-find', anchor: 'start' }),
    ...g(320), text(320, 274, 'upright', { size: 13, weight: 600 }),
    // on its side
    text(530, 30, 'x ≈ 9.8', { weight: 700, fill: 'part-test', size: 16 }),
    ...phoneShape(475, 136, 110, 60), rect(479, 156, 3, 20, { fill: 'muted', r: 1 }),
    arrow(530, 166, 530, 72, { stroke: 'part-test' }), text(542, 90, 'x', { weight: 700, fill: 'part-test', anchor: 'start' }),
    ...g(530), text(530, 274, 'on its side', { size: 13, weight: 600 }),
  ]);
};

// ── Module 13 · Background ───────────────────────────────
/** A thread dies with its process; WorkManager keeps the job outside it. */
export const threadDies = () => svg(300, 196, [
  text(14, 22, 'app process', { anchor: 'start', size: 12, fill: 'muted' }),
  rect(10, 30, 150, 104, { fill: 'surface', stroke: 'ink-2', r: 10, dash: '5 4' }),
  lbl(24, 62, 'thread', 'muted', 'start'),
  path('M24,82 q8,-8 16,0 t16,0 t16,0 t16,0', { stroke: 'part-share', width: 2 }),
  rect(92, 64, 58, 38, { fill: 'warn', op: 0.15, stroke: 'warn', r: 6 }),
  lbl(121, 80, '11 p.m.', 'ink'), lbl(121, 95, 'job', 'ink'),
  `<g opacity="0.6">${line(22, 40, 148, 124, { stroke: 'bad', width: 3 })}${line(148, 40, 22, 124, { stroke: 'bad', width: 3 })}</g>`,
  text(85, 156, 'app swiped away', { size: 12, fill: 'bad', weight: 600 }),
  lbl(85, 174, 'job never runs', 'bad'),
  rect(176, 30, 114, 104, { fill: 'bg-2', stroke: 'good', r: 10, width: 2 }),
  text(233, 52, 'WorkManager', { size: 13, weight: 600 }),
  lbl(233, 68, 'outside the app'),
  rect(198, 80, 70, 40, { fill: 'warn', op: 0.15, stroke: 'warn', r: 6 }),
  lbl(233, 97, '11 p.m.', 'ink'), lbl(233, 112, 'job', 'ink'),
  text(233, 156, 'still saved', { size: 12, fill: 'good', weight: 600 }),
  lbl(233, 174, 'runs later', 'good'),
]);

/** A WorkManager job with its constraints. */
export const constraintsWorkMini = () => svg(300, 196, [
  rect(10, 12, 190, 172, { fill: 'surface', stroke: 'line', r: 12 }),
  text(24, 40, 'Sync prices', { anchor: 'start', weight: 600, size: 15 }),
  line(10, 54, 200, 54, { stroke: 'line' }),
  ...['unmetered network', 'charging', 'storage not low'].map((s, i) => {
    const y = 86 + i * 34;
    return [rect(24, y - 13, 18, 18, { fill: 'good', op: 0.15, stroke: 'good', r: 4 }), mark(33, y - 4, true, 5), text(52, y, s, { anchor: 'start', size: 13, fill: 'ink-2' })];
  }).flat(),
  `<circle cx="250" cy="74" r="32" style="fill:${c('surface')};stroke:${c('ink-2')};stroke-width:2"/>`,
  line(250, 74, 250, 52, { stroke: 'ink-2', width: 2.5 }), line(250, 74, 266, 82, { stroke: 'ink-2', width: 2.5 }),
  text(250, 134, 'runs when', { size: 13, fill: 'good', weight: 600 }), text(250, 152, 'all hold', { size: 13, fill: 'good', weight: 600 }),
]);

/** Doze: long sleeps, short maintenance windows further apart; jobs wait for a window. */
export const doze = ({ mini = false } = {}) => {
  const W = mini ? 300 : 640, H = mini ? 196 : 236;
  const x0 = mini ? 12 : 100, sleeps = mini ? [28, 46, 70, 100] : [50, 90, 140, 200], win = mini ? 10 : 14;
  const y = mini ? 78 : 92, h = mini ? 40 : 48;
  const parts = [];
  let x = x0; const wins = [];
  sleeps.forEach((s, i) => {
    parts.push(rect(x, y, s, h, { fill: 'ink-2', op: 0.85, r: 3 }));
    x += s;
    if (i < sleeps.length - 1) { parts.push(rect(x, y - 6, win, h + 12, { fill: 'good', r: 3 })); wins.push(x + win / 2); x += win; }
  });
  const last = x0 + sleeps.slice(0, 3).reduce((a, b) => a + b, 0) + 3 * win + sleeps[3] / 2;
  parts.push(text(last, y + h / 2 + 5, mini ? 'Doze' : 'Doze: still, screen off', { size: 13, fill: 'surface', weight: 600 }));
  if (mini) {
    parts.push(
      lbl(x0, 30, 'screen off, still', 'muted', 'start'),
      text(wins[1], 50, 'maintenance window', { size: 12, fill: 'good', weight: 600 }), arrow(wins[1], 54, wins[1], 70, { stroke: 'good' }),
      dot(30, 146, 6, 'hot'), lbl(30, 168, 'job'), path(`M36,146 Q${wins[0]},146 ${wins[0]},126`, { stroke: 'hot', dash: '4 3' }),
      dot(120, 146, 6, 'hot'), lbl(120, 168, 'job'), path(`M126,146 Q${wins[2]},146 ${wins[2]},126`, { stroke: 'hot', dash: '4 3' }),
      lbl(150, 190, 'jobs wait, then run in a window', 'ink-2'),
    );
  } else {
    parts.push(
      rect(20, y, x0 - 20, h, { fill: 'phone-bar', stroke: 'line', r: 3 }), lbl(60, y + h / 2 + 4, 'screen on', 'ink-2'),
      text(wins[1], 32, 'maintenance windows get further apart', { size: 13, fill: 'good', weight: 600 }),
      ...wins.map((w) => arrow(w, 52, w, y - 10, { stroke: 'good' })),
      line(wins[0], 52, wins[2], 52, { stroke: 'good' }), line(wins[1], 40, wins[1], 52, { stroke: 'good' }),
      dot(110, 180, 7, 'hot'), lbl(110, 204, 'Sync prices', 'ink-2'), lbl(110, 220, 'asked 23:00'),
      path(`M117,180 Q${wins[0]},180 ${wins[0]},${y + h + 10}`, { stroke: 'hot', dash: '4 3' }),
      dot(300, 180, 7, 'hot'), lbl(300, 204, 'Backup', 'ink-2'), lbl(300, 220, 'asked 00:30'),
      path(`M307,180 Q${wins[2]},180 ${wins[2]},${y + h + 10}`, { stroke: 'hot', dash: '4 3' }),
      lbl(wins[0] + 10, y + h + 26, 'runs here', 'good', 'start'), lbl(wins[2] + 10, y + h + 26, 'runs here', 'good', 'start'),
      arrow(500, 216, 620, 216, { stroke: 'muted' }), lbl(620, 206, 'night', 'muted', 'end'),
    );
  }
  return svg(W, H, parts);
};

/** Which background tool for which job. */
export const workChoice = () => {
  const rows = [
    ['The user is waiting for it now', 'e.g. the Refresh button', 'Coroutine / Executor', '', 'part-share'],
    ['Must happen, time is flexible, even after closing', 'e.g. sync prices tonight', 'WorkManager', '', 'part-find'],
    ['The user is aware, it must continue now', 'e.g. a download, music', 'Foreground service', '+ a notification', 'part-think'],
  ];
  return svg(640, 216, [
    rect(10, 10, 620, 32, { fill: 'bg-2', r: 6 }),
    text(24, 31, 'Situation', { anchor: 'start', weight: 600 }), text(434, 31, 'Use', { anchor: 'start', weight: 600 }),
    ...rows.map(([s, e, t, t2, col], i) => {
      const y = 46 + i * 56;
      return [
        rect(10, y, 620, 52, { fill: 'surface', stroke: 'line', r: 6 }),
        rect(420, y, 210, 52, { fill: col, op: 0.1, r: 6 }),
        text(24, y + 23, s, { anchor: 'start', size: 14 }), text(24, y + 41, e, { anchor: 'start', size: 12, fill: 'muted' }),
        text(434, y + (t2 ? 23 : 31), t, { anchor: 'start', size: 14, weight: 700, fill: col }),
        t2 ? text(434, y + 41, t2, { anchor: 'start', size: 12, fill: col }) : '',
      ];
    }).flat(),
  ]);
};

// ── Module 14 · Release ──────────────────────────────────
/** The test pyramid. */
export const pyramid = ({ mini = false } = {}) => {
  const ax = mini ? 108 : 220, ay = mini ? 12 : 14, by = mini ? 184 : 270, hb = mini ? 92 : 180;
  const span = by - ay;
  const cuts = mini ? [70, 128] : [96, 180];
  const hw = (y) => hb * (y - ay) / span;
  const band = (y1, y2, fill) => path(`M${ax - hw(y1)},${y1} L${ax + hw(y1)},${y1} L${ax + hw(y2)},${y2} L${ax - hw(y2)},${y2} Z`, { fill, stroke: 'surface', width: 2, op: 0.85 });
  const parts = [
    band(ay, cuts[0], 'part-test'), band(cuts[0], cuts[1], 'part-listen'), band(cuts[1], by, 'part-find'),
    text(ax, cuts[0] - 12, 'UI', { weight: 700, fill: 'accent-ink', size: mini ? 13 : 15 }),
    text(ax, (cuts[0] + cuts[1]) / 2 + 5, 'Integration', { weight: 700, fill: 'accent-ink', size: mini ? 13 : 15 }),
    text(ax, (cuts[1] + by) / 2 + 5, 'Unit tests', { weight: 700, fill: 'accent-ink', size: mini ? 14 : 16 }),
  ];
  if (mini) parts.push(
    text(214, 40, 'few, slow', { anchor: 'start', size: 13, fill: 'part-test', weight: 600 }), lbl(214, 56, 'on a device', 'muted', 'start'),
    text(214, 150, 'many, fast', { anchor: 'start', size: 13, fill: 'part-find', weight: 600 }), lbl(214, 166, 'on a laptop', 'muted', 'start'),
  );
  else {
    const note = (y, h, s, col, ty) => [line(ax + hw(y) + 8, y, 440, ty - 5, { stroke: 'line', dash: '3 3' }), text(450, ty, h, { anchor: 'start', weight: 700, fill: col }), ...s.map((t, k) => lbl(450, ty + 18 + k * 16, t, 'muted', 'start'))];
    parts.push(
      ...note(60, 'UI tests · ≈10%', ['few, slow, on a device', 'Espresso / Compose test'], 'part-test', 40),
      ...note(138, 'Integration · ≈20%', ['Room with an in-memory DB'], 'part-listen', 132),
      ...note(226, 'Unit tests · ≈70%', ['many, fast, on your laptop', 'ViewModel + fake repository'], 'part-find', 212),
    );
  }
  return svg(mini ? 300 : 640, mini ? 196 : 284, parts);
};

/** Signing: a private key seals the APK (and, on Play, Google holds the app key). */
export const signing = ({ mini = false } = {}) => {
  if (mini) return svg(300, 200, [
    rect(10, 46, 84, 84, { fill: 'bg-2', stroke: 'ink-2', r: 10 }), ...lock(52, 90, 1.1),
    text(52, 150, 'keystore', { size: 13, weight: 600 }), lbl(52, 166, 'private key'),
    arrow(98, 88, 178, 88, { stroke: 'hot' }), text(138, 80, 'sign', { size: 13, fill: 'hot', weight: 600 }),
    doc(186, 34, 90, 108), text(231, 70, 'app.apk', { size: 13, weight: 600 }), ...seal(231, 108, 16),
    lbl(231, 160, 'sealed', 'good'),
    text(150, 192, 'lose the key = no more updates', { size: 12, fill: 'bad', weight: 600 }),
  ]);
  const cy = 92;
  return svg(640, 214, [
    rect(14, cy - 42, 82, 84, { fill: 'bg-2', stroke: 'ink-2', r: 10 }), ...lock(55, cy - 2, 1.1),
    text(55, cy + 62, 'upload key', { size: 13, weight: 600 }), lbl(55, cy + 78, 'your keystore'),
    arrow(100, cy, 138, cy, { stroke: 'hot' }), lbl(119, cy - 8, 'sign', 'hot'),
    doc(142, cy - 40, 74, 80), text(177, cy - 12, 'app.aab', { size: 13, weight: 600 }), ...seal(177, cy + 18, 12),
    arrow(218, cy, 258, cy), lbl(238, cy - 8, 'upload'),
    rect(262, cy - 56, 160, 112, { fill: 'surface', stroke: 'good', r: 12, width: 2 }),
    text(342, cy - 34, 'Google Play', { weight: 700, fill: 'good' }),
    ...lock(342, cy - 4, 1, 'good'),
    lbl(342, cy + 34, 'app signing key', 'ink'), lbl(342, cy + 49, '(Google holds it)'),
    arrow(426, cy, 484, cy), lbl(455, cy - 8, 're-sign'),
    doc(506, cy - 38, 40, 52), doc(498, cy - 30, 40, 52), doc(490, cy - 22, 40, 52),
    lbl(518, cy + 50, 'split APKs', 'ink'),
    arrow(552, cy, 584, cy),
    rect(590, cy - 34, 36, 66, { fill: 'phone-body', r: 6 }), rect(594, cy - 26, 28, 50, { fill: 'phone-screen', r: 2 }),
    text(320, 204, 'Lose the upload key? Google can reset it. The app key stays safe with Google.', { size: 13, fill: 'muted' }),
  ]);
};

/** What the phone checks before accepting an update. */
export const updateCheck = ({ mini = false } = {}) => {
  if (mini) return svg(300, 214, [
    rect(8, 8, 138, 84, { fill: 'bg-2', stroke: 'line', r: 8 }),
    text(18, 28, 'Installed', { anchor: 'start', weight: 600, size: 13 }),
    lbl(18, 46, 'key K', 'ink-2', 'start'), lbl(18, 62, 'versionCode 1', 'ink-2', 'start'), lbl(18, 78, '+ Esi’s data', 'part-find', 'start'),
    rect(154, 8, 138, 84, { fill: 'surface', stroke: 'part-share', r: 8 }),
    text(164, 28, 'New APK', { anchor: 'start', weight: 600, size: 13 }),
    lbl(164, 46, 'key ?', 'ink-2', 'start'), lbl(164, 62, 'versionCode ?', 'ink-2', 'start'),
    mark(26, 112, true, 5), lbl(40, 116, 'same package', 'ink-2', 'start'),
    text(26, 136, '?', { weight: 700, fill: 'warn', size: 14 }), lbl(40, 136, 'same signature', 'ink-2', 'start'),
    text(26, 156, '?', { weight: 700, fill: 'warn', size: 14 }), lbl(40, 156, 'higher versionCode', 'ink-2', 'start'),
    lbl(77, 178, 'all pass: data kept', 'good'), lbl(223, 178, 'any fails', 'bad'),
    rect(8, 184, 138, 26, { fill: 'good', op: 0.15, stroke: 'good', r: 13 }), text(77, 202, 'Updated', { size: 13, weight: 700, fill: 'good' }),
    rect(154, 184, 138, 26, { fill: 'bad', op: 0.15, stroke: 'bad', r: 13 }), text(223, 202, 'Refused', { size: 13, weight: 700, fill: 'bad' }),
  ]);
  const cols = [
    ['key L', 'versionCode 2', 0, 'Refused', 'different signature', 'bad'],
    ['key K', 'versionCode 1', 1, 'Refused', 'versionCode not higher', 'bad'],
    ['key K', 'versionCode 2', -1, 'Updated', 'Esi’s data kept', 'good'],
  ];
  return svg(640, 246, [
    rect(20, 10, 600, 40, { fill: 'bg-2', stroke: 'line', r: 8 }),
    text(320, 35, 'Installed on Esi’s phone: com.pocketmarket · key K · versionCode 1 · her data', { size: 13, weight: 600 }),
    ...cols.map(([k, v, bad, res, why, col], i) => {
      const x = 22 + i * 206, cx = x + 94;
      return [
        rect(x, 70, 188, 74, { fill: 'surface', stroke: 'part-share', r: 8 }),
        text(cx, 92, 'New APK', { weight: 600, size: 13 }),
        text(cx, 112, k, { size: 13, fill: bad === 0 ? 'bad' : 'ink-2', weight: bad === 0 ? 700 : 400 }),
        text(cx, 130, v, { size: 13, fill: bad === 1 ? 'bad' : 'ink-2', weight: bad === 1 ? 700 : 400 }),
        arrow(cx, 146, cx, 172),
        rect(x, 176, 188, 58, { fill: col, op: 0.15, stroke: col, r: 10 }),
        text(cx, 200, res, { weight: 700, fill: col, size: 15 }),
        text(cx, 220, why, { size: 12, fill: col }),
      ];
    }).flat(),
  ]);
};
