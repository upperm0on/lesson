// Lab 12 · Two processes, one RAM (2D).
// Mission 1: an address goes through a process's page table to a frame (or a page fault).
// Missions 2 to 4: a string of page requests, a number of frames and a replacement rule.
import { createSvgStage } from '../core/stage2d.js';
import { missionList } from '../core/chart2d.js';
import { fmt } from '../ui/format.js';
import { PAGE_SIZE, BELADY, startMemory, translate, loadPage, replace } from '../sim/m12.js';

const LOOP = Array.from({ length: 4 }, () => [1, 2, 3, 4, 5]).flat();
const STRINGS = { belady: BELADY, loop: LOOP };
const RULES = { fifo: ['FIFO', 'hot'], lru: ['LRU', 'accent'], opt: ['Optimal', 'good'] };
const WHO = { A: 'part-think', B: 'part-test' };
const FREE_FOR = { 3: 2, 4: 6 };              // which free frame the OS uses for A's page 3 and page 4
const TESTS = [['A', 8200], ['B', 8200], ['A', 12288], ['A', 16384], ['B', 4096]];
const n = (v) => v.toLocaleString('en-GB');

export function mount({ canvas, controls }, ctx) {
  const S = createSvgStage(canvas, { width: 660, height: 610 });
  const g = S.group();
  let alive = true, busy = false, view = 'map';

  // ── drawing helpers
  const T = (x, y, s, { size = 13.5, weight = 400, fill = 'ink-2', anchor = 'start' } = {}) => S.el('text', { x, y, 'text-anchor': anchor, style: `font-size:${size}px;font-weight:${weight};fill:${S.color(fill)}`, text: s }, g);
  const R = (x, y, w, h, { fill = 'surface', op = 1, stroke = 'line', width = 1.5, r = 6, dash } = {}) => S.el('rect', { x, y, width: w, height: h, rx: r, style: `fill:${S.color(fill)};fill-opacity:${op};stroke:${stroke === 'none' ? 'none' : S.color(stroke)};stroke-width:${width}${dash ? `;stroke-dasharray:${dash}` : ''}` }, g);
  const P = (d, tok, dash) => S.el('path', { d, style: `fill:none;stroke:${S.color(tok)};stroke-width:2.5${dash ? `;stroke-dasharray:${dash}` : ''}` }, g);

  // ── state
  let mem, who, address, write, out, tested, str, frames, rule, run, at, results, predicted, unlocked;
  function start() {
    mem = startMemory(); who = 'A'; address = 8200; write = false;
    out = translate(mem.A, 8200); tested = new Set(['A8200']);
    str = 'belady'; frames = 3; rule = 'fifo'; run = replace(BELADY, 3, 'fifo'); at = 0;
    results = { belady: {}, loop: {} }; predicted = null;
  }
  start(); unlocked = 1;

  // ── view 1: address → page table → frame. (The canvas is about 660 × 610, so text here stays at 13 or more.)
  const FX = 420, FW = 158, F0 = 40, FS = 39, TX = 14, TY = 170, TH = 37, DY = 368;
  function drawMap() {
    S.clear(g);
    const tok = WHO[who], pg = Math.floor(address / PAGE_SIZE), off = address % PAGE_SIZE;
    T(TX, 26, `Process ${who} ${write ? 'writes to' : 'reads'} ${n(address)}`, { size: 18, weight: 600, fill: 'ink' });
    R(TX, 48, 84, 44, { stroke: 'ink-2' }); T(TX + 42, 76, n(address), { size: 17, weight: 700, fill: 'ink', anchor: 'middle' });
    T(TX + 120, 66, '÷ 4,096', { size: 13, anchor: 'middle', fill: 'muted' }); T(TX + 120, 86, '→', { size: 17, anchor: 'middle' });
    R(TX + 154, 48, 90, 44, { stroke: 'accent', width: 2.5 }); T(TX + 199, 76, `page ${n(pg)}`, { size: 16, weight: 600, fill: 'ink', anchor: 'middle' });
    R(TX + 252, 48, 116, 44, { stroke: 'hot', width: 2.5 }); T(TX + 310, 76, `offset ${n(off)}`, { size: 16, weight: 600, fill: 'ink', anchor: 'middle' });
    // page table
    T(TX, 128, `Page table of process ${who}`, { size: 16, weight: 600, fill: 'ink' });
    T(TX + 10, 158, 'page', { fill: 'muted' }); T(TX + 62, 158, 'where it is', { fill: 'muted' }); T(TX + 192, 158, 'allowed', { fill: 'muted' });
    for (let p = 0; p < 5; p++) {
      const e = mem[who][p], y = TY + p * TH, on = p === pg;
      R(TX, y, 290, TH - 4, { fill: on ? tok : 'surface', op: on ? 0.18 : 1, stroke: on ? tok : 'line', width: on ? 2.5 : 1.5 });
      T(TX + 16, y + 22, String(p), { size: 15, weight: 600, fill: 'ink' });
      T(TX + 62, y + 22, !e ? 'not its own' : e.on === 'disk' ? 'saved on disk' : e.on === 'untouched' ? 'never used yet' : `frame ${e.frame}`, { size: 14, weight: e?.frame != null ? 600 : 400, fill: e ? 'ink' : 'muted' });
      T(TX + 192, y + 22, !e ? 'nothing' : e.writable === false ? 'read only' : 'read, write', { fill: 'muted' });
    }
    if (pg > 4) T(TX, TY + 5 * TH + 10, `Page ${n(pg)} is not in the table at all.`, { size: 14, fill: 'bad', weight: 600 });
    // disk
    R(TX, DY, 290, 52, { fill: 'bg-2', stroke: 'muted' });
    T(TX + 14, DY + 31, 'Disk', { size: 14, weight: 600, fill: 'ink' });
    R(TX + 70, DY + 8, 160, 36, { fill: WHO.A, op: 0.18, stroke: WHO.A }); T(TX + 150, DY + 31, 'saved: A’s page 3', { anchor: 'middle', fill: 'ink' });
    // RAM
    T(FX, 26, 'RAM', { size: 18, weight: 600, fill: 'ink' });
    T(FX + 48, 26, 'frame and first address', { fill: 'muted' });
    const owner = {};
    for (const w of ['A', 'B']) for (const [p, e] of Object.entries(mem[w])) if (e.frame != null) owner[e.frame] = [w, p];
    for (let f = 0; f < 10; f++) {
      const o = owner[f], y = F0 + f * FS, on = out?.frame === f;
      R(FX, y, FW, FS - 4, { fill: o ? WHO[o[0]] : 'bg-2', op: o ? 0.18 : 1, stroke: on ? 'hot' : o ? WHO[o[0]] : 'line', width: on ? 3.5 : 1.5 });
      T(FX + 10, y + 23, `frame ${f}`, { size: 14, weight: 600, fill: 'ink' });
      T(FX + 76, y + 23, o ? `${o[0]}’s page ${o[1]}` : f === 0 || f === 4 || f === 8 ? 'the OS' : 'free', { size: 14, fill: o ? 'ink' : 'muted' });
      T(FX + FW + 8, y + 23, n(f * PAGE_SIZE), { fill: 'muted' });
    }
    // the path of this access
    const ry = TY + Math.min(pg, 4) * TH + 16;
    if (out?.result === 'ok') {
      const fy = F0 + out.frame * FS + 17;
      P(`M306,${ry} C360,${ry} 364,${fy} ${FX - 10},${fy}`, 'hot');
      S.el('path', { d: `M${FX - 12},${fy - 6} l10,6 l-10,6 z`, style: `fill:${S.color('hot')}` }, g);
    } else if (out?.result === 'fault-disk') P(`M190,${ry + 18} L190,${DY + 8}`, 'hot', '5 4');
    // the sum, or the fault
    const tone = !out ? 'line' : out.result === 'ok' ? 'good' : out.result === 'illegal' ? 'bad' : 'warn';
    R(TX, 442, 632, 74, { fill: out ? tone : 'bg-2', op: out ? 0.13 : 1, stroke: tone });
    T(TX + 18, 474, !out ? 'Press “Look it up” to follow this address.'
      : out.result === 'ok' ? `${out.frame} × 4,096 + ${n(off)}  =  ${n(out.frame * PAGE_SIZE)} + ${n(off)}  =  ${n(out.physical)}`
        : out.result === 'illegal' ? 'Not allowed: the OS stops the process (segmentation fault)'
          : 'Page fault: no frame for this page. The CPU calls the OS.', { size: 18, weight: 600, fill: 'ink' });
    T(TX + 18, 501, !out ? '' : out.result === 'ok' ? 'Frame, times page size, plus offset: the physical address.'
      : out.result === 'fault-disk' ? 'The page is saved on disk, so it must be read back in.'
        : out.result === 'fault-zero' ? 'The page was never used, so there is nothing to read from the disk.' : 'The process has no right to this access, so there is nothing to load.', { size: 14 });
  }

  // ── view 2: requests over time, and faults against frames
  function drawTime() {
    S.clear(g);
    const refs = STRINGS[str], cw = Math.min(47, 578 / refs.length), x0 = 72, tight = cw < 40;
    T(14, 26, `${RULES[rule][0]} with ${frames} frame${frames > 1 ? 's' : ''}`, { size: 18, weight: 600, fill: 'ink' });
    T(648, 26, `faults so far: ${run.steps.slice(0, at).filter((s) => !s.hit).length}`, { size: 18, weight: 700, fill: 'bad', anchor: 'end' });
    T(14, 62, 'page', { fill: 'muted' });
    refs.forEach((p, i) => {
      const x = x0 + i * cw;
      if (i === at - 1) R(x, 42, cw - 2, 30 + frames * 32 + 28, { fill: 'mark', stroke: 'none', r: 6 });
      T(x + cw / 2 - 1, 63, String(p), { size: 17, weight: 700, anchor: 'middle', fill: i < at ? 'ink' : 'muted' });
    });
    for (let f = 0; f < frames; f++) {
      const y = 74 + f * 32;
      T(14, y + 19, `frame ${f + 1}`, { fill: 'muted' });
      refs.forEach((_, i) => {
        const s = i < at ? run.steps[i] : null, v = s?.frames[f], x = x0 + i * cw;
        const isNew = s && !s.hit && s.slot === f, isHit = s && s.hit && s.slot === f;
        if (isNew || isHit) R(x + 2, y, cw - 6, 28, { stroke: 'none', r: 5 });
        R(x + 2, y, cw - 6, 28, { fill: isNew ? 'hot' : isHit ? 'good' : v == null ? 'bg-2' : 'surface', op: isNew || isHit ? 0.22 : 1, stroke: isNew ? 'hot' : isHit ? 'good' : 'line', width: isNew || isHit ? 2 : 1, r: 5 });
        if (v != null) T(x + cw / 2 - 1, y + 19, String(v), { size: 15, weight: isNew || isHit ? 700 : 400, anchor: 'middle', fill: 'ink' });
      });
    }
    const ly = 74 + frames * 32 + 14;
    run.steps.slice(0, at).forEach((s, i) => T(x0 + i * cw + cw / 2 - 1, ly, tight ? (s.hit ? 'H' : 'F') : s.hit ? 'hit' : 'fault', { weight: 600, anchor: 'middle', fill: s.hit ? 'good' : 'bad' }));

    // chart: only runs the student has finished appear
    const max = refs.length, bx = 46, by = 506, X = (f) => bx + 34 + (f - 1) * 66, Y = (v) => by - (v / max) * 160;
    T(14, 312, 'Your finished runs: faults for each number of frames', { size: 15, weight: 600, fill: 'ink' });
    for (let v = 0; v <= max; v += max === 12 ? 3 : 5) { S.el('line', { x1: bx, x2: bx + 400, y1: Y(v), y2: Y(v), style: `stroke:${S.color('line')};stroke-width:1` }, g); T(bx - 8, Y(v) + 4, String(v), { fill: 'muted', anchor: 'end' }); }
    for (let f = 1; f <= 6; f++) T(X(f), by + 19, String(f), { fill: 'muted', anchor: 'middle' });
    T(X(6) + 22, by + 19, 'frames');
    const seen = {};
    Object.entries(RULES).forEach(([id, [name, tok]], k) => {
      const pts = Object.entries(results[str][id] || {}).map(([f, v]) => [+f, v]).sort((a, b) => a[0] - b[0]);
      pts.slice(1).forEach(([f, v], i) => { if (f - pts[i][0] === 1) S.el('line', { x1: X(pts[i][0]), y1: Y(pts[i][1]), x2: X(f), y2: Y(v), style: `stroke:${S.color(tok)};stroke-width:2.5` }, g); });
      pts.forEach(([f, v]) => {
        const key = `${f}:${v}`, shift = (seen[key] = (seen[key] ?? -1) + 1);      // equal results sit side by side
        S.el('circle', { cx: X(f) + shift * 13, cy: Y(v), r: 6, style: `fill:${S.color(tok)}` }, g);
      });
      S.el('circle', { cx: 480, cy: 352 + k * 26, r: 6, style: `fill:${S.color(tok)}` }, g);
      T(496, 357 + k * 26, name, { size: 14, fill: 'ink' });
    });
    // number each point: the highest above it, the lowest below it, one in between to its left
    for (let f = 1; f <= 6; f++) {
      const vs = [...new Set(Object.values(results[str]).map((x) => x[f]).filter((v) => v != null))].sort((a, b) => b - a);
      vs.forEach((v, i) => { const [dx, dy, anchor] = i === 0 ? [8, -8, 'start'] : i === vs.length - 1 ? [8, 20, 'start'] : [-11, 5, 'end']; T(X(f) + dx, Y(v) + dy, String(v), { size: 14, weight: 700, fill: 'ink', anchor }); });
    }
    R(473, 434, 14, 14, { fill: 'hot', op: 0.22, stroke: 'hot', r: 3 }); T(496, 446, `${tight ? 'F, ' : ''}fault: just loaded`);
    R(473, 460, 14, 14, { fill: 'good', op: 0.22, stroke: 'good', r: 3 }); T(496, 472, `${tight ? 'H, ' : ''}hit: already there`);
  }
  const draw = () => (view === 'map' ? drawMap() : drawTime());

  // ── controls
  controls.innerHTML = `
    <p class="slot-l" id="msN"></p>
    <ul class="missions" id="ms"></ul>
    <div class="readout" id="read" aria-live="polite"></div>
    <button class="btn primary" id="nextMission" hidden></button>
    <div class="toggle-row" role="group" aria-label="View">
      <button class="chip-opt" data-view="map">Addresses</button>
      <button class="chip-opt" data-view="time">Running out of frames</button>
    </div>
    <div id="mapCtl" class="lab-controls">
      <div><span class="slot-l">Which process is running</span><div class="toggle-row"><button class="chip-opt" data-who="A">Process A</button><button class="chip-opt" data-who="B">Process B</button></div></div>
      <div><span class="slot-l">Try these five</span><div class="toggle-row">${TESTS.map(([w, a]) => `<button class="chip-opt" data-test="${w}${a}">${w}: ${a}</button>`).join('')}</div></div>
      <div><span class="slot-l">Or your own address (0 to 40959)</span><div class="toggle-row"><input id="addr" type="number" min="0" max="40959" step="1" style="width:110px;padding:6px 10px;border:1.5px solid var(--line);border-radius:10px;background:var(--surface)" aria-label="Virtual address">
        <button class="chip-opt" data-write="0">Read</button><button class="chip-opt" data-write="1">Write</button></div></div>
      <div class="toggle-row"><button class="btn primary" id="look">Look it up</button><button class="btn" id="serve">Let the OS load the page</button></div>
    </div>
    <div id="timeCtl" class="lab-controls">
      <div id="ctlStr"><span class="slot-l">Pages asked for</span><div class="toggle-row"><button class="chip-opt" data-str="belady">1 2 3 4 1 2 5 1 2 3 4 5</button><button class="chip-opt" data-str="loop">1 2 3 4 5, four times</button></div></div>
      <div id="ctlRule"><span class="slot-l">Which page leaves</span><div class="toggle-row">${Object.entries(RULES).map(([k, [l]]) => `<button class="chip-opt" data-rule="${k}">${l}</button>`).join('')}</div></div>
      <label class="slider" id="ctlFrames"><span>Frames for this process</span><input type="range" id="frames" min="1" max="6" step="1"><output id="framesO"></output></label>
      <div class="toggle-row"><button class="btn" id="step">Next page</button><button class="btn primary" id="run">Run to the end</button></div>
      <div class="qcard" id="predict"><p>Your prediction: with a 4th frame, FIFO will have…</p><div class="toggle-row" style="margin-top:8px"><button class="chip-opt" data-pred="fewer">fewer than 9</button><button class="chip-opt" data-pred="same">9 again</button><button class="chip-opt" data-pred="more">more than 9</button></div></div>
    </div>
    <button class="btn ghost sm" id="reset">Start the lab again</button>
    <p class="muted small">Simplified: one flat table per process, whole pages only, and in the second part a single process. Real tables have several levels, and real systems use cheaper rules that come close to LRU.</p>`;
  const $ = (q) => controls.querySelector(q), $$ = (q) => [...controls.querySelectorAll(q)];
  const say = (h) => { $('#read').innerHTML = fmt(h); };
  const MS = [
    { id: 'map', text: 'Same address, two places: try all five addresses. When the OS can load a page, let it.' },
    { id: 'count', text: 'Run FIFO with 3 frames and count the faults. Predict what a 4th frame does, then run it.' },
    { id: 'rule', text: 'Compare the rules: run LRU and Optimal with 3 frames, then LRU with 4.' },
    { id: 'cliff', text: 'Run the loop with LRU and 4 frames. Then find the fewest frames that bring it down to 5 faults.' },
  ];
  const ms = missionList($('#ms'), MS, () => ctx.complete('You can follow an address, and choose who leaves.'));
  const got = (s, r, f) => results[s][r]?.[f] != null;
  function finish(id) {
    if (!ms.done(id)) return;
    unlocked = Math.max(unlocked, MS.findIndex((m) => m.id === id) + 2);
    const b = $('#nextMission');
    b.hidden = unlocked > 4;
    b.textContent = `Go to mission ${unlocked}`;
  }

  function sync() {
    const free = unlocked > 4, now = $('#nextMission').hidden ? unlocked : unlocked - 1;
    $$('#ms li').forEach((li, i) => { li.hidden = !free && i + 1 !== now; });      // one mission at a time
    $('#msN').textContent = free ? 'All four missions done. Try anything you like.' : `Mission ${now} of 4`;
    $$('[data-view]').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.view === view)); b.disabled = busy || (b.dataset.view === 'time' && unlocked < 2); });
    $('#mapCtl').hidden = view !== 'map'; $('#timeCtl').hidden = view !== 'time';
    $$('[data-who]').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.who === who)); b.disabled = busy; });
    $$('[data-write]').forEach((b) => { b.setAttribute('aria-pressed', String((b.dataset.write === '1') === write)); b.disabled = busy; });
    $$('[data-test]').forEach((b) => { const ok = tested.has(b.dataset.test); b.textContent = `${ok ? '✓ ' : ''}${b.dataset.test[0]}: ${b.dataset.test.slice(1)}`; b.setAttribute('aria-pressed', String(b.dataset.test === `${who}${address}`)); b.disabled = busy; });
    if (document.activeElement !== $('#addr')) $('#addr').value = address;
    $('#look').disabled = busy || !!out; $('#serve').disabled = busy || !out?.result.startsWith('fault');
    const m = free ? 5 : unlocked;
    $('#ctlRule').hidden = m < 3; $('#ctlStr').hidden = m < 4;
    $('#ctlFrames').hidden = !(m >= 3 || predicted);
    $('#predict').hidden = !(m === 2 && got('belady', 'fifo', 3) && !predicted);
    $$('[data-rule]').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.rule === rule)); b.disabled = busy; });
    $$('[data-str]').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.str === str)); b.disabled = busy; });
    $('#frames').value = frames; $('#framesO').textContent = frames; $('#frames').disabled = busy;
    $('#step').disabled = busy || at >= run.steps.length; $('#run').disabled = busy; $('#run').textContent = at >= run.steps.length ? 'Run it again' : 'Run to the end';
    $('#nextMission').disabled = busy;
  }
  const render = () => { draw(); sync(); };

  // ── mission 1
  function mark() {
    tested.add(`${who}${address}`);
    if (TESTS.every(([w, a]) => tested.has(w + a))) finish('map');
  }
  function setAddress(w, a) { who = w; address = a; out = null; render(); }
  function explain() {
    const pg = out.page, off = out.offset;
    if (out.result === 'ok') {
      say(address === 8200 && who === 'B' ? `Same page 2, same offset 8, but **B’s table** says frame 9: 9 × 4096 + 8 = **${n(out.physical)}**. For A the same address was 20,488. The address alone is not enough; you must know whose it is.`
        : `Page ${pg} is in frame ${out.frame}, and the offset ${n(off)} is kept: ${out.frame} × 4096 + ${n(off)} = **${n(out.physical)}**.`);
    } else if (out.result === 'fault-disk') say(`**Page fault.** ${n(address)} is the start of page ${pg}, which is saved on disk. The CPU cannot go on by itself. Press **Let the OS load the page**.`);
    else if (out.result === 'fault-zero') say(`**Page fault**, but a cheap one. Page ${pg} belongs to A and has never been used, so there is nothing on disk to read. Press **Let the OS load the page**.`);
    else if (mem[who][pg]) say(`Page ${pg} is ${who}’s, but it is **read only** (it holds the program’s instructions). A write there is refused, and the process is normally stopped.`);
    else say(`Page ${n(pg)} is not in ${who}’s table${who === 'B' && pg === 1 ? '. A has a page 1, and B still cannot reach it: B’s own table has no line for it' : ''}. This is a **segmentation fault**: nothing to load, so the process is normally stopped.`);
  }
  $$('[data-who]').forEach((b) => b.addEventListener('click', () => { setAddress(b.dataset.who, address); say(`Now process ${who} is running, so the CPU uses **${who}’s table**. Same address: what will it find?`); }));
  $$('[data-write]').forEach((b) => b.addEventListener('click', () => { write = b.dataset.write === '1'; out = null; render(); say(write ? 'Writing needs permission too. Page 0 is read only: try to write to address 100.' : 'Reading: the page only has to be there and belong to the process.'); }));
  $$('[data-test]').forEach((b) => b.addEventListener('click', () => { write = false; setAddress(b.dataset.test[0], +b.dataset.test.slice(1)); say(`${n(address)} ÷ 4,096 = ${Math.floor(address / PAGE_SIZE)}, remainder ${n(address % PAGE_SIZE)}. Find that page in ${who}’s table, then press **Look it up**.`); }));
  $('#addr').addEventListener('input', (e) => { const v = Math.floor(+e.target.value); if (e.target.value === '' || !(v >= 0 && v <= 40959)) { say('Type a whole number from 0 to 40959.'); return; } setAddress(who, v); });
  $('#look').addEventListener('click', () => {
    out = translate(mem[who], address, { write });
    explain();
    if (out.result === 'ok' || out.result === 'illegal') { if (!write) mark(); }
    render();
  });
  $('#serve').addEventListener('click', async () => {
    const kind = out.result, pg = out.page, f = FREE_FOR[pg];
    busy = true; sync();
    const y = F0 + f * FS;
    const box = S.group(), from = kind === 'fault-disk' ? [TX + 70, DY + 8] : [FX, y];
    S.el('rect', { width: 146, height: 31, rx: 6, style: `fill:${S.color(WHO[who])};fill-opacity:.5;stroke:${S.color(WHO[who])};stroke-width:2` }, box);
    S.el('text', { x: 73, y: 20, 'text-anchor': 'middle', style: `font-size:13px;fill:${S.color('ink')}`, text: kind === 'fault-disk' ? 'page 3' : 'all zeros' }, box);
    await S.tween(kind === 'fault-disk' ? 1100 : 350, (k) => box.setAttribute('transform', `translate(${from[0] + (FX + 6 - from[0]) * k},${from[1] + (y + 2 - from[1]) * k})`));
    if (!alive) return;
    box.remove();
    mem = { ...mem, [who]: loadPage(mem[who], pg, f) };
    out = translate(mem[who], address, { write });
    say(kind === 'fault-disk' ? `The OS read the page from disk into free frame ${f} and wrote **frame ${f}** in A’s table. The instruction ran again and now reaches ${n(out.physical)}.` : `The OS cleared free frame ${f} to **zeros** and wrote it in A’s table. No disk was needed. Zeros, so that A never sees what another program left there.`);
    busy = false; mark(); render();
  });

  // ── missions 2 to 4
  function restart() { run = replace(STRINGS[str], frames, rule); at = 0; render(); }
  function why(s) {
    if (s.hit) return `Page ${s.page} is already in a frame: a **hit**.`;
    if (s.evicted == null) return `Page ${s.page} is not in RAM: a **fault**. A frame is still empty, so nobody has to leave.`;
    return `Page ${s.page} is not in RAM: a **fault**. ${{ fifo: `FIFO throws out page ${s.evicted}, because it was **loaded first**.`, lru: `LRU throws out page ${s.evicted}, because it was **used longest ago**.`, opt: `Optimal looks ahead and throws out page ${s.evicted}, because it is needed **furthest in the future** or never again.` }[rule]}`;
  }
  function ended() {
    (results[str][rule] ||= {})[frames] = run.faults;
    const F = run.faults, R0 = RULES[rule][0], head = `${R0} with ${frames} frames: **${F} faults** in ${run.steps.length} requests. `;
    if (str === 'belady') {
      if (rule === 'fifo' && frames === 3) say(head + (predicted ? '' : 'Now say what a 4th frame will do, below.'));
      else if (rule === 'fifo' && frames === 4) say(`${head}${predicted === 'more' ? 'You called it.' : 'More memory, more faults.'} With 4 frames the pages sit in a different order, and from page 5 on FIFO keeps throwing out the very page that is asked for next. This is **Belady’s anomaly**. It is rare, but it is real.`);
      else if (rule === 'lru' && frames === 3) say(`${head}That is one worse than FIFO here. LRU guesses that recently used pages will be used again, and this list punishes the guess. On real programs LRU is usually better.`);
      else if (rule === 'opt' && frames === 3) say(`${head}No rule can do better with 3 frames. But it had to know the future, so it only tells us how far off the others are.`);
      else if (rule === 'lru' && frames === 4) say(`${head}LRU went from 10 to 8 with one more frame. With LRU, extra frames never add faults.`);
      else say(head);
    } else if (F === run.steps.length) say(`${head}Every single request misses. ${rule === 'opt' ? '' : 'The loop has 5 pages, and each time the page thrown out is the one needed next. In a real computer this would be the start of **thrashing**: all paging, no work.'}`);
    else if (F === 5) say(`${head}All 5 pages fit, so each is loaded once and never leaves. ${frames === 5 ? 'One frame made the difference between 20 faults and 5.' : 'But is this the **fewest** frames that will do?'}`);
    else say(`${head}Knowing the future softens the cliff, but does not remove it.`);
    if (got('belady', 'fifo', 3) && got('belady', 'fifo', 4) && predicted) finish('count');
    if (unlocked >= 3 && got('belady', 'lru', 3) && got('belady', 'opt', 3) && got('belady', 'lru', 4)) finish('rule');
    if (unlocked >= 4 && got('loop', 'lru', 4) && got('loop', 'lru', 5)) finish('cliff');
  }
  $('#step').addEventListener('click', () => { at += 1; say(why(run.steps[at - 1])); if (at === run.steps.length) ended(); render(); });
  $('#run').addEventListener('click', async () => {
    if (at >= run.steps.length) at = 0;
    busy = true;
    while (at < run.steps.length) { at += 1; render(); await S.tween(130, () => {}); if (!alive) return; }
    busy = false; ended(); render();
  });
  $$('[data-pred]').forEach((b) => b.addEventListener('click', () => { predicted = b.dataset.pred; frames = 4; restart(); say(`You said **${b.textContent}**. The frames are set to 4. Run it and see.`); }));
  $$('[data-rule]').forEach((b) => b.addEventListener('click', () => { rule = b.dataset.rule; restart(); say({ fifo: '**FIFO**: the page loaded first leaves first, even if it is in constant use.', lru: '**LRU**: the page unused for the longest time leaves.', opt: '**Optimal**: the page needed furthest in the future leaves.' }[rule]); }));
  $$('[data-str]').forEach((b) => b.addEventListener('click', () => { str = b.dataset.str; restart(); say(str === 'loop' ? 'A loop over 5 pages, four times round. Many programs read a list this way.' : 'Back to the first list of 12 requests.'); }));
  $('#frames').addEventListener('input', (e) => { frames = +e.target.value; restart(); say(`${frames} frame${frames > 1 ? 's' : ''}, all empty again. Press **Run to the end**.`); });
  $$('[data-view]').forEach((b) => b.addEventListener('click', () => { view = b.dataset.view; render(); }));
  $('#nextMission').addEventListener('click', () => {
    $('#nextMission').hidden = true; view = 'time';
    if (unlocked === 2) say('Twelve requests, 3 empty frames, FIFO. Press **Next page** a few times to see the rule at work, then run to the end.');
    if (unlocked === 3) { frames = 3; rule = 'lru'; run = replace(BELADY, 3, 'lru'); at = 0; say('Same 12 requests, 3 frames, but now **LRU** decides. Will it beat FIFO’s 9?'); }
    if (unlocked === 4) { str = 'loop'; frames = 4; rule = 'lru'; run = replace(LOOP, 4, 'lru'); at = 0; say('A program goes round 5 pages, four times. It has 4 frames. How many of the 20 requests will be hits?'); }
    render();
  });
  $('#reset').addEventListener('click', () => { if (busy) return; start(); view = 'map'; $('#nextMission').hidden = unlocked < 2 || unlocked > 4; render(); say('Back to the worked example: 8200 in process A.'); });

  render();
  say('This is the worked example: page 2, offset 8, frame 5, so **20,488**. Now switch to **process B** and look up the same address.');
  const dispose = S.dispose;
  S.dispose = () => { alive = false; dispose(); };
  return S;
}
