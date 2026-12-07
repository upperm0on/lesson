// A drawn Android phone for 2D labs: frame, status bar, app bar, screen content, and the
// three system buttons (Back, Home, Recents). Labs draw their app inside `P.screen`
// (origin = top-left of the content area, size P.w × P.h) using the small UI kit below.
//
//   const P = phone(S, { cx: 600, cy: 280, height: 500, title: 'Pocket Market', onBack, onHome });
//   P.button(16, 20, 140, 40, 'Add', () => ...);   P.text(16, 90, 'Rice · GH₵ 85');
//   P.setLandscape(true);  // rebuilds the frame turned sideways, then calls opts.onLayout(P) so you can redraw
//   P.dialog({ title, body, buttons: [{ label, fn }] });  P.snack('Saved');
const W_RATIO = 0.5;            // phone width : height (portrait)

export function phone(S, opts = {}) {
  const o = { cx: 600, cy: 280, height: 500, title: 'App', landscape: false, appBar: true, ...opts };
  const root = S.group();
  const P = { root, landscape: o.landscape, opts: o };
  const col = (t) => S.color(t);

  function build() {
    S.clear(root);
    const H = P.landscape ? o.height * W_RATIO * 1.15 : o.height;
    const W = P.landscape ? o.height * 0.98 : o.height * W_RATIO;
    const x = o.cx - W / 2, y = o.cy - H / 2, bez = 12, sb = 20, nav = P.landscape ? 0 : 34, side = P.landscape ? 34 : 0;
    P.frame = { x, y, W, H };
    S.el('rect', { x, y, width: W, height: H, rx: 26, style: `fill:${col('phone-body')}` }, root);
    const sx = x + bez, sy = y + bez, sw = W - 2 * bez - side, sh = H - 2 * bez;
    S.el('rect', { x: sx, y: sy, width: sw + side, height: sh, rx: 16, style: `fill:${col('phone-screen')}` }, root);
    // status bar
    S.el('text', { x: sx + 14, y: sy + 15, style: `font-size:11px;font-weight:600;fill:${col('ink-2')}`, text: '12:30' }, root);
    P.statusRight = S.el('text', { x: sx + sw - 12, y: sy + 15, 'text-anchor': 'end', style: `font-size:11px;fill:${col('ink-2')}`, text: '▲ 4G  ▮ 82%' }, root);
    let top = sy + sb;
    P.bar = null;
    if (o.appBar) {
      P.bar = S.el('rect', { x: sx, y: top, width: sw, height: 40, style: `fill:${col('phone-bar')}` }, root);
      P.titleEl = S.el('text', { x: sx + 16, y: top + 26, style: `font-size:15px;font-weight:600;fill:${col('ink')}`, text: o.title }, root);
      top += 40;
    }
    // content area, clipped
    const id = `clip${Math.random().toString(36).slice(2, 8)}`;
    const cp = S.el('clipPath', { id }, root);
    S.el('rect', { x: 0, y: 0, width: sw, height: sy + sh - nav - top }, cp);
    P.screen = S.el('g', { transform: `translate(${sx},${top})`, 'clip-path': `url(#${id})` }, root);
    P.w = sw; P.h = sy + sh - nav - top;
    P.origin = { x: sx, y: top };
    // system navigation (bottom in portrait, right side in landscape)
    const navG = S.group(root);
    const keys = [['◁', 'Back', o.onBack], ['○', 'Home', o.onHome], ['□', 'Recents', o.onRecents]];
    keys.forEach(([glyph, label, fn], i) => {
      const kx = P.landscape ? sx + sw + side / 2 : sx + sw * (0.25 + i * 0.25);
      const ky = P.landscape ? sy + sh * (0.75 - i * 0.25) : sy + sh - nav / 2 + 1;
      const g = S.el('g', { 'aria-label': label }, navG);
      S.el('circle', { cx: kx, cy: ky, r: 14, style: 'fill:transparent' }, g);
      S.el('text', { x: kx, y: ky + 6, 'text-anchor': 'middle', style: `font-size:17px;fill:${col(fn ? 'ink' : 'muted')}`, text: glyph }, g);
      g.dataset.key = label.toLowerCase();
      if (fn) S.pick(g, () => fn());
    });
    P.overlay = S.group(root);
  }

  P.setTitle = (t) => { o.title = t; if (P.titleEl) P.titleEl.textContent = t; };
  P.setLandscape = (v) => { P.landscape = v; build(); o.onLayout?.(P); };   // onLayout: redraw your screen after a rebuild
  P.clear = () => { S.clear(P.screen); S.clear(P.overlay); };

  // ── a tiny UI kit, drawn into the screen (coordinates relative to the content area)
  P.text = (x, y, s, { size = 13, weight = 400, fill = 'ink', anchor = 'start', parent = P.screen } = {}) =>
    S.el('text', { x, y, 'text-anchor': anchor, style: `font-size:${size}px;font-weight:${weight};fill:${col(fill)}`, text: s }, parent);
  P.rect = (x, y, w, h, { fill = 'surface', stroke = 'line', r = 8, parent = P.screen } = {}) =>
    S.el('rect', { x, y, width: w, height: h, rx: r, style: `fill:${col(fill)};stroke:${stroke === 'none' ? 'none' : col(stroke)};stroke-width:1` }, parent);
  P.button = (x, y, w, h, label, fn, { fill = 'accent', ink = 'accent-ink', parent = P.screen, id } = {}) => {
    const g = S.el('g', {}, parent);
    if (id) g.dataset.id = id;
    S.el('rect', { x, y, width: w, height: h, rx: h / 2, style: `fill:${col(fill)}` }, g);
    S.el('text', { x: x + w / 2, y: y + h / 2 + 5, 'text-anchor': 'middle', style: `font-size:13px;font-weight:600;fill:${col(ink)}`, text: label }, g);
    if (fn) S.pick(g, fn);
    return g;
  };
  /** A text field. Returns { node, set(v) }. */
  P.field = (x, y, w, value = '', { hint = '', parent = P.screen } = {}) => {
    const g = S.el('g', {}, parent);
    S.el('rect', { x, y, width: w, height: 38, rx: 6, style: `fill:${col('surface')};stroke:${col('ink-2')};stroke-width:1` }, g);
    const t = S.el('text', { x: x + 10, y: y + 24, style: `font-size:13px;fill:${col(value ? 'ink' : 'muted')}`, text: value || hint }, g);
    return { node: g, set(v) { t.textContent = v || hint; t.style.fill = col(v ? 'ink' : 'muted'); } };
  };
  /** A modal dialog over the whole phone (ANR, permission, chooser…). */
  P.dialog = ({ title, body = '', buttons = [] }) => {
    S.clear(P.overlay);
    const { x, y, W, H } = P.frame;
    S.el('rect', { x: x + 12, y: y + 12, width: W - 24, height: H - 24, rx: 16, style: 'fill:rgba(0,0,0,.45)' }, P.overlay);
    const dw = Math.min(W - 30, 280), lines = [].concat(body), dh = 70 + lines.length * 18 + buttons.length * 34;
    const tSize = Math.max(11, Math.min(14, (dw - 32) / (String(title).length * 0.56)));   // long titles shrink to fit
    const dx = x + (W - dw) / 2, dy = y + (H - dh) / 2;
    S.el('rect', { x: dx, y: dy, width: dw, height: dh, rx: 14, style: `fill:${col('surface')}` }, P.overlay);
    S.el('text', { x: dx + 16, y: dy + 28, style: `font-size:${tSize.toFixed(1)}px;font-weight:600;fill:${col('ink')}`, text: title }, P.overlay);
    lines.forEach((l, i) => S.el('text', { x: dx + 16, y: dy + 52 + i * 18, style: `font-size:12px;fill:${col('ink-2')}`, text: l }, P.overlay));
    buttons.forEach((b, i) => {
      const g = S.el('g', {}, P.overlay);
      if (b.id) g.dataset.id = b.id;
      const by = dy + dh - 14 - (buttons.length - i) * 34 + 8;
      S.el('rect', { x: dx + 10, y: by, width: dw - 20, height: 28, rx: 8, style: `fill:${col(i === 0 ? 'bg-2' : 'surface')}` }, g);
      S.el('text', { x: dx + dw / 2, y: by + 19, 'text-anchor': 'middle', style: `font-size:13px;font-weight:600;fill:${col('accent')}`, text: b.label }, g);
      S.pick(g, () => { S.clear(P.overlay); b.fn?.(); });
    });
  };
  P.closeDialog = () => S.clear(P.overlay);
  /** A snackbar message at the bottom of the screen for ms milliseconds. */
  P.snack = (msg, ms = 1800) => {
    const g = S.el('g', {}, P.overlay);
    S.el('rect', { x: P.origin.x + 10, y: P.origin.y + P.h - 46, width: P.w - 20, height: 36, rx: 8, style: `fill:${col('ink')}` }, g);
    S.el('text', { x: P.origin.x + 22, y: P.origin.y + P.h - 23, style: `font-size:12px;fill:${col('bg')}`, text: msg }, g);
    setTimeout(() => g.remove(), ms);
  };

  build();
  return P;
}

/**
 * Split a lab canvas into a code column and a stage column (used by code + device labs).
 * Returns { code, stage } elements; mount createSvgStage on `stage`.
 */
export function codeLabLayout(canvas) {
  canvas.classList.add('code-lab');
  canvas.innerHTML = '<div class="cl-code"></div><div class="cl-stage"></div>';
  return { code: canvas.querySelector('.cl-code'), stage: canvas.querySelector('.cl-stage') };
}
