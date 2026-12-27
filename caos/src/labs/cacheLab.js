// Lab 6 — Eight by eight numbers, four slots (2D).
// Memory on the left, the cache on the right, every read as a small tile below, and a table of finished runs.
// The student changes the reading order, then the cache, and sees which misses go away. Model: src/sim/m6.js.
import { createSvgStage, reducedMotion } from '../core/stage2d.js';
import { missionList } from '../core/chart2d.js';
import { fmt } from '../ui/format.js';
import { geometry, simulate, averageTime, PATTERNS } from '../sim/m6.js';

const NAMES = { same: 'One number, ten times', rows: 'Along the rows', cols: 'Down the columns', pair: 'Two arrays, in turn' };
const ns = (v) => `${+v.toFixed(2)} ns`;
const pct = (v) => `${+(v * 100).toFixed(2)}%`;

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const S = createSvgStage(canvas, { width: 620, height: 575 });
  const col = S.color;
  const T = (g, x, y, text, { size = 13, fill = 'ink-2', weight = 400, anchor = 'start' } = {}) =>
    S.el('text', { x, y, 'text-anchor': anchor, style: `font-size:${Math.max(size, 12.4)}px;fill:${col(fill)};font-weight:${weight}`, text }, g);
  const R = (g, x, y, w, h, { fill = 'surface', stroke = 'none', r = 4, op = 1, sw = 1.5 } = {}) =>
    S.el('rect', { x, y, width: w, height: h, rx: r, style: `fill:${col(fill)};fill-opacity:${op};stroke:${stroke === 'none' ? 'none' : col(stroke)};stroke-width:${sw}` }, g);

  // ── state
  let cache, pattern, pos, res, running, history, predicted, bigFix, swapFix, ran;
  const addressesOf = (p) => (p === 'same' ? PATTERNS.same(10) : p === 'pair' ? PATTERNS.pair() : PATTERNS[p](D.rows, D.cols, D.bytes));
  const recompute = () => { res = simulate(addressesOf(pattern), cache); pos = 0; };

  const gMem = S.group(), gCache = S.group(), gNow = S.group(), gReads = S.group(), gRuns = S.group();

  // Contents of the cache after `pos` reads: replay, keeping each block in one fixed place on screen.
  function slotsNow() {
    const g = geometry(cache);
    const lines = Array.from({ length: g.sets }, () => Array(g.ways).fill(null));
    for (const l of res.log.slice(0, pos)) {
      const s = lines[l.set];
      if (l.hit) continue;
      const i = l.evicted == null ? s.indexOf(null) : s.indexOf(l.evicted);
      s[i] = l.blockNumber;
    }
    return lines;
  }

  function drawMemory() {
    S.clear(gMem);
    const pair = pattern === 'pair';
    T(gMem, 10, 18, pair ? 'RAM: two arrays of 8 numbers' : 'RAM: 8 × 8 numbers, row by row', { size: 15, weight: 600, fill: 'ink' });
    T(gMem, 10, 36, 'Cells show addresses. An outline is one block.', { fill: 'muted' });
    const cw = 33, ch = 27, x0 = 26, y0 = 48, now = pos ? res.log[pos - 1] : null;
    const last = new Map();
    res.log.slice(0, pos).forEach((l) => last.set(l.address, l.hit));
    const inCache = new Set(slotsNow().flat().filter((b) => b != null));
    const cellAt = (address, x, y) => {
      const b = Math.floor(address / cache.block), read = last.get(address), here = now?.address === address;
      R(gMem, x + 1, y + 1, cw - 2, ch - 2, { fill: read === undefined ? (inCache.has(b) ? 'part-share' : 'bg-2') : read ? 'good' : 'bad', op: read === undefined ? (inCache.has(b) ? 0.22 : 1) : 0.32, r: 3 });
      if (here) R(gMem, x, y, cw, ch, { fill: 'surface', op: 0, stroke: 'ink', r: 4, sw: 3 });
      T(gMem, x + cw / 2, y + 18, String(address), { size: 12, anchor: 'middle', fill: 'ink', weight: here ? 700 : 400 });
    };
    const perRow = D.cols * D.bytes;
    const frame = (start, end, y) => {           // outline each block, row by row
      for (let a = start; a < end; a += Math.min(cache.block, perRow)) {
        const w = Math.min(cache.block, perRow) / D.bytes;
        R(gMem, x0 + ((a - start) % perRow) / D.bytes * cw, y + Math.floor((a - start) / perRow) * ch, w * cw, ch, { fill: 'surface', op: 0, stroke: 'muted', r: 4, sw: 1 });
      }
    };
    if (pair) {
      [['a', 0], ['b', 64]].forEach(([n, base], k) => {
        const y = y0 + 20 + k * 80;
        T(gMem, 10, y + 18, n, { weight: 600, fill: 'ink' });
        for (let i = 0; i < 8; i++) cellAt(base + i * 4, x0 + i * cw, y);
        frame(base, base + 32, y);
      });
      T(gMem, x0, y0 + 165, 'Reading order: a[0], b[0], a[1], b[1], …', { fill: 'ink-2' });
    } else {
      for (let r = 0; r < D.rows; r++) { T(gMem, 20, y0 + r * ch + 18, String(r), { size: 12, fill: 'muted', anchor: 'end' }); for (let c = 0; c < D.cols; c++) cellAt((r * D.cols + c) * D.bytes, x0 + c * cw, y0 + r * ch); }
      frame(0, D.rows * perRow, y0);
    }
  }

  function drawCache() {
    S.clear(gCache);
    const g = geometry(cache), lines = slotsNow(), X = 322, W = 290, now = pos ? res.log[pos - 1] : null;
    T(gCache, X, 18, g.sets > 8 ? 'Cache (first address of each block)' : 'Cache (small and fast)', { size: 15, weight: 600, fill: 'ink' });
    T(gCache, X, 36, `${g.lines} slot${g.lines > 1 ? 's' : ''} of ${g.block} bytes${g.ways > 1 ? `, in ${g.sets} group${g.sets > 1 ? 's' : ''} of ${g.ways}` : ''}`, { fill: 'muted' });
    const rows = Math.min(g.sets, 8), cols = Math.ceil(g.sets / rows), lab = cols === 1 ? 54 : 0;
    const setW = (W - lab) / cols, h = 27, cw = setW / g.ways;
    lines.forEach((set, s) => {
      const y = 48 + (s % rows) * h, x = X + lab + Math.floor(s / rows) * setW;
      if (lab) T(gCache, X, y + 18, `${g.ways > 1 ? 'group' : 'slot'} ${s}`, { fill: now?.set === s ? 'ink' : 'muted', weight: now?.set === s ? 600 : 400 });
      set.forEach((b, w) => {
        const here = now && b === now.blockNumber;
        R(gCache, x + w * cw + 1, y + 1, cw - 4, h - 3, { fill: b == null ? 'bg-2' : here ? (now.hit ? 'good' : 'bad') : 'part-share', op: b == null ? 1 : here ? 0.32 : 0.22, stroke: here ? 'ink' : 'line', sw: here ? 2 : 1 });
        const a = b * g.block;
        const label = b == null ? (cw > 44 ? 'empty' : '–') : cw >= 200 ? `block ${b}: addresses ${a} to ${a + g.block - 1}` : cw >= 68 ? `${a} to ${a + g.block - 1}` : String(a);
        T(gCache, x + w * cw + cw / 2 - 1, y + 18, label, { size: 12, anchor: 'middle', fill: b == null ? 'muted' : 'ink' });
      });
      if (g.ways > 1 && g.sets > 1) R(gCache, x - 1, y - 1, setW - 1, h, { fill: 'surface', op: 0, stroke: 'muted', sw: 1 });
    });
  }

  function drawNow() {
    S.clear(gNow);
    R(gNow, 10, 272, 602, 32, { fill: 'bg-2', r: 10 });
    const l = pos ? res.log[pos - 1] : null;
    if (!l) { T(gNow, 20, 293, 'Nothing read yet. The cache is empty.', { fill: 'muted' }); return; }
    const place = geometry(cache).ways > 1 ? `group ${l.set}` : `slot ${l.set}`;
    T(gNow, 20, 293, `Address ${l.address}: ${l.address} ÷ ${cache.block} = block ${l.blockNumber}, byte ${l.offset} → look in ${place}`, { fill: 'ink' });
    T(gNow, 602, 293, l.hit ? `Hit: ${D.hit} ns` : `Miss: ${D.hit} + ${D.penalty} extra = ${D.hit + D.penalty} ns`, { fill: l.hit ? 'good' : 'bad', weight: 700, anchor: 'end' });
  }

  function drawReads() {
    S.clear(gReads);
    T(gReads, 10, 324, `Reads so far: ${pos} of ${res.accesses}`, { weight: 600, fill: 'ink' });
    T(gReads, 612, 324, '✓ hit   × miss', { anchor: 'end', size: 12, fill: 'muted' });
    res.log.forEach((l, i) => {
      const x = 10 + (i % 32) * 18.85, y = 331 + Math.floor(i / 32) * 24, on = i < pos;
      R(gReads, x, y, 17, 22, { fill: on ? (l.hit ? 'good' : 'bad') : 'bg-2', op: on ? 0.85 : 1, r: 4 });
      if (on) T(gReads, x + 8.5, y + 16, l.hit ? '✓' : '×', { anchor: 'middle', fill: 'accent-ink', weight: 700 });
    });
  }

  function drawRuns() {
    S.clear(gRuns);
    T(gRuns, 10, 398, 'Finished runs', { weight: 600, fill: 'ink' });
    [['cache', 172], ['block', 224], ['choice', 272], ['hits', 324], ['average time for one read', 376]].forEach(([t, x]) => T(gRuns, x, 398, t, { size: 12, fill: 'muted' }));
    if (!history.length) T(gRuns, 10, 422, 'Your results will be listed here, so that you can compare them.', { fill: 'muted' });
    history.slice(-5).forEach((h, i, arr) => {
      const y = 403 + i * 20, newest = i === arr.length - 1;
      if (newest) R(gRuns, 4, y, 612, 20, { fill: 'bg-2', r: 6 });
      T(gRuns, 10, y + 15, NAMES[h.pattern], { fill: 'ink', weight: newest ? 600 : 400 });
      T(gRuns, 172, y + 15, `${h.size} B`); T(gRuns, 224, y + 15, `${h.block} B`); T(gRuns, 272, y + 15, `${h.ways} slot${h.ways > 1 ? 's' : ''}`);
      T(gRuns, 324, y + 15, `${h.hits}/${h.accesses}`);
      R(gRuns, 376, y + 4, h.avg * 1.75, 12, { fill: h.avg <= D.target ? 'good' : 'bad', op: 0.65, r: 2 });
      T(gRuns, 382 + h.avg * 1.75, y + 15, ns(h.avg), { weight: 600, fill: 'ink' });
    });
  }
  const draw = () => { drawMemory(); drawCache(); drawNow(); drawReads(); drawRuns(); stats(); };

  // ── controls
  const opt = (attr, v, label) => `<button class="chip-opt" data-${attr}="${v}" aria-pressed="false">${label}</button>`;
  controls.innerHTML = `
    <style>#ms li:not(.now):not(.done){display:none} #ms li.done{padding:4px 10px} #ms li.done span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}</style>
    <ul class="missions" id="ms"></ul>
    <div class="qcard" id="predict" hidden><p>Before you run it: both walks read the same 64 numbers once. Which has the lower average time?</p>
      <div class="toggle-row" style="margin-top:10px">${opt('predict', 'rows', 'Along the rows')}${opt('predict', 'equal', 'The same')}${opt('predict', 'cols', 'Down the columns')}</div></div>
    <div id="gPattern"><p class="small muted">Reading order</p><div class="toggle-row">${Object.entries(NAMES).map(([k, v]) => opt('pattern', k, v)).join('')}</div></div>
    <div id="gSize"><p class="small muted">Cache size</p><div class="toggle-row">${D.sizes.map((v) => opt('size', v, `${v} bytes`)).join('')}</div></div>
    <div id="gBlock"><p class="small muted">Block size</p><div class="toggle-row">${D.blocks.map((v) => opt('block', v, `${v} bytes`)).join('')}</div></div>
    <div id="gWays"><p class="small muted">Slots each block can choose from</p><div class="toggle-row">${D.ways.map((v) => opt('ways', v, v)).join('')}</div></div>
    <div class="toggle-row"><button class="btn primary sm" id="run">Run</button><button class="btn sm" id="step">One read</button><button class="btn ghost sm" id="again">Empty the cache</button></div>
    <div class="readout" id="read" aria-live="polite"></div>
    <div class="stats" id="stats"></div>
    <p class="small muted">The model is simple: one cache instead of three, tiny sizes, reads only, and no guessing ahead by the hardware. The extra 100 ns stays the same even for big blocks, which really take a little longer to fetch.</p>
    <div class="toggle-row"><button class="btn ghost sm" id="reset">Start the lab again</button></div>`;
  const $ = (s) => controls.querySelector(s);
  const say = (h) => { $('#read').innerHTML = fmt(h); };
  let ms;

  function stats() {
    const seen = res.log.slice(0, pos), miss = seen.filter((l) => !l.hit).length;
    const rate = pos ? miss / pos : 0;
    $('#stats').innerHTML = `
      <div class="stat"><span>Misses</span><b>${miss} of ${pos}</b><small>${pos ? `miss rate ${pct(rate)}` : 'nothing read yet'}</small></div>
      <div class="stat"><span>Average time</span><b>${pos ? ns(averageTime(rate, D.hit, D.penalty)) : '–'}</b><small>${pos ? `${D.hit} + ${+rate.toFixed(4)} × ${D.penalty}` : 'hit time + miss rate × 100'}</small></div>`;
  }
  const stage = () => ['ten', 'walks', 'fix', 'pair'].findIndex((id) => !ms.has(id));   // -1 = all done
  const allowed = () => ({ 0: ['same'], 1: ['rows', 'cols'], 2: ['rows', 'cols'], 3: ['pair'] }[stage()] || Object.keys(NAMES));
  // A finished run can be started again; if a new mission has begun, start with one of its orders.
  function rewind() { if (pos < res.accesses) return; if (!allowed().includes(pattern)) pattern = allowed()[0]; recompute(); }
  function sync() {
    const m = stage(), free = m === -1;
    $('#gPattern').hidden = m === 0 || (m === 3 && pattern === 'pair'); $('#gSize').hidden = !(free || m === 2); $('#gBlock').hidden = !(free || m === 2); $('#gWays').hidden = !(free || m >= 2);
    $('#predict').hidden = m !== 1;
    const press = (attr, v) => controls.querySelectorAll(`[data-${attr}]`).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[attr] === String(v))));
    press('pattern', pattern); press('size', cache.size); press('block', cache.block); press('ways', cache.ways); press('predict', predicted);
    controls.querySelectorAll('[data-pattern]').forEach((b) => { b.hidden = !allowed().includes(b.dataset.pattern); b.disabled = running; });
    controls.querySelectorAll('[data-size],[data-block]').forEach((b) => { b.disabled = running; });
    controls.querySelectorAll('[data-ways]').forEach((b) => { b.disabled = running || +b.dataset.ways * cache.block > cache.size; });
    controls.querySelectorAll('[data-predict]').forEach((b) => { b.disabled = running || !!predicted; });
    const wait = m === 1 && !predicted;
    $('#run').disabled = $('#step').disabled = running || wait;
    $('#run').textContent = pos >= res.accesses ? 'Run again' : 'Run';
    $('#again').disabled = running || pos === 0;
    $('#reset').disabled = running;
  }
  const refresh = () => { draw(); sync(); };

  // Why the finished run came out as it did.
  function why() {
    const per = cache.block / D.bytes, g = geometry(cache), out = [];
    const avg = averageTime(res.missRate, D.hit, D.penalty);
    out.push(`**${res.hits} hits in ${res.accesses}**, average **${ns(avg)}**.`);
    if (pattern === 'same') out.push('Only the first read went to RAM. The other nine found the number in the cache.');
    if (pattern === 'rows') out.push(per > 1 ? `Each slow trip brought ${per} numbers, and the walk used all ${per}: one miss, then ${per - 1} hits.` : 'A 4-byte block holds one number, so each new number needs its own trip.');
    if (pattern === 'cols') {
      if (!res.hits) out.push(per === 1 ? 'A 4-byte block brings no neighbours, so there is nothing to reuse.' : `Each trip brought ${per} numbers but only 1 was used. ${g.lines < D.rows ? `The walk needs 8 blocks before it returns to a row, and the cache holds ${g.lines}.` : `There are ${g.lines} slots, but these 8 blocks are allowed into only some of them, so they push each other out.`}`);
      else if (res.hits === 32) out.push('One block now covers two rows, so every second step down finds its number. The other half of each block is still wasted.');
      else out.push('One block from every row now fits in the cache, so each is still there when the walk comes back for its neighbours.');
    }
    if (pattern === 'pair') out.push(!res.hits ? '`a[0]` and `b[0]` are 64 bytes apart, so their blocks share a slot. Each read pushes out the block the next read needs.' : 'The two blocks no longer push each other out, so each slow trip pays for the reads that follow it.');
    return out.join(' ');
  }

  function finish() {
    const avg = averageTime(res.missRate, D.hit, D.penalty), m = stage();
    history.push({ pattern, ...cache, hits: res.hits, accesses: res.accesses, avg });
    const isStart = Object.entries(D.start).every(([k, v]) => cache[k] === v);
    let msg = why();
    if (m === 0 && pattern === 'same') { msg += ' This is the worked example. **Next:** choose a prediction.'; ms.done('ten'); }
    else if (m === 1) {
      ran.add(pattern);
      if (ran.size === 2) {
        const right = predicted === 'rows';
        msg += ` ${right ? 'You predicted it:' : 'A surprise?'} the same 64 numbers cost **26 ns** each by rows and **101 ns** by columns. Only the order changed. **Next:** help the column walk by changing the cache.`;
        ms.done('walks');
      } else msg += ` Now run the other order.`;
    } else if (m === 2) {
      if (pattern === 'cols' && avg <= D.target) { bigFix = true; msg += swapFix ? '' : ' It worked, but it took a different cache. Now go back to **64 bytes, 16-byte blocks, 1 slot**, and get 26 ns by swapping the loops.'; }
      if (pattern === 'rows' && isStart && bigFix) swapFix = true;
      if (pattern === 'rows' && isStart && !bigFix) msg += ' First bring the **column** walk down by changing the cache.';
      if (bigFix && swapFix) {
        msg += ' Swapping two lines of code did as much as buying a bigger cache. **Next:** two arrays that never hit.';
        ms.done('fix');
      }
    } else if (m === 3 && pattern === 'pair') {
      if (res.hits) { msg += ` The cache is still ${cache.size} bytes. A choice of ${cache.ways} slots was enough.`; ms.done('pair'); }
      else msg += ' Try giving each block a choice of slots.';
    }
    say(msg);
  }

  async function run() {
    if (running) return;
    rewind();
    running = true; sync(); say('Reading…');
    if (reducedMotion) pos = res.accesses;
    else {
      const from = pos, n = res.accesses - from, ms1 = pattern === 'same' ? 180 : D.stepMs;
      await S.tween(n * ms1, (k) => { const p = from + Math.max(1, Math.round(k * n)); if (p !== pos) { pos = p; draw(); } }, (k) => k);
      pos = res.accesses;
    }
    running = false;
    finishNow();
  }
  function finishNow() { draw(); finish(); drawRuns(); sync(); }
  function step() {
    if (running) return;
    rewind();
    pos += 1;
    if (pos === res.accesses) { finishNow(); return; }
    const l = res.log[pos - 1];
    refresh();
    say(l.hit ? `**Hit.** Block ${l.blockNumber} is already in the cache: ${D.hit} ns.` : `**Miss.** Block ${l.blockNumber} is not in the cache. An extra ${D.penalty} ns to fetch all ${cache.block} bytes of it${l.evicted != null ? `, and block ${l.evicted} is thrown out to make room` : ''}.`);
  }
  function change(fn, note) { if (running) return; fn(); recompute(); refresh(); if (note) say(note); }

  $('#run').addEventListener('click', run);
  $('#step').addEventListener('click', step);
  $('#again').addEventListener('click', () => change(() => {}, 'The cache is empty again. Press **Run**.'));
  $('#reset').addEventListener('click', init);
  controls.addEventListener('click', (e) => {
    const b = e.target.closest('.chip-opt'); if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.pattern) change(() => { pattern = d.pattern; }, `Reading order: **${NAMES[d.pattern]}**. The cache starts empty.`);
    if (d.size) change(() => { cache = { ...cache, size: +d.size }; cache.ways = Math.min(cache.ways, cache.size / cache.block); }, `The cache now has **${+d.size / cache.block}** slots. It starts empty.`);
    if (d.block) change(() => { cache = { ...cache, block: +d.block }; cache.ways = Math.min(cache.ways, cache.size / cache.block); }, `Each trip now brings **${+d.block / D.bytes}** number${+d.block > 4 ? 's' : ''}, and the cache has **${cache.size / +d.block}** slot${cache.size / +d.block > 1 ? 's' : ''}.`);
    if (d.ways) change(() => { cache = { ...cache, ways: +d.ways }; }, `Each block may now sit in **${d.ways}** slot${+d.ways > 1 ? 's' : ''}. The total size has not changed.`);
    if (d.predict) { predicted = d.predict; pattern = 'rows'; recompute(); refresh(); say('Noted. Now run **both** orders and compare.'); }
  });

  function init() {
    cache = { ...D.start }; pattern = 'same'; running = false; history = []; predicted = null; bigFix = swapFix = false; ran = new Set();
    ms = missionList($('#ms'), [
      { id: 'ten', text: 'Read **one number ten times** and check the 11 ns of the worked example.' },
      { id: 'walks', text: '**Predict**, then run the grid **along the rows** and **down the columns**.' },
      { id: 'fix', text: 'Bring the **column** walk down to **26 ns or less** by changing the cache. Then go back to the first cache and get 26 ns by **swapping the loops**.' },
      { id: 'pair', text: 'Two arrays read in turn never hit. Fix it **without a bigger cache**.' },
    ], () => ctx.complete('Order and placement decide the misses.'));
    recompute(); refresh();
    say('The cache is empty. Press **Run**, or go **one read** at a time.');
  }
  init();
  return S;
}
