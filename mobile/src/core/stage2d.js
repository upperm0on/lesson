// Shared 2D "stage" for labs whose idea is flat: charts, scatter plots, schemas,
// flows, matrices, trees. Same lifecycle as stage3d: mount -> helpers -> dispose().
// (No three.js import: 2D labs load fast and work without WebGL.)
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const ease = {
  out: (k) => 1 - Math.pow(1 - k, 3),
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
};

const NS = 'http://www.w3.org/2000/svg';

export function createSvgStage(host, { width = 800, height = 560, pad = 0 } = {}) {
  host.classList.add('stage2d');
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `${-pad} ${-pad} ${width + 2 * pad} ${height + 2 * pad}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.classList.add('stage-svg');
  host.appendChild(svg);

  const offs = [], ticks = new Set();
  let raf = 0, alive = true;
  const loop = (t) => { if (!alive) return; ticks.forEach((f) => f(t)); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);

  const S = {
    svg, width, height,
    /** Token name -> CSS colour usable in style/fill. */
    color: (tok) => `var(--${tok})`,
    /** Create an SVG element. attrs may include style (string) and text. */
    el(tag, attrs = {}, parent = svg) {
      const n = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(attrs)) {
        if (k === 'text') n.textContent = v;
        else if (v != null) n.setAttribute(k, v);
      }
      parent.appendChild(n);
      return n;
    },
    group(parent = svg, cls = '') { return S.el('g', cls ? { class: cls } : {}, parent); },
    clear(g) { while (g.firstChild) g.firstChild.remove(); },
    /** Linear scale: S.scale([0, 100], [40, 760])(v). */
    scale: ([d0, d1], [r0, r1]) => (v) => r0 + ((v - d0) / (d1 - d0 || 1)) * (r1 - r0),
    /** Event listener that is removed on dispose. */
    on(node, type, fn) { node.addEventListener(type, fn); offs.push(() => node.removeEventListener(type, fn)); },
    /** Mark a node clickable (cursor + keyboard) and call fn on click/Enter. */
    pick(node, fn) {
      node.classList.add('pickable'); node.setAttribute('tabindex', '0');
      S.on(node, 'click', fn);
      S.on(node, 'keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(e); } });
    },
    tick(fn) { ticks.add(fn); return () => ticks.delete(fn); },
    tween(ms, fn, ez = ease.out) {
      return new Promise((res) => {
        if (reducedMotion || ms <= 0) { fn(1); res(); return; }
        const t0 = performance.now();
        const off = S.tick((t) => { const k = Math.min(1, (t - t0) / ms); fn(ez(k)); if (k >= 1) { off(); res(); } });
      });
    },
    dispose() { alive = false; cancelAnimationFrame(raf); offs.forEach((f) => f()); svg.remove(); host.classList.remove('stage2d'); },
  };
  return S;
}
