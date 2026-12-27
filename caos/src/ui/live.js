// Renders bibliography + live research lists. Shared by lessons & library.
import { CONFIG } from '../config.js';
import { SOURCES } from '../data/sources.js';
import { citationsByDoi, latest } from '../core/api.js';
import { esc, num } from './format.js';

export const era = (s) => (s.year < CONFIG.classicBefore ? 'classic' : 'modern');
export const srcUrl = (s) => s.url || (s.doi ? `https://doi.org/${s.doi}` : '#');

export function sourceCard(id, s) {
  return `<li class="src ${era(s)}" data-doi="${esc((s.doi || '').toLowerCase())}">
    <span class="src-year">${s.year}</span>
    <div class="src-body">
      <a class="src-title" href="${esc(srcUrl(s))}" target="_blank" rel="noopener">${esc(s.title)}</a>
      <span class="src-meta">${s.text ? '<span class="badge-text">Course text</span>' : ''}${esc(s.authors)} · <i>${esc(s.venue)}</i></span>
      <span class="src-why">${esc(s.why)}</span>
    </div>
    <span class="src-cites" title="Live citation count from OpenAlex">${s.doi ? '<span class="skeleton">…</span>' : ''}</span>
  </li>`;
}

/** Fill live citation counts into any rendered .src[data-doi] items under root. */
export async function hydrateCites(root, ids) {
  const dois = ids.map((id) => SOURCES[id]?.doi).filter(Boolean);
  try {
    const map = await citationsByDoi(dois);
    root.querySelectorAll('.src[data-doi]').forEach((li) => {
      const d = li.dataset.doi; if (!d) return;
      const c = map[d];
      li.querySelector('.src-cites').innerHTML = c == null ? '' : `<b>${num(c)}</b><small>citations · live</small>`;
      li.dataset.cites = c ?? -1;
    });
  } catch {
    root.querySelectorAll('.src-cites .skeleton').forEach((s) => s.remove());
  }
}

export function paperRow(p) {
  return `<li class="paper">
    <a href="${esc(p.url)}" target="_blank" rel="noopener" class="paper-title">${esc(p.title)}</a>
    <span class="paper-meta">${esc(p.authors || 'Unknown authors')}${p.venue ? ` · <i>${esc(p.venue)}</i>` : ''}</span>
    <span class="paper-stats"><b>${p.year ?? ''}</b> · ${num(p.cites)} citations</span>
  </li>`;
}

export async function mountLatest(el, query, mode = 'cited') {
  el.innerHTML = Array.from({ length: 4 }, () => '<li class="paper skeleton-row"><span></span><span></span></li>').join('');
  try {
    const r = await latest(query, mode);
    if (!r.items.length) { el.innerHTML = '<li class="empty">No recent matches — try the library search.</li>'; return r; }
    el.innerHTML = r.items.map(paperRow).join('');
    return r;
  } catch (e) {
    el.innerHTML = `<li class="empty">Couldn’t reach the live indexes right now (${esc(e.message)}). The classic and modern sources above still work offline.</li>`;
    return null;
  }
}
