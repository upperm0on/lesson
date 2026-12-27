import { CONFIG } from '../config.js';
import { COURSE, MODULES } from '../data/course.js';
import { store, moduleScore } from '../core/state.js';
import { countFor } from '../core/api.js';
import { esc, fmt } from '../ui/format.js';
import { SOURCES } from '../data/sources.js';
import { fromSource, reference } from '../core/cite.js';

const PAGES = { capstone: ['#/capstone', COURSE.capstone.nav], glossary: ['#/glossary', 'Glossary'], library: ['#/library', 'Library'] };
function link(id) {
  if (PAGES[id]) return `<a class="o-link page" href="${PAGES[id][0]}">${PAGES[id][1]}</a>`;
  const m = MODULES.find((x) => x.id === id);
  if (!m) return '';
  return `<a class="o-link" href="#/m/${m.id}" title="${esc(m.title)}">M${m.n}</a>`;
}

export function renderHome(el) {
  const scores = MODULES.map(moduleScore);
  const overall = scores.reduce((a, b) => a + b, 0) / MODULES.length;
  const resume = MODULES.find((m) => m.id === store.get().last && moduleScore(m) < 0.999) || MODULES.find((m, i) => scores[i] < 0.999) || MODULES[0];
  const started = overall > 0;
  const year = new Date().getFullYear();

  el.innerHTML = `
  <div class="home">
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">${esc(COURSE.code)} · ${COURSE.credits} · ${MODULES.length} modules in ${CONFIG.parts.length} units</p>
        <h1 class="hero-title">${esc(COURSE.hero[0])}<br><span>${esc(COURSE.hero[1])}</span></h1>
        <p class="hero-lede">${fmt(CONFIG.app.tagline)}</p>
        <div class="row gap">
          <a class="btn primary lg" href="#/m/${resume.id}">${started ? `Continue · Module ${resume.n}` : 'Start Module 1'} →</a>
          ${started ? `<span class="progress-chip"><b>${Math.round(overall * 100)}%</b> of the course done</span>` : ''}
        </div>
      </div>
      <div class="hero-map" id="heroMap" aria-label="Map of the course"></div>
    </section>

    <section class="rhythm">
      <h2 class="section-title">Every module has the same five beats</h2>
      <ol class="beats">
        ${CONFIG.stages.map((s, i) => `<li><span class="beat-n">${i + 1}</span><b>${esc(s.label)}</b><span>${esc(s.hint)}</span></li>`).join('')}
      </ol>
    </section>

    <section class="mod-grid-wrap">
      ${CONFIG.parts.map((p) => {
        const mods = MODULES.filter((m) => m.part === p.id);
        return `<div class="part-block" style="--c: var(--${p.color})">
          <h3 class="part-title"><span class="part-dot"></span>Unit ${p.unit} · ${esc(p.label)}</h3>
          <div class="mod-grid">
            ${mods.map((m) => {
              const s = scores[m.n - 1];
              return `<a class="mod-card ${s >= 0.999 ? 'is-done' : ''}" href="#/m/${m.id}">
                <span class="mod-n">${String(m.n).padStart(2, '0')}</span>
                <h4>${esc(m.title)}</h4>
                <p>${esc(m.short)}</p>
                <span class="mod-foot"><span class="bar"><i style="width:${Math.round(s * 100)}%"></i></span>${m.minutes} min</span>
              </a>`;
            }).join('')}
          </div></div>`;
      }).join('')}
    </section>

    <section class="outcomes">
      <div>
        <h2 class="section-title">By the end you can…</h2>
        <ul class="ticks">${COURSE.outcomes.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>
      </div>
      <div class="live-stat">
        <span class="live-dot"></span>
        <p class="stat-n" id="liveCount">…</p>
        <p class="muted">${esc(COURSE.liveCount.text)} indexed by OpenAlex in ${year} so far. You’ll read some of them, live, in every module.</p>
        ${CONFIG.api.releases ? '<p class="muted small" id="kotlinVer"></p>' : ''}
      </div>
    </section>
    <section class="outline" id="outline">
      <div class="outline-head">
        <h2 class="section-title">${esc(COURSE.outlineTitle)} · ${esc(COURSE.code)}</h2>
        <p class="muted">${esc(COURSE.description)} ${esc(COURSE.delivery)}</p>
        ${COURSE.outlineNote ? `<p class="muted small">${esc(COURSE.outlineNote)}</p>` : ''}
      </div>
      <div class="outline-grid">
        ${CONFIG.parts.map((p) => `<div class="outline-unit" style="--c: var(--${p.color})">
          <h3><span class="part-dot"></span>Unit ${p.unit} · ${esc(p.label)}</h3>
          <ul>${COURSE.outline.find((o) => o.unit === p.id).items.map((it) => `<li><span>${esc(it.t)}</span><span class="outline-links">${it.m.map(link).join('')}</span></li>`).join('')}</ul>
        </div>`).join('')}
      </div>
      <div class="texts">
        <h3>Reference materials</h3>
        <ol>${COURSE.texts.map((id) => `<li>${reference(fromSource(SOURCES[id]), 'apa')}</li>`).join('')}</ol>
      </div>
    </section>
  </div>`;

  countFor(COURSE.liveCount.query, year)
    .then((n) => { el.querySelector('#liveCount').textContent = n.toLocaleString(); })
    .catch(() => { el.querySelector('#liveCount').textContent = '—'; });

  // Live: the current Kotlin release (GitHub API, cached a day), so "current versions" never go stale.
  if (CONFIG.api.releases) {
    const box = el.querySelector('#kotlinVer');
    const KEY = 'kotlinRelease', cached = JSON.parse(localStorage.getItem(KEY) || 'null');
    const show = (r) => { box.textContent = `Latest Kotlin release: ${r.tag.replace(/^v/, '')} (${new Date(r.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}), live from GitHub.`; };
    if (cached && Date.now() - cached.at < CONFIG.api.cacheHours * 3600e3) show(cached);
    else fetch(CONFIG.api.releases).then((r) => r.json()).then((j) => { const r = { tag: j.tag_name, date: j.published_at, at: Date.now() }; if (r.tag) { localStorage.setItem(KEY, JSON.stringify(r)); show(r); } })
      .catch(() => { if (cached) show(cached); });
  }

  let map = null, alive = true;
  import('../labs/courseMap.js').then((mod) => { if (alive) map = mod.mount(el.querySelector('#heroMap'), { scores, current: resume.n - 1 }); })
    .catch((e) => { console.warn('course map unavailable', e); });
  return () => { alive = false; map?.dispose(); };
}
