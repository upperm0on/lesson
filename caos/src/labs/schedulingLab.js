// Lab 9: the scheduler's chart. Same jobs, different rule, slice and switch cost.
// Every number comes from sim/m9.js; the chart has a real minute axis and one lane per job.
import { createSvgStage, ease } from '../core/stage2d.js';
import { missionList, svgTable } from '../core/chart2d.js';
import { fmt } from '../ui/format.js';
import { schedule, CLINIC, LATE_ARRIVALS } from '../sim/m9.js';

const HUE = { A: 'part-think', B: 'part-find', C: 'part-listen' };
const RULES = { fcfs: 'First-come, first-served', sjf: 'Shortest job first', srtf: 'Shortest remaining time first', rr: 'Round robin', priority: 'Priority', 'priority-preemptive': 'Priority, can interrupt' };
const ALL = Object.keys(RULES);
const n2 = (n) => String(+n.toFixed(2));
const near = (a, b) => Math.abs(a - b) < 0.005;
const STAGES = [
  { id: 'wait', start: { algo: 'fcfs', quantum: 1, cost: 0, late: false }, rules: ['fcfs', 'sjf', 'srtf'], show: [],
    say: 'This is the worked example. The pale bars are waiting. **B waits 8 and C waits 12** behind A. Choose another rule.',
    ok: (r) => near(r.average.waiting, 2), win: 'Average wait **2**. Short jobs went first, so the long one delayed nobody. A now waits 5 instead of 0: that is who pays.' },
  { id: 'resp', start: { algo: 'sjf', quantum: 1, cost: 0, late: false }, rules: ['fcfs', 'sjf', 'rr'], show: ['slice'],
    say: 'Shortest-first gives an average **response** of 2. Someone at a screen wants a first reaction sooner. Find a rule that brings it to 1.',
    ok: (r) => near(r.average.response, 1), win: 'Average response **1**: everybody was seen by minute 2. But the average wait is **4**, worse than shortest-first’s 2, because A and B keep interrupting each other.' },
  { id: 'cost', start: { algo: 'rr', quantum: 1, cost: 1, late: false }, rules: ['rr'], show: ['slice', 'cost'],
    say: 'Now each switch costs 1 minute (dark blocks). With slice 1 there are 9 switches: 9 minutes lost, and the average wait is **10.33**. Try other slices.',
    ok: (r) => near(r.average.waiting, 7.67) },
  { id: 'late', start: { algo: 'sjf', quantum: 1, cost: 0, late: true }, rules: ALL, show: ['slice', 'late'],
    say: 'B now arrives at 1 and C at 2 (the small triangles). Shortest job first cannot interrupt A, so the average wait is **4.67**. Predict before you try.',
    ok: (r, o) => near(r.average.waiting, 2) && r.average.response === 0 && o.algo === 'srtf' },
];

export function mount({ canvas, controls }, ctx) {
  const W = 760, S = createSvgStage(canvas, { width: W, height: 690 });
  const col = (t) => S.color(t);
  const T = (g, x, y, text, { size = 15, fill = 'ink-2', weight = 400, anchor = 'start' } = {}) =>
    S.el('text', { x, y, 'text-anchor': anchor, style: `font-size:${size}px;fill:${col(fill)};font-weight:${weight}`, text }, g);
  const R = (g, x, y, w, h, { fill = 'surface', op = 1, stroke = 'none', r = 5, dash } = {}) =>
    S.el('rect', { x, y, width: w, height: h, rx: r, style: `fill:${col(fill)};fill-opacity:${op};stroke:${stroke === 'none' ? 'none' : col(stroke)};stroke-width:1.5${dash ? `;stroke-dasharray:${dash}` : ''}` }, g);
  const clip = S.el('clipPath', { id: 'schedClip' }, S.el('defs'));
  const clipRect = S.el('rect', { x: 0, y: 0, width: W, height: 690 }, clip);
  const base = S.group(), bars = S.group(); bars.setAttribute('clip-path', 'url(#schedClip)');

  let si = 0, o, guess = null, runs = [], token = 0;

  function draw(animate = true) {
    S.clear(base); S.clear(bars);
    const jobs = o.late ? LATE_ARRIVALS : CLINIC;
    const res = schedule(jobs, { algo: o.algo, quantum: o.quantum, switchCost: o.cost });
    const to = res.total <= 13 ? 13 : 22, x0 = 104, x1 = 740, X = S.scale([0, to], [x0, x1]);
    const title = RULES[o.algo] + (o.algo === 'rr' ? `, slice ${o.quantum}` : '');
    T(base, 14, 26, title, { size: 17, weight: 600, fill: 'ink' });
    T(base, 14, 48, `${o.late ? 'Arrivals at 0, 1 and 2' : 'All three arrive at 0, in the order A, B, C'} · ${o.cost ? 'each switch costs 1 minute' : 'switching is free'}`, { fill: 'muted' });
    // axis + lanes
    const top = 70, lane = 56, y0 = top + 4 * lane;
    for (let t = 0; t <= to; t++) {
      S.el('line', { x1: X(t), x2: X(t), y1: top, y2: y0 + 5, style: `stroke:${col('line')};stroke-width:1` }, base);
      T(base, X(t), y0 + 22, String(t), { anchor: 'middle', fill: 'muted' });
    }
    S.el('line', { x1: x0, x2: x1, y1: y0, y2: y0, style: `stroke:${col('ink-2')};stroke-width:1.5` }, base);
    T(base, (x0 + x1) / 2, y0 + 44, 'time in minutes', { anchor: 'middle', weight: 600 });
    T(base, 14, top + 32, 'CPU', { size: 15, weight: 600, fill: 'ink' });
    res.gantt.forEach((g) => {
      const w = X(g.end) - X(g.start);
      if (g.kind === 'run') { R(bars, X(g.start), top + 8, w, 36, { fill: HUE[g.id], op: 0.3, stroke: HUE[g.id] }); T(bars, X(g.start) + w / 2, top + 32, g.id, { anchor: 'middle', weight: 600, fill: 'ink' }); }
      else if (g.kind === 'switch') R(bars, X(g.start), top + 8, w, 36, { fill: 'ink-2', op: 0.8, r: 2 });
    });
    res.rows.forEach((r, i) => {
      const y = top + (i + 1) * lane;
      T(base, 14, y + 22, `Job ${r.id}`, { size: 15, weight: 600, fill: 'ink' });
      T(base, 14, y + 40, `needs ${r.burst}`, { fill: 'muted' });
      R(bars, X(r.arrival), y + 14, X(r.end) - X(r.arrival), 22, { fill: HUE[r.id], op: 0.08, stroke: HUE[r.id], dash: '3 3' });
      res.gantt.filter((g) => g.id === r.id).forEach((g) => R(bars, X(g.start), y + 8, X(g.end) - X(g.start), 34, { fill: HUE[r.id], op: 0.75 }));
      const a = X(r.arrival);
      S.el('path', { d: `M${a - 6},${y + 2} L${a + 6},${y + 2} L${a},${y + 11} z`, style: `fill:${col('ink')}` }, base);
    });
    // legend
    const ly = y0 + 62;
    S.el('path', { d: `M14,${ly + 2} l12,0 l-6,9 z`, style: `fill:${col('ink')}` }, base); T(base, 32, ly + 12, 'arrives');
    R(base, 104, ly, 26, 14, { fill: 'part-think', op: 0.75, r: 3 }); T(base, 138, ly + 12, 'has the CPU');
    R(base, 244, ly, 26, 14, { fill: 'part-think', op: 0.08, stroke: 'part-think', dash: '3 3', r: 3 }); T(base, 278, ly + 12, 'waiting');
    R(base, 354, ly, 26, 14, { fill: 'ink-2', op: 0.8, r: 2 }); T(base, 388, ly + 12, 'CPU busy switching');
    // per-job sums
    const ty = ly + 36, cell = { rowH: 30, size: 15 };
    svgTable(S, base, 14, ty, [['Job', 'End − arrival − own time', 'Waiting', 'Response'],
      ...res.rows.map((r) => [r.id, `${r.end} − ${r.arrival} − ${r.burst}`, String(r.waiting), String(r.response)]),
      ['Avg', `(${res.rows.map((r) => r.waiting).join(' + ')}) ÷ 3`, n2(res.average.waiting), n2(res.average.response)]],
    { colW: [48, 194, 70, 82], ...cell, cellStyle: (r) => (r === 4 ? { fill: 'mark', ink: 'ink' } : {}) });
    // earlier tries on the same jobs and cost
    const id = `${o.algo}|${o.algo === 'rr' ? o.quantum : ''}`;
    const row = { id, name: o.algo === 'rr' ? `RR, slice ${o.quantum}` : { fcfs: 'First-come', sjf: 'Shortest first', srtf: 'Shortest left', priority: 'Priority', 'priority-preemptive': 'Priority, int.' }[o.algo], w: n2(res.average.waiting), r: n2(res.average.response), t: res.total };
    runs = [...runs.filter((x) => x.id !== id), row].slice(-5);
    svgTable(S, base, 414, ty, [['Your tries', 'Wait', 'Resp.', 'Ends at'], ...runs.map((x) => [x.name, x.w, x.r, String(x.t)])],
      { colW: [122, 62, 62, 80], ...cell, cellStyle: (r) => (runs[r - 1]?.id === id ? { fill: 'mark', ink: 'ink' } : {}) });

    if (animate) { const mine = ++token; S.tween(700, (k) => { if (mine === token) clipRect.setAttribute('width', x0 + (W - x0) * k); }, ease.inOut); }
    return res;
  }

  controls.innerHTML = `
    <ul class="missions" id="ms"></ul>
    <div class="ctl-group" id="guessBox" hidden><p class="small"><b>Predict:</b> which rule gives an average wait of 2 and a response of 0 here?</p>
      <div class="toggle-row">${[['fcfs', 'First-come'], ['srtf', 'Shortest remaining time first'], ['priority-preemptive', 'Priority, can interrupt']].map(([k, l]) => `<button class="chip-opt" data-guess="${k}" aria-pressed="false">${l}</button>`).join('')}</div></div>
    <div class="ctl-group"><p class="small"><b>Rule</b></p><div class="toggle-row" id="rules"></div></div>
    <label class="slider" id="sliceBox"><span>Time slice <small>(round robin only)</small></span><input type="range" id="slice" min="1" max="8" step="1"><output id="sliceOut"></output></label>
    <div class="toggle-row" id="costBox"><button class="chip-opt" data-cost="0">Switching free</button><button class="chip-opt" data-cost="1">Switch costs 1</button></div>
    <div class="toggle-row" id="lateBox"><button class="chip-opt" data-late="0">All at 0</button><button class="chip-opt" data-late="1">Late arrivals</button></div>
    <div class="readout" id="read" aria-live="polite"></div>
    <div class="toggle-row"><button class="btn primary" id="next" hidden>Next mission</button><button class="btn chip" id="reset">Reset</button></div>
    <p class="muted small">Priorities: B is most urgent (1), then C (2), then A (3). On a tie the running job stays, then the earlier arrival. A job arriving as a slice ends joins the line first.</p>
    <p class="muted small">Simplified: lengths are known in advance, no job stops for a file, and there is one CPU. A real switch takes microseconds; here it is enlarged so that you can see it.</p>`;
  const $ = (s) => controls.querySelector(s);
  const say = (h) => { $('#read').innerHTML = fmt(h); };
  const ms = missionList($('#ms'), [
    { id: 'wait', text: 'Bring the average **wait** down to **2**.' },
    { id: 'resp', text: 'Bring the average **response** down to **1**.' },
    { id: 'cost', text: 'Switches cost 1: find a slice with average wait **7.67**.' },
    { id: 'late', text: 'Late arrivals: reach wait **2** and response **0**.' },
  ], () => ctx.complete('You can choose a schedule and say who pays for it.'));

  function sync() {
    const st = STAGES[si], free = ms.count === STAGES.length, locked = st.id === 'late' && guess == null && !free;
    const list = free ? ALL : st.rules, had = document.activeElement?.dataset?.algo;
    $('#rules').innerHTML = ALL.filter((r) => list.includes(r)).map((r) => `<button class="chip-opt" data-algo="${r}" aria-pressed="${r === o.algo}" ${locked ? 'disabled' : ''}>${RULES[r]}</button>`).join('');
    if (had) $(`[data-algo="${had}"]`)?.focus();
    $('#sliceBox').hidden = !((free || st.show.includes('slice')) && o.algo === 'rr');
    $('#slice').value = o.quantum; $('#sliceOut').textContent = o.quantum;
    $('#costBox').hidden = !free; $('#lateBox').hidden = !free;
    controls.querySelectorAll('[data-cost]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.cost === o.cost)));
    controls.querySelectorAll('[data-late]').forEach((b) => b.setAttribute('aria-pressed', String(!!+b.dataset.late === o.late)));
    $('#guessBox').hidden = st.id !== 'late';
    controls.querySelectorAll('[data-guess]').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.guess === guess)); b.disabled = guess != null; });
    $('#next').hidden = !(ms.has(st.id) && si < STAGES.length - 1);
  }

  /** One sentence on why these numbers came out. */
  function explain(r) {
    const a = r.average, w = n2(a.waiting), p = n2(a.response), last = r.rows.reduce((m, x) => (x.waiting > m.waiting ? x : m));
    const lost = r.switchTime ? ` ${r.switches} switches used **${r.switchTime} minutes**.` : '';
    if (o.algo === 'fcfs') return `Average wait **${w}**. Everyone behind A waits for all of A’s 8 minutes.${lost}`;
    if (o.algo === 'sjf') return `Average wait **${w}**, response **${p}**.${o.late ? ' A was alone at minute 0, so it started, and this rule never interrupts.' : ' C holds the others up for only 1 minute, B for 4.'}${lost}`;
    if (o.algo === 'srtf') return `Average wait **${w}**, response **${p}**.${o.late ? ' Each newcomer needed less than what was left of the running job, so it took over at once.' : ' With everybody here at 0, nobody shorter ever turns up, so it matches shortest job first.'}${lost}`;
    if (o.algo === 'rr') {
      if (o.quantum === 8) return `Slice 8 is as long as the longest job, so nobody is interrupted. This is plain **first-come, first-served**: wait **${w}**, response **${p}**.${lost}`;
      return `Slice ${o.quantum}: average wait **${w}**, response **${p}**.${lost || ` Job ${last.id} waited longest, ${last.waiting} minutes, because others took turns in between.`}`;
    }
    return `Average wait **${w}**, response **${p}**. B is most urgent, then C, then A${o.algo === 'priority' && o.late ? ', but A had already started and is not interrupted' : ''}. Urgency ignores length.${lost}`;
  }
  function run(first) {
    const st = STAGES[si], r = draw(); let msg = first ? st.say : explain(r);
    if (!first && !ms.has(st.id) && st.ok(r, o)) {
      if (st.id === 'cost') msg = o.quantum === 8
        ? 'Average wait **7.67** with slice 8. But look: nobody is interrupted, so this is first-come, first-served, with a response of 7.67. **Slice 4** gives the same wait and a response of 5. Try it.'
        : 'Average wait **7.67** with slice 4: only 3 switches, 3 minutes lost. Slice 8 gives the same average, but it is first-come in disguise, with a response of 7.67 against **5** here.';
      else if (st.id === 'late') msg = `${guess === 'srtf' ? '**You predicted it.**' : '**It was shortest remaining time first.**'} B needed 4 when A had 7 left, and C needed 1 when B had 3 left. Each newcomer took over at once, so waiting is **2** and response **0**. All controls are open now: explore.`;
      else msg = st.win;
      ms.done(st.id);
    }
    say(msg); sync();
  }
  function load(i) { si = i; o = { ...STAGES[i].start }; guess = null; runs = []; run(true); }

  S.on(controls, 'click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.algo) { o.algo = d.algo; run(); }
    else if (d.cost) { o.cost = +d.cost; runs = []; run(); }
    else if (d.late) { o.late = !!+d.late; runs = []; run(); }
    else if (d.guess) { guess = d.guess; sync(); say('Noted. Now choose rules and see.'); }
    else if (b.id === 'next') load(si + 1);
    else if (b.id === 'reset') load(si);
  });
  S.on($('#slice'), 'input', (e) => { const q = +e.target.value; if (q !== o.quantum) { o.quantum = q; run(); } });
  load(0);
  return S;
}
