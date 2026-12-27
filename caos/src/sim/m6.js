// M6: one-level cache with LRU replacement, reads only. Pure functions, no DOM.
/** cache = { size, block, ways } in bytes / bytes / lines per set. ways = size/block is fully associative. */
export function geometry({ size, block, ways = 1 }) {
  const lines = size / block
  const sets = lines / ways
  for (const n of [size, block, ways, lines, sets]) if (!Number.isInteger(n) || n < 1 || (n & (n - 1))) throw new Error('sizes must be powers of two that fit each other')
  return { lines, sets, ways, block, size }
}

/** Split a byte address into tag, set and offset. */
export function locate(address, cache) {
  const { sets, block } = geometry(cache)
  const blockNumber = Math.floor(address / block)
  return { blockNumber, offset: address % block, set: blockNumber % sets, tag: Math.floor(blockNumber / sets) }
}

/** Read each address in turn, from an empty cache. */
export function simulate(addresses, cache) {
  const g = geometry(cache)
  const sets = Array.from({ length: g.sets }, () => []) // each: block numbers, most recently used first
  const log = addresses.map((address) => {
    const at = locate(address, cache)
    const s = sets[at.set]
    const i = s.indexOf(at.blockNumber)
    const hit = i >= 0
    if (hit) s.splice(i, 1)
    s.unshift(at.blockNumber)
    const evicted = s.length > g.ways ? s.pop() : null
    return { address, ...at, hit, evicted }
  })
  const hits = log.filter((l) => l.hit).length
  const n = log.length
  return { log, sets, hits, misses: n - hits, accesses: n, hitRate: hits / n, missRate: (n - hits) / n }
}

/** Average access time. `penalty` is the EXTRA time a miss costs on top of the hit time. */
export const averageTime = (missRate, hit = 1, penalty = 100) => hit + missRate * penalty

const seq = (n) => Array.from({ length: n }, (_, i) => i)
export const PATTERNS = {
  /** The same 4-byte number read n times. */
  same: (n = 10) => seq(n).map(() => 0),
  rows: (R = 8, C = 8, bytes = 4) => seq(R).flatMap((r) => seq(C).map((c) => (r * C + c) * bytes)),
  cols: (R = 8, C = 8, bytes = 4) => seq(C).flatMap((c) => seq(R).map((r) => (r * C + c) * bytes)),
  /** a[0], b[0], a[1], b[1], ... with b starting `gap` bytes after a. */
  pair: (n = 8, gap = 64, bytes = 4) => seq(n).flatMap((i) => [i * bytes, gap + i * bytes]),
}
