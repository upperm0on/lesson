// Lab 4: the Tiny-16 machine. CPU on the left, 16 memory cells on the right; the log shows every instruction run.
// The model is src/sim/m4.js. Missions: step the worked example, make a loop, multiply 6 × 7, overwrite an instruction.
import { createSvgStage, reducedMotion } from '../core/stage2d.js';
import { missionList } from '../core/chart2d.js';
import { fmt, esc } from '../ui/format.js';
import { PROGRAMS, load, tick, step, decode, encode } from '../sim/m4.js';

const M = [
  { id: 'run', text: '**1.** Run the worked example. Say what PC and ACC will be **before** each step.', program: PROGRAMS.worked, edit: [],
    say: 'Here is the worked example. The marked cell is the next to be fetched. Predict PC and ACC, then press the button.' },
  { id: 'loop', text: '**2.** Change **only cell 3** so that the program loops and the answer in cell 15 keeps **growing**.', program: PROGRAMS.worked, edit: [3],
    say: 'Cell 3 is HALT. Which instruction changes PC? Write it into cell 3, then press **Run**.' },
  { id: 'mul', text: '**3.** This program works out 4 × 3 by adding 4 three times. Make it work out **6 × 7**.', program: PROGRAMS.multiply, edit: [12, 13, 14, 15],
    say: 'Run it once as it is, and read cell 12. Then find which data cells to change. Cell 14 counts how many times are left.' },
  { id: 'self', text: '**4.** Make the STORE write **over the HALT in cell 3**, so that the machine never stops.', program: PROGRAMS.worked, edit: [2, 13, 14],
    say: 'You may change cells 2, 13 and 14. The answer in ACC will land in cell 3 and be run as an instruction. Which **number** means `JUMP 0`? JUMP is code 5, and the left half counts sixteens.' },
];

export function mount({ canvas, controls }, ctx) {
  const LIMIT = ctx.data?.limit || 200;
  const S = createSvgStage(canvas, { width: 640, height: 512 });
  canvas.style.gridTemplateRows = 'auto minmax(0, 1fr)';
  const read = document.createElement('div');
  read.className = 'readout'; read.id = 'cpuRead'; read.setAttribute('aria-live', 'polite'); read.style.cssText = 'width:100%;min-height:4.4em';
  canvas.prepend(read);
  const say = (h) => { read.innerHTML = fmt(h); };
  const col = (t) => S.color(t);
  const g = S.group();

  let mi = 0, cells, st, log, stores, sel = 3, busy = false, alive = true, hot = {};
  const dispose0 = S.dispose;

  const T = (x, y, s, { size = 14, fill = 'ink', weight = 400, anchor = 'start', mono } = {}) => S.el('text', { x, y, 'text-anchor': anchor, style: `font-size:${size}px;fill:${col(fill)};font-weight:${weight}${mono ? ';font-variant-numeric:tabular-nums' : ''}`, text: s }, g);
  const R = (x, y, w, h, { fill = 'surface', stroke = 'line', op = 1, r = 8, sw = 1.5 } = {}) => S.el('rect', { x, y, width: w, height: h, rx: r, style: `fill:${col(fill)};fill-opacity:${op};stroke:${stroke === 'none' ? 'none' : col(stroke)};stroke-width:${sw}` }, g);

  const isLoop = () => st.count >= 8 && st.status === 'running';      // a straight run of these four-cell programs ends well before 8
  const growing = () => stores.length >= 3 && stores[0].v < stores[1].v && stores[1].v < stores[2].v;

  function draw() {
    S.clear(g);
    // CPU
    R(2, 2, 318, 210, { fill: 'bg-2', r: 14 });
    T(16, 27, 'CPU', { size: 16, weight: 600 });
    ['fetch', 'decode', 'execute'].forEach((p, i) => {
      const on = hot.phase === p;
      R(74 + i * 80, 10, 75, 25, { fill: on ? 'part-find' : 'surface', stroke: on ? 'part-find' : 'line', r: 12 });
      T(111 + i * 80, 27, p, { size: 13, weight: 600, anchor: 'middle', fill: on ? 'accent-ink' : 'muted' });
    });
    const reg = (y, name, sub, val, on, extra) => {
      T(16, y + 15, name, { size: 15, weight: 600 }); T(16, y + 32, sub, { size: 13, fill: 'ink-2' });
      R(160, y, 70, 36, { fill: on ? 'mark' : 'surface', stroke: on ? 'part-find' : 'line' }); T(195, y + 24, val, { size: 17, weight: 600, anchor: 'middle', mono: true });
      if (extra) T(238, y + 23, extra, { size: 13, weight: 600 });
    };
    reg(46, 'PC', 'next cell to fetch', String(st.pc), hot.pc, '');
    reg(92, 'ACC', 'number in hand', String(st.acc), hot.acc, '');
    reg(138, 'IR', 'instruction in hand', st.ir == null ? '–' : String(st.ir), hot.ir, st.ir == null ? '' : `= ${decode(st.ir).text}`);
    const bits = st.ir == null ? '' : st.ir.toString(2).padStart(8, '0');
    T(16, 200, st.ir == null ? 'Nothing fetched yet' : `${bits.slice(0, 4)} ${bits.slice(4)}: ${st.ir >> 4} is ${decode(st.ir).op || 'no instruction'}${decode(st.ir).op === 'HALT' ? '' : `, ${st.ir & 15} is the ${decode(st.ir).op === 'SET' ? 'number' : 'cell'}`}`, { size: 13, fill: 'ink-2' });

    // log
    T(4, 240, 'What has run', { size: 14, weight: 600 });
    T(320, 240, `${st.count} run · ${st.status === 'running' ? (st.count >= LIMIT ? 'cut off by the lab' : 'not stopped') : st.status}`, { size: 13, fill: 'ink-2', anchor: 'end' });
    const X = [10, 48, 136, 184, 232];
    R(2, 248, 318, 24, { fill: 'bg-2', r: 6 });
    ['cell', 'instruction', 'PC', 'ACC', 'memory'].forEach((h, i) => T(X[i], 265, h, { size: 13, weight: 600, fill: 'ink-2' }));
    const rows = log.slice(-9);
    rows.forEach((r, i) => {
      const y = 291 + i * 25;
      if (i === rows.length - 1) R(2, y - 17, 318, 24, { fill: 'part-find', op: 0.12, stroke: 'none', r: 6 });
      [r.at, r.text, r.pc, r.acc, r.store ? `cell ${r.store.a} = ${r.store.v}` : ''].forEach((v, k) => T(X[k], y, String(v), { size: 13, mono: true, weight: k === 4 ? 600 : 400 }));
    });
    if (!log.length) T(10, 291, 'Nothing yet.', { size: 13, fill: 'muted' });

    // memory
    T(338, 17, 'Memory', { size: 14, weight: 600 }); T(438, 17, 'number', { size: 13, fill: 'ink-2', anchor: 'middle' }); T(494, 17, 'as an instruction', { size: 13, fill: 'ink-2' });
    const H = 30.5, isCode = (a) => a < (mi === 2 ? 9 : 4);
    st.mem.forEach((v, a) => {
      const y = 24 + a * H, open = M[mi].edit.includes(a), run = st.status === 'running' && a === st.pc;
      const chosen = open && a === sel;
      const box = R(396, y, 242, H - 4, { fill: hot.cell === a ? 'mark' : chosen ? 'code-hl' : 'surface', stroke: chosen ? 'accent' : run ? 'part-find' : 'line', r: 6, sw: run || chosen ? 2.2 : 1 });
      T(390, y + 18, String(a), { size: 13, fill: 'ink-2', anchor: 'end' });
      if (run) { S.el('path', { d: `M332,${y + 3} h26 l9,10 l-9,10 h-26 z`, style: `fill:${col('part-find')}` }, g); T(346, y + 18, 'PC', { size: 13, weight: 600, fill: 'accent-ink', anchor: 'middle' }); }
      T(438, y + 18, String(v), { size: 14, anchor: 'middle', mono: true, weight: isCode(a) ? 400 : 600, fill: isCode(a) ? 'muted' : 'ink' }).style.pointerEvents = 'none';
      T(494, y + 18, decode(v).text, { size: 14, weight: isCode(a) ? 600 : 400, fill: isCode(a) ? 'ink' : 'muted' }).style.pointerEvents = 'none';
      if (open) {
        T(630, y + 18, 'edit', { size: 13, fill: 'accent', anchor: 'end' }).style.pointerEvents = 'none';
        box.setAttribute('data-cell', a); box.setAttribute('role', 'button'); box.setAttribute('aria-label', `Choose cell ${a}`);
        box.classList.add('pickable'); box.addEventListener('click', () => choose(a));
      }
    });
  }

  controls.innerHTML = `
    <div class="seg" role="group" aria-label="Mission" id="mSeg">${M.map((m, i) => `<button data-m="${i}" aria-pressed="false">${i + 1}</button>`).join('')}</div>
    <p id="mText" style="font-weight:600;line-height:1.45"></p>
    <div id="predict" class="ctl-group">
      <div class="row gap"><label class="field" style="flex:1"><span>PC after</span><input type="number" id="pPc" min="0" max="15"></label>
      <label class="field" style="flex:1"><span>ACC after</span><input type="number" id="pAcc" min="0" max="255"></label></div>
      <button class="btn primary" id="pGo">Check, then run one instruction</button>
    </div>
    <div id="editor" class="ctl-group">
      <div class="row gap" style="align-items:flex-end;flex-wrap:nowrap"><label class="field" style="flex:0 0 96px"><span>Cell</span><select id="eCell"></select></label>
      <label class="field" style="flex:1;min-width:0"><span>New contents</span><input id="eVal" autocomplete="off" spellcheck="false" style="width:100%"></label>
      <button class="btn" id="eSet">Write</button></div>
      <p class="muted small" id="eHint"></p>
    </div>
    <div class="toggle-row" id="runRow">
      <button class="btn chip" id="tick">One phase</button><button class="btn chip" id="step">One instruction</button><button class="btn primary" id="run">Run</button>
    </div>
    <div class="toggle-row"><button class="btn chip" id="rewind">Back to the start</button><button class="btn chip" id="restore">Original program</button></div>
    <button class="btn primary" id="next" hidden>Next mission →</button>
    <ul class="missions" id="ms"></ul>
    <p class="muted small">Tiny-16 has one working register, 16 cells and one-cell instructions so that you can see all of it. The lab sets ACC to 0 at the start and stops any run at ${LIMIT} instructions.</p>`;
  const $ = (s) => controls.querySelector(s);
  const ms = missionList($('#ms'), M, () => ctx.complete('You have run, changed and broken a real program.'));

  function rewind() { st = load({ ...cells }); log = []; stores = []; hot = {}; }
  function choose(a) { if (busy || !M[mi].edit.includes(a)) return; sel = a; sync(); draw(); $('#eVal').focus(); $('#eVal').select(); }
  function sync() {
    const over = st.status !== 'running' || st.count >= LIMIT;
    $('#mText').innerHTML = fmt(M[mi].text);
    controls.querySelectorAll('[data-m]').forEach((b, i) => { b.setAttribute('aria-pressed', String(i === mi)); b.disabled = busy || (i > 0 && !ms.has(M[i - 1].id)); });
    $('#predict').hidden = mi !== 0; $('#predict').style.display = mi ? 'none' : '';
    $('#editor').style.display = M[mi].edit.length ? '' : 'none';
    $('#runRow').style.display = mi ? '' : 'none';
    $('#restore').style.display = mi ? '' : 'none';
    $('#eCell').innerHTML = M[mi].edit.map((a) => `<option value="${a}" ${a === sel ? 'selected' : ''}>${a}</option>`).join('');
    if (document.activeElement !== $('#eVal')) $('#eVal').value = M[mi].edit.length ? shown(sel) : '';
    $('#eHint').textContent = mi === 2 ? 'Type a number from 0 to 255.' : 'Type an instruction such as ADD 14, or a number.';
    ['#pGo', '#tick', '#step', '#run'].forEach((s) => { $(s).disabled = busy || over; });
    ['#eSet', '#rewind', '#restore', '#next', '#eCell'].forEach((s) => { $(s).disabled = busy; });
    $('#next').hidden = !(ms.has(M[mi].id) && mi < M.length - 1);
  }
  const shown = (a) => { const v = cells[a] ?? 0; return typeof v === 'number' ? String(v) : v; };

  /** Why this instruction did what it did, in words. */
  const why = (r) => {
    const { op, arg } = decode(r.ir);
    return { HALT: 'HALT stops the machine.', LOAD: `The number in cell ${arg} was copied into ACC.`, ADD: `The number in cell ${arg} was added to ACC, which was ${r.before}.`, SUB: `The number in cell ${arg} was taken away from ACC, which was ${r.before}.`,
      STORE: `ACC was copied into cell ${arg}.`, JUMP: `PC was set to ${arg}, so the next fetch comes from cell ${arg}.`, JZ: r.before === 0 ? `ACC is 0, so PC was set to ${arg}.` : 'ACC is not 0, so nothing happened and PC just carries on.', SET: `ACC was set to ${arg}.` }[op] || 'No operation has that code, so the machine stopped.';
  };
  function record(at, before) {
    const { op, arg, text } = decode(st.ir);
    const r = { at, text, ir: st.ir, pc: st.pc, acc: st.acc, before, store: op === 'STORE' ? { a: arg, v: st.acc } : null };
    log.push(r); if (r.store) stores.push(r.store);
    return r;
  }
  let at0 = 0, acc0 = 0;                                       // where the current instruction came from
  function onePhase() {
    const p = st.phase;
    if (p === 'fetch') { at0 = st.pc; acc0 = st.acc; }
    st = tick(st);
    const { op, arg } = decode(st.ir);
    hot = { phase: p };
    let r = null;
    if (p === 'fetch') Object.assign(hot, { pc: true, ir: true, cell: at0 });
    if (p === 'execute') {
      r = record(at0, acc0);
      if (['LOAD', 'ADD', 'SUB', 'STORE'].includes(op)) hot.cell = arg;
      hot.acc = ['LOAD', 'ADD', 'SUB', 'SET'].includes(op); hot.pc = op === 'JUMP' || (op === 'JZ' && acc0 === 0);
    } else if (st.status !== 'running') r = record(at0, acc0);   // illegal instruction, found while decoding
    return { p, r, op, arg };
  }
  async function animateStep() {
    busy = true; sync();
    let out;
    do {
      out = onePhase(); draw();
      if (!out.r && !reducedMotion) { await new Promise((f) => setTimeout(f, 550)); if (!alive) return null; }
    } while (!out.r);
    busy = false; sync(); draw();
    return out.r;
  }

  /** Check the current mission's goal; returns the message when it is reached. */
  function judge() {
    const m = M[mi].id;
    if (m === 'run' && st.status === 'halted' && st.mem[15] === 8) return ms.done(m), 'Cell 15 holds 8 and the machine has stopped at PC = 4. That is the worked example, line by line.';
    if (m === 'loop' && isLoop() && growing()) return ms.done(m), `The values stored in cell 15 are **${stores.slice(0, 4).map((s) => s.v).join(', ')}** and so on. LOAD ran only once, so ACC keeps its total and each pass adds 3 more.`;
    if (m === 'mul' && st.status === 'halted') {
      const c = (a) => Number(cells[a] ?? 0);
      if (st.mem[12] === 42 && c(12) === 0 && c(15) === 1 && ((c(13) === 6 && c(14) === 7) || (c(13) === 7 && c(14) === 6))) return ms.done(m), `Cell 12 holds **42** after ${st.count} instructions. The machine has no multiply instruction. It added ${c(13)} again and again, ${c(14)} times, and JZ left the loop when the count reached 0.`;
    }
    if (m === 'self' && isLoop() && stores[0]?.a === 3) return ms.done(m), `The result ${stores[0].v} was written into cell 3, and ${stores[0].v} **is** \`${decode(stores[0].v).text}\`. The machine fetched it and obeyed. Operating systems normally stop a program from writing over its own instructions.`;
    return '';
  }
  function after(r) {
    const won = judge();
    if (won) say(`**Mission done.** ${won}`);
    sync(); draw();
    return !!won;
  }
  function explainEnd() {                                       // a run ended, but the goal was not reached
    const m = M[mi].id, s15 = stores.map((s) => s.v);
    if (st.status === 'illegal instruction') return say(`The machine stopped: cell ${log.at(-1).at} holds ${st.ir}, and code ${st.ir >> 4} is not an instruction. A stray number was run as if it were part of the program.`);
    if (m === 'loop') return say(isLoop() ? (stores.length > 1 ? `It loops, but every value stored is **${s15[0]}**. Why? Look at which instructions are inside the loop. Is ACC loaded afresh each time, or is the ADD left out?` : 'It loops, but it never reaches the STORE again. Look at where PC goes after cell 3.') : 'It stopped after one pass. You need an instruction that puts a smaller number into PC.');
    if (m === 'mul') return say(`It stopped with **${st.mem[12]}** in cell 12: ${shown(13)} added ${shown(14)} times. ${st.mem[12] === 12 && shown(13) === '4' ? 'Now change the numbers so that it adds 6, seven times.' : 'Cell 13 is the number added, and cell 14 is how many times. Cell 12 must start at 0 and cell 15 must be 1.'}`);
    if (m === 'self') return say(stores[0]?.a === 3 ? `Cell 3 became ${stores[0].v}, which is \`${decode(stores[0].v).text}\`. That does not send the machine back. You need the number for \`JUMP 0\`: 5 sixteens and 0.` : `The answer ${s15[0] ?? ''} went to cell ${stores[0]?.a ?? '?'}, so HALT is untouched and the machine stopped. Change the STORE so that it writes to cell 3.`);
    return undefined;
  }

  $('#pGo').addEventListener('click', async () => {
    const a = $('#pPc').value, b = $('#pAcc').value;
    if (a === '' || b === '') { say('Write a prediction for both PC and ACC first. A wrong guess costs nothing.'); return; }
    const r = await animateStep(); if (!r) return;
    const okP = Number(a) === r.pc, okA = Number(b) === r.acc;
    const msg = `\`${r.text}\`: PC is **${r.pc}** and ACC is **${r.acc}**. ${okP && okA ? 'You had both right.' : `You said ${esc(a)} and ${esc(b)}.${okP ? '' : ` PC moved from ${r.at} to ${r.pc} during the fetch.`}`} ${why(r)}`;
    $('#pPc').value = ''; $('#pAcc').value = '';
    if (!after(r)) { say(msg); $('#pPc').focus(); } else say(`${msg} **Mission done.** Cell 15 holds 8, and PC ended at 4 because it moved on when HALT was fetched.`);
  });
  $('#tick').addEventListener('click', () => {
    const { p, r, op, arg } = onePhase();
    if (r) { if (!after(r)) { say(`**${p}:** ${why(r)}`); if (st.status !== 'running') explainEnd(); } return; }
    say(p === 'fetch' ? `**fetch:** cell ${at0} was copied into IR, and PC moved on to ${st.pc}. Nothing has been carried out yet.` : `**decode:** ${st.ir} splits into ${st.ir >> 4} and ${arg}: \`${decode(st.ir).text}\`.${op === 'HALT' ? '' : ' Now the machine knows what to do.'}`);
    sync(); draw();
  });
  $('#step').addEventListener('click', async () => { const r = await animateStep(); if (!r || after(r)) return; if (st.status !== 'running') explainEnd(); else say(`\`${r.text}\`: ${why(r)}`); });
  $('#run').addEventListener('click', () => {
    while (st.phase !== 'fetch' && st.status === 'running') onePhase();           // finish a half-done instruction first
    while (st.status === 'running' && st.count < LIMIT) { const at = st.pc, before = st.acc; st = step(st); record(at, before); }
    hot = { acc: true, pc: true };
    if (!after()) explainEnd();
  });
  function write() {
    const text = $('#eVal').value.trim();
    try {
      const v = encode(text);
      cells = { ...cells, [sel]: /^\d+$/.test(text) ? v : text.toUpperCase().replace(/\s+/g, ' ') };
      $('#eVal').blur(); rewind(); sync(); draw();
      say(`Cell ${sel} now holds **${v}**, which as an instruction is \`${decode(v).text}\`. The machine is back at the start.`);
    } catch (e) { say(`That cannot go in a cell: ${esc(e.message)}. Try \`ADD 14\`, or a number from 0 to 255.`); }
  }
  $('#eSet').addEventListener('click', write);
  $('#eVal').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !busy) write(); });
  $('#eCell').addEventListener('change', (e) => { sel = Number(e.target.value); sync(); draw(); });
  [$('#pPc'), $('#pAcc')].forEach((n) => n.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !$('#pGo').disabled) $('#pGo').click(); }));
  $('#rewind').addEventListener('click', () => { rewind(); sync(); draw(); say('Back at the start: PC = 0, ACC = 0, and memory as you wrote it.'); });
  $('#restore').addEventListener('click', () => go(mi));
  function go(i) { mi = i; cells = { ...M[i].program }; sel = i === 2 ? 13 : M[i].edit[0] ?? 3; rewind(); sync(); draw(); say(M[i].say); }
  controls.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.m))));
  $('#next').addEventListener('click', () => go(mi + 1));

  go(0);
  S.dispose = () => { alive = false; dispose0(); read.remove(); canvas.style.gridTemplateRows = ''; };
  return S;
}
