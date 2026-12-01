// Live World Bank data for the OLAP lab: value added by sector, per country and year.
// Shape matches src/data/worldbank-snapshot.js (the offline fallback). Cached for a day.
import { CONFIG } from '../config.js';
import { WB_SNAPSHOT } from '../data/worldbank-snapshot.js';

const KEY = `${CONFIG.storageKey}.wb`;
const IND = WB_SNAPSHOT.indicators;

async function json(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

async function fetchLive() {
  const { worldbank: base, wbYears: [y0, y1] } = CONFIG.api;
  const [meta, ...series] = await Promise.all([
    json(`${base}/country?format=json&per_page=400`),
    ...IND.map((i) => json(`${base}/country/all/indicator/${i}?format=json&date=${y0}:${y1}&per_page=20000`)),
  ]);
  const countries = new Map(), regions = {};
  for (const c of meta[1] || []) {
    if (c.region?.id === 'NA' || c.region?.value === 'Aggregates') continue;
    countries.set(c.id, [c.name, c.region.id]);
    regions[c.region.id] = c.region.value.trim();
  }
  const years = Array.from({ length: y1 - y0 + 1 }, (_, i) => y0 + i);
  const vals = new Map();
  series.forEach((s, k) => {
    for (const r of s[1] || []) {
      const iso = r.countryiso3code;
      if (!countries.has(iso) || r.value == null) continue;
      if (!vals.has(iso)) vals.set(iso, IND.map(() => years.map(() => null)));
      vals.get(iso)[k][+r.date - y0] = Math.round(r.value / 1e7) / 100;
    }
  });
  const rows = [...vals.keys()].sort().map((iso) => [iso, countries.get(iso)[0], countries.get(iso)[1], vals.get(iso)]);
  if (rows.length < 50) throw new Error('Too little data came back');
  return { ...WB_SNAPSHOT, source: `World Bank WDI (live, ${new Date().toISOString().slice(0, 10)})`, years, regions, countries: rows };
}

/** Returns { data, live: boolean }. Never throws: falls back to the bundled snapshot. */
export async function loadSectorCube() {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (c && Date.now() - c.t < CONFIG.api.cacheHours * 3600e3) return { data: c.v, live: true };
  } catch { /* ignore */ }
  try {
    const v = await fetchLive();
    try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), v })); } catch { /* quota */ }
    return { data: v, live: true };
  } catch (e) {
    console.warn('World Bank live data unavailable, using snapshot', e);
    return { data: WB_SNAPSHOT, live: false };
  }
}
