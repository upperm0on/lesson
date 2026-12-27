// Drawings for unit 5: paging, disks, protection. Colours are tokens only (see kit.js).
import { svg, arrow, text, rect, path, line, dot, circle, c } from './kit.js';

// ── local helpers ─────────────────────────────────────────
const node = (x, y, w, h, label, { fill = 'surface', stroke = 'line', size = 14, weight = 600, sub = '', ink = 'ink', width = 1.5, dash = '', r = 8, subInk = 'muted' } = {}) =>
  rect(x, y, w, h, { fill, stroke, r, width, dash })
  + (label ? text(x + w / 2, y + h / 2 + (sub ? -3 : 5), label, { size, weight, fill: ink }) : '')
  + (sub ? text(x + w / 2, y + h / 2 + 15, sub, { size: 12, fill: subInk }) : '');
const tint = (x, y, w, h, tok, { op = 0.16, r = 8, stroke = tok, width = 1.5, dash = '' } = {}) =>
  rect(x, y, w, h, { fill: 'surface', r }) + rect(x, y, w, h, { fill: tok, op, stroke, r, width, dash });
const curve = (d, { stroke = 'ink-2', width = 1.8, dash = '' } = {}) =>
  `<path d="${d}" marker-end="url(#ah)" style="fill:none;stroke:${c(stroke)};stroke-width:${width}${dash ? `;stroke-dasharray:${dash}` : ''}"/>`;
const L = (x, y, s, o = {}) => text(x, y, s, { anchor: 'start', size: 13, fill: 'ink-2', ...o });
const M = (x, y, s, o = {}) => text(x, y, s, { size: 13, fill: 'ink-2', ...o });
const cross = (x, y, s = 7) => line(x - s, y - s, x + s, y + s, { stroke: 'bad', width: 2.6 }) + line(x - s, y + s, x + s, y - s, { stroke: 'bad', width: 2.6 });

// ── Module 12 · paging ─────────────────────────────────────
/** Two programs, one address, two answers, one RAM. */
export const pagingHook = () => svg(300, 290, [
  ...[[4, 'Program A', '5', 'part-think'], [156, 'Program B', '99', 'part-test']].map(([x, n, v, t]) => [
    rect(x, 8, 140, 118, { fill: 'surface', stroke: t, r: 10, width: 2 }),
    rect(x, 8, 140, 28, { fill: t, op: 0.18, r: 10 }),
    M(x + 70, 27, n, { weight: 600, fill: 'ink', size: 14 }),
    M(x + 70, 62, 'reads 8200', { size: 14 }),
    M(x + 70, 102, v, { size: 26, weight: 700, fill: 'ink' }),
  ].join('')),
  curve('M74,128 C74,166 96,172 118,196'), curve('M226,128 C226,166 204,172 182,196'),
  rect(40, 200, 220, 46, { fill: 'bg-2', stroke: 'ink-2', r: 8 }),
  text(150, 229, 'one RAM', { size: 16, weight: 600 }),
  M(150, 276, 'Same address, different answers', { fill: 'muted', size: 14 }),
]);

/** Each process has a private map; the same address leads to two places. */
export const pagingMaps = () => {
  const row = (y, who, tok, ty) => [
    node(14, y, 120, 58, who, { fill: 'surface', stroke: tok, width: 2, sub: 'asks for 8200' }),
    arrow(138, y + 29, 206, y + 29),
    tint(210, y, 150, 58, tok), M(285, y + 25, `${who}'s map`, { weight: 600, fill: 'ink' }), M(285, y + 45, `8200 → ${ty}`, { fill: 'ink' }),
  ].join('');
  return svg(640, 250, [
    row(38, 'Process A', 'part-think', 20488), row(154, 'Process B', 'part-test', 36872),
    rect(470, 16, 150, 218, { fill: 'bg-2', stroke: 'ink-2', r: 8 }),
    M(545, 38, 'RAM', { weight: 600, fill: 'ink' }),
    tint(480, 78, 130, 34, 'part-think'), M(545, 100, '20488', { weight: 600, fill: 'ink' }),
    tint(480, 172, 130, 34, 'part-test'), M(545, 194, '36872', { weight: 600, fill: 'ink' }),
    curve('M362,67 C410,67 430,95 476,95'), curve('M362,183 C410,183 430,189 476,189'),
    M(545, 142, 'other memory', { size: 12, fill: 'muted' }),
  ]);
};

/** 5000 = page 1 + 904; the page moves to frame 7, the 904 stays. */
export const pagingSplit = () => {
  const px = 60, pw = 100;
  return svg(640, 330, [
    L(px, 24, 'What the process sees: its pages, 4,096 bytes each', { weight: 600, fill: 'ink' }),
    ...[0, 1, 2, 3, 4].map((i) => (i === 1 ? tint(px + i * pw, 36, pw, 40, 'accent') : rect(px + i * pw, 36, pw, 40, { stroke: 'line', r: 4 })) + M(px + i * pw + pw / 2, 61, `page ${i}`, { fill: i === 1 ? 'ink' : 'muted', weight: i === 1 ? 600 : 400 })),
    ...[0, 1, 2, 3, 4, 5].map((i) => text(px + i * pw, 92, String(i * 4096), { size: 12, fill: 'muted' })),
    line(px + pw + 22, 30, px + pw + 22, 82, { stroke: 'hot', width: 2.5 }),
    M(px + pw + 22, 114, 'address 5000', { weight: 600, fill: 'hot' }),
    M(px + pw + 22, 132, 'page 1, 904 bytes in', { fill: 'ink-2' }),
    arrow(px + pw + 22, 142, 402, 206),
    L(330, 166, 'page table: page 1 → frame 7', { fill: 'ink' }),
    L(px, 200, 'What RAM really holds: frames', { weight: 600, fill: 'ink' }),
    ...[4, 5, 6, 7, 8].map((f, i) => (f === 7 ? tint(px + i * pw, 212, pw, 40, 'accent') : rect(px + i * pw, 212, pw, 40, { stroke: 'line', fill: 'bg-2', r: 4 })) + M(px + i * pw + pw / 2, 237, `frame ${f}`, { fill: f === 7 ? 'ink' : 'muted', weight: f === 7 ? 600 : 400 })),
    ...[4, 5, 6, 7, 8, 9].map((f, i) => text(px + i * pw, 268, String(f * 4096), { size: 12, fill: 'muted' })),
    line(px + 3 * pw + 22, 206, px + 3 * pw + 22, 258, { stroke: 'hot', width: 2.5 }),
    M(px + 3 * pw + 22, 290, '28672 + 904 = 29576', { weight: 600, fill: 'hot' }),
    M(px + 3 * pw + 22, 310, 'still 904 bytes in', { fill: 'ink-2' }),
  ]);
};

/** The three reasons a page has no frame. */
export const pagingFault = () => {
  const B = [
    ['Saved on disk', 'The OS reads it into a frame.', 'Slow: a disk is involved.', 'warn', 'try again'],
    ['Never used yet', 'The OS hands out a frame', 'filled with zeros. No disk.', 'good', 'try again'],
    ['Not yours at all', 'The OS normally stops', 'the program.', 'bad', 'segmentation fault'],
  ];
  return svg(640, 270, [
    node(190, 12, 260, 46, 'The page has no frame: page fault', { fill: 'bg-2', stroke: 'ink-2' }),
    ...B.map(([h, a, b, t, end], i) => {
      const x = 14 + i * 208;
      return [
        arrow(320 + (i - 1) * 60, 60, x + 98, 92),
        tint(x, 96, 196, 96, t),
        M(x + 98, 120, h, { size: 15, weight: 600, fill: 'ink' }), M(x + 98, 148, a), M(x + 98, 168, b),
        arrow(x + 98, 194, x + 98, 222), M(x + 98, 244, end, { weight: 600, fill: t }),
      ].join('');
    }),
  ]);
};

/** The same five requests with two frames: FIFO throws out page 1, LRU keeps it. */
export const pagingEvict = () => {
  const refs = [1, 2, 1, 3, 1];
  const runs = [
    ['FIFO: out goes the one loaded first', 14, [[1, null], [1, 2], [1, 2], [3, 2], [3, 1]], [1, 1, 0, 1, 1], '4 faults'],
    ['LRU: out goes the one unused longest', 332, [[1, null], [1, 2], [1, 2], [1, 3], [1, 3]], [1, 1, 0, 1, 0], '3 faults'],
  ];
  return svg(640, 236, runs.flatMap(([title, x, fr, miss, total]) => [
    L(x, 22, title, { weight: 600, fill: 'ink' }),
    L(x, 54, 'page', { size: 12, fill: 'muted' }), L(x, 88, 'frame 1', { size: 12, fill: 'muted' }), L(x, 122, 'frame 2', { size: 12, fill: 'muted' }),
    ...refs.map((p, i) => {
      const cx = x + 56 + i * 48, m = miss[i], prev = fr[i - 1] || [];
      return [
        text(cx + 20, 55, String(p), { size: 16, weight: 700 }),
        ...fr[i].map((v, k) => (v != null && v !== prev[k] ? tint(cx, 67 + k * 34, 40, 30, 'hot', { r: 5 }) : rect(cx, 67 + k * 34, 40, 30, { fill: v == null ? 'bg-2' : 'surface', stroke: 'line', r: 5 })) + (v != null ? text(cx + 20, 87 + k * 34, String(v), { size: 14, weight: 600 }) : '')),
        text(cx + 20, 156, m ? 'fault' : 'hit', { size: 12, weight: 600, fill: m ? 'bad' : 'good' }),
      ].join('');
    }),
    L(x + 56, 190, total, { size: 16, weight: 700, fill: 'ink' }),
  ]).concat([M(320, 224, 'Orange: the page just loaded. The two rules differ at the fourth request.', { fill: 'muted' })]));
};

/** Worked example: 8200 through A's table and B's table. */
export const pagingWorked = () => svg(640, 230, [
  node(14, 84, 96, 50, '8200', { stroke: 'ink-2', size: 18 }),
  arrow(112, 109, 158, 109), M(134, 98, '÷ 4096', { size: 12, fill: 'muted' }),
  node(162, 62, 92, 40, 'page 2', { stroke: 'accent', width: 2 }), node(162, 116, 92, 40, 'offset 8', { stroke: 'hot', width: 2 }),
  curve('M256,76 C290,70 290,46 322,46'), curve('M256,88 C290,96 290,168 322,168'),
  ...[[20, 'part-think', "A's table", 'page 2 → frame 5', '5 × 4096 + 8', '?'], [142, 'part-test', "B's table", 'page 2 → frame 9', '9 × 4096 + 8', '?']].flatMap(([y, t, h, r, s]) => [
    tint(326, y, 146, 54, t), M(399, y + 22, h, { weight: 600, fill: 'ink' }), M(399, y + 42, r, { fill: 'ink' }),
    arrow(474, y + 27, 506, y + 27), node(510, y, 116, 54, s, { size: 13, sub: 'where in RAM?', stroke: 'line' }),
  ]),
  M(320, 222, 'Only the page number goes through the table. The offset is kept.', { fill: 'muted' }),
]);

/** TLB: the short path and the long path. */
export const pagingTlb = () => svg(640, 230, [
  node(14, 78, 92, 52, 'CPU', { sub: 'page 2?', stroke: 'ink-2' }),
  arrow(108, 104, 158, 104),
  rect(162, 40, 170, 130, { fill: 'bg-2', stroke: 'accent', r: 8, width: 2 }),
  M(247, 62, 'TLB: recent pages', { weight: 600, fill: 'ink' }),
  ...[['A · 2 → 5', 1], ['A · 1 → 7', 0], ['B · 2 → 9', 0]].map(([s, h], i) => (h ? tint(176, 74 + i * 29, 142, 25, 'good', { r: 4 }) : rect(176, 74 + i * 29, 142, 25, { stroke: 'line' })) + M(247, 91 + i * 29, s, { fill: 'ink' })),
  arrow(334, 82, 466, 82, { stroke: 'good' }), M(400, 72, 'hit: at once', { weight: 600, fill: 'good' }),
  node(470, 40, 150, 72, 'frame 5', { sub: 'then read the data', stroke: 'good', width: 2 }),
  curve('M247,172 C247,200 280,204 332,204', { stroke: 'warn' }),
  node(336, 178, 170, 44, 'page table in RAM', { size: 13, stroke: 'warn', width: 2 }),
  curve('M508,200 C545,200 552,150 550,116', { stroke: 'warn' }),
  M(196, 216, 'miss: extra', { weight: 600, fill: 'warn' }),
]);

/** Segments leave odd-sized holes; equal pages always fit. */
export const pagingSegments = () => {
  const bar = (y, parts) => parts.reduce(([x, out], [w, s, t]) => [x + w, [...out, t ? tint(x, y, w, 44, t, { r: 3 }) : rect(x, y, w, 44, { fill: 'surface', stroke: 'muted', dash: '4 3', r: 3 }), M(x + w / 2, y + 27, s, { fill: t ? 'ink' : 'muted', size: 12 })]], [20, []])[1];
  return svg(640, 270, [
    L(20, 22, 'Segments: pieces of different sizes', { weight: 600, fill: 'ink' }),
    ...bar(32, [[130, 'code 26 KB', 'part-think'], [90, 'free 18', null], [150, 'heap 30 KB', 'part-find'], [100, 'free 20', null], [130, 'stack 26 KB', 'part-test']]),
    L(20, 98, 'A new 30 KB piece does not fit, although 38 KB is free in total.', { fill: 'bad' }),
    L(20, 148, 'Pages: every piece is the same size', { weight: 600, fill: 'ink' }),
    ...Array.from({ length: 15 }, (_, i) => { const t = ['part-think', 'part-think', 'new', 'part-find', 'new', 'part-find', 'part-find', 'new', 'part-test', 'new', 'part-test', 'new', 'new', 'new', 'new'][i]; return t === 'new' ? tint(20 + i * 40, 158, 36, 44, 'good', { r: 3, width: 2.5 }) : tint(20 + i * 40, 158, 36, 44, t, { r: 3 }); }),
    L(20, 226, 'Any free frame will do, so a new process can be spread over the gaps (green).', { fill: 'good' }),
    L(20, 250, 'The only waste is the unused end of a last page.', { fill: 'muted' }),
  ]);
};

/** Faults against frames on Belady's string: FIFO goes up from 3 to 4, LRU never does. */
export const pagingBelady = () => {
  const X = (f) => 80 + (f - 1) * 92, Y = (v) => 226 - v * 14;
  const fifo = [12, 12, 9, 10, 5, 5], lru = [12, 12, 10, 8, 5, 5];
  const poly = (d) => d.map((v, i) => `${i ? 'L' : 'M'}${X(i + 1)},${Y(v)}`).join(' ');
  return svg(640, 280, [
    ...[0, 4, 8, 12].map((v) => line(70, Y(v), 560, Y(v), { stroke: 'line', width: 1 }) + text(60, Y(v) + 4, String(v), { anchor: 'end', size: 12, fill: 'muted' })),
    ...[1, 2, 3, 4, 5, 6].map((f) => text(X(f), 246, String(f), { size: 12, fill: 'muted' })),
    M(310, 268, 'frames given to the process'), L(16, 24, 'page faults', { fill: 'ink-2' }),
    path(poly(lru), { stroke: 'accent', width: 2.5 }), path(poly(fifo), { stroke: 'hot', width: 2.5 }),
    ...fifo.map((v, i) => dot(X(i + 1), Y(v), 5, 'hot')), ...lru.map((v, i) => dot(X(i + 1), Y(v), 4, 'accent')),
    M(X(3) - 4, Y(9) + 22, 'FIFO 9', { weight: 600, fill: 'hot' }), M(X(4) + 34, Y(10) - 6, 'FIFO 10', { weight: 600, fill: 'hot' }),
    M(X(3) + 28, Y(10) - 10, 'LRU 10', { weight: 600, fill: 'accent' }), M(X(4) - 26, Y(8) + 18, 'LRU 8', { weight: 600, fill: 'accent' }),
  ]);
};

// ── Module 13 · disks ──────────────────────────────────────
const photoIcon = (x, y, w, h, op = 1) => `<g style="opacity:${op}">${rect(x, y, w, h, { fill: 'lake', op: 0.35, stroke: 'ink-2', r: 5 })}${path(`M${x + 4},${y + h - 5} l${w * 0.28},${-h * 0.45} l${w * 0.22},${h * 0.25} l${w * 0.16},${-h * 0.15} l${w * 0.22},${h * 0.35} z`, { stroke: 'none', fill: 'good' })}${dot(x + w * 0.74, y + h * 0.28, 4, 'gold')}</g>`;

/** Album → app's trash → really deleted. */
export const diskHook = () => svg(300, 300, [
  rect(4, 6, 292, 78, { fill: 'surface', stroke: 'line', r: 10 }), photoIcon(18, 20, 66, 50),
  L(100, 42, 'In the album', { weight: 600, fill: 'ink', size: 14 }), L(100, 64, 'you press delete', { size: 14 }),
  arrow(50, 86, 50, 108),
  rect(4, 112, 292, 78, { fill: 'surface', stroke: 'warn', r: 10, width: 2 }), photoIcon(18, 126, 66, 50),
  L(100, 148, 'In the app’s trash', { weight: 600, fill: 'ink', size: 14 }), L(100, 170, 'still a file, for 30 days', { size: 14 }),
  arrow(50, 192, 50, 214),
  rect(4, 218, 292, 78, { fill: 'bg-2', stroke: 'muted', r: 10, dash: '5 4' }), text(51, 268, '?', { size: 34, weight: 700, fill: 'hot' }),
  L(100, 254, 'Trash emptied', { weight: 600, fill: 'ink', size: 14 }), L(100, 276, 'is it gone now?', { size: 14 }),
]);

/** One platter from above: move to the track, wait for the block, read it. */
export const diskReadTimes = () => {
  const cx = 160, cy = 146, ang = (d) => (d * Math.PI) / 180;
  const arc = (r, a0, a1) => `M${cx + r * Math.cos(ang(a0))},${cy + r * Math.sin(ang(a0))} A${r},${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${cx + r * Math.cos(ang(a1))},${cy + r * Math.sin(ang(a1))}`;
  return svg(640, 290, [
    circle(cx, cy, 130, { fill: 'bg-2', stroke: 'ink-2' }),
    ...[112, 92, 72, 52].map((r) => `<circle cx="${cx}" cy="${cy}" r="${r}" style="fill:none;stroke:${c(r === 72 ? 'accent' : 'silver')};stroke-width:${r === 72 ? 2.5 : 1.2}"/>`),
    circle(cx, cy, 24, { fill: 'silver', stroke: 'ink-2' }),
    path(arc(72, 175, 205), { stroke: 'hot', width: 11 }),
    // arm from the right; tip on the track now, dashed tip where it came from
    line(330, 236, cx + 112 * Math.cos(ang(12)), cy + 112 * Math.sin(ang(12)), { stroke: 'muted', width: 6, dash: '3 5' }),
    line(330, 236, cx + 72 * Math.cos(ang(20)), cy + 72 * Math.sin(ang(20)), { stroke: 'ink-2', width: 8 }),
    circle(330, 236, 12, { fill: 'ink-2' }),
    `<path d="${arc(142, 205, 250)}" marker-end="url(#ah)" style="fill:none;stroke:${c('ink-2')};stroke-width:1.8"/>`,
    M(330, 272, 'arm', { weight: 600 }),
    M(cx - 72, cy + 58, 'block', { weight: 600, fill: 'hot' }),
    ...[['1  Seek', 'the arm moves to the right track', 'about 9 ms', 'accent'], ['2  Rotation', 'wait until the block comes round', 'about 4.2 ms', 'warn'], ['3  Transfer', 'read the block as it passes', '0.03 ms', 'good']].flatMap(([h, t, v, tok], i) => [
      tint(372, 22 + i * 84, 256, 72, tok), L(386, 48 + i * 84, h, { size: 15, weight: 600, fill: 'ink' }), text(616, 48 + i * 84, v, { anchor: 'end', size: 15, weight: 700 }), L(386, 74 + i * 84, t),
    ]),
  ]);
};

/** The same four waiting requests, served in two orders. */
export const diskQueueOrder = () => {
  const X = (ox, t) => ox + (t / 100) * 250;
  return svg(640, 226, [[24, 'In order of arrival', [40, 80, 30, 70, 20], '180 tracks of travel', 'bad'], [352, 'Nearest first', [40, 30, 20, 70, 80], '80 tracks of travel', 'good']].flatMap(([ox, h, p, total, tok]) => [
    L(ox, 20, h, { weight: 600, fill: 'ink', size: 14 }),
    line(ox, 48, ox + 250, 48, { stroke: 'ink-2' }),
    ...[0, 20, 40, 60, 80, 100].map((t) => line(X(ox, t), 44, X(ox, t), 52) + text(X(ox, t), 40, String(t), { size: 12, fill: 'muted' })),
    ...p.slice(1).map((t, i) => `<line x1="${X(ox, p[i])}" y1="${66 + i * 30}" x2="${X(ox, t)}" y2="${66 + (i + 1) * 30}" style="stroke:${c(tok)};stroke-width:2.4"/>`),
    ...p.map((t, i) => dot(X(ox, t), 66 + i * 30, 4, i ? tok : 'ink')),
    ...p.map((t, i) => { const left = i && t < 40; return text(X(ox, t) + (left ? -10 : 10), 71 + i * 30, i ? String(t) : 'head at 40', { anchor: left ? 'end' : 'start', size: 13, weight: 600 }); }),
    L(ox, 216, total, { size: 15, weight: 700, fill: 'ink' }),
  ]));
};

/** Name → inode number → list of blocks. */
export const diskInode = () => svg(640, 260, [
  L(14, 22, 'Directory /home/ama', { weight: 600, fill: 'ink' }),
  ...[['name', 'inode'], ['notes.txt', '13'], ['cv.pdf', '27']].flatMap(([a, b], i) => [
    rect(14, 32 + i * 32, 104, 32, { fill: i ? 'surface' : 'bg-2', stroke: 'line', r: 0 }), rect(118, 32 + i * 32, 58, 32, { fill: i ? 'surface' : 'bg-2', stroke: i === 1 ? 'accent' : 'line', r: 0, width: i === 1 ? 2.5 : 1.5 }),
    L(24, 53 + i * 32, a, { weight: i ? 400 : 600, fill: 'ink' }), M(147, 53 + i * 32, b, { weight: i === 1 ? 700 : i ? 400 : 600, fill: 'ink' }),
  ]),
  arrow(178, 80, 236, 80, { stroke: 'accent' }),
  rect(240, 32, 176, 142, { fill: 'surface', stroke: 'accent', r: 8, width: 2 }),
  L(254, 56, 'Inode 13', { size: 15, weight: 700, fill: 'ink' }),
  L(254, 82, 'owner: ama'), L(254, 104, 'size, dates, permissions'), L(254, 126, 'names pointing here: 1'), L(254, 154, 'blocks: 30, 31', { weight: 700, fill: 'ink' }),
  arrow(418, 148, 472, 106), arrow(418, 152, 472, 154),
  L(478, 22, 'Blocks on the disk', { weight: 600, fill: 'ink' }),
  ...[['29', 'something else', null], ['30', 'Dear Kofi,', 'hot'], ['31', 'see you at 4.', 'hot'], ['32', 'free', null]].flatMap(([k, s, t], i) => [
    t ? tint(478, 32 + i * 48, 148, 42, t) : rect(478, 32 + i * 48, 148, 42, { fill: 'bg-2', stroke: 'line' }),
    L(488, 58 + i * 48, k, { weight: 700, fill: 'ink' }), L(518, 58 + i * 48, s, { fill: t ? 'ink' : 'muted' }),
  ]),
  M(320, 250, 'The name is only in the directory. The inode does not know what the file is called.', { fill: 'muted' }),
]);

/** After the last name is removed: hard disk beside SSD. */
export const diskDelete = () => {
  const one = (x, y, k, s, kind) => (kind === 'other' || kind === 'none' ? rect(x, y, 114, 42, { fill: 'bg-2', stroke: kind === 'none' ? 'muted' : 'ink-2', dash: kind === 'none' ? '5 4' : '', r: 8 }) : tint(x, y, 114, 42, kind, { dash: kind === 'warn' ? '5 4' : '' }))
    + M(x + 57, y + 17, `block ${k}`, { size: 12, fill: 'muted' }) + M(x + 57, y + 34, s, { fill: 'ink', weight: 600 });
  const pair = (x, y, a, b, ka, kb) => one(x, y, 30, a, ka) + one(x + 120, y, 31, b, kb);
  const HD = 118, SD = 392;
  return svg(640, 312, [
    M(HD + 117, 20, 'Hard disk', { size: 15, weight: 600, fill: 'ink' }), M(SD + 117, 20, 'SSD', { size: 15, weight: 600, fill: 'ink' }),
    ...[['File in use', 34], ['Name deleted', 104], ['Later', 174]].map(([s, y]) => L(10, y + 26, s, { weight: 600, fill: 'ink' })),
    ...[HD, SD].flatMap((x) => [pair(x, 34, 'Dear Kofi,', 'see you at 4.', 'good', 'good'), pair(x, 104, 'Dear Kofi,', 'see you at 4.', 'warn', 'warn')]),
    pair(HD, 174, 'another file', 'see you at 4.', 'other', 'warn'), pair(SD, 174, 'not returned', 'not returned', 'none', 'none'),
    M(HD + 117, 238, 'only overwriting removes it'), M(SD + 117, 238, 'after TRIM, the drive normally'), M(SD + 117, 255, 'stops returning the old data'),
    tint(118, 282, 20, 16, 'good', { r: 3 }), L(145, 295, 'belongs to notes.txt'), tint(330, 282, 20, 16, 'warn', { r: 3, dash: '4 3' }), L(357, 295, 'marked free, still readable'),
  ]);
};

/** Ordered journaling: which writes come first, and what a crash leaves. */
export const diskJournal = () => {
  const W = [['data', 'into block 32', 'hot'], ['journal', 'what will change', 'accent'], ['commit', '“that was all”', 'accent'], ['inode', 'blocks: 30–32', 'good'], ['free map', '32 is taken', 'good']];
  return svg(640, 230, [
    ...W.flatMap(([h, s, t], i) => [tint(10 + i * 126, 40, 112, 60, t), M(66 + i * 126, 65, `${i + 1}  ${h}`, { weight: 600, fill: 'ink', size: 14 }), M(66 + i * 126, 87, s, { size: 12 }), i < 4 ? arrow(123 + i * 126, 70, 134 + i * 126, 70) : '']),
    M(320, 22, 'Adding a block to a file, one write after another', { fill: 'muted' }),
    line(381, 32, 381, 128, { stroke: 'hot', width: 2.5, dash: '5 4' }),
    rect(10, 134, 364, 76, { fill: 'bg-2', stroke: 'line' }), rect(388, 134, 242, 76, { fill: 'bg-2', stroke: 'line' }),
    M(192, 158, 'Power fails before the commit is written', { weight: 600, fill: 'ink' }), M(192, 178, 'The note is ignored: the file is as it was.'), M(192, 198, 'The new text is lost.'),
    M(509, 158, 'Power fails after it', { weight: 600, fill: 'ink' }), M(509, 178, 'The note is finished at restart:'), M(509, 198, 'the new text is there.'),
  ]);
};

/** The nine reads of /home/ama/notes.txt. */
export const diskWorked = () => {
  const R0 = [['inode 2', 'block 10'], ['block 10', 'home: 11'], ['inode 11', 'block 11'], ['block 11', 'ama: 12'], ['inode 12', 'block 12'], ['block 12', 'notes.txt: 13'], ['inode 13', 'blocks 30, 31'], ['block 30', 'Dear Kofi,'], ['block 31', 'see you at 4.']];
  const pos = (i) => (i < 4 ? [14 + i * 157, 46] : i < 7 ? [14 + (i - 4) * 157, 138] : [14 + (i - 7) * 157, 230]);
  return svg(640, 306, [
    ...[['/  and  home', 34], ['ama  and  notes.txt', 126], ['the text itself', 218]].map(([s, y]) => L(14, y, s, { fill: 'muted', size: 12 })),
    ...R0.flatMap(([a, b], i) => {
      const [x, y] = pos(i), ino = a.startsWith('inode');
      return [tint(x, y, 138, 56, i > 6 ? 'good' : ino ? 'accent' : 'warn'), text(x + 10, y + 22, `${i + 1}  ${a}`, { anchor: 'start', size: 14, weight: 700 }), L(x + 10, y + 43, `→ ${b}`, { fill: 'ink' }), [3, 6, 8].includes(i) ? '' : arrow(x + 139, y + 28, x + 155, y + 28)];
    }),
    ...[['inode', 'accent'], ['directory block', 'warn'], ['file contents', 'good']].flatMap(([s, t], i) => [tint(350, 232 + i * 22, 16, 14, t, { r: 3 }), L(374, 244 + i * 22, s)]),
  ]);
};

/** One queue, two ways of sweeping: SCAN goes to the edge, LOOK turns at the last request. */
export const diskSweep = () => {
  const X = (t) => 50 + (t / 199) * 540;
  const draw = (y, p, tok) => p.slice(1).map((t, i) => `<line x1="${X(p[i])}" y1="${y + i * 9}" x2="${X(t)}" y2="${y + (i + 1) * 9}" style="stroke:${c(tok)};stroke-width:2.4"/>`).join('') + p.map((t, i) => dot(X(t), y + i * 9, 3.5, t === 0 ? 'bad' : tok)).join('');
  return svg(640, 280, [
    line(50, 34, 590, 34, { stroke: 'ink-2' }),
    ...[14, 37, 53, 65, 98, 122, 183].map((t) => line(X(t), 30, X(t), 38) + text(X(t), 24, String(t), { size: 12, fill: t === 53 ? 'hot' : 'muted', weight: t === 53 ? 700 : 400 })), text(X(0), 24, '0', { size: 12, fill: 'muted' }),
    draw(54, [53, 37, 14, 0, 65, 67, 98, 122, 124, 183], 'accent'), L(330, 84, 'SCAN, going down first: 236 tracks', { weight: 600, fill: 'accent' }), L(X(0) + 8, 106, 'goes on to the edge', { size: 12, fill: 'bad' }),
    draw(168, [53, 37, 14, 65, 67, 98, 122, 124, 183], 'good'), L(330, 194, 'LOOK, going down first: 208 tracks', { weight: 600, fill: 'good' }),
    M(320, 270, 'Head starts at track 53. Time runs downwards.', { fill: 'muted' }),
  ]);
};

/** Two names, one inode. */
export const diskLinks = () => svg(640, 190, [
  node(14, 24, 170, 46, 'notes.txt', { stroke: 'ink-2' }), node(14, 114, 170, 46, 'backup.txt', { stroke: 'ink-2' }),
  arrow(186, 48, 262, 82), arrow(186, 136, 262, 104),
  rect(266, 56, 170, 76, { fill: 'surface', stroke: 'accent', r: 8, width: 2 }), M(351, 84, 'Inode 13', { weight: 700, fill: 'ink', size: 15 }), M(351, 110, 'names: 2'),
  arrow(438, 94, 492, 94), tint(496, 56, 130, 76, 'hot'), M(561, 88, 'blocks', { fill: 'ink' }), M(561, 110, '30, 31', { weight: 700, fill: 'ink' }),
  cross(196, 30, 8), L(212, 28, 'delete this name…', { fill: 'bad', weight: 600 }), L(212, 168, '…and this one still leads to the data', { fill: 'good', weight: 600 }),
]);

// ── Module 14 · protection ─────────────────────────────────
const CLS = [['owner', 'part-think'], ['group', 'part-find'], ['others', 'part-test']];

/** A permission string read in three groups. mode: 'rw-r--r--' */
export const permString = ({ sums = false, mode = 'rw-r--r--' } = {}) => {
  const val = { r: 4, w: 2, x: 1 }, word = { r: 'read', w: 'write', x: 'run' };
  return svg(640, sums ? 214 : 236, [
    ...CLS.flatMap(([name, tok], gi) => {
      const x = 14 + gi * 208, part = [...mode.slice(gi * 3, gi * 3 + 3)], n = part.reduce((s, ch) => s + (val[ch] || 0), 0);
      return [
        tint(x, 34, 196, sums ? 164 : 116, tok), M(x + 98, 22, name, { weight: 600, fill: tok, size: 15 }),
        ...part.flatMap((ch, i) => [rect(x + 11 + i * 60, 46, 54, 50, { fill: ch === '-' ? 'bg-2' : 'surface', stroke: ch === '-' ? 'line' : tok, r: 6, width: 2 }), text(x + 38 + i * 60, 80, ch, { size: 26, weight: 700, fill: ch === '-' ? 'muted' : 'ink' }), M(x + 38 + i * 60, 116, sums ? String(val[ch] || 0) : ch === '-' ? 'no' : word[ch], { size: sums ? 16 : 13, fill: ch === '-' ? 'muted' : 'ink' })]),
        sums ? M(x + 68, 116, '+', { size: 16 }) + M(x + 128, 116, '+', { size: 16 }) + line(x + 20, 130, x + 176, 130, { stroke: tok }) + text(x + 98, 176, String(n), { size: 34, weight: 700 }) : M(x + 98, 140, ['ama, who owns it', 'anyone in the file’s group', 'everybody else'][gi], { size: 13 }),
      ];
    }),
    sums ? '' : [
      M(320, 184, 'The kernel picks ONE of the three: the first that matches.', { weight: 600, fill: 'ink', size: 14 }),
      M(320, 208, 'Owner? use the first. If not, in the group? use the second. If not, use the third.'),
    ].join(''),
  ]);
};

const appBox = (x, y, s, { tok = 'lake', w = 54, h = 34 } = {}) => tint(x, y, w, h, tok, { op: 0.35, r: 5 }) + M(x + w / 2, y + h / 2 + 5, s, { fill: 'ink', weight: 600 });
/** VMs: each has its own kernel, on top of the host's. */
export const vmStack = () => svg(640, 262, [
  ...['A', 'B', 'C'].flatMap((s, i) => {
    const x = 20 + i * 150;
    return [rect(x, 14, 138, 126, { fill: 'surface', stroke: 'part-think', r: 8, width: 2 }), M(x + 69, 34, `virtual machine ${i + 1}`, { weight: 600, fill: 'ink' }), appBox(x + 12, 44, `app ${s}`, { w: 114 }), tint(x + 12, 88, 114, 42, 'part-think'), M(x + 69, 114, 'its own kernel', { weight: 600, fill: 'ink' })];
  }),
  tint(20, 152, 438, 38, 'hot'), M(239, 176, 'host kernel with the hypervisor', { weight: 600, fill: 'ink' }),
  rect(20, 202, 438, 38, { fill: 'bg-2', stroke: 'ink-2', r: 8 }), M(239, 226, 'one real computer', { weight: 600, fill: 'ink' }),
  L(480, 74, 'A guest kernel fails:'), L(480, 94, 'that VM stops', { weight: 700, fill: 'part-think' }),
  L(480, 166, 'The host kernel fails:'), L(480, 186, 'every VM stops', { weight: 700, fill: 'hot' }),
]);

/** Containers: walls round each app, one kernel under all of them. */
export const containerStack = () => svg(640, 262, [
  ...['A', 'B', 'C'].flatMap((s, i) => {
    const x = 20 + i * 150;
    return [rect(x, 30, 138, 86, { fill: 'surface', stroke: 'part-find', r: 8, width: 2.5, dash: '7 4' }), M(x + 69, 52, `container ${i + 1}`, { weight: 600, fill: 'ink' }), appBox(x + 12, 64, `app ${s}`, { w: 114, h: 40 })];
  }),
  tint(20, 136, 438, 46, 'hot'), M(239, 164, 'one kernel, shared by all three', { weight: 600, fill: 'ink' }),
  rect(20, 196, 438, 38, { fill: 'bg-2', stroke: 'ink-2', r: 8 }), M(239, 220, 'one real computer', { weight: 600, fill: 'ink' }),
  L(480, 64, 'An app fails:'), L(480, 84, 'only that one stops', { weight: 700, fill: 'part-find' }),
  L(480, 150, 'The kernel fails:'), L(480, 170, 'all of them stop', { weight: 700, fill: 'hot' }),
]);

/** A password is never stored; its salted hash is. */
export const passwordHash = () => svg(640, 232, [
  L(14, 22, 'When you choose the password', { weight: 600, fill: 'ink' }),
  node(14, 34, 124, 44, 'password', { stroke: 'ink-2' }), M(152, 61, '+', { size: 18 }), node(166, 34, 104, 44, 'random salt', { size: 13, stroke: 'warn' }),
  arrow(272, 56, 306, 56), tint(310, 34, 110, 44, 'accent'), M(365, 61, 'slow hash', { weight: 600, fill: 'ink' }), arrow(422, 56, 456, 56),
  rect(460, 34, 166, 44, { fill: 'bg-2', stroke: 'ink-2', r: 8 }), M(543, 53, 'stored: salt and', { fill: 'ink' }), M(543, 70, '9f2c71e0…', { weight: 700, fill: 'ink' }),
  L(14, 122, 'When you log in', { weight: 600, fill: 'ink' }),
  node(14, 134, 124, 44, 'what you typed', { size: 13, stroke: 'ink-2' }), M(152, 161, '+', { size: 18 }), node(166, 134, 104, 44, 'the same salt', { size: 13, stroke: 'warn' }),
  arrow(272, 156, 306, 156), tint(310, 134, 110, 44, 'accent'), M(365, 161, 'slow hash', { weight: 600, fill: 'ink' }), arrow(422, 156, 456, 156),
  tint(460, 134, 166, 44, 'good'), M(543, 161, 'same result?', { weight: 700, fill: 'ink' }), arrow(543, 82, 543, 130),
  M(320, 214, 'There is no way to run the hash backwards. A thief must guess, one password at a time.', { fill: 'muted' }),
]);

/** Buffer overflow at concept level: input too long for its box runs into the return address. */
export const bufferOverflow = () => {
  const row = (y, title, cells, note, tok) => [
    L(14, y, title, { weight: 600, fill: 'ink' }),
    ...cells.map((s, i) => (i < 8 ? (s ? tint(14 + i * 40, y + 10, 38, 40, 'lake', { r: 3, op: 0.4 }) : rect(14 + i * 40, y + 10, 38, 40, { fill: 'bg-2', stroke: 'line', r: 3 })) + M(33 + i * 40, y + 35, s, { fill: 'ink', weight: 600 }) : '')),
    tint(338, y + 10, 180, 40, tok, { r: 3 }), M(428, y + 35, note, { weight: 600, fill: 'ink' }),
  ].join('');
  return svg(640, 244, [
    row(20, 'Room for 8 letters. The input has 4.', ['K', 'O', 'F', 'I', '', '', '', ''], 'return address', 'good'),
    row(104, 'The input has 14, and nobody checked.', ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'], 'A A A A A A', 'bad'),
    L(526, 50, 'intact', { weight: 600, fill: 'good' }), L(526, 134, 'overwritten', { weight: 600, fill: 'bad' }),
    M(320, 188, 'The return address says where the CPU goes when the function ends.'),
    M(320, 210, 'If input can change it, input can choose what runs next.'),
    M(320, 234, 'First defence: check the length before you copy.', { weight: 600, fill: 'ink' }),
  ]);
};

/** The whole course: one program, from bits to a container. */
export const courseJourney = () => {
  const U = [
    ['Unit 1', 'part-think', [['bits', 'the program is numbers'], ['gates', 'gates can add them'], ['boot', 'firmware starts a kernel']]],
    ['Unit 2', 'part-find', [['CPU', 'fetch, decode, execute'], ['pipeline', 'stages overlap']]],
    ['Unit 3', 'part-listen', [['cache', 'near data comes fast'], ['interrupt', 'a device rings the bell']]],
    ['Unit 4', 'part-test', [['process', 'the program is running'], ['scheduler', 'it gets its turns'], ['locks', 'threads share safely, with no deadlock']]],
    ['Unit 5', 'part-share', [['page table', 'its own private memory'], ['file system', 'its files, by name'], ['permissions', 'what it may touch'], ['container', 'walls, on a shared kernel']]],
  ];
  let y = 12;
  const out = [];
  U.forEach(([u, tok, items], ui) => {
    const h = items.length * 28 + 12;
    out.push(tint(96, y, 520, h, tok, { op: 0.12 }), L(18, y + h / 2 + 5, u, { weight: 700, fill: tok, size: 14 }));
    items.forEach(([a, b], i) => out.push(dot(118, y + 20 + i * 28, 6, tok), L(136, y + 25 + i * 28, a, { weight: 700, fill: 'ink', size: 14 }), L(260, y + 25 + i * 28, b, { size: 14 })));
    if (ui < 4) out.push(line(118, y + h, 118, y + h + 8, { stroke: 'ink-2', width: 2 }));
    y += h + 8;
  });
  return svg(640, y + 4, out);
};
