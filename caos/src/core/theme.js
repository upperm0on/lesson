import { CONFIG } from '../config.js';

let current = 'light';
const media = matchMedia('(prefers-color-scheme: dark)');

// The course is light-only (CONFIG.theme). Kept as a function so a dark palette can return later.
export const resolveTheme = () => CONFIG.theme;

/** Writes every design token from CONFIG into CSS custom properties. */
export function applyTheme(pref = 'auto') {
  current = resolveTheme(pref);
  const vars = { ...CONFIG.tokens.shared, ...CONFIG.tokens[current] };
  const root = document.documentElement;
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(`--${k}`, v);
  root.dataset.theme = current;
  root.style.colorScheme = current;
  window.dispatchEvent(new CustomEvent('themechange', { detail: current }));
}

/** Token lookup for JS (3D scenes read colours from the same source as CSS). */
export const token = (name) => CONFIG.tokens[current][name] ?? CONFIG.tokens.shared[name];
export const themeName = () => current;
export const onSystemThemeChange = (fn) => media.addEventListener('change', fn);
