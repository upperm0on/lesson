// Reference generator: one structured record → APA 7, Harvard, IEEE, ACM.
// Used by the referencing lab, the Library and the proposal page.
//
// Record shape:
//   { type: 'article'|'book'|'paper'|'report'|'web', authors: [{ given, family, org? }],
//     etal?, year, title, venue, publisher, edition, volume, issue, pages, doi, url }

import { esc } from '../ui/format.js';

const dash = (p = '') => String(p).replace(/-+/g, '–');
const initials = (given = '') => given.split(/\s+/).filter(Boolean)
  .map((tok) => tok.split('-').map((part) => part.split('.').filter(Boolean).map((x) => `${x[0].toUpperCase()}.`).join(' ')).filter(Boolean).join('-')).join(' ');
const stop = (t) => (/[.?!]$/.test(t) ? t : `${t}.`);
const edWord = (e) => (e ? String(e).replace(/\s*ed\.?$/i, '') : '');

/** Parse "K. Popper, A. B. Smith et al." or "ACM" into structured authors. */
export function parseAuthors(str = '') {
  let etal = false;
  const s = str.replace(/\s*et al\.?\s*$/i, () => { etal = true; return ''; });
  const authors = s.split(/\s*,\s*/).filter(Boolean).map((a) => {
    const parts = a.trim().split(/\s+/);
    const given = [];
    while (parts.length > 1 && /^[A-Z][a-z]?\.(-[A-Z]\.)?$/.test(parts[0])) given.push(parts.shift());
    return given.length ? { given: given.join(' '), family: parts.join(' ') } : { family: a.trim(), org: true };
  });
  return { authors, etal };
}

/** Turn an entry of SOURCES into a record. */
export function fromSource(s) {
  const { authors, etal } = parseAuthors(s.authors);
  const type = s.type || (s.doi ? 'article' : s.publisher ? 'book' : 'web');
  return {
    type, authors, etal, year: s.year, title: s.title,
    venue: type === 'book' ? '' : s.venue, publisher: s.publisher || (type === 'book' ? s.venue : ''),
    edition: s.edition, volume: s.volume, issue: s.issue, pages: s.pages, doi: s.doi,
    url: s.doi || /scholar\.google/.test(s.url || '') ? '' : s.url,   // search links are not the item itself
  };
}

/** Turn a Crossref /works message into a record. */
export function fromCrossref(m) {
  const t = m.type || '';
  const type = /book/.test(t) && !/chapter/.test(t) ? 'book' : /proceedings/.test(t) ? 'paper' : 'article';
  return {
    type,
    authors: (m.author || []).map((a) => (a.family ? { given: a.given || '', family: a.family } : { family: a.name || '', org: true })),
    etal: false,
    year: (m.issued || m.published)?.['date-parts']?.[0]?.[0] || 'n.d.',
    title: (m.title || [''])[0],
    venue: (m['container-title'] || [''])[0],
    publisher: m.publisher || '',
    volume: m.volume || '', issue: m.issue || '', pages: m.page || m['article-number'] || '',
    doi: m.DOI || '', url: '',
  };
}

// ── author lists per style
const person = {
  apa: (a) => (a.org ? a.family : `${a.family}, ${initials(a.given)}`),
  harvard: (a) => (a.org ? a.family : `${a.family}, ${initials(a.given).replace(/ /g, '')}`),
  ieee: (a) => (a.org ? a.family : `${initials(a.given)} ${a.family}`),
  acm: (a) => (a.org ? a.family : `${initials(a.given)} ${a.family}`),
};
function authorList(r, style) {
  const n = r.authors.map(person[style]);
  if (!n.length) return '';
  if (r.etal) return `${n[0]} et al.`;
  if (style === 'apa') return n.length === 1 ? n[0] : `${n.slice(0, -1).join(', ')}, & ${n.at(-1)}`;
  if (style === 'harvard') return n.length === 1 ? n[0] : `${n.slice(0, -1).join(', ')} and ${n.at(-1)}`;
  if (style === 'ieee' && n.length > 6) return `${n[0]} et al.`;
  return n.length === 1 ? n[0] : n.length === 2 ? `${n[0]} and ${n[1]}` : `${n.slice(0, -1).join(', ')}, and ${n.at(-1)}`;
}

// ── the parts of a reference, in display order, per style.
// Each part: { k: brick id, h: html }. Lab bricks use the `k`s.
export function parts(r, style) {
  const A = authorList(r, style);
  const doi = r.doi ? `https://doi.org/${r.doi}` : r.url || '';
  const vol = r.volume ? (r.issue ? `${r.volume}(${r.issue})` : r.volume) : '';
  const pg = dash(r.pages);
  const book = r.type === 'book';
  const ed = edWord(r.edition);
  const T = esc(r.title), V = esc(r.venue), P = esc(r.publisher);
  const out = [];
  const add = (k, h) => { if (h) out.push({ k, h }); };
  if (style === 'apa') {
    add('authors', `${esc(A)}${A.endsWith('.') ? '' : '.'}`);
    add('year', `(${r.year}).`);
    add('title', book ? (ed ? `<i>${T}</i> (${esc(ed)} ed.).` : `<i>${stop(T)}</i>`) : stop(T));
    if (!book) add('venue', `<i>${V}</i>${vol || pg ? ',' : '.'}`);
    if (!book && vol) add('vol', `<i>${esc(r.volume)}</i>${r.issue ? `(${esc(r.issue)})` : ''}${pg ? ',' : '.'}`);
    if (!book) add('pages', pg ? `${esc(pg)}.` : '');
    if (book) add('venue', `${P}.`);
    add('doi', esc(doi));
  } else if (style === 'harvard') {
    add('authors', esc(A));
    add('year', `(${r.year})`);
    add('title', book ? `<i>${stop(T)}</i>${ed ? ` ${esc(ed)} edn.` : ''}` : `‘${T}’,`);
    if (!book) add('venue', `<i>${V}</i>${vol || pg ? ',' : '.'}`);
    if (!book && vol) add('vol', `${esc(vol)}${pg ? ',' : '.'}`);
    if (!book) add('pages', pg ? `${/^\d+$/.test(r.pages) ? 'p.' : 'pp.'} ${esc(pg)}.` : '');
    if (book) add('venue', `${P}.`);
    add('doi', r.doi ? `doi:${esc(r.doi)}.` : doi ? `Available at: ${esc(doi)}.` : '');
  } else if (style === 'ieee') {
    add('authors', `${esc(A)},`);
    add('title', book ? `<i>${T}</i>${ed ? `, ${esc(ed)} ed.` : '.'}` : `“${T},”`);
    if (!book) add('venue', `<i>${V}</i>,`);
    if (!book && r.volume) add('vol', `vol. ${esc(r.volume)},${r.issue ? ` no. ${esc(r.issue)},` : ''}`);
    if (!book && pg) add('pages', `${/^\d+$/.test(r.pages) ? 'Art. no.' : 'pp.'} ${esc(pg)},`);
    if (book) add('venue', `${P},`);
    add('year', `${r.year}${r.doi ? ',' : '.'}`);
    add('doi', r.doi ? `doi: ${esc(r.doi)}.` : doi ? `[Online]. Available: ${esc(doi)}` : '');
  } else {
    add('authors', `${esc(A)}${A.endsWith('.') ? '' : '.'}`);
    add('year', `${r.year}.`);
    add('title', book ? (ed ? `<i>${T}</i> (${esc(ed)}. ed.).` : `<i>${stop(T)}</i>`) : stop(T));
    if (!book) add('venue', `<i>${V}</i>${r.volume ? '' : (pg ? ',' : '.')}`);
    if (!book && r.volume) add('vol', `${esc(r.volume)}${r.issue ? `, ${esc(r.issue)}` : ''} (${r.year})${pg ? ',' : '.'}`);
    if (!book && pg) add('pages', `${esc(pg)}.`);
    if (book) add('venue', `${P}.`);
    add('doi', esc(doi));
  }
  return out;
}

/** Full reference as HTML (n = number for numbered styles). */
export function reference(r, style, n) {
  const body = parts(r, style).map((p) => p.h).join(' ');
  return style === 'ieee' && n ? `[${n}] ${body}` : body;
}
export const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

/** In-text citation. */
export function inText(r, style, n = 1) {
  if (style === 'ieee' || style === 'acm') return `[${n}]`;
  const f = r.authors.map((a) => a.family);
  const amp = style === 'apa' ? '&' : 'and';
  const who = r.etal || f.length > 2 ? `${f[0]} et al.` : f.length === 2 ? `${f[0]} ${amp} ${f[1]}` : f[0] || r.title;
  return style === 'apa' ? `(${who}, ${r.year})` : `(${who} ${r.year})`;
}

/** Sort key for a reference list: alphabetical (author–date) or citation order (numbered). */
export const sortKey = (r) => `${(r.authors[0]?.family || r.title).toLowerCase()} ${r.year}`;
