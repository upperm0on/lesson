import { CONFIG } from './config.js';
import { COURSE, MODULES, GLOSSARY } from './data/course.js';
import { store, moduleScore } from './core/state.js';
import { applyTheme } from './core/theme.js';
import { esc } from './ui/format.js';
import { renderHome } from './views/home.js';
import { renderLesson } from './views/lesson.js';
import { renderLibrary } from './views/library.js';
import { renderGlossary } from './views/glossary.js';
import { renderProposal } from './views/proposal.js';
import { openSettings } from './ui/settings.js';
import { queueTours, stopTour, replayTours } from './ui/tour.js';

applyTheme();
document.title = `${CONFIG.app.name} — ${CONFIG.app.course}`;

const app = document.getElementById('app');
app.innerHTML = `
  <div class="shell">
    <header class="topbar">
      <button class="icon-btn" id="menuBtn" aria-label="Open course menu" aria-expanded="false">☰</button>
      <a class="brand" href="#/"><span class="brand-mark">${esc(CONFIG.app.mark)}</span><b>${esc(CONFIG.app.name)}</b></a>
    </header>
    <aside class="rail" id="rail" aria-label="Course navigation">
      <a class="brand" href="#/">
        <span class="brand-mark">${esc(CONFIG.app.mark)}</span>
        <span class="brand-text"><b>${esc(CONFIG.app.name)}</b><small>${esc(COURSE.title)}</small></span>
      </a>
      <nav class="rail-nav" id="railNav"></nav>
      <div class="rail-links">
        <a href="#/capstone" data-link="capstone"><span>✎</span> ${esc(COURSE.capstone.nav)}</a>
        <a href="#/library" data-link="library"><span>❑</span> Library</a>
        <a href="#/glossary" data-link="glossary"><span>Aa</span> Glossary</a>
      </div>
      <div class="rail-foot">
        <button class="link-btn" id="settingsBtn">Live data & settings</button>
        <button class="link-btn" id="tourBtn">Take the tour</button>
      </div>
    </aside>
    <div class="scrim" id="scrim"></div>
    <main id="view" tabindex="-1"></main>
  </div>
  <div class="tip" id="tip" role="tooltip"></div>
  <div class="toast" id="toast" role="status" aria-live="polite"></div>`;

// ── rail
function renderRail() {
  const route = location.hash;
  document.getElementById('railNav').innerHTML = CONFIG.parts.map((part) => {
    const mods = MODULES.filter((m) => m.part === part.id);
    return `<div class="rail-group" style="--c: var(--${part.color})">
      <div class="rail-part"><span class="part-dot"></span>Unit ${part.unit} · ${esc(part.label)}</div>
      ${mods.map((m) => {
        const s = moduleScore(m);
        const active = route.startsWith(`#/m/${m.id}`);
        return `<a class="rail-mod ${active ? 'is-active' : ''} ${s >= 0.999 ? 'is-done' : ''}" href="#/m/${m.id}">
          <span class="ring" style="--p:${s.toFixed(3)}"><span>${s >= 0.999 ? '✓' : m.n}</span></span>
          <span class="rail-title">${esc(m.title)}</span></a>`;
      }).join('')}
    </div>`;
  }).join('');
  document.querySelectorAll('[data-link]').forEach((a) => a.classList.toggle('is-active', route.startsWith(`#/${a.dataset.link}`)));
}
store.sub(renderRail);

document.getElementById('settingsBtn').addEventListener('click', openSettings);
document.getElementById('tourBtn').addEventListener('click', () => { setDrawer(false); replayTours(); });

// ── mobile drawer
const rail = document.getElementById('rail');
const menuBtn = document.getElementById('menuBtn');
const setDrawer = (open) => { rail.classList.toggle('open', open); document.getElementById('scrim').classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', String(open)); };
menuBtn.addEventListener('click', () => setDrawer(!rail.classList.contains('open')));
document.getElementById('scrim').addEventListener('click', () => setDrawer(false));

// ── glossary tooltips for [[term]] and .term elements
const tip = document.getElementById('tip');
const gmap = new Map(GLOSSARY.map((g) => [g.term.toLowerCase(), g]));
document.addEventListener('mouseover', (e) => {
  const t = e.target.closest('.term');
  if (!t) { tip.classList.remove('show'); return; }
  const g = gmap.get((t.dataset.term || '').toLowerCase());
  if (!g) return;
  tip.innerHTML = `<b>${esc(g.term)}</b><span>${esc(g.kid)}</span>`;
  const r = t.getBoundingClientRect();
  tip.style.left = `${Math.min(window.innerWidth - 300, Math.max(12, r.left))}px`;
  tip.style.top = `${r.bottom + 8}px`;
  tip.classList.add('show');
});

// ── router
let cleanup = null, routeN = 0;
const view = document.getElementById('view');
function route() {
  cleanup?.(); cleanup = null;
  stopTour();
  setDrawer(false);
  const [, page, a, b] = (location.hash || '#/').split('/');
  view.className = '';
  if (page === 'm' && a) cleanup = renderLesson(view, a, b);
  else if (page === 'library') cleanup = renderLibrary(view);
  else if (page === 'glossary') cleanup = renderGlossary(view);
  else if (page === 'capstone') cleanup = renderProposal(view);
  else cleanup = renderHome(view);
  renderRail();
  document.querySelector('.rail-mod.is-active')?.scrollIntoView({ block: 'nearest' });
  view.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'instant' });
  // first-visit walkthrough: one short tour per kind of screen
  const stage = view.querySelector('.lesson')?.dataset.stage;
  const tours = page === 'm' ? ['lesson', stage === 'play' && 'play', stage === 'name' && 'name']
    : page === 'capstone' || page === 'proposal' ? ['capstone']
    : !page || page === '' ? ['home'] : [];
  const n = ++routeN;
  setTimeout(() => { if (n === routeN) queueTours(tours); }, 500);
}
window.addEventListener('hashchange', route);
route();
requestAnimationFrame(() => document.body.classList.add('ready'));
