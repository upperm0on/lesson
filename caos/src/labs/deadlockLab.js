// Lab 11: the resource graph. Threads are circles, resources are boxes with one dot per copy.
// Granting, waiting, waking and the deadlock test all come from sim/m11.js.
import { createSvgStage } from '../core/stage2d.js';
import { missionList } from '../core/chart2d.js';
import { fmt } from '../ui/format.js';
import { twoLocks, cycleWithoutDeadlock, request, release, endThread, edges, findCycle, deadlocked, free, allRuns } from '../sim/m11.js';

const SMALL = { T1: [130, 196], T2: [450, 196], T3: [650, 100], A: [290, 100], B: [290, 292], Printer: [650, 280] };
const COPIES = { T1: [130, 196], T3: [450, 196], T2: [630, 100], T4: [630, 292], R1: [290, 100], R2: [290, 292] };
const frozen = () => [['T1', 'A'], ['T2', 'B'], ['T1', 'B'], ['T2', 'A'], ['T3', 'Printer']].reduce((s, [t, r]) => request(s, t, r).state, twoLocks());
const STAGES = [
  { id: 'freeze', make: () => twoLocks(), pos: SMALL, sel: 'T1', say: 'T1 is selected. Follow the worked example: T1 asks for **A**, T2 for **B**, T1 for **B**, T2 for **A**. Then let T3 ask for the printer.' },
  { id: 'break', make: frozen, pos: SMALL, sel: 'T1', say: 'This is the frozen state. Try to make T1 **release A**. When that fails, find another way to open the circle.' },
  { id: 'order', make: () => twoLocks({ order: ['A', 'B', 'Printer'] }), pos: SMALL, sel: 'T1', say: 'New rule for everybody: **A before B before Printer**. Try the same start: T1 takes A, T2 takes B, T2 asks for A. Then get T1 and T2 each to hold both locks and finish.' },
  { id: 'copies', make: cycleWithoutDeadlock, pos: COPIES, sel: 'T2', say: 'Each resource now has **two copies** (two dots). Look for a circle, look at who is *not* waiting, and decide.' },
];

export function mount({ canvas, controls }, ctx) {
  const S = createSvgStage(canvas, { width: 760, height: 690 });
  const col = (t) => S.color(t);
  const T = (g, x, y, text, { size = 15, fill = 'ink-2', weight = 400, anchor = 'start' } = {}) =>
    S.el('text', { x, y, 'text-anchor': anchor, style: `font-size:${size}px;fill:${col(fill)};font-weight:${weight}`, text }, g);
  const defs = S.el('defs');
  for (const k of ['good', 'ink-2', 'bad', 'warn']) {
    const m = S.el('marker', { id: `dl-${k}`, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }, defs);
    S.el('path', { d: 'M0,0 L10,5 L0,10 z', style: `fill:${col(k)}` }, m);
  }
  const g = S.group();
  let si = 0, s, sel, guess = null, flags = {}, fresh = null;

  // ── drawing
  const listOf = (t) => Object.entries(t.holds).map(([r, n]) => (n > 1 ? `${n} × ${r}` : r)).join(' and ');
  const cycleText = (c) => { const n = c.map((x) => x.slice(2)); const k = c.findIndex((x) => x[0] === 't'); const r = [...n.slice(k), ...n.slice(0, k)]; return [...r, r[0]].join(' → '); };

  function draw() {
    const focus = document.activeElement?.dataset?.node;
    S.clear(g);
    const pos = STAGES[si].pos, cyc = findCycle(s), { stuck } = deadlocked(s);
    const hide = STAGES[si].id === 'copies' && guess == null;         // do not give the answer away
    const inCycle = (e) => cyc && cyc.some((n, i) => n === e.from && cyc[(i + 1) % cyc.length] === e.to);
    T(g, 14, 26, s.order ? `Lock order: ${s.order.join(', then ')}` : 'Who holds what, and who waits for what', { size: 17, weight: 600, fill: 'ink' });
    // key
    const ky = 50;
    S.el('path', { d: `M14,${ky} h40`, 'marker-end': 'url(#dl-good)', style: `stroke:${col('good')};stroke-width:2.2` }, g); T(g, 62, ky + 5, 'box to circle: is held by');
    S.el('path', { d: `M260,${ky} h40`, 'marker-end': 'url(#dl-ink-2)', style: `stroke:${col('ink-2')};stroke-width:2.2;stroke-dasharray:7 5` }, g); T(g, 308, ky + 5, 'circle to box: is waiting for');

    edges(s).forEach((e) => {
      const a = pos[e.from.slice(2)], b = pos[e.to.slice(2)];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d;
      const off = (id) => (id[0] === 'r' ? Math.min(48 / (Math.abs(ux) || 1e-6), 32 / (Math.abs(uy) || 1e-6)) : 32) + 5;
      const hot = inCycle(e) && !hide, tok = hot ? (stuck.length ? 'bad' : 'warn') : e.kind === 'request' ? 'ink-2' : 'good';
      const p = S.el('path', { d: `M${a[0] + ux * off(e.from)},${a[1] + uy * off(e.from)} L${b[0] - ux * off(e.to)},${b[1] - uy * off(e.to)}`, 'marker-end': `url(#dl-${tok})`, style: `fill:none;stroke:${col(tok)};stroke-width:${hot ? 3.4 : 2.4}${e.kind === 'request' ? ';stroke-dasharray:7 5' : ''}` }, g);
      if (fresh === `${e.from}${e.to}`) { const o = p.style.strokeWidth; S.tween(450, (k) => { p.style.strokeWidth = String(+o + 5 * (1 - k)); }); }
    });
    Object.entries(s.threads).forEach(([id, t]) => {
      const [x, y] = pos[id], st = hide ? '' : t.ended ? 'ended' : stuck.includes(id) ? 'stuck' : t.wants ? 'waiting' : '';
      const n = S.group(g); n.setAttribute('data-node', id); n.setAttribute('role', 'button'); n.setAttribute('aria-label', `Thread ${id}${id === sel ? ', selected' : ''}`);
      if (id === sel) S.el('circle', { cx: x, cy: y, r: 38, style: `fill:none;stroke:${col('ink')};stroke-width:2.5` }, n);
      S.el('circle', { cx: x, cy: y, r: 32, style: `fill:${col(t.ended ? 'bg-2' : 'part-think')};stroke:${col(t.ended ? 'line' : 'part-think')};stroke-width:1.5` }, n);
      T(n, x, y + 6, id, { anchor: 'middle', size: 17, weight: 700, fill: t.ended ? 'muted' : 'accent-ink' });
      if (st) T(n, x, y + 56, st, { anchor: 'middle', weight: 600, fill: st === 'stuck' ? 'bad' : 'ink-2' });
      if (!t.ended) S.pick(n, () => { sel = id; draw(); });
    });
    Object.entries(s.resources).forEach(([id, count]) => {
      const [x, y] = pos[id], spare = free(s, id);
      const n = S.group(g); n.setAttribute('data-node', id); n.setAttribute('role', 'button'); n.setAttribute('aria-label', `Resource ${id}, ${spare} of ${count} free`);
      S.el('rect', { x: x - 48, y: y - 32, width: 96, height: 64, rx: 8, style: `fill:${col('paper')};stroke:${col('ink-2')};stroke-width:1.8` }, n);
      T(n, x, y - 5, id, { anchor: 'middle', size: 16, weight: 700, fill: 'ink' });
      for (let i = 0; i < count; i++) S.el('circle', { cx: x + (i - (count - 1) / 2) * 20, cy: y + 15, r: 6, style: `fill:${i < count - spare ? col('ink') : 'none'};stroke:${col('ink')};stroke-width:1.8` }, n);
      S.pick(n, () => ask(id));
    });
    T(g, 14, 372, 'A filled dot is a copy in use, an empty dot is a free one.', { fill: 'muted' });
    if (focus) g.querySelector(`[data-node="${focus}"]`)?.focus();

    // the same thing in words
    T(g, 14, 402, 'In words', { size: 16, weight: 600, fill: 'ink' });
    Object.entries(s.threads).forEach(([id, t], i) => {
      const y = 428 + i * 24, held = listOf(t);
      T(g, 14, y, id, { weight: 700, fill: 'ink' });
      T(g, 50, y, t.ended ? 'has ended and holds nothing' : `${held ? `holds ${held}` : 'holds nothing'}, ${t.wants ? `waits for ${t.wants}` : 'is not waiting'}`);
      if (!hide && !t.ended) T(g, 330, y, stuck.includes(id) ? (t.wants && cyc?.includes(`t:${id}`) ? 'can never continue' : 'stuck behind the circle') : t.wants ? 'will get its turn' : 'can continue', { weight: 600, fill: stuck.includes(id) ? 'bad' : 'good' });
    });
    const vy = 428 + Object.keys(s.threads).length * 24 - 6;
    const tok = hide ? 'muted' : stuck.length ? 'bad' : cyc ? 'warn' : 'good';
    S.el('rect', { x: 14, y: vy, width: 732, height: 66, rx: 10, style: `fill:${col(tok)};fill-opacity:.12;stroke:${col(tok)};stroke-width:1.5` }, g);
    T(g, 30, vy + 27, hide ? 'Is this a deadlock? Decide in the panel.' : stuck.length ? 'Deadlock' : cyc ? 'A circle, but not a deadlock' : 'No circle, no deadlock', { size: 16, weight: 700, fill: 'ink' });
    T(g, 30, vy + 50, hide ? 'Follow the arrows, and look for a thread that is not waiting.' : cyc ? `Circle: ${cycleText(cyc)}` : 'Every line of waiting ends at a thread that can move.');
    sync();
  }

  // ── controls
  controls.innerHTML = `
    <ul class="missions" id="ms"></ul>
    <div class="ctl-group" id="guessBox" hidden><p class="small"><b>Decide:</b> is this a deadlock?</p>
      <div class="toggle-row"><button class="chip-opt" data-guess="yes" aria-pressed="false">Yes, there is a circle</button><button class="chip-opt" data-guess="no" aria-pressed="false">No, it can clear</button></div></div>
    <div class="ctl-group"><p class="small"><b>1.</b> Which thread?</p><div class="toggle-row" id="threads"></div></div>
    <div class="ctl-group"><p class="small"><b>2.</b> What does it do?</p><div class="toggle-row" id="acts"></div></div>
    <div class="readout" id="read" aria-live="polite"></div>
    <div class="toggle-row"><button class="btn primary" id="next" hidden>Next mission</button><button class="btn chip" id="reset">Reset</button></div>
    <div class="toggle-row" id="freeBox" hidden><button class="chip-opt" data-stage="0">No rule</button><button class="chip-opt" data-stage="2">Lock order</button><button class="chip-opt" data-stage="3">Two copies</button></div>
    <p class="muted small">Simplified: a thread asks for one thing at a time, and ending a thread here is clean. In a real program it can leave half-changed data behind.</p>`;
  const $ = (q) => controls.querySelector(q);
  const say = (h) => { $('#read').innerHTML = fmt(h); };
  const ms = missionList($('#ms'), [
    { id: 'freeze', text: 'Make T1 and T2 **deadlock**. Then let T3 print.' },
    { id: 'break', text: '**Break** the deadlock.' },
    { id: 'order', text: 'Use a **lock order**: T1 and T2 both get A and B, and finish.' },
    { id: 'copies', text: 'Two copies: **decide**, then open the circle.' },
  ], () => ctx.complete('You can read a resource graph, and break or prevent a deadlock.'));

  function sync() {
    const st = STAGES[si], t = s.threads[sel], had = document.activeElement?.dataset, locked = st.id === 'copies' && guess == null;
    $('#threads').innerHTML = Object.entries(s.threads).map(([id, x]) => `<button class="chip-opt" data-thread="${id}" aria-pressed="${id === sel}" ${x.ended ? 'disabled' : ''}>${id}</button>`).join('');
    const dis = locked || t.ended ? 'disabled' : '';
    $('#acts').innerHTML = Object.keys(s.resources).map((r) => `<button class="btn chip" data-ask="${r}" ${dis}>Ask for ${r}</button>`).join('')
      + Object.keys(t.holds).map((r) => `<button class="btn chip" data-release="${r}" ${dis}>Release ${r}</button>`).join('')
      + `<button class="btn chip" id="end" ${dis}>${t.wants ? `End ${sel} by force` : `${sel} finishes`}</button>`;
    for (const k of ['thread', 'ask', 'release']) if (had?.[k]) $(`[data-${k}="${had[k]}"]`)?.focus();
    $('#guessBox').hidden = st.id !== 'copies';
    controls.querySelectorAll('[data-guess]').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.guess === guess)); b.disabled = guess != null; });
    $('#next').hidden = !(ms.has(st.id) && si < STAGES.length - 1);
    $('#freeBox').hidden = ms.count < STAGES.length;
  }

  const wokenText = (w) => (w?.length ? ` ${w.map((x) => `**${x.thread}** was waiting for ${x.resource} and gets it at once.`).join(' ')}` : '');
  function ask(r) {
    if (STAGES[si].id === 'copies' && guess == null) { say('Decide first: is this a deadlock?'); return; }
    if (s.threads[sel].ended) { say(`${sel} has ended. Choose another thread.`); return; }
    const own = s.threads[sel].holds[r], res = request(s, sel, r);
    if (!res.ok) {
      if (res.reason === 'order') { flags.refused = true; say(own ? `**Refused by the lock order.** ${sel} already holds ${r}.` : `**Refused by the lock order.** ${sel} holds a lock that comes after ${r} in the list. It must release that one first, then ask for ${r}.`); }
      else say(`**${sel} is stopped**, waiting for ${s.threads[sel].wants}. It cannot ask for anything else.`);
      return;
    }
    s = res.state; fresh = res.granted ? `r:${r}t:${sel}` : `t:${sel}r:${r}`;
    const { stuck } = deadlocked(s), cyc = findCycle(s);
    let msg = res.granted ? `**Granted.** ${r} is now held by ${sel}: the arrow goes from the box to the circle.`
      : own && s.resources[r] === 1 ? `${sel} asks for ${r}, which it **already holds**. It now waits for itself, for ever.`
        : `**${sel} waits.** No copy of ${r} is free, so the arrow goes from the circle to the box. ${stuck.includes(sel) ? (cyc?.includes(`t:${sel}`) ? 'And that closes a **circle**: a deadlock.' : 'What it needs is held inside the deadlock, so it is stuck too.') : 'Somebody at the end of the line can still move.'}`;
    after(msg);
  }
  function rel(r) {
    const res = release(s, sel, r);
    if (!res.ok) { flags.tried = true; say(`**It cannot.** ${sel} is stopped at the line that asks for ${s.threads[sel].wants}, so it never reaches the line that releases ${r}. That is **hold and wait**.`); return; }
    s = res.state; fresh = null; after(`${sel} released ${r}.${wokenText(res.woken)}`);
  }
  function end() {
    const forced = !!s.threads[sel].wants, res = endThread(s, sel);
    if (!forced && s.threads[sel].holds.A && s.threads[sel].holds.B) flags[sel] = true;
    s = res.state; fresh = null;
    const who = sel; sel = Object.keys(s.threads).find((id) => !s.threads[id].ended) ?? sel;
    after(`${forced ? `${who} was ended by force, and everything it held was taken back.` : `${who} finished and gave everything back.`}${wokenText(res.woken)}`, forced);
  }
  function after(msg, forced) {
    const id = STAGES[si].id, { stuck } = deadlocked(s), cyc = findCycle(s);
    if (id === 'freeze' && !ms.has(id) && stuck.includes('T1') && stuck.includes('T2')) {
      if (s.threads.T3.holds.Printer) { ms.done(id); msg += ' **T1 and T2 will never move again, but T3 still prints.** That is why a deadlock can look like a slow program.'; }
      else msg += s.threads.T3.wants ? ' T1 and T2 are deadlocked, and now T3 can never print. Press **Reset**, and this time let T3 ask only for the printer.' : ' Now let **T3** ask for the printer.';
    }
    if (id === 'break' && !ms.has(id) && !stuck.length) { ms.done(id); msg += ' The circle is open. The price: that thread’s work is lost, and in a real program its data may be half-changed. It is better to prevent the deadlock.'; }
    if (id === 'order' && !ms.has(id)) {
      if (flags.T1 && flags.T2) {
        if (flags.refused) {
          ms.done(id);
          const bad = allRuns({ T1: ['+A', '+B', '-B', '-A'], T2: ['+B', '+A', '-A', '-B'] }, { A: 1, B: 1 }), ok = allRuns({ T1: ['+A', '+B', '-B', '-A'], T2: ['+A', '+B', '-B', '-A'] }, { A: 1, B: 1 });
          msg += ` **Both finished.** The computer tried every order. Opposite orders: **${bad.deadlocks} of ${bad.total}** runs deadlock. One agreed order: **${ok.deadlocks} of ${ok.total}**. (These are counts of orders, not chances.)`;
        } else msg += ' Both finished. Now press **Reset** and see the rule at work: let T2 take B and then ask for A.';
      } else if (forced) msg += ' Here nobody needs to be ended by force. Press **Reset** and let each thread finish by itself.';
    }
    if (id === 'copies' && !ms.has(id) && guess != null && !cyc) { ms.done(id); msg += ' **The circle is open.** One copy came back from a thread outside it. With several copies, a circle is a warning, not proof. All set-ups are open now: explore.'; }
    say(msg); draw(); fresh = null;
  }
  function load(i) { si = i; s = STAGES[i].make(); sel = STAGES[i].sel; guess = null; flags = {}; fresh = null; draw(); say(STAGES[i].say); }

  S.on(controls, 'click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.thread) { sel = d.thread; draw(); }
    else if (d.ask) ask(d.ask);
    else if (d.release) rel(d.release);
    else if (b.id === 'end') end();
    else if (d.guess) {
      guess = d.guess; draw();
      say(`${guess === 'no' ? '**Right.**' : '**Not this time.**'} There is a circle, T1 → R1 → T3 → R2 → T1. But **T2** holds a copy of R1 and **T4** a copy of R2, and neither is waiting. Let one of them release its copy.`);
    }
    else if (d.stage) load(+d.stage);
    else if (b.id === 'next') load(si + 1);
    else if (b.id === 'reset') load(si);
  });
  load(0);
  return S;
}
