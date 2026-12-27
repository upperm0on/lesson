// Unit 3 drawings: cache (module 6) and io (module 7).
import { svg, box, line, arrow, text, rect, path } from './kit.js';

const L = { anchor: 'start' };
const list = (n) => Array.from({ length: n }, (_, i) => i);

// ───────────────────────── cache
export const cachePyramid = () => {
  const rows = [
    ['Registers', 'under 1 ns', 'about a hundred bytes', 'part-test'],
    ['L1 cache', 'about 1 ns', 'tens of KB', 'part-listen'],
    ['L2 and L3 cache', '4 to 20 ns', 'up to tens of MB', 'part-find'],
    ['RAM', 'about 100 ns', 'many GB', 'part-share'],
    ['SSD', 'about 100,000 ns', 'hundreds of GB', 'part-think'],
  ];
  const y0 = 46, h = 44;
  return svg(640, 316, [
    text(20, 28, 'smaller and faster', { ...L, size: 13, fill: 'muted' }),
    text(400, 28, 'time for one read', { size: 13, weight: 600 }), text(548, 28, 'typical size', { size: 13, weight: 600 }),
    ...rows.flatMap(([n, t, s, col], i) => {
      const w0 = 90 + i * 46, w1 = w0 + 40, y = y0 + i * (h + 4);
      return [
        path(`M${170 - w0 / 2},${y} L${170 + w0 / 2},${y} L${170 + w1 / 2},${y + h} L${170 - w1 / 2},${y + h} Z`, { fill: col, stroke: col, op: 0.18 }),
        text(170, y + 27, n, { weight: 600 }), text(400, y + 27, t, { fill: 'ink-2' }), text(548, y + 27, s, { fill: 'ink-2' }),
      ];
    }),
    line(330, y0 + 3 * (h + 4) - 2, 630, y0 + 3 * (h + 4) - 2, { dash: '5 4', stroke: 'muted' }),
    text(20, 306, 'bigger and slower', { ...L, size: 13, fill: 'muted' }),
    text(630, 306, 'above the dashed line: on the CPU chip', { anchor: 'end', size: 12, fill: 'muted' }),
  ]);
};

/** Two walks through the same 8 × 8 grid; each row is two 16-byte blocks. */
export const cacheWalks = () => {
  const cell = 30, gy = 60;
  const one = (gx, byRow) => [
    ...list(8).flatMap((r) => list(8).map((k) => {
      const n = byRow ? r * 8 + k : k * 8 + r, seen = n < 8;
      const miss = seen && (byRow ? k % 4 === 0 : true);
      return rect(gx + k * cell, gy + r * cell, cell - 2, cell - 2, { fill: seen ? (miss ? 'bad' : 'good') : 'bg-2', op: seen ? 0.75 : 1, r: 3 })
        + (seen ? `<text x="${gx + k * cell + 14}" y="${gy + r * cell + 19}" text-anchor="middle" style="fill:var(--accent-ink);font-size:13px;font-weight:600">${n + 1}</text>` : '');
    })),
    ...list(8).flatMap((r) => [0, 1].map((b) => rect(gx + b * 4 * cell - 1, gy + r * cell - 1, 4 * cell, cell, { fill: 'none', stroke: 'ink-2', r: 4, width: 1 }).replace('fill:var(--none)', 'fill:none'))),
  ];
  return svg(640, 356, [
    text(150, 24, 'Along the rows', { weight: 600, size: 15 }), text(150, 44, 'first 8 reads: 2 misses, 6 hits', { size: 13, fill: 'good' }),
    text(490, 24, 'Down the columns', { weight: 600, size: 15 }), text(490, 44, 'first 8 reads: 8 misses', { size: 13, fill: 'bad' }),
    ...one(30, true), ...one(370, false),
    rect(30, 322, 16, 16, { fill: 'bad', op: 0.75 }), text(52, 335, 'miss', { ...L, size: 13 }),
    rect(100, 322, 16, 16, { fill: 'good', op: 0.75 }), text(122, 335, 'hit', { ...L, size: 13 }),
    `<rect x="164" y="322" width="44" height="16" rx="4" style="fill:none;stroke:var(--ink-2);stroke-width:1"/>`, text(216, 335, 'one block: four numbers fetched together', { ...L, size: 13 }),
  ]);
};

/** Average time against miss rate: 1, 2, 4, 11, 26 ns. */
export const cacheMissRate = () => {
  const rows = [['100%', '0%', 1], ['99%', '1%', 2], ['97%', '3%', 4], ['90%', '10%', 11], ['75%', '25%', 26]];
  return svg(640, 256, [
    text(60, 26, 'hits', { size: 13, weight: 600 }), text(130, 26, 'misses', { size: 13, weight: 600 }), text(180, 26, 'average time for one read', { ...L, size: 13, weight: 600 }),
    ...rows.flatMap(([h, m, t], i) => {
      const y = 42 + i * 38;
      return [text(60, y + 19, h, {}), text(130, y + 19, m, { fill: 'bad' }),
        rect(180, y + 2, 15, 26, { fill: 'good', op: 0.8, r: 2 }), t > 1 ? rect(196, y + 2, (t - 1) * 15, 26, { fill: 'bad', op: 0.65, r: 2 }) : '',
        text(180 + t * 15 + 10, y + 20, `${t} ns`, { ...L, weight: 600 })];
    }),
    rect(180, 236, 13, 13, { fill: 'good', op: 0.8 }), text(199, 247, 'looking in the cache', { ...L, size: 12, fill: 'ink-2' }),
    rect(340, 236, 13, 13, { fill: 'bad', op: 0.65 }), text(359, 247, 'extra time for misses, shared out', { ...L, size: 12, fill: 'ink-2' }),
  ]);
};

/** Blocks and the one slot each may use (4 slots). */
export const cacheSlots = () => {
  const cols = ['part-share', 'part-find', 'part-listen', 'part-think'];
  return svg(640, 250, [
    text(20, 24, 'Blocks in RAM', { ...L, weight: 600 }),
    ...list(8).flatMap((b) => [rect(20 + b * 75, 38, 68, 40, { fill: cols[b % 4], stroke: cols[b % 4], op: 0.2, r: 6 }), text(54 + b * 75, 63, `block ${b}`, { size: 13, weight: 600 })]),
    ...list(8).map((b) => (b % 4 === 0 ? arrow(54 + b * 75, 80, 105 + (b ? 24 : -8), 150, { stroke: 'bad' }) : line(54 + b * 75, 80, 105 + (b % 4) * 140, 152, { stroke: 'line' }))),
    ...list(4).flatMap((s) => [rect(45 + s * 140, 154, 120, 40, { fill: cols[s], stroke: cols[s], op: 0.2, r: 6 }), text(105 + s * 140, 179, `slot ${s}`, { weight: 600 })]),
    text(616, 179, 'cache', { size: 13, fill: 'muted' }),
    text(105, 220, 'Blocks 0 and 4 share slot 0.', { size: 13, fill: 'bad', weight: 600 }),
    text(105, 238, 'Only one can stay.', { size: 13, fill: 'bad' }),
    text(420, 220, 'If a program uses only blocks 0 and 4,', { size: 13, fill: 'ink-2' }), text(420, 238, 'slots 1, 2 and 3 stay empty and do not help.', { size: 13, fill: 'ink-2' }),
  ]);
};

export const cacheTenReads = () => svg(640, 190, [
  text(20, 26, 'Ten reads of the same number', { ...L, weight: 600 }),
  ...list(10).flatMap((i) => [
    rect(20 + i * 60, 40, 52, 40, { fill: i ? 'good' : 'bad', op: 0.75, r: 6 }),
    `<text x="${46 + i * 60}" y="65" text-anchor="middle" style="fill:var(--accent-ink);font-size:13px;font-weight:600">${i ? 'hit' : 'miss'}</text>`,
    text(46 + i * 60, 97, i ? '1 ns' : '101 ns', { size: 13, fill: 'ink-2' }),
  ]),
  text(20, 130, 'The same reads, drawn to scale by time', { ...L, weight: 600 }),
  rect(20, 142, 5, 26, { fill: 'good', op: 0.8, r: 0 }), rect(25, 142, 500, 26, { fill: 'bad', op: 0.65, r: 0 }),
  ...list(9).map((i) => rect(526 + i * 5, 142, 4, 26, { fill: 'good', op: 0.8, r: 0 })),
  text(275, 160, 'read 1: 1 ns to look + 100 ns extra', { size: 13 }),
  text(548, 184, 'nine hits: 9 ns', { size: 12, fill: 'ink-2' }),
]);

/** Address 100 in the lab's first cache: 64 bytes, 16-byte blocks, 4 sets. */
export const cacheAddress = () => {
  const bits = '1100100', col = ['part-think', 'part-find', 'part-find', 'part-test', 'part-test', 'part-test', 'part-test'];
  const x = (i) => 130 + i * 48 + (i > 0 ? 14 : 0) + (i > 2 ? 14 : 0);
  return svg(640, 300, [
    text(20, 62, 'address 100', { ...L, weight: 600 }), text(20, 80, 'in binary', { ...L, size: 13, fill: 'muted' }),
    ...[...bits].flatMap((b, i) => [rect(x(i), 44, 42, 42, { fill: col[i], stroke: col[i], op: 0.2, r: 6 }), text(x(i) + 21, 72, b, { size: 20, weight: 600 })]),
    text(x(0) + 21, 112, 'tag = 1', { weight: 600, fill: 'part-think' }), text(x(1) + 45, 112, 'index = 2', { weight: 600, fill: 'part-find' }), text(x(3) + 93, 112, 'offset = 4', { weight: 600, fill: 'part-test' }),
    text(x(0) + 21, 24, 'the rest', { size: 12, fill: 'muted' }), text(x(1) + 45, 24, '2 bits: 4 sets', { size: 12, fill: 'muted' }), text(x(3) + 93, 24, '4 bits: 16 bytes in a block', { size: 12, fill: 'muted' }),
    text(48, 152, 'set', { size: 13, weight: 600 }), text(130, 152, 'stored tag', { size: 13, weight: 600 }), text(200, 152, '16 bytes of data', { ...L, size: 13, weight: 600 }),
    ...list(4).flatMap((s) => {
      const y = 160 + s * 32, on = s === 2;
      return [text(48, y + 19, String(s), { weight: on ? 600 : 400, fill: on ? 'part-find' : 'ink-2' }),
        rect(90, y, 80, 27, { fill: on ? 'part-think' : 'bg-2', stroke: on ? 'part-think' : 'line', op: on ? 0.2 : 1 }), on ? text(130, y + 19, '1', { weight: 600 }) : '',
        ...list(4).map((k) => rect(200 + k * 62, y, 60, 27, { fill: on ? (k === 1 ? 'part-test' : 'part-find') : 'bg-2', stroke: 'line', op: on ? (k === 1 ? 0.45 : 0.15) : 1 })),
        ...(on ? ['96–99', '100–103', '104–107', '108–111'].map((t, k) => text(230 + k * 62, y + 18, t, { size: 12 })) : [])];
    }),
    text(462, 216, '1. go to set 2', { ...L, size: 13, fill: 'part-find' }), text(462, 236, '2. tag 1 = tag 1: hit', { ...L, size: 13, fill: 'part-think' }), text(462, 256, '3. take byte 4 onwards', { ...L, size: 13, fill: 'part-test' }),
  ]);
};

export const cacheWays = () => {
  const slot = (x, y, label, col) => rect(x, y, 92, 34, { fill: col || 'bg-2', stroke: col || 'line', op: col ? 0.25 : 1, r: 6 }) + (label ? text(x + 46, y + 22, label, { size: 13, weight: 600 }) : text(x + 46, y + 22, 'empty', { size: 12, fill: 'muted' }));
  return svg(640, 276, [
    text(155, 24, 'Direct-mapped', { weight: 600, size: 15 }), text(155, 43, '4 sets, 1 way', { size: 13, fill: 'muted' }),
    text(475, 24, '2-way set-associative', { weight: 600, size: 15 }), text(475, 43, '2 sets, 2 ways', { size: 13, fill: 'muted' }),
    line(320, 14, 320, 262, { stroke: 'line' }),
    ...list(4).flatMap((s) => [text(66, 82 + s * 42, `set ${s}`, { size: 13 }), slot(96, 60 + s * 42, s ? '' : 'block 0', s ? null : 'part-share')]),
    arrow(256, 77, 194, 77, { stroke: 'bad' }), text(262, 74, 'block 4', { ...L, size: 13, weight: 600, fill: 'bad' }), text(200, 112, 'wants set 0 too', { ...L, size: 12, fill: 'bad' }),
    ...list(2).flatMap((s) => [text(366, 82 + s * 42, `set ${s}`, { size: 13 }), slot(396, 60 + s * 42, s ? '' : 'block 0', s ? null : 'part-share'), slot(494, 60 + s * 42, s ? '' : 'block 4', s ? null : 'part-test')]),
    text(155, 250, 'They push each other out: 0 hits', { size: 13, weight: 600, fill: 'bad' }),
    text(475, 168, 'Both fit side by side', { size: 13, fill: 'good', weight: 600 }), text(475, 250, 'Same 64 bytes: 12 hits in 16', { size: 13, fill: 'good', weight: 600 }),
  ]);
};

export const cacheWrite = () => {
  const side = (x, title, back) => [
    text(x + 145, 26, title, { weight: 600, size: 15 }),
    box(x, 50, 74, 50, { label: 'CPU', fill: 'bg-2' }), arrow(x + 76, 75, x + 106, 75),
    box(x + 108, 50, 80, 50, { label: 'cache', sub: back ? 'dirty' : '', fill: back ? 'paper' : 'surface', stroke: 'accent' }),
    box(x + 226, 50, 64, 50, { label: 'RAM', fill: 'bg-2' }),
    back ? arrow(x + 190, 75, x + 224, 75, { dash: '4 4' }) : [64, 75, 86].map((y) => arrow(x + 190, y, x + 224, y, { stroke: 'bad' })).join(''),
  ];
  return svg(640, 180, [
    ...side(15, 'Write-through', false), ...side(335, 'Write-back', true), line(320, 14, 320, 166, { stroke: 'line' }),
    text(160, 130, '10 changes to one number', { size: 13, fill: 'ink-2' }), text(160, 152, '10 trips to RAM, always up to date', { size: 13, weight: 600 }),
    text(480, 130, '10 changes to one number', { size: 13, fill: 'ink-2' }), text(480, 152, '1 trip, when the block is pushed out', { size: 13, weight: 600 }),
  ]);
};

// ───────────────────────── io
export const ioAskOrBell = () => {
  const x0 = 120, x1 = 610, ring = 500;
  return svg(640, 296, [
    text(20, 24, 'Polling', { ...L, weight: 600, size: 15 }),
    text(20, 62, 'CPU', { ...L, size: 13 }), ...list(19).map((i) => rect(x0 + i * 20, 44, 17, 28, { fill: 'bad', op: 0.6, r: 3 })), text(x0 + 190, 90, '“Ready?”  “No.”  “Ready?”  “No.”  …', { size: 13, fill: 'bad' }),
    rect(ring, 44, 26, 28, { fill: 'accent', op: 0.8, r: 3 }), rect(530, 44, x1 - 530, 28, { fill: 'good', op: 0.35, r: 3 }),
    text(20, 118, 'Device', { ...L, size: 13 }), rect(x0, 102, ring - x0 - 4, 24, { fill: 'bg-2', stroke: 'line' }), text(x0 + 190, 119, 'nothing ready yet', { size: 13, fill: 'muted' }),
    line(20, 144, 620, 144, { stroke: 'line' }),
    text(20, 172, 'Interrupt', { ...L, weight: 600, size: 15 }),
    text(20, 210, 'CPU', { ...L, size: 13 }), rect(x0, 192, ring - x0 - 4, 28, { fill: 'good', op: 0.35, r: 3 }), text(x0 + 190, 211, 'running other programs', { size: 13 }),
    rect(ring, 192, 26, 28, { fill: 'accent', op: 0.8, r: 3 }), rect(530, 192, x1 - 530, 28, { fill: 'good', op: 0.35, r: 3 }),
    text(20, 254, 'Device', { ...L, size: 13 }), rect(x0, 238, ring - x0 - 4, 24, { fill: 'bg-2', stroke: 'line' }), text(x0 + 190, 255, 'nothing ready yet', { size: 13, fill: 'muted' }),
    arrow(ring + 4, 250, ring + 10, 222, { stroke: 'accent' }), text(ring + 18, 246, 'signal: “ready!”', { ...L, size: 13, fill: 'accent', weight: 600 }),
    rect(120, 276, 13, 13, { fill: 'accent', op: 0.8 }), text(139, 287, 'the CPU deals with the device', { ...L, size: 12 }), rect(330, 276, 13, 13, { fill: 'good', op: 0.35 }), text(349, 287, 'the CPU does useful work', { ...L, size: 12 }),
  ]);
};

export const ioCarry = () => svg(640, 290, [
  text(155, 24, 'The CPU carries', { weight: 600, size: 15 }), text(485, 24, 'DMA carries', { weight: 600, size: 15 }), line(320, 14, 320, 276, { stroke: 'line' }),
  box(105, 50, 100, 54, { label: 'CPU', sub: 'busy copying', stroke: 'bad' }), box(20, 170, 90, 50, { label: 'Disk', fill: 'bg-2' }), box(200, 170, 90, 50, { label: 'RAM', fill: 'bg-2' }),
  path('M66,168 C70,130 100,122 132,108', { stroke: 'bad', width: 4 }), arrow(178, 108, 240, 166, { stroke: 'bad' }), text(155, 140, 'word by word', { size: 13, fill: 'bad' }),
  text(155, 248, '1,024 words × 0.1 µs', { size: 13, fill: 'ink-2' }), text(155, 268, '102.4 µs of CPU time', { size: 13, weight: 600, fill: 'bad' }),
  box(435, 50, 100, 54, { label: 'CPU', sub: 'other programs', stroke: 'good' }), box(340, 170, 80, 50, { label: 'Disk', fill: 'bg-2' }), box(445, 170, 80, 50, { label: 'DMA', fill: 'paper', stroke: 'accent' }), box(550, 170, 80, 50, { label: 'RAM', fill: 'bg-2' }),
  arrow(422, 195, 443, 195, { stroke: 'accent' }), arrow(527, 195, 548, 195, { stroke: 'accent' }),
  arrow(470, 106, 470, 167), text(462, 140, '1. orders', { anchor: 'end', size: 13 }), arrow(500, 168, 500, 107, { dash: '5 4' }), text(508, 140, '2. “finished”', { ...L, size: 13 }),
  text(485, 248, 'giving the orders', { size: 13, fill: 'ink-2' }), text(485, 268, '2 µs of CPU time', { size: 13, weight: 600, fill: 'good' }),
]);

export const ioModes = () => svg(640, 316, [
  rect(20, 20, 600, 112, { fill: 'part-find', op: 0.09, stroke: 'line', r: 10 }), text(36, 42, 'User mode: may not touch devices', { ...L, size: 13, weight: 600, fill: 'part-find' }),
  box(60, 58, 220, 58, { label: 'Your program', sub: 'input()  →  read' }), box(400, 58, 170, 58, { label: 'Other programs' }),
  line(20, 150, 620, 150, { stroke: 'ink', width: 2, dash: '8 5' }),
  rect(20, 168, 600, 76, { fill: 'part-share', op: 0.1, stroke: 'line', r: 10 }), text(36, 236, 'Kernel mode: everything is allowed', { ...L, size: 13, weight: 600, fill: 'part-share' }),
  box(150, 176, 380, 40, { label: 'Kernel: checks the request, does the work' }),
  box(180, 268, 330, 36, { label: 'Devices: keyboard, disk, screen', fill: 'bg-2' }),
  arrow(200, 118, 200, 173, { stroke: 'part-test' }), text(192, 145, 'system call', { anchor: 'end', size: 13, weight: 600, fill: 'part-test' }),
  arrow(258, 174, 258, 119, { dash: '5 4' }), text(266, 145, 'result', { ...L, size: 13 }),
  arrow(470, 266, 470, 219, { stroke: 'accent' }), text(480, 260, 'interrupt', { ...L, size: 13, weight: 600, fill: 'accent' }),
  arrow(400, 218, 400, 265), text(392, 260, 'orders', { anchor: 'end', size: 13 }),
]);

export const ioKeyPath = () => {
  const b = [['Keyboard', 'the switch closes'], ['USB controller', 'collects the code'], ['Kernel', 'driver: 5.1 µs'], ['Program', 'gets “a”'], ['Kernel', 'asks the screen'], ['Screen', 'shows “a”']];
  const pos = [[20, 40], [230, 40], [440, 40], [440, 156], [230, 156], [20, 156]];
  const fill = ['bg-2', 'bg-2', 'code-hl', 'mark', 'code-hl', 'bg-2'];
  return svg(640, 250, [
    ...b.map(([l, s], i) => box(pos[i][0], pos[i][1], 170, 60, { label: `${i + 1}. ${l}`, sub: s, fill: fill[i] })),
    arrow(192, 70, 228, 70), arrow(402, 70, 438, 70, { stroke: 'accent' }), text(420, 28, 'interrupt', { size: 13, weight: 600, fill: 'accent' }),
    arrow(525, 102, 525, 153), text(516, 133, 'wakes it', { anchor: 'end', size: 13 }),
    arrow(438, 186, 402, 186, { stroke: 'part-test' }), text(420, 238, 'system call', { size: 13, weight: 600, fill: 'part-test' }), arrow(228, 186, 192, 186),
    line(420, 34, 420, 60, { stroke: 'line' }), line(420, 194, 420, 224, { stroke: 'line' }),
  ]);
};

export const ioBus = () => svg(640, 236, [
  ...[['CPU', 40], ['RAM', 190], ['DMA', 340], ['Disk', 490]].flatMap(([l, x], i) => [box(x, 24, 110, 50, { label: l, fill: i === 2 ? 'paper' : 'surface' }), line(x + 55, 74, x + 55, 112, { width: 3 })]),
  ...[['address: where', 'part-share'], ['data: what', 'part-find'], ['control: read or write', 'part-test']].flatMap(([l, col], i) => [rect(20, 112 + i * 24, 600, 20, { fill: col, op: 0.22, stroke: col, r: 3 }), text(320, 127 + i * 24, l, { size: 13 })]),
  text(320, 212, 'One shared set of wires. One sender at a time.', { size: 13, fill: 'ink-2' }),
]);

export const ioPriority = () => {
  const lane = (y, l) => [text(20, y + 20, l, { ...L, size: 13 }), line(150, y + 32, 620, y + 32, { stroke: 'line' })];
  const bar = (x, y, w, col, l, op = 0.35) => rect(x, y, w, 28, { fill: col, stroke: col, op }) + (l ? text(x + w / 2, y + 19, l, { size: 13 }) : '');
  return svg(640, 226, [
    ...lane(34, 'Disk handler'), ...lane(86, 'Keyboard handler'), ...lane(138, 'Your program'),
    bar(150, 138, 100, 'good', 'runs'), bar(250, 86, 80, 'part-listen', 'starts'), bar(330, 34, 110, 'part-share', 'runs'), bar(440, 86, 70, 'part-listen', 'finishes'), bar(510, 138, 110, 'good', 'continues'),
    line(250, 60, 250, 186, { dash: '4 4', stroke: 'part-listen' }), text(250, 204, 'keyboard rings', { size: 13 }),
    line(330, 26, 330, 186, { dash: '4 4', stroke: 'part-share' }), text(338, 204, 'disk rings: more urgent', { ...L, size: 13 }),
    text(330, 18, 'higher priority on top', { size: 12, fill: 'muted' }),
  ]);
};

export const ioFlood = () => {
  const rows = [['1,000', 0.5], ['20,000', 10], ['80,000', 40], ['200,000', 100]];
  return svg(640, 222, [
    text(130, 26, 'rings a second', { anchor: 'end', size: 13, weight: 600 }), text(150, 26, 'share of one CPU', { ...L, size: 13, weight: 600 }),
    ...rows.flatMap(([n, p], i) => {
      const y = 40 + i * 40;
      return [text(130, y + 20, n, { anchor: 'end' }), rect(150, y, 400, 28, { fill: 'good', op: 0.2 }), rect(150, y, Math.max(2, p * 4), 28, { fill: 'bad', op: 0.65, r: 2 }), text(562, y + 20, `${p}%`, { ...L, weight: 600 })];
    }),
    rect(150, 204, 12, 12, { fill: 'bad', op: 0.65 }), text(168, 215, 'handling interrupts', { ...L, size: 12 }), rect(310, 204, 12, 12, { fill: 'good', op: 0.2, stroke: 'good' }), text(328, 215, 'left for programs', { ...L, size: 12 }),
  ]);
};
