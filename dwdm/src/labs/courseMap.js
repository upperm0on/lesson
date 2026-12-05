// Home hero: the course as a flat route map. One column per unit, one stop per module.
// Filled stops are done, the ringed stop is where you are. Click a stop to open it.
import { createSvgStage } from '../core/stage2d.js';
import { CONFIG } from '../config.js';
import { MODULES } from '../data/course.js';

export function mount(host, { scores, current }) {
  const parts = CONFIG.parts;
  const cols = parts.length, colW = 120, W = cols * colW, rowH = 74;
  const maxRows = Math.max(...parts.map((p) => MODULES.filter((m) => m.part === p.id).length));
  const H = 70 + maxRows * rowH;
  const S = createSvgStage(host, { width: W, height: H });
  S.svg.setAttribute('aria-label', 'Map of the course: one column per unit, one stop per module. Select a stop to open that module.');

  const pos = new Map();
  parts.forEach((p, ci) => {
    const x = ci * colW + colW / 2;
    S.el('text', { x, y: 24, 'text-anchor': 'middle', style: `fill:${S.color(p.color)};font-size:13px;font-weight:600`, text: `Unit ${p.unit}` });
    MODULES.filter((m) => m.part === p.id).forEach((m, ri) => pos.set(m.n, [x, 70 + ri * rowH]));
  });

  // the route, in module order
  const path = MODULES.map((m, i) => `${i ? 'L' : 'M'}${pos.get(m.n).join(',')}`).join(' ');
  S.el('path', { d: path, style: `fill:none;stroke:${S.color('line')};stroke-width:3;stroke-linejoin:round` });

  MODULES.forEach((m, i) => {
    const [x, y] = pos.get(m.n);
    const part = parts.find((p) => p.id === m.part);
    const done = scores[i] >= 0.999, here = i === current;
    const g = S.el('g', { 'aria-label': `Module ${m.n}: ${m.title}`, role: 'link' });
    if (here) S.el('circle', { cx: x, cy: y, r: 25, style: `fill:none;stroke:${S.color(part.color)};stroke-width:2;stroke-dasharray:4 3` }, g);
    S.el('circle', { cx: x, cy: y, r: 18, style: `fill:${done ? S.color(part.color) : S.color('surface')};stroke:${S.color(part.color)};stroke-width:2` }, g);
    S.el('text', { x, y: y + 5, 'text-anchor': 'middle', style: `fill:${done ? S.color('accent-ink') : S.color('ink')};font-size:14px;font-weight:600`, text: String(m.n) }, g);
    S.el('title', { text: `${m.n}. ${m.title}` }, g);
    S.pick(g, () => { location.hash = `#/m/${m.id}`; });
  });
  return S;
}
