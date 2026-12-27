// Seeded randomness so every student sees the same lab datasets.
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  const next = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gauss = () => { let u = 0, v = 0; while (!u) u = next(); while (!v) v = next(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  return { next, gauss, range: (a, b) => a + next() * (b - a), int: (a, b) => Math.floor(a + next() * (b - a + 1)), pick: (arr) => arr[Math.floor(next() * arr.length)] };
}
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
