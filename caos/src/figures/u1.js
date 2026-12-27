// Drawings for unit 1: boot, bits, gates. Every export is a drawing; helpers stay private.
import { svg, box, arrow, text, rect, path, line, grid, c } from './kit.js';

// ── private helpers ───────────────────────────────────────
const L = (x, y, s, o = {}) => text(x, y, s, { anchor: 'start', size: 13, fill: 'ink-2', ...o });
const curve = (d, { stroke = 'ink-2', width = 1.8, dash = '', head = true } = {}) =>
  `<path d="${d}" ${head ? 'marker-end="url(#ah)"' : ''} style="fill:none;stroke:${c(stroke)};stroke-width:${width}${dash ? `;stroke-dasharray:${dash}` : ''}"/>`;
/** Tinted box with up to three lines of text. */
const card = (x, y, w, h, title, lines = [], { tok = 'accent', op = 0.12, size = 14, dash = '' } = {}) => {
  const all = [title, ...lines], step = 17, y0 = y + h / 2 - ((all.length - 1) * step) / 2 + 5;
  return rect(x, y, w, h, { fill: 'surface', r: 10 }) + rect(x, y, w, h, { fill: tok, op, stroke: tok, r: 10, dash })
    + all.map((s, i) => text(x + w / 2, y0 + i * step, s, { size: i ? 12 : size, weight: i ? 400 : 600, fill: i ? 'ink-2' : 'ink' })).join('');
};
/** A row of bit cells. opt.places = labels above; opt.hi = indexes to outline; opt.lit = colour of a 1. */
const bitRow = (x, y, bits, { w = 44, h = 40, gap = 5, places = null, hi = [], hiTok = 'hot', lit = 'gold' } = {}) => [...bits].map((b, i) => {
  const cx = x + i * (w + gap);
  return rect(cx, y, w, h, { fill: 'surface', r: 7 })
    + rect(cx, y, w, h, { fill: b === '1' ? lit : 'bg-2', op: b === '1' ? 0.45 : 1, stroke: hi.includes(i) ? hiTok : 'line', width: hi.includes(i) ? 2.5 : 1.5, r: 7 })
    + text(cx + w / 2, y + h / 2 + 6, b, { size: 18, weight: 700, fill: b === '1' ? 'ink' : 'muted' })
    + (places ? text(cx + w / 2, y - 8, places[i], { size: 12, fill: hi.includes(i) ? hiTok : 'muted', weight: hi.includes(i) ? 600 : 400 }) : '');
}).join('');
const PLACES = ['128', '64', '32', '16', '8', '4', '2', '1'];
/** Gate symbol, about 60 wide and 44 high, with its name inside. */
const gate = (type, x, y, { tok = 'part-think', w = 60, h = 44 } = {}) => {
  const base = type === 'AND' || type === 'NAND'
    ? `M${x},${y} h${w - h / 2} a${h / 2},${h / 2} 0 0 1 0,${h} h${-(w - h / 2)} z`
    : `M${x},${y} q${w * 0.55},0 ${w},${h / 2} q${-w * 0.45},${h / 2} ${-w},${h / 2} q${w * 0.25},${-h / 2} 0,${-h} z`;
  return path(base, { fill: 'surface', stroke: 'none' }) + path(base, { fill: tok, op: 0.15, stroke: tok, width: 2 })
    + (type === 'XOR' ? path(`M${x - 7},${y} q${w * 0.25},${h / 2} 0,${h}`, { stroke: tok, width: 2 }) : '')
    + text(x + w / 2 - (type === 'AND' ? 0 : -1), y + h / 2 + 5, type, { size: 13, weight: 700 });
};
const wire = (d, on = false) => path(d, { stroke: on ? 'gold' : 'silver', width: 2.6 });
const node = (x, y, on = false) => `<circle cx="${x}" cy="${y}" r="4" style="fill:${c(on ? 'gold' : 'silver')}"/>`;
const lamp = (x, y, on, label) => `<circle cx="${x}" cy="${y}" r="13" style="fill:${c(on ? 'gold' : 'bg-2')};fill-opacity:${on ? 0.6 : 1};stroke:${c('ink-2')};stroke-width:1.5"/>`
  + text(x, y + 5, on ? '1' : '0', { size: 14, weight: 700 }) + (label ? text(x, y + 32, label, { size: 12, fill: 'ink-2' }) : '');

// ───────────────────────── Module 1 · boot
export const bootQuestion = () => svg(380, 290, [
  card(90, 10, 200, 50, 'Music player', ['one program'], { tok: 'part-share' }),
  arrow(190, 116, 190, 64), L(202, 95, 'started by'),
  card(90, 118, 200, 50, 'Operating system', ['also a program'], { tok: 'part-think' }),
  arrow(190, 224, 190, 172), L(202, 203, 'started by'),
  card(90, 226, 200, 50, '?', [], { tok: 'hot', size: 24, dash: '5 4' }),
]);

export const bootParts = () => svg(640, 310, [
  rect(8, 8, 624, 246, { fill: 'part-find', op: 0.07, stroke: 'part-find', r: 14 }),
  L(24, 32, 'Motherboard: joins every part', { fill: 'ink', weight: 600 }),
  card(238, 92, 160, 80, 'Processor (CPU)', ['follows instructions,', 'one after another'], { tok: 'hot' }),
  card(446, 52, 170, 70, 'RAM', ['the workspace:', 'programs in use'], { tok: 'part-share' }),
  card(446, 168, 170, 70, 'Firmware chip', ['small, holds the', 'very first program'], { tok: 'part-listen' }),
  card(24, 92, 164, 80, 'Storage', ['disk or SSD: keeps', 'files and programs'], { tok: 'part-think' }),
  arrow(192, 126, 234, 126), arrow(234, 142, 192, 142),
  arrow(402, 118, 442, 94), arrow(442, 108, 402, 134), arrow(442, 196, 402, 156),
  arrow(318, 266, 318, 176, { dash: '5 4' }),
  text(318, 286, 'Power button: sends no program, only electricity', { size: 13, fill: 'ink-2' }),
]);

export const bootForget = () => {
  const col = [150, 316, 482], w = 148;
  const names = ['RAM', 'Storage', 'Firmware chip'], toks = ['part-share', 'part-think', 'part-listen'];
  const store = ['operating system', 'music player', 'your essay'];
  return svg(640, 300, [
    ...names.map((n, i) => text(col[i] + w / 2, 22, n, { weight: 600 })),
    L(8, 82, 'While you', { fill: 'ink', weight: 600 }), L(8, 100, 'are working', { fill: 'ink', weight: 600 }),
    L(8, 216, 'Switched off,', { fill: 'ink', weight: 600 }), L(8, 234, 'then on again', { fill: 'ink', weight: 600 }),
    card(col[0], 36, w, 104, 'copies in use:', store, { tok: toks[0], size: 12 }),
    card(col[1], 36, w, 104, 'saved:', store, { tok: toks[1], size: 12 }),
    card(col[2], 36, w, 104, 'saved:', ['first program'], { tok: toks[2], size: 12 }),
    line(8, 156, 632, 156, { stroke: 'line', dash: '5 4' }),
    card(col[0], 172, w, 104, 'nothing useful', [], { tok: 'bad', op: 0.05, dash: '5 4' }),
    card(col[1], 172, w, 104, 'saved:', store, { tok: toks[1], size: 12 }),
    card(col[2], 172, w, 104, 'saved:', ['first program'], { tok: toks[2], size: 12 }),
  ]);
};

const OWN = [['Firmware', 'part-listen'], ['Bootloader', 'part-find'], ['Kernel', 'part-think'], ['Services', 'part-share']];
export const bootRelay = () => {
  const jobs = [['wakes the RAM,', 'finds a disk to start from'], ['finds the kernel file,', 'copies it into RAM'], ['takes charge of the parts,', 'opens the main folders'], ['start the background', 'jobs and the login']];
  const from = ['from: chip on the board', 'from: disk', 'from: disk', 'from: disk'];
  return svg(680, 190, [
    ...OWN.map(([n, tok], i) => {
      const x = 8 + i * 170;
      return card(x, 40, 132, 50, n, [], { tok, op: 0.18, size: 15 })
        + (i < 3 ? arrow(x + 134, 65, x + 168, 65) : '')
        + text(x + 66, 26, from[i], { size: 12, fill: 'muted' })
        + jobs[i].map((s, k) => text(x + 70, 114 + k * 18, s, { size: 12, fill: 'ink-2' })).join('');
    }),
    text(340, 174, 'Each arrow is a handover: the next program is in RAM and takes over the processor.', { size: 13, fill: 'ink-2' }),
  ]);
};

export const bootTimeline = () => {
  const x = (s) => 104 + s * 25;
  const bars = [[0, 2, 0, '2.0 s'], [2, 6, 0, '4.0 s'], [6, 8.5, 1, '2.5 s'], [8.5, 12, 2, '3.5 s'], [12, 21, 3, '9.0 s']];
  return svg(650, 230, [
    ...OWN.map(([n], i) => L(8, 42 + i * 42, n, { fill: 'ink', weight: 600 })),
    ...[0, 6, 8.5, 12, 21].map((s) => line(x(s), 14, x(s), 184, { stroke: 'line', dash: '4 4' }) + text(x(s), 202, String(s), { size: 12, fill: 'muted' })),
    ...bars.map(([a, b, r, lab]) => rect(x(a), 22 + r * 42, x(b) - x(a), 30, { fill: OWN[r][1], op: 0.28, stroke: OWN[r][1], r: 5 }) + text((x(a) + x(b)) / 2, 42 + r * 42, lab, { size: 13, weight: 600 })),
    text(x(10.5), 222, 'seconds after the button is pressed (example machine)', { size: 12, fill: 'muted' }),
  ]);
};

export const bootLayers = () => svg(640, 300, [
  ...[['Apps', 'browser, music player, your program', 'part-share'], ['Operating system', 'services, windows and login; kernel at its centre', 'part-think'], ['Firmware', 'the first program, stored on the board', 'part-listen'], ['Hardware', 'processor, RAM, storage, screen', 'hot']]
    .map(([t, s, tok], i) => card(20, 12 + i * 70, 340, 60, t, [s], { tok })),
  curve('M372,82 h14 v60 h-14', { head: false }), arrow(390, 112, 414, 112),
  L(424, 88, 'Windows, Linux or macOS', { fill: 'ink', weight: 600 }), L(424, 108, 'fits here. Swap it, and the'), L(424, 128, 'layers below stay the same.'),
  curve('M372,152 h14 v130 h-14', { head: false }), arrow(390, 217, 414, 217),
  L(424, 212, 'Already in the box when', {}), L(424, 232, 'the disk is empty.'),
]);

export const bootStops = () => svg(640, 178, [
  grid(8, 8, [
    ['What is missing', 'Who is stuck', 'What you tend to see'],
    ['RAM', 'Firmware, early', 'black screen, often beeps or a blinking light'],
    ['Disk, or its bootloader', 'Firmware, later', 'a message that nothing bootable was found'],
    ['Kernel file', 'Bootloader', 'a bootloader error or prompt'],
    ['Main folders (root)', 'Kernel', 'a kernel panic or an emergency prompt'],
  ], { colW: [180, 134, 310], rowH: 32, size: 13, hi: { '1,1': 'mark', '2,1': 'mark', '3,1': 'mark', '4,1': 'mark' } }),
]);

export const bootOrder = () => svg(640, 236, [
  ...[[16, 'Order: disk, then USB', 'disk', 'usb'], [336, 'Order: USB, then disk', 'usb', 'disk']].map(([x, t, a, b]) => {
    const nm = { disk: ['Disk', ['has a bootloader,', 'kernel file missing'], 'part-think'], usb: ['USB stick', ['complete system'], 'part-find'] };
    const ok = a === 'usb';
    return text(x + 144, 22, t, { weight: 600 })
      + card(x, 40, 136, 70, nm[a][0], nm[a][1], { tok: nm[a][2] }) + card(x + 152, 40, 136, 70, nm[b][0], nm[b][1], { tok: nm[b][2], op: 0.03, dash: '5 4' })
      + text(x + 220, 130, 'never tried', { size: 12, fill: 'muted' })
      + arrow(x + 68, 114, x + 68, 156)
      + card(x, 160, 288, 56, ok ? 'Login screen' : 'Bootloader error', [ok ? 'started from the USB stick' : 'the firmware has already handed over'], { tok: ok ? 'good' : 'bad' });
  }),
]);

// ───────────────────────── Module 2 · bits
export const bitsOdometer = () => svg(380, 210, [
  ...['99999', '00000'].map((n, r) => [...n].map((d, i) => rect(60 + i * 52, 14 + r * 100, 46, 60, { fill: 'ink', r: 6 }) + text(83 + i * 52, 54 + r * 100, d, { size: 28, weight: 700, fill: 'bg' })).join('')),
  arrow(190, 78, 190, 110), L(202, 99, 'one more kilometre'),
  L(28, 152, '1', { size: 24, weight: 700, fill: 'bad' }), text(36, 190, 'no wheel', { size: 12, fill: 'bad' }), text(36, 204, 'for this 1', { size: 12, fill: 'bad' }),
]);

export const bitsPatterns = () => svg(640, 236, [
  L(16, 26, '1 switch: 2 patterns', { weight: 600, fill: 'ink' }), bitRow(16, 40, '0', { w: 30, h: 30 }), bitRow(62, 40, '1', { w: 30, h: 30 }),
  L(216, 26, '2 switches: 4 patterns', { weight: 600, fill: 'ink' }), ...['00', '01', '10', '11'].map((b, i) => bitRow(216 + (i % 2) * 84, 40 + (i >> 1) * 38, b, { w: 30, h: 30 })),
  L(430, 26, '3 switches: 8 patterns', { weight: 600, fill: 'ink' }), ...Array.from({ length: 8 }, (_, i) => bitRow(430 + (i % 2) * 102, 40 + (i >> 1) * 34, i.toString(2).padStart(3, '0'), { w: 26, h: 26 })),
  L(16, 206, 'Every extra switch doubles the count. Eight switches: 256 patterns.', { size: 14, fill: 'ink' }),
]);

export const bitsReadings = () => svg(640, 230, [
  bitRow(126, 14, '01100100', { w: 44, h: 42 }),
  arrow(230, 64, 120, 112), arrow(320, 64, 320, 112), arrow(410, 64, 520, 112),
  card(20, 118, 190, 96, '100', ['read as a whole number'], { tok: 'part-think', size: 28 }),
  card(225, 118, 190, 96, 'd', ['read as a letter'], { tok: 'part-find', size: 28 }),
  rect(430, 118, 190, 96, { fill: 'surface', stroke: 'line', r: 10 }),
  '<rect x="444" y="130" width="162" height="48" rx="6" style="fill:rgb(100,100,100)"/>',
  text(525, 202, 'read as a shade of grey', { size: 12, fill: 'ink-2' }),
]);

export const bitsPlaces = () => svg(640, 236, [
  L(12, 58, 'Decimal', { weight: 600, fill: 'ink' }), L(12, 76, 'places × 10', { size: 12, fill: 'muted' }),
  bitRow(271, 40, '100', { places: ['100', '10', '1'], lit: 'part-find' }), L(436, 65, '= one hundred', { size: 14 }),
  line(12, 104, 628, 104, { stroke: 'line' }),
  L(12, 156, 'Binary', { weight: 600, fill: 'ink' }), L(12, 174, 'places × 2', { size: 12, fill: 'muted' }),
  bitRow(124, 138, '01100100', { places: PLACES, hi: [1, 2, 5], hiTok: 'hot' }), L(524, 163, '= 100', { size: 16, weight: 600, fill: 'ink' }),
  text(318, 214, '64 + 32 + 4 = 100. The places holding 0 add nothing.', { size: 14, fill: 'ink' }),
]);

export const bitsSignedPlaces = () => svg(640, 238, [
  L(12, 52, 'Unsigned', { weight: 600, fill: 'ink' }), bitRow(110, 32, '11111110', { places: PLACES }),
  L(512, 58, '= 254', { size: 16, weight: 600, fill: 'ink' }),
  text(304, 96, '128 + 64 + 32 + 16 + 8 + 4 + 2', { size: 13 }),
  line(12, 114, 628, 114, { stroke: 'line' }),
  L(12, 166, 'Signed', { weight: 600, fill: 'ink' }), bitRow(110, 146, '11111110', { places: ['−128', ...PLACES.slice(1)], hi: [0] }),
  L(512, 172, '= −2', { size: 16, weight: 600, fill: 'ink' }),
  text(304, 210, '−128 + 64 + 32 + 16 + 8 + 4 + 2  =  −128 + 126', { size: 13 }),
]);

export const bitsWheel = () => {
  const wheel = (cx, name, labels, seam, note) => {
    const cy = 142, r = 74, pt = (deg, rr) => [cx + rr * Math.sin(deg * Math.PI / 180), cy - rr * Math.cos(deg * Math.PI / 180)];
    const [sx1, sy1] = pt(seam, r - 16), [sx2, sy2] = pt(seam, r + 16);
    return `<circle cx="${cx}" cy="${cy}" r="${r}" style="fill:none;stroke:${c('silver')};stroke-width:12"/>`
      + line(sx1, sy1, sx2, sy2, { stroke: 'bad', width: 4 })
      + labels.map(([deg, s, a]) => { const [x, y] = pt(deg, r + 24); return text(x, y + 5, s, { size: 14, weight: 600, anchor: a || 'middle' }); }).join('')
      + text(cx, cy - 2, name, { size: 15, weight: 600 }) + text(cx, cy + 18, 'clockwise: + 1', { size: 12, fill: 'muted' })
      + text(cx, 282, note, { size: 13, fill: 'bad', weight: 600 });
  };
  return svg(640, 296, [
    wheel(165, 'Unsigned', [[-14, '255', 'end'], [14, '0', 'start'], [90, '64', 'start'], [180, '128'], [270, '192', 'end']], 0, 'Seam between 255 and 0'),
    wheel(475, 'Signed', [[0, '0'], [90, '64', 'start'], [166, '127', 'start'], [194, '−128', 'end'], [270, '−64', 'end']], 180, 'Seam between 127 and −128'),
  ]);
};

export const bitsTenth = () => {
  const x = (v) => 40 + v * 2240; // 0 to 0.25
  const row = (y, den, label) => {
    const n = Array.from({ length: den / 4 + 1 }, (_, i) => i / den);
    const near = Math.round(0.1 * den) / den;
    return line(40, y, 600, y, { stroke: 'ink-2' }) + n.map((v) => line(x(v), y - 7, x(v), y + 7, { stroke: v === near ? 'hot' : 'ink-2', width: v === near ? 3.5 : 1.5 })).join('')
      + L(40, y - 16, label, { size: 13, fill: 'ink', weight: 600 });
  };
  return svg(640, 252, [
    line(x(0.1), 26, x(0.1), 212, { stroke: 'accent', dash: '5 4', width: 2 }), text(x(0.1), 18, '0.1', { fill: 'accent', weight: 700 }),
    row(66, 8, 'eighths'), row(126, 32, 'thirty-seconds'), row(186, 128, 'hundred-and-twenty-eighths'),
    text(x(0), 214, '0', { size: 12, fill: 'muted' }), text(x(0.125), 214, '⅛', { size: 15, fill: 'muted' }), text(x(0.25), 214, '¼', { size: 15, fill: 'muted' }),
    text(320, 242, 'The nearest mark (orange) gets closer to 0.1 but never lands on it.', { size: 13 }),
  ]);
};

/** only: 'unsigned' | 'signed' draws one of the two additions. */
export const bitsRollover = ({ only = '' } = {}) => {
  const block = (y, title, a, sum, carries, out, note, hi) => [
    L(8, y + 20, title, { weight: 600, fill: 'ink' }),
    [...carries].map((k, i) => (k === '1' ? text(222 + i * 36, y + 12, '1', { size: 13, fill: 'hot', weight: 700 }) : '')).join(''),
    bitRow(206, y + 18, a, { w: 32, h: 26, gap: 4 }), bitRow(206, y + 48, '00000001', { w: 32, h: 26, gap: 4 }),
    text(188, y + 67, '+', { size: 18, weight: 700 }), line(168, y + 80, 494, y + 80, { stroke: 'ink-2', width: 2 }),
    bitRow(206, y + 86, sum, { w: 32, h: 26, gap: 4, hi }),
    out ? rect(168, y + 86, 32, 26, { fill: 'surface', stroke: 'bad', dash: '4 3', r: 7 }) + text(184, y + 105, '1', { size: 18, weight: 700, fill: 'bad' }) + text(150, y + 104, 'lost', { size: 12, fill: 'bad', anchor: 'end' }) : '',
    ...note.map((s, i) => L(508, y + 62 + i * 20, s, { size: 13, fill: 'ink', weight: i ? 400 : 600 })),
  ].join('');
  const roll = ['255 + 1, unsigned', '11111111', '00000000', '1111111', true, ['stored: 0', 'the ninth bit', 'has no place'], []];
  const flip = ['127 + 1, signed', '01111111', '10000000', '1111111', false, ['stored: −128', 'the 1 landed on', 'the −128 place'], [0]];
  if (only) return svg(660, 126, [block(4, ...(only === 'signed' ? flip : roll))]);
  return svg(660, 270, [
    block(4, ...roll),
    line(8, 134, 652, 134, { stroke: 'line' }),
    block(146, ...flip),
  ]);
};

/** The worked example before it is solved: empty places for 100. */
export const bitsBlank = () => svg(640, 124, [
  L(12, 72, '100 =', { size: 18, weight: 700, fill: 'ink' }),
  ...PLACES.map((p, i) => rect(110 + i * 56, 40, 48, 50, { fill: 'surface', stroke: 'ink-2', dash: '5 4', r: 7 }) + text(134 + i * 56, 72, '?', { size: 20, fill: 'muted' }) + text(134 + i * 56, 28, p, { size: 14, weight: 600, fill: 'ink-2' })),
  text(330, 114, 'which places add up to 100?', { size: 13 }),
]);

export const bitsNegate = () => svg(640, 236, [
  ...[['100', '01100100', '= 100'], ['flip every bit', '10011011', '= −101'], ['add 1', '10011100', '= −100']].map(([a, b, r], i) =>
    L(12, 58 + i * 66, a, { weight: 600, fill: 'ink' }) + bitRow(136, 32 + i * 66, b, { places: i ? null : ['−128', ...PLACES.slice(1)], hi: i ? [0] : [] }) + L(536, 58 + i * 66, r, { size: 16, weight: 600, fill: 'ink' })
    + (i < 2 ? arrow(118, 64 + i * 66, 118, 104 + i * 66) : '')),
  text(320, 228, '−128 + 16 + 8 + 4 = −100', { size: 13 }),
]);

export const bitsHex = () => svg(640, 190, [
  bitRow(120, 26, '0110', { w: 44 }), bitRow(336, 26, '0100', { w: 44 }),
  curve('M120,74 v8 h191 v-8', { head: false }), curve('M336,74 v8 h191 v-8', { head: false }),
  text(216, 102, '4 + 2 = 6', { size: 13 }), text(432, 102, '4', { size: 13 }),
  card(181, 114, 70, 56, '6', [], { tok: 'part-think', size: 26 }), card(397, 114, 70, 56, '4', [], { tok: 'part-think', size: 26 }),
  L(500, 148, 'written 0x64', { size: 14, weight: 600, fill: 'ink' }),
]);

export const bitsText = () => svg(640, 186, [
  ...[['A', ['01000001'], 65], ['a', ['01100001'], 97], ['ɛ', ['11001001', '10011011'], null]].map(([ch, bytes, n], i) =>
    text(40, 42 + i * 58, ch, { size: 28, weight: 700 }) + arrow(66, 33 + i * 58, 96, 33 + i * 58)
    + bytes.map((b, k) => bitRow(108 + k * 232, 18 + i * 58, b, { w: 24, h: 30, gap: 3, hi: i < 2 ? [2] : [] })).join('')
    + L(n ? 336 : 572, 40 + i * 58, n ? `one byte: ${n}` : '2 bytes', { size: 13 })),
]);

// ───────────────────────── Module 3 · gates
export const gatesStairs = () => {
  const cell = (x, y, down, up) => {
    const on = down !== up;
    return rect(x, y, 170, 120, { fill: on ? 'gold' : 'bg-2', op: on ? 0.22 : 1, stroke: 'line', r: 10 })
      + path(`M${x + 34},${y + 84} h22 v-14 h22 v-14 h22 v-14 h22`, { stroke: 'ink-2', width: 2.4 })
      + `<circle cx="${x + 68}" cy="${y + 26}" r="11" style="fill:${c(on ? 'gold' : 'surface')};stroke:${c('ink-2')};stroke-width:1.5"/>`
      + L(x + 88, y + 31, on ? 'light on' : 'light off', { size: 12, weight: 600 })
      + L(x + 10, y + 106, `bottom ${down ? 'up' : 'down'}`, { size: 12 }) + text(x + 160, y + 106, `top ${up ? 'up' : 'down'}`, { size: 12, anchor: 'end', fill: 'ink-2' });
  };
  return svg(380, 270, [cell(12, 8, 0, 0), cell(198, 8, 1, 0), cell(12, 140, 0, 1), cell(198, 140, 1, 1)]);
};

export const gatesRules = () => {
  const one = (x, type, rule, ex, f) => [
    wire(`M${x + 20},46 h34 M${x + 20},70 h34 M${x + 112},58 h34`), gate(type, x + 54, 36, {}),
    text(x + 95, 104, rule, { size: 13, weight: 600 }), text(x + 95, 122, ex, { size: 12, fill: 'muted' }),
    grid(x + 35, 136, [['A', 'B', 'out'], ...[[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => [a, b, f(a, b)].map(String))], { colW: 40, rowH: 24, size: 13, hi: Object.fromEntries([[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b], i) => [`${i + 1},2`, f(a, b) ? 'mark' : 'surface'])) }),
  ].join('');
  return svg(640, 268, [
    one(12, 'AND', 'both must be 1', 'card and PIN', (a, b) => a & b), one(225, 'OR', 'at least one is 1', 'front or back door open', (a, b) => a | b), one(438, 'XOR', 'exactly one is 1', 'the stair light', (a, b) => a ^ b),
  ]);
};

export const gatesTransistors = () => {
  const sw = (x, y, name) => line(x, y, x, y + 12, { width: 2.4 }) + line(x, y + 12, x + 16, y + 34, { stroke: 'hot', width: 3 }) + line(x, y + 40, x, y + 52, { width: 2.4 }) + node(x, y + 12) + node(x, y + 40) + L(x + 24, y + 31, name, { weight: 600, fill: 'ink' });
  return svg(640, 250, [
    text(160, 20, 'One after the other', { weight: 600 }), text(160, 40, 'power', { size: 12, fill: 'muted' }),
    sw(160, 48, 'A'), sw(160, 100, 'B'), line(160, 152, 160, 176, { width: 2.4 }), lamp(160, 190, 0, ''), text(160, 226, 'lit only if A and B are both closed', { size: 13 }),
    text(480, 20, 'Side by side', { weight: 600 }), text(480, 40, 'power', { size: 12, fill: 'muted' }),
    line(480, 48, 480, 62, { width: 2.4 }), line(430, 62, 530, 62, { width: 2.4 }), line(430, 62, 430, 76, { width: 2.4 }), line(530, 62, 530, 76, { width: 2.4 }),
    sw(430, 76, 'A'), sw(530, 76, 'B'), line(430, 128, 430, 146, { width: 2.4 }), line(530, 128, 530, 146, { width: 2.4 }), line(430, 146, 530, 146, { width: 2.4 }), line(480, 146, 480, 176, { width: 2.4 }), lamp(480, 190, 0, ''),
    text(480, 226, 'lit if A or B is closed', { size: 13 }),
  ]);
};

export const gatesHalf = () => svg(640, 216, [
  grid(12, 34, [['A', 'B', 'carry', 'sum'], ['0', '0', '0', '0'], ['0', '1', '0', '1'], ['1', '0', '0', '1'], ['1', '1', '1', '0']], { colW: [44, 44, 62, 62], rowH: 30, size: 14, hi: { '4,2': 'mark', '4,3': 'mark' } }),
  text(118, 20, '0+0 = 0,  0+1 = 1,  1+1 = 10', { size: 13 }),
  L(270, 62, 'A = 1', { weight: 600, fill: 'ink' }), L(270, 154, 'B = 1', { weight: 600, fill: 'ink' }),
  wire('M314,57 H430 M330,57 V139 H430 M314,149 H346 M346,163 V77 H430 M346,149 V163 H430', true), node(330, 57, true), node(346, 149, true),
  gate('XOR', 436, 46, {}), gate('AND', 430, 129, {}),
  wire('M496,68 H556'), wire('M490,151 H556', true), lamp(570, 68, 0), lamp(570, 151, 1),
  L(590, 73, 'sum'), L(590, 156, 'carry'),
  text(450, 206, '1 + 1 = 10: sum 0, carry 1', { size: 13 }),
]);

export const gatesFull = () => svg(640, 236, [
  L(8, 52, 'A = 1', { weight: 600, fill: 'ink' }), L(8, 92, 'B = 1', { weight: 600, fill: 'ink' }), L(8, 158, 'carry in = 1', { weight: 600, fill: 'ink' }),
  wire('M50,47 H130 M50,87 H130 M102,153 H250 V92 H290', true), wire('M250,52 H290'), wire('M250,92 H290', true),
  card(130, 30, 120, 76, 'Half adder 1', ['1 + 1 = 10'], { tok: 'part-think' }), card(290, 30, 120, 76, 'Half adder 2', ['0 + 1 = 01'], { tok: 'part-think' }),
  text(270, 24, 'sum 0', { size: 12, fill: 'ink-2' }), wire('M410,52 H560', true), lamp(574, 52, 1), L(594, 57, 'sum'),
  wire('M190,106 V190 H446', true), wire('M350,106 V172 H446'), L(198, 184, 'carry 1', { size: 12 }), L(358, 132, 'carry 0', { size: 12 }),
  gate('OR', 446, 160, {}), wire('M506,182 H560', true), lamp(574, 182, 1), L(594, 178, 'carry'), L(594, 194, 'out'),
  text(320, 226, 'Three ones make 3, written 11: sum 1, carry 1', { size: 13 }),
]);

const COLS = [['fours', 0, 0, 1, 1, 0], ['twos', 1, 0, 1, 0, 1], ['ones', 1, 1, 0, 0, 1]];
export const gatesChain = () => svg(660, 230, [
  ...COLS.map(([n, a, b, cin, s, co], i) => {
    const x = 70 + i * 200;
    return text(x + 60, 16, `${n} column`, { size: 13, weight: 600 }) + lamp(x + 34, 42, a) + lamp(x + 86, 42, b) + L(x + 54, 47, '+', { weight: 700 })
      + wire(`M${x + 34},55 V80`, !!a) + wire(`M${x + 86},55 V80`, !!b) + card(x, 80, 120, 54, 'Full adder', [], { tok: 'part-think' })
      + wire(`M${x + 60},134 V160`, !!s) + lamp(x + 60, 174, s)
      + curve(`M${x + 198},107 H${x + 124}`, { stroke: cin ? 'gold' : 'silver', width: 2 }) + text(x + 160, 98, `carry ${cin}`, { size: 12, weight: 600 })
      + (i === 0 ? curve(`M${x},107 H${x - 40}`, { stroke: 'silver', width: 2 }) + text(x - 30, 98, `carry ${co}`, { size: 12, weight: 600 }) : '');
  }),
  text(330, 216, '011 + 001 = 100: three plus one is four', { size: 14 }),
]);

export const gatesLatch = () => svg(640, 236, [
  L(10, 53, 'D (new bit)', { weight: 600, fill: 'ink' }), L(10, 93, 'open', { weight: 600, fill: 'ink' }),
  wire('M100,48 H190 M50,88 H190 M76,88 V143 H128'), node(76, 88),
  gate('AND', 190, 46, {}), rect(128, 128, 44, 30, { fill: 'part-find', op: 0.15, stroke: 'part-find' }), text(150, 148, 'NOT', { size: 12, weight: 600 }),
  wire('M172,143 H190'), gate('AND', 190, 133, {}),
  wire('M250,68 H300 V92 H330 M250,155 H300 V116 H330'), gate('OR', 326, 82, {}), wire('M386,104 H470'), lamp(484, 104, 1), L(506, 109, 'Q (stored bit)', { weight: 600, fill: 'ink' }),
  curve('M430,104 V206 H168 V168 H188', { stroke: 'hot', width: 2 }), node(430, 104), text(310, 198, 'the output comes back round', { size: 13, fill: 'hot', weight: 600 }),
  L(120, 34, 'open = 1: take D', { size: 12 }), L(258, 170, 'open = 0: keep Q', { size: 12 }),
  text(320, 230, 'While open is 0, the loop feeds Q back into itself, so it stays.', { size: 13 }),
]);

export const gatesClock = () => {
  const X = [110, 180, 250, 320, 390, 460, 530, 600];
  const wave = (y, v, tok) => { let d = ''; v.forEach((b, i) => { const yy = y - (b ? 28 : 0); d += i ? ` V${yy} H${X[i + 1]}` : `M${X[0]},${yy} H${X[1]}`; }); return path(d, { stroke: tok, width: 3 }); };
  const clk = [0, 1, 0, 1, 0, 1, 0], q = [0, 1, 1, 0, 0, 0, 0];
  return svg(640, 224, [
    ...[1, 3, 5].map((i) => line(X[i], 18, X[i], 184, { stroke: 'hot', dash: '4 4' }) + text(X[i], 14, 'copy', { size: 12, fill: 'hot', weight: 600 })),
    L(12, 50, 'Clock', { weight: 600, fill: 'ink' }), wave(56, clk, 'ink-2'),
    L(12, 110, 'D (offered)', { weight: 600, fill: 'ink' }), path('M110,88 H215 V116 H350 V88 H440 V116 H600', { stroke: 'part-find', width: 3 }),
    L(12, 170, 'Q (stored)', { weight: 600, fill: 'ink' }), wave(176, q, 'part-think'),
    text(355, 212, 'Q changes only where the clock goes from 0 to 1. In between, D may do as it likes.', { size: 13 }),
  ]);
};

/** 3 + 1 in columns, before it is solved (the worked lines fill in the question marks). */
export const gatesColumns = () => {
  const X = (i) => 250 + i * 110;
  const ask = (x, y) => rect(x - 22, y, 44, 34, { fill: 'surface', stroke: 'hot', dash: '5 4', r: 7 }) + text(x, y + 23, '?', { size: 17, fill: 'hot', weight: 700 });
  return svg(640, 226, [
    ...['fours', 'twos', 'ones'].map((n, i) => text(X(i), 18, n, { size: 14, weight: 600, fill: 'ink-2' })),
    ...[['carry in', null], ['3', '011'], ['1', '001'], ['sum', null]].map(([l, v], r) => L(110, 54 + r * 50, l, { size: 14, weight: 600, fill: v ? 'ink' : 'hot' })
      + [0, 1, 2].map((i) => (v ? bitRow(X(i) - 22, 32 + r * 50, v[i], { h: 34 }) : r === 0 && i === 2 ? text(X(2), 55, '0', { size: 18, weight: 700, fill: 'muted' }) : ask(X(i), 32 + r * 50))).join('')),
    line(200, 174, 500, 174, { width: 2 }), text(196, 156, '+', { size: 20, weight: 700 }),
    arrow(452, 49, 388, 49, { stroke: 'hot' }), arrow(334, 49, 278, 49, { stroke: 'hot' }),
  ]);
};

export const gatesSettle = () => svg(640, 206, [
  ...['000', '000', '010', '000', '000', '100'].map((f, t) => text(74 + t * 100, 20, t ? `after ${t}` : 'start', { size: 12, fill: 'muted' })
    + bitRow(34 + t * 100, 34, f, { w: 24, h: 34, gap: 3 }) + text(74 + t * 100, 92, `reads ${parseInt(f, 2)}`, { size: 13, weight: t === 5 ? 700 : 400, fill: t === 5 ? 'good' : 'ink-2' })),
  line(34, 116, 614, 116, { stroke: 'line' }),
  arrow(34, 140, 520, 140), text(276, 162, 'the carry is still travelling: do not read yet', { size: 13 }),
  text(574, 145, 'settled', { size: 13, weight: 600, fill: 'good' }),
  text(320, 194, '3 + 1 in three chained adders, one gate delay per step', { size: 12, fill: 'muted' }),
]);
