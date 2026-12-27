// Drawings for Unit 2: cpu* (module 4) and pipe* (module 5).
import { svg, box, line, arrow, text, person, rect, path } from './kit.js';

const L = { anchor: 'start' };
const bold = { weight: 600 };
/** One memory cell: address outside on the left, contents inside. */
const cell = (x, y, w, addr, val, { fill = 'surface', stroke = 'line', op = 1, h = 28, note = '' } = {}) => [
  text(x - 8, y + h / 2 + 5, addr, { anchor: 'end', size: 12, fill: 'muted' }),
  rect(x, y, w, h, { fill, stroke, op }),
  text(x + w / 2, y + h / 2 + 5, val, { size: 14, weight: 600 }),
  note ? text(x + w + 10, y + h / 2 + 5, note, { ...L, size: 12, fill: 'muted' }) : '',
].join('');
/** A register: name on the left, value box on the right. */
const reg = (x, y, name, val, sub, { fill = 'surface', stroke = 'line', w = 90 } = {}) => [
  text(x, y + 16, name, { ...L, size: 14, weight: 600 }), text(x, y + 32, sub, { ...L, size: 12, fill: 'muted' }),
  rect(x + 128, y, w, 34, { fill, stroke, r: 8 }), text(x + 128 + w / 2, y + 22, val, bold),
].join('');

// ───────────────────────── module 4: cpu
export const cpuRecipe = () => svg(360, 300, [
  rect(40, 20, 250, 260, { fill: 'paper', stroke: 'line', r: 10 }),
  text(60, 52, 'Tuo zaafi', { ...L, size: 17, weight: 600 }),
  ...['Boil the water', 'Stir in the flour', 'Beat until smooth', 'Cover and wait'].map((t, i) => [
    i === 1 ? rect(50, 77 + i * 48, 230, 34, { fill: 'part-find', op: 0.18, r: 8 }) : '',
    text(62, 99 + i * 48, `${i + 1}`, { ...L, fill: 'muted' }), text(86, 99 + i * 48, t, { ...L, weight: i === 1 ? 600 : 400 })].join('')),
  arrow(345, 142, 286, 142, { stroke: 'part-find' }), text(318, 130, 'now', { size: 12, fill: 'ink-2' }),
]);

export const cpuOneLine = () => svg(640, 215, [
  text(110, 28, 'One line of C', { size: 13, fill: 'muted' }), box(20, 78, 180, 54, { label: 'c = a + b;', fill: 'code-bg' }),
  arrow(206, 105, 262, 105), text(234, 92, 'becomes', { size: 12, fill: 'muted' }),
  text(330, 28, 'Three instructions', { size: 13, fill: 'muted' }),
  ...[['LOAD 13', 'copy a into the CPU'], ['ADD 14', 'add b to it'], ['STORE 15', 'copy the answer to c']].map(([a, b], i) => [
    box(270, 44 + i * 44, 120, 36, { label: a, fill: 'surface', stroke: 'part-find' }), text(402, 67 + i * 44, b, { ...L, size: 13, fill: 'ink-2' })].join('')),
  text(320, 200, 'In this program, cell 13 holds a, cell 14 holds b and cell 15 holds c.', { size: 13, fill: 'muted' }),
]);

export const cpuMemory = () => svg(640, 330, [
  text(130, 24, 'Memory', bold),
  ...[[0, 29, 'LOAD 13'], [1, 46, 'ADD 14'], [2, 79, 'STORE 15'], [3, 0, 'HALT']].map(([a, v, n], i) => cell(70, 38 + i * 32, 70, a, v, { fill: a === 1 ? 'mark' : 'surface', note: n })),
  text(105, 186, '⋮', { size: 18, fill: 'muted' }),
  ...[[13, 5, 'a'], [14, 3, 'b'], [15, 0, 'c, not worked out yet']].map(([a, v, n], i) => cell(70, 200 + i * 32, 70, a, v, { note: n })),
  text(105, 318, 'Only numbers inside', { size: 12, fill: 'muted' }),
  path('M232,84 C270,84 280,70 318,70', { dash: '4 4' }),
  text(450, 30, 'Cell 1 holds 46. In bits:', { size: 13, fill: 'ink-2' }),
  rect(330, 46, 118, 46, { fill: 'part-find', op: 0.18, stroke: 'part-find', r: 8 }), rect(454, 46, 118, 46, { fill: 'part-share', op: 0.14, stroke: 'part-share', r: 8 }),
  text(389, 76, '0 0 1 0', { size: 18, weight: 600 }), text(513, 76, '1 1 1 0', { size: 18, weight: 600 }),
  text(389, 114, '2 means ADD', { size: 13 }), text(513, 114, '14: which cell', { size: 13 }),
  text(389, 131, 'what to do', { size: 12, fill: 'muted' }), text(513, 131, 'what to do it to', { size: 12, fill: 'muted' }),
  box(330, 180, 242, 48, { label: 'Fetched as an instruction', sub: 'ADD 14' }), box(330, 246, 242, 48, { label: 'Loaded as data', sub: 'the number 46' }),
  text(451, 166, 'Same bits, two uses', { size: 13, fill: 'ink-2', weight: 600 }),
]);

export const cpuMachine = () => svg(640, 310, [
  rect(20, 20, 300, 270, { fill: 'bg-2', stroke: 'line', r: 14 }), text(170, 46, 'CPU', { size: 16, weight: 600 }),
  reg(40, 64, 'PC', '1', 'cell of the next one', { fill: 'mark', stroke: 'part-find' }),
  reg(40, 112, 'IR', 'LOAD 13', 'the one in hand'),
  reg(40, 160, 'ACC', '5', 'the number in hand'),
  box(40, 216, 126, 54, { label: 'Control', sub: 'runs the steps' }), box(176, 216, 126, 54, { label: 'ALU', sub: 'adds and subtracts' }),
  text(528, 40, 'Memory', { size: 16, weight: 600 }),
  ...[[0, 'LOAD 13'], [1, 'ADD 14'], [2, 'STORE 15'], [3, 'HALT']].map(([a, v], i) => cell(480, 58 + i * 30, 96, a, v, { h: 26, fill: a === 1 ? 'mark' : 'surface', stroke: a === 1 ? 'part-find' : 'line' })),
  text(528, 192, '⋮', { size: 18, fill: 'muted' }),
  ...[[13, 5], [14, 3], [15, 0]].map(([a, v], i) => cell(480, 202 + i * 30, 96, a, v, { h: 26 })),
  path('M258,81 C350,81 380,101 448,101', { stroke: 'part-find', width: 2.2 }), path('M440,96 L450,101 L440,106', { stroke: 'part-find', width: 2.2 }),
  text(392, 80, 'next', { size: 12 }),
  line(326, 245, 440, 245, { width: 5, stroke: 'line' }), arrow(382, 236, 440, 236), arrow(384, 254, 328, 254),
  text(384, 276, 'instructions and', { size: 12, fill: 'muted' }), text(384, 291, 'data travel here', { size: 12, fill: 'muted' }),
]);

export const cpuCycle = () => {
  const col = (x, n, name, lines, tok, chg) => [
    rect(x, 50, 186, 170, { fill: tok, op: 0.12, stroke: tok, r: 12 }), text(x + 93, 78, `${n}. ${name}`, { size: 16, weight: 600 }),
    ...lines.map((t, i) => text(x + 93, 104 + i * 19, t, { size: 13, fill: 'ink-2' })),
    ...chg.map((t, i) => [rect(x + 22, 152 + i * 30, 142, 25, { fill: 'surface', stroke: 'line', r: 6 }), text(x + 93, 169 + i * 30, t, { size: 13, weight: 600 })].join('')),
  ].join('');
  return svg(640, 285, [
    text(320, 28, 'The machine runs ADD 14, which is in cell 1', { size: 14, weight: 600 }),
    col(12, 1, 'Fetch', ['Copy cell 1 into IR.', 'Move the counter on.'], 'part-share', ['IR = 46', 'PC: 1 → 2']),
    col(227, 2, 'Decode', ['Split the number:', '2 is ADD, 14 is the cell.'], 'part-think', ['ADD, cell 14']),
    col(442, 3, 'Execute', ['Read cell 14, which is 3.', 'Add it to ACC.'], 'part-find', ['ACC: 5 → 8']),
    arrow(200, 135, 225, 135), arrow(415, 135, 440, 135),
    path('M535,226 C535,262 105,262 105,228', { width: 1.8 }), path('M100,236 L105,226 L110,236', { width: 1.8 }),
    text(320, 276, 'then fetch again, from the cell PC shows', { size: 13, fill: 'ink-2' }),
  ]);
};

export const cpuLoop = () => {
  const prog = (x, last) => ['LOAD 13', 'ADD 14', 'STORE 15', last].map((v, i) => cell(x, 48 + i * 38, 110, i, v, { h: 30, fill: i === 3 ? 'mark' : 'surface' })).join('')
    + [0, 1, 2].map((i) => arrow(x + 55, 78 + i * 38, x + 55, 86 + i * 38)).join('');
  return svg(640, 260, [
    text(140, 28, 'Cell 3 is HALT', bold), prog(85, 'HALT'), text(140, 224, 'stops after one answer: 8', { size: 13, fill: 'ink-2' }),
    line(300, 20, 300, 240, { stroke: 'line' }),
    text(440, 28, 'Cell 3 is JUMP 1', bold), prog(385, 'JUMP 1'),
    path('M497,177 C570,177 570,101 503,101', { stroke: 'part-find', width: 2.4 }), path('M511,95 L501,101 L511,107', { stroke: 'part-find', width: 2.4 }),
    text(560, 134, 'PC = 1', { ...L, size: 13, weight: 600 }), text(440, 224, 'goes round again: 8, 11, 14, 17 …', { size: 13, fill: 'ink-2' }),
  ]);
};

export const cpuStart = () => svg(640, 210, [
  text(125, 24, 'Program', bold), ...['LOAD 13', 'ADD 14', 'STORE 15', 'HALT'].map((v, i) => cell(70, 38 + i * 36, 110, i, v, { h: 30 })),
  text(325, 24, 'Data', bold), ...[[13, 5], [14, 3], [15, 0]].map(([a, v], i) => cell(270, 38 + i * 36, 110, a, v, { h: 30 })),
  text(530, 24, 'CPU before we start', bold), rect(430, 38, 200, 102, { fill: 'bg-2', stroke: 'line', r: 12 }),
  text(450, 74, 'PC', { ...L, weight: 600 }), rect(520, 52, 90, 34, { r: 8, stroke: 'line' }), text(565, 74, '0', bold),
  text(450, 118, 'ACC', { ...L, weight: 600 }), rect(520, 96, 90, 34, { r: 8, stroke: 'line' }), text(565, 118, '0', bold),
]);

export const cpuTranslate = () => {
  const row = (y, name, mid, sub, how, hs) => [box(16, y, 92, 50, { label: name, fill: 'paper' }), arrow(110, y + 25, 142, y + 25), box(146, y, 156, 50, { label: mid, sub }), arrow(304, y + 25, 336, y + 25), box(340, y, 178, 50, { label: how, sub: hs })].join('');
  return svg(640, 260, [
    text(62, 26, 'You write', { size: 13, fill: 'muted' }), text(224, 26, 'It is translated to', { size: 13, fill: 'muted' }), text(429, 26, 'Then', { size: 13, fill: 'muted' }),
    row(40, 'C', 'machine code', 'for one kind of CPU', 'the CPU runs it', 'no helper needed'),
    row(110, 'Python', 'bytecode', 'not for any real CPU', 'interpreter', 'a program carries it out'),
    row(180, 'Java', 'class files', 'not for any real CPU', 'virtual machine', 'interprets or compiles it'),
    rect(556, 40, 68, 190, { fill: 'part-find', op: 0.16, stroke: 'part-find', r: 12 }), text(590, 130, 'CPU', { size: 16, weight: 600 }), text(590, 150, 'machine', { size: 12, fill: 'ink-2' }), text(590, 165, 'code only', { size: 12, fill: 'ink-2' }),
    ...[65, 135, 205].map((y) => arrow(520, y, 554, y)),
  ]);
};

export const cpuStack = () => {
  const shots = [['main runs', ['main']], ['main calls pay', ['main', 'pay']], ['pay calls fee', ['main', 'pay', 'fee']], ['fee returns', ['main', 'pay']], ['pay returns', ['main']]];
  const back = { main: '', pay: 'back to main', fee: 'back to pay' };
  const tok = { main: 'part-share', pay: 'part-find', fee: 'part-listen' };
  return svg(640, 285, [
    ...shots.map(([t, st], i) => {
      const x = 14 + i * 124, top = 214 - st.length * 50;
      return [text(x + 54, 26, t, { size: 13, weight: 600 }),
        ...st.map((f, k) => [rect(x, 214 - (k + 1) * 50, 108, 46, { fill: tok[f], op: 0.18, stroke: tok[f], r: 6 }), text(x + 54, 214 - (k + 1) * 50 + (back[f] ? 20 : 28), f, bold), back[f] ? text(x + 54, 214 - (k + 1) * 50 + 37, back[f], { size: 12, fill: 'ink-2' }) : ''].join('')),
        line(x - 2, top - 3, x + 110, top - 3, { stroke: 'hot', width: 3 }), text(x + 54, top - 10, 'SP', { size: 12, weight: 600 }), line(x - 4, 214, x + 112, 214, { width: 2.5 })].join('');
    }),
    arrow(60, 240, 330, 240), text(195, 260, 'each call adds a frame', { size: 13, fill: 'ink-2' }), arrow(390, 240, 610, 240), text(500, 260, 'each return removes the top one', { size: 13, fill: 'ink-2' }),
  ]);
};

export const cpuFormats = () => {
  const bar = (x, y, parts, unit) => { let at = x; return parts.map(([n, bits, tok]) => { const w = bits * unit, s = [rect(at, y, w, 36, { fill: tok, op: 0.18, stroke: tok, r: 4 }), text(at + w / 2, y + 23, n, { size: 12, weight: 600 }), text(at + w / 2, y + 52, bits, { size: 12, fill: 'muted' })].join(''); at += w; return s; }).join(''); };
  return svg(640, 300, [
    text(20, 26, 'Tiny-16: every instruction is 8 bits', { ...L, ...bold }), bar(20, 38, [['what', 4, 'part-find'], ['cell', 4, 'part-share']], 17),
    text(20, 120, 'RISC-V add: 32 bits', { ...L, ...bold }),
    bar(20, 132, [['what', 7, 'part-find'], ['from', 5, 'part-share'], ['from', 5, 'part-share'], ['what', 3, 'part-find'], ['to', 5, 'part-listen'], ['what', 7, 'part-find']], 17),
    text(20, 214, 'x86: from 1 to 15 bytes, depending on the instruction', { ...L, ...bold }),
    ...[1, 3, 7].map((n, r) => Array.from({ length: n }, (_, i) => rect(20 + [0, 60, 190][r] + i * 34, 228, 30, 34, { fill: 'part-think', op: 0.2, stroke: 'part-think' })).join('')),
    text(35, 282, '1 byte', { size: 12, fill: 'muted' }), text(129, 282, '3 bytes', { size: 12, fill: 'muted' }), text(327, 282, '7 bytes', { size: 12, fill: 'muted' }),
  ]);
};

// ───────────────────────── module 5: pipeline
const ST = { IF: 'part-share', ID: 'part-think', EX: 'part-find', MEM: 'part-listen', WB: 'part-test' };
/** A pipeline chart. rows: [label, startCol, [stage or '·' for a wait]] */
const chart = (x, y, rows, { cw = 40, rh = 28, labelW = 110, cols, head = true, size = 12 } = {}) => [
  ...(head ? Array.from({ length: cols }, (_, i) => text(x + labelW + i * cw + cw / 2, y - 6, i + 1, { size: 12, fill: 'muted' })) : []),
  ...rows.map(([lab, at, cells], r) => text(x + labelW - 8, y + r * rh + rh / 2 + 4, lab, { anchor: 'end', size: 13 }) + cells.map((s, i) => {
    const cx = x + labelW + (at - 1 + i) * cw, cy = y + r * rh;
    return s === '·' ? rect(cx + 1, cy + 1, cw - 2, rh - 3, { fill: 'hot', op: 0.12, stroke: 'hot', dash: '4 3' }) + text(cx + cw / 2, cy + rh / 2 + 4, 'wait', { size: 12 })
      : rect(cx + 1, cy + 1, cw - 2, rh - 3, { fill: ST[s] || 'muted', op: 0.24, stroke: ST[s] || 'muted', width: 1 }) + (size ? text(cx + cw / 2, cy + rh / 2 + 4, s, { size, weight: 600 }) : '');
  }).join('')),
].join('');
const five = ['IF', 'ID', 'EX', 'MEM', 'WB'];

export const pipeQueue = () => svg(380, 250, [
  text(190, 24, 'Four people, one job each', bold),
  ...['Waakye', 'Spaghetti', 'Stew', 'Egg, fish'].map((t, i) => [person(52 + i * 92, 58, { fill: 'part-find' }), rect(14 + i * 92, 100, 78, 40, { fill: 'paper', stroke: 'line', r: 8 }), text(53 + i * 92, 125, t, { size: 13, weight: 600 })].join('')),
  ...[0, 1, 2, 3].map((i) => person(52 + i * 92, 168, { fill: 'muted' })),
  arrow(30, 226, 350, 226), text(190, 244, 'customers move along', { size: 12, fill: 'muted' }),
]);

export const pipeServing = () => {
  const X = 130, u = 29, tok = ['part-share', 'part-think', 'part-find', 'part-listen'], lab = ['W', 'S', 'T', 'E'];
  const row = (y, name, at) => text(X - 10, y + 16, name, { anchor: 'end', size: 13 }) + tok.map((t, i) => rect(X + (at + i) * u + 1, y, u - 2, 24, { fill: t, op: 0.28, stroke: t, width: 1 }) + text(X + (at + i) * u + u / 2, y + 17, lab[i], { size: 12, weight: 600 })).join('');
  return svg(640, 330, [
    text(20, 24, 'One person does everything', { ...L, ...bold }), ...[0, 1, 2, 3].map((i) => row(36 + i * 27, `Customer ${i + 1}`, i * 4)),
    text(20, 176, 'Four people, one job each', { ...L, ...bold }), ...[0, 1, 2, 3].map((i) => row(188 + i * 27, `Customer ${i + 1}`, i)),
    ...[0, 4, 8, 12, 16].map((i) => line(X + i * u, 34, X + i * u, 146, { stroke: 'line', dash: '3 4' }) + line(X + i * u, 186, X + i * u, 300, { stroke: 'line', dash: '3 4' }) + text(X + i * u, 316, `${i * 10} s`, { size: 12, fill: 'muted' })),
    line(X + 7 * u, 184, X + 7 * u, 300, { stroke: 'hot', width: 2 }), text(X + 7 * u + 8, 238, 'all four served at 70 s', { ...L, size: 13, weight: 600 }),
    text(X + 7 * u + 8, 258, 'instead of 160 s', { ...L, size: 13, fill: 'ink-2' }),
    text(X + 7 * u + 8, 286, 'W waakye  S spaghetti  T stew  E egg', { ...L, size: 12, fill: 'muted' }),
  ]);
};

export const pipeStages = () => svg(640, 235, [
  text(320, 24, 'One moment inside the CPU: cycle 5', bold),
  ...[['IF', 'Fetch', 'copy it from', 'memory'], ['ID', 'Decode', 'split it, read', 'registers'], ['EX', 'Execute', 'do the', 'arithmetic'], ['MEM', 'Memory', 'read or write', 'a memory cell'], ['WB', 'Write back', 'put the result', 'in a register']].map(([s, n, a, b], i) => [
    rect(12 + i * 125, 42, 112, 100, { fill: ST[s], op: 0.18, stroke: ST[s], r: 10 }), text(68 + i * 125, 66, s, { size: 16, weight: 600 }), text(68 + i * 125, 86, n, { size: 13, weight: 600 }),
    text(68 + i * 125, 108, a, { size: 12, fill: 'ink-2' }), text(68 + i * 125, 124, b, { size: 12, fill: 'ink-2' }),
    i < 4 ? arrow(125 + i * 125, 92, 136 + i * 125, 92) : '',
    box(16 + i * 125, 160, 104, 34, { label: `instruction ${5 - i}`, fill: 'paper', weight: 400 })].join('')),
  text(320, 222, 'Five instructions are in the machine, each at a different stage.', { size: 13, fill: 'ink-2' }),
]);

export const pipeHazard = () => {
  const o = { cw: 44, labelW: 150, cols: 8 }, X = 20;
  return svg(640, 390, [
    text(20, 22, 'Without forwarding: 2 waits', { ...L, ...bold }), chart(X, 46, [['LOAD r1', 1, five], ['ADD uses r1', 2, ['IF', '·', '·', 'ID', 'EX', 'MEM', 'WB']]], o),
    text(410, 64, 'r1 is in its register in cycle 5', { ...L, size: 12, fill: 'ink-2' }),
    text(20, 144, 'With forwarding: 1 wait stays', { ...L, ...bold }), chart(X, 168, [['LOAD r1', 1, five], ['ADD uses r1', 2, ['IF', '·', 'ID', 'EX', 'MEM', 'WB']]], o),
    text(410, 186, 'value handed over after MEM', { ...L, size: 12, fill: 'ink-2' }),
    text(20, 266, 'Other work moved in between: no wait', { ...L, ...bold }), chart(X, 290, [['LOAD r1', 1, five], ['other work', 2, five], ['ADD uses r1', 3, five]], o),
  ]);
};

export const pipeTime = () => {
  const row = (y, name, ghz, cpi, secs, tok) => [text(20, y + 24, name, { ...L, ...bold }), text(150, y + 24, ghz, { size: 14 }), text(240, y + 24, cpi, { size: 14 }), rect(300, y, secs * 58, 36, { fill: tok, op: 0.3, stroke: tok, r: 6 }), text(300 + secs * 58 + 10, y + 24, `${secs} seconds`, { ...L, ...bold })].join('');
  return svg(640, 200, [
    text(150, 28, 'clock', { size: 13, fill: 'muted' }), text(240, 28, 'CPI', { size: 13, fill: 'muted' }), text(300, 28, 'time for 6 billion instructions', { ...L, size: 13, fill: 'muted' }),
    row(46, 'CPU A', '3 GHz', '2', 4, 'part-listen'), row(100, 'CPU B', '2 GHz', '1', 3, 'part-find'),
    text(320, 178, 'time = instructions × CPI ÷ cycles per second', { size: 14, weight: 600 }),
  ]);
};

export const pipeAmdahl = () => {
  const rows = [['1', 80, '100 min', '1×'], ['2', 40, '60 min', '1.67×'], ['4', 20, '40 min', '2.5×'], ['16', 5, '25 min', '4×'], ['no limit', 0, 'over 20 min', 'under 5×']], u = 3.6;
  return svg(640, 270, [
    text(20, 24, 'teachers', { ...L, size: 13, fill: 'muted' }), text(100, 24, 'time for the whole job', { ...L, size: 13, fill: 'muted' }), text(600, 24, 'speedup', { size: 13, fill: 'muted' }),
    ...rows.map(([n, p, t, s], i) => { const y = 38 + i * 38; return [text(20, y + 20, n, { ...L, ...bold }), rect(100, y, 20 * u, 30, { fill: 'hot', op: 0.3, stroke: 'hot' }), p ? rect(100 + 20 * u, y, p * u, 30, { fill: 'part-find', op: 0.25, stroke: 'part-find' }) : '', text(100 + (20 + p) * u + 10, y + 20, t, { ...L, size: 13 }), text(600, y + 20, s, bold)].join(''); }),
    line(100 + 20 * u, 34, 100 + 20 * u, 228, { stroke: 'hot', dash: '4 4', width: 2 }),
    rect(100, 244, 14, 14, { fill: 'hot', op: 0.3, stroke: 'hot' }), text(120, 256, 'one person only: 20 min', { ...L, size: 13 }), rect(330, 244, 14, 14, { fill: 'part-find', op: 0.25, stroke: 'part-find' }), text(350, 256, 'can be shared: 80 min', { ...L, size: 13 }),
  ]);
};

export const pipeWorked = () => svg(640, 330, [
  text(20, 22, 'One by one', { ...L, ...bold }), chart(8, 48, [0, 1, 2, 3].map((i) => [`${i + 1}`, 1 + i * 5, five]), { cw: 29.5, labelW: 34, cols: 20, rh: 25, size: 0 }),
  text(20, 184, 'Overlapped', { ...L, ...bold }), chart(8, 210, [0, 1, 2, 3].map((i) => [`${i + 1}`, 1 + i, five]), { cw: 29.5, labelW: 34, cols: 8, rh: 25, size: 0 }),
  ...five.map((s, i) => rect(322 + i * 62, 226, 16, 16, { fill: ST[s], op: 0.24, stroke: ST[s], width: 1 }) + text(342 + i * 62, 239, s, { ...L, size: 12 })),
  text(322, 270, 'Each square is one stage, one cycle.', { ...L, size: 13, fill: 'ink-2' }), text(322, 290, 'Each row is one instruction.', { ...L, size: 13, fill: 'ink-2' }),
]);

export const pipeBranch = () => svg(640, 215, [
  chart(10, 34, [['branch', 1, five], ['guess 1', 2, ['IF', 'ID']], ['guess 2', 3, ['IF']], ['right one', 4, five]], { cw: 50, labelW: 90, cols: 8, rh: 34 }),
  line(152, 85, 248, 85, { stroke: 'bad', width: 3 }), line(202, 119, 248, 119, { stroke: 'bad', width: 3 }),
  text(262, 90, 'thrown away', { ...L, size: 13 }), text(262, 124, 'thrown away', { ...L, size: 13 }),
  line(250, 30, 250, 172, { stroke: 'hot', dash: '4 4', width: 2 }), text(250, 192, 'the branch is decided here, at the end of cycle 3', { size: 13, fill: 'ink-2' }),
]);

export const pipeCores = () => svg(640, 250, [
  rect(20, 16, 600, 160, { fill: 'bg-2', stroke: 'line', r: 14 }),
  ...[0, 1, 2, 3].map((i) => [rect(36 + i * 146, 32, 130, 78, { fill: 'part-find', op: 0.16, stroke: 'part-find', r: 10 }), text(101 + i * 146, 60, `Core ${i + 1}`, bold), box(50 + i * 146, 72, 102, 28, { label: 'own cache', weight: 400, r: 6 })].join('')),
  box(36, 122, 568, 40, { label: 'cache shared by all cores', fill: 'surface' }), arrow(320, 178, 320, 202), box(180, 206, 280, 34, { label: 'main memory (RAM)' }),
]);

export const pipeCoherence = () => {
  const side = (x, title, v2, note, bad) => [text(x + 145, 24, title, bold),
    ...[['Core 1', '7', 'just wrote 7'], ['Core 2', v2, note]].map(([n, v, s], i) => [box(x + i * 150, 42, 140, 44, { label: n, fill: 'bg-2' }), rect(x + i * 150, 96, 140, 48, { fill: i && bad ? 'bad' : i ? 'good' : 'part-find', op: 0.15, stroke: i && bad ? 'bad' : i ? 'good' : 'part-find', r: 8 }), text(x + 70 + i * 150, 116, `its copy: ${v}`, bold), text(x + 70 + i * 150, 134, s, { size: 12, fill: 'ink-2' })].join(''))].join('');
  return svg(640, 175, [side(12, 'Without coherence', '5', 'old value, wrong', true), line(320, 16, 320, 160, { stroke: 'line' }), side(338, 'With coherence', 'none', 'removed: fetch again', false)]);
};

export const pipeSimd = () => svg(640, 220, [
  text(130, 24, 'Four ADD instructions', bold), ...[[1, 5], [2, 6], [3, 7], [4, 8]].map(([a, b], i) => box(30, 40 + i * 42, 200, 34, { label: `${a} + ${b} = ${a + b}`, weight: 400 })),
  line(270, 20, 270, 200, { stroke: 'line' }), text(450, 24, 'One SIMD ADD', bold),
  rect(298, 40, 312, 150, { fill: 'part-find', op: 0.12, stroke: 'part-find', r: 12 }),
  ...[[1, 5], [2, 6], [3, 7], [4, 8]].map(([a, b], i) => [box(308 + i * 75, 52, 66, 32, { label: a, r: 6 }), text(341 + i * 75, 101, '+', { size: 16 }), box(308 + i * 75, 108, 66, 32, { label: b, r: 6 }), text(341 + i * 75, 172, a + b, { size: 16, weight: 600 })].join('')),
  line(308, 150, 600, 150),
]);
