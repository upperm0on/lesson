// Lab 10: the interleaving stepper. The student chooses which thread takes the next step.
// Two threads, one shared balance, an optional lock. Rules and order counts come from sim/m10.js.
import { createSvgStage, ease } from '../core/stage2d.js';
import { missionList } from '../core/chart2d.js';
import { fmt } from '../ui/format.js';
import { WORKED, createRace, step, enabled, isDone, isCorrect, correctBalance, allOrders } from '../sim/m10.js';

const HUE = ['part-think', 'part-find'];
const SHORT = { check: 'check', acquire: 'lock', read: 'read', compute: 'calc', write: 'write', release: 'unlock' };
const lineText = (op, amount) => ({
  check: `is balance ≥ ${amount}?`, acquire: 'take the lock', read: 'register = balance',
  compute: `register = register − ${amount}`, write: `balance = register; pay ${amount}`, release: 'give the lock back',
}[op]);
const TWO = { balance: 100, amounts: [70, 60], guard: [true, true], permits: 1, check: 'outside' };
const STAGES = [
  { id: 'lose', cfg: WORKED, show: [], say: 'First run one thread completely and then the other: the balance ends at **20**. Then press **Start again** and follow the worked example: 1, 2, 2, 2, 1, 1.' },
  { id: 'other', cfg: WORKED, show: ['all'], say: 'Now find an order that ends at **50**. Which thread must write last? When you have it, press **Try every order**.' },
  { id: 'half', cfg: { ...WORKED, guard: [true, false] }, show: ['all', 'lock'], say: 'Thread 1 now takes a lock, but thread 2 does not. Can the balance still go wrong? Try to break it. Then lock both.' },
  { id: 'check', cfg: TWO, show: ['all', 'check'], say: 'New amounts: **70 and 60** from 100, so only one can be paid. Both threads use the lock, but they check the balance **before** taking it. Make the balance go below zero.' },
];

export function mount({ canvas, controls }, ctx) {
  const S = createSvgStage(canvas, { width: 760, height: 690 });
  const col = (t) => S.color(t);
  const T = (g, x, y, text, { size = 15, fill = 'ink-2', weight = 400, anchor = 'start' } = {}) =>
    S.el('text', { x, y, 'text-anchor': anchor, style: `font-size:${size}px;fill:${col(fill)};font-weight:${weight}`, text }, g);
  const R = (g, x, y, w, h, { fill = 'surface', op = 1, stroke = 'none', r = 8, width = 1.5, dash } = {}) =>
    S.el('rect', { x, y, width: w, height: h, rx: r, style: `fill:${col(fill)};fill-opacity:${op};stroke:${stroke === 'none' ? 'none' : col(stroke)};stroke-width:${width}${dash ? `;stroke-dasharray:${dash}` : ''}` }, g);
  const main = S.group(), fly = S.group();
  const PX = [14, 494], PW = 252;

  let si = 0, cfg, s, undo = [], orders = null, busy = false, epoch = 0, flags = {};

  function draw() {
    S.clear(main);
    const can = enabled(s);
    T(main, 14, 26, 'Two threads, one balance', { size: 17, weight: 600, fill: 'ink' });
    s.threads.forEach((t, i) => {
      const x = PX[i], over = t.pc >= t.program.length;
      const waiting = !over && !can.includes(i);
      R(main, x, 38, PW, 292, { fill: HUE[i], op: 0.06, stroke: HUE[i], r: 12 });
      T(main, x + 14, 60, `Thread ${i + 1}: withdraw ${t.amount}`, { size: 15, weight: 600, fill: 'ink' });
      t.program.forEach((op, k) => {
        const y = 70 + k * 30, now = !over && k === t.pc;
        const skipped = t.refused && k >= 1 && !s.history.some((h) => h.thread === i && h.op === op);
        if (now) R(main, x + 8, y, PW - 16, 28, { fill: waiting ? 'bad' : 'mark', op: waiting ? 0.14 : 1, r: 6 });
        T(main, x + 16, y + 20, skipped ? '–' : k < t.pc ? '✓' : now ? '▸' : '', { weight: 700, fill: k < t.pc ? 'good' : 'ink' });
        T(main, x + 36, y + 20, lineText(op, t.amount), { fill: k < t.pc && !now ? 'muted' : 'ink', weight: now ? 600 : 400 });
      });
      T(main, x + 14, 312, 'own register', { fill: 'muted' });
      R(main, x + 126, 288, 112, 36, { stroke: HUE[i], r: 6 });
      T(main, x + 182, 312, t.register == null ? 'empty' : String(t.register).replace('-', '−'), { anchor: 'middle', size: t.register == null ? 14 : 18, weight: 600, fill: t.register == null ? 'muted' : 'ink' });
      const st = over ? (t.refused ? 'refused: not enough' : 'done: paid') : waiting ? 'blocked: lock taken' : t.holding ? 'holds the lock' : '';
      if (st) T(main, x + 14, 276, st, { weight: 600, fill: waiting || t.refused ? 'bad' : 'ink' });
    });
    // shared memory
    const bad = isDone(s) && !isCorrect(s);
    T(main, 380, 66, 'shared memory', { anchor: 'middle', fill: 'muted' });
    R(main, 290, 78, 180, 96, { fill: bad ? 'bad' : 'paper', op: bad ? 0.16 : 1, stroke: bad ? 'bad' : 'line', r: 10 });
    T(main, 380, 102, 'balance', { anchor: 'middle' });
    T(main, 380, 146, String(s.balance).replace('-', '−'), { anchor: 'middle', size: 34, weight: 700, fill: 'ink' });
    T(main, 380, 200, `paid out so far: ${s.paid}`, { anchor: 'middle' });
    if (cfg.guard.some(Boolean)) {
      const holder = s.threads.findIndex((t) => t.holding);
      R(main, 290, 226, 180, 74, { fill: 'gold', op: s.permits ? 0.12 : 0.4, stroke: 'gold', r: 10 });
      S.el('path', { d: `M312,258 v-8 a11,11 0 0 1 22,0 ${s.permits ? 'v2' : 'v8'}`, style: `fill:none;stroke:${col('ink')};stroke-width:3` }, main);
      R(main, 307, 258, 32, 25, { fill: 'ink', r: 4 });
      T(main, 350, 260, cfg.permits === 1 ? 'one lock' : `${cfg.permits} permits`, { weight: 600, fill: 'ink' });
      T(main, 350, 281, cfg.permits === 1 ? (holder < 0 ? 'free' : `held by ${holder + 1}`) : `${s.permits} left`);
    } else T(main, 380, 250, 'no lock', { anchor: 'middle', fill: 'muted' });

    // history: what happened, in order
    T(main, 14, 356, 'What happened, in order', { size: 15, weight: 600, fill: 'ink' });
    const n = s.threads[0].program.length + s.threads[1].program.length, w = 652 / n;
    ['Thread 1', 'Thread 2', 'balance'].forEach((l, r) => T(main, 14, 388 + r * 34, l, { weight: 600 }));
    for (let k = 0; k < n; k++) {
      const h = s.history[k], x = 92 + k * w;
      [0, 1].forEach((i) => {
        const on = h?.thread === i;
        R(main, x + 1.5, 368 + i * 34, w - 3, 30, on ? { fill: HUE[i], op: 0.18, stroke: HUE[i], r: 5 } : { fill: 'bg-2', op: 0.6, r: 5 });
        if (on) T(main, x + w / 2, 388 + i * 34, SHORT[h.op], { anchor: 'middle', fill: 'ink' });
      });
      if (h) T(main, x + w / 2, 456, String(h.balance).replace('-', '−'), { anchor: 'middle', weight: 600, fill: 'ink' });
    }
    // every order
    if (orders) {
      const vals = Object.keys(orders.byBalance).map(Number).sort((a, b) => a - b);
      T(main, 14, 488, `Every possible order: ${orders.total}. ${orders.wrong ? `${orders.total - orders.wrong} right, ${orders.wrong} wrong` : 'None goes wrong'}`, { size: 15, weight: 600, fill: 'ink' });
      vals.forEach((v, i) => {
        const y = 498 + i * 30, c = orders.byBalance[v], ok = orders.orders.find((q) => q.balance === v).correct;
        T(main, 14, y + 18, `ends at ${String(v).replace('-', '−')}`, { weight: 600 });
        const bw = Math.max(6, (c / orders.total) * 440);
        R(main, 116, y, bw, 25, { fill: ok ? 'good' : 'bad', op: 0.3, stroke: ok ? 'good' : 'bad', r: 5 });
        T(main, 126 + bw, y + 18, `${c} order${c > 1 ? 's' : ''} · ${ok ? 'right' : 'wrong'}`);
      });
      T(main, 14, 498 + vals.length * 30 + 16, 'These are counts of orders, not chances: real timing is not even.', { fill: 'muted' });
    }
  }

  controls.innerHTML = `
    <ul class="missions" id="ms"></ul>
    <div class="toggle-row"><button class="btn primary" id="s1">Step thread 1</button><button class="btn primary" id="s2">Step thread 2</button></div>
    <div class="toggle-row"><button class="btn chip" id="undo">Undo</button><button class="btn chip" id="reset">Start again</button><button class="btn chip" id="all">Try every order</button></div>
    <div class="toggle-row" id="lockBox"><button class="chip-opt" data-lock="0"></button><button class="chip-opt" data-lock="1"></button></div>
    <div class="toggle-row" id="permBox"><button class="chip-opt" data-permits="1">1 permit (a lock)</button><button class="chip-opt" data-permits="2">2 permits</button></div>
    <div class="toggle-row" id="amtBox"><button class="chip-opt" data-amt="worked">30 and 50</button><button class="chip-opt" data-amt="two">70 and 60, checked</button></div>
    <div class="toggle-row" id="checkBox"><button class="chip-opt" data-check="outside">Check before the lock</button><button class="chip-opt" data-check="inside">Check inside the lock</button></div>
    <div class="readout" id="read" aria-live="polite"></div>
    <div class="toggle-row"><button class="btn primary" id="next" hidden>Next mission</button></div>
    <p class="muted small">Simplified: each step happens all at once, and a blocked thread is just passed over. Real processors and compilers may also reorder memory accesses. Real payment systems use database transactions, which apply the same idea.</p>`;
  const $ = (q) => controls.querySelector(q);
  const say = (h) => { $('#read').innerHTML = fmt(h); };
  const ms = missionList($('#ms'), [
    { id: 'lose', text: 'End at **20**, then at **70**.' },
    { id: 'other', text: 'End at **50**. Then try every order.' },
    { id: 'half', text: 'Lock **one** thread and still go wrong. Then lock **both** and try every order.' },
    { id: 'check', text: 'Check outside the lock: go **below zero**. Then move the check **inside** and try every order.' },
  ], () => ctx.complete('You found the bad orders, and took them away with one lock.'));

  function sync() {
    const st = STAGES[si], free = ms.count === STAGES.length, has = (k) => free || st.show.includes(k);
    [0, 1].forEach((i) => { $(`#s${i + 1}`).disabled = busy || s.threads[i].pc >= s.threads[i].program.length; });
    $('#undo').disabled = busy || !undo.length;
    $('#all').hidden = !has('all');
    $('#lockBox').hidden = !has('lock'); $('#checkBox').hidden = !(has('check') && cfg.check !== 'none');
    $('#permBox').hidden = !free; $('#amtBox').hidden = !free;
    controls.querySelectorAll('[data-lock]').forEach((b) => { const i = +b.dataset.lock, on = cfg.guard[i]; b.setAttribute('aria-pressed', String(on)); b.textContent = `Thread ${i + 1} ${on ? 'uses the lock' : 'ignores the lock'}`; });
    controls.querySelectorAll('[data-permits]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.permits === cfg.permits)));
    controls.querySelectorAll('[data-check]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.check === cfg.check)));
    controls.querySelectorAll('[data-amt]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.amt === 'two') === (cfg.check !== 'none'))));
    $('#next').hidden = !(ms.has(st.id) && si < STAGES.length - 1);
  }
  function restart(c) { epoch++; busy = false; S.clear(fly); if (c) { cfg = { ...cfg, ...c }; orders = null; } s = createRace(cfg); undo = []; draw(); sync(); }

  const why = (i, h, before) => {
    const t = `Thread ${i + 1}`, o = s.threads[1 - i];
    if (h.op === 'read') return `${t} copied **${h.balance}** into its own register.${o.register != null && o.pc < o.program.length && !o.holding ? ` Thread ${2 - i} still holds an older copy.` : ''}`;
    if (h.op === 'compute') return `${t} now has **${String(h.register).replace('-', '−')}** in its own register. The balance has **not** changed.`;
    if (h.op === 'write') return `${t} wrote **${String(h.balance).replace('-', '−')}** over **${before}**, and paid out ${s.threads[i].amount}.`;
    if (h.op === 'acquire') return `${t} has the lock. ${cfg.guard[1 - i] ? `Thread ${2 - i} must wait when it asks for it.` : `But thread ${2 - i} never asks for it.`}`;
    if (h.op === 'release') return `${t} gave the lock back. Now another thread may take it.`;
    return s.threads[i].refused ? `${t} saw ${h.balance}, which is less than ${s.threads[i].amount}. The withdrawal is refused.` : `${t} saw **${h.balance}** and decided there is enough.${s.threads[i].holding ? '' : ' It has no lock yet, so this can become out of date.'}`;
  };

  async function doStep(i) {
    if (busy) return;
    const r = step(s, i);
    if (!r.ok) {
      say(`**Thread ${i + 1} is blocked.** Thread ${2 - i} holds the lock, so thread ${i + 1} cannot even read the balance until it is given back.`);
      flags.blocked = true; return;
    }
    const before = s.balance, mine = epoch;
    undo.push(s); s = r.state;
    const h = s.history.at(-1);
    busy = true; sync();
    if (h.op === 'read' || h.op === 'write') {              // a number travels between balance and register
      const reg = [PX[i] + 182, 312], bal = [380, 146], [a, b] = h.op === 'read' ? [bal, reg] : [reg, bal];
      const g = S.group(fly);
      R(g, -26, -20, 52, 28, { fill: HUE[i], r: 14 }); T(g, 0, 0, String(h.register).replace('-', '−'), { anchor: 'middle', weight: 700, fill: 'accent-ink' });
      await S.tween(330, (k) => g.setAttribute('transform', `translate(${a[0] + (b[0] - a[0]) * k} ${a[1] + (b[1] - a[1]) * k})`), ease.inOut);
      g.remove();
      if (mine !== epoch) return;
    }
    busy = false; draw(); say(why(i, h, before)); if (isDone(s)) finish(); sync();
  }

  function finish() {
    const id = STAGES[si].id, right = correctBalance(s), off = s.balance - right;
    let msg;
    if (cfg.check !== 'none') msg = s.balance < 0 ? `**The balance is −${-s.balance}.** Both threads saw 100 before either subtracted, so both checks passed and ${s.paid} was paid out. The lock kept the subtractions tidy but came too late for the check.`
      : off ? `${s.paid} was paid out, but the balance says ${s.balance}. It should be ${right}.` : `Correct: ${s.paid} was paid out, ${s.balance} is left${s.threads.some((t) => t.refused) ? ', and the other withdrawal was refused' : ''}.`;
    else if (!off) msg = `**Correct: 20.** 80 was paid out and 80 was recorded. ${cfg.guard.every(Boolean) ? 'The second thread could read only after the first had written.' : 'This time nobody read an old value.'}`;
    else msg = `**The balance says ${s.balance}, but it should be 20.** 80 was paid out, and the balance stays ${off} too high. The withdrawal of ${off} was lost because thread ${off === 50 ? 1 : 2} wrote last, using an old copy.`;
    if (id === 'lose' && !ms.has(id)) {
      if (s.balance === 20) { flags.right = true; msg += ' Now press **Start again** and try 1, 2, 2, 2, 1, 1.'; }
      if (s.balance === 70) flags.wrong = true;
      if (flags.right && flags.wrong) ms.done(id);
      else if (flags.wrong) msg += ' Now run one thread completely before the other, to see the right answer.';
    }
    if (id === 'other' && !ms.has(id)) { if (s.balance === 50) { flags.fifty = true; msg += ' Now press **Try every order**.'; } other(); }
    if (id === 'half' && !ms.has(id) && off && cfg.guard.filter(Boolean).length === 1) { flags.broke = true; msg += ' One thread’s lock did not stop the other, which never asked for it. Now switch **both** on and try every order.'; }
    if (id === 'check' && !ms.has(id) && s.balance < 0) { flags.below = true; msg += ' Now move the check **inside** the lock.'; }
    say(msg);
  }
  const other = () => { if (flags.fifty && flags.all) ms.done('other'); };

  function every() {
    orders = allOrders(cfg); draw();
    const id = STAGES[si].id; let msg;
    if (!orders.wrong) msg = `**All ${orders.total} possible orders end correctly.** ${cfg.check === 'inside' ? 'Whoever is first is paid. The other then checks the new balance and is refused.' : 'With one lock around all three steps, the only question left is who goes first.'}`;
    else msg = `Of **${orders.total}** possible orders, only **${orders.total - orders.wrong}** end correctly. ${cfg.guard.some(Boolean) ? (cfg.permits > 1 ? 'Two permits let both threads in together, so the lock protects nothing.' : cfg.check === 'outside' ? 'In most of them both checks pass before anybody subtracts.' : 'A lock that one thread ignores still leaves gaps.') : 'They are the two in which one thread finishes before the other starts.'}`;
    if (id === 'other' && !ms.has(id)) { flags.all = true; other(); if (!flags.fifty) msg += ' Now find one that ends at 50 yourself.'; }
    if (id === 'half' && !ms.has(id) && cfg.guard.every(Boolean)) { if (flags.broke) ms.done(id); else msg += ' First, though, show that locking only one thread goes wrong.'; }
    if (id === 'check' && !ms.has(id) && cfg.check === 'inside') { if (flags.below) { ms.done(id); msg += ' All controls are open now. Try **2 permits**.'; } else msg += ' First, though, make it go below zero with the check outside.'; }
    say(msg); sync();
  }
  function load(i) { si = i; cfg = { ...STAGES[i].cfg }; orders = null; flags = {}; restart(); say(STAGES[i].say); }

  S.on(controls, 'click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (b.id === 's1' || b.id === 's2') doStep(+b.id[1] - 1);
    else if (b.id === 'undo') { s = undo.pop(); draw(); sync(); say('One step back.'); }
    else if (b.id === 'reset') { restart(); say('Back to a balance of 100. Choose who goes first.'); }
    else if (b.id === 'all') every();
    else if (b.id === 'next') load(si + 1);
    else if (d.lock) { const g = [...cfg.guard]; g[+d.lock] = !g[+d.lock]; restart({ guard: g }); say(g.every(Boolean) ? 'Both threads use the **same** lock now. Step thread 1 once, then try thread 2. Then try every order.' : g.some(Boolean) ? 'Only one thread uses the lock.' : 'Nobody uses the lock.'); }
    else if (d.permits) { restart({ permits: +d.permits }); say(+d.permits === 2 ? 'Now it is a semaphore that starts at 2: two threads may be inside together.' : 'One permit: it works as a lock.'); }
    else if (d.amt) { restart(d.amt === 'two' ? { ...TWO } : { ...WORKED, guard: cfg.guard }); say('New amounts. Start stepping.'); }
    else if (d.check) { restart({ check: d.check }); say(d.check === 'inside' ? 'The check now comes **after** taking the lock. Step both threads, then try every order.' : 'The check now comes **before** the lock.'); }
  });
  load(0);
  return S;
}
