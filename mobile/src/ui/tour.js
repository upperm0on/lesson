// First-visit walkthrough: a spotlight on one part of the screen plus a small
// card that explains it. Which tours were seen is kept in the course store,
// so each one shows once per browser. `?notour` in the URL turns them off.
import { store } from '../core/state.js';
import { esc, fmt } from './format.js';
import { TOURS } from './tourSteps.js';

const val = (v) => (typeof v === 'function' ? v() : v);
const off = () => new URLSearchParams(location.search).has('notour');
const seen = (id) => !!store.get().tours?.[id];
const markSeen = (ids) => store.set((s) => ({ tours: { ...(s.tours || {}), ...Object.fromEntries(ids.map((i) => [i, true])) } }));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let active = null;   // the running tour
let queue = [];      // tours waiting their turn on this screen

/** Run, in order, each tour in `ids` this visitor has not seen yet. */
export function queueTours(ids) {
  if (off()) return;
  queue = ids.filter((id) => id && TOURS[id] && !seen(id));
  if (!active) next();
}
/** Close the tour without marking it seen (e.g. the page changed under it). */
export function stopTour() { queue = []; active?.close(); }
/** Forget every tour and start again from the home page. */
export function replayTours() {
  stopTour();
  store.set({ tours: {} });
  if ((location.hash || '#/') === '#/') queueTours(['home']); else location.hash = '#/';
}
function next() { const id = queue.shift(); if (id) run(id); }

function visible(el) {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && getComputedStyle(el).visibility !== 'hidden';
}
const firstVisible = (sel) => (sel ? [...document.querySelectorAll(sel)].find(visible) : null);

/** Find a step's target (waiting for it if asked). null = a centred card. */
async function resolve(step) {
  if (!step.target) return { el: null, mobile: false };
  const until = performance.now() + (step.wait || 0);
  for (;;) {
    const el = firstVisible(step.target);
    if (el && !(step.wait && el.matches('#labControls') && !el.children.length)) return { el, mobile: false };
    if (performance.now() >= until) break;
    await new Promise((r) => setTimeout(r, 150));
  }
  const alt = firstVisible(step.mobileTarget);
  if (alt) return { el: alt, mobile: true };
  return step.optional ? null : { el: null, mobile: false };
}

function run(id) {
  const steps = TOURS[id];
  const root = document.createElement('div');
  root.className = 'tour';
  root.innerHTML = `
    <div class="tour-block"></div>
    <div class="tour-hole is-center"></div>
    <div class="tour-card" role="dialog" aria-modal="true" aria-labelledby="tourTitle" aria-describedby="tourText">
      <p class="tour-count" id="tourCount"></p>
      <h3 id="tourTitle"></h3>
      <p id="tourText"></p>
      <div class="tour-foot">
        <button class="link-btn" data-act="skip">Skip tour</button>
        <span class="spacer"></span>
        <button class="btn ghost" data-act="back">Back</button>
        <button class="btn primary" data-act="next">Next</button>
      </div>
    </div>`;
  document.body.appendChild(root);
  const hole = root.querySelector('.tour-hole');
  const card = root.querySelector('.tour-card');
  const $ = (s) => root.querySelector(s);
  const prevFocus = document.activeElement;

  let i = -1, target = null, token = 0, raf = 0, closed = false;

  function place() {
    raf = 0;
    if (closed) return;
    const pad = 8, gap = 14, m = 12;
    const vw = innerWidth, vh = innerHeight;
    const cw = card.offsetWidth, ch = card.offsetHeight;
    if (!target || !target.isConnected) {
      hole.classList.add('is-center');
      Object.assign(hole.style, { left: `${vw / 2}px`, top: `${vh / 2}px`, width: '0px', height: '0px' });
      Object.assign(card.style, { left: `${(vw - cw) / 2}px`, top: `${Math.max(m, (vh - ch) / 2)}px` });
      return;
    }
    hole.classList.remove('is-center');
    const r = target.getBoundingClientRect();
    // clip the spotlight to the screen (tall targets like the rail)
    const x0 = Math.max(4, r.left - pad), y0 = Math.max(4, r.top - pad);
    const x1 = Math.min(vw - 4, r.right + pad), y1 = Math.min(vh - 4, r.bottom + pad);
    Object.assign(hole.style, { left: `${x0}px`, top: `${y0}px`, width: `${Math.max(0, x1 - x0)}px`, height: `${Math.max(0, y1 - y0)}px` });
    // card: the side with room, else pinned to the bottom of the screen
    const clampX = (x) => Math.min(vw - cw - m, Math.max(m, x));
    const clampY = (y) => Math.min(vh - ch - m, Math.max(m, y));
    let L, T;
    if (vw - x1 >= cw + gap + m) { L = x1 + gap; T = clampY(y0); }
    else if (vh - y1 >= ch + gap + m) { L = clampX(x0); T = y1 + gap; }
    else if (y0 >= ch + gap + m) { L = clampX(x0); T = y0 - ch - gap; }
    else if (x0 >= cw + gap + m) { L = x0 - cw - gap; T = clampY(y0); }
    else { L = clampX((vw - cw) / 2); T = vh - ch - m; }
    Object.assign(card.style, { left: `${L}px`, top: `${T}px` });
  }
  const schedule = () => { if (!raf) raf = requestAnimationFrame(place); };

  async function go(n, dir = 1) {
    const my = ++token;
    if (n < 0) { card.classList.remove('is-moving'); return; }
    if (n >= steps.length) return finish();
    const step = steps[n];
    card.classList.add('is-moving');
    const found = await resolve(step);
    if (my !== token || closed) return;
    if (!found) return go(n + dir, dir);      // optional step with nothing to show
    i = n; target = found.el;
    const shown = steps.filter((s, k) => k <= n).length;
    $('#tourCount').textContent = `${shown} of ${steps.length}`;
    $('#tourTitle').textContent = val(step.title);
    $('#tourText').innerHTML = fmt(val((found.mobile && step.mobileText) || step.text));
    $('[data-act="back"]').hidden = n === 0;
    const last = n === steps.length - 1;
    const cta = last && step.cta ? step.cta() : null;
    $('[data-act="next"]').textContent = cta ? `${cta.label} →` : last ? 'Done' : 'Next';
    $('[data-act="skip"]').hidden = last;
    if (target) {
      const r = target.getBoundingClientRect();
      const fits = r.top >= 0 && r.bottom <= innerHeight;
      if (!fits && getComputedStyle(target).position !== 'fixed') {
        target.scrollIntoView({ block: r.height > innerHeight * 0.8 ? 'start' : 'center', behavior: reduced() ? 'auto' : 'smooth' });
      }
    }
    place();
    requestAnimationFrame(() => { place(); card.classList.remove('is-moving'); $('[data-act="next"]').focus({ preventScroll: true }); });
  }

  function finish() {
    const step = steps[i];
    const cta = step?.cta ? step.cta() : null;
    markSeen([id]);
    close();
    if (cta && cta.href !== location.hash) location.hash = cta.href; else next();
  }
  function skip() {
    // Skipping means "I'll find my way": don't show any tour again.
    markSeen(Object.keys(TOURS));
    queue = [];
    close();
  }
  function close() {
    if (closed) return;
    closed = true; token++;
    removeEventListener('resize', schedule);
    removeEventListener('scroll', schedule, true);
    removeEventListener('keydown', onKey, true);
    root.classList.add('is-leaving');
    setTimeout(() => root.remove(), reduced() ? 0 : 200);
    if (active === api) active = null;
    if (prevFocus?.isConnected) prevFocus.focus?.({ preventScroll: true });
  }

  function onKey(e) {
    // Capture phase: the lesson's own ← → shortcuts must not fire under the tour.
    if (e.key === 'Escape') { e.preventDefault(); skip(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1, -1); }
    else if (e.key === 'Tab') {
      const f = [...card.querySelectorAll('button:not([hidden])')];
      const k = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus();
    } else return;
    e.stopImmediatePropagation();
  }

  card.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'next') go(i + 1);
    else if (act === 'back') go(i - 1, -1);
    else if (act === 'skip') skip();
  });
  addEventListener('resize', schedule);
  addEventListener('scroll', schedule, true);
  addEventListener('keydown', onKey, true);

  const api = { id, close };
  active = api;
  requestAnimationFrame(() => root.classList.add('is-in'));
  go(0);
}
