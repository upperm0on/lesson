// Lab 2 — ETL as tables (2D). Three source tables disagree. Switch on transform steps (each one
// outlines the cells it will fix), run the load, and read the warehouse table cell by cell.
import { createSvgStage } from '../core/stage2d.js';
import { svgTable } from '../core/chart2d.js';
import { esc, fmt } from '../ui/format.js';

const FIELDS = ['id', 'date', 'amount', 'region', 'product'];
const HEAD = ['ID', 'Date', 'Amount', 'Region', 'Product'];
const FIX_FIELD = { date: 'date', money: 'amount', name: 'region', key: 'product', dup: 'id' };

/** Pure: run the load with the given steps on. Returns warehouse rows, quarantine, dropped duplicates. */
export function load(D, on) {
  const step = (issue) => D.steps.find((s) => s.fixes === issue);
  const seen = new Set(), wh = [], quarantine = [], dropped = [];
  for (const r of D.records) {
    const key = `${r.id}|${r.date}|${r.amount}`;
    const isDup = seen.has(key); seen.add(key);
    if (isDup && on.has(step('dup').id)) { dropped.push(r); continue; }
    if (r.product === '—' && on.has(step('key').id)) { quarantine.push({ ...r, reason: 'no product ID' }); continue; }
    const out = { ...r, dirty: new Set() };
    if (D.fix.date[r.date]) { if (on.has(step('date').id)) out.date = D.fix.date[r.date]; else out.dirty.add('date'); }
    if (D.fix.money[r.amount]) { if (on.has(step('money').id)) out.amount = D.fix.money[r.amount]; else out.dirty.add('amount'); }
    if (D.fix.region[r.region]) { if (on.has(step('name').id)) out.region = D.fix.region[r.region]; else out.dirty.add('region'); }
    if (r.product === '—') out.dirty.add('product');
    if (isDup) out.dirty.add('id');
    wh.push(out);
  }
  return { wh, quarantine, dropped, dirtyRows: wh.filter((r) => r.dirty.size).length };
}

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const S = createSvgStage(canvas, { width: 800, height: 560 });
  const col = (t) => S.color(t);
  const on = new Set();
  const issueCells = (r) => {
    const cells = new Set();
    if (D.fix.date[r.date]) cells.add('date');
    if (D.fix.money[r.amount]) cells.add('amount');
    if (D.fix.region[r.region]) cells.add('region');
    if (r.product === '—') cells.add('product');
    return cells;
  };
  const dupIdx = new Set(); { const seen = new Set(); D.records.forEach((r, i) => { const k = `${r.id}|${r.date}|${r.amount}`; if (seen.has(k)) dupIdx.add(i); seen.add(k); }); }

  // ── source tables (left) ──
  const srcG = S.group();
  const srcCells = [];
  let y = 8;
  D.sources.forEach((src) => {
    S.el('text', { x: 10, y: y + 14, style: `font-size:13px;font-weight:600;fill:${col(src.color)}`, text: src.name }, srcG);
    const recs = D.records.map((r, i) => [r, i]).filter(([r]) => r.src === src.id);
    const cells = svgTable(S, srcG, 10, y + 22, [HEAD, ...recs.map(([r]) => FIELDS.map((f) => r[f]))], { colW: [50, 80, 92, 92, 66], rowH: 21, size: 11 });
    recs.forEach(([r, i], k) => srcCells[i] = { r, cells: cells[k + 1] });
    y += 22 + 21 * (recs.length + 1) + 14;
  });
  const outline = S.group();
  const paintSource = () => {
    S.clear(outline);
    srcCells.forEach(({ r, cells }, i) => {
      const bad = issueCells(r); if (dupIdx.has(i)) bad.add('id');
      FIELDS.forEach((f, c) => {
        if (!bad.has(f)) return;
        const issue = Object.keys(FIX_FIELD).find((k) => FIX_FIELD[k] === f && (k !== 'dup' || dupIdx.has(i)));
        const st = D.steps.find((s) => s.fixes === issue);
        const fixed = st && on.has(st.id);
        cells[c].rect.style.fill = col(fixed ? 'surface' : 'paper');
        const b = cells[c].rect.getBBox();
        S.el('rect', { x: b.x + 1.5, y: b.y + 1.5, width: b.width - 3, height: b.height - 3, rx: 3, style: `fill:none;stroke:${col(fixed ? 'accent' : 'warn')};stroke-width:${fixed ? 2 : 1.2};stroke-dasharray:${fixed ? '0' : '3 2'}` }, outline);
      });
    });
  };

  // ── warehouse + quarantine (right) ──
  S.el('text', { x: 420, y: 22, style: 'font-size:13px;font-weight:600', text: 'Warehouse · sales_fact' }, S.svg);
  const whG = S.group();
  const qTitle = S.el('text', { x: 420, y: 0, style: `font-size:13px;font-weight:600;fill:${col('warn')}`, text: '' }, S.svg);
  const qG = S.group();
  const audit = S.el('text', { x: 420, y: 548, style: `font-size:12px;fill:${col('muted')}`, text: 'No load yet.' }, S.svg);
  const emptyWh = () => { S.clear(whG); svgTable(S, whG, 420, 30, [HEAD], { colW: [52, 80, 76, 96, 66], rowH: 21, size: 11 }); qTitle.textContent = ''; S.clear(qG); };
  emptyWh();

  controls.innerHTML = `
    <div class="ctl-group"><span class="slot-l">Transform steps <small>(dashed = problem, blue = will be fixed)</small></span>
      <div class="toggle-row">${D.steps.map((s) => `<button class="chip-opt" data-step="${s.id}" aria-pressed="false" title="${esc(s.note)}">${esc(s.label)}</button>`).join('')}</div></div>
    <button class="btn primary" id="run">Run load</button>
    <div class="stats">
      <div class="stat good"><span>Clean rows loaded</span><b id="sOk">–</b></div>
      <div class="stat bad"><span>Dirty rows loaded</span><b id="sBad">–</b></div>
      <div class="stat"><span>Duplicates dropped</span><b id="sDup">–</b></div>
      <div class="stat"><span>Quarantined</span><b id="sQ">–</b></div>
    </div>
    <div class="readout" id="log">The dashed cells on the left are problems. Switch on a step to see which cells it fixes, then press <b>Run load</b>.</div>`;
  const $ = (s) => controls.querySelector(s);
  const sync = () => { controls.querySelectorAll('[data-step]').forEach((b) => b.setAttribute('aria-pressed', String(on.has(b.dataset.step)))); paintSource(); };
  controls.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => {
    if (busy) return;
    on.has(b.dataset.step) ? on.delete(b.dataset.step) : on.add(b.dataset.step); sync();
    const st = D.steps.find((s) => s.id === b.dataset.step);
    $('#log').innerHTML = fmt(`**${st.label}** ${on.has(st.id) ? 'on' : 'off'}: ${st.note}.`);
  }));
  sync();

  let busy = false;
  $('#run').addEventListener('click', async () => {
    if (busy) return; busy = true; $('#run').disabled = true;
    emptyWh();
    const res = load(D, on);
    for (let i = 0; i < res.wh.length; i++) {
      const r = res.wh[i];
      const cells = svgTable(S, whG, 420, 30 + 21 * (i + 1), [FIELDS.map((f) => r[f])], { colW: [52, 80, 76, 96, 66], rowH: 21, size: 11, cellStyle: (_, c) => (r.dirty.has(FIELDS[c]) ? { fill: 'bad', ink: 'accent-ink' } : {}) });
      cells[0].forEach(({ rect, t }) => { rect.style.opacity = 0; t.style.opacity = 0; });
      await S.tween(160, (k) => cells[0].forEach(({ rect, t }) => { rect.style.opacity = k; t.style.opacity = k; }));
    }
    const qy = 30 + 21 * (res.wh.length + 1) + 34;
    if (res.quarantine.length) {
      qTitle.setAttribute('y', qy - 8); qTitle.textContent = 'Quarantine (not loaded, reason kept)';
      svgTable(S, qG, 420, qy, [['ID', 'Source', 'Reason'], ...res.quarantine.map((r) => [r.id, D.sources.find((s) => s.id === r.src).name, r.reason])], { colW: [52, 150, 170], rowH: 21, size: 11 });
    }
    const clean = res.wh.length - res.dirtyRows;
    audit.textContent = `Audit: ${D.records.length} in · ${res.wh.length} loaded (${res.dirtyRows} dirty) · ${res.dropped.length} duplicate dropped · ${res.quarantine.length} quarantined`;
    $('#sOk').textContent = clean; $('#sBad').textContent = res.dirtyRows; $('#sDup').textContent = res.dropped.length; $('#sQ').textContent = res.quarantine.length;
    if (res.dirtyRows) {
      const left = D.steps.filter((s) => !on.has(s.id)).map((s) => s.label.toLowerCase());
      $('#log').innerHTML = fmt(`**${res.dirtyRows} dirty row${res.dirtyRows > 1 ? 's' : ''} got into the warehouse** (red cells). Any report on them would be wrong. Still off: ${left.join(', ')}.`);
    } else {
      $('#log').innerHTML = fmt('**Clean load.** Every warehouse row agrees on dates, cedis and region names. The duplicate was dropped, and rows with no product ID were quarantined **with a reason**, not silently lost.');
      ctx.complete('Clean load: zero dirty rows');
    }
    busy = false; $('#run').disabled = false;
  });
  return S;
}
