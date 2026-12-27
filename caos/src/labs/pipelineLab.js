// Lab 5: the pipeline chart (one column per cycle), then Amdahl's law for the last mission.
// The model is src/sim/m5.js. Missions: worked example, chain with forwarding, reorder to remove stalls, cores.
import { createSvgStage, reducedMotion } from '../core/stage2d.js';
import { axes, missionList } from '../core/chart2d.js';
import { fmt } from '../ui/format.js';
import { PROGRAMS, pipeline, safeOrder, amdahl, amdahlLimit } from '../sim/m5.js';

const TOK = { IF: 'part-share', ID: 'part-think', EX: 'part-find', MEM: 'part-listen', WB: 'part-test' };
const M = [
  { id: 'overlap', text: '**1.** Run the worked example to the end. How many cycles, against 20 one by one?', program: 'independent',
    say: 'Four instructions that do not need each other. Press **Next cycle** and watch a new one enter each time.' },
  { id: 'forward', text: '**2.** In this chain, every instruction needs the one before. Turn **forwarding** on, then click the wait that **stays**.', program: 'chain',
    say: 'Each instruction uses the result of the one above, so without forwarding there are **6 stalls**, and 4 instructions take **14 cycles**. First, a prediction: how many stalls will forwarding remove?' },
  { id: 'reorder', text: '**3.** Forwarding is on, and 2 stalls are left. **Reorder** the instructions until none is left.', program: 'twoSums',
    say: 'This program works out `a = b + e` and then `c = b + f`. Both waits come from a LOAD followed at once by an ADD that needs it. What could go in between? Use the arrows to move an instruction.' },
  { id: 'cores', text: '**4.** 80% of a job can be shared. Find the **fewest cores** that make it 4× faster. Then try to reach 5×.', program: null,
    say: 'Start from the worked example: 4 cores give 2.5×. The orange part cannot be shared. Move the slider and find the first number of cores that reaches 4×.' },
];
/** Two decimals, cut off rather than rounded up, so 4.99998 never reads as 5. */
const sp = (v) => { const r = Math.round(v * 1e9) / 1e9; return Number.isInteger(r) ? String(r) : (Math.floor(r * 100 + 1e-6) / 100).toFixed(2); };

export function mount({ canvas, controls }, ctx) {
  const S = createSvgStage(canvas, { width: 640, height: 480 });
  canvas.style.gridTemplateRows = 'auto minmax(0, 1fr)';
  const read = document.createElement('div');
  read.className = 'readout'; read.id = 'pipeRead'; read.setAttribute('aria-live', 'polite'); read.style.cssText = 'width:100%;min-height:4.4em';
  canvas.prepend(read);
  const say = (h) => { read.innerHTML = fmt(h); };
  const col = (t) => S.color(t);
  const g = S.group();
  const start = ctx.data?.parallel ?? 0.8;
  let mi = 0, fwd = false, order = [], shown = 1, guessed = false, share = start, cores = 4, four = false, timer = null;

  const T = (x, y, s, { size = 14, fill = 'ink', weight = 400, anchor = 'start', parent = g } = {}) => S.el('text', { x, y, 'text-anchor': anchor, style: `font-size:${size}px;fill:${col(fill)};font-weight:${weight}`, text: s }, parent);
  const R = (x, y, w, h, { fill = 'surface', stroke = 'line', op = 1, r = 5, dash = '' } = {}) => S.el('rect', { x, y, width: w, height: h, rx: r, style: `fill:${col(fill)};fill-opacity:${op};stroke:${stroke === 'none' ? 'none' : col(stroke)};stroke-width:1.4${dash ? `;stroke-dasharray:${dash}` : ''}` }, g);

  const source = () => PROGRAMS[M[mi].program];
  const program = () => order.map((i) => source()[i]);
  const result = () => pipeline(program(), { forwarding: fwd });

  // ── the chart
  function drawChart() {
    const r = result(), n = r.rows.length, N = Math.max(r.cycles, mi === 0 ? 8 : mi === 1 ? 14 : 13);
    const X = 116, cw = Math.min(52, (636 - X) / N), rh = 33, Y = 48;
    T(2, 18, `Forwarding ${fwd ? 'on' : 'off'}`, { size: 15, weight: 600 }); T(X + 40, 18, 'cycle', { size: 13, fill: 'muted' });
    for (let c = 1; c <= N; c++) T(X + (c - 0.5) * cw, 40, String(c), { size: 13, anchor: 'middle', fill: c === shown && shown < r.cycles ? 'ink' : 'muted', weight: c === shown ? 600 : 400 });
    r.rows.forEach((row, i) => {
      const y = Y + i * rh;
      T(2, y + 19, row.ins.text, { size: 13, weight: 600 });
      S.el('line', { x1: 2, x2: X + N * cw, y1: y + rh - 2, y2: y + rh - 2, style: `stroke:${col('line')};stroke-width:1` }, g);
      r.grid[i].forEach((s, k) => {
        if (!s || k + 1 > shown) return;
        const x = X + k * cw, wait = s === 'id*', held = s === 'if*';
        const b = R(x + 1, y, cw - 2, rh - 7, wait ? { fill: 'hot', op: 0.14, stroke: 'hot', dash: '4 3' } : held ? { fill: 'bg-2', stroke: 'line', dash: '4 3' } : { fill: TOK[s], op: 0.24, stroke: TOK[s] });
        T(x + cw / 2, y + 18, wait ? (cw < 34 ? '…' : 'wait') : held ? (cw < 34 ? '' : 'held') : cw < 34 && s === 'MEM' ? 'M' : s, { size: 13, weight: held ? 400 : 600, anchor: 'middle', fill: held ? 'muted' : 'ink' }).style.pointerEvents = 'none';
        if (wait && mi === 1 && fwd) { b.setAttribute('data-stall', i); b.setAttribute('role', 'button'); b.setAttribute('aria-label', `The wait in cycle ${k + 1}`); b.classList.add('pickable'); b.setAttribute('tabindex', '0'); b.onclick = foundStall; b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); foundStall(); } }; }
      });
    });
    // totals
    const y0 = Y + n * rh + 12, full = shown >= r.cycles, u = 520 / r.oneByOne, w = Math.min(shown, r.cycles) * u;
    T(2, y0 + 16, 'One by one', { size: 13 }); R(X, y0, r.oneByOne * u, 21, { fill: 'muted', op: 0.2, stroke: 'none' }); T(X + 8, y0 + 15, `${r.oneByOne} cycles`, { size: 13, weight: 600 });
    T(2, y0 + 43, 'Overlapped', { size: 13 }); R(X, y0 + 27, w, 21, { fill: 'part-find', op: 0.28, stroke: 'none' });
    T(X + w + 8, y0 + 42, full ? `${r.cycles} cycles = 5 + ${n - 1} + ${r.stalls} stall${r.stalls === 1 ? '' : 's'}` : `cycle ${shown}`, { size: 13, weight: 600 });
    // the rule in force
    const y1 = Math.max(y0 + 64, 300);
    R(2, y1, 636, 70, { fill: 'bg-2', stroke: 'none', r: 10 });
    T(14, y1 + 21, fwd ? 'Rule with forwarding' : 'Rule without forwarding: 2 stall cycles', { size: 14, weight: 600 });
    T(14, y1 + 41, fwd ? 'An arithmetic result goes straight to the next instruction’s EX: no wait.' : 'A register is written in the first half of a cycle and read in the second half,', { size: 13, fill: 'ink-2' });
    T(14, y1 + 59, fwd ? 'A loaded value arrives after MEM. If the very next instruction needs it, 1 stall stays.' : 'so a result needed by the very next instruction costs 2 stall cycles.', { size: 13, fill: 'ink-2' });
    T(2, y1 + 92, 'IF fetch · ID decode, read registers · EX arithmetic · MEM memory · WB write register', { size: 13, fill: 'ink-2' });
    if (cw < 34) T(2, y1 + 112, 'M = MEM   … = waiting   empty dashed box = held in fetch', { size: 13, fill: 'ink-2' });
  }

  // ── speedup against cores
  function drawCores() {
    const lim = amdahlLimit(share), s = amdahl(share, cores), top = Math.max(2, Math.ceil(sp(Math.min(lim, 14)) * 1 + 1)), max = 32;
    T(2, 16, `Speedup when ${Math.round(share * 100)}% of the job can be shared`, { size: 15, weight: 600 });
    const a = axes(S, g, { x0: 62, y0: 258, x1: 630, y1: 34, xDomain: [0, max], yDomain: [0, top], xTicks: 8, yTicks: top, xLabel: 'cores', yLabel: 'times faster' });
    if (lim <= top) {
      S.el('line', { x1: 62, x2: 630, y1: a.y(lim), y2: a.y(lim), style: `stroke:${col('hot')};stroke-width:2;stroke-dasharray:6 5` }, g);
      T(70, a.y(lim) - 8, `ceiling: ${sp(lim)}×, never reached`, { size: 13, weight: 600 });
    }
    let d = ''; for (let n = 1; n <= max; n += 0.25) d += `${d ? 'L' : 'M'}${a.x(n)},${a.y(Math.min(top, amdahl(share, n)))}`;
    S.el('path', { d, style: `fill:none;stroke:${col('part-find')};stroke-width:3` }, g);
    const cx = a.x(Math.min(cores, max)), cy = a.y(Math.min(top, s));
    S.el('circle', { cx, cy, r: 8, style: `fill:${col('accent')};stroke:${col('surface')};stroke-width:2` }, g);
    const left = cx > 470;
    T(cx + (left ? 0 : 12), cores > max ? cy - 14 : cy + 28, `${cores.toLocaleString('en-GB')} core${cores === 1 ? '' : 's'}: ${cores > max ? s.toFixed(5) : sp(s)}×`, { size: 14, weight: 600, anchor: left ? 'end' : 'start' });
    // the job as a bar
    const u = 4.4, X = 116, serial = (1 - share) * 100, par = share * 100 / cores, tot = serial + par;
    const bar = (y, lab, p, t) => { T(2, y + 18, lab, { size: 13 }); R(X, y, serial * u, 27, { fill: 'hot', op: 0.3, stroke: 'hot', r: 3 }); if (p * u > 0.5) R(X + serial * u, y, p * u, 27, { fill: 'part-find', op: 0.25, stroke: 'part-find', r: 3 }); T(X + (serial + p) * u + 8, y + 18, t, { size: 13, weight: 600 }); };
    bar(318, '1 core', share * 100, '100 s'); bar(352, `${cores.toLocaleString('en-GB')} core${cores === 1 ? '' : 's'}`, par, `${cores > max ? tot.toFixed(5) : sp(tot)} s`);
    R(X, 392, 14, 14, { fill: 'hot', op: 0.3, stroke: 'hot', r: 2 }); T(X + 20, 404, 'only one core can do this', { size: 13 }); R(X + 210, 392, 14, 14, { fill: 'part-find', op: 0.25, stroke: 'part-find', r: 2 }); T(X + 230, 404, 'shared among the cores', { size: 13 });
    T(2, 436, 'Model: the shared part divides perfectly, and sharing it costs nothing.', { size: 13, fill: 'ink-2' });
    T(2, 455, 'Real programs do a little worse.', { size: 13, fill: 'ink-2' });
  }
  const draw = () => { S.clear(g); if (mi === 3) drawCores(); else drawChart(); };

  // ── controls
  controls.innerHTML = `
    <div class="seg" role="group" aria-label="Mission">${M.map((m, i) => `<button data-m="${i}" aria-pressed="false">${i + 1}</button>`).join('')}</div>
    <p id="mText" style="font-weight:600;line-height:1.45"></p>
    <div class="toggle-row" id="cycRow"><button class="btn primary" id="cyc">Next cycle</button><button class="btn chip" id="play">Play to the end</button></div>
    <div class="ctl-group" id="guess"><span class="small"><b>With forwarding on, how many of the 6 stalls go?</b></span><div class="toggle-row">
      <button class="btn chip" data-guess="3">3 of them</button><button class="btn chip" data-guess="5">5 of them</button><button class="btn chip" data-guess="6">all 6</button></div></div>
    <button class="btn" id="fwd" aria-pressed="false">Turn forwarding on</button>
    <div class="ctl-group" id="list"></div>
    <div class="ctl-group" id="coreBox">
      <label class="slider"><span>Cores</span><input type="range" id="cores" min="1" max="32" value="4"><output id="coresOut">4</output></label>
      <label class="slider" id="shareBox"><span>Share of the job that can be shared</span><input type="range" id="share" min="0" max="95" step="5" value="${start * 100}"><output id="shareOut"></output></label>
      <button class="btn" id="few">This is the fewest for 4×</button>
      <div class="ctl-group" id="five"><div class="toggle-row"><button class="btn chip" data-cores="1000">1,000 cores</button><button class="btn chip" data-cores="1000000">1,000,000 cores</button></div>
        <span class="small"><b>Can any number of cores reach 5×?</b></span><div class="toggle-row"><button class="btn chip" data-five="yes">Yes, with enough</button><button class="btn chip" data-five="no">No, never</button></div></div>
    </div>
    <button class="btn chip" id="reset">Reset this mission</button>
    <button class="btn primary" id="next" hidden>Next mission →</button>
    <ul class="missions" id="ms"></ul>
    <p class="muted small">Real CPUs start several instructions per cycle and reorder them in hardware. They also have branches, and memory that is sometimes slow.</p>`;
  const $ = (s) => controls.querySelector(s);
  const show = (s, on) => { $(s).style.display = on ? '' : 'none'; };
  const ms = missionList($('#ms'), M, () => ctx.complete('You can count cycles, and you know where more cores stop helping.'));

  function sync() {
    const done = ms.has(M[mi].id), busy = !!timer;
    $('#mText').innerHTML = fmt(M[mi].text);
    controls.querySelectorAll('[data-m]').forEach((b, i) => { b.setAttribute('aria-pressed', String(i === mi)); b.disabled = busy || (i > 0 && !ms.has(M[i - 1].id)); });
    show('#cycRow', mi === 0); show('#guess', mi === 1 && !guessed); show('#fwd', (mi === 1 && guessed) || (mi === 2 && done)); show('#list', mi === 2); show('#coreBox', mi === 3);
    show('#shareBox', mi === 3 && done); show('#few', mi === 3 && !four); show('#five', mi === 3 && four);
    $('#fwd').textContent = fwd ? 'Turn forwarding off' : 'Turn forwarding on'; $('#fwd').setAttribute('aria-pressed', String(fwd));
    if (mi < 3) { const end = shown >= result().cycles; $('#cyc').disabled = busy || end; $('#play').disabled = busy || end; }
    $('#reset').disabled = busy; $('#next').hidden = !(done && mi < M.length - 1); $('#next').disabled = busy;
    $('#coresOut').textContent = cores.toLocaleString('en-GB'); $('#cores').value = Math.min(cores, 32); $('#shareOut').textContent = `${Math.round(share * 100)}%`; $('#share').value = Math.round(share * 100);
    if (mi === 2) {
      const src = source();
      $('#list').innerHTML = order.map((o, p) => `<div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:6px"><span style="font-size:14px"><b>${src[o].text}</b></span><span class="row" style="gap:4px;flex-wrap:nowrap">
        <button class="btn sm" data-up="${p}" aria-label="Move ${src[o].text} up" ${p === 0 ? 'disabled' : ''}>▲</button><button class="btn sm" data-down="${p}" aria-label="Move ${src[o].text} down" ${p === order.length - 1 ? 'disabled' : ''}>▼</button></span></div>`).join('');
      $('#list').querySelectorAll('[data-up]').forEach((b) => b.addEventListener('click', () => move(Number(b.dataset.up), -1)));
      $('#list').querySelectorAll('[data-down]').forEach((b) => b.addEventListener('click', () => move(Number(b.dataset.down), 1)));
    }
  }
  const refresh = () => { sync(); draw(); };

  // mission 1
  function nextCycle() {
    const r = result(); if (shown >= r.cycles) return true;
    shown += 1;
    const enter = r.rows.find((x) => x.IF === shown), out = r.rows.find((x) => x.WB === shown);
    if (shown >= r.cycles) { ms.done('overlap'); say(`**8 cycles instead of 20.** The first instruction took 5, and each of the other three finished one cycle after the one in front: 5 + 3. Look along any row: each instruction still takes 5 cycles itself. This works because none of them needs another’s result.`); } else {
      const inside = r.rows.filter((x) => x.IF <= shown && x.WB >= shown).length;
      say(`Cycle ${shown}: ${enter ? `\`${enter.ins.text}\` is fetched while the others move one stage on. ` : 'nothing is left to fetch. '}${out ? `\`${out.ins.text}\` finishes. ` : ''}${inside} instructions are inside the pipeline.`);
    }
    return shown >= r.cycles;
  }
  $('#cyc').addEventListener('click', () => { nextCycle(); refresh(); });
  $('#play').addEventListener('click', () => {
    if (reducedMotion) { while (!nextCycle()); refresh(); return; }
    timer = setInterval(() => { if (nextCycle()) { clearInterval(timer); timer = null; } refresh(); }, 600); refresh();
  });

  // mission 2
  controls.querySelectorAll('[data-guess]').forEach((b) => b.addEventListener('click', () => { guessed = b.dataset.guess; say(`You say ${guessed === '6' ? 'all 6' : `${guessed} of them`}. Turn forwarding on and see.`); refresh(); $('#fwd').focus(); }));
  $('#fwd').addEventListener('click', () => {
    fwd = !fwd; const r = result(); shown = r.cycles; refresh();
    if (mi === 2) { say(fwd ? `Forwarding on: ${r.cycles} cycles, ${r.stalls} stalls.` : `Forwarding off: ${r.cycles} cycles, ${r.stalls} stalls. A good order alone is not enough here.`); return; }
    say(fwd ? `**14 cycles became 9.** Five of the six stalls are gone${guessed === '5' ? ', as you said' : `, not ${guessed === '6' ? 'all six' : 'three'}`}. ${ms.has('forward') ? '' : 'One wait is still there. Click it in the chart.'}` : 'Forwarding off: 14 cycles again. Each instruction waits 2 cycles for the result above it to be written to its register.');
  });
  function foundStall() {
    if (mi !== 1 || !fwd) return;
    ms.done('forward');
    say('**That is the one.** `LOAD r1` has its value only at the end of MEM, in cycle 4. The ADD wanted it for EX in that same cycle. Forwarding can pass a value on at once, but it cannot pass on a value that has not arrived. `SUB` is held behind it but adds no stall of its own.');
    refresh(); (($('#next').hidden) ? $('#fwd') : $('#next')).focus();
  }

  // mission 3
  function reason(a, b) {                                      // why a (earlier) must stay above b
    if (a.rd && b.rs.includes(a.rd)) return `\`${b.text}\` needs ${a.rd}, and \`${a.text}\` is what makes it`;
    if (b.rd && a.rs.includes(b.rd)) return `\`${b.text}\` would replace ${b.rd} before \`${a.text}\` has read it`;
    if (a.rd && a.rd === b.rd) return `both write ${a.rd}, and the last one must win`;
    return 'both use the same memory cell';
  }
  function move(p, d) {
    const q = p + d, o = [...order]; if (q < 0 || q >= o.length) return;
    [o[p], o[q]] = [o[q], o[p]];
    const src = source();
    if (!safeOrder(src, o)) { say(`**Not allowed:** ${reason(src[order[Math.min(p, q)]], src[order[Math.max(p, q)]])}. Swapping them would change the answer.`); return; }
    const was = result().stalls; order = o; const r = result(); shown = r.cycles;
    if (r.stalls === 0 && fwd) { ms.done('reorder'); say(`**No stalls: ${r.cycles} cycles instead of 13.** Each LOAD now has other work between it and the ADD that needs its value. The waiting time is filled with something useful, and the results are the same. Compilers do this for you.`); } else {
      const w = r.rows.find((x) => x.waitsFor);
      say(`Safe: the results do not change. ${r.stalls < was ? 'One stall fewer' : r.stalls > was ? 'That made it worse' : 'The number of stalls is the same'}: ${r.cycles} cycles, ${r.stalls} stall${r.stalls === 1 ? '' : 's'}.${w ? ` \`${w.ins.text}\` still waits for ${w.waitsFor.register}.` : ''}`);
    }
    refresh();
    const again = $(`[data-${d < 0 ? 'up' : 'down'}="${q}"]`); (again && !again.disabled ? again : $(`[data-${d < 0 ? 'down' : 'up'}="${q}"]`))?.focus();
  }

  // mission 4
  const describe = () => { const s = amdahl(share, cores), rest = Math.round((1 - share) * 100); say(`${cores.toLocaleString('en-GB')} core${cores === 1 ? '' : 's'}: ${rest} s alone + ${Math.round(share * 100)} ÷ ${cores.toLocaleString('en-GB')} s shared = ${sp(rest + share * 100 / cores)} s. That is **${cores > 32 ? s.toFixed(5) : sp(s)}×** faster.`); };
  $('#cores').addEventListener('input', (e) => { cores = Number(e.target.value); describe(); refresh(); });
  $('#share').addEventListener('input', (e) => { share = Number(e.target.value) / 100; describe(); refresh(); });
  $('#few').addEventListener('click', () => {
    const s = amdahl(share, cores);
    if (s < 4) say(`Not yet. ${cores} cores give ${sp(s)}×. Add more.`);
    else if (amdahl(share, cores - 1) >= 4) say(`${cores} cores do reach 4× (${sp(s)}×), but so does ${cores - 1}. Go lower.`);
    else { four = true; say('**16 cores.** 20 s alone + 80 ÷ 16 = 5 s shared is 25 s, and 100 ÷ 25 = 4. Fifteen cores give only 3.94×. Going from 2.5× to 4× took four times the cores. Now try for 5×.'); refresh(); }
  });
  controls.querySelectorAll('[data-cores]').forEach((b) => b.addEventListener('click', () => { cores = Number(b.dataset.cores); describe(); refresh(); }));
  controls.querySelectorAll('[data-five]').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.five === 'yes') { say('Try it: the shared part shrinks towards 0 s, but what happens to the 20 s? For 5× the whole job would have to take 20 s exactly.'); return; }
    ms.done('cores'); say('**Never.** To be 5× faster, the job must take 20 s, and the part that cannot be shared already takes 20 s. The shared part would have to take no time at all. Now change the share and see how the ceiling moves.'); refresh();
  }));

  function go(i) {
    if (timer) { clearInterval(timer); timer = null; }
    mi = i; fwd = i === 2; guessed = false; four = false; share = start; cores = 4;
    if (i < 3) { order = source().map((_, k) => k); shown = i === 0 ? 1 : result().cycles; }
    say(M[i].say); refresh();
  }
  controls.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.m))));
  $('#reset').addEventListener('click', () => go(mi));
  $('#next').addEventListener('click', () => go(mi + 1));

  go(0);
  const dispose0 = S.dispose;
  S.dispose = () => { clearInterval(timer); dispose0(); read.remove(); canvas.style.gridTemplateRows = ''; };
  return S;
}
