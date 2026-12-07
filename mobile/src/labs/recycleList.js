// Lab 4 — The thousand-item board (2D phone + counters).
// A 1,000-row price list. With recycling on, a row that scrolls off goes to the view cache, then the recycled
// view pool, and is re-bound for the next row coming in: only ~13 row views are ever created. With recycling off,
// every newly shown row inflates a new view: creations, memory and frame time climb. Then one price changes and
// the student updates the list with notifyDataSetChanged (all visible rows re-bind) or DiffUtil (one row).
import { createSvgStage } from '../core/stage2d.js';
import { phone, codeLabLayout } from '../core/phone2d.js';
import { missionList } from '../core/chart2d.js';
import { rng } from '../core/rng.js';
import { setCode } from '../ui/code.js';
import { esc, fmt } from '../ui/format.js';

const CACHE = 2, POOL = 5;                     // RecyclerView defaults: setItemViewCacheSize(2), pool max 5 per view type

/** Pure model of RecyclerView recycling (testable in Node). Rows are integer positions; top = first visible. */
export function createList(D) {
  const m = {
    top: 0, recycling: true, nextVh: 1, created: 0, binds: 0, discarded: 0,
    attached: new Map(),                         // position -> view holder id
    cache: [],                                   // [{ pos, vh }] keeps its binding: scrolling back needs no bind
    pool: [],                                    // [vh] binding is stale: must be re-bound
    frame: { created: 0, binds: 0 },
  };
  const visibleCount = D.visible + 1;            // 10 full rows + one partly visible
  const maxTop = D.items - D.visible;
  const obtain = (pos) => {
    const ci = m.cache.findIndex((c) => c.pos === pos);
    if (m.recycling && ci >= 0) { const vh = m.cache[ci].vh; m.cache.splice(ci, 1); return { vh, how: 'cache' }; }
    let how = 'pool', vh;
    if (m.recycling && m.pool.length) vh = m.pool.shift();
    else { vh = m.nextVh++; m.created++; m.frame.created++; how = 'create'; }
    m.binds++; m.frame.binds++;
    return { vh, how };
  };
  const release = (pos, vh) => {
    if (!m.recycling) { m.discarded++; return; }
    m.cache.push({ pos, vh });
    if (m.cache.length > CACHE) {
      const old = m.cache.shift();
      if (m.pool.length < POOL) m.pool.push(old.vh); else m.discarded++;
    }
  };
  m.layout = () => {                             // first layout: fill the screen
    for (let p = m.top; p < Math.min(D.items, m.top + visibleCount); p++) if (!m.attached.has(p)) m.attached.set(p, obtain(p).vh);
  };
  /** Scroll by n rows (±), one row at a time like LinearLayoutManager.fill(): recycle the row leaving, then lay out the row entering. */
  m.scroll = (n) => {
    m.frame = { created: 0, binds: 0 };
    const events = [];
    const dir = Math.sign(n);
    for (let i = 0; i < Math.abs(n); i++) {
      const nt = m.top + dir;
      if (nt < 0 || nt > maxTop) break;
      const leave = dir > 0 ? m.top : m.top + visibleCount - 1;
      const enter = dir > 0 ? m.top + visibleCount : nt;
      if (m.attached.has(leave)) { release(leave, m.attached.get(leave)); m.attached.delete(leave); }
      m.top = nt;
      if (enter < D.items) { const r = obtain(enter); m.attached.set(enter, r.vh); events.push({ pos: enter, ...r }); }
    }
    return events;
  };
  m.frameMs = () => m.frame.created * D.msPerCreate + m.frame.binds * D.msPerBind;
  m.memoryKb = () => m.created * D.kbPerView;
  /** Rebind visible rows: 'all' (notifyDataSetChanged) or one position (DiffUtil → notifyItemChanged). */
  m.rebind = (which) => {
    m.frame = { created: 0, binds: 0 };
    const ps = which === 'all' ? [...m.attached.keys()] : m.attached.has(which) ? [which] : [];
    ps.forEach(() => { m.binds++; m.frame.binds++; });
    return ps;
  };
  m.setRecycling = (on) => { m.recycling = on; if (!on) { m.discarded += m.pool.length + m.cache.length; m.pool = []; m.cache = []; } };
  m.maxTop = maxTop;
  m.layout();
  m.frame = { created: 0, binds: 0 };
  return m;
}

/** The 1,000 items: seeded, so every student sees the same board. Every 6th row is rice at GH₵ 85. */
export function makeItems(D) {
  const r = rng(D.seed);
  return Array.from({ length: D.items }, (_, i) => {
    if (i % 6 === 0) return { id: i, name: D.goods[0], price: 85 };
    const name = D.goods[1 + Math.floor(r.next() * (D.goods.length - 1))];
    return { id: i, name, price: Math.round(r.range(8, 140)) };
  });
}

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const L = codeLabLayout(canvas);
  if (matchMedia('(min-width: 1081px)').matches) canvas.style.gridTemplateColumns = 'minmax(0, .8fr) minmax(0, 1.2fr)';
  const S = createSvgStage(L.stage, { width: 440, height: 620 });
  const col = (t) => S.color(t);
  const items = makeItems(D);
  let M = createList(D);
  let maxFrame = 0, hl = 'create', flash = new Map(), lastFrame = 0, anim = null;

  // ── code column
  L.code.innerHTML = '<div id="rlCode"></div>';
  const codeEl = L.code.querySelector('#rlCode');
  const snippet = () => {
    const m = (k) => (hl === k ? '>> ' : '');
    const on = M.recycling;
    return {
      kotlin: [
        '@Composable',
        'fun PriceList(items: List<Item>) {',
        on ? '    LazyColumn {                       // reuses row slots for you' : '    // Compose\'s LazyColumn always reuses. "Off" here means RecyclerView',
        on ? `${m('create')}${m('bind')}        items(items, key = { it.id }) { item -> PriceRow(item) }` : `${m('create')}    recycler.setItemViewCacheSize(0)`,
        on ? '    }' : `${m('create')}    recycler.recycledViewPool.setMaxRecycledViews(0, 0)   // nothing is reused`,
        '}',
        '',
        '// a price changes',
        `${m('diff')}prices[i] = prices[i].copy(price = 92)   // only the row with that key recomposes`,
      ].join('\n'),
      java: [
        'class PriceAdapter extends ListAdapter<Item, PriceAdapter.Holder> {',
        `${m('create')}    public Holder onCreateViewHolder(ViewGroup parent, int type) {`,
        '        return new Holder(inflater.inflate(R.layout.row_price, parent, false));',
        '    }',
        `${m('bind')}    public void onBindViewHolder(Holder h, int pos) {`,
        '        h.name.setText(getItem(pos).getName()); h.price.setText("GH₵ " + getItem(pos).getPrice());',
        '    }',
        '}',
        ...(on ? [] : ['recycler.setItemViewCacheSize(0);', 'recycler.getRecycledViewPool().setMaxRecycledViews(0, 0);   // recycling off']),
        '',
        '// a price changes',
        `${m('all')}adapter.notifyDataSetChanged();     // "everything may have changed"`,
        `${m('diff')}adapter.submitList(newList);        // DiffUtil finds the one changed row`,
      ].join('\n'),
    };
  };

  // ── stage: phone (left), the cache + pool (right)
  const P = phone(S, { cx: 143, cy: 310, height: 570, title: 'Market prices' });
  const side = S.group();
  const rowH = P.h / (D.visible + 0.5);          // 10.5 rows fit, so one is always partly visible

  function drawPhone() {
    P.clear();
    [...M.attached.entries()].sort((a, b) => a[0] - b[0]).forEach(([pos, vh]) => {
      const y = (pos - M.top) * rowH;
      const it = items[pos];
      const f = flash.get(pos);
      P.rect(0, y, P.w, rowH, { fill: f ? (f === 'create' ? 'mark' : 'code-hl') : 'surface', stroke: 'line', r: 0 });
      P.text(10, y + rowH / 2 - 2, it.name, { size: 12, weight: 600 });
      P.text(10, y + rowH / 2 + 13, `#${pos + 1}`, { size: 10, fill: 'muted' });
      P.text(P.w - 10, y + rowH / 2 - 2, `GH₵ ${it.price}`, { anchor: 'end', size: 12, weight: 600, fill: it.changed ? 'hot' : 'ink' });
      P.text(P.w - 10, y + rowH / 2 + 13, `VH${vh}`, { anchor: 'end', size: 10, fill: 'accent' });
    });
    // scrollbar
    const track = P.h - 8, th = Math.max(16, track * (D.visible / D.items));
    P.rect(P.w - 4, 4 + (track - th) * (M.top / M.maxTop), 3, th, { fill: 'muted', stroke: 'none', r: 1.5 });
  }
  function drawSide() {
    S.clear(side);
    const x = 294, w = 142;
    const box = (y, h, title, sub) => {
      S.el('rect', { x, y, width: w, height: h, rx: 10, style: `fill:${col('bg-2')};stroke:${col('line')}` }, side);
      S.el('text', { x: x + 10, y: y + 18, style: `font-size:12px;font-weight:600;fill:${col('ink')}`, text: title }, side);
      S.el('text', { x: x + 10, y: y + 32, style: `font-size:10px;fill:${col('muted')}`, text: sub }, side);
    };
    const slot = (y, label, kind) => {
      S.el('rect', { x: x + 10, y, width: w - 20, height: 22, rx: 5, style: `fill:${col(kind === 'empty' ? 'bg-2' : 'surface')};stroke:${col(kind === 'empty' ? 'line' : 'accent')};${kind === 'empty' ? 'stroke-dasharray:3 3' : ''}` }, side);
      S.el('text', { x: x + 18, y: y + 15, style: `font-size:11px;fill:${col(kind === 'empty' ? 'muted' : 'ink')}`, text: label }, side);
    };
    if (!M.recycling) {
      box(40, 150, 'Recycling: OFF', 'leaving rows: thrown away');
      S.el('text', { x: x + 80, y: 110, 'text-anchor': 'middle', style: `font-size:30px;font-weight:700;fill:${col('bad')}`, text: String(M.discarded) }, side);
      S.el('text', { x: x + 80, y: 130, 'text-anchor': 'middle', style: `font-size:11px;fill:${col('muted')}`, text: 'row views discarded' }, side);
      S.el('text', { x: x + 80, y: 146, 'text-anchor': 'middle', style: `font-size:11px;fill:${col('muted')}`, text: 'for the garbage collector' }, side);
    } else {
      box(40, 46 + CACHE * 26, 'View cache (max 2)', 'keeps its data: no bind');
      for (let i = 0; i < CACHE; i++) { const c = M.cache[i]; slot(76 + i * 26, c ? `VH${c.vh} · #${c.pos + 1}` : 'empty', c ? 'full' : 'empty'); }
      const py = 40 + 46 + CACHE * 26 + 14;
      box(py, 46 + POOL * 26, 'View pool (max 5)', 'blank: must be re-bound');
      for (let i = 0; i < POOL; i++) { const v = M.pool[i]; slot(py + 36 + i * 26, v ? `VH${v} · blank` : 'empty', v ? 'full' : 'empty'); }
    }
    // the flow, in words
    const fy = 420;
    [['↑ a row leaves', 'cache → pool'], ['↓ a row enters', 'pool (bind) or'], ['', 'new (create + bind)']].forEach(([a, b], i) => {
      if (a) S.el('text', { x, y: fy + i * 34, style: `font-size:11px;font-weight:600;fill:${col('ink-2')}`, text: a }, side);
      S.el('text', { x, y: fy + i * 34 + (a ? 14 : 0), style: `font-size:11px;fill:${col('muted')}`, text: b }, side);
    });
    [['mark', 'created this frame'], ['code-hl', 're-bound this frame']].forEach(([c, t], i) => {
      S.el('rect', { x, y: 520 + i * 22, width: 14, height: 14, rx: 3, style: `fill:${col(c)};stroke:${col('line')}` }, side);
      S.el('text', { x: x + 20, y: 531 + i * 22, style: `font-size:11px;fill:${col('muted')}`, text: t }, side);
    });
  }

  // ── controls
  controls.innerHTML = `
    <ul class="missions" id="ms"></ul>
    <div class="toggle-row">
      <button class="chip-opt" id="recycle" aria-pressed="true">Recycling on</button>
      <button class="btn chip" id="reset">Start over (back to #1)</button>
    </div>
    <label class="slider"><span>Scroll position <small>(drag)</small></span><input type="range" id="pos" min="0" max="${D.items - D.visible}" value="0"><output id="posOut">#1</output></label>
    <div class="toggle-row">
      <button class="btn chip" data-scroll="-10">▲ page</button>
      <button class="btn chip" data-scroll="10">scroll ▼ page</button>
      <button class="btn chip" id="jump">Fling to #500</button>
    </div>
    <div class="stats" id="stats"></div>
    <p class="cl-label" style="margin:0">Rice price changes 85 → 92</p>
    <div class="toggle-row">
      <button class="btn chip" data-update="all">notifyDataSetChanged()</button>
      <button class="btn chip" data-update="diff">submitList (DiffUtil)</button>
    </div>
    <div class="readout" id="read"></div>`;
  const read = controls.querySelector('#read'), statsEl = controls.querySelector('#stats'), posIn = controls.querySelector('#pos');
  const say = (h) => { read.innerHTML = fmt(h); };
  say('Scroll down. Watch the **VH** number on each row: it names the row *view*, not the item.');
  const ms = missionList(controls.querySelector('#ms'), [
    { id: 'far', text: 'With recycling **on**, scroll past **#500** and keep **rows created under 20**.' },
    { id: 'jank', text: 'Turn recycling **off** and scroll until a frame takes **over 16.7 ms**.' },
    { id: 'diff', text: 'Change the rice price so that **only one row** is re-bound.' },
  ], () => ctx.complete('You know why lists recycle.'));
  let farFail = false;

  function stats() {
    const f = lastFrame;
    statsEl.innerHTML = `
      <div class="stat"><span>Rows created</span><b>${M.created}</b><small>onCreateViewHolder</small></div>
      <div class="stat"><span>Binds</span><b>${M.binds}</b><small>onBindViewHolder</small></div>
      <div class="stat ${M.memoryKb() > 2000 ? 'bad' : ''}"><span>Memory for row views</span><b>${(M.memoryKb() / 1024).toFixed(1)} MB</b><small>${M.created} × ${D.kbPerView} KB</small></div>
      <div class="stat ${f > 16.7 ? 'bad' : 'good'}"><span>Last frame</span><b>${f.toFixed(1)} ms</b><small>${f > 16.7 ? 'over 16.7 ms: a dropped frame' : 'budget 16.7 ms (60 fps)'}</small></div>`;
  }
  function render() {
    drawPhone(); drawSide(); stats();
    setCode(codeEl, snippet(), { compact: true });
    posIn.value = M.top;
    controls.querySelector('#posOut').textContent = `#${M.top + 1}`;
    const rice = riceOnScreen();
    controls.querySelectorAll('[data-update]').forEach((b) => { b.disabled = rice == null; });
  }
  const riceOnScreen = () => { for (let p = M.top; p < M.top + D.visible; p++) if (items[p]?.name === D.goods[0]) return p; return null; };

  let warned = false;
  function afterScroll(events) {
    warned = false;
    lastFrame = M.frameMs();
    maxFrame = Math.max(maxFrame, lastFrame);
    flash = new Map(events.map((e) => [e.pos, e.how === 'create' ? 'create' : e.how === 'pool' ? 'bind' : null]).filter((e) => e[1]));
    hl = events.some((e) => e.how === 'create') ? 'create' : 'bind';
    render();
    if (M.recycling && M.created >= 20 && !farFail) { farFail = true; warned = true; say(`**${M.created} rows created**: over 20. Some of these came from when recycling was off. Press **Start over** and scroll with recycling on.`); }
    if (M.recycling && M.top + D.visible > 500 && M.created < 20 && !farFail) ms.done('far');
    if (!M.recycling && lastFrame > 16.7) ms.done('jank');
    return warned;
  }
  function scrollBy(n, quiet) {
    const ev = M.scroll(n);
    if (afterScroll(ev) || quiet) return;
    const c = ev.filter((e) => e.how === 'create').length, b = ev.filter((e) => e.how === 'pool').length, k = ev.filter((e) => e.how === 'cache').length;
    if (!ev.length) say('The end of the list.');
    else if (M.recycling) say(`${ev.length} rows came in: **${b} re-bound from the pool**${k ? `, ${k} straight from the cache (no bind)` : ''}${c ? `, **${c} created** (the pool was still empty)` : ''}. Frame: ${lastFrame.toFixed(1)} ms. The same VH numbers keep coming back.`);
    else say(`${ev.length} rows came in and **every one was created** (inflate + measure, ${D.msPerCreate} ms each). Frame: **${lastFrame.toFixed(1)} ms**${lastFrame > 16.7 ? ': too slow, the scroll **stutters**' : ''}. ${M.discarded} old row views are waiting for the garbage collector.`);
  }
  function animateTo(target) {
    if (anim) anim();
    const step = 6;                                             // a fling: about 6 rows per frame
    anim = S.tick(() => {
      const d = target - M.top;
      if (!d) { anim(); anim = null; scrollEnd(); return; }
      scrollBy(Math.sign(d) * Math.min(step, Math.abs(d)), true);
      if (M.top === 0 && d < 0 || M.top === M.maxTop && d > 0) { anim(); anim = null; scrollEnd(); }
    });
  }
  function scrollEnd() {
    if (farFail && M.recycling) return;
    say(M.recycling
      ? `Now at **#${M.top + 1}**. **${M.created} row views** were ever created for ${M.top + D.visible} items shown; the rest was **re-binding** (${M.binds} binds, ${D.msPerBind} ms each). Worst frame so far: ${maxFrame.toFixed(1)} ms.`
      : `Now at **#${M.top + 1}**: **${M.created} row views created**, ${(M.memoryKb() / 1024).toFixed(1)} MB allocated. Worst frame: **${maxFrame.toFixed(1)} ms**${maxFrame > 16.7 ? ' (dropped frames)' : ''}. Try a page jump: more new rows in one frame.`);
  }

  controls.querySelectorAll('[data-scroll]').forEach((b) => b.addEventListener('click', () => scrollBy(Number(b.dataset.scroll))));
  controls.querySelector('#jump').addEventListener('click', () => animateTo(Math.min(M.maxTop, 500)));
  posIn.addEventListener('input', () => animateTo(Number(posIn.value)));
  controls.querySelector('#reset').addEventListener('click', () => {
    if (anim) { anim(); anim = null; }
    const rec = M.recycling;
    M = createList(D); M.setRecycling(rec);
    maxFrame = 0; lastFrame = 0; farFail = false; flash = new Map(); hl = 'create';
    render();
    say(`Back at #1 with a fresh list: **${M.created} row views** created to fill the screen (${D.visible} rows plus one partly visible).`);
  });
  controls.querySelector('#recycle').addEventListener('click', (e) => {
    M.setRecycling(!M.recycling);
    e.currentTarget.setAttribute('aria-pressed', String(M.recycling));
    e.currentTarget.textContent = M.recycling ? 'Recycling on' : 'Recycling off';
    hl = 'create'; flash = new Map();
    render();
    say(M.recycling ? 'Recycling **on**: rows that leave are kept and reused.' : 'Recycling **off** (cache size 0, pool size 0): every row that comes on screen must be **created** from XML, and old ones are thrown away. Scroll and watch the frame time.');
  });
  controls.querySelectorAll('[data-update]').forEach((b) => b.addEventListener('click', () => {
    const p = riceOnScreen();
    if (p == null) return;
    const it = items[p];
    const from = it.price; it.price = from === 85 ? 92 : 85; it.changed = true;
    const all = b.dataset.update === 'all';
    const ps = M.rebind(all ? 'all' : p);
    lastFrame = M.frameMs();
    hl = all ? 'all' : 'diff';
    flash = new Map(ps.map((q) => [q, 'bind']));
    render();
    if (all) say(`One price changed (#${p + 1}: ${from} → ${it.price}), but \`notifyDataSetChanged()\` says “anything may be different”: **all ${ps.length} visible rows were re-bound**, and their animations are lost.`);
    else { say(`\`submitList\` ran **DiffUtil**: it compared old and new lists by id and found that only **#${p + 1}** changed, so only **1 row** was re-bound (\`notifyItemChanged(${p})\`). In Compose, the stable \`key\` does the same.`); ms.done('diff'); }
  }));

  render();
  return S;
}
