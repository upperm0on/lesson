// Lab 14 · Who may, and who falls (2D).
// Missions 1 and 2: nine permission bits against four users. Missions 3 and 4: apps on one server, and crashes.
import { createSvgStage } from '../core/stage2d.js';
import { missionList } from '../core/chart2d.js';
import { fmt } from '../ui/format.js';
import { toOctal, toText, whichClass, mayAccess, WORKED_FILE, USERS, HOST, packing, mostThatFit, crash } from '../sim/m14.js';

const CLS = [['owner', 'part-think'], ['group', 'part-find'], ['others', 'part-test']];
const OPS = [['r', 'read'], ['w', 'write'], ['x', 'run']];
const PEOPLE = ['ama', 'kofi', 'esi'];
const KINDS = { vms: 'One VM for each app', containers: 'Containers', mixed: 'Containers in VMs' };
const n = (v) => v.toLocaleString('en-GB');

export function mount({ canvas, controls }, ctx) {
  const S = createSvgStage(canvas, { width: 640, height: 600 });
  const g = S.group();
  let view = 'perm', unlocked = 1;

  const T = (x, y, s, { size = 13.5, weight = 400, fill = 'ink-2', anchor = 'start' } = {}, p = g) => S.el('text', { x, y, 'text-anchor': anchor, style: `font-size:${size}px;font-weight:${weight};fill:${S.color(fill)}`, text: s }, p);
  const R = (x, y, w, h, { fill = 'surface', op = 1, stroke = 'line', width = 1.5, r = 6, dash } = {}, p = g) => S.el('rect', { x, y, width: w, height: h, rx: r, style: `fill:${S.color(fill)};fill-opacity:${op};stroke:${stroke === 'none' ? 'none' : S.color(stroke)};stroke-width:${width}${dash ? `;stroke-dasharray:${dash}` : ''}` }, p);

  // ── state
  let mode, shown, guess, tried, seen, kind, apps, perVm, target, lost, lostWhat, flags;
  function start() {
    mode = WORKED_FILE.mode; shown = false; tried = null; seen = new Set();
    guess = Object.fromEntries(PEOPLE.map((p) => [p, new Set()]));
    kind = 'vms'; apps = 4; perVm = 1; target = 1; lost = []; lostWhat = null; flags = new Set();
  }
  start();
  const file = () => ({ ...WORKED_FILE, mode });

  // ── view 1: permissions
  function drawPerm() {
    S.clear(g);
    const text = toText(mode), locked = unlocked < 2;
    T(14, 28, 'report.sh', { size: 19, weight: 700, fill: 'ink' });
    T(118, 28, 'owner: ama', { size: 15 }); T(214, 28, 'group: src', { size: 15 });
    T(626, 30, `${text}  =  ${mode}`, { size: 21, weight: 700, fill: 'ink', anchor: 'end' });
    CLS.forEach(([name, tok], gi) => {
      const x = 14 + gi * 208, part = text.slice(gi * 3, gi * 3 + 3), used = tried && whoUses(tried.user) === name;
      R(x, 46, 198, 122, { fill: tok, op: used ? 0.3 : 0.12, stroke: tok, width: used ? 3.5 : 1.5, r: 10 });
      T(x + 12, 68, name, { size: 15, weight: 600, fill: 'ink' });
      T(x + 186, 68, [...part].map((ch, i) => (ch === '-' ? 0 : [4, 2, 1][i])).join(' + ') + ` = ${mode[gi]}`, { size: 14, fill: 'ink', anchor: 'end' });
      OPS.forEach(([op, word], i) => {
        const on = part[i] !== '-', b = S.group(g);
        R(x + 10 + i * 61, 80, 56, 76, { fill: on ? 'surface' : 'bg-2', stroke: on ? tok : 'muted', width: on ? 2.5 : 1.5, dash: on ? undefined : '4 3', r: 8 }, b);
        T(x + 38 + i * 61, 114, on ? op : '-', { size: 24, weight: 700, fill: on ? 'ink' : 'muted', anchor: 'middle' }, b);
        T(x + 38 + i * 61, 144, word, { fill: on ? 'ink' : 'muted', anchor: 'middle' }, b);
        b.id = `bit-${name}-${op}`;
        b.setAttribute('role', 'button'); b.setAttribute('aria-label', `${name} may ${word}: ${on ? 'yes' : 'no'}`); b.setAttribute('aria-pressed', String(on));
        if (locked) b.setAttribute('aria-disabled', 'true');
        else S.pick(b, () => { flip(gi, i); document.getElementById(b.id)?.focus({ preventScroll: true }); });
      });
    });
    T(14, 206, 'Who is asking', { size: 15, weight: 600, fill: 'ink' });
    T(248, 206, 'letters used', { size: 14, fill: 'muted' });
    OPS.forEach(([, w], i) => T(436 + i * 76, 206, w, { size: 14, fill: 'muted', anchor: 'middle' }));
    USERS.forEach((u, r) => {
      const y = 216 + r * 66, cls = u.name === 'root' ? 'root' : whichClass(file(), u), tok = CLS.find(([c]) => c === cls)?.[1] || 'muted';
      R(14, y, 612, 58, { stroke: tried?.user === u.name ? 'ink-2' : 'line', width: tried?.user === u.name ? 2.5 : 1.5, r: 10 });
      S.el('circle', { cx: 42, cy: y + 22, r: 8, style: `fill:${S.color(shown ? tok : 'muted')}` }, g);
      S.el('path', { d: `M29,${y + 48} q13,-24 26,0 z`, style: `fill:${S.color(shown ? tok : 'muted')}` }, g);
      T(68, y + 26, u.name, { size: 16, weight: 700, fill: 'ink' });
      T(68, y + 46, { ama: 'owner, and in src', kofi: 'in the group src', esi: 'not in src', root: 'the administrator' }[u.name]);
      if (shown) { R(248, y + 14, 106, 30, { fill: tok, op: 0.2, stroke: tok }); T(301, y + 34, cls === 'root' ? 'no check' : cls, { size: 14, weight: 600, fill: 'ink', anchor: 'middle' }); } else T(301, y + 36, '?', { size: 18, fill: 'muted', anchor: 'middle' });
      OPS.forEach(([op], i) => {
        const x = 408 + i * 76;
        if (!shown) { R(x, y + 12, 56, 34, { fill: 'bg-2' }); T(x + 28, y + 35, '?', { size: 16, fill: 'muted', anchor: 'middle' }); return; }
        const ok = mayAccess(file(), u, op).allowed, hot = tried?.user === u.name && tried.op === op;
        R(x, y + 12, 56, 34, { fill: ok ? 'good' : 'bad', op: 0.16, stroke: hot ? 'ink' : ok ? 'good' : 'bad', width: hot ? 3 : 1.5 });
        T(x + 28, y + 35, ok ? 'yes' : 'no', { size: 15, weight: 700, fill: 'ink', anchor: 'middle' });
      });
    });
    T(14, 502, locked ? 'The bits are locked for now. You will flip them in mission 2.' : 'Click a letter to switch it on or off.', { fill: 'muted' });
  }
  const whoUses = (name) => (name === 'root' ? 'root' : whichClass(file(), USERS.find((u) => u.name === name)));

  // ── view 2: the server
  const opts = () => ({ perVm: kind === 'mixed' ? perVm : 1 });
  function drawServer() {
    S.clear(g);
    const p = packing(kind, apps, opts()), unit = kind === 'containers' ? HOST.app + HOST.box : 0;
    T(14, 28, `${apps} app${apps > 1 ? 's' : ''} · ${KINDS[kind]}${kind === 'mixed' ? `, ${perVm} in each` : ''}`, { size: 18, weight: 700, fill: 'ink' });
    T(626, 28, `kernels running: ${p.kernels}`, { size: 15, weight: 600, fill: 'ink', anchor: 'end' });
    // memory, to scale: 16,384 MiB in 612 px
    const X = (m) => (m / HOST.ram) * 612;
    const over = p.used > p.available;
    R(14, 42, 612, 34, { fill: 'bg-2', stroke: 'ink-2' });
    R(14, 42, X(HOST.system), 34, { fill: 'hot', op: 0.3, stroke: 'none' });
    const kernels = p.vms * HOST.guest, room = p.available;
    const kw = X(Math.min(kernels, room)), aw = X(Math.min(p.used - kernels, Math.max(0, room - kernels)));
    if (kw) R(14 + X(HOST.system), 42, kw, 34, { fill: 'part-think', op: 0.35, stroke: 'none', r: 0 });
    if (aw) R(14 + X(HOST.system) + kw, 42, aw, 34, { fill: 'lake', op: 0.6, stroke: 'none', r: 0 });
    R(14, 42, 612, 34, { fill: 'none', op: 0, stroke: over ? 'bad' : 'ink-2', width: over ? 3 : 1.5 });
    [['hot', 0.3, 'host system'], ...(p.vms ? [['part-think', 0.35, 'guest systems']] : []), ['lake', 0.6, 'apps']].forEach(([tok, op, s], i) => { R(14 + i * 122, 86, 14, 14, { fill: tok, op, stroke: tok, r: 3 }); T(34 + i * 122, 98, s); });
    T(626, 98, `${n(p.used)} of ${n(p.available)} MiB: ${over ? 'does not fit' : 'fits'}`, { size: 15, weight: 700, fill: over ? 'bad' : 'good', anchor: 'end' });

    // the building
    const bx = 14, by = 114, bw = 612, bh = 326;
    const hostDown = lostWhat === 'host-kernel';
    if (kind === 'containers') {
      const cols = Math.min(12, Math.max(6, Math.ceil(Math.sqrt(apps * 1.9)))), rows = Math.ceil(apps / cols), w = Math.min(84, bw / cols), h = Math.min(62, bh / rows), x0 = bx + (bw - w * cols) / 2, y0 = by + bh - rows * h;
      for (let i = 0; i < apps; i++) cell(x0 + (i % cols) * w, y0 + Math.floor(i / cols) * h, w - 6, h - 6, i + 1, (i + 1) * unit > p.available, true);
    } else {
      const v = p.layout.length, cols = Math.min(v, v <= 4 ? v : v <= 10 ? 5 : v <= 18 ? 6 : 8), rows = Math.ceil(v / cols), w = Math.min(196, bw / cols), h = Math.min(170, bh / rows), x0 = bx + (bw - w * cols) / 2, y0 = by + bh - rows * h;
      let used = 0;
      p.layout.forEach((list, i) => {
        used += HOST.guest + list.length * (HOST.app + (kind === 'mixed' ? HOST.box : 0));
        const noRoom = used > p.available, x = x0 + (i % cols) * w, y = y0 + Math.floor(i / cols) * h, down = !noRoom && (hostDown || (lostWhat === 'guest-kernel' && list.includes(target)));
        const W = w - 6, H = h - 6, kh = Math.min(26, H * 0.36), inner = H - kh - 8;
        const G = S.group(g);
        R(x, y, W, H, { stroke: noRoom ? 'bad' : 'part-think', dash: noRoom ? '5 4' : undefined, width: 1.8 }, G);
        R(x + 4, y + H - kh - 3, W - 8, kh, { fill: down ? 'bad' : noRoom ? 'bg-2' : 'part-think', op: down ? 0.45 : noRoom ? 1 : 0.22, stroke: 'none', r: 4 }, G);
        T(x + W / 2, y + H - kh / 2 + 2, down ? 'stopped' : W > 84 ? 'own kernel' : 'kernel', { size: 13, fill: noRoom ? 'muted' : 'ink', anchor: 'middle' }, G);
        const c = Math.max(1, Math.min(list.length, Math.floor((W - 8) / 30))), rr = Math.ceil(list.length / c), cw = Math.min(48, (W - 8) / c), ch = Math.min(38, inner / rr);
        list.forEach((a, k) => cell(x + (W - c * cw) / 2 + (k % c) * cw + 1.5, y + H - kh - 6 - (rr - Math.floor(k / c)) * ch, cw - 3, ch - 3, a, noRoom, kind === 'mixed', G));
      });
    }
    const y = by + bh + 6;
    R(14, y, 612, 32, { fill: hostDown ? 'bad' : 'hot', op: hostDown ? 0.45 : 0.22, stroke: hostDown ? 'bad' : 'hot' });
    T(320, y + 21, hostDown ? 'host kernel: crashed' : kind === 'containers' ? 'host kernel, shared by every container' : 'host kernel with the hypervisor', { size: 14, weight: 600, fill: 'ink', anchor: 'middle' });
    R(14, y + 38, 612, 28, { fill: 'bg-2', stroke: 'ink-2' });
    T(320, y + 57, `one real computer, ${n(HOST.ram)} MiB (16 GB) of memory`, { size: 14, fill: 'ink', anchor: 'middle' });
  }
  function cell(x, y, w, h, id, noRoom, walled, p = g) {
    const dead = lost.includes(id), sel = id === target && unlocked >= 4 && !lostWhat, b = S.group(p);
    R(x, y, w, h, { fill: noRoom ? 'surface' : dead ? 'bad' : 'lake', op: noRoom ? 1 : dead ? 0.4 : 0.4, stroke: noRoom ? 'bad' : sel ? 'ink' : dead ? 'bad' : walled ? 'part-find' : 'lake', dash: noRoom || walled ? '4 3' : undefined, width: sel ? 3 : 1.5, r: 5 }, b);
    T(x + w / 2, y + h / 2 + 5, dead ? '✗' : String(id), { size: h < 22 ? 12.5 : 14, weight: 600, fill: noRoom ? 'muted' : 'ink', anchor: 'middle' }, b);
    if (unlocked >= 4 && !noRoom) { b.dataset.app = id; b.setAttribute('role', 'button'); b.setAttribute('aria-label', `app ${id}`); S.pick(b, () => { target = id; lost = []; lostWhat = null; render(); say(`App ${id} is chosen. The two smaller crashes will hit it, or the VM it is in.`); }); }
  }
  const draw = () => (view === 'perm' ? drawPerm() : drawServer());

  // ── controls
  const chip = (attr, label) => `<button class="chip-opt" ${attr}>${label}</button>`;
  controls.innerHTML = `
    <p class="slot-l" id="msN"></p>
    <ul class="missions" id="ms"></ul>
    <div class="readout" id="read" aria-live="polite"></div>
    <button class="btn primary" id="nextMission" hidden></button>
    <div class="toggle-row" role="group" aria-label="Part of the lab">${chip('data-view="perm"', 'Permissions')}${chip('data-view="server"', 'Server')}</div>
    <div class="lab-controls" id="guessBox">
      <span class="slot-l">Your prediction for 750: press what each may do</span>
      ${PEOPLE.map((p) => `<div class="toggle-row" style="align-items:center"><b style="width:44px">${p}</b>${OPS.map(([o, w]) => chip(`data-guess="${p}-${o}"`, w)).join('')}</div>`).join('')}
      <button class="btn primary" id="checkGuess">Test my prediction</button>
    </div>
    <div class="lab-controls" id="tryBox">
      <div><span class="slot-l">Who tries</span><div class="toggle-row">${USERS.map((u) => chip(`data-user="${u.name}"`, u.name)).join('')}</div></div>
      <div><span class="slot-l">To do what (each press is one try)</span><div class="toggle-row">${OPS.map(([o, w]) => `<button class="btn" data-op="${o}">${w}</button>`).join('')}</div></div>
    </div>
    <div class="lab-controls" id="packBox">
      <div><span class="slot-l">How the apps are kept apart</span><div class="toggle-row">${Object.entries(KINDS).map(([k, l]) => chip(`data-kind="${k}"`, l)).join('')}</div></div>
      <label class="slider"><span>Apps on this server</span><input type="range" id="apps" min="1" max="30" step="1"><output id="appsO"></output></label>
      <label class="slider" id="perBox"><span>Apps in each VM</span><input type="range" id="per" min="2" max="10" step="1"><output id="perO"></output></label>
    </div>
    <div class="lab-controls" id="crashBox">
      <span class="slot-l">Crash something (app <span id="tgt"></span>; click another to choose it)</span>
      <div class="toggle-row"><button class="btn" data-crash="app">The app</button><button class="btn" data-crash="guest-kernel">Its VM’s kernel</button><button class="btn" data-crash="host-kernel">The host kernel</button><button class="btn ghost" id="repair">Repair all</button></div>
    </div>
    <button class="btn ghost sm" id="reset">Start the lab again</button>
    <p class="muted small" id="note"></p>`;
  const $ = (q) => controls.querySelector(q), $$ = (q) => [...controls.querySelectorAll(q)];
  const say = (h) => { $('#read').innerHTML = fmt(h); };
  const MS = [
    { id: 'read', text: 'Read 750: predict what ama, kofi and esi may do, then test it.' },
    { id: 'set', text: 'Set the bits so that ama reads and writes, kofi only reads, and esi gets nothing. Then set 470 and let ama try to write.' },
    { id: 'fit', text: 'Put 20 apps on the 16 GB server: first with a VM for each, then as containers.' },
    { id: 'fall', text: 'Fit 30 apps so that one VM’s kernel crash stops at most 10. Then crash the host kernel.' },
  ];
  const ms = missionList($('#ms'), MS, () => ctx.complete('You can say who may, and who falls.'));
  function finish(id) {
    if (!ms.done(id)) return;
    unlocked = Math.max(unlocked, MS.findIndex((m) => m.id === id) + 2);
    $('#nextMission').hidden = unlocked > 4; $('#nextMission').textContent = `Go to mission ${unlocked}`;
  }
  let user = 'ama';
  function sync() {
    const free = unlocked > 4, waiting = !$('#nextMission').hidden, now = waiting ? unlocked - 1 : unlocked;
    $$('#ms li').forEach((li, i) => { li.hidden = !free && i + 1 !== now; });      // one mission at a time
    $('#msN').textContent = free ? 'All four missions done. Try anything you like.' : `Mission ${now} of 4`;
    $$('[data-view]').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.view === view)); b.disabled = b.dataset.view === 'server' && unlocked < 3; });
    const perm = view === 'perm';
    $('#guessBox').hidden = !perm || unlocked > 1; $('#tryBox').hidden = !perm || unlocked < 2;
    $('#packBox').hidden = perm; $('#crashBox').hidden = perm || unlocked < 4;
    $$('[data-guess]').forEach((b) => { const [p, o] = b.dataset.guess.split('-'); b.setAttribute('aria-pressed', String(guess[p].has(o))); });
    $$('[data-user]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.user === user)));
    $$('[data-kind]').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.kind === kind)); b.hidden = b.dataset.kind === 'mixed' && unlocked < 4; });
    $('#apps').max = kind === 'containers' ? 60 : 30; $('#apps').value = apps; $('#appsO').textContent = apps;
    $('#perBox').hidden = kind !== 'mixed'; $('#per').value = perVm; $('#perO').textContent = perVm;
    $('#tgt').textContent = target;
    const fits = packing(kind, apps, opts()).fits;
    $$('[data-crash]').forEach((b) => { b.disabled = !fits || (b.dataset.crash === 'guest-kernel' && kind === 'containers'); });
    $('#repair').disabled = !lostWhat;
    $('#note').textContent = perm ? 'Simplified: only the nine basic bits. Real systems add access lists, special bits and extra rules. Root cannot run a file that nobody may run.'
      : `Simplified: memory only, and each VM’s memory is counted as fully reserved. ${n(HOST.guest)} MiB for a guest is Ubuntu’s stated minimum for its cloud image. The app size (${HOST.app} MiB) is a lab choice, and the extra ${HOST.box} MiB per container is our own assumption, not a measured figure. Crashes are certain here; a real kernel often survives an error.`;
  }
  const render = () => { draw(); sync(); };

  // permissions
  $$('[data-guess]').forEach((b) => b.addEventListener('click', () => { const [p, o] = b.dataset.guess.split('-'); if (guess[p].has(o)) guess[p].delete(o); else guess[p].add(o); sync(); }));
  $('#checkGuess').addEventListener('click', () => {
    const wrong = [];
    for (const p of PEOPLE) for (const [o, w] of OPS) { const ok = mayAccess(file(), USERS.find((u) => u.name === p), o).allowed; if (ok !== guess[p].has(o)) wrong.push([p, w, ok]); }
    if (wrong.length) {
      const [p, w, ok] = wrong[0], c = whoUses(p);
      say(`${9 - wrong.length} of 9 right. Look at **${p}** again: the first kind that fits is **${c}**, and those letters are \`${toText(mode).slice({ owner: 0, group: 3, others: 6 }[c]).slice(0, 3)}\`. So ${p} ${ok ? 'may' : 'may not'} ${w}. Correct your prediction and test again.`);
    } else {
      shown = true; finish('read');
      say('**All nine right.** Ama uses the owner’s letters, kofi the group’s, esi the others’. Root is not checked for reading and writing.');
    }
    render();
  });
  function flip(gi, i) {
    const t = [...toText(mode)], k = gi * 3 + i;
    t[k] = t[k] === '-' ? 'rwx'[i] : '-';
    mode = toOctal(t.join('')); tried = null;
    if (mode === '640') { seen.add('640'); say('**640.** Ama reads and writes, kofi reads, esi gets nothing. Nobody may run it now, not even root. Next, set **470**: owner `r--`, group `rwx`, others `---`.'); }
    else if (mode === '470' && seen.has('640')) say('**470.** Kofi may now do everything. Ama owns the file and is in the group too. Will she be able to write? Choose **ama** and press **write**.');
    else say(`The mode is now **${mode}**: \`${toText(mode)}\`. ${seen.has('640') ? 'You are looking for 470.' : 'You need read and write for the owner, read for the group, and nothing for the others.'}`);
    render();
  }
  $$('[data-user]').forEach((b) => b.addEventListener('click', () => { user = b.dataset.user; tried = null; render(); }));
  $$('[data-op]').forEach((b) => b.addEventListener('click', () => {
    const op = b.dataset.op, u = USERS.find((x) => x.name === user), r = mayAccess(file(), u, op), word = OPS.find(([o]) => o === op)[1];
    tried = { user, op };
    const letters = { owner: 0, group: 3, others: 6 }[r.used];
    if (user === 'root') say(r.allowed ? `Root may ${word}. Root is not checked against the nine letters.` : 'Refused, even for root: a file with no **x** anywhere cannot be run by anyone.');
    else say(`${user} uses the **${r.used}** letters, \`${toText(mode).slice(letters, letters + 3)}\`: to ${word} is **${r.allowed ? 'allowed' : 'refused'}**.${mode === '470' && user === 'ama' && op === 'w' ? ' The group could write, and ama is in the group. But the owner fits her first, and the kernel looks no further.' : ''}`);
    if (seen.has('640') && mode === '470' && user === 'ama' && op === 'w') finish('set');
    render();
  }));

  // the server
  function packed() {
    lost = []; lostWhat = null; target = Math.min(target, apps);
    const p = packing(kind, apps, opts()), most = mostThatFit(kind, opts());
    if (apps === 20 && kind === 'vms') flags.add('v20');
    if (apps === 20 && kind === 'containers') flags.add('c20');
    if (kind === 'vms') say(`${apps} × (${n(HOST.guest)} + ${HOST.app}) = **${n(p.used)} MiB**${p.fits ? ', which fits.' : `, and only ${n(p.available)} are free.`} Four fifths of it goes to the guest systems. At most **${most}** apps fit this way.${apps === 20 ? ' Now switch to **Containers**.' : ''}`);
    else if (kind === 'containers') say(`${apps} × (${HOST.app} + ${HOST.box}) = **${n(p.used)} MiB**${p.fits ? ', which fits.' : ', too much.'} There is one kernel for all of them. Up to **${most}** would fit.${flags.has('v20') || apps !== 20 ? '' : ' Now see what the same 20 need as VMs.'}`);
    else say(`${p.vms} VMs × ${n(HOST.guest)} + ${apps} × ${HOST.app + HOST.box} = **${n(p.used)} MiB**${p.fits ? `, which fits. One guest kernel carries up to ${Math.min(perVm, apps)} apps.` : `. Too much: only ${n(p.available)} are free. Fewer VMs would save memory.`}${apps === 30 && p.fits && !flags.has('g') ? ' Now crash **its VM’s kernel**.' : ''}`);
    if (flags.has('v20') && flags.has('c20')) finish('fit');
    render();
  }
  $$('[data-kind]').forEach((b) => b.addEventListener('click', () => { kind = b.dataset.kind; if (kind === 'mixed' && perVm < 2) perVm = 3; if (kind !== 'containers') apps = Math.min(apps, 30); packed(); }));
  $('#apps').addEventListener('input', (e) => { apps = +e.target.value; packed(); });
  $('#per').addEventListener('input', (e) => { perVm = +e.target.value; packed(); });
  $$('[data-crash]').forEach((b) => b.addEventListener('click', () => {
    const what = b.dataset.crash;
    lost = crash(kind, apps, what, { app: target, ...opts() }); lostWhat = what;
    if (what === 'app') say(`App ${target} stops, and **only** that one. ${kind === 'containers' ? 'Sharing a kernel does not mean sharing an app’s mistakes: the walls hold.' : 'Its kernel cleans up and carries on.'}`);
    else if (what === 'guest-kernel') {
      const ok = kind === 'mixed' && apps === 30 && lost.length <= 10;
      if (ok) flags.add('g');
      say(`The kernel inside one VM is gone, so everything standing on it stops: **${lost.length} app${lost.length > 1 ? 's' : ''}**. The other ${apps - lost.length} have other kernels.${ok ? ' That meets the target. Now crash **the host kernel**.' : unlocked === 4 ? ' The target is 30 apps, with containers in VMs.' : ''}`);
    } else {
      say(`**All ${apps} stop.** ${kind === 'containers' ? 'The kernel they shared is gone, and the walls with it.' : 'Every guest kernel stood on this one. A house each does not help when the ground goes.'} To survive this you need a second computer.`);
      if (flags.has('g') && kind === 'mixed' && apps === 30) finish('fall');
    }
    render();
  }));
  $('#repair').addEventListener('click', () => { lost = []; lostWhat = null; render(); say('Everything is running again.'); });

  $$('[data-view]').forEach((b) => b.addEventListener('click', () => { view = b.dataset.view; render(); }));
  $('#nextMission').addEventListener('click', () => {
    $('#nextMission').hidden = true; tried = null;
    if (unlocked === 2) { view = 'perm'; say('Now the letters are switches. Click them on the picture. Ama should read and write, kofi only read, esi nothing.'); }
    if (unlocked === 3) { view = 'server'; kind = 'vms'; apps = 4; lost = []; lostWhat = null; say('Four apps, each in its own VM. Look how much of the bar is guest systems, then raise the apps to **20**.'); }
    if (unlocked === 4) { view = 'server'; kind = 'mixed'; perVm = 3; apps = 30; packed(); return; }
    render();
  });
  $('#reset').addEventListener('click', () => { start(); user = 'ama'; view = 'perm'; shown = unlocked > 1; $('#nextMission').hidden = unlocked < 2 || unlocked > 4; render(); say('Back to `report.sh` with mode 750.'); });

  render();
  say('This is the file from the worked example. Each letter is worth 4, 2 or 1, which gives 750. Fill in your prediction for all three people.');
  return S;
}
