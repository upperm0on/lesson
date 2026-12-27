// M4: "Tiny-16", a one-register teaching machine: 16 cells of 8 bits. Pure functions, no DOM.
// An instruction is one cell: high 4 bits = operation, low 4 bits = address or small number.
export const OPS = ['HALT', 'LOAD', 'ADD', 'SUB', 'STORE', 'JUMP', 'JZ', 'SET']

export function encode(text) {
  const [name, arg = '0'] = text.trim().toUpperCase().split(/\s+/)
  if (/^\d+$/.test(name)) { // plain data
    const n = Number(name)
    if (n > 255) throw new Error('a cell holds 0 to 255')
    return n
  }
  const op = OPS.indexOf(name)
  const n = Number(arg)
  if (op < 0) throw new Error(`unknown instruction: ${name}`)
  if (!Number.isInteger(n) || n < 0 || n > 15) throw new Error('an address is 0 to 15')
  return op * 16 + n
}
export function decode(cell) {
  const op = OPS[cell >> 4] ?? null
  const arg = cell & 15
  return { op, arg, text: op === null ? '???' : op === 'HALT' ? 'HALT' : `${op} ${arg}` }
}

export function load(cells) { // { address: text or number }
  const mem = Array(16).fill(0)
  for (const [a, v] of Object.entries(cells)) mem[a] = typeof v === 'number' ? v : encode(v)
  return { pc: 0, ir: null, acc: 0, mem, phase: 'fetch', status: 'running', count: 0 }
}

export const PROGRAMS = {
  worked: { 0: 'LOAD 13', 1: 'ADD 14', 2: 'STORE 15', 3: 'HALT', 13: 5, 14: 3, 15: 0 },
  multiply: { 0: 'LOAD 12', 1: 'ADD 13', 2: 'STORE 12', 3: 'LOAD 14', 4: 'SUB 15', 5: 'STORE 14', 6: 'JZ 8', 7: 'JUMP 0', 8: 'HALT', 12: 0, 13: 4, 14: 3, 15: 1 },
}

/** Advance one phase: fetch -> decode -> execute -> fetch. Never mutates its input. */
export function tick(s) {
  if (s.status !== 'running') return s
  if (s.phase === 'fetch') return { ...s, ir: s.mem[s.pc], pc: (s.pc + 1) % 16, phase: 'decode' }
  const { op, arg } = decode(s.ir)
  if (s.phase === 'decode') return op === null ? { ...s, status: 'illegal instruction' } : { ...s, phase: 'execute' }
  const n = { ...s, phase: 'fetch', count: s.count + 1 }
  if (op === 'HALT') n.status = 'halted'
  if (op === 'LOAD') n.acc = s.mem[arg]
  if (op === 'ADD') n.acc = (s.acc + s.mem[arg]) & 255
  if (op === 'SUB') n.acc = (s.acc - s.mem[arg]) & 255
  if (op === 'STORE') n.mem = s.mem.with(arg, s.acc)
  if (op === 'JUMP' || (op === 'JZ' && s.acc === 0)) n.pc = arg
  if (op === 'SET') n.acc = arg
  return n
}

/** Run one whole instruction. */
export function step(s) {
  if (s.status !== 'running') return s
  do s = tick(s); while (s.phase !== 'fetch' && s.status === 'running')
  return s
}

/** Run until it stops or `max` instructions have run. trace has one row per instruction. */
export function run(s, max = 200) {
  const trace = []
  while (s.status === 'running' && trace.length < max) {
    const at = s.pc
    const before = s.mem
    s = step(s)
    const changed = s.mem.findIndex((v, i) => v !== before[i])
    trace.push({ at, instruction: decode(s.ir).text, ir: s.ir, pc: s.pc, acc: s.acc, wrote: changed < 0 ? null : { address: changed, value: s.mem[changed] } })
  }
  return { state: s, trace, timedOut: s.status === 'running' }
}
