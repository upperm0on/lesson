// Lab 8: the state board. The student plays the operating system on one core.
// Threads are cards that move between states; the strip below records every accepted move,
// so mission 1 rebuilds the worked example's table. All rules come from sim/m8.js.
import { createSvgStage, ease } from '../core/stage2d.js';
import { missionList } from '../core/chart2d.js';
import { fmt } from '../ui/format.js';
import { act, startBoard, threadsVsProcesses, processState, survivors } from '../sim/m8.js';

const TOK = { new: 'muted', ready: 'warn', running: 'good', blocked: 'part-share', terminated: 'ink-2' };
const HUE = { 1: 'part-think', 2: 'part-find', 3: 'part-test', 4: 'part-listen' };
const AREAS = {
  new: { x: 14, y: 62, w: 128, h: 180, title: 'New', sub: 'being set up' },
  ready: { x: 176, y: 62, w: 150, h: 264, title: 'Ready', sub: 'could run now' },
  running: { x: 400, y: 62, w: 160, h: 106, title: 'Running', sub: 'the one core' },
  blocked: { x: 400, y: 220, w: 160, h: 106, title: 'Blocked', sub: 'waiting for a file' },
  terminated: { x: 606, y: 62, w: 140, h: 264, title: 'Ended', sub: '' },
};
const CARD = { w: 124, h: 44, gap: 8 };
const ACTIONS = [
  ['admit', 'Set up', 'new → ready'], ['dispatch', 'Give it the CPU', 'ready → running'], ['block', 'It waits for a file', 'running → blocked'],
  ['wake', 'The file arrives', 'blocked → ready'], ['preempt', 'Its time is up', 'running → ready'],
  ['exitThread', 'Thread finishes', 'normal end'], ['crashThread', 'Bad memory access', 'fatal signal'], ['kill', 'Kill the process', 'any state'], ['reap', 'Collect exit status', 'by the parent'],
];
const BASIC = ['admit', 'dispatch', 'block', 'wake', 'preempt'];
const STAGES = [
  { id: 'follow', board: startBoard, sel: '1-1', acts: BASIC, say: 'The Editor is **new** and Music is **ready**. Click the Editor card, then **Set up**. Follow the worked example: CPU, file wait, Music on the core meanwhile, then the Editor again.' },
  { id: 'crash', board: () => threadsVsProcesses(false), sel: '1-2', acts: ['dispatch', 'preempt', 'crashThread'], say: 'Now the Browser is **one process with three threads**, one per tab. Give thread 2 the CPU, then let it touch memory it may not use.' },
  { id: 'separate', board: () => threadsVsProcesses(true), sel: '2-1', acts: ['dispatch', 'preempt', 'crashThread'], say: 'The same three tabs, but each is **its own process**. Tab 2 is about to make the same mistake. Predict first.' },
  { id: 'finish', board: () => threadsVsProcesses(false), sel: '1-1', acts: ['dispatch', 'preempt', 'exitThread', 'reap'], say: 'The three-thread Browser again. This time each thread **finishes normally**. Give one the CPU, then let it finish. When the process has ended, collect its exit status.' },
];

export function mount({ canvas, controls }, ctx) {
  const S = createSvgStage(canvas, { width: 760, height: 690 });
  const col = (t) => S.color(t);
  const T = (g, x, y, text, { size = 15, fill = 'ink-2', weight = 400, anchor = 'start' } = {}) =>
    S.el('text', { x, y, 'text-anchor': anchor, style: `font-size:${size}px;fill:${col(fill)};font-weight:${weight}`, text }, g);
  const R = (g, x, y, w, h, { fill = 'surface', op = 1, stroke = 'line', r = 8, width = 1.5, dash } = {}) =>
    S.el('rect', { x, y, width: w, height: h, rx: r, style: `fill:${col(fill)};fill-opacity:${op};stroke:${stroke === 'none' ? 'none' : col(stroke)};stroke-width:${width}${dash ? `;stroke-dasharray:${dash}` : ''}` }, g);

  // ── fixed background: five places and the allowed moves between them
  const bg = S.group();
  const defs = S.el('defs', {}, bg);
  const mk = S.el('marker', { id: 'plArrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }, defs);
  S.el('path', { d: 'M0,0 L10,5 L0,10 z', style: `fill:${col('ink-2')}` }, mk);
  T(bg, 14, 22, 'One core. A thread is in exactly one place.', { size: 16, weight: 600, fill: 'ink' });
  T(bg, 14, 46, 'Arrows are the only moves the OS allows.', { fill: 'muted' });
  Object.entries(AREAS).forEach(([k, a]) => {
    R(bg, a.x, a.y, a.w, a.h, { fill: TOK[k], op: 0.08, stroke: TOK[k], r: 12 });
    T(bg, a.x + 12, a.y + 23, a.title, { size: 15, weight: 600, fill: 'ink' });
    if (a.sub) T(bg, a.x + 12, a.y + 42, a.sub, { size: 15, fill: 'muted' });
  });
  const arrow = (d) => S.el('path', { d, 'marker-end': 'url(#plArrow)', style: `fill:none;stroke:${col('ink-2')};stroke-width:1.7` }, bg);
  arrow('M144,118 L172,118'); arrow('M328,98 L396,98'); arrow('M398,136 L330,136');
  arrow('M480,170 L480,216'); arrow('M398,284 L330,284'); arrow('M562,118 L602,118');
  T(bg, 363, 89, 'chosen', { anchor: 'middle', fill: 'muted' }); T(bg, 363, 156, 'time up', { anchor: 'middle', fill: 'muted' });
  T(bg, 490, 198, 'must wait', { fill: 'muted' }); T(bg, 364, 275, 'arrives', { anchor: 'middle', fill: 'muted' });

  const cardsG = S.group(), procG = S.group(), stripG = S.group();

  // ── state
  let si = 0, board, sel, busy = false, trace = [], nodes = new Map(), guess = null, scored = false, epoch = 0;
  let sawMusic = false, sawReturn = false, sawAlone = false;
  const key = (pid, tid) => `${pid}-${tid}`;
  const name = (p, t) => (p.threads.length > 1 ? `Thread ${t.tid}` : p.name);
  const byKey = (k) => { const [pid, tid] = k.split('-').map(Number); const p = board.processes.find((x) => x.pid === pid); return { p, t: p?.threads.find((x) => x.tid === tid) }; };

  /** Where each card sits: the order of arrival in its area does not matter, so list order is used. */
  function places() {
    const n = {}, out = new Map();
    board.processes.forEach((p) => p.threads.forEach((t) => {
      if (p.reaped) return;
      const a = AREAS[t.state], i = (n[t.state] = (n[t.state] ?? -1) + 1);
      out.set(key(p.pid, t.tid), { x: a.x + (a.w - CARD.w) / 2, y: a.y + (a.sub ? 54 : 40) + i * (CARD.h + CARD.gap) });
    }));
    return out;
  }
  function buildCards() {
    S.clear(cardsG); nodes = new Map();
    const at = places();
    board.processes.forEach((p) => p.threads.forEach((t) => {
      const k = key(p.pid, t.tid), pos = at.get(k);
      const g = S.group(cardsG);
      g.setAttribute('data-card', k); g.setAttribute('role', 'button');
      const r = R(g, 0, 0, CARD.w, CARD.h, { stroke: HUE[p.pid], width: 2 });
      S.el('rect', { x: 0, y: 0, width: 7, height: CARD.h, rx: 3, style: `fill:${col(HUE[p.pid])}` }, g);
      T(g, 16, 19, name(p, t), { size: 15, weight: 600, fill: 'ink' });
      T(g, 16, 36, p.threads.length > 1 ? `of ${p.name}` : `process ${p.pid}`, { size: 15, fill: 'muted' });
      g.setAttribute('transform', `translate(${pos.x} ${pos.y})`);
      S.pick(g, () => { if (!busy) { sel = k; draw(); } });
      nodes.set(k, { g, r, ...pos });
    }));
  }
  async function moveCards() {
    const at = places(), from = new Map([...nodes].map(([k, n]) => [k, { x: n.x, y: n.y }]));
    nodes.forEach((n, k) => { n.g.style.display = at.has(k) ? '' : 'none'; });
    await S.tween(420, (q) => at.forEach((to, k) => {
      const n = nodes.get(k), f = from.get(k);
      n.x = f.x + (to.x - f.x) * q; n.y = f.y + (to.y - f.y) * q;
      n.g.setAttribute('transform', `translate(${n.x} ${n.y})`);
    }), ease.inOut);
  }

  function drawProcesses() {
    S.clear(procG);
    const y = 340, n = board.processes.length, w = (732 - (n - 1) * 12) / n;
    board.processes.forEach((p, i) => {
      const x = 14 + i * (w + 12), st = processState(p), over = !!p.ended;
      R(procG, x, y, w, 74, { fill: over ? 'bg-2' : HUE[p.pid], op: over ? 1 : 0.08, stroke: over ? 'line' : HUE[p.pid], r: 10, dash: over ? '4 4' : undefined });
      T(procG, x + 12, y + 24, `${p.pid} · ${p.name}`, { size: 15, weight: 600, fill: 'ink' });
      T(procG, x + 12, y + 44, over ? (p.reaped ? 'record removed' : `ended: ${p.ended === 'crash' ? 'fatal signal' : p.ended === 'killed' ? 'killed' : 'finished'}`) : `process is ${st}`, { fill: over && p.ended === 'crash' ? 'bad' : 'ink-2' });
      const live = p.threads.filter((t) => t.state !== 'terminated').length;
      T(procG, x + 12, y + 64, over ? 'memory freed' : `memory: ${live} thread${live > 1 ? 's' : ''}`, { fill: 'muted' });
    });
  }
  function drawStrip() {
    S.clear(stripG);
    const all = board.processes.flatMap((p) => p.threads.map((t) => ({ k: key(p.pid, t.tid), n: name(p, t), hue: HUE[p.pid] })));
    const y0 = 452, rowH = Math.min(46, 132 / all.length), cw = 74, max = 8, from = Math.max(0, trace.length - max);
    T(stripG, 14, 440, 'History (each column is one accepted move)', { size: 15, weight: 600, fill: 'ink' });
    all.forEach((a, r) => {
      T(stripG, 14, y0 + r * rowH + (rowH - 6) / 2 + 5, a.n, { weight: 600, fill: 'ink' });
      trace.slice(from).forEach((snap, i) => {
        const st = snap[a.k];
        R(stripG, 110 + i * (cw + 5), y0 + r * rowH, cw, rowH - 6, { fill: TOK[st] ?? 'bg-2', op: 0.17, stroke: TOK[st] ?? 'line', r: 6 });
        T(stripG, 110 + i * (cw + 5) + cw / 2, y0 + r * rowH + (rowH - 6) / 2 + 5, st === 'terminated' ? 'ended' : st, { anchor: 'middle', fill: 'ink' });
      });
    });
    trace.slice(from).forEach((_, i) => T(stripG, 110 + i * (cw + 5) + cw / 2, y0 + all.length * rowH + 14, from + i === 0 ? 'start' : String(from + i), { anchor: 'middle', fill: 'muted' }));
  }
  const snapshot = () => Object.fromEntries(board.processes.flatMap((p) => p.threads.map((t) => [key(p.pid, t.tid), t.state])));

  // ── controls
  controls.innerHTML = `
    <ul class="missions" id="ms"></ul>
    <div class="ctl-group" id="guessBox" hidden><p class="small"><b>Predict:</b> Tab 2 crashes. How many of the four processes are left?</p>
      <div class="toggle-row">${[0, 1, 2, 3].map((n) => `<button class="chip-opt" data-guess="${n}" aria-pressed="false">${n}</button>`).join('')}</div></div>
    <div class="ctl-group"><p class="small" id="who"></p><div class="toggle-row" id="acts"></div></div>
    <div class="readout" id="read" aria-live="polite"></div>
    <div class="toggle-row"><button class="btn primary" id="next" hidden>Next mission</button><button class="btn chip" id="reset">Reset this board</button></div>
    <p class="muted small">Simplified: one core, no parent and child tree, and only the main states. A real program may choose to handle some signals.</p>`;
  const $ = (s) => controls.querySelector(s);
  const say = (h) => { $('#read').innerHTML = fmt(h); };
  const ms = missionList($('#ms'), [
    { id: 'follow', text: 'Take the **Editor** through a file wait and back to running. Never leave the core idle.' },
    { id: 'crash', text: '**Crash one** of three threads.' },
    { id: 'separate', text: 'Crash one of three **processes**.' },
    { id: 'finish', text: '**Finish** three threads, then collect.' },
  ], () => ctx.complete('You ran the state board like an operating system.'));

  function draw() {
    const stage = STAGES[si], { p, t } = byKey(sel);
    nodes.forEach((n, k) => {
      n.r.style.strokeWidth = k === sel ? '4' : '1.5';
      n.g.setAttribute('aria-label', `${name(byKey(k).p, byKey(k).t)}, ${byKey(k).t.state}${k === sel ? ', selected' : ''}`);
    });
    const need = stage.id === 'separate' && guess == null;
    $('#guessBox').hidden = stage.id !== 'separate';
    controls.querySelectorAll('[data-guess]').forEach((b) => { b.setAttribute('aria-pressed', String(+b.dataset.guess === guess)); b.disabled = guess != null; });
    $('#who').innerHTML = need ? 'Choose a number first.' : `Selected: <b>${p.name}${p.threads.length > 1 ? `, thread ${t.tid}` : ''}</b> (${t.state === 'terminated' ? 'ended' : t.state}). What happens to it?`;
    const list = ms.count === STAGES.length ? ACTIONS.map((a) => a[0]) : stage.acts;
    const had = document.activeElement?.dataset?.act;
    $('#acts').innerHTML = ACTIONS.filter((a) => list.includes(a[0])).map(([id, l, sub]) => `<button class="btn chip" data-act="${id}" ${busy || need ? 'disabled' : ''}>${l} <small>${sub}</small></button>`).join('');
    if (had && !busy) $(`[data-act="${had}"]`)?.focus();
    $('#next').hidden = !(ms.has(stage.id) && si < STAGES.length - 1);
    $('#reset').disabled = busy;
    drawProcesses(); drawStrip();
  }

  function load(i) {
    epoch++; si = i; board = STAGES[i].board(); sel = STAGES[i].sel; trace = [snapshot()];
    guess = null; scored = false; busy = false; sawMusic = sawReturn = sawAlone = false;
    buildCards(); draw(); say(STAGES[i].say);
  }

  const extra = (type, p, t) => {
    if (type === 'admit') return 'Its memory and its record exist now. It could run, but nobody has given it the core.';
    if (type === 'dispatch') return `**${p.name}** has the core. Everything else must wait.`;
    if (type === 'block') return 'It cannot use the CPU until the file comes, so it gives the core up. **The core is now idle.** Is anyone ready?';
    if (type === 'wake') return board.processes.some((q) => q.threads.some((x) => x.state === 'running'))
      ? 'The wait is over, but someone else has the core. So it is **ready**, not running.'
      : 'The wait is over. Even with a free core it is only **ready**: the scheduler must still choose it.';
    if (type === 'preempt') return 'It still has work to do, so it goes to **ready**, not to blocked.';
    if (type === 'exitThread') return p.ended ? 'That was the **last** thread, so the process ended too. Its parent can now collect the exit status.' : `Only thread ${t.tid} ended. The process and its shared memory are still there for the others.`;
    if (type === 'crashThread') return `The OS sent a fatal signal. It ends the **whole of process ${p.pid}**${p.threads.length > 1 ? `, all ${p.threads.length} threads` : ''}. Left: ${survivors(board).map((id) => board.processes.find((q) => q.pid === id).name).join(', ') || 'nobody'}.`;
    if (type === 'kill') return `Process ${p.pid} was told to stop at once, with all its threads.`;
    return 'The exit status was read, so the last record of the process is gone. Until then it was a zombie.';
  };

  async function doAct(type) {
    if (busy) return;
    const { p, t } = byKey(sel);
    const r = act(board, { type, pid: p.pid, tid: t.tid });
    if (!r.ok) {
      const why = type === 'dispatch' && t.state !== 'blocked' && t.state !== 'ready' ? `It is ${t.state === 'terminated' ? 'over for this one' : t.state}. Only a **ready** thread can be given the CPU.`
        : ['block', 'preempt'].includes(type) ? 'Only the thread that is **running** can do that.'
          : type === 'admit' ? 'It has already been set up.' : type === 'wake' ? 'It is not waiting for a file.' : r.message;
      say(`**Refused.** ${why}`);
      return;
    }
    const mine = epoch;
    busy = true; board = r.board; trace.push(snapshot());
    const now = byKey(sel);
    draw(); say(extra(type, now.p, now.t));
    await moveCards();
    if (mine !== epoch) return;
    busy = false;
    judge(type, p.pid);
    draw();
  }

  function judge(type, pid) {
    const id = STAGES[si].id, st = Object.fromEntries(board.processes.map((p) => [p.pid, processState(p)]));
    if (id === 'follow') {
      if (type === 'block' && pid === 1) { sawMusic = false; sawReturn = false; }
      if (st[1] === 'blocked' && st[2] === 'running') sawMusic = true;
      if (type === 'wake' && pid === 1) sawReturn = true;
      if (sawReturn && st[1] === 'running') {
        if (sawMusic) { ms.done(id); say('**The table is complete.** After the wait the editor went to **ready** first, and only then back to running. Music used the core in between.'); }
        else say('The editor is running again, but the core sat **idle** while it waited. Let the editor wait once more, and give Music the CPU meanwhile.');
      }
    }
    if (id === 'crash' && type === 'crashThread' && pid === 1) {
      ms.done(id); say('**One thread made the mistake; three ended.** They were in one process, and the signal ends the process. Only **Music** is left, because it has its own memory.');
    } else if (id === 'crash' && type === 'crashThread') say('That was Music, which has only one thread. Reset, and crash a thread of the **Browser**.');
    if (id === 'separate' && type === 'crashThread' && !scored) {
      if (pid !== 2) { say('You crashed a different process. Reset, and crash **Tab 2**.'); return; }
      scored = true; ms.done(id);
      say(`${guess === 3 ? '**Your prediction was right: 3 are left.**' : `You predicted ${guess}. **3 are left.**`} Tab 1, Tab 3 and Music are separate processes, so the signal did not touch them. This is why some browsers pay the extra memory for separate processes.`);
    }
    if (id === 'finish') {
      if (type === 'exitThread' && pid === 1 && !board.processes[0].ended) sawAlone = true;
      if (type === 'reap' && pid === 1 && sawAlone) { ms.done(id); say('**Done.** Two threads finished and the process lived on. It ended with its last thread, and then its record was collected. You can now try every action on this board, including **Kill**.'); }
    }
  }

  S.on(controls, 'click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.act) doAct(b.dataset.act);
    else if (b.dataset.guess) { guess = +b.dataset.guess; draw(); say('Noted. Now give **Tab 2** the CPU and let it make its bad memory access.'); }
    else if (b.id === 'next') load(si + 1);
    else if (b.id === 'reset') load(si);
  });
  load(0);
  return S;
}
