// Lab 1 · The boot timeline (2D). The machine is on top (what each part holds), the relay is below (time runs right).
// Mission 1 steps through a normal boot and asks who is in charge. Missions 2 to 4 break one thing, predict, then press power.
// Simplified: a UEFI PC running Linux, fixed example times, the initial RAM disk folded into the kernel stage.
import { createSvgStage } from '../core/stage2d.js';
import { missionList } from '../core/chart2d.js';
import { fmt } from '../ui/format.js';
import { boot } from '../sim/m1.js';

const LANES = [
  { id: 'firmware', label: 'Firmware', tok: 'part-listen' }, { id: 'loader', label: 'Bootloader', tok: 'part-find' },
  { id: 'kernel', label: 'Kernel', tok: 'part-think' }, { id: 'login', label: 'Services', tok: 'part-share' },
];
const OWNER = { memory: 0, device: 0, loader: 1, kernel: 2, login: 3 };
const BAR = { memory: 'wake|RAM', device: 'find a|bootloader', loader: 'load|kernel', kernel: 'open|folders', login: 'start services, then log in' };
const ASK = {
  memory: 'The RAM has to be made ready. Who does it?', device: 'The disks are searched for something to start. Who does it?',
  loader: 'The kernel file is copied into RAM. Who does it?', kernel: 'The main folders on the disk are opened. Who does it?',
  login: 'Background jobs start and the login screen appears. Who does it?',
};
const WHY = {
  memory: 'The **firmware** came from its own chip, so it could run while the RAM was still empty. Now the RAM is ready.',
  device: 'The **firmware** tried the disk first and found a bootloader there. It copied it into RAM and **handed over**.',
  loader: 'The **bootloader** knew where the kernel file was. It copied it into RAM and **handed over**.',
  kernel: 'The **kernel** is in charge of all the parts now. It opened the main folders, because every other program lives in them.',
  login: 'The kernel started the first **service**, which started the others. 21.0 seconds after the button, you can log in.',
};
const PARTS = [['ram', 'RAM'], ['disk', 'Disk'], ['loader', 'Bootloader on disk'], ['kernel', 'Kernel file on disk'], ['root', 'Main folders on disk']];

export function mount({ canvas, controls }, ctx) {
  const T = ctx.data.times;
  const S = createSvgStage(canvas, { width: 860, height: 790 });
  const col = S.color;
  const fresh = () => ({ ram: true, disk: true, loader: true, kernel: true, root: true, usb: false, bootOrder: ['disk', 'usb'] });
  let st = fresh(), level = 1, busy = false, guess = null, ask = 0, alive = true;
  let shown = [], tip = null, result = null, before = null;   // shown = finished events; tip = { stage, k }
  const stops = new Map();                                    // fault -> stage, single faults only

  const el = (tag, at, g) => S.el(tag, at, g);
  const txt = (g, x, y, s, { size = 14, w = 400, f = 'ink-2', a = 'start' } = {}) => el('text', { x, y, 'text-anchor': a, style: `font-size:${size}px;font-weight:${w};fill:${col(f)}`, text: s }, g);
  const rect = (g, x, y, w, h, { fill = 'surface', stroke = 'line', op = 1, dash = '', r = 8, sw = 1.5 } = {}) => el('rect', { x, y, width: Math.max(0, w), height: h, rx: r, style: `fill:${col(fill)};fill-opacity:${op};stroke:${col(stroke)};stroke-width:${sw}${dash ? `;stroke-dasharray:${dash}` : ''}` }, g);

  const g = S.group();
  const X = S.scale([0, 21], [130, 840]);
  const laneY = (i) => 306 + i * 92;

  function item(x, y, w, label, tok, state = 'ok') {
    const no = state === 'missing';
    rect(g, x, y, w, 32, { fill: no ? 'surface' : tok, op: no ? 1 : 0.22, stroke: no ? 'bad' : tok, dash: no ? '4 3' : '', r: 6 });
    txt(g, x + w / 2, y + 22, no ? `no ${label.toLowerCase()}` : label, { size: 17, a: 'middle', f: no ? 'bad' : 'ink' });
  }
  function panel(x, w, title, sub, gone) {
    rect(g, x, 40, w, 196, { fill: gone ? 'surface' : 'bg-2', stroke: gone ? 'bad' : 'line', dash: gone ? '6 4' : '', r: 12 });
    txt(g, x + w / 2, 26, title, { size: 18, w: 600, a: 'middle', f: gone ? 'bad' : 'ink' });
    txt(g, x + w / 2, 222, gone ? 'removed' : sub, { size: 17, a: 'middle', f: gone ? 'bad' : 'muted' });
  }

  function draw() {
    S.clear(g);
    const done = (s) => shown.some((e) => e.stage === s && e.ok);
    const src = result?.bootedFrom === 'usb' ? 'USB stick' : 'disk';
    // the machine
    panel(8, 134, 'Firmware chip', 'never empties'); item(16, 50, 118, 'Firmware', 'part-listen');
    panel(150, 150, 'RAM', shown.length ? 'fills during boot' : 'no power', !st.ram);
    if (st.ram) {
      const inRam = [done('device') && ['Bootloader', 'part-find'], done('loader') && ['Kernel', 'part-think'], done('login') && ['Services', 'part-share']].filter(Boolean);
      inRam.forEach(([n, t], i) => item(158, 50 + i * 39, 134, n, t));
      if (!inRam.length) txt(g, 225, 130, done('memory') ? 'ready, empty' : 'nothing useful', { size: 17, a: 'middle', f: 'muted' });
    }
    panel(308, 156, 'Disk', 'never empties', !st.disk);
    if (st.disk) [['loader', 'Bootloader', 'part-find'], ['kernel', 'Kernel', 'part-think'], ['root', 'Main folders', 'part-share']].forEach(([k, n, t], i) => item(316, 50 + i * 39, 140, n, t, st[k] ? 'ok' : 'missing'));
    rect(g, 472, 40, 138, 196, { fill: st.usb ? 'bg-2' : 'surface', dash: st.usb ? '' : '6 4', r: 12 });
    txt(g, 541, 26, 'USB stick', { size: 18, w: 600, a: 'middle', f: st.usb ? 'ink' : 'muted' });
    if (st.usb) { [['Bootloader', 'part-find'], ['Kernel', 'part-think'], ['Main folders', 'part-share']].forEach(([n, t], i) => item(480, 50 + i * 39, 122, n, t)); }
    txt(g, 541, st.usb ? 222 : 130, st.usb ? 'full system' : 'not plugged in', { size: 17, a: 'middle', f: 'muted' });
    // what you would see
    txt(g, 737, 26, 'What you see', { size: 18, w: 600, a: 'middle', f: 'ink' });
    rect(g, 624, 40, 226, 172, { fill: 'ink', stroke: 'ink', r: 10 }); rect(g, 707, 212, 60, 20, { fill: 'silver', stroke: 'silver', r: 3 });
    screenLines(done).forEach((s, i, all) => txt(g, 737, 132 - (all.length - 1) * 12 + i * 24, s, { size: 18, a: 'middle', f: 'bg', w: i ? 400 : 600 }));
    // the relay
    const owner = tip ? OWNER[tip.stage] : result?.stoppedAt ? OWNER[result.stoppedAt] : null;
    LANES.forEach((l, i) => {
      if (owner === i) rect(g, 6, laneY(i) - 9, 848, 78, { fill: l.tok, op: 0.08, stroke: 'none', r: 10 });
      txt(g, 16, laneY(i) + 37, l.label, { size: 18, w: 600, f: 'ink' });
      if (i < 3) el('line', { x1: 130, x2: 840, y1: laneY(i) + 76, y2: laneY(i) + 76, style: `stroke:${col('line')}` }, g);
    });
    [0, 6, 8.5, 12, 21].forEach((s) => {
      el('line', { x1: X(s), x2: X(s), y1: 288, y2: 654, style: `stroke:${col('scene-grid')};stroke-dasharray:4 4` }, g);
      txt(g, X(s), 678, String(s), { size: 17, a: 'middle', f: 'muted' });
    });
    txt(g, 485, 706, 'seconds after the button (example times)', { size: 17, a: 'middle', f: 'muted' });
    const bar = (stage, k, ok, live) => {
      const [a, b] = T[stage], i = OWNER[stage], w = (X(b) - X(a)) * k;
      rect(g, X(a), laneY(i), w, 60, { fill: ok ? LANES[i].tok : 'bad', op: ok ? 0.28 : 0.16, stroke: ok ? LANES[i].tok : 'bad', dash: ok ? '' : '5 4', r: 6 });
      if (!ok) txt(g, X(a) + w + 8, laneY(i) + 37, 'stopped here', { size: 19, w: 600, f: 'bad' });
      else if (!live) {
        const full = X(b) - X(a);
        const words = BAR[stage].split('|');
        words.forEach((s, j) => txt(g, X(a) + full / 2, laneY(i) + (words.length === 1 ? 36 : 26 + j * 20), s, { size: 17, a: 'middle', f: 'ink' }));
      }
    };
    shown.filter((e) => T[e.stage]).forEach((e) => bar(e.stage, e.ok ? 1 : 0.45, e.ok));
    if (tip) bar(tip.stage, tip.k, true, true);
    const line = result ? (result.stoppedAt ? `Stopped. In charge: ${LANES[OWNER[result.stoppedAt]].label.toLowerCase()}` : `Login reached. Started from the ${src}`)
      : tip ? `In charge now: ${LANES[OWNER[tip.stage]].label.toLowerCase()}` : shown.length ? 'Waiting for your answer' : 'The power is off';
    txt(g, 430, 272, line, { size: 23, w: 600, a: 'middle', f: result ? (result.stoppedAt ? 'bad' : 'good') : 'ink' });
  }
  function screenLines(done) {
    if (result?.stoppedAt) return { 'no-ram': ['(black screen)', 'often some beeps'], 'nothing-bootable': ['No bootable device'], 'no-kernel': ['Bootloader error:', 'kernel file not found'], 'no-root': ['Kernel panic:', 'no main folders'] }[result.code];
    if (done('login')) return ['Welcome', 'Password: ____'];
    if (done('kernel')) return ['Starting services…'];
    if (done('device')) return ['Loading…'];
    if (done('memory')) return ['Maker’s logo'];
    return [''];
  }

  // ── controls
  controls.innerHTML = `<style>#ms li:not(.now):not(.done){display:none}#ms li.done{padding:3px 10px}#ms li.done span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}</style><ul class="missions" id="ms"></ul><div class="readout" id="read" aria-live="polite"></div><div id="act" class="lab-controls"></div>
    <button class="btn chip" id="reset">Start this mission again</button>`;
  const read = controls.querySelector('#read'), act = controls.querySelector('#act');
  // After the first action, keep the current mission, the reason and the controls in view inside the side panel.
  let spoke = 0;
  const say = (s) => {
    read.innerHTML = fmt(s);
    if (spoke++) requestAnimationFrame(() => {
      const box = controls.closest('.lab-panel'), at = controls.querySelector('#ms .now') || read;
      if (box) box.scrollTop += at.getBoundingClientRect().top - box.getBoundingClientRect().top - 14;
    });
  };
  const ms = missionList(controls.querySelector('#ms'), [
    { id: 'normal', text: 'Walk through a normal start-up. At each stage, say **who is in charge**.' },
    { id: 'same', text: 'Find **two different faults** that stop at the **same** stage.' },
    { id: 'later', text: 'Make it stop while the **bootloader** is in charge, then while the **kernel** is.' },
    { id: 'rescue', text: 'The kernel file is gone and the disk cannot be repaired. **Reach a login screen.**' },
  ], () => ctx.complete('You can read a failed start-up.'));

  const order = ['memory', 'device', 'loader', 'kernel', 'login'];
  const removed = () => PARTS.map((p) => p[0]).filter((k) => !st[k]);

  function panelUI() {
    const f = act.contains(document.activeElement) ? document.activeElement : null;   // keep keyboard focus across redraws
    const same = f && (f.id ? `#${f.id}` : ['part', 'guess', 'who'].filter((k) => f.dataset[k]).map((k) => `[data-${k}="${f.dataset[k]}"]`)[0]);
    if (level === 1) {
      if (!shown.length) act.innerHTML = '<button class="btn primary" id="power">Press the power button</button>';
      else if (ask < 5) act.innerHTML = `<p style="font-weight:600">${ASK[order[ask]]}</p><div class="toggle-row">${LANES.map((l) => `<button class="chip-opt" data-who="${l.id}" ${busy ? 'disabled' : ''}>${l.label}</button>`).join('')}</div>`;
      else act.innerHTML = '<button class="btn primary" id="nextM">Now break something</button>';
    } else {
      const locked = level === 4;
      act.innerHTML = `
        ${locked ? '' : `<div><p style="margin-bottom:6px;font-weight:600">Parts (click to remove or refit)</p><div class="toggle-row">${PARTS.map(([k, n]) => `<button class="chip-opt" data-part="${k}" aria-pressed="${st[k]}" ${busy ? 'disabled' : ''}>${n}${st[k] ? '' : ': removed'}</button>`).join('')}</div></div>`}
        ${locked ? `<div class="toggle-row"><button class="chip-opt" id="usb" aria-pressed="${st.usb}" ${busy ? 'disabled' : ''}>${st.usb ? 'USB stick plugged in' : 'Plug in the USB stick'}</button>
          <button class="chip-opt" id="order" ${busy ? 'disabled' : ''}>Boot order: ${st.bootOrder.map((d) => (d === 'usb' ? 'USB' : 'disk')).join(', then ')} ⇄</button></div>` : ''}
        <div><p style="margin-bottom:6px;font-weight:600">Predict: where will it end?</p>
        <div class="toggle-row">${[...LANES.slice(0, 3).map((l) => [l.id, `Stops: ${l.label.toLowerCase()}`]), ['login', 'Login screen']].map(([id, n]) => `<button class="chip-opt" data-guess="${id}" aria-pressed="${guess === id}" ${busy ? 'disabled' : ''}>${n}</button>`).join('')}</div></div>
        <button class="btn primary" id="power" ${busy || !guess ? 'disabled' : ''}>Press the power button</button>`;
    }
    if (before && !busy) act.insertAdjacentHTML('afterbegin', '<button class="btn primary" id="goNext">Next mission</button>');
    if (same) act.querySelector(same)?.focus({ preventScroll: true });
  }
  const refresh = () => { draw(); panelUI(); };
  const off = () => { shown = []; tip = null; result = null; };

  async function play(stage) {
    const [a, b] = T[stage];
    await S.tween((b - a) * 130, (k) => { tip = { stage, k }; draw(); }, (k) => k);
    tip = null;
  }
  function startLevel(n) {
    level = n; off(); ask = 0; guess = null; st = fresh();
    if (n === 4) st.kernel = false;
    say({
      1: 'The laptop is off. The RAM holds nothing useful; the firmware chip and the disk hold what they always hold.',
      2: 'Everything is fitted. Remove **one** part, predict where the start-up will end, then press the button.',
      3: 'So far the firmware was always the one left holding the baton. Which part does the **bootloader** need? Which part does the **kernel** need?',
      4: 'The disk still has its bootloader, but **no kernel file**. You have a USB stick with a complete system on it.',
    }[n]);
    refresh();
  }

  async function power() {
    if (busy) return;
    if (level === 1) {
      shown = [{ stage: 'power', ok: true }];
      say('Power reaches the board. The RAM is empty, so the processor takes its first instructions from the **firmware chip**.');
      refresh(); act.querySelector('button')?.focus({ preventScroll: true }); return;
    }
    busy = true; off(); panelUI();
    const r = boot(st);
    for (const e of r.events) {
      if (e.stage !== 'power' && e.ok) await play(e.stage);
      if (!alive) return;
      shown.push(e); draw();
    }
    result = r; busy = false;
    const end = r.stoppedAt ? LANES[OWNER[r.stoppedAt]].id : 'login';
    const right = guess === end;
    guess = null;
    explain(r, right);
    refresh();
  }
  function explain(r, right) {
    const why = {
      'no-ram': 'The firmware runs from its own chip, but it could not get any RAM working. It never looked at the disk.',
      'nothing-bootable': st.disk ? 'The firmware found the disk, but **no bootloader** on it. It had nothing to hand over to.' : 'The firmware looked for a disk and found **none**. It had nothing to hand over to.',
      'no-kernel': st.usb ? 'The firmware found a bootloader on the disk, handed over, and was finished. It **never went back** to try the USB stick.' : 'The firmware found a bootloader and handed over. The **bootloader** then looked for the kernel file and it was not there.',
      'no-root': 'The kernel was loaded and running, but it could not open the **main folders**, where every other program lives.',
      login: r.bootedFrom === 'usb' ? 'The firmware tried the **USB stick first** and started the system on it. The faulty disk was never used.' : 'Nothing was missing, so every program could hand over to the next.',
    }[r.code];
    let extra = '';
    const gone = removed();
    if (gone.length > 1 && level < 4) extra = ' You removed more than one part, so only the **earliest** fault shows. Try one at a time.';
    if (gone.length === 1 && r.stoppedAt) stops.set(gone[0], r.stoppedAt);
    if (level === 2) {
      if (stops.has('disk') && stops.has('loader')) { ms.done('same'); extra = ' **No disk** and **no bootloader** stop at the same stage. The firmware asks one question, “is there something to start?”, and both answers are no.'; }
      else if (gone.length === 1 && r.stoppedAt === 'device') extra = ' Can a **different** fault leave the firmware in exactly this position?';
      else if (r.code === 'no-ram') extra = ' Is there another fault that stops at this same early point? Look for a pair elsewhere.';
    }
    if (level <= 3 && stops.has('kernel') && stops.has('root') && ms.has('same')) { ms.done('later'); extra = ' You have now stopped the relay at every runner.'; }
    if (level === 4 && r.bootedFrom === 'usb') { ms.done('rescue'); extra = ' Being plugged in was not enough: it had to come **first**.'; }
    say(`${right ? '**You predicted it.**' : '**Not what you predicted.**'} ${why}${extra}`);
    const next = level === 2 && ms.has('same') ? 3 : level === 3 && ms.has('later') ? 4 : 0;
    if (next) before = next;
  }

  S.on(controls, 'click', async (e) => {
    const b = e.target.closest('button');
    if (!b || busy) return;
    if (b.id === 'reset') { before = null; startLevel(level); return; }
    if (b.id === 'power') return power();
    if (b.id === 'nextM') return startLevel(2);
    if (b.id === 'goNext') { const n = before; before = null; return startLevel(n); }
    if (b.dataset.who) {
      const stage = order[ask];
      if (b.dataset.who !== LANES[OWNER[stage]].id) {
        const wrong = { memory: 'Nothing has been copied from the disk yet, so only the program in its own chip can be running.', device: 'No program from the disk is running yet. Who is still in charge?', loader: 'The firmware has just handed over to the program it found. Which one was that?', kernel: 'The bootloader’s only job was to load one file and hand over. What did it load?', login: 'The kernel has started ordinary background programs. What are they called?' }[stage];
        say(`Not yet. ${wrong}`); return;
      }
      busy = true; panelUI(); await play(stage); if (!alive) return;
      shown.push({ stage, ok: true }); ask += 1; busy = false; say(WHY[stage]);
      if (stage === 'login') { result = boot(fresh()); ms.done('normal'); }
      refresh(); act.querySelector('button')?.focus({ preventScroll: true }); return;
    }
    if (b.dataset.guess) guess = b.dataset.guess;
    if (b.dataset.part) { st[b.dataset.part] = !st[b.dataset.part]; off(); guess = null; say(st[b.dataset.part] ? 'Part refitted. Predict again, then press the button.' : 'Part removed. Who will need it first?'); }
    if (b.id === 'usb') { st.usb = !st.usb; off(); guess = null; say(st.usb ? 'The USB stick is in. Look at the boot order before you predict.' : 'The USB stick is out.'); }
    if (b.id === 'order') { st.bootOrder = [...st.bootOrder].reverse(); off(); guess = null; say(`The firmware will now try the **${st.bootOrder[0] === 'usb' ? 'USB stick' : 'disk'}** first.`); }
    refresh();
  });
  startLevel(1);
  return { dispose() { alive = false; S.dispose(); } };
}
