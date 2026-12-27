// Live scholarly data. OpenAlex first, Crossref as fallback.
// Results are cached (memory + localStorage) to respect the keyless budget.
import { CONFIG } from '../config.js';
import { store } from './state.js';

const A = CONFIG.api;
const mem = new Map();
const CK = `${CONFIG.storageKey}.cache:`;

function cacheGet(k) {
  try {
    const raw = localStorage.getItem(CK + k);
    if (!raw) return null;
    const { t, v } = JSON.parse(raw);
    return Date.now() - t > A.cacheHours * 3600e3 ? null : v;
  } catch { return null; }
}
function cacheSet(k, v) {
  try { localStorage.setItem(CK + k, JSON.stringify({ t: Date.now(), v })); }
  catch { // quota: drop old cache entries and move on
    try { Object.keys(localStorage).filter((x) => x.startsWith(CK)).slice(0, 40).forEach((x) => localStorage.removeItem(x)); } catch { /* ignore */ }
  }
}

async function getJSON(url, key, shape = (x) => x) {
  if (mem.has(key)) return mem.get(key);
  const hit = cacheGet(key);
  if (hit) return hit;
  const p = fetch(url, { headers: { Accept: 'application/json' } })
    .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
    .then((j) => { const v = shape(j); cacheSet(key, v); return v; });
  mem.set(key, p);
  p.catch(() => mem.delete(key));
  return p;
}

const SELECT = 'id,doi,display_name,publication_year,cited_by_count,authorships,primary_location,referenced_works';
const short = (id = '') => id.replace('https://openalex.org/', '');

function oa(path, params = {}) {
  const u = new URL(A.openalex + path);
  for (const [k, v] of Object.entries(params)) if (v != null) u.searchParams.set(k, v);
  const key = 'oa:' + u.pathname + u.search;
  const apiKey = store.get().apiKey;
  if (apiKey) u.searchParams.set('api_key', apiKey);
  return { url: u.toString(), key };
}

export function normWork(w) {
  const names = (w.authorships || []).map((a) => a.author?.display_name).filter(Boolean);
  const doi = w.doi ? w.doi.replace('https://doi.org/', '') : null;
  return {
    id: short(w.id),
    title: w.display_name || 'Untitled',
    year: w.publication_year,
    cites: w.cited_by_count ?? 0,
    doi,
    url: doi ? `https://doi.org/${doi}` : w.id,
    venue: w.primary_location?.source?.display_name || '',
    authors: names.length > 3 ? `${names.slice(0, 2).join(', ')} et al.` : names.join(', '),
    refs: (w.referenced_works || []).map(short),
  };
}
const shapeList = (j) => ({ count: j.meta?.count ?? 0, items: (j.results || []).map(normWork) });

const isoYearsAgo = (y) => { const d = new Date(); d.setFullYear(d.getFullYear() - y); return d.toISOString().slice(0, 10); };

/** Recent work on a topic. mode: 'cited' (most cited, last N years) | 'new' (newest). */
export async function latest(query, mode = 'cited', n = A.perPage) {
  const since = isoYearsAgo(A.recentYears);
  const { url, key } = oa('/works', {
    search: query,
    filter: `from_publication_date:${since},has_abstract:true`,
    sort: mode === 'new' ? 'publication_date:desc' : 'cited_by_count:desc',
    per_page: n,
    select: SELECT,
  });
  try {
    return { source: 'OpenAlex', ...(await getJSON(url, key, shapeList)) };
  } catch (e) {
    return { source: 'Crossref', ...(await crossrefLatest(query, mode, n, since)) };
  }
}

async function crossrefLatest(query, mode, n, since) {
  const u = new URL(A.crossref + '/works');
  u.searchParams.set('query', query);
  u.searchParams.set('rows', n);
  u.searchParams.set('filter', `from-pub-date:${since},type:journal-article`);
  u.searchParams.set('sort', mode === 'new' ? 'published' : 'is-referenced-by-count');
  u.searchParams.set('order', 'desc');
  u.searchParams.set('select', 'DOI,title,author,issued,container-title,is-referenced-by-count,URL');
  return getJSON(u.toString(), 'cr:' + u.search, (j) => ({
    count: j.message?.['total-results'] ?? 0,
    items: (j.message?.items || []).map((it) => ({
      id: it.DOI, doi: it.DOI, url: it.URL, title: it.title?.[0] || 'Untitled',
      year: it.issued?.['date-parts']?.[0]?.[0], cites: it['is-referenced-by-count'] ?? 0,
      venue: it['container-title']?.[0] || '',
      authors: (it.author || []).slice(0, 2).map((a) => `${a.given ?? ''} ${a.family ?? ''}`.trim()).join(', ') + ((it.author || []).length > 2 ? ' et al.' : ''),
      refs: [],
    })),
  }));
}

/** Live citation counts for a list of DOIs → { doi(lowercase): count }. One request. */
export async function citationsByDoi(dois) {
  const list = [...new Set(dois.filter(Boolean).map((d) => d.toLowerCase()))].sort();
  if (!list.length) return {};
  const { url, key } = oa('/works', { filter: `doi:${list.join('|')}`, per_page: 50, select: 'doi,cited_by_count' });
  return getJSON(url, key, (j) => {
    const out = {};   // OpenAlex can hold duplicate records for one DOI — keep the canonical (largest) count
    for (const w of j.results || []) { const d = w.doi?.replace('https://doi.org/', '').toLowerCase(); if (d) out[d] = Math.max(out[d] ?? 0, w.cited_by_count ?? 0); }
    return out;
  });
}

/** How many works OpenAlex holds for a query in a given year (a single cheap number). */
export async function countFor(query, year) {
  const { url, key } = oa('/works', { search: query, filter: `publication_year:${year}`, per_page: 1, select: 'id' });
  return getJSON(url, key, (j) => j.meta?.count ?? 0);
}

export async function workByDoi(doi) {
  const { url, key } = oa(`/works/https://doi.org/${doi}`, { select: SELECT });
  return getJSON(url, key, normWork);
}
export async function searchFirst(q) {
  const { url, key } = oa('/works', { search: q, per_page: 1, select: SELECT });
  const r = await getJSON(url, key, shapeList);
  if (!r.items.length) throw new Error('No match');
  return r.items[0];
}
export async function worksByIds(ids) {
  if (!ids.length) return [];
  const { url, key } = oa('/works', { filter: `openalex:${ids.join('|')}`, per_page: ids.length, select: SELECT });
  return (await getJSON(url, key, shapeList)).items;
}
export async function citedBy(id, n = A.graphCites) {
  const { url, key } = oa('/works', { filter: `cites:${id}`, sort: 'cited_by_count:desc', per_page: n, select: SELECT });
  return (await getJSON(url, key, shapeList)).items;
}

/** Full Crossref metadata for one DOI (authors, volume, issue, pages) — used to generate references. */
export async function crossrefWork(doi) {
  const d = String(doi).trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '');
  if (!/^10\.\d{4,9}\/\S+$/.test(d)) throw new Error('That does not look like a DOI (they start with 10.)');
  return getJSON(`${A.crossref}/works/${encodeURIComponent(d)}`, 'cr:work:' + d.toLowerCase(), (j) => j.message);
}
