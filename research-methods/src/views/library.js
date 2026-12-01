import { CONFIG } from '../config.js';
import { SOURCES } from '../data/sources.js';
import { MODULES } from '../data/course.js';
import { esc } from '../ui/format.js';
import { COURSE } from '../data/course.js';
import { fromSource, reference, plain, sortKey } from '../core/cite.js';
import { toast } from '../ui/toast.js';
import { sourceCard, hydrateCites, era, mountLatest } from '../ui/live.js';

export function renderLibrary(el) {
  const ids = Object.keys(SOURCES).sort((a, b) => SOURCES[a].year - SOURCES[b].year);
  const usedIn = (id) => MODULES.filter((m) => m.sources.includes(id)).map((m) => m.n);
  el.innerHTML = `
  <div class="page">
    <header class="page-head">
      <p class="eyebrow">Library · ${ids.length} sources · ${SOURCES[ids[0]].year}–${SOURCES[ids.at(-1)].year}</p>
      <h1 class="page-title">From Popper to LLM guidelines</h1>
      <p class="lede">Every source the course leans on, oldest first — starting with the four official course texts. Citation counts are pulled live from OpenAlex.</p>
    </header>
    <div class="toolbar">
      <div class="seg" role="group" aria-label="Filter by era">
        <button data-f="all" aria-pressed="true">All</button><button data-f="classic" aria-pressed="false">Classic</button><button data-f="modern" aria-pressed="false">Modern</button>
      </div>
      <div class="seg" role="group" aria-label="Sort">
        <button data-s="year" aria-pressed="true">By year</button><button data-s="cites" aria-pressed="false">Most cited</button>
      </div>
      <input class="search" id="q" type="search" placeholder="Filter sources…" aria-label="Filter sources">
    </div>
    <ul class="srcs lib" id="lib">
      ${ids.map((id) => sourceCard(id, SOURCES[id]).replace('</li>', `<button class="pick-src" data-add="${id}" aria-pressed="false" title="Add to reference list">＋</button><span class="used">${usedIn(id).map((n) => `<a href="#/m/${MODULES[n - 1].id}/deeper">M${n}</a>`).join('')}</span></li>`).replace('<li class="src', `<li data-id="${id}" data-year="${SOURCES[id].year}" class="src`)).join('')}
    </ul>
    <section class="refgen" id="refgen">
      <h2 class="section-title">Generate a reference list</h2>
      <p class="muted">Tick sources above with <b>＋</b>, or start with the four course texts. Pick a style and copy the list straight into your report.</p>
      <div class="toolbar">
        <div class="seg" role="group" aria-label="Reference style">${CONFIG.citeStyles.map((c, i) => `<button data-cs="${c.id}" aria-pressed="${i === 0}">${esc(c.label)}</button>`).join('')}</div>
        <button class="btn ghost sm" id="rgTexts">Course texts only</button>
        <button class="btn ghost sm" id="rgClear">Clear</button>
        <button class="btn primary sm" id="rgCopy">Copy list</button>
      </div>
      <ol class="reflist" id="reflist"></ol>
    </section>
    <section class="live">
      <h2 class="section-title">Search the live literature</h2>
      <form class="toolbar" id="liveForm"><input class="search" name="q" placeholder="e.g. mutation testing, eye tracking programmers, LLM code review" aria-label="Search live literature"><button class="btn primary">Search</button></form>
      <ul class="papers" id="livePapers"><li class="empty">Results from the last ${CONFIG.api.recentYears} years, most cited first.</li></ul>
    </section>
  </div>`;
  const list = el.querySelector('#lib');
  hydrateCites(el, ids);
  let f = 'all', s = 'year', q = '';
  const apply = () => {
    const items = [...list.children];
    items.forEach((li) => {
      const src = SOURCES[li.dataset.id];
      const okEra = f === 'all' || era(src) === f;
      const okQ = !q || `${src.title} ${src.authors} ${src.why}`.toLowerCase().includes(q);
      li.hidden = !(okEra && okQ);
    });
    items.sort((a, b) => (s === 'year' ? a.dataset.year - b.dataset.year : (b.dataset.cites || -1) - (a.dataset.cites || -1))).forEach((li) => list.appendChild(li));
  };
  el.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => { f = b.dataset.f; el.querySelectorAll('[data-f]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); apply(); }));
  el.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => { s = b.dataset.s; el.querySelectorAll('[data-s]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); apply(); }));
  el.querySelector('#q').addEventListener('input', (e) => { q = e.target.value.toLowerCase().trim(); apply(); });
  el.querySelector('#liveForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = new FormData(e.target).get('q').trim();
    if (v) mountLatest(el.querySelector('#livePapers'), v, 'cited');
  });
  // ── reference list generator
  let cs = CONFIG.citeStyles[0].id;
  const picked = new Set(COURSE.texts);
  const drawRefs = () => {
    const recs = [...picked].map((id) => fromSource(SOURCES[id]));
    if (cs !== 'ieee') recs.sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
    const ol = el.querySelector('#reflist');
    ol.className = `reflist ${cs === 'ieee' ? 'numbered' : ''}`;
    ol.innerHTML = recs.length ? recs.map((r, i) => `<li>${reference(r, cs, i + 1)}</li>`).join('') : '<li class="empty">Nothing picked yet.</li>';
    el.querySelectorAll('[data-add]').forEach((b) => { const on = picked.has(b.dataset.add); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '✓' : '＋'; });
  };
  el.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => { const id = b.dataset.add; picked.has(id) ? picked.delete(id) : picked.add(id); drawRefs(); }));
  el.querySelectorAll('[data-cs]').forEach((b) => b.addEventListener('click', () => { cs = b.dataset.cs; el.querySelectorAll('[data-cs]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); drawRefs(); }));
  el.querySelector('#rgTexts').addEventListener('click', () => { picked.clear(); COURSE.texts.forEach((id) => picked.add(id)); drawRefs(); });
  el.querySelector('#rgClear').addEventListener('click', () => { picked.clear(); drawRefs(); });
  el.querySelector('#rgCopy').addEventListener('click', async () => {
    const txt = [...el.querySelectorAll('#reflist li:not(.empty)')].map((li) => plain(li.innerHTML)).join('\n');
    try { await navigator.clipboard.writeText(txt); toast('Reference list copied'); } catch { toast('Copy blocked by the browser', 'bad'); }
  });
  drawRefs();
  return () => {};
}
