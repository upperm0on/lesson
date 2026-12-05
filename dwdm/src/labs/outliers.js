// Lab 12 — anomalies in mobile money transfers (2D: hour × amount). Click a point to watch random
// cuts isolate it; compare a z-score on amount alone with Isolation Forest on both attributes.
import { createSvgStage } from '../core/stage2d.js';
import { rng, clamp } from '../core/rng.js';
import { esc } from '../ui/format.js';

const cN = (n) => (n > 2 ? 2 * (Math.log(n - 1) + 0.5772156649) - (2 * (n - 1)) / n : n === 2 ? 1 : 0);

export function makeTransfers({ n, planted, seed }) {
  const R = rng(seed);
  const T = Array.from({ length: n }, () => ({
    amount: Math.round(Math.exp(5 + R.gauss() * 0.6)), hour: clamp(14 + R.gauss() * 3.2, 7, 22), km: Math.min(120, -Math.log(1 - R.next()) * 8), odd: false,
  }));
  for (let i = 0; i < planted; i++) {
    const big = i < planted / 3;
    T.push(big ? { amount: Math.round(R.range(6000, 20000)), hour: clamp(13 + R.gauss() * 3, 8, 20), km: R.range(1, 15), odd: 'huge amount' }
      : { amount: Math.round(R.range(90, 300)), hour: R.range(1, 4), km: R.range(220, 450), odd: 'normal amount, middle of the night' });
  }
  return T;
}
export const feats = (t) => [Math.log(t.amount), t.hour];

export function isolationForest(X, { trees, sample, seed }) {
  const R = rng(seed), lim = Math.ceil(Math.log2(sample)), D = X[0].length;
  const build = (idx, h) => {
    if (h >= lim || idx.length <= 1) return { size: idx.length };
    const f = Math.floor(R.next() * D);
    const vals = idx.map((i) => X[i][f]); const lo = Math.min(...vals), hi = Math.max(...vals);
    if (lo === hi) return { size: idx.length };
    const t = R.range(lo, hi);
    return { f, t, l: build(idx.filter((i) => X[i][f] < t), h + 1), r: build(idx.filter((i) => X[i][f] >= t), h + 1) };
  };
  const forest = Array.from({ length: trees }, () => {
    const idx = []; while (idx.length < Math.min(sample, X.length)) idx.push(Math.floor(R.next() * X.length));
    return build(idx, 0);
  });
  const path = (node, x, h) => (node.f == null ? h + cN(node.size) : path(x[node.f] < node.t ? node.l : node.r, x, h + 1));
  return X.map((x) => 2 ** (-(forest.reduce((s, tr) => s + path(tr, x, 0), 0) / trees) / cN(Math.min(sample, X.length))));
}

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const T = makeTransfers(D), X = T.map(feats);
  const iso = isolationForest(X, D);
  const mu = T.reduce((s, t) => s + t.amount, 0) / T.length, sd = Math.sqrt(T.reduce((s, t) => s + (t.amount - mu) ** 2, 0) / T.length);
  const zs = T.map((t) => Math.abs((t.amount - mu) / sd));
  const mins = [Math.log(20), 0], maxs = [Math.log(25000), 24];
  const S = createSvgStage(canvas, { width: 800, height: 560 });
  const col = (t) => S.color(t);
  const X0 = 112, X1 = 775, Y0 = 490, Y1 = 30;
  const sx = (h) => X0 + (h / 24) * (X1 - X0), sy = (la) => Y0 - ((la - mins[0]) / (maxs[0] - mins[0])) * (Y0 - Y1);
  const plot = S.group();
  S.el('rect', { x: X0, y: Y1, width: X1 - X0, height: Y0 - Y1, style: `fill:${col('surface')};stroke:${col('ink-2')};stroke-width:1.2` }, plot);
  S.el('rect', { x: sx(0), y: Y1, width: sx(6) - sx(0), height: Y0 - Y1, style: `fill:${col('part-share')};fill-opacity:.05` }, plot);
  S.el('text', { x: sx(3), y: Y1 + 18, 'text-anchor': 'middle', style: `font-size:11px;fill:${col('muted')}`, text: 'night' }, plot);
  [0, 6, 12, 18, 24].forEach((h) => S.el('text', { x: sx(h), y: Y0 + 18, 'text-anchor': 'middle', style: `font-size:12px;fill:${col('muted')}`, text: `${String(h).padStart(2, '0')}:00` }, plot));
  [20, 100, 1000, 10000].forEach((a) => { S.el('line', { x1: X0, x2: X1, y1: sy(Math.log(a)), y2: sy(Math.log(a)), style: `stroke:${col('line')}` }, plot); S.el('text', { x: X0 - 8, y: sy(Math.log(a)) + 4, 'text-anchor': 'end', style: `font-size:12px;fill:${col('muted')}`, text: `GH₵ ${a.toLocaleString()}` }, plot); });
  S.el('text', { x: (X0 + X1) / 2, y: Y0 + 42, 'text-anchor': 'middle', style: 'font-size:13px;font-weight:600', text: 'hour of the transfer →' }, plot);
  S.el('text', { x: 18, y: (Y0 + Y1) / 2, 'text-anchor': 'middle', transform: `rotate(-90 18 ${(Y0 + Y1) / 2})`, style: 'font-size:13px;font-weight:600', text: 'amount (log scale) →' }, plot);
  const cutG = S.group(), boxG = S.group(), ptG = S.group();
  const dots = T.map((t, i) => { const c = S.el('circle', { cx: sx(t.hour), cy: sy(X[i][0]), r: 4.5 }, ptG); S.pick(c, () => isolate(i)); return c; });
  const ring = S.el('circle', { r: 10, style: `fill:none;stroke:${col('ink')};stroke-width:2;opacity:0` }, ptG);

  let anim = 0;
  const isolated = { normal: null, odd: null };
  async function isolate(i) {
    const my = ++anim; const R = rng(1000 + i + Math.floor(Math.random() * 1000));
    S.clear(cutG); S.clear(boxG);
    ring.setAttribute('cx', sx(T[i].hour)); ring.setAttribute('cy', sy(X[i][0])); ring.style.opacity = 1;
    let lo = [...mins], hi = [...maxs], inside = X.map((_, j) => j), cuts = 0;
    const boxEl = S.el('rect', { style: `fill:${col('hot')};fill-opacity:.07;stroke:${col('hot')};stroke-width:2` }, boxG);
    const showBox = () => { boxEl.setAttribute('x', sx(lo[1])); boxEl.setAttribute('width', sx(hi[1]) - sx(lo[1])); boxEl.setAttribute('y', sy(hi[0])); boxEl.setAttribute('height', sy(lo[0]) - sy(hi[0])); };
    showBox();
    while (inside.length > 1 && cuts < 60) {
      const f = Math.floor(R.next() * 2), t = R.range(lo[f], hi[f]);
      const mine = X[i][f] < t;
      if (f === 0) S.el('line', { x1: sx(lo[1]), x2: sx(hi[1]), y1: sy(t), y2: sy(t), style: `stroke:${col('hot')};stroke-width:1.2;stroke-dasharray:4 3` }, cutG);
      else S.el('line', { x1: sx(t), x2: sx(t), y1: sy(lo[0]), y2: sy(hi[0]), style: `stroke:${col('hot')};stroke-width:1.2;stroke-dasharray:4 3` }, cutG);
      if (mine) hi[f] = t; else lo[f] = t;
      inside = inside.filter((j) => (mine ? X[j][f] < t : X[j][f] >= t));
      cuts++; showBox();
      $('#read').innerHTML = `Cut ${cuts}: <b>${inside.length}</b> transfer${inside.length > 1 ? 's' : ''} still in the box with it…`;
      await new Promise((r) => setTimeout(r, 160));
      if (my !== anim) return;
    }
    const t = T[i];
    const kind = t.odd ? 'odd' : 'normal';
    isolated[kind] = cuts;
    $('#read').innerHTML = `GH₵ ${t.amount.toLocaleString()} at ${String(Math.floor(t.hour)).padStart(2, '0')}:${String(Math.floor((t.hour % 1) * 60)).padStart(2, '0')}.<br>
      Isolated in <b>${cuts} cut${cuts > 1 ? 's' : ''}</b>. Isolation Forest score ${iso[i].toFixed(2)} ${t.odd ? `· <b>planted fraud</b> (${esc(t.odd)})` : '· a normal transfer'}.
      ${isolated.normal && isolated.odd ? `<br>Normal: ${isolated.normal} cuts vs odd: ${isolated.odd} cuts. (Random — the forest averages 100 trees.)` : `<br>Now click a ${t.odd ? 'normal transfer from the main cloud' : 'lonely point far from the cloud'}.`}`;
    check();
  }

  const st = { method: 'iso', pct: 5 };
  controls.innerHTML = `
    <ul class="missions" id="ms"></ul>
    <div class="ctl-group"><span class="slot-l">Detector</span><div class="toggle-row"><button class="chip-opt" data-m="z">z-score on amount</button><button class="chip-opt" data-m="iso">Isolation Forest (amount + hour)</button></div></div>
    <label class="slider" style="--c:var(--hot)"><span><b>Flag the top</b> <small>% most suspicious</small></span><input type="range" min="1" max="15" step="1" value="5" id="pct"><output id="pctO"></output></label>
    <div class="stats"><div class="stat"><span>Flagged</span><b id="fl"></b></div><div class="stat"><span>Planted frauds caught</span><b id="cg"></b></div></div>
    <div class="readout" id="read">Click any dot to watch random cuts isolate it.</div>`;
  const $ = (s) => controls.querySelector(s);
  let caughtShare = 0, flaggedShare = 0;
  function update() {
    const score = st.method === 'iso' ? iso : zs;
    const k = Math.round((st.pct / 100) * T.length);
    const top = new Set(score.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0]).slice(0, k).map(([, i]) => i));
    const planted = T.filter((t) => t.odd).length, caught = T.filter((t, i) => t.odd && top.has(i)).length;
    caughtShare = caught / planted; flaggedShare = k / T.length;
    dots.forEach((c, i) => c.setAttribute('style', top.has(i) ? `fill:${col('hot')}` : `fill:${col('part-share')};fill-opacity:.45`));
    controls.querySelectorAll('[data-m]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === st.method)));
    $('#pctO').textContent = `${st.pct}%`; $('#fl').textContent = `${k} of ${T.length}`; $('#cg').textContent = `${caught} of ${planted}`;
    const missedCtx = T.filter((t, i) => t.odd && !t.odd.startsWith('huge') && !top.has(i)).length;
    if (st.method === 'z') $('#read').innerHTML = `z-score looks only at amount. It catches the huge transfers but misses <b>${missedCtx}</b> normal-sized transfers made in the middle of the night: on the amount axis alone they look ordinary.`;
    check();
  }
  function check() {
    const goal3 = st.method === 'iso' && caughtShare >= 0.8 && flaggedShare <= 0.06;
    $('#ms').innerHTML = `<li class="${isolated.normal ? 'done' : 'now'}"><span>Isolate a <b>normal</b> transfer (click one in the crowd).</span></li>
      <li class="${isolated.odd ? 'done' : isolated.normal ? 'now' : ''}"><span>Isolate an <b>odd</b> one (click a lonely dot).</span></li>
      <li class="${goal3 ? 'done' : ''}"><span>With Isolation Forest, catch ≥ 80% of planted frauds while flagging ≤ 6%.</span></li>`;
    if (isolated.normal && isolated.odd && goal3) ctx.complete('Isolated and caught the odd ones');
  }
  controls.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => { st.method = b.dataset.m; update(); }));
  $('#pct').addEventListener('input', (e) => { st.pct = +e.target.value; update(); });
  update();
  return S;
}
