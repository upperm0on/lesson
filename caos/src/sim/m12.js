// Module 12: address translation and page replacement. Pure functions, no DOM.
export const PAGE_SIZE = 4096;
export const BELADY = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];

export function split(address, pageSize = PAGE_SIZE) {
  if (!Number.isSafeInteger(address) || address < 0) throw new Error('address must be a whole number >= 0');
  if (!Number.isInteger(Math.log2(pageSize))) throw new Error('page size must be a power of two');
  return { page: Math.floor(address / pageSize), offset: address % pageSize };
}

/**
 * Page table: {page: {frame, writable?}} if in RAM; {page: {on: 'disk'}} saved on disk;
 * {page: {on: 'untouched'}} given to the program but never used yet; missing = not the program's.
 * The worked example: two processes, the same address, different frames.
 */
export const startMemory = () => ({
  A: { 0: { frame: 3, writable: false }, 1: { frame: 7, writable: true }, 2: { frame: 5, writable: true }, 3: { on: 'disk', writable: true }, 4: { on: 'untouched', writable: true } },
  B: { 0: { frame: 1, writable: false }, 2: { frame: 9, writable: true } },
});

/** result: 'ok' | 'fault-disk' | 'fault-zero' | 'illegal' */
export function translate(table, address, { pageSize = PAGE_SIZE, write = false } = {}) {
  const { page, offset } = split(address, pageSize);
  const entry = table[page];
  if (!entry || (write && entry.writable === false)) return { result: 'illegal', page, offset };
  if (entry.on === 'disk') return { result: 'fault-disk', page, offset };
  if (entry.on === 'untouched') return { result: 'fault-zero', page, offset };
  return { result: 'ok', page, offset, frame: entry.frame, physical: entry.frame * pageSize + offset };
}

/** After a fault the system puts the page in a frame; the instruction is then retried. */
export const loadPage = (table, page, frame) => {
  const { on, ...rest } = table[page];
  return { ...table, [page]: { ...rest, frame } };
};

/** A TLB as a list of {process, page, frame}, most recently used first. */
export function lookup(tlb, process, page, tables, size = 4) {
  const i = tlb.findIndex((e) => e.process === process && e.page === page);
  if (i >= 0) return { hit: true, frame: tlb[i].frame, tlb: [tlb[i], ...tlb.filter((_, k) => k !== i)] };
  const frame = tables[process][page]?.frame;
  if (frame === undefined) return { hit: false, frame, tlb };
  return { hit: false, frame, tlb: [{ process, page, frame }, ...tlb].slice(0, size) };
}

/**
 * algo: 'fifo' | 'lru' | 'opt'. Frames start empty, and filling an empty frame counts as a fault.
 * OPT ties (several pages never used again) are broken by evicting the one loaded first.
 */
export function replace(refs, frameCount, algo = 'fifo') {
  if (!['fifo', 'lru', 'opt'].includes(algo)) throw new Error(`unknown algorithm ${algo}`);
  if (!Number.isInteger(frameCount) || frameCount < 1) throw new Error('at least one frame is needed');
  const frames = Array(frameCount).fill(null);
  const loaded = new Map();
  const used = new Map();
  const steps = refs.map((page, now) => {
    let slot = frames.indexOf(page);
    const hit = slot >= 0;
    let evicted = null;
    if (!hit) {
      slot = frames.indexOf(null);
      if (slot < 0) {
        const nextUse = (p) => {
          const k = refs.indexOf(p, now + 1);
          return k < 0 ? Infinity : k;
        };
        const victim = frames.reduce((a, b) => {
          if (algo === 'fifo') return loaded.get(b) < loaded.get(a) ? b : a;
          if (algo === 'lru') return used.get(b) < used.get(a) ? b : a;
          const [na, nb] = [nextUse(a), nextUse(b)];
          return nb > na || (nb === na && loaded.get(b) < loaded.get(a)) ? b : a;
        });
        slot = frames.indexOf(victim);
        evicted = victim;
      }
      frames[slot] = page;
      loaded.set(page, now);
    }
    used.set(page, now);
    return { page, hit, slot, evicted, frames: [...frames] };
  });
  const faults = steps.filter((s) => !s.hit).length;
  return { steps, faults, hits: refs.length - faults };
}

export const sweep = (refs, algo, max = 6) => Array.from({ length: max }, (_, i) => replace(refs, i + 1, algo).faults);

/** Average access time in nanoseconds; defaults are round teaching figures (100 ns RAM, 10 ms hard disk). */
export const averageAccess = (faultRate, { memory = 100, disk = 10_000_000 } = {}) => memory + faultRate * disk;
