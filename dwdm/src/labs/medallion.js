// Lab 6 — The data refinery (2D). Raw events land in bronze, get cleaned into silver, and are
// summed into gold. Click a gold number to trace exactly which raw events it came from (lineage).
import { createSvgStage } from '../core/stage2d.js';
import { missionList } from '../core/chart2d.js';
import { esc, fmt } from '../ui/format.js';

/** Pure: bronze events → silver rows (typed, conformed, de-duplicated) → gold totals. */
export function refine(D) {
  const seen = new Set(), silver = [], rejected = [], dupes = [];
  D.events.forEach((e, i) => {
    const amt = Number(e.amt);
    if (Number.isNaN(amt)) { rejected.push(i); return; }
    if (seen.has(e.id)) { dupes.push(i); return; }
    seen.add(e.id);
    silver.push({ id: e.id, time: e.t, amount: amt, region: D.regionMap[e.rgn.toLowerCase()] || e.rgn, from: i });
  });
  const totals = {};
  silver.forEach((r) => { (totals[r.region] ||= { region: r.region, amount: 0, rows: [] }); totals[r.region].amount += r.amount; totals[r.region].rows.push(r); });
  const gold = Object.values(totals).sort((a, b) => b.amount - a.amount);
  return { silver, gold, rejected, dupes };
}

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const S = createSvgStage(canvas, { width: 800, height: 560 });
  const col = (t) => S.color(t);
  const res = refine(D);
  const RH = 30, Y0 = 92;
  const L = { bronze: { x: 8, w: 300 }, silver: { x: 336, w: 230 }, gold: { x: 594, w: 198 } };
  const lineG = S.group();
  const layerG = {};
  D.layers.forEach((ly) => {
    const g = S.group(); layerG[ly.id] = g;
    const { x, w } = L[ly.id];
    S.el('rect', { x, y: 14, width: w, height: 532, rx: 12, style: `fill:${col(ly.color)};fill-opacity:.12;stroke:${col(ly.color)};stroke-width:1.5` }, g);
    S.el('text', { x: x + 12, y: 40, style: 'font-size:15px;font-weight:600', text: ly.name }, g);
    S.el('text', { x: x + 12, y: 60, style: `font-size:12px;fill:${col('muted')}`, text: ly.note }, g);
  });
  const rowsG = { bronze: S.group(), silver: S.group(), gold: S.group() };
  const rowRect = { bronze: [], silver: [], gold: [] };
  const row = (layer, i, label, { mono = false, tone = 'surface', ink = 'ink-2', pick } = {}) => {
    const { x, w } = L[layer], y = Y0 + i * RH;
    const g = S.el('g', {}, rowsG[layer]);
    const r = S.el('rect', { x: x + 8, y, width: w - 16, height: RH - 6, rx: 5, style: `fill:${col(tone)};stroke:${col('line')}` }, g);
    S.el('text', { x: x + 14, y: y + 16, style: `font-size:${mono ? 10 : 12}px;fill:${col(ink)};${mono ? 'font-family:var(--font-mono)' : ''}`, text: label }, g);
    if (pick) S.pick(g, pick);
    g.style.opacity = 0;
    rowRect[layer][i] = { g, r, y: y + (RH - 6) / 2, x0: x + 8, x1: x + w - 8 };
    return g;
  };
  const show = async (layer) => { const gs = rowRect[layer].filter(Boolean).map((o) => o.g); for (const g of gs) await S.tween(110, (k) => (g.style.opacity = k)); };

  controls.innerHTML = `
    <ul class="missions" id="ms"></ul>
    <div class="toggle-row">
      <button class="btn chip" id="ing">1 · Ingest raw events</button>
      <button class="btn chip" id="sil" disabled>2 · Refine to silver</button>
      <button class="btn chip" id="gol" disabled>3 · Build gold</button>
    </div>
    <div class="stats"><div class="stat"><span>Bronze</span><b id="nb">0</b></div><div class="stat"><span>Silver</span><b id="ns">0</b></div><div class="stat"><span>Gold</span><b id="ng">0</b></div><div class="stat"><span>Kept back</span><b id="nk">0</b></div></div>
    <div class="readout" id="say">Payment events from the MoMo app arrive as raw JSON. Press <b>Ingest</b>.</div>`;
  const $ = (s) => controls.querySelector(s);
  const ms = missionList($('#ms'), [
    { id: 'gold', text: 'Refine one batch all the way to **gold**.' },
    { id: 'trace', text: 'Click a **gold** total and trace it back to the raw events.' },
  ], () => ctx.complete('Refined to gold and traced the lineage'));

  $('#ing').addEventListener('click', async () => {
    $('#ing').disabled = true;
    D.events.forEach((e, i) => row('bronze', i, `{"id":"${e.id}","amt":"${e.amt}","rgn":"${e.rgn}"}`, { mono: true }));
    await show('bronze');
    $('#nb').textContent = D.events.length;
    $('#say').innerHTML = fmt(`**${D.events.length} raw events in bronze**, exactly as the app sent them. Spot the problems: a repeated id, an amount that isn’t a number, four spellings of regions. Bronze keeps them all, untouched.`);
    $('#sil').disabled = false;
  });
  $('#sil').addEventListener('click', async () => {
    $('#sil').disabled = true;
    res.rejected.forEach((i) => { rowRect.bronze[i].r.style.fill = col('paper'); });
    res.dupes.forEach((i) => { rowRect.bronze[i].r.style.fill = col('bg-2'); });
    res.silver.forEach((r, i) => row('silver', i, `${r.id} · ${r.time} · ${r.amount.toFixed(2)} · ${r.region}`));
    await show('silver');
    $('#ns').textContent = res.silver.length; $('#nk').textContent = res.rejected.length + res.dupes.length;
    $('#say').innerHTML = fmt(`**Silver:** amounts are numbers, regions are conformed (“Gt. Accra”, “G. Accra” → Greater Accra), and the retried payment **${D.events[res.dupes[0]].id}** appears once. The unreadable event (amt "abc", yellow) is **not deleted**: it stays in bronze for someone to fix.`);
    $('#gol').disabled = false;
  });
  $('#gol').addEventListener('click', async () => {
    $('#gol').disabled = true;
    res.gold.forEach((g, i) => row('gold', i, `${g.region}: GH₵ ${g.amount.toFixed(2)}`, { tone: 'paper', ink: 'ink', pick: () => trace(i) }));
    rowsG.gold.querySelectorAll('g').forEach((g, i) => g.setAttribute('data-gold', i));
    await show('gold');
    $('#ng').textContent = res.gold.length;
    $('#say').innerHTML = fmt('**Gold:** revenue per region, ready for the CEO’s dashboard. Now click a gold total: **where did that number come from?**');
    ms.done('gold');
  });

  function trace(gi) {
    S.clear(lineG);
    const g = res.gold[gi];
    Object.values(rowRect).flat().forEach((o) => { if (o) o.g.style.opacity = 0.35; });
    rowRect.gold[gi].g.style.opacity = 1;
    const link = (a, b, dash = '') => S.el('path', { d: `M${a.x1},${a.y} C${a.x1 + 14},${a.y} ${b.x0 - 14},${b.y} ${b.x0},${b.y}`, style: `fill:none;stroke:${col('hot')};stroke-width:2${dash ? `;stroke-dasharray:${dash}` : ''}` }, lineG);
    const srcs = [];
    g.rows.forEach((r) => {
      const si = res.silver.indexOf(r);
      rowRect.silver[si].g.style.opacity = 1; link(rowRect.silver[si], rowRect.gold[gi]);
      D.events.forEach((e, bi) => { if (e.id === r.id) { rowRect.bronze[bi].g.style.opacity = 1; link(rowRect.bronze[bi], rowRect.silver[si], res.dupes.includes(bi) ? '4 3' : ''); srcs.push(bi); } });
    });
    const dup = srcs.filter((i) => res.dupes.includes(i)).length;
    $('#say').innerHTML = fmt(`**Lineage:** GH₵ ${g.amount.toFixed(2)} for ${g.region} = ${g.rows.map((r) => r.amount.toFixed(2)).join(' + ')}, from silver rows ${g.rows.map((r) => r.id).join(', ')}, which came from ${srcs.length} raw event${srcs.length > 1 ? 's' : ''}${dup ? ` (dashed: ${dup} retry dropped as a duplicate)` : ''}. If an auditor asks, you can prove every cedi.`);
    ms.done('trace');
  }
  return S;
}
