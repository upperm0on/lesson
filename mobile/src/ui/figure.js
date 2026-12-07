// Figures: real-world photos and hand-drawn SVG illustrations that back up a claim.
// Every figure lives in ONE registry, src/data/figures.js:
//   photo: { kind: 'photo', src: 'assets/img/x.jpg', alt, caption, credit: { by, license, url }, fit?: 'contain' }  (contain = never crop: receipts, documents)
//   svg:   { kind: 'svg', draw: 'starSchema', args: {...}, alt, caption }
// SVG drawings are functions in src/figures/index.js that return an <svg> string
// (built with src/figures/kit.js, colours from tokens only).
import { FIGURES } from '../data/figures.js';
import { DRAWINGS } from '../figures/index.js';
import { esc, fmt } from './format.js';
import { codeBlock } from './code.js';

/** HTML for one figure id. size: 'wide' | 'side' | 'small'. */
export function figure(id, size = 'wide') {
  if (!id) return '';
  const f = FIGURES[id];
  if (!f) { console.error(`figure "${id}" is not in src/data/figures.js`); return `<figure class="fig fig-${size} fig-missing">Missing figure: ${esc(id)}</figure>`; }
  let media = '';
  if (f.kind === 'photo') {
    media = `<img src="${esc(f.src)}" alt="${esc(f.alt)}" decoding="async">`;
  } else {
    const draw = DRAWINGS[f.draw];
    if (!draw) { console.error(`drawing "${f.draw}" is not in src/figures/index.js`); media = `<p>Missing drawing: ${esc(f.draw)}</p>`; }
    else media = `<div class="fig-svg" role="img" aria-label="${esc(f.alt)}">${draw(f.args || {})}</div>`;
  }
  // Drawings made for narrow cards (viewBox under 500 wide) keep a card-like width in wide spots, so text isn't blown up.
  const narrow = f.kind === 'svg' && +((media.match(/viewBox="0 0 (\d+)/) || [])[1] || 999) < 500;
  const c = f.credit;
  const credit = c ? `<span class="fig-credit">${c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener">` : ''}${esc(c.by)}${c.license ? ` · ${esc(c.license)}` : ''}${c.url ? '</a>' : ''}</span>` : '';
  return `<figure class="fig fig-${size} fig-${f.kind}${f.fit === 'contain' ? ' fig-contain' : ''}${narrow ? ' fig-narrow' : ''}">${media}${f.caption || credit ? `<figcaption>${fmt(f.caption || '')}${credit}</figcaption>` : ''}</figure>`;
}

/** A paragraph that may carry a figure and/or code: 'text' or { t: 'text', fig: 'id', code: { kotlin, java } }. */
export function para(p, tag = 'p') {
  if (typeof p === 'string') return `<${tag}>${fmt(p)}</${tag}>`;
  return `<${tag}>${fmt(p.t)}</${tag}>${p.code ? codeBlock(p.code) : ''}${figure(p.fig, p.size || 'wide')}`;
}
