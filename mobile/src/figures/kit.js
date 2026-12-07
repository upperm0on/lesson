// Tiny kit for hand-drawn teaching illustrations (boxes, arrows, people, labels).
// Colours are token names only: c('part-think') -> var(--part-think).
// A drawing is a plain function returning a string:
//   export const tillVsWarehouse = () => svg(640, 260, [box(...), arrow(...), text(...)]);
const esc = (s = '') => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
export const c = (tok) => `var(--${tok})`;

export const svg = (w, h, parts) => `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" style="font-family:var(--font-body);font-size:14px">
  <defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" style="fill:${c('ink-2')}"/></marker></defs>
  ${[].concat(parts).join('\n')}</svg>`;

/** Rounded box with an optional centred label (and a smaller second line). */
export const box = (x, y, w, h, { fill = 'surface', stroke = 'line', label = '', sub = '', r = 10, weight = 600 } = {}) => `
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" style="fill:${c(fill)};stroke:${c(stroke)};stroke-width:1.5"/>
  ${label ? `<text x="${x + w / 2}" y="${y + h / 2 + (sub ? -4 : 5)}" text-anchor="middle" style="fill:${c('ink')};font-weight:${weight}">${esc(label)}</text>` : ''}
  ${sub ? `<text x="${x + w / 2}" y="${y + h / 2 + 15}" text-anchor="middle" style="fill:${c('muted')};font-size:12px">${esc(sub)}</text>` : ''}`;

export const circle = (x, y, r, { fill = 'accent', stroke = 'none', label = '' } = {}) => `
  <circle cx="${x}" cy="${y}" r="${r}" style="fill:${c(fill)};stroke:${stroke === 'none' ? 'none' : c(stroke)};stroke-width:1.5"/>
  ${label ? `<text x="${x}" y="${y + 5}" text-anchor="middle" style="fill:${c('accent-ink')};font-weight:600;font-size:12px">${esc(label)}</text>` : ''}`;

export const line = (x1, y1, x2, y2, { stroke = 'ink-2', width = 1.5, dash = '' } = {}) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" style="stroke:${c(stroke)};stroke-width:${width}${dash ? `;stroke-dasharray:${dash}` : ''}"/>`;

export const arrow = (x1, y1, x2, y2, { stroke = 'ink-2', label = '', dash = '' } = {}) => `
  <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-end="url(#ah)" style="stroke:${c(stroke)};stroke-width:1.6${dash ? `;stroke-dasharray:${dash}` : ''}"/>
  ${label ? `<text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 8}" text-anchor="middle" style="fill:${c('muted')};font-size:12px">${esc(label)}</text>` : ''}`;

export const text = (x, y, s, { anchor = 'middle', fill = 'ink', size = 14, weight = 400 } = {}) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" style="fill:${c(fill)};font-size:${size}px;font-weight:${weight}">${esc(s)}</text>`;

/** A simple person (head + body), for "who does what" scenes. */
export const person = (x, y, { fill = 'ink-2', label = '' } = {}) => `
  <circle cx="${x}" cy="${y}" r="9" style="fill:${c(fill)}"/>
  <path d="M${x - 14},${y + 34} q14,-26 28,0 z" style="fill:${c(fill)}"/>
  ${label ? `<text x="${x}" y="${y + 52}" text-anchor="middle" style="fill:${c('ink-2')};font-size:12px">${esc(label)}</text>` : ''}`;

/** A table drawn as a header row + n body rows. cols: ['id', 'name', ...]. */
export const table = (x, y, title, cols, { fill = 'surface', head = 'bg-2', w = 150, rowH = 24, keyRows = [] } = {}) => `
  <rect x="${x}" y="${y}" width="${w}" height="${rowH * (cols.length + 1)}" rx="8" style="fill:${c(fill)};stroke:${c('line')};stroke-width:1.5"/>
  <rect x="${x}" y="${y}" width="${w}" height="${rowH}" rx="8" style="fill:${c(head)}"/>
  <text x="${x + 10}" y="${y + rowH / 2 + 5}" style="fill:${c('ink')};font-weight:600">${esc(title)}</text>
  ${cols.map((col, i) => `<text x="${x + 10}" y="${y + rowH * (i + 1) + rowH / 2 + 5}" style="fill:${c(keyRows.includes(i) ? 'accent' : 'ink-2')};font-size:13px">${esc(col)}</text>`).join('')}`;

/** Plain rectangle (no label). op = fill opacity. */
export const rect = (x, y, w, h, { fill = 'surface', stroke = 'none', r = 4, op = 1, width = 1.5, dash = '' } = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" style="fill:${c(fill)};fill-opacity:${op};stroke:${stroke === 'none' ? 'none' : c(stroke)};stroke-width:${width}${dash ? `;stroke-dasharray:${dash}` : ''}"/>`;

/** Small filled dot (scatter points, people in a crowd). hollow = ring only. */
export const dot = (x, y, r = 5, fill = 'accent', { hollow = false, op = 1 } = {}) =>
  `<circle cx="${x}" cy="${y}" r="${r}" style="fill:${hollow ? c('surface') : c(fill)};fill-opacity:${op};stroke:${c(fill)};stroke-width:${hollow ? 2 : 0}"/>`;

/** Free path (curves, outlines). */
export const path = (d, { stroke = 'ink-2', fill = 'none', width = 1.6, dash = '', op = 1 } = {}) =>
  `<path d="${d}" style="fill:${fill === 'none' ? 'none' : c(fill)};fill-opacity:${op};stroke:${stroke === 'none' ? 'none' : c(stroke)};stroke-width:${width}${dash ? `;stroke-dasharray:${dash}` : ''}"/>`;

/** A small data table: rows of cells. hi = { 'r,c': token } colours a cell's background. */
export const grid = (x, y, rows, { colW = 90, rowH = 24, head = true, hi = {}, strike = [], size = 12 } = {}) => {
  const widths = Array.isArray(colW) ? colW : rows[0].map(() => colW);
  const xs = widths.reduce((a, w) => [...a, a[a.length - 1] + w], [0]);
  return rows.map((row, ri) => row.map((cell, ci) => {
    const k = `${ri},${ci}`, bg = hi[k] || (head && ri === 0 ? 'bg-2' : 'surface');
    const tx = x + xs[ci] + 8, ty = y + ri * rowH + rowH / 2 + 4;
    return `<rect x="${x + xs[ci]}" y="${y + ri * rowH}" width="${widths[ci]}" height="${rowH}" style="fill:${c(bg)};stroke:${c('line')};stroke-width:1"/>
      <text x="${tx}" y="${ty}" style="fill:${c(head && ri === 0 ? 'ink' : 'ink-2')};font-size:${size}px;font-weight:${head && ri === 0 ? 600 : 400}${strike.includes(ri) ? ';text-decoration:line-through' : ''}">${esc(cell)}</text>`;
  }).join('')).join('');
};
