// M5: classic 5-stage in-order pipeline (IF ID EX MEM WB), CPU time, Amdahl's law. No DOM.
// Instruction: { text, op: 'alu' | 'load' | 'store', rd, rs: [registers read], addr }
export const STAGES = ['IF', 'ID', 'EX', 'MEM', 'WB']
const alu = (text, rd, ...rs) => ({ text, op: 'alu', rd, rs })
const ld = (rd, addr) => ({ text: `LOAD ${rd}, ${addr}`, op: 'load', rd, rs: [], addr })
const st = (r, addr) => ({ text: `STORE ${r}, ${addr}`, op: 'store', rd: null, rs: [r], addr })

export const PROGRAMS = {
  independent: [alu('ADD r1, r8, r9', 'r1', 'r8', 'r9'), alu('SUB r2, r8, r9', 'r2', 'r8', 'r9'), alu('AND r3, r8, r9', 'r3', 'r8', 'r9'), alu('OR r4, r8, r9', 'r4', 'r8', 'r9')],
  chain: [ld('r1', 'A'), alu('ADD r2, r1, r9', 'r2', 'r1', 'r9'), alu('SUB r3, r2, r9', 'r3', 'r2', 'r9'), st('r3', 'B')],
  // a = b + e;  c = b + f
  twoSums: [ld('r1', 'b'), ld('r2', 'e'), alu('ADD r3, r1, r2', 'r3', 'r1', 'r2'), st('r3', 'a'), ld('r4', 'f'), alu('ADD r5, r1, r4', 'r5', 'r1', 'r4'), st('r5', 'c')],
}

/**
 * Exact schedule. One instruction enters per cycle; order is kept; caches always hit; no branches.
 * Without forwarding a reader may be in ID in the same cycle its producer is in WB
 * (registers are written in the first half of a cycle and read in the second).
 * With forwarding an ALU result reaches the next EX; a loaded value is ready one cycle later.
 */
export function pipeline(program, { forwarding = false } = {}) {
  const rows = []
  const writer = {} // register -> row that last wrote it
  for (const ins of program) {
    const prev = rows.at(-1)
    const IF = prev ? prev.idStart : 1 // fetched as soon as the previous instruction moves to ID
    const idStart = prev ? prev.EX : 2 // held in IF while the previous one waits in ID
    let EX = idStart + 1
    let waitsFor = null
    for (const r of ins.rs) {
      const p = writer[r]
      if (!p) continue
      const earliest = forwarding ? (p.ins.op === 'load' ? p.MEM + 1 : p.EX + 1) : p.WB + 1
      if (earliest > EX) { EX = earliest; waitsFor = { register: r, producer: p.index } }
    }
    const row = { index: rows.length, ins, IF, idStart, ID: EX - 1, EX, MEM: EX + 1, WB: EX + 2, stalls: EX - 1 - idStart, waitsFor }
    rows.push(row)
    if (ins.rd) writer[ins.rd] = row
  }
  const cycles = rows.length ? rows.at(-1).WB : 0
  const grid = rows.map((r, i) => Array.from({ length: cycles }, (_, k) => {
    const c = k + 1
    if (c >= r.IF && c < r.idStart) return c === r.IF ? 'IF' : 'if*' // held in fetch
    if (c >= r.idStart && c <= r.ID) return c === r.ID ? 'ID' : 'id*' // waiting in decode
    return c === r.EX ? 'EX' : c === r.MEM ? 'MEM' : c === r.WB ? 'WB' : ''
  }))
  const stalls = rows.reduce((s, r) => s + r.stalls, 0)
  return { rows, grid, cycles, stalls, cpi: cycles / rows.length, oneByOne: 5 * rows.length }
}

/** Is `order` (indexes into program) a reordering that leaves every result unchanged? */
export function safeOrder(program, order) {
  if (order.length !== program.length || new Set(order).size !== order.length) return false
  const pos = []
  order.forEach((i, p) => { pos[i] = p })
  for (let i = 0; i < program.length; i++) for (let j = i + 1; j < program.length; j++) {
    const a = program[i], b = program[j]
    const raw = a.rd && b.rs.includes(a.rd), war = b.rd && a.rs.includes(b.rd), waw = a.rd && a.rd === b.rd
    const mem = a.addr && a.addr === b.addr && (a.op === 'store' || b.op === 'store')
    if ((raw || war || waw || mem) && !(pos[i] < pos[j])) return false
  }
  return true
}

/** Seconds = instructions x cycles per instruction / cycles per second. */
export const cpuTime = ({ instructions, cpi, ghz }) => (instructions * cpi) / (ghz * 1e9)
export const amdahl = (parallel, cores) => 1 / (1 - parallel + parallel / cores)
export const amdahlLimit = (parallel) => 1 / (1 - parallel)
