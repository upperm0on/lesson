// Unit 4 drawings: processes, scheduling, sync, deadlock. Built with kit.js, token colours only.
import { svg, box, circle, line, arrow, text, person, rect, dot, path, grid, c } from './kit.js';
import { schedule, CLINIC, LATE_ARRIVALS } from '../sim/m9.js';
import { allOrders, WORKED } from '../sim/m10.js';

// ───────────────────────── Module 8: processes and threads
const STATE_TOK = { new: 'muted', ready: 'warn', running: 'good', blocked: 'part-share', ended: 'ink-2' };
/** A state chip: tinted box, coloured edge, dark text. */
const chip = (x, y, w, h, state, label = state, size = 13) =>
  rect(x, y, w, h, { fill: STATE_TOK[state], op: 0.16, stroke: STATE_TOK[state], r: 7 }) + text(x + w / 2, y + h / 2 + size * 0.36, label, { size, weight: 600 });

export const processesTwoWindows = () => svg(260, 330, [
  text(130, 18, 'One process, two windows', { weight: 600 }),
  rect(6, 28, 248, 100, { fill: 'part-test', op: 0.07, stroke: 'part-test', r: 12 }),
  box(16, 38, 110, 38, { label: 'essay' }), box(134, 38, 110, 38, { label: 'video' }),
  box(16, 84, 228, 34, { fill: 'bg-2', label: 'one shared memory' }),
  text(130, 147, 'video crashes: both go', { size: 13, fill: 'ink-2' }),
  text(130, 190, 'Two processes, one window each', { weight: 600 }),
  ...[6, 134].map((x) => rect(x, 200, 120, 100, { fill: 'part-find', op: 0.07, stroke: 'part-find', r: 12 })),
  box(14, 210, 104, 38, { label: 'essay' }), box(142, 210, 104, 38, { label: 'video' }),
  box(14, 256, 104, 34, { fill: 'bg-2', label: 'its memory' }), box(142, 256, 104, 34, { fill: 'bg-2', label: 'its memory' }),
  text(130, 320, 'video crashes: the essay stays', { size: 13, fill: 'ink-2' }),
]);

export const processesRecipe = () => svg(640, 250, [
  text(95, 24, 'On the disk', { weight: 600 }), text(430, 24, 'In memory, running', { weight: 600 }),
  box(30, 85, 130, 90, { fill: 'paper', label: 'Calculator', sub: 'program file' }),
  text(82, 200, 'only stored, idle', { size: 12, fill: 'muted' }),
  arrow(164, 112, 256, 75), arrow(164, 145, 256, 185),
  text(196, 80, 'start', { size: 12, fill: 'muted' }), text(212, 192, 'start again', { size: 12, fill: 'muted' }),
  ...[[40, 'Process 501', '2 + 2'], [145, 'Process 502', '9 × 7']].flatMap(([y, name, sum]) => [
    rect(262, y, 350, 88, { fill: 'good', op: 0.08, stroke: 'good', r: 12 }),
    text(278, y + 24, name, { anchor: 'start', weight: 600 }),
    box(278, y + 36, 180, 38, { label: `own memory: ${sum}`, weight: 500 }),
    text(472, y + 52, 'place reached', { anchor: 'start', size: 12, fill: 'ink-2' }), text(472, y + 70, 'open files', { anchor: 'start', size: 12, fill: 'ink-2' }),
  ]),
]);

export const processesStates = () => svg(640, 270, [
  chip(14, 60, 76, 52, 'new'), chip(160, 60, 110, 52, 'ready'), chip(396, 60, 120, 52, 'running'), chip(566, 60, 64, 52, 'ended'), chip(272, 196, 122, 52, 'blocked'),
  arrow(92, 86, 156, 86), text(124, 76, 'set up', { size: 12, fill: 'muted' }),
  arrow(272, 76, 392, 76), text(332, 66, 'gets the CPU', { size: 12, fill: 'muted' }),
  arrow(394, 98, 274, 98), text(334, 117, 'its time is up', { size: 12, fill: 'muted' }),
  arrow(518, 86, 562, 86), text(541, 76, 'exits', { size: 12, fill: 'muted' }),
  arrow(452, 114, 380, 192), text(428, 164, 'must wait for a file', { anchor: 'start', size: 12, fill: 'muted' }),
  arrow(286, 192, 218, 116), text(238, 164, 'the file arrives', { anchor: 'end', size: 12, fill: 'muted' }),
  text(215, 48, 'could run, core is taken', { size: 12, fill: 'ink-2' }), text(456, 48, 'on the CPU now', { size: 12, fill: 'ink-2' }),
  text(333, 264, 'could not use the CPU yet', { size: 12, fill: 'ink-2' }),
]);

export const processesThreads = () => svg(640, 290, [
  rect(12, 12, 440, 266, { fill: 'part-think', op: 0.06, stroke: 'part-think', r: 14 }),
  text(28, 36, 'Process 1: Browser (one kitchen)', { anchor: 'start', weight: 600 }),
  box(28, 48, 408, 52, { fill: 'bg-2', label: 'Shared: global data, heap, open files', sub: 'one set of shelves for every cook' }),
  ...[0, 1, 2].flatMap((i) => {
    const x = 28 + i * 139;
    return [rect(x, 114, 130, 150, { fill: 'surface', stroke: 'line', r: 10 }), person(x + 65, 136, { fill: 'part-think' }),
      text(x + 65, 188, `Thread ${i + 1}`, { size: 13, weight: 600 }),
      box(x + 10, 196, 110, 27, { label: 'own stack', r: 6, weight: 500 }), box(x + 10, 229, 110, 27, { label: 'own registers', r: 6, weight: 500 })];
  }),
  rect(470, 12, 158, 266, { fill: 'part-find', op: 0.07, stroke: 'part-find', r: 14 }),
  text(549, 36, 'Process 4: Music', { weight: 600 }), box(482, 48, 134, 52, { fill: 'bg-2', label: 'its own data' }),
  rect(484, 114, 130, 150, { fill: 'surface', stroke: 'line', r: 10 }), person(549, 136, { fill: 'part-find' }),
  text(549, 188, 'Thread 1', { size: 13, weight: 600 }), box(494, 196, 110, 27, { label: 'own stack', r: 6, weight: 500 }), box(494, 229, 110, 27, { label: 'own registers', r: 6, weight: 500 }),
]);

const TRACE = { Editor: ['new', 'ready', 'running', 'blocked', 'blocked', 'ready', 'ready', 'running'], Music: ['ready', 'ready', 'ready', 'ready', 'running', 'running', 'ready', 'ready'] };
/** The worked example as a table of states. full = filled in; otherwise only the start, for the student to fill. */
export const processesTrace = ({ full = false } = {}) => svg(640, 168, [
  ...['start', '1', '2', '3', '4', '5', '6', '7'].map((h, i) => text(100 + i * 67 + 31, 22, h, { size: 13, fill: 'muted' })),
  ...Object.entries(TRACE).flatMap(([name, states], r) => [
    text(84, 58 + r * 50, name, { anchor: 'end', weight: 600 }),
    ...states.map((s, i) => (full || i === 0 ? chip(100 + i * 67, 34 + r * 50, 62, 38, s, s, 12) : rect(100 + i * 67, 34 + r * 50, 62, 38, { fill: 'bg-2', stroke: 'line', dash: '3 3', r: 7 }))),
  ]),
  text(366, 158, full ? 'step of the worked example' : 'step: fill in each box before you open the next line', { size: 12, fill: 'muted' }),
]);

export const processesSwitch = () => svg(640, 250, [
  text(70, 58, 'Editor', { weight: 600 }), text(70, 122, 'Kernel', { weight: 600 }), text(70, 186, 'Music', { weight: 600 }),
  rect(116, 36, 140, 34, { fill: 'good', op: 0.2, stroke: 'good', r: 6 }), text(186, 58, 'running', { size: 13 }),
  rect(256, 100, 170, 34, { fill: 'hot', op: 0.14, stroke: 'hot', r: 6 }), text(341, 122, 'save, choose, load', { size: 13 }),
  rect(426, 164, 186, 34, { fill: 'good', op: 0.2, stroke: 'good', r: 6 }), text(519, 186, 'running', { size: 13 }),
  arrow(256, 72, 256, 97), arrow(426, 136, 426, 161),
  text(270, 88, 'timer interrupt', { anchor: 'start', size: 12, fill: 'muted' }),
  text(440, 154, 'back to user mode', { anchor: 'start', size: 12, fill: 'muted' }),
  arrow(116, 222, 612, 222), text(364, 242, 'time (the middle part is overhead: no program moves forward)', { size: 12, fill: 'muted' }),
]);

export const processesTalk = () => svg(640, 220, [
  text(155, 24, 'Pipe: the kernel carries it', { weight: 600 }), text(485, 24, 'Shared memory: both see one page', { weight: 600 }),
  box(16, 50, 82, 56, { label: 'ls' }), box(214, 50, 82, 56, { label: 'grep' }),
  rect(112, 130, 88, 46, { fill: 'bg-2', stroke: 'ink-2', r: 10 }), text(156, 158, 'pipe', { weight: 600 }),
  arrow(62, 108, 112, 146), arrow(202, 146, 250, 110), text(50, 146, 'writes', { size: 12, fill: 'muted' }), text(262, 146, 'reads', { size: 12, fill: 'muted' }),
  text(156, 204, 'one writes, the other reads', { size: 12, fill: 'muted' }),
  line(320, 40, 320, 205, { stroke: 'line' }),
  box(346, 50, 96, 56, { label: 'Process A' }), box(530, 50, 96, 56, { label: 'Process B' }),
  rect(442, 130, 88, 46, { fill: 'part-find', op: 0.16, stroke: 'part-find', r: 4 }), text(486, 158, 'page', { weight: 600 }),
  arrow(396, 108, 444, 134), arrow(576, 108, 528, 134),
  text(486, 204, 'fast, but they must take turns safely', { size: 12, fill: 'muted' }),
]);

export const processesPs = () => svg(640, 196, [
  grid(20, 12, [['PID', 'STAT', 'COMMAND', 'What the letter means'], ['501', 'R', 'video', 'running or ready: no separate letter'], ['502', 'S', 'editor', 'sleeping: blocked until something arrives'], ['503', 'D', 'copy', 'blocked on a device, not to be interrupted'], ['504', 'T', 'backup', 'stopped by a signal'], ['505', 'Z', 'report', 'zombie: ended, parent has not asked yet']],
    { colW: [70, 70, 110, 350], rowH: 29, size: 14, hi: { '1,1': 'mark' } }),
]);

// ───────────────────────── Module 9: CPU scheduling (charts are computed by the same simulation as the lab)
const JOB_TOK = { A: 'part-think', B: 'part-find', C: 'part-listen' };
const TWO = [{ id: 'A', arrival: 0, burst: 5 }, { id: 'B', arrival: 0, burst: 2 }];
/** One Gantt chart with a labelled minute axis. to = last minute on the axis. */
const gantt = (x, y, w, to, res, { label = '', tick = 1, h = 36, axis = true } = {}) => {
  const X = (t) => x + (t / to) * w;
  return [
    label && text(x, y - 9, label, { anchor: 'start', size: 13, weight: 600 }),
    ...(res ? res.gantt.map((g) => {
      const wide = X(g.end) - X(g.start);
      if (g.kind === 'switch') return rect(X(g.start), y, wide, h, { fill: 'ink-2', op: 0.75, r: 2 });
      return rect(X(g.start), y, wide, h, { fill: JOB_TOK[g.id], op: 0.22, stroke: JOB_TOK[g.id], r: 4 }) + text(X(g.start) + wide / 2, y + h / 2 + 5, g.id, { weight: 600 });
    }) : [rect(x, y, w, h, { fill: 'bg-2', stroke: 'line', dash: '4 4', r: 4 })]),
    line(x, y + h + 5, x + w, y + h + 5),
    ...Array.from({ length: Math.floor(to / tick) + 1 }, (_, i) => line(X(i * tick), y + h + 5, X(i * tick), y + h + 10) + text(X(i * tick), y + h + 24, i * tick, { size: 12, fill: 'muted' })),
    axis && text(x + w / 2, y + h + 42, 'time in minutes', { size: 12, fill: 'muted' }),
  ].filter(Boolean).join('');
};

export const schedulingClinic = () => svg(640, 150, [
  box(30, 36, 130, 60, { fill: 'bg-2', label: 'One doctor' }), arrow(236, 66, 168, 66),
  ...[['A', '8 minutes', 'exam'], ['B', '4 minutes', 'dressing'], ['C', '1 minute', 'signature']].flatMap(([id, m, what], i) => {
    const x = 272 + i * 122;
    return [person(x, 50, { fill: JOB_TOK[id] }), text(x + 24, 58, id, { anchor: 'start', weight: 700, size: 16 }), text(x, 106, m, { size: 14, weight: 600 }), text(x, 124, what, { size: 13, fill: 'muted' })];
  }),
  text(396, 24, 'all here at minute 0, in this order', { size: 13, fill: 'muted' }),
]);

export const schedulingTwoFcfs = () => svg(640, 192, [
  gantt(60, 36, 520, 7, schedule(TWO, { algo: 'fcfs' }), { label: 'First-come, first-served: A = 5 minutes, B = 2, both here at 0' }),
  text(48, 135, 'A', { anchor: 'end', weight: 600 }), text(66, 135, 'waits 0', { anchor: 'start', size: 13 }),
  text(48, 170, 'B', { anchor: 'end', weight: 600 }),
  rect(60, 152, 520 * 5 / 7, 28, { fill: 'bad', op: 0.12, stroke: 'bad', r: 4, dash: '4 3' }), text(60 + 520 * 2.5 / 7, 171, 'waits 5 minutes', { size: 13 }),
]);

export const schedulingTwoSjf = () => svg(640, 230, [
  gantt(150, 30, 460, 7, schedule(TWO, { algo: 'fcfs' }), { axis: false }), gantt(150, 126, 460, 7, schedule(TWO, { algo: 'sjf' })),
  text(20, 44, 'First-come', { anchor: 'start', weight: 600 }), text(20, 63, 'average wait 2.5', { anchor: 'start', size: 13, fill: 'ink-2' }),
  text(20, 140, 'Shortest first', { anchor: 'start', weight: 600 }), text(20, 159, 'average wait 1', { anchor: 'start', size: 13, fill: 'ink-2' }),
]);

export const schedulingTwoRr = () => svg(640, 250, [
  gantt(172, 30, 448, 11, schedule(TWO, { algo: 'rr', quantum: 1 }), { axis: false }), gantt(172, 126, 448, 11, schedule(TWO, { algo: 'rr', quantum: 1, switchCost: 1 })),
  text(20, 44, 'Slice 1, free switch', { anchor: 'start', weight: 600, size: 13 }), text(20, 63, 'ends at 7', { anchor: 'start', size: 13, fill: 'ink-2' }),
  text(20, 140, 'Switch costs 1', { anchor: 'start', weight: 600, size: 13 }), text(20, 159, 'ends at 11', { anchor: 'start', size: 13, fill: 'ink-2' }),
  rect(20, 222, 16, 14, { fill: 'ink-2', op: 0.75, r: 2 }), text(44, 234, 'switching: no job moves forward', { anchor: 'start', size: 12, fill: 'muted' }),
]);

export const schedulingWorked = ({ full = false } = {}) => svg(640, 230, [
  gantt(150, 30, 460, 13, full && schedule(CLINIC, { algo: 'fcfs' }), { axis: false }), gantt(150, 126, 460, 13, full && schedule(CLINIC, { algo: 'sjf' })),
  text(20, 53, 'First-come', { anchor: 'start', weight: 600 }), text(20, 149, 'Shortest first', { anchor: 'start', weight: 600 }),
]);

const f2 = (n) => String(+n.toFixed(2));
export const schedulingCompare = () => {
  const rows = [['First-come, first-served', { algo: 'fcfs' }], ['Shortest job first', { algo: 'sjf' }], ['Priority (B, C, A)', { algo: 'priority' }], ['Round robin, slice 1', { algo: 'rr', quantum: 1 }], ['Round robin, slice 4', { algo: 'rr', quantum: 4 }]]
    .map(([n, o]) => { const a = schedule(CLINIC, o).average; return [n, f2(a.waiting), f2(a.turnaround), f2(a.response)]; });
  return svg(640, 200, [grid(20, 12, [['Rule', 'Avg waiting', 'Avg turnaround', 'Avg response'], ...rows], { colW: [210, 125, 140, 125], rowH: 29, size: 14, hi: { '2,1': 'mark', '2,2': 'mark', '4,3': 'mark' } })]);
};

export const schedulingLate = () => svg(640, 176, [
  gantt(40, 62, 560, 13, schedule(LATE_ARRIVALS, { algo: 'srtf' })),
  ...LATE_ARRIVALS.map((j) => { const x = 40 + (j.arrival / 13) * 560; return arrow(x, 34, x, 58) + text(x, 26, j.id, { size: 13, weight: 600 }); }),
  text(152, 26, 'arrive at 0, 1 and 2', { size: 13, anchor: 'start', fill: 'muted' }), text(152, 46, 'A = 8 minutes, B = 4, C = 1, free switching', { size: 13, anchor: 'start', fill: 'muted' }),
]);

export const schedulingMlfq = () => svg(640, 260, [
  ...[['Top queue', 'short slices'], ['Middle queue', 'longer slices'], ['Bottom queue', 'longest slices']].flatMap(([a, b], i) => {
    const y = 22 + i * 78;
    return [text(20, y + 22, a, { anchor: 'start', weight: 600 }), text(20, y + 41, b, { anchor: 'start', size: 12, fill: 'muted' }), rect(140, y, 300, 50, { fill: 'bg-2', stroke: 'line', r: 10 })];
  }),
  circle(170, 47, 15, { fill: 'part-find', label: 'K' }), circle(210, 47, 15, { fill: 'part-listen', label: 'N' }), circle(170, 125, 15, { fill: 'part-test', label: 'V' }), circle(170, 203, 15, { fill: 'part-think', label: 'L' }),
  arrow(300, 74, 300, 97), arrow(300, 152, 300, 175),
  text(312, 91, 'used up its time: move down', { anchor: 'start', size: 12, fill: 'muted' }), text(312, 169, 'used up its time: move down', { anchor: 'start', size: 12, fill: 'muted' }),
  path('M444,203 C520,200 520,55 448,47', { dash: '5 4' }), path('M456,42 L446,47 L455,54', { width: 1.6 }),
  text(516, 118, 'now and then,', { anchor: 'start', size: 12, fill: 'muted' }), text(516, 134, 'all go back up', { anchor: 'start', size: 12, fill: 'muted' }),
  text(140, 252, 'K keyboard app · N new job · V video export · L long calculation', { anchor: 'start', size: 12, fill: 'ink-2' }),
]);

export const schedulingShare = () => svg(640, 210, [
  text(20, 24, 'CPU time each task has had, against its fair share', { anchor: 'start', weight: 600 }),
  line(400, 40, 400, 170, { dash: '5 4' }), text(400, 188, 'fair share so far', { size: 12, fill: 'muted' }),
  ...[['Task 1', 300, 'is owed time, turn due soon: picked', 'good'], ['Task 2', 330, 'is owed time, turn due later', 'part-find'], ['Task 3', 470, 'has had too much: not yet', 'muted']].flatMap(([n, to, note, tok], i) => {
    const y = 46 + i * 42;
    return [text(76, y + 20, n, { anchor: 'end', size: 13, weight: 600 }), rect(90, y, to - 90, 28, { fill: tok, op: 0.25, stroke: tok, r: 5 }), text(i === 2 ? 480 : 412, y + 19, note, { anchor: 'start', size: 12, fill: 'ink-2' })];
  }),
]);

// ───────────────────────── Module 10: synchronisation (order counts come from the lab's simulation)
const TH = ['part-think', 'part-find'];
export const syncThreeSteps = () => svg(640, 250, [
  box(20, 14, 600, 42, { fill: 'code-bg', label: 'balance = balance − 30' }),
  text(320, 78, 'is usually carried out as three steps', { size: 13, fill: 'muted' }),
  ...[['1  read', 'copy the balance', 'register: 100'], ['2  change', 'subtract in the register', 'register: 70'], ['3  write', 'copy the register back', 'balance: 70']].flatMap(([a, b, r], i) => {
    const x = 20 + i * 210;
    return [box(x, 94, 180, 60, { label: a, sub: b, stroke: 'part-think' }), i < 2 ? arrow(x + 182, 124, x + 206, 124) : '',
      box(x + 20, 172, 140, 34, { fill: i === 2 ? 'paper' : 'bg-2', label: r, weight: 500, r: 6 })];
  }),
  text(320, 236, 'register = the thread’s own scrap paper · balance = the one shared board', { size: 12, fill: 'muted' }),
]);

/** A lane chart of steps: cells = [column, lane, text]; last lane shows the shared value. */
const lanes = (cells, values, { cols, first, names = ['Thread 1', 'Thread 2'], shared = 'likes', bad = [] }) => {
  const x0 = 100, w = 520 / cols;
  return [
    ...names.map((n, i) => text(88, 40 + i * 52, n, { anchor: 'end', size: 13, weight: 600 })), text(88, 154, shared, { anchor: 'end', size: 13, weight: 600 }),
    ...cells.map(([k, l, t]) => rect(x0 + k * w + 3, 18 + l * 52, w - 6, 36, { fill: TH[l], op: 0.16, stroke: TH[l], r: 7 }) + text(x0 + k * w + w / 2, 41 + l * 52, t, { size: 12, weight: 600 })),
    ...values.map((v, k) => rect(x0 + k * w + 3, 134, w - 6, 30, { fill: bad.includes(k) ? 'bad' : 'paper', op: bad.includes(k) ? 0.18 : 1, stroke: bad.includes(k) ? 'bad' : 'line', r: 6 }) + text(x0 + k * w + w / 2, 154, v, { size: 14, weight: 600 })),
    arrow(x0, 180, 620, 180), text(360, 198, first, { size: 12, fill: 'muted' }),
  ];
};
export const syncCutIn = () => svg(640, 208, lanes(
  [[0, 0, 'read 10'], [1, 1, 'read 10'], [2, 1, '10 + 1'], [3, 1, 'write 11'], [4, 0, '10 + 1'], [5, 0, 'write 11']],
  ['10', '10', '10', '11', '11', '11'], { cols: 6, first: 'time. It should end at 12.', bad: [5] }));

export const syncLockLanes = () => svg(640, 230, [
  ...['Thread 1', 'Thread 2'].map((n, i) => text(88, 42 + i * 56, n, { anchor: 'end', size: 13, weight: 600 })),
  rect(104, 20, 60, 36, { fill: 'gold', op: 0.35, stroke: 'gold', r: 7 }), text(134, 43, 'lock', { size: 12, weight: 600 }),
  rect(168, 20, 150, 36, { fill: TH[0], op: 0.16, stroke: TH[0], r: 7 }), text(243, 43, 'read, change, write', { size: 12, weight: 600 }),
  rect(322, 20, 60, 36, { fill: 'gold', op: 0.35, stroke: 'gold', r: 7 }), text(352, 43, 'unlock', { size: 12, weight: 600 }),
  rect(180, 76, 202, 36, { fill: 'bg-2', stroke: 'muted', dash: '4 3', r: 7 }), text(281, 99, 'blocked: the lock is taken', { size: 12 }),
  rect(386, 76, 60, 36, { fill: 'gold', op: 0.35, stroke: 'gold', r: 7 }), text(416, 99, 'lock', { size: 12, weight: 600 }),
  rect(450, 76, 118, 36, { fill: TH[1], op: 0.16, stroke: TH[1], r: 7 }), text(509, 99, 'all three', { size: 12, weight: 600 }),
  rect(572, 76, 52, 36, { fill: 'gold', op: 0.35, stroke: 'gold', r: 7 }), text(598, 99, 'unlock', { size: 12, weight: 600 }),
  text(88, 157, 'likes', { anchor: 'end', size: 13, weight: 600 }),
  ...[[104, 210, '10'], [318, 250, '11'], [572, 52, '12']].map(([x, w, v]) => rect(x, 136, w, 32, { fill: 'paper', stroke: 'line', r: 6 }) + text(x + w / 2, 157, v, { weight: 600 })),
  arrow(104, 188, 624, 188), text(364, 208, 'time. The two groups of three steps can no longer mix.', { size: 12, fill: 'muted' }),
]);

export const syncWorkedEmpty = () => svg(640, 262, [
  grid(20, 12, [['Line', 'Who acts', 'Thread 1’s register', 'Thread 2’s register', 'Balance'], ['start', '', '', '', '100'], ...[1, 2, 3, 4, 5, 6].map((n) => [String(n), n === 1 || n > 4 ? 'Thread 1' : 'Thread 2', '', '', ''])],
    { colW: [60, 90, 175, 175, 100], rowH: 29, size: 14, hi: { '1,4': 'mark' } }),
]);

export const syncOrders = () => {
  const rows = [['No lock', WORKED], ['Only thread 1 uses the lock', { ...WORKED, guard: [true, false] }], ['Both use the lock', { ...WORKED, guard: [true, true] }], ['Both, but 2 may enter', { ...WORKED, guard: [true, true], permits: 2 }]]
    .map(([n, cfg]) => { const r = allOrders(cfg); return [n, String(r.total), String(r.total - r.wrong), String(r.wrong)]; });
  return svg(640, 172, [grid(20, 12, [['Setting', 'Possible orders', 'End at 20 (right)', 'Wrong'], ...rows], { colW: [230, 140, 150, 80], rowH: 29, size: 14, hi: { '3,3': 'mark' } })]);
};

export const syncSemaphore = () => svg(640, 220, [
  ...[[20, 'Starts at 1: works as a lock', 1], [335, 'Starts at 2: two may enter', 2]].flatMap(([x, t, n]) => [
    text(x + 142, 24, t, { weight: 600 }), rect(x + 100, 40, 185, 110, { fill: 'bg-2', stroke: 'ink-2', r: 12 }), text(x + 192, 142, 'inside', { size: 12, fill: 'muted' }),
    ...[0, 1].map((i) => (i < n ? person(x + (n === 1 ? 192 : 160 + i * 64), 66, { fill: TH[i] }) : person(x + 40, 66, { fill: TH[i] }))),
    n === 1 ? text(x + 40, 128, 'blocked', { size: 12, fill: 'ink-2' }) : text(x + 40, 100, 'nobody waits', { size: 12, fill: 'ink-2' }),
    text(x + 142, 176, 'permits left: 0', { size: 13 }),
    text(x + 142, 202, n === 1 ? 'the balance is safe' : 'good for 2 printers, not for 1 balance', { size: 12, fill: 'muted' }),
  ]),
]);

export const syncBuffer = () => svg(640, 200, [
  person(60, 60, { fill: TH[0], label: 'producer' }), person(580, 60, { fill: TH[1], label: 'consumer' }),
  arrow(90, 80, 186, 80, { label: 'puts' }), arrow(454, 80, 550, 80, { label: 'takes' }),
  ...[0, 1, 2, 3].map((i) => box(192 + i * 64, 50, 60, 60, { fill: i < 2 ? 'paper' : 'bg-2', label: i < 2 ? 'order' : '', r: 6 })),
  text(320, 36, 'shared list with 4 places', { size: 13, fill: 'muted' }),
  text(150, 160, 'full? wait until not full', { size: 13 }), text(490, 160, 'empty? wait until not empty', { size: 13 }),
  text(320, 186, 'each wakes the other after changing the list', { size: 12, fill: 'muted' }),
]);

export const syncDeposit = () => svg(640, 208, lanes(
  [[0, 0, 'read 100'], [1, 1, 'read 100'], [2, 0, '+ 40'], [3, 0, 'write 140'], [4, 1, '+ 20'], [5, 1, 'write 120']],
  ['100', '100', '100', '140', '140', '120'], { cols: 6, first: 'time. Both cash deposits were taken in. It should end at 160.', names: ['Deposit 40', 'Deposit 20'], shared: 'balance', bad: [5] }));

// ───────────────────────── Module 11: deadlock (threads = circles, resources = boxes)
/** Resource graph. T: {id:[x,y]}, R: {id:[x,y,copies]}, held: [[res,thread]], wants: [[thread,res]], bad: colour the arrows of a deadlock. */
const graph = ({ T, R, held = [], wants = [], bad = false }) => {
  const edge = (from, to, kind) => {
    const [x1, y1] = from.p, [x2, y2] = to.p, d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d;
    const off = (n) => (n.box ? Math.min(34 / (Math.abs(ux) || 1e-6), 24 / (Math.abs(uy) || 1e-6)) : 26) + 4;
    return arrow(x1 + ux * off(from), y1 + uy * off(from), x2 - ux * off(to), y2 - uy * off(to), { stroke: bad ? 'bad' : kind === 'wants' ? 'ink-2' : 'good', dash: kind === 'wants' ? '6 4' : '' });
  };
  const t = (id) => ({ p: T[id] }), r = (id) => ({ p: R[id], box: true });
  return [
    ...held.map(([a, b]) => edge(r(a), t(b), 'held')), ...wants.map(([a, b]) => edge(t(a), r(b), 'wants')),
    ...Object.entries(T).map(([id, [x, y]]) => circle(x, y, 26, { fill: 'part-think', label: id })),
    ...Object.entries(R).map(([id, [x, y, n = 1]]) => rect(x - 34, y - 24, 68, 48, { fill: 'paper', stroke: 'ink-2', r: 6 }) + text(x, y - 3, id, { weight: 600, size: id.length > 4 ? 13 : 14 }) + Array.from({ length: n }, (_, i) => dot(x + (i - (n - 1) / 2) * 16, y + 13, 4, 'ink')).join('')),
  ].join('');
};
const key = (x, y) => [
  arrow(x, y, x + 46, y, { stroke: 'good' }), text(x + 56, y + 5, 'box to circle: is held by', { anchor: 'start', size: 13 }),
  arrow(x, y + 28, x + 46, y + 28, { dash: '6 4' }), text(x + 56, y + 33, 'circle to box: is waiting for', { anchor: 'start', size: 13 }),
].join('');

export const deadlockLine = () => svg(640, 210, [
  graph({ T: { T1: [230, 60], T2: [530, 60] }, R: { A: [80, 60], B: [380, 60] }, held: [['A', 'T1'], ['B', 'T2']], wants: [['T1', 'B']] }),
  text(155, 40, 'held by', { size: 12, fill: 'muted' }), text(305, 40, 'waits for', { size: 12, fill: 'muted' }), text(455, 40, 'held by', { size: 12, fill: 'muted' }),
  text(530, 112, 'can still move', { size: 13, weight: 600 }), key(80, 150),
]);

export const deadlockCircle = () => svg(640, 300, [
  graph({ T: { T1: [90, 150], T2: [370, 150], T3: [560, 60] }, R: { A: [230, 45], B: [230, 255], Printer: [560, 200] }, held: [['A', 'T1'], ['B', 'T2']], wants: [['T1', 'B'], ['T2', 'A']], bad: true }),
  graph({ T: { T3: [560, 60] }, R: { Printer: [560, 200] }, held: [['Printer', 'T3']] }),
  text(230, 155, 'nobody here can move', { size: 13, weight: 600 }), text(560, 250, 'T3 carries on', { size: 13, weight: 600 }),
]);

const car = (x, y, dir, tok, id) => {
  const flat = dir === 'e' || dir === 'w', w = flat ? 62 : 38, h = flat ? 38 : 62;
  const [dx, dy] = { e: [1, 0], w: [-1, 0], n: [0, -1], s: [0, 1] }[dir];
  return rect(x - w / 2, y - h / 2, w, h, { fill: tok, r: 9 }) + text(x, y + 5, id, { fill: 'accent-ink', weight: 700 }) + arrow(x + dx * 34, y + dy * 34, x + dx * 62, y + dy * 62);
};
export const deadlockJunction = () => svg(340, 300, [
  rect(0, 60, 340, 180, { fill: 'bg-2', r: 0 }), rect(80, 0, 180, 300, { fill: 'bg-2', r: 0 }),
  ...[[80, 60], [170, 60], [80, 150], [170, 150]].map(([x, y]) => rect(x, y, 90, 90, { fill: 'surface', op: 0.4, stroke: 'muted', dash: '4 4', r: 0 })),
  car(118, 105, 's', 'part-think', '1'), car(125, 200, 'e', 'part-find', '2'), car(222, 195, 'n', 'part-test', '3'), car(215, 100, 'w', 'part-share', '4'),
]);

export const deadlockConditions = () => svg(640, 200, [
  grid(12, 12, [['Condition', 'At the junction', 'With locks', 'One way to break it'],
    ['Mutual exclusion', 'one car per square', 'one thread per lock', 'share read-only data'],
    ['Hold and wait', 'stand and wait', 'keep A, ask for B', 'take all or none'],
    ['No preemption', 'no tow truck', 'no taking by force', 'undo one and retry'],
    ['Circular wait', '1 → 2 → 3 → 4 → 1', 'T1 → T2 → T1', 'one lock order for all']],
  { colW: [138, 150, 150, 178], rowH: 33, size: 13, hi: { '4,3': 'mark' } }),
]);

export const deadlockWorkedEmpty = () => svg(640, 340, [
  graph({ T: { T1: [90, 135], T2: [370, 135], T3: [560, 50] }, R: { A: [230, 40], B: [230, 230], Printer: [560, 185] } }), key(80, 288),
]);

export const deadlockCopies = () => svg(640, 300, [
  graph({ T: { T1: [110, 150], T3: [390, 150], T2: [470, 45], T4: [470, 255] }, R: { R1: [250, 45, 2], R2: [250, 255, 2] }, held: [['R2', 'T1'], ['R1', 'T3'], ['R1', 'T2'], ['R2', 'T4']], wants: [['T1', 'R1'], ['T3', 'R2']] }),
  text(508, 41, 'not waiting:', { anchor: 'start', size: 13 }), text(508, 59, 'can finish', { anchor: 'start', size: 13, weight: 600 }),
  text(508, 251, 'not waiting:', { anchor: 'start', size: 13 }), text(508, 269, 'can finish', { anchor: 'start', size: 13, weight: 600 }),
  text(250, 155, 'a circle', { size: 13, fill: 'muted' }),
]);

export const deadlockOrder = () => svg(640, 230, [
  text(30, 28, 'Agreed order: A first, then B', { anchor: 'start', weight: 600 }),
  graph({ T: { T1: [230, 90], T2: [80, 180] }, R: { A: [80, 90], B: [380, 90] }, held: [['A', 'T1'], ['B', 'T1']], wants: [['T2', 'A']] }),
  text(270, 146, 'T1 holds both, so it can finish', { anchor: 'start', size: 13 }),
  text(120, 178, 'T2 waits for A and holds nothing.', { anchor: 'start', size: 13 }), text(120, 197, 'Nobody can be waiting for T2.', { anchor: 'start', size: 13 }),
]);

export const deadlockBanker = () => svg(640, 236, [
  text(20, 22, 'The banker has 10 in total. 7 are lent, 3 are in hand.', { anchor: 'start', weight: 600 }),
  grid(20, 34, [['Customer', 'Has', 'May need up to', 'Still needs'], ['P', '3', '9', '6'], ['Q', '2', '4', '2'], ['R', '2', '7', '5']], { colW: [120, 90, 180, 150], rowH: 29, size: 14 }),
  text(20, 178, 'Safe: Q finishes (3 + 2 = 5 in hand), then R (5 + 2 = 7), then P.', { anchor: 'start', size: 14 }),
  text(20, 204, 'Lend 1 more to P: 2 in hand. Q finishes (4 in hand), but P and R may each need 5.', { anchor: 'start', size: 14 }),
  text(20, 226, 'That would be unsafe, so P must wait for now.', { anchor: 'start', size: 14, weight: 600 }),
]);

export const deadlockStrategies = () => svg(640, 172, [
  grid(12, 12, [['Way', 'Idea', 'Price'],
    ['Prevention', 'make one of the four conditions impossible', 'every thread must obey the rule'],
    ['Avoidance', 'grant only what keeps the state safe', 'largest needs must be known'],
    ['Detection', 'find the circle, then undo one victim', 'work is lost and repeated'],
    ['Ignoring it', 'restart if it ever happens', 'somebody has to notice']],
  { colW: [104, 292, 220], rowH: 29, size: 13 }),
]);
