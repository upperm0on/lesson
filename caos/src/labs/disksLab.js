// Lab 13 · Inside a hard disk. The only 3D lab of the course: platter, tracks, arm and head are real places.
// 3D part: every mark lies on its true track and at its true angle, and the arm swings on a real pivot.
// Flat part: things that have no place in space (records, journal, times) are drawn as a plain diagram above it.
import { createStage, THREE } from '../core/stage3d.js';
import { createSvgStage } from '../core/stage2d.js';
import { missionList } from '../core/chart2d.js';
import { esc, fmt } from '../ui/format.js';
import { DISK, revolutionMs, readBlocks, PACKED, SCATTERED, QUEUE, headPath, startFs, readFile, link, unlink, trim, eraseCells, overwrite, recoverable, JOURNAL_STEPS, crashAfter } from '../sim/m13.js';

// ── geometry of the disk (one unit is about 16 mm; proportions follow a 3.5-inch drive)
const OUT = 3, IN = 1.1, PIVOT = 4, ARM = 3.4, BETA = (40 * Math.PI) / 180, TOP = 0.1;
const radius = (track) => OUT - 0.06 - (track / (DISK.tracks - 1)) * (OUT - 0.12 - IN);       // track 0 is at the edge
const tipAngle = (track) => { const r = radius(track); return BETA - Math.acos((PIVOT ** 2 + r * r - ARM ** 2) / (2 * PIVOT * r)); };
const TURN = Math.PI * 2;

const RULES = { fcfs: 'As they arrive', sstf: 'Shortest seek first', scan: 'SCAN', look: 'LOOK' };
const MODES = { none: 'No journal', writeback: 'Writeback', ordered: 'Ordered', journal: 'Full journal' };
const STEP = { D: ['data', 'into block 32'], I: ['inode', 'lists block 32'], B: ['free map', '32 is taken'], commit: ['commit', '“note complete”'], 'log I B': ['note', 'inode, map'], 'log D I B': ['note', 'data, inode, map'] };
const VERDICT = {
  old: ['old', 'good', 'The file is as it was before. The new text is lost, and the records agree.'],
  saved: ['saved', 'good', 'The new text is in the file, and the records agree.'],
  broken: ['broken', 'bad', 'The records disagree: the inode uses block 32, but the map says it is free.'],
  garbage: ['old junk', 'warn', 'The records agree, but the file shows whatever was in block 32 before.'],
};
const verdict = (r) => (!r.consistent ? 'broken' : r.garbage ? 'garbage' : r.saved ? 'saved' : 'old');
const ms1 = (v) => v.toFixed(1);

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  // ── the canvas holds two stages, one above the other (the fixed Next bar can cover the bottom edge, so the plain diagram goes on top)
  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-start;background:var(--surface);border-radius:inherit;overflow:hidden';
  const top = document.createElement('div'), flat = document.createElement('div');
  top.style.cssText = 'flex:1 1 0;min-height:0;background:var(--bg-2)';
  flat.style.cssText = 'flex:none;width:100%;min-height:0';
  wrap.append(flat, top); canvas.prepend(wrap);
  const hint = canvas.querySelector('.lab-hint');
  if (hint) { hint.style.cssText = 'left:14px;top:10px;bottom:auto'; }
  const S = createSvgStage(flat, { width: 640, height: 250 });
  const g = S.group();
  let S3 = null;
  try { S3 = createStage(top, { camera: [0.4, 8.6, 6.8], target: [0.4, 0, 1.2], minDistance: 4, maxDistance: 16, fitAspect: 1.55 }); }
  catch (e) { top.innerHTML = '<p class="muted" style="padding:24px">The 3D disk needs WebGL, which is turned off here. The diagram above still works.</p>'; }
  if (hint) top.append(hint);
  let alive = true, busy = false, view = 'read', unlocked = 1;

  // ── 3D: platter, arm, marks
  const spin = S3 && new THREE.Group(), fixed = S3 && new THREE.Group(), armG = S3 && new THREE.Group();
  let tiles = [], headTrack = QUEUE.start, headLabel = null;
  const at = (r, a, y = TOP) => new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a));
  if (S3) {
    S3.scene.add(spin, fixed, armG);
    const platter = new THREE.Mesh(new THREE.CylinderGeometry(OUT, OUT, 0.1, 96), S3.mat('silver', { metalness: 0.05, roughness: 0.5 }));
    platter.position.y = 0.05; platter.receiveShadow = true; spin.add(platter);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.24, 48), S3.mat('muted', { metalness: 0.4 }));
    hub.position.y = 0.12; spin.add(hub);
    // three screws on the hub make the turning visible
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 16), S3.mat('ink-2')); m.position.copy(at(0.38, (i * TURN) / 3, 0.26)); spin.add(m); }
    for (let t = 0; t <= 200; t += 20) spin.add(ringAt(Math.min(t, 199), 'surface', 0.012, 0.7));   // every 20th track
    const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.5, 32), S3.mat('ink-2', { metalness: 0.3 }));
    pivot.position.copy(at(PIVOT, BETA, 0.2)); pivot.castShadow = true; S3.scene.add(pivot);
    armG.position.copy(at(PIVOT, BETA, 0.34));
    const bar = new THREE.Mesh(new THREE.BoxGeometry(ARM, 0.06, 0.16), S3.mat('ink', { metalness: 0.2 }));
    bar.position.x = ARM / 2; bar.castShadow = true; armG.add(bar);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.2), S3.mat('hot'));
    head.position.set(ARM, -0.1, 0); armG.add(head);
    headLabel = S3.label('', 'pill'); headLabel.position.set(-0.1, 0.3, 0.75); armG.add(headLabel);
  }
  function ringAt(track, tok, w, op = 1) {
    const m = new THREE.Mesh(new THREE.RingGeometry(radius(track) - w / 2, radius(track) + w / 2, 128), new THREE.MeshBasicMaterial({ color: S3.mat(tok).color, transparent: op < 1, opacity: op, toneMapped: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.y = TOP + 0.004;
    return m;
  }
  function setHead(track) {
    headTrack = track;
    if (!S3) return;
    const tip = at(radius(track), tipAngle(track)), p = at(PIVOT, BETA);
    armG.rotation.y = -Math.atan2(tip.z - p.z, tip.x - p.x);
    headLabel.element.textContent = `head: track ${Math.round(track)}`;
  }
  const setSpin = (ms) => { if (S3) spin.rotation.y = (TURN * ms) / revolutionMs(); };
  function clearMarks() {
    if (!S3) return;
    for (const grp of [spin, fixed]) [...grp.children].filter((o) => o.userData.mark).forEach((o) => {
      o.traverse((c) => { c.geometry?.dispose?.(); c.material?.dispose?.(); if (c.isCSS2DObject) c.element.remove(); });
      grp.remove(o);
    });
    tiles = [];
  }
  /** A block: starts at its true angle on its true track. Drawn wider than life (`span` blocks), or it could not be seen. */
  function tile({ track, sector, span = 5, tok = 'accent', label = '', key, fan = 0 }) {
    if (!S3) return;
    const a0 = tipAngle(track) + (TURN * sector) / DISK.blocksPerTrack, len = (TURN * span) / DISK.blocksPerTrack;
    const m = new THREE.Mesh(new THREE.RingGeometry(radius(track) - 0.13, radius(track) + 0.13, 12, 1, -a0 - len, len), new THREE.MeshBasicMaterial({ color: S3.mat(tok).color, toneMapped: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.y = TOP + 0.012;
    const G = new THREE.Group(); G.userData.mark = true; G.add(m);
    if (label) { const l = S3.label(esc(label), 'pill'); l.element.style.boxShadow = `0 0 0 2px var(--${tok})`; l.position.copy(at(OUT + 0.42, a0 + len / 2 + fan)); G.add(l);
      const from = at(radius(track) + 0.13, a0 + len / 2, TOP + 0.02), to = at(OUT + 0.2, a0 + len / 2 + fan, TOP + 0.02);      // a thin line ties the label to its mark
      G.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([from, to]), new THREE.LineBasicMaterial({ color: S3.mat(tok).color, toneMapped: false }))); }
    spin.add(G); tiles.push({ key, mesh: m });
  }
  const tint = (key, tok) => { if (S3) tiles.filter((t) => t.key === key).forEach((t) => t.mesh.material.color.copy(S3.mat(tok).color)); };
  function wantedRings(done) {
    if (!S3) return;
    clearMarks();
    [...QUEUE.tracks].sort((a, b) => b - a).forEach((t, i) => {
      const ok = done.includes(t), r = ringAt(t, ok ? 'good' : 'hot', 0.045); r.userData.mark = true; fixed.add(r);
      const G = new THREE.Group(); G.userData.mark = true;
      const l = S3.label(String(t), 'pill'); l.element.style.boxShadow = `0 0 0 2px var(--${ok ? 'good' : 'hot'})`; l.position.copy(at(radius(t), Math.PI * 0.36 + i * 0.46, 0.12)); G.add(l); fixed.add(G);
    });
  }

  // ── flat drawing helpers
  const T = (x, y, s, { size = 13, weight = 400, fill = 'ink-2', anchor = 'start' } = {}) => S.el('text', { x, y, 'text-anchor': anchor, style: `font-size:${size}px;font-weight:${weight};fill:${S.color(fill)}`, text: s }, g);
  const R = (x, y, w, h, { fill = 'surface', op = 1, stroke = 'line', width = 1.5, r = 6, dash } = {}) => S.el('rect', { x, y, width: w, height: h, rx: r, style: `fill:${S.color(fill)};fill-opacity:${op};stroke:${stroke === 'none' ? 'none' : S.color(stroke)};stroke-width:${width}${dash ? `;stroke-dasharray:${dash}` : ''}` }, g);
  const Ln = (x1, y1, x2, y2, tok = 'ink-2', w = 1.6, dash) => S.el('line', { x1, y1, x2, y2, style: `stroke:${S.color(tok)};stroke-width:${w}${dash ? `;stroke-dasharray:${dash}` : ''}` }, g);
  const Arr = (x1, y, x2) => { Ln(x1, y, x2 - 7, y); S.el('path', { d: `M${x2 - 8},${y - 5} l8,5 l-8,5 z`, style: `fill:${S.color('ink-2')}` }, g); };
  function frame(h, with3d) {
    S.clear(g);
    S.svg.setAttribute('viewBox', `0 0 640 ${h}`);
    flat.style.aspectRatio = `640 / ${h}`; flat.style.maxHeight = with3d ? '58%' : '100%';
    top.style.display = with3d ? '' : 'none';
    if (hint) hint.style.display = with3d && S3 ? '' : 'none';
  }

  // ── state
  const file = readFile(startFs(), D.path);
  const RUNS = {
    path: { name: 'Find and read notes.txt', blocks: file.reads },
    packed: { name: '8 blocks, packed', blocks: PACKED },
    scattered: { name: '8 blocks, scattered', blocks: SCATTERED },
  };
  for (const r of Object.values(RUNS)) r.sim = readBlocks(r.blocks, { track: QUEUE.start });
  let cur, clock, runDone, guess, rule, dir, tried, qStep, qPath, media, fs, asked, found, flags, trimGuess, mode, cut, result, cells;
  function start() {
    cur = 'path'; clock = 0; runDone = new Set(); guess = null;
    rule = 'fcfs'; dir = 'down'; tried = {}; qStep = 0; qPath = headPath(QUEUE.tracks, QUEUE.start, 'fcfs');
    media = 'hdd'; newFs(); flags = new Set(); trimGuess = null;
    mode = 'none'; cut = 1; result = null; cells = {};
  }
  function newFs() { fs = startFs(media); asked = false; found = null; }
  start();

  // ── view 1: reading, with a clock
  /** Where the head is and what it is doing, t milliseconds into a run. */
  function moment(sim, t) {
    let t0 = 0, from = QUEUE.start;
    for (const [i, s] of sim.steps.entries()) {
      if (t < s.done || i === sim.steps.length - 1) {
        const u = t - t0;
        if (t >= sim.total) return { i, phase: 'done', track: s.track };
        if (u < s.seek) return { i, phase: 'moving to the track', track: from + (s.track - from) * (u / s.seek) };
        return { i, phase: u < s.seek + s.rotation ? 'waiting for the block' : 'reading', track: s.track };
      }
      t0 = s.done; from = s.track;
    }
    return { i: 0, phase: 'done', track: from };
  }
  function buildRead() {
    clearMarks();
    if (cur === 'path') {
      tile({ track: 20, sector: 0, label: '2, 12', key: 'a', tok: 'accent' });
      tile({ track: 20, sector: 40, label: '11, 13', key: 'b', tok: 'accent' });
      tile({ track: 60, sector: 10, label: '10', key: 'c', tok: 'warn' });
      tile({ track: 61, sector: 90, label: '11', key: 'd', tok: 'warn' });
      tile({ track: 62, sector: 30, label: '12', key: 'e', tok: 'warn' });
      tile({ track: 120, sector: 100, label: '30, 31', key: 'f', tok: 'good' });
    } else if (cur === 'packed') PACKED.forEach((b, i) => tile({ ...b, span: 1, tok: i % 2 ? 'part-share' : 'part-think', label: i === 4 ? '1 to 8' : '', key: String(i) }));
    else SCATTERED.forEach((b, i) => tile({ ...b, tok: 'part-think', label: String(i + 1), key: String(i) }));
  }
  function drawRead() {
    frame(262, true);
    const run = RUNS[cur], m = moment(run.sim, clock), fresh = clock === 0, over = clock >= run.sim.total;
    setHead(m.track); setSpin(clock);
    if (cur !== 'path' && S3) tiles.forEach((t, i) => t.mesh.material.color.copy(S3.mat(i < m.i || over ? 'good' : i === m.i && !fresh ? 'hot' : 'part-think').color));
    T(12, 18, run.name, { size: 15, weight: 600, fill: 'ink' });
    T(628, 18, fresh ? 'clock 0.0 ms' : `clock ${ms1(clock)} ms · ${over ? 'finished' : m.phase}`, { size: 14, weight: 600, fill: over ? 'good' : 'ink', anchor: 'end' });
    const n = run.blocks.length, w = 618 / n;
    run.blocks.forEach((b, i) => {
      const x = 11 + i * w, done = i < m.i || over, now = i === m.i && !fresh && !over;
      const tok = done ? 'good' : now ? 'hot' : 'line';
      R(x, 28, w - 6, 62, { fill: done || now ? tok : 'surface', op: done || now ? 0.16 : 1, stroke: tok, width: now ? 2.5 : 1.5 });
      const cx = x + (w - 6) / 2;
      if (cur === 'path') {
        const inode = b.kind === 'inode', data = b.kind === 'data';
        const next = [['block', '10'], ['home', '→ 11'], ['block', '11'], ['ama', '→ 12'], ['block', '12'], ['notes.txt', '→ 13'], ['blocks', '30, 31'], ['Dear', 'Kofi,'], ['see you', 'at 4.']][i];
        T(cx, 45, `${inode ? 'inode' : 'block'} ${b.number}`, { weight: 700, fill: 'ink', anchor: 'middle' });
        if (done || over) next.forEach((s, k) => T(cx, 64 + k * 17, s, { anchor: 'middle', fill: data ? 'good' : 'ink-2' }));
      } else { T(cx, 48, `block ${i + 1}`, { weight: 700, fill: 'ink', anchor: 'middle' }); T(cx, 72, `track ${b.track}`, { anchor: 'middle' }); }
    });
    // where the time went
    const X = (v) => 172 + v * 2.6;
    T(12, 116, 'Where the time went', { weight: 600, fill: 'ink' });
    [['seek', 'accent'], ['rotation', 'warn'], ['transfer', 'good']].forEach(([s, tok], i) => { R(200 + i * 110, 105, 14, 14, { fill: tok, stroke: 'none', r: 3 }); T(220 + i * 110, 117, s); });
    Object.entries(RUNS).forEach(([k, r], i) => {
      const y = 130 + i * 34, live = k === cur && !fresh;
      T(12, y + 18, r.name, { fill: k === cur ? 'ink' : 'muted', weight: k === cur ? 600 : 400 });
      if (!live && !runDone.has(k)) { T(X(0) + 8, y + 18, 'not run yet', { fill: 'muted' }); return; }
      const sum = { seek: 0, rotation: 0, transfer: 0 };
      if (live && !over) {      // only what has happened so far
        let t0 = 0;
        for (const s of r.sim.steps) { let u = Math.max(0, clock - t0); for (const p of ['seek', 'rotation', 'transfer']) { const v = Math.min(u, s[p]); sum[p] += v; u -= v; } t0 = s.done; }
      } else for (const p of Object.keys(sum)) sum[p] = r.sim[p];
      let x = X(0);
      [['seek', 'accent'], ['rotation', 'warn'], ['transfer', 'good']].forEach(([p, tok]) => { const wd = sum[p] * 2.6; R(x, y, Math.max(wd, p === 'transfer' && sum[p] ? 1.5 : 0), 26, { fill: tok, stroke: 'none', r: 0 }); x += wd; });
      T(x + 8, y + 18, `${ms1(sum.seek + sum.rotation + sum.transfer)} ms`, { weight: 700, fill: 'ink' });
    });
    Ln(X(0), 128, X(0), 232, 'line');
    T(12, 252, `Slowed down ${D.slow} times.${cur === 'path' ? ' On the disk: blue = inodes, yellow = directories, green = the text.' : ' The clock stands still between runs.'}`, { fill: 'muted' });
  }

  // ── view 2: the queue
  function drawQueue() {
    frame(282, true);
    setSpin(0);
    const X = (t) => 24 + (t / 199) * 396, p = qPath.path, whole = Math.floor(qStep), f = qStep - whole;
    const now = whole < p.length - 1 ? p[whole] + (p[whole + 1] - p[whole]) * f : p[p.length - 1];
    setHead(now);
    const travel = p.slice(1, whole + 1).reduce((s, t, i) => s + Math.abs(t - p[i]), 0) + (whole < p.length - 1 ? Math.abs(now - p[whole]) : 0);
    T(12, 20, `${RULES[rule]}${rule === 'scan' || rule === 'look' ? `, ${dir} first` : ''}`, { size: 15, weight: 600, fill: 'ink' });
    T(420, 20, `travel: ${Math.round(travel)} tracks`, { size: 15, weight: 700, fill: 'accent', anchor: 'end' });
    Ln(X(0), 50, X(199), 50);
    for (const t of [0, 50, 100, 150, 199]) { Ln(X(t), 46, X(t), 54); T(X(t), 41, String(t), { anchor: 'middle', fill: 'muted' }); }
    QUEUE.tracks.forEach((t) => Ln(X(t), 50, X(t), 258, 'line', 1, '3 4'));
    const Y = (i) => 66 + i * 21;
    for (let i = 0; i < whole; i++) Ln(X(p[i]), Y(i), X(p[i + 1]), Y(i + 1), 'accent', 2.5);
    if (f > 0) Ln(X(p[whole]), Y(whole), X(now), Y(whole + f), 'accent', 2.5);
    p.slice(0, whole + 1).forEach((t, i) => {
      S.el('circle', { cx: X(t), cy: Y(i), r: 4.5, style: `fill:${S.color(i === 0 ? 'ink' : QUEUE.tracks.includes(t) ? 'accent' : 'muted')}` }, g);
      T(X(t) + (t > 175 || (t < 40 && p[i + 1] > t) ? -9 : 9), Y(i) + 5, i === 0 ? 'start 53' : QUEUE.tracks.includes(t) ? String(t) : 'edge', { weight: 600, fill: 'ink', anchor: t > 175 || (t < 40 && p[i + 1] > t) ? 'end' : 'start' });
    });
    T(24, 276, 'left: edge of the platter (track 0)     down: time', { fill: 'muted' });
    T(446, 20, 'Your results', { size: 15, weight: 600, fill: 'ink' });
    [['fcfs', '', 'as they arrive'], ['sstf', '', 'shortest seek'], ['scan', 'down', 'SCAN down'], ['look', 'down', 'LOOK down'], ['scan', 'up', 'SCAN up'], ['look', 'up', 'LOOK up']].forEach(([r, d, s], i) => {
      const v = tried[r + d], best = v != null && v === Math.min(...Object.values(tried));
      R(446, 32 + i * 34, 182, 28, { fill: best ? 'good' : 'bg-2', op: best ? 0.18 : 1, stroke: best ? 'good' : 'line' });
      T(456, 51 + i * 34, s, { fill: 'ink' }); T(618, 51 + i * 34, v == null ? '?' : String(v), { size: 15, weight: 700, fill: v == null ? 'muted' : 'ink', anchor: 'end' });
    });
  }

  // ── view 3: delete and recover
  const names = () => Object.entries(fs.blocks[12].data);
  const stateOf = (b) => { const x = fs.blocks[b]; return x.used ? (fs.inodes[13]?.blocks.includes(b) ? ['in use by the file', 'good'] : ['another file now', 'part-think']) : x.mapped ? ['marked free', 'warn'] : ['free, after TRIM', 'muted']; };
  function buildDelete() {
    clearMarks();
    if (media !== 'hdd') return;
    for (const b of [30, 31]) tile({ track: 120, sector: b === 30 ? 100 : 105, tok: stateOf(b)[1], label: String(b), key: String(b), fan: b === 30 ? -0.1 : 0.1 });
  }
  function drawDelete() {
    const ssd = media === 'ssd';
    frame(ssd ? 420 : 286, !ssd);
    setHead(20); setSpin(0);
    const y0 = ssd ? 104 : 0;
    if (ssd) { T(12, 26, 'SSD', { size: 18, weight: 600, fill: 'ink' }); T(12, 50, 'No platter, no arm, no head. Where a block lies makes no difference,', { size: 14 }); T(12, 70, 'so there is nothing to show in 3D.', { size: 14 }); }
    T(12, y0 + 20, 'Directory /home/ama', { weight: 600, fill: 'ink' });
    const ns = names();
    R(12, y0 + 30, 158, 86, { fill: 'bg-2' });
    if (!ns.length) T(91, y0 + 78, 'empty', { size: 14, fill: 'muted', anchor: 'middle' });
    ns.forEach(([k, v], i) => { R(20, y0 + 38 + i * 36, 142, 30, {}); T(30, y0 + 58 + i * 36, k, { fill: 'ink' }); T(152, y0 + 58 + i * 36, String(v), { weight: 700, fill: 'ink', anchor: 'end' }); });
    if (ns.length) Arr(172, y0 + 56, 204);
    T(208, y0 + 20, 'Inode 13', { weight: 600, fill: 'ink' });
    const ino = fs.inodes[13];
    R(208, y0 + 30, 126, 86, { stroke: ino ? 'accent' : 'muted', dash: ino ? undefined : '5 4', fill: ino ? 'surface' : 'bg-2', width: 2 });
    if (ino) { T(220, y0 + 62, `names: ${ino.links}`, { fill: 'ink' }); T(220, y0 + 92, 'blocks: 30, 31', { weight: 700, fill: 'ink' }); Arr(336, y0 + 74, 366); } else T(271, y0 + 78, 'free', { size: 14, fill: 'muted', anchor: 'middle' });
    T(370, y0 + 20, ssd ? 'Blocks: what the drive answers' : 'Blocks on the platter', { weight: 600, fill: 'ink' });
    [30, 31].forEach((b, i) => {
      const x = 370 + i * 132, [s, tok] = stateOf(b), blk = fs.blocks[b];
      R(x, y0 + 30, 126, 86, { fill: tok, op: 0.16, stroke: tok, width: 2, dash: blk.used ? undefined : '5 4' });
      T(x + 10, y0 + 50, `block ${b}`, { weight: 600, fill: 'ink' });
      T(x + 10, y0 + 76, blk.mapped ? (blk.data || '').trim() : 'nothing', { size: 14, weight: 700, fill: blk.mapped ? 'ink' : 'muted' });
      T(x + 10, y0 + 102, s);
      if (ssd) {
        R(x, y0 + 146, 126, 44, { fill: 'bg-2', stroke: 'ink-2' });
        T(x + 63, y0 + 173, blk.data == null ? 'erased' : blk.data.trim(), { size: 14, fill: blk.data == null ? 'muted' : 'ink', anchor: 'middle' });
      }
    });
    if (ssd) T(358, y0 + 173, 'What the cells still hold:', { anchor: 'end' });
    const y = y0 + (ssd ? 214 : 140);
    R(12, y, 616, ssd ? 90 : 96, { fill: 'bg-2', stroke: asked ? (found.length ? 'warn' : 'muted') : 'line', width: 2 });
    T(28, y + 26, 'Recovery app: reads every block that is marked free', { size: 14, weight: 600, fill: 'ink' });
    T(28, y + 58, !asked ? 'not run yet' : found.length ? `found ${found.length} block${found.length > 1 ? 's' : ''}: ${found.map((f) => `“${f.data.trim()}”`).join('  and  ')}` : 'found nothing', { size: 16, weight: asked ? 700 : 400, fill: asked && found.length ? 'ink' : 'muted' });
    if (!ssd) T(12, y + 122, 'On the disk below: green = the file’s, yellow = marked free, purple = another file’s.', { fill: 'muted' });
  }

  // ── view 4: pull the plug
  function drawCrash() {
    frame(530, false);
    const steps = JOURNAL_STEPS[mode], w = 122;
    T(12, 26, 'Adding block 32 to notes.txt', { size: 18, weight: 600, fill: 'ink' });
    T(12, 48, `${MODES[mode]}: the writes happen in this order`, { size: 14 });
    steps.forEach((s, i) => {
      const x = 12 + i * (w + 4), ok = i < cut;
      R(x, 62, w - 6, 60, { fill: ok ? 'good' : 'bg-2', op: ok ? 0.16 : 1, stroke: ok ? 'good' : 'muted', dash: ok ? undefined : '5 4', width: 2 });
      T(x + 58, 86, `${i + 1}  ${STEP[s][0]}`, { size: 14, weight: 600, fill: ok ? 'ink' : 'muted', anchor: 'middle' });
      T(x + 58, 108, STEP[s][1], { size: 13, fill: ok ? 'ink-2' : 'muted', anchor: 'middle' });
    });
    const cx = 7 + cut * (w + 4);
    Ln(cx, 56, cx, 132, 'hot', 3); T(Math.max(cx, 52), 150, 'power fails', { size: 14, weight: 700, fill: 'hot', anchor: cx > 590 ? 'end' : 'middle' });
    T(12, 192, 'After restarting', { size: 16, weight: 600, fill: 'ink' });
    if (!result) T(12, 222, 'Choose where the power fails, then pull the plug.', { size: 14, fill: 'muted' });
    else {
      [['New data is in block 32', result.onDisk.data], ['Inode lists block 32', result.onDisk.inode], ['Free map: 32 is taken', result.onDisk.bitmap]].forEach(([s, ok], i) => {
        R(12 + i * 208, 204, 200, 38, { fill: ok ? 'good' : 'bg-2', op: ok ? 0.16 : 1, stroke: ok ? 'good' : 'muted' });
        T(24 + i * 208, 228, `${ok ? '✓' : '✗'}  ${s}`, { fill: 'ink' });
      });
      const [name, tok, why] = VERDICT[verdict(result)];
      R(12, 254, 616, 66, { fill: tok, op: 0.14, stroke: tok, width: 2 });
      T(28, 280, `${name[0].toUpperCase()}${name.slice(1)}${result.replayed ? ': the OS finished the committed note' : mode !== 'none' && cut > 0 ? ': no commit, so the note is ignored' : ''}`, { size: 15, weight: 700, fill: 'ink' });
      T(28, 304, why, { size: 14 });
    }
    T(12, 346, 'What you have found so far', { size: 16, weight: 600, fill: 'ink' });
    T(12, 372, 'power fails after step', { fill: 'muted' });
    for (let k = 0; k <= 5; k++) T(196 + k * 78, 372, String(k), { weight: 600, anchor: 'middle' });
    Object.keys(MODES).forEach((m, r) => {
      const y = 380 + r * 34;
      T(12, y + 21, MODES[m], { size: 14, weight: m === mode ? 700 : 400, fill: 'ink' });
      for (let k = 0; k <= 5; k++) {
        if (k > JOURNAL_STEPS[m].length) continue;
        const v = cells[m + k], [name, tok] = v ? VERDICT[v] : ['?', 'line'];
        R(160 + k * 78, y, 72, 30, { fill: v ? tok : 'surface', op: v ? 0.18 : 1, stroke: m === mode && k === cut ? 'hot' : tok, width: m === mode && k === cut ? 2.5 : 1.5 });
        T(196 + k * 78, y + 20, name, { fill: v ? 'ink' : 'muted', anchor: 'middle', weight: v === 'broken' ? 700 : 400 });
      }
    });
  }
  const VIEWS = { read: [buildRead, drawRead], queue: [() => wantedRings(qPath.path.slice(1, Math.floor(qStep) + 1)), drawQueue], del: [buildDelete, drawDelete], crash: [clearMarks, drawCrash] };
  const ORDER = Object.keys(VIEWS);

  // ── controls
  const chip = (attr, label) => `<button class="chip-opt" ${attr}>${label}</button>`;
  controls.innerHTML = `
    <p class="slot-l" id="msN"></p>
    <ul class="missions" id="ms"></ul>
    <div class="readout" id="read" aria-live="polite"></div>
    <button class="btn primary" id="nextMission" hidden></button>
    <div class="toggle-row" role="group" aria-label="Part of the lab">${[['read', 'Read'], ['queue', 'Queue'], ['del', 'Delete'], ['crash', 'Crash']].map(([k, l]) => chip(`data-view="${k}"`, l)).join('')}</div>
    <div class="lab-controls" data-ctl="read">
      <div class="toggle-row"><button class="btn" data-run="path">Read notes.txt</button><button class="btn" data-run="packed">8 blocks, packed</button><button class="btn" data-run="scattered">8 blocks, scattered</button></div>
      <div class="qcard" id="guessBox"><p>Same 8 blocks, now scattered over the disk. How much longer?</p><div class="toggle-row" style="margin-top:8px">${chip('data-guess="2"', 'about 2 times')}${chip('data-guess="5"', 'about 5 times')}${chip('data-guess="17"', 'more than 10 times')}</div></div>
    </div>
    <div class="lab-controls" data-ctl="queue">
      <div><span class="slot-l">Waiting, in order of arrival</span><p style="font-weight:600">${QUEUE.tracks.join(', ')}</p></div>
      <div><span class="slot-l">Who is served next</span><div class="toggle-row">${Object.entries(RULES).map(([k, l]) => chip(`data-rule="${k}"`, l)).join('')}</div></div>
      <div id="dirBox"><span class="slot-l">First direction</span><div class="toggle-row">${chip('data-dir="down"', 'Down, to track 0')}${chip('data-dir="up"', 'Up, to track 199')}</div></div>
      <button class="btn primary" id="serve">Serve the queue</button>
    </div>
    <div class="lab-controls" data-ctl="del">
      <div><span class="slot-l">Kind of drive</span><div class="toggle-row">${chip('data-media="hdd"', 'Hard disk')}${chip('data-media="ssd"', 'SSD')}</div></div>
      <div class="toggle-row"><button class="btn" id="linkB">Add a second name</button><button class="btn" id="del">Delete notes.txt</button><button class="btn" id="over">Save a new file in block 30</button><button class="btn" id="trimB">Send TRIM</button><button class="btn" id="erase">Drive erases old cells</button></div>
      <div class="qcard" id="trimBox"><p>After TRIM, how many blocks will the recovery app find?</p><div class="toggle-row" style="margin-top:8px">${chip('data-trim="2"', 'still 2')}${chip('data-trim="1"', '1')}${chip('data-trim="0"', 'none')}</div></div>
      <div class="toggle-row"><button class="btn primary" id="recover">Run the recovery app</button><button class="btn ghost" id="fresh">Put the file back as new</button></div>
    </div>
    <div class="lab-controls" data-ctl="crash">
      <div><span class="slot-l">Journal mode</span><div class="toggle-row">${Object.entries(MODES).map(([k, l]) => chip(`data-mode="${k}"`, l)).join('')}</div></div>
      <label class="slider"><span>Writes finished before the power fails</span><input type="range" id="cut" min="0" max="5" step="1"><output id="cutO"></output></label>
      <div class="toggle-row"><button class="btn primary" id="plug">Pull the plug</button><button class="btn" id="allCuts">Try every step</button></div>
    </div>
    <button class="btn ghost sm" id="reset">Start the lab again</button>
    <p class="muted small" id="note"></p>`;
  const $ = (q) => controls.querySelector(q), $$ = (q) => [...controls.querySelectorAll(q)];
  const say = (h) => { $('#read').innerHTML = fmt(h); };
  const NOTES = {
    read: 'Simplified: one platter and one head, every track holds the same number of blocks, and nothing is in RAM yet. Real blocks are far smaller than these marks: 250 of them fill one track here.',
    queue: 'Simplified: all requests are already waiting, and only head travel is counted, so the platter is drawn still. Real drives also reorder requests inside.',
    del: 'Simplified: the trash has already been emptied. This SSD never returns trimmed data, while real drives vary. This hard disk ignores TRIM.',
    crash: 'Simplified: each write either lands completely or not at all. The case shown is adding a block, not changing old text in place.',
  };
  const MS = [
    { id: 'read', text: 'Find and read the file. Then read 8 blocks packed together, and the same 8 scattered.' },
    { id: 'queue', text: 'Serve the queue as it arrives. Then find the rule and direction with the shortest travel: 208 tracks.' },
    { id: 'del', text: 'Delete the file and recover it, on the hard disk and on the SSD. See what overwriting and TRIM each change.' },
    { id: 'crash', text: 'With no journal, find a crash that leaves the records **broken**. Then show that ordered mode never does.' },
  ];
  const ms = missionList($('#ms'), MS, () => ctx.complete('You know where a file lives, and what deleting leaves behind.'));
  function finish(id) {
    if (!ms.done(id)) return;
    unlocked = Math.max(unlocked, MS.findIndex((m) => m.id === id) + 2);
    $('#nextMission').hidden = unlocked > 4; $('#nextMission').textContent = `Go to mission ${unlocked}`;
  }
  function sync() {
    const free = unlocked > 4, now = $('#nextMission').hidden ? unlocked : unlocked - 1;
    $$('#ms li').forEach((li, i) => { li.hidden = !free && i + 1 !== now; });      // one mission at a time
    $('#msN').textContent = free ? 'All four missions done. Try anything you like.' : `Mission ${now} of 4`;
    $$('[data-view]').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.view === view)); b.disabled = busy || ORDER.indexOf(b.dataset.view) >= unlocked; });
    $$('[data-ctl]').forEach((b) => { b.hidden = b.dataset.ctl !== view; });
    $('#note').textContent = NOTES[view];
    const press = (attr, v) => $$(`[data-${attr}]`).forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset[attr] === String(v))); b.disabled = busy; });
    press('rule', rule); press('dir', dir); press('media', media); press('mode', mode); press('guess', guess); press('trim', trimGuess);
    // read
    $('[data-run="path"]').disabled = busy;
    $('[data-run="packed"]').disabled = busy || !runDone.has('path');
    $('[data-run="scattered"]').disabled = busy || !guess;
    $('#guessBox').hidden = !runDone.has('packed') || runDone.has('scattered');
    // queue
    $('#dirBox').hidden = !(rule === 'scan' || rule === 'look'); $('#serve').disabled = busy;
    // delete
    const has = names().length, ssd = media === 'ssd', b30 = fs.blocks[30];
    $('#linkB').hidden = !free; $('#linkB').disabled = has !== 1;
    $('#del').disabled = !has; $('#del').textContent = `Delete ${has ? names()[0][0] : 'notes.txt'}`;
    $('#over').hidden = ssd; $('#over').disabled = !!has || b30.used || !asked;
    $('#trimB').hidden = !ssd; $('#trimB').disabled = !fs.trimPending.length || trimGuess == null || !asked;
    $('#erase').hidden = !ssd; $('#erase').disabled = !(!b30.mapped && b30.data !== null);
    $('#trimBox').hidden = !(ssd && fs.trimPending.length && asked && !flags.has('s0'));
    // crash
    const max = JOURNAL_STEPS[mode].length;
    $('#cut').max = max; $('#cut').value = cut; $('#cutO').textContent = `${cut} of ${max}`;
    $('#reset').disabled = busy; $('#nextMission').disabled = busy;
  }
  const show = () => { VIEWS[view][0](); VIEWS[view][1](); sync(); };
  const redraw = () => { VIEWS[view][1](); sync(); };

  // reading
  $$('[data-run]').forEach((b) => b.addEventListener('click', async () => {
    cur = b.dataset.run; clock = 0; busy = true; show();
    const total = RUNS[cur].sim.total;
    await S.tween(total * D.slow, (k) => { if (!alive) return; clock = total * Math.max(0, k); drawRead(); }, (k) => k);
    if (!alive) return;
    clock = total; busy = false; runDone.add(cur);
    const s = RUNS[cur].sim;
    say({
      path: `**9 reads, ${ms1(s.total)} ms.** Seven to reach inode 13, two for the text. The transfers took ${ms1(s.transfer)} ms in all; the rest was moving and waiting. Now read 8 blocks that lie side by side.`,
      packed: `**${ms1(s.total)} ms** for 8 blocks: one seek, one wait, then all eight pass under the head in ${ms1(s.transfer)} ms.${guess ? '' : ' What if the same 8 were spread around? Make a guess first.'}`,
      scattered: `**${ms1(s.total)} ms**, about **17 times** longer than packed${guess === '17' ? ', as you guessed' : ''}. The bytes and the transfer time are the same. The head travelled ${s.travel} tracks instead of ${RUNS.packed.sim.travel}, and had to wait for each block.`,
    }[cur]);
    if (['path', 'packed', 'scattered'].every((k) => runDone.has(k))) finish('read');
    redraw();
  }));
  $$('[data-guess]').forEach((b) => b.addEventListener('click', () => { guess = b.dataset.guess; say(`You said **${b.textContent}**. Now read the scattered blocks.`); sync(); }));

  // queue
  function setQueue() { qPath = headPath(QUEUE.tracks, QUEUE.start, rule, { direction: dir }); qStep = 0; show(); }
  $$('[data-rule]').forEach((b) => b.addEventListener('click', () => { rule = b.dataset.rule; setQueue(); say({ fcfs: 'Fair, and simple. Watch how often the head turns round.', sstf: 'Always the **nearest** waiting track.', scan: 'Sweeps all the way to the **edge**, then turns.', look: 'Sweeps, but turns at the **last request** on that side.' }[rule]); }));
  $$('[data-dir]').forEach((b) => b.addEventListener('click', () => { dir = b.dataset.dir; setQueue(); }));
  $('#serve').addEventListener('click', async () => {
    busy = true; qStep = 0; show();
    const p = qPath.path, legs = p.slice(1).map((t, i) => Math.abs(t - p[i])), total = qPath.travel;
    let last = 0;
    await S.tween(total * 8, (k) => {
      if (!alive) return;
      let d = total * Math.max(0, k), i = 0;     // the first frame can come out a hair below zero
     
      while (i < legs.length && d >= legs[i] - 1e-9) { d -= legs[i]; i += 1; }
      qStep = i < legs.length ? i + d / legs[i] : legs.length;
      if (i !== last) { last = i; wantedRings(p.slice(1, i + 1)); }
      drawQueue();
    }, (k) => k);
    if (!alive) return;
    busy = false; qStep = legs.length;
    const key = rule === 'fcfs' || rule === 'sstf' ? rule : rule + dir;
    tried[key] = total;
    say(({
      fcfs: '**640 tracks.** The head went past tracks 122 and 124 again and again, because they had to wait their turn. Now try to beat it.',
      sstf: '**236 tracks.** Much better. But it only looks one step ahead: it went up to 67 before going down to 14, and had to cross the same tracks again.',
      scandown: '**236 tracks.** It went on from 14 to the edge, where nobody was waiting. That it equals shortest seek here is only a coincidence.',
      lookdown: '**208 tracks**, the shortest for this queue. It cleared the short side first and turned at 14, the last request there.',
      scanup: '**331 tracks.** It ran up to track 199 and then came all the way back.', lookup: '**299 tracks.** It turned at 183, but the long side came first.',
    })[key] + (key !== 'lookdown' && tried.fcfs && !tried.lookdown && key !== 'fcfs' ? ' You can still do better.' : '') + (key === 'lookdown' && !tried.fcfs ? ' Now serve them **as they arrive**, to see how much you saved.' : ''));
    if (tried.fcfs && tried.lookdown) finish('queue');
    show();
  });

  // delete and recover
  function delGoal() { if (['h2', 'h1', 's2', 's0'].every((f) => flags.has(f))) finish('del'); }
  $$('[data-media]').forEach((b) => b.addEventListener('click', () => { media = b.dataset.media; newFs(); trimGuess = null; show(); say(media === 'ssd' ? 'The same file on an **SSD**. Delete it, then run the recovery app.' : 'The file on a **hard disk**. Delete it, then run the recovery app.'); }));
  $('#linkB').addEventListener('click', () => { fs = link(fs, D.path, '/home/ama/backup.txt').fs; asked = false; show(); say('A **second name** for inode 13. No block was copied. Now delete one of the two names.'); });
  $('#del').addEventListener('click', () => {
    const r = unlink(fs, `/home/ama/${names()[0][0]}`); fs = r.fs; asked = false; trimGuess = null; show();
    say(r.freed.length ? 'The **name** is gone, inode 13 is free, and blocks 30 and 31 are marked free. Look at what is in them. Now run the recovery app.' : '**Nothing was freed.** Inode 13 still has one name, so its blocks still belong to a file.');
  });
  $('#over').addEventListener('click', () => { fs = overwrite(fs, 30, 'new photo').fs; asked = false; show(); say('A new file needed a block, and block 30 was free. The old bytes there are now really gone. Run the recovery app again.'); });
  $$('[data-trim]').forEach((b) => b.addEventListener('click', () => { trimGuess = b.dataset.trim; say(`You said **${b.textContent}**. Send TRIM, then run the recovery app.`); sync(); }));
  $('#trimB').addEventListener('click', () => { fs = trim(fs).fs; asked = false; show(); say('The OS told the drive: “blocks 30 and 31 are not needed”. Compare the two rows. The cells still hold the text, but the drive no longer hands it over. Run the recovery app.'); });
  $('#erase').addEventListener('click', () => { fs = eraseCells(fs).fs; show(); say('Later, in its own time, the drive cleared the old cells so that they can be written again. Now the bytes are gone in every sense.'); });
  $('#recover').addEventListener('click', () => {
    asked = true; found = recoverable(fs);
    const gone = !names().length, trimmed = !fs.blocks[30].mapped;
    if (!gone) say('**Nothing to recover.** The app looks only at blocks marked free, and these still belong to a file.');
    else if (found.length === 2) { flags.add(media === 'hdd' ? 'h2' : 's2'); say(`**Both blocks are still there.** Deleting changed the records, not the bytes. ${media === 'hdd' ? 'Now save a new file and look again.' : 'So far the SSD is no different. Now guess what TRIM will do.'}`); }
    else if (found.length === 1) { flags.add('h1'); say('**Only block 31 is left.** Block 30 now holds the new file. This is why you should stop using a disk at once if you want a file back.'); }
    else if (trimmed) { flags.add('s0'); say(`**Nothing.**${trimGuess === '0' ? ' As you said.' : ''} After TRIM the drive does not return the old data, even though the cells may still hold it for a while. On an SSD or a phone, an emptied trash is usually final.`); }
    delGoal(); redraw();
    if (flags.has('h1') && !flags.has('s0') && media === 'hdd') $('#read').insertAdjacentHTML('beforeend', ' Now try the <strong>SSD</strong>.');
  });
  $('#fresh').addEventListener('click', () => { newFs(); trimGuess = null; show(); say('The file is back in its place, with its name, its inode and both blocks.'); });

  // crash
  const test = (m, k) => { const r = crashAfter(m, k); cells[m + k] = verdict(r); return r; };
  function crashGoal() {
    const broke = cells.none1 === 'broken', all = [0, 1, 2, 3, 4, 5].every((k) => cells[`ordered${k}`]);
    if (broke && all) finish('crash');
    else if (broke && mode === 'none') $('#read').insertAdjacentHTML('beforeend', ' You found a broken one. Now switch to <strong>Ordered</strong> and try every step.');
  }
  $$('[data-mode]').forEach((b) => b.addEventListener('click', () => {
    mode = b.dataset.mode; cut = Math.min(cut, JOURNAL_STEPS[mode].length); result = null; redraw();
    say({ none: 'Three writes straight into place. The inode goes first here.', writeback: 'Only the inode and the map are noted. The data is written **last**.', ordered: 'The data goes to its place **first**, then the note, the commit, and the records. This is the default of ext4.', journal: 'Everything goes into the note first, the data too. Safe, but written twice.' }[mode]);
  }));
  $('#cut').addEventListener('input', (e) => { cut = +e.target.value; result = null; redraw(); });
  $('#plug').addEventListener('click', () => { result = test(mode, cut); const [, , why] = VERDICT[verdict(result)]; say(`Power failed after ${cut} write${cut === 1 ? '' : 's'}. ${why}`); crashGoal(); redraw(); });
  $('#allCuts').addEventListener('click', () => {
    const bad = [];
    for (let k = 0; k <= JOURNAL_STEPS[mode].length; k++) { test(mode, k); if (['broken', 'garbage'].includes(cells[mode + k])) bad.push(VERDICT[cells[mode + k]][0]); }
    result = test(mode, cut);
    say(bad.length ? `**${MODES[mode]}**: some crash points go wrong (${[...new Set(bad)].join(', ')}). ${mode === 'writeback' ? 'The records always agree, but the file can point at a block whose data had not arrived.' : 'The three writes depend on each other, and nothing ties them together.'}` : `**${MODES[mode]}**: at every point the file is either as it was or complete. Before the commit the note is ignored, and after it the note is finished.`);
    crashGoal(); redraw();
  });

  // moving between parts
  const INTRO = {
    read: 'The head is on track 53. Press **Read notes.txt** and count the reads.',
    queue: 'Eight requests are waiting, shown as orange rings on the platter (a ring turns green when it is served). The head is on track 53. Start with **As they arrive**.',
    del: 'The trash has been emptied, so this is a real delete. Watch the name, the inode and the two blocks.',
    crash: 'The file gets a new block, number 32. That takes three writes, and the power can fail after any of them.',
  };
  function go(v) { view = v; if (v === 'read') clock = 0; show(); say(INTRO[v]); }
  $$('[data-view]').forEach((b) => b.addEventListener('click', () => go(b.dataset.view)));
  $('#nextMission').addEventListener('click', () => { $('#nextMission').hidden = true; go(ORDER[unlocked - 1]); });
  $('#reset').addEventListener('click', () => { start(); $('#nextMission').hidden = unlocked < 2 || unlocked > 4; go('read'); });

  go('read');
  return { dispose() { alive = false; S.dispose(); S3?.dispose(); wrap.remove(); } };
}
