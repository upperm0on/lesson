// Lab 1 — Rush hour at the till (2D). Run the manager's history report on the till, then on the
// warehouse, and watch the queue. Then change a price and see which system still remembers the old one.
import { createSvgStage } from '../core/stage2d.js';
import { axes, missionList } from '../core/chart2d.js';
import { rng } from '../core/rng.js';
import { esc, fmt } from '../ui/format.js';

/** Queue simulation (pure, testable). Returns queue length every 0.5 min and the average wait. */
export function simulate({ minutes, arrivalEvery, serve, serveSlow, report, seed }, onTill) {
  const r = rng(seed).next, arrivals = [];
  for (let t = r() * arrivalEvery; t < minutes; t += arrivalEvery * (0.5 + r())) arrivals.push(t);
  let free = 0; const done = [];
  for (const a of arrivals) {
    const start = Math.max(a, free);
    const slow = onTill && start >= report[0] && start < report[1];
    free = start + (slow ? serveSlow : serve);
    done.push({ a, start, end: free });
  }
  const series = [];
  for (let t = 0; t <= minutes; t += 0.5) series.push([t, done.filter((d) => d.a <= t && d.end > t).length]);
  const waits = done.map((d) => d.start - d.a);
  return { series, avgWait: waits.reduce((s, w) => s + w, 0) / waits.length, maxQueue: Math.max(...series.map((p) => p[1])), n: done.length };
}

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const S = createSvgStage(canvas, { width: 800, height: 560 });
  const col = (t) => S.color(t);

  // ── scene: the shop (top-left) ──
  const shop = S.group();
  S.el('rect', { x: 20, y: 20, width: 470, height: 210, rx: 12, style: `fill:${col('bg-2')}` }, shop);
  S.el('text', { x: 36, y: 46, style: `font-size:15px;font-weight:600;fill:${col('ink')}`, text: 'Kumasi provision shop, Saturday rush' }, shop);
  S.el('rect', { x: 40, y: 100, width: 70, height: 60, rx: 8, style: `fill:${col('surface')};stroke:${col('part-test')};stroke-width:2` }, shop);
  S.el('text', { x: 75, y: 135, 'text-anchor': 'middle', style: 'font-size:14px;font-weight:600', text: 'Till' }, shop);
  const tillState = S.el('text', { x: 75, y: 180, 'text-anchor': 'middle', style: `font-size:12px;fill:${col('muted')}`, text: 'serving' }, shop);
  const queueG = S.group(shop);
  const qText = S.el('text', { x: 470, y: 214, 'text-anchor': 'end', style: `font-size:13px;fill:${col('ink-2')}`, text: '' }, shop);
  const drawQueue = (n) => {
    S.clear(queueG);
    for (let i = 0; i < Math.min(n, 26); i++) {
      const x = 130 + (i % 13) * 27, y = 118 + Math.floor(i / 13) * 34;
      S.el('circle', { cx: x, cy: y, r: 7, style: `fill:${col(n > 8 ? 'bad' : 'ink-2')}` }, queueG);
      S.el('path', { d: `M${x - 10},${y + 22} q10,-18 20,0 z`, style: `fill:${col(n > 8 ? 'bad' : 'ink-2')}` }, queueG);
    }
    if (n > 26) S.el('text', { x: 130, y: 205, style: `font-size:12px;fill:${col('bad')}`, text: `+${n - 26} more outside` }, queueG);
    qText.textContent = `${n} waiting`;
  };

  // ── the manager's report card (top-right) ──
  const rep = S.group();
  S.el('rect', { x: 505, y: 20, width: 275, height: 210, rx: 12, style: `fill:${col('surface')};stroke:${col('line')};stroke-width:1.5` }, rep);
  S.el('text', { x: 520, y: 46, style: 'font-size:14px;font-weight:600', text: 'Manager: umbrellas sold,' }, rep);
  S.el('text', { x: 520, y: 64, style: 'font-size:14px;font-weight:600', text: 'rainy vs dry season?' }, rep);
  const repBody = S.group(rep);
  const repNote = (t, c = 'muted') => { S.clear(repBody); S.el('text', { x: 520, y: 110, style: `font-size:13px;fill:${col(c)}`, text: t }, repBody); };
  repNote('Not run yet');
  const drawReport = (rows) => {
    S.clear(repBody);
    const max = Math.max(...rows.flatMap((r) => [r[1], r[2]]));
    rows.forEach(([lab, rain, dry], i) => {
      const y = 84 + i * 26, w = (v) => (v / max) * 150;
      S.el('text', { x: 562, y: y + 15, 'text-anchor': 'end', style: `font-size:11px;fill:${col('muted')}`, text: lab }, repBody);
      S.el('rect', { x: 568, y: y + 2, width: w(rain), height: 9, rx: 2, style: `fill:${col('part-share')}` }, repBody);
      S.el('rect', { x: 568, y: y + 12, width: w(dry), height: 9, rx: 2, style: `fill:${col('part-listen')}` }, repBody);
    });
    S.el('text', { x: 520, y: 222, style: `font-size:11px;fill:${col('part-share')}`, text: '■ rainy' }, repBody);
    S.el('text', { x: 572, y: 222, style: `font-size:11px;fill:${col('part-listen')}`, text: '■ dry' }, repBody);
  };

  // ── chart: customers waiting over the hour (bottom) ──
  const chart = S.group();
  const ax = axes(S, chart, { x0: 80, y0: 500, x1: 770, y1: 280, xDomain: [0, D.minutes], yDomain: [0, 30], xTicks: 6, yTicks: 3, xLabel: 'minutes into the rush hour', yLabel: 'waiting' });
  const band = S.el('rect', { x: ax.x(D.report[0]), y: 280, width: ax.x(D.report[1]) - ax.x(D.report[0]), height: 220, style: `fill:${col('hot')};fill-opacity:0`, rx: 4 }, chart);
  const bandLabel = S.el('text', { x: (ax.x(D.report[0]) + ax.x(D.report[1])) / 2, y: 296, 'text-anchor': 'middle', style: `font-size:12px;fill:${col('hot')};opacity:0`, text: 'report running' }, chart);
  const lines = S.group(chart);
  const legend = S.group(chart);

  controls.innerHTML = `
    <ul class="missions" id="ms"></ul>
    <div class="toggle-row" id="runRow">
      <button class="btn chip" data-run="till">Run report on the <b>till</b></button>
      <button class="btn chip" data-run="wh">Run report on the <b>warehouse</b></button>
    </div>
    <div class="stats" id="stats" hidden>
      <div class="stat"><span>Longest queue</span><b id="sMax">–</b></div>
      <div class="stat"><span>Average wait</span><b id="sWait">–</b></div>
    </div>
    <div id="priceBox" hidden>
      <div class="qcard"><small>Rice 5 kg goes up from GH₵ ${D.rice.old} to GH₵ ${D.rice.new}.</small>
        <div class="toggle-row" style="margin-top:8px"><button class="btn chip" id="price">Change the price</button><button class="btn chip" id="ask" disabled>Ask: what did rice cost last month?</button></div></div>
      <table class="mini" id="priceTbl" style="margin-top:10px"></table>
    </div>
    <div class="readout" id="say">Run the manager’s report on the till first. Watch the queue.</div>`;
  const $ = (s) => controls.querySelector(s);
  const ms = missionList($('#ms'), [
    { id: 'till', text: 'Run the history report **on the till** during the rush.' },
    { id: 'wh', text: 'Run the same report **on the warehouse**.' },
    { id: 'price', text: 'Change a price, then ask **what it cost last month**.' },
  ], () => ctx.complete('You saw why warehouses exist'));

  let busy = false, runs = 0;
  const run = async (where) => {
    if (busy) return; busy = true;
    controls.querySelectorAll('[data-run]').forEach((b) => (b.disabled = true));
    const onTill = where === 'till';
    const sim = simulate(D, onTill);
    band.style.fillOpacity = onTill ? 0.08 : 0; bandLabel.style.opacity = onTill ? 1 : 0;
    const colr = onTill ? 'bad' : 'good';
    const pathEl = S.el('path', { d: '', style: `fill:none;stroke:${col(colr)};stroke-width:2.5` }, lines);
    S.el('text', { x: 760, y: 320 + runs * 18, 'text-anchor': 'end', style: `font-size:12px;fill:${col(colr)};font-weight:600`, text: onTill ? 'report on the till' : 'report on the warehouse' }, legend);
    runs++;
    repNote(onTill ? 'Running on the till…' : 'Running on the warehouse…');
    await S.tween(5200, (k) => {
      const n = Math.max(1, Math.round(k * sim.series.length));
      const pts = sim.series.slice(0, n);
      pathEl.setAttribute('d', pts.map(([t, q], i) => `${i ? 'L' : 'M'}${ax.x(t)},${ax.y(Math.min(q, 30))}`).join(' '));
      const [t, q] = pts[pts.length - 1];
      drawQueue(q);
      tillState.textContent = onTill && t >= D.report[0] && t < D.report[1] ? 'slowed by report' : 'serving';
      tillState.style.fill = tillState.textContent === 'serving' ? col('muted') : col('bad');
    }, (k) => k);
    $('#stats').hidden = false;
    $('#sMax').textContent = `${sim.maxQueue} people`;
    $('#sWait').textContent = `${sim.avgWait.toFixed(1)} min`;
    if (onTill) {
      drawReport(D.tillHistory);
      $('#say').innerHTML = fmt(`The report scanned the till’s database while it was serving customers. Each sale took **${D.serveSlow / D.serve}× longer**, and the queue grew to **${sim.maxQueue}**. And look at the answer: the till only keeps **this month**, so there is no rainy season to compare.`);
      ms.done('till');
    } else {
      drawReport(D.warehouseHistory);
      $('#say').innerHTML = fmt(`The warehouse is a separate machine, so the till never slowed down: the longest queue was **${sim.maxQueue}**. And the answer covers **five years**, because the warehouse keeps history. Rainy seasons sell about three times more umbrellas.`);
      ms.done('wh');
    }
    if (ms.has('till') && ms.has('wh')) $('#priceBox').hidden = false;
    busy = false;
    controls.querySelectorAll('[data-run]').forEach((b) => (b.disabled = false));
  };
  controls.querySelectorAll('[data-run]').forEach((b) => b.addEventListener('click', () => run(b.dataset.run)));

  const priceTable = (changed) => {
    $('#priceTbl').innerHTML = `<tr><th>Till (OLTP)</th><th>Warehouse</th></tr>
      <tr><td>${changed ? `<s>${D.rice.old}</s> → <b>${D.rice.new}</b>` : D.rice.old}</td><td>${D.rice.old} <small>(until ${esc(D.rice.changed)})</small>${changed ? `<br><b>${D.rice.new}</b> <small>(from ${esc(D.rice.changed)})</small>` : ''}</td></tr>`;
  };
  priceTable(false);
  $('#price').addEventListener('click', () => { priceTable(true); $('#price').disabled = true; $('#ask').disabled = false; $('#say').innerHTML = fmt('The till **overwrote** the old price. The warehouse **added a new row** with dates.'); });
  $('#ask').addEventListener('click', () => {
    $('#priceTbl').querySelectorAll('td')[0].classList.add('miss'); $('#priceTbl').querySelectorAll('td')[1].classList.add('hit');
    $('#say').innerHTML = fmt(`**Till:** “GH₵ ${D.rice.new}” — wrong, it only knows today. **Warehouse:** “GH₵ ${D.rice.old}”. That is what *time-variant* and *non-volatile* mean.`);
    ms.done('price');
  });
  drawQueue(0);
  return S;
}
