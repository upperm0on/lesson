// Lab 7 — Where does the CPU's time go? (2D timeline)
// One request to one device. The student chooses how the CPU finds out (polling or interrupt) and who carries the
// data (CPU or DMA). A to-scale timeline shows three lanes; below it, the CPU's own time is enlarged and split by
// job; a table keeps the results for this device. Model and costs: src/sim/m7.js (round numbers, not measurements).
import { createSvgStage } from '../core/stage2d.js';
import { missionList } from '../core/chart2d.js';
import { fmt } from '../ui/format.js';
import { request, DEVICES, COSTS, dmaBreakEven } from '../sim/m7.js';

const KINDS = {
  asking: { label: 'asking “ready?”', col: 'bad' },
  setup: { label: 'giving DMA its orders', col: 'part-think' },
  interrupt: { label: 'the interrupt', col: 'accent' },
  copying: { label: 'copying the data', col: 'part-listen' },
};
const NOTIFY = { poll: 'Polling', interrupt: 'Interrupt' };
const MOVE = { cpu: 'CPU copies', dma: 'DMA' };
const us = (n) => `${+(n / 1000).toFixed(2)}`.replace(/\B(?=(\d{3})+(?!\d))(?<!\.\d*)/g, ',') + '\u00a0µs';

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const S = createSvgStage(canvas, { width: 620, height: 575 });
  const col = S.color;
  const T = (g, x, y, text, { size = 13, fill = 'ink-2', weight = 400, anchor = 'start' } = {}) =>
    S.el('text', { x, y, 'text-anchor': anchor, style: `font-size:${Math.max(size, 12.4)}px;fill:${col(fill)};font-weight:${weight}`, text }, g);
  const R = (g, x, y, w, h, { fill = 'surface', stroke = 'none', r = 4, op = 1 } = {}) =>
    S.el('rect', { x, y, width: Math.max(0, w), height: h, rx: Math.min(r, w / 2), style: `fill:${col(fill)};fill-opacity:${op};stroke:${stroke === 'none' ? 'none' : col(stroke)};stroke-width:1.5` }, g);
  const G = S.group();

  let device, notify, move, words, shown, progress, running, runs, sizes, guess, pending, ms;
  const stage = () => ['key', 'disk', 'size', 'fast'].findIndex((id) => !ms.has(id));
  const sizing = () => (pending ? pending.from === 'size' : stage() === 2);   // a finished mission stays on screen until “Next”
  const dev = () => (sizing() ? { label: `Disk, ${words} word${words > 1 ? 's' : ''}`, wait: D.sizeWait, words } : DEVICES[device]);

  // ── drawing
  function drawTimeline(r) {
    const d = dev(), x0 = 66, x1 = 608, x = S.scale([0, r.elapsed], [x0, x1]);
    T(G, 10, 18, `${d.label}: ${us(d.wait)} of waiting, ${d.words} word${d.words > 1 ? 's' : ''} of data`, { size: 15, weight: 600, fill: 'ink' });
    T(G, 10, 36, 'The whole request, to scale. The time scale is different for each device.', { fill: 'muted' });
    const Y = { cpu: 46, device: 77, dma: 108 };
    [['cpu', 'CPU'], ['device', 'Device'], ['dma', 'DMA']].forEach(([k, l]) => { T(G, 10, Y[k] + 18, l, { weight: 600, fill: 'ink' }); R(G, x0, Y[k], x1 - x0, 26, { fill: 'bg-2', r: 3 }); });
    if (progress == null) { T(G, (x0 + x1) / 2, 64, 'Press Run to send one request.', { anchor: 'middle', fill: 'muted' }); }
    const now = (progress ?? 0) * r.elapsed;
    let tiny = 0;
    r.bars.forEach((b) => {
      const end = Math.min(b.end, now);
      if (end <= b.start) return;
      const full = x(b.end) - x(b.start), k = KINDS[b.kind];
      const w = Math.max(2, x(end) - x(b.start)), px = Math.min(x(b.start), x1 - 2);
      if (full < 3 && b.lane === 'cpu') tiny++;
      const fill = k ? k.col : b.kind === 'other programs' ? 'good' : b.lane === 'device' ? 'silver' : 'part-think';
      R(G, px, Y[b.lane], w, 26, { fill, op: b.kind === 'other programs' ? 0.3 : 0.7, r: 3 });
      const label = { asking: '“Ready?” “No.” “Ready?” “No.” …', 'other programs': 'running other programs', working: 'getting the data ready', setup: 'orders', 'moving data': 'moving data' }[b.kind] || b.kind;
      const short = { asking: 'asking', 'other programs': 'others', working: 'waiting', 'moving data': 'moves' }[b.kind] || label;
      const fits = [label, short].find((t) => x(end) - x(b.start) > t.length * 7 + 6);
      if (fits) T(G, x(b.start) + full / 2, Y[b.lane] + 18, fits, { anchor: 'middle', fill: 'ink' });
    });
    S.el('line', { x1: x0, x2: x1, y1: 141, y2: 141, style: `stroke:${col('ink-2')};stroke-width:1` }, G);
    for (let i = 0; i <= 4; i++) {
      const v = (r.elapsed * i) / 4;
      S.el('line', { x1: x(v), x2: x(v), y1: 137, y2: 145, style: `stroke:${col('ink-2')};stroke-width:1` }, G);
      T(G, x(v), 159, v === 0 ? '0' : us(v >= 1e6 ? Math.round(v / 1000) * 1000 : v), { size: 12, anchor: i === 4 ? 'end' : 'middle', fill: 'muted' });
    }
    if (progress === 1 && tiny) T(G, 10, 177, 'Some CPU work is too short to see at this scale. It is enlarged below.', { size: 12, fill: 'muted' });
  }

  function drawSplit(r) {
    const y = 186;
    R(G, 4, y, 612, 108, { fill: 'bg-2', r: 12 });
    T(G, 16, y + 24, 'The CPU’s own time, enlarged', { size: 15, weight: 600, fill: 'ink' });
    if (progress !== 1) { T(G, 16, y + 62, 'Shown when the request has finished.', { fill: 'muted' }); return; }
    T(G, 604, y + 24, `${us(r.cpu)} in all`, { size: 15, weight: 700, fill: 'ink', anchor: 'end' });
    const parts = r.bars.filter((b) => b.lane === 'cpu' && KINDS[b.kind]);
    const X = 16, W = 588;
    let x = X, tx = X;
    parts.forEach((b) => {
      const t = b.end - b.start, w = (t / r.cpu) * W, k = KINDS[b.kind];
      R(G, x, y + 34, Math.max(2, w - 2), 34, { fill: k.col, op: 0.7 }); x += w;
      R(G, tx, y + 80, 13, 13, { fill: k.col, op: 0.7, r: 3 });
      T(G, tx + 20, y + 91, `${k.label}: ${us(t)}`, { fill: 'ink' }); tx += 200;
    });
  }

  function drawRuns() {
    const y = 318;
    T(G, 10, y, `Results for: ${dev().label}`, { size: 15, weight: 600, fill: 'ink' });
    [['CPU finds out by', 10], ['who carries', 120], ['CPU time used', 210], ['data ready after', 510]].forEach(([t, x]) => T(G, x, y + 20, t, { size: 12, fill: 'muted' }));
    const list = [...(runs.get(device)?.values() || [])];
    if (!list.length) { T(G, 10, y + 50, 'Each choice you run is listed here.', { fill: 'muted' }); return; }
    const max = Math.max(...list.map((r) => r.cpu)), best = Math.min(...list.map((r) => r.cpu));
    list.forEach((r, i) => {
      const yy = y + 26 + i * 33, cur = r.key === `${notify}|${move}`;
      if (cur) R(G, 4, yy, 612, 32, { fill: 'bg-2', r: 8 });
      T(G, 10, yy + 21, NOTIFY[r.notify], { fill: 'ink', weight: cur ? 600 : 400 }); T(G, 120, yy + 21, MOVE[r.move], { fill: 'ink', weight: cur ? 600 : 400 });
      const w = Math.max(2, (r.cpu / max) * 180);
      R(G, 210, yy + 7, w, 18, { fill: r.cpu === best ? 'good' : 'bad', op: 0.65, r: 3 });
      T(G, 217 + w, yy + 21, us(r.cpu), { weight: 600, fill: 'ink' });
      T(G, 510, yy + 21, us(r.elapsed));
    });
  }

  // Mission 3: CPU time against size. Only the sizes the student has tried are drawn.
  function drawSizes() {
    const x0 = 46, x1 = 600, y0 = 446, y1 = 236, x = S.scale([0, D.sizeMax], [x0, x1]), y = S.scale([0, 12], [y0, y1]);
    T(G, 10, 18, 'One transfer from the disk, with an interrupt at the end', { size: 15, weight: 600, fill: 'ink' });
    T(G, 10, 36, 'Two carriers for the same data. Which costs the CPU less?', { fill: 'muted' });
    const a = request(dev(), { notify: 'interrupt', move: 'cpu' }), b = request(dev(), { notify: 'interrupt', move: 'dma' });
    [[a, 'CPU copies', 48], [b, 'DMA', 90]].forEach(([r, l, yy]) => {
      T(G, 10, yy + 22, l, { weight: 600, fill: 'ink' });
      let px = 96;
      r.bars.filter((q) => q.lane === 'cpu' && KINDS[q.kind]).forEach((q) => { const w = ((q.end - q.start) / 1000) * 38; R(G, px, yy, w - 1, 34, { fill: KINDS[q.kind].col, op: 0.7 }); px += w; });
      T(G, px + 10, yy + 22, us(r.cpu), { weight: 700, fill: 'ink' });
    });
    [['interrupt', 96], ['copying', 210], ['setup', 350]].forEach(([k, xx]) => { R(G, xx, 134, 13, 13, { fill: KINDS[k].col, op: 0.7, r: 3 }); T(G, xx + 19, 145, KINDS[k].label); });
    T(G, 10, 194, 'Every size you have tried', { size: 15, weight: 600, fill: 'ink' });
    [['part-listen', 'CPU copies', 230], ['part-think', 'DMA', 340]].forEach(([c, l, xx]) => { S.el('circle', { cx: xx, cy: 189, r: 5, style: `fill:${col(c)}` }, G); T(G, xx + 12, 194, l); });
    for (let v = 0; v <= 12; v += 3) { S.el('line', { x1: x0, x2: x1, y1: y(v), y2: y(v), style: `stroke:${col(v ? 'line' : 'ink-2')};stroke-width:1` }, G); T(G, x0 - 8, y(v) + 4, String(v), { size: 12, anchor: 'end', fill: 'muted' }); }
    for (let v = 0; v <= D.sizeMax; v += 10) T(G, x(v), y0 + 18, String(v), { size: 12, anchor: 'middle', fill: 'muted' });
    T(G, 10, 218, 'CPU time (µs)', { size: 12 }); T(G, (x0 + x1) / 2, y0 + 38, 'words in one transfer (4 bytes each)', { size: 13, anchor: 'middle' });
    S.el('line', { x1: x(words), x2: x(words), y1: y1, y2: y0, style: `stroke:${col('ink-2')};stroke-width:1;stroke-dasharray:4 4` }, G);
    sizes.forEach((w) => {
      const d = { wait: D.sizeWait, words: w }, big = w === words ? 6 : 4;
      S.el('circle', { cx: x(w), cy: y(request(d, 'interrupts').cpu / 1000), r: big, style: `fill:${col('part-listen')}` }, G);
      S.el('circle', { cx: x(w), cy: y(request(d, 'dma').cpu / 1000), r: big, style: `fill:${col('part-think')}` }, G);
    });
  }

  function draw() {
    S.clear(G);
    if (sizing()) { drawSizes(); return; }
    const r = request(dev(), { notify, move });
    drawTimeline(r); drawSplit(r); drawRuns();
  }

  // ── controls
  const opt = (attr, v, label) => `<button class="chip-opt" data-${attr}="${v}" aria-pressed="false">${label}</button>`;
  controls.innerHTML = `
    <style>#ms li:not(.now):not(.done){display:none} #ms li.done{padding:4px 10px} #ms li.done span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}</style>
    <ul class="missions" id="ms"></ul>
    <div class="qcard" id="predict" hidden><p>The very fast device answers in 3 µs, with 100 words. An interrupt costs 5 µs. If the CPU does the copying, which uses less CPU time?</p>
      <div class="toggle-row" style="margin-top:10px">${opt('predict', 'poll', 'Polling')}${opt('predict', 'interrupt', 'Interrupt')}</div></div>
    <div id="gDevice"><p class="small muted">Device</p><div class="toggle-row">${opt('device', 'key', 'Key press')}${opt('device', 'disk', 'Disk block')}${opt('device', 'fast', 'Very fast device')}</div></div>
    <div id="gNotify"><p class="small muted">How does the CPU find out?</p><div class="toggle-row">${opt('notify', 'poll', 'Polling')}${opt('notify', 'interrupt', 'Interrupt')}</div></div>
    <div id="gMove"><p class="small muted">Who carries the data?</p><div class="toggle-row">${opt('move', 'cpu', 'The CPU')}${opt('move', 'dma', 'DMA')}</div></div>
    <div id="gSize" hidden><label class="slider"><span>Size of one transfer, in words</span><input type="range" id="size" min="${D.sizeMin}" max="${D.sizeMax}" step="1"><output id="sizeOut"></output></label>
      <div class="toggle-row" style="margin-top:10px"><button class="btn sm" id="less" aria-label="One word fewer">− 1</button><button class="btn sm" id="more" aria-label="One word more">+ 1</button><button class="btn primary sm" id="claim">This is the smallest</button></div></div>
    <div class="toggle-row"><button class="btn primary sm" id="run">Run</button><button class="btn primary sm" id="next" hidden>Next mission</button></div>
    <div class="readout" id="read" aria-live="polite"></div>
    <table class="mini" id="costs"><tbody>
      <tr><td>One interrupt, with program switches</td><td>${us(COSTS.interrupt)}</td></tr><tr><td>CPU copies one word</td><td>${us(COSTS.copyWord)}</td></tr>
      <tr><td>CPU gives DMA its orders</td><td>${us(COSTS.dmaSetup)}</td></tr><tr><td>DMA moves one word</td><td>${us(COSTS.dmaWord)}</td></tr></tbody></table>
    <p class="small muted">These costs are round numbers chosen for the lesson. The model sends one request at a time, and assumes other programs always have work to do while the CPU is free.</p>
    <div class="toggle-row"><button class="btn ghost sm" id="reset">Start the lab again</button></div>`;
  const $ = (s) => controls.querySelector(s);
  const say = (h) => { $('#read').innerHTML = fmt(h); };

  function sync() {
    const m = stage();
    if (pending) {
      ['#gDevice', '#gNotify', '#gMove', '#gSize', '#run', '#predict'].forEach((q) => { $(q).hidden = true; });
      $('#next').hidden = false; $('#reset').disabled = false; return;
    }
    $('#next').hidden = true;
    const devices = { 0: ['key'], 1: ['disk'], 3: ['fast'] }[m] || Object.keys(DEVICES);
    $('#gDevice').hidden = m === 2 || devices.length === 1; $('#gNotify').hidden = m === 2; $('#gMove').hidden = m === 0 || m === 2; $('#gSize').hidden = m !== 2;
    $('#run').hidden = m === 2; $('#predict').hidden = m !== 3;
    controls.querySelectorAll('[data-device]').forEach((b) => { b.hidden = !devices.includes(b.dataset.device); });
    [['device', device], ['notify', notify], ['move', move], ['predict', guess]].forEach(([a, v]) => controls.querySelectorAll(`[data-${a}]`).forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset[a] === v)); b.disabled = running || (a === 'predict' && !!guess);
    }));
    $('#run').disabled = running || (m === 3 && !guess); $('#reset').disabled = running;
    $('#size').value = words; $('#sizeOut').textContent = words;
    $('#less').disabled = words <= D.sizeMin; $('#more').disabled = words >= D.sizeMax;
  }
  const refresh = () => { draw(); sync(); };

  function why(r) {
    const d = dev(), copy = d.words * COSTS.copyWord, out = [`**${us(r.cpu)}** of CPU time.`];
    if (notify === 'poll') out.push(`It asked “Ready?” for **${us(r.wasted)}**, and no other program could run.`);
    else out.push(`While the device worked, other programs ran. The interrupt itself cost ${us(COSTS.interrupt)}.`);
    if (move === 'cpu') out.push(`Copying ${d.words} word${d.words > 1 ? 's' : ''} took ${us(copy)}.`);
    else out.push(copy < COSTS.dmaSetup ? `DMA’s orders cost ${us(COSTS.dmaSetup)}, more than the ${us(copy)} of copying they saved.` : `DMA’s orders cost ${us(COSTS.dmaSetup)} and saved ${us(copy)} of copying.`);
    return out.join(' ');
  }

  function finish(r) {
    if (!runs.has(device)) runs.set(device, new Map());
    const key = `${notify}|${move}`, mine = runs.get(device);
    mine.set(key, { key, notify, move, cpu: r.cpu, elapsed: r.elapsed });
    let msg = why(r);
    const m = stage();
    if (m === 0) {
      if (mine.has('poll|cpu') && mine.has('interrupt|cpu')) { msg += ' From 100 ms down to about 5 µs for the same key. **Next:** a disk block, which has far more data.'; pending = { from: 'key', device: 'disk', notify: 'interrupt', move: 'cpu' }; ms.done('key'); }
      else msg += notify === 'poll' ? ' Now let the device ring instead.' : ' Run polling as well, to compare.';
    } else if (m === 1) {
      if (notify === 'interrupt' && move === 'dma') {
        if (mine.has('interrupt|cpu')) { msg += ' Asking was not the problem any more: **copying** was, 102.4 of 107.4 µs. **Next:** is DMA worth it for small transfers too?'; pending = { from: 'disk' }; ms.done('disk'); }
        else msg += ' Now run it with the CPU copying, to see what DMA took away.';
      } else msg += notify === 'poll' ? ' First stop the asking.' : ' Look at the enlarged bar. What is keeping the CPU busy now, and who else could do it?';
    } else if (m === 3) {
      const other = notify === 'poll' ? `interrupt|${move}` : `poll|${move}`;
      if (mine.has(other)) {
        const p = mine.get(`poll|${move}`).cpu, i = mine.get(`interrupt|${move}`).cpu;
        msg += ` With ${move === 'cpu' ? 'the CPU copying' : 'DMA'}, polling costs **${us(p)}** and the interrupt **${us(i)}**. ${guess === 'poll' ? 'You predicted it.' : 'You predicted the interrupt.'} The wait is shorter than the interruption, so it is cheaper to stay at the door.`;
        ms.done('fast');
      } else msg += ` Now run the other way of finding out, and keep ${move === 'cpu' ? 'the CPU copying' : 'DMA'}.`;
    }
    say(msg);
  }

  async function run() {
    if (running) return;
    running = true; progress = 0; sync(); say('Running…');
    const r = request(dev(), { notify, move });
    await S.tween(1600, (k) => { progress = k; draw(); }, (k) => k);
    progress = 1; running = false;
    finish(r); refresh();
  }
  function setSize(w) {
    words = Math.max(D.sizeMin, Math.min(D.sizeMax, w)); sizes.add(words); refresh();
    const a = COSTS.interrupt + words * COSTS.copyWord, b = COSTS.interrupt + COSTS.dmaSetup;
    say(`**${words} word${words > 1 ? 's' : ''}** (${words * 4} bytes). Copying costs ${us(words * COSTS.copyWord)} and DMA’s orders cost ${us(COSTS.dmaSetup)}. ${a === b ? '**A tie.**' : a > b ? '**DMA** costs the CPU less.' : '**Copying** costs the CPU less.'}`);
  }
  function claim() {
    const best = dmaBreakEven();
    if (words === best) {
      pending = { from: 'size', device: 'fast', notify: 'poll', move: 'cpu' }; ms.done('size'); refresh();
      say(`Yes: **${best} words, ${best * 4} bytes**. At ${best - 1} words, copying takes exactly the ${us(COSTS.dmaSetup)} that the orders cost, so it is a tie. The interrupt is paid either way. **Next:** make a prediction about a very fast device.`);
    } else say(words < best ? `Not yet. At ${words} words DMA does not cost **less** than copying${words === best - 1 ? ': it is a tie' : ''}. Go bigger.` : `DMA wins at ${words} words, but it also wins at ${words - 1}. Go smaller.`);
  }

  function nextMission() {
    if (!pending) return;
    ({ device, notify, move } = { device, notify, move, ...pending });
    pending = null; progress = null;
    if (sizing()) { setSize(words); return; }
    refresh();
    say(stage() === 3 ? 'Make your prediction first.' : `One disk block of 1,024 words. ${NOTIFY[notify]}, and the CPU copies. Press **Run**.`);
  }
  $('#run').addEventListener('click', run);
  $('#next').addEventListener('click', nextMission);
  $('#size').addEventListener('input', (e) => setSize(+e.target.value));
  $('#less').addEventListener('click', () => setSize(words - 1));
  $('#more').addEventListener('click', () => setSize(words + 1));
  $('#claim').addEventListener('click', claim);
  $('#reset').addEventListener('click', init);
  controls.addEventListener('click', (e) => {
    const b = e.target.closest('.chip-opt'); if (!b || b.disabled || running) return;
    const d = b.dataset;
    if (d.predict) { guess = d.predict; refresh(); say('Noted. Now run **both** ways of finding out and compare.'); return; }
    if (d.device) device = d.device; if (d.notify) notify = d.notify; if (d.move) move = d.move;
    progress = null; refresh();
    say(`${NOTIFY[notify]}, and ${move === 'cpu' ? 'the CPU copies the data' : 'DMA carries the data'}. Press **Run**.`);
  });

  function init() {
    device = 'key'; notify = 'poll'; move = 'cpu'; words = D.sizeStart; progress = null; running = false; runs = new Map(); sizes = new Set(); guess = null; pending = null;
    ms = missionList($('#ms'), [
      { id: 'key', text: 'One **key press**: run it with **polling**, then with an **interrupt**.' },
      { id: 'disk', text: 'One **disk block**: the interrupt stops the asking. Find what **still** keeps the CPU busy, and remove it.' },
      { id: 'size', text: 'Find the **smallest transfer** for which DMA costs the CPU less than copying.' },
      { id: 'fast', text: 'A **very fast device**: predict, then find a case where **polling wins**.' },
    ], () => ctx.complete('No method wins everywhere.'));
    refresh();
    say('One key press, with the CPU **polling**. Press **Run**.');
  }
  init();
  return S;
}
