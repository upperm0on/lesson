// Lab 5 — row store vs column store: which disk pages does each query touch?
import { createStage, THREE, col, ease } from '../core/stage3d.js';
import { esc } from '../ui/format.js';

const COL_COLORS = ['muted', 'part-listen', 'part-think', 'part-find', 'part-share', 'part-test'];
const REGION_COLORS = { Ashanti: 'part-listen', 'Greater Accra': 'part-think', Northern: 'part-find', Volta: 'part-share' };

export function mount({ canvas, controls }, ctx) {
  const { cols, regions, queries } = ctx.data;
  const N = regions.length, C = cols.length, PAGE = 12;
  const amounts = regions.map((_, i) => 40 + ((i * 37) % 90));
  const S = createStage(canvas, { camera: [0, 9, 12], target: [0, 0, 0.8], minDistance: 7 });
  S.ground(50, -0.1);

  // pages (trays)
  const trayGeo = new THREE.BoxGeometry(2.35, 0.12, 2.2);
  const pages = Array.from({ length: 6 }, (_, p) => {
    const m = new THREE.Mesh(trayGeo, new THREE.MeshStandardMaterial({ color: col('line'), roughness: 0.8, emissive: col('hot'), emissiveIntensity: 0 }));
    m.position.set((p - 2.5) * 2.65, 0, 0); m.receiveShadow = true; S.scene.add(m);
    const l = S.label('', 'tagline'); l.position.set(0, -0.05, 1.35); m.add(l);
    return { m, l };
  });
  const mv = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 1.6), new THREE.MeshStandardMaterial({ color: col('line'), emissive: col('hot'), emissiveIntensity: 0 }));
  mv.position.set(0, 0, 3.6); mv.visible = false; S.scene.add(mv);
  const mvl = S.label('<b>Materialised view</b><small>amount by region</small>', 'pill'); mvl.position.set(0, 0.2, 4.7); mvl.visible = false; S.scene.add(mvl);
  const mvBlocks = [];
  ['Ashanti', 'Greater Accra', 'Northern', 'Volta'].forEach((r, i) => [0, 1].forEach((j) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.3), S.mat(j ? 'part-test' : REGION_COLORS[r]));
    b.position.set((i - 1.5) * 0.55, 0.22, 3.4 + j * 0.45); b.visible = false; S.scene.add(b); mvBlocks.push(b);
  }));

  // value blocks
  const blocks = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < C; c++) {
    const colour = cols[c] === 'Region' ? REGION_COLORS[regions[r]] : COL_COLORS[c];
    const h = cols[c] === 'Amount' ? 0.15 + amounts[r] / 200 : 0.24;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, h, 0.3), S.mat(colour)); m.castShadow = true;
    m.userData = { r, c, h }; S.scene.add(m); blocks.push(m);
  }
  const runBadges = [];

  const st = { layout: 'row', compress: false, mv: false };
  const runs = new Set();
  function target(b) {
    const { r, c, h } = b.userData;
    if (st.layout === 'row') {
      const idx = r * C + c, p = Math.floor(idx / PAGE), k = idx % PAGE;
      const rr = Math.floor(k / C), cc = k % C;
      return { p, pos: new THREE.Vector3((cc - 2.5) * 0.36, 0.06 + h / 2, (rr - 0.5) * 0.8), s: 1 };
    }
    let k = r;
    if (st.compress && cols[c] === 'Region') {
      const firsts = regions.map((v, i) => (i === 0 || regions[i - 1] !== v ? i : -1)).filter((i) => i >= 0);
      const head = firsts.filter((i) => i <= r).at(-1);
      k = firsts.indexOf(head);
      if (head !== r) return { p: c, pos: new THREE.Vector3(((k % 3) - 1) * 0.62, 0.06 + h / 2, (Math.floor(k / 3) - 1.5) * 0.5), s: 0.001 };
    }
    return { p: c, pos: new THREE.Vector3(((k % 3) - 1) * 0.62, 0.06 + h / 2, (Math.floor(k / 3) - 1.5) * 0.5), s: 1 };
  }
  function layout() {
    runBadges.forEach((l) => { l.element.remove(); l.parent?.remove(l); }); runBadges.length = 0;
    blocks.forEach((b) => {
      const t = target(b); const page = pages[t.p].m;
      const to = page.position.clone().add(t.pos), from = b.position.clone(), s0 = b.scale.x;
      b.userData.page = t.p;
      S.tween(650, (k) => { b.position.lerpVectors(from, to, k); b.scale.setScalar(s0 + (t.s - s0) * k); }, ease.inOut);
    });
    pages.forEach(({ l }, p) => { l.element.innerHTML = st.layout === 'row' ? `page ${p + 1} · rows ${p * 2 + 1}–${p * 2 + 2}` : `page ${p + 1} · <b>${esc(cols[p])}</b>`; });
    if (st.layout === 'col' && st.compress) {
      const ri = cols.indexOf('Region');
      const firsts = regions.map((v, i) => (i === 0 || regions[i - 1] !== v ? i : -1)).filter((i) => i >= 0);
      firsts.forEach((f, k) => {
        const len = regions.slice(f).findIndex((v) => v !== regions[f]); const n = len < 0 ? regions.length - f : len;
        const l = S.label(`×${n}`, 'cellv'); l.position.set(((k % 3) - 1) * 0.62, 0.45, (Math.floor(k / 3) - 1.5) * 0.5); pages[ri].m.add(l); runBadges.push(l);
      });
    }
    mv.visible = mvl.visible = st.mv; mvBlocks.forEach((b) => { b.visible = st.mv; });
    light(new Set(), false);
  }
  function light(set, useMv) {
    pages.forEach(({ m }, p) => { const on = set.has(p); m.material.emissiveIntensity = on ? 0.55 : 0; S.tween(250, (k) => { m.position.y = on ? 0.25 * k : m.position.y * (1 - k); }); });
    mv.material.emissiveIntensity = useMv ? 0.55 : 0;
  }

  controls.innerHTML = `
    <div class="ctl-group"><span class="slot-l">Storage layout</span><div class="toggle-row">
      <button class="chip-opt" data-l="row">Row store</button><button class="chip-opt" data-l="col">Column store</button></div></div>
    <div class="ctl-group"><span class="slot-l">Extras</span><div class="toggle-row">
      <button class="chip-opt" id="cmp">Compress (run-length)</button><button class="chip-opt" id="mvb">Materialised view</button></div></div>
    <div class="ctl-group"><span class="slot-l">Run a query</span>
      ${queries.map((q) => `<button class="btn chip" data-q="${q.id}"><b>${esc(q.label)}</b></button>`).join('')}</div>
    <div class="stats"><div class="stat"><span>Pages read</span><b id="pg">–</b></div><div class="stat"><span>Values read</span><b id="vr">–</b></div></div>
    <table class="mini" id="score"><tr><th></th><th>Row store</th><th>Column store</th></tr>${queries.map((q) => `<tr><th>${esc(q.label)}</th><td data-cell="${q.id}-row">·</td><td data-cell="${q.id}-col">·</td></tr>`).join('')}</table>
    <div class="readout" id="read">Pick a layout and run a query.</div>`;
  const $ = (s) => controls.querySelector(s);
  function sync() {
    controls.querySelectorAll('[data-l]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.l === st.layout)));
    $('#cmp').setAttribute('aria-pressed', String(st.compress)); $('#cmp').disabled = st.layout !== 'col';
    $('#mvb').setAttribute('aria-pressed', String(st.mv));
  }
  controls.querySelectorAll('[data-l]').forEach((b) => b.addEventListener('click', () => { st.layout = b.dataset.l; if (st.layout === 'row') st.compress = false; sync(); layout(); }));
  $('#cmp').addEventListener('click', () => { st.compress = !st.compress; if (st.compress) runs.add('compress'); sync(); layout(); goal(); });
  $('#mvb').addEventListener('click', () => { st.mv = !st.mv; sync(); layout(); });

  controls.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => {
    const q = queries.find((x) => x.id === b.dataset.q);
    const needCols = q.cols === 'all' ? cols.map((_, i) => i) : q.cols.map((c) => cols.indexOf(c));
    const needRows = q.rows === 'all' ? regions.map((_, i) => i) : q.rows;
    let pagesRead = new Set(), values = 0, useMv = false;
    if (q.id === 'agg' && st.mv) { useMv = true; values = 8; }
    else {
      for (const bl of blocks) { const { r, c } = bl.userData; if (needRows.includes(r) && needCols.includes(c)) pagesRead.add(bl.userData.page); }
      // reading a page means reading every (stored) value on it
      values = blocks.filter((bl) => pagesRead.has(bl.userData.page) && target(bl).s > 0.5).length;
    }
    light(pagesRead, useMv);
    const pg = useMv ? 1 : pagesRead.size;
    $('#pg').textContent = pg; $('#vr').textContent = values;
    if (!useMv) { const cell = $(`[data-cell="${q.id}-${st.layout}"]`); cell.textContent = `${pg} pages`; runs.add(`${q.id}-${st.layout}`); }
    else runs.add('mv');
    const why = useMv ? 'The answer was cooked in advance: one tiny page, 8 values.'
      : st.layout === 'row' ? (q.id === 'agg' ? 'Every page holds whole rows, so you read all columns of all rows — even Order, Date, Product and Qty you don’t need.' : 'The whole order sits together on one page. Perfect for the till.')
        : (q.id === 'agg' ? `Only the Region and Amount pages are read.${st.compress ? ' Region is compressed to 4 runs, so even fewer values.' : ''}` : 'One row is spread over every column page — you open all six to rebuild it.');
    $('#read').innerHTML = `<code>${esc(q.sql)}</code><br>${why}`;
    goal();
  }));
  function goal() {
    const need = ['agg-row', 'agg-col', 'one-row', 'one-col', 'compress', 'mv'];
    const left = need.filter((n) => !runs.has(n));
    if (!left.length) ctx.complete('Rows vs columns, compression and views explored');
  }
  sync(); layout();
  return S;
}
