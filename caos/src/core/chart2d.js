// Helpers shared by 2D labs: textbook-style axes and a mission checklist.
import { esc, fmt } from '../ui/format.js';

/** Draw x/y axes with ticks and labels into group g. Returns { x, y } scales. */
export function axes(S, g, { x0, y0, x1, y1, xDomain, yDomain, xTicks = 5, yTicks = 5, xLabel = '', yLabel = '', xFmt = String, yFmt = String, grid = true }) {
  const x = S.scale(xDomain, [x0, x1]), y = S.scale(yDomain, [y0, y1]);
  const tick = (d, n) => Array.from({ length: n + 1 }, (_, i) => d[0] + ((d[1] - d[0]) * i) / n);
  tick(yDomain, yTicks).forEach((v) => {
    if (grid) S.el('line', { x1: x0, x2: x1, y1: y(v), y2: y(v), style: `stroke:${S.color('line')};stroke-width:1` }, g);
    S.el('text', { x: x0 - 8, y: y(v) + 4, 'text-anchor': 'end', style: `font-size:12px;fill:${S.color('muted')}`, text: yFmt(v) }, g);
  });
  tick(xDomain, xTicks).forEach((v) => S.el('text', { x: x(v), y: y0 + 18, 'text-anchor': 'middle', style: `font-size:12px;fill:${S.color('muted')}`, text: xFmt(v) }, g));
  S.el('line', { x1: x0, x2: x1, y1: y0, y2: y0, style: `stroke:${S.color('ink-2')};stroke-width:1.5` }, g);
  S.el('line', { x1: x0, x2: x0, y1: y0, y2: y1, style: `stroke:${S.color('ink-2')};stroke-width:1.5` }, g);
  if (xLabel) S.el('text', { x: (x0 + x1) / 2, y: y0 + 38, 'text-anchor': 'middle', style: `font-size:13px;fill:${S.color('ink-2')};font-weight:600`, text: xLabel }, g);
  if (yLabel) S.el('text', { x: x0 - 44, y: (y0 + y1) / 2, 'text-anchor': 'middle', transform: `rotate(-90 ${x0 - 44} ${(y0 + y1) / 2})`, style: `font-size:13px;fill:${S.color('ink-2')};font-weight:600`, text: yLabel }, g);
  return { x, y };
}

/** A mission checklist bound to an element. done(id) marks one and returns true the first time. */
export function missionList(el, missions, onAllDone) {
  const done = new Set();
  const render = () => {
    const next = missions.find((m) => !done.has(m.id));
    el.innerHTML = missions.map((m) => `<li class="${done.has(m.id) ? 'done' : m === next ? 'now' : ''}" data-mission="${esc(m.id)}"><span>${fmt(m.text)}</span></li>`).join('');
  };
  render();
  return {
    done(id) { if (done.has(id)) return false; done.add(id); render(); if (done.size === missions.length) onAllDone?.(); return true; },
    has: (id) => done.has(id),
    get count() { return done.size; },
  };
}

/** Plain SVG table: rows of strings. cellStyle(r, c) may return { fill, ink, strike }. Returns cell nodes. */
export function svgTable(S, g, x, y, rows, { colW, rowH = 24, size = 12, cellStyle = () => ({}) }) {
  const xs = colW.reduce((a, w) => [...a, a[a.length - 1] + w], [0]);
  const nodes = rows.map((row, r) => row.map((v, c) => {
    const st = cellStyle(r, c) || {};
    const rect = S.el('rect', { x: x + xs[c], y: y + r * rowH, width: colW[c], height: rowH, style: `fill:${S.color(st.fill || (r === 0 ? 'bg-2' : 'surface'))};stroke:${S.color('line')};stroke-width:1` }, g);
    const t = S.el('text', { x: x + xs[c] + 6, y: y + r * rowH + rowH / 2 + 4, style: `font-size:${size}px;fill:${S.color(st.ink || (r === 0 ? 'ink' : 'ink-2'))};font-weight:${r === 0 ? 600 : 400}${st.strike ? ';text-decoration:line-through' : ''}`, text: v }, g);
    return { rect, t };
  }));
  return nodes;
}
