// M3: gates, adders, and a D flip-flop. Pure functions, no DOM.
export const GATES = {
  AND: (a, b) => a & b, OR: (a, b) => a | b, XOR: (a, b) => a ^ b,
  NAND: (a, b) => 1 - (a & b), NOR: (a, b) => 1 - (a | b), NOT: (a) => 1 - a,
}
// circuit = { inputs: ['a'], gates: [{ id, type, in: [wire, ...] }], outputs: { sum: wire } }
// A wire is an input name or a gate id.
export const HALF_ADDER = {
  inputs: ['a', 'b'],
  gates: [{ id: 'x', type: 'XOR', in: ['a', 'b'] }, { id: 'n', type: 'AND', in: ['a', 'b'] }],
  outputs: { sum: 'x', carry: 'n' },
}
export const FULL_ADDER = {
  inputs: ['a', 'b', 'cin'],
  gates: [
    { id: 'x1', type: 'XOR', in: ['a', 'b'] }, { id: 'x2', type: 'XOR', in: ['x1', 'cin'] },
    { id: 'n1', type: 'AND', in: ['a', 'b'] }, { id: 'n2', type: 'AND', in: ['x1', 'cin'] },
    { id: 'o', type: 'OR', in: ['n1', 'n2'] },
  ],
  outputs: { sum: 'x2', carry: 'o' },
}

/** Evaluate a loop-free circuit. Returns { ok, wires, outputs } or { ok: false, error }. */
export function evaluate(circuit, inputs) {
  const wires = {}
  for (const name of circuit.inputs) wires[name] = inputs[name] ?? 0
  const byId = Object.fromEntries(circuit.gates.map((g) => [g.id, g]))
  const visiting = new Set()
  const value = (w) => {
    if (w in wires) return wires[w]
    const g = byId[w]
    if (!g) throw new Error(`unconnected wire: ${w}`)
    if (visiting.has(w)) throw new Error('loop')
    if (g.in.length !== (g.type === 'NOT' ? 1 : 2)) throw new Error(`${g.id} has the wrong number of inputs`)
    visiting.add(w)
    const v = GATES[g.type](...g.in.map(value))
    visiting.delete(w)
    return (wires[w] = v)
  }
  try {
    circuit.gates.forEach((g) => value(g.id))
    const outputs = Object.fromEntries(Object.entries(circuit.outputs).map(([k, w]) => [k, value(w)]))
    return { ok: true, wires, outputs }
  } catch (e) { return { ok: false, error: e.message } }
}

/** Every input row, counted up with the first input as the leftmost bit. */
export function truthTable(circuit) {
  const n = circuit.inputs.length
  return Array.from({ length: 2 ** n }, (_, r) => {
    const inputs = Object.fromEntries(circuit.inputs.map((k, i) => [k, (r >> (n - 1 - i)) & 1]))
    return { inputs, ...evaluate(circuit, inputs) }
  })
}

/** Does a student circuit with outputs sum and carry really add its inputs? */
export const isAdder = (circuit) => truthTable(circuit).every((r) =>
  r.ok && 2 * r.outputs.carry + r.outputs.sum === Object.values(r.inputs).reduce((s, v) => s + v, 0))

/** Chain full adders. columns[0] is the rightmost column. */
export function ripple(a, b, width) {
  const columns = []
  let carry = 0
  for (let i = 0; i < width; i++) {
    const cin = carry
    const inputs = { a: (a >> i) & 1, b: (b >> i) & 1, cin }
    const { outputs } = evaluate(FULL_ADDER, inputs)
    carry = outputs.carry
    columns.push({ ...inputs, sum: outputs.sum, cout: carry })
  }
  const bits = columns.map((c) => c.sum).reverse().join('')
  return { columns, bits, value: parseInt(bits, 2), carryOut: carry, carries: columns.filter((c) => c.cout).length }
}

/** Unit-delay view: every gate takes 1 step. frames[t] = sum bits at step t, starting from all wires at 0. */
export function rippleFrames(a, b, width) {
  let cols = Array.from({ length: width }, () => ({ x1: 0, x2: 0, n1: 0, n2: 0, o: 0 }))
  const show = () => cols.map((c) => c.x2).reverse().join('') 
  const frames = [show()]
  let settledAt = 0
  for (let t = 1; t <= 4 * width + 4; t++) {
    const next = cols.map((c, i) => {
      const A = (a >> i) & 1, B = (b >> i) & 1, cin = i ? cols[i - 1].o : 0
      return { x1: A ^ B, x2: c.x1 ^ cin, n1: A & B, n2: c.x1 & cin, o: c.n1 | c.n2 }
    })
    if (JSON.stringify(next) !== JSON.stringify(cols)) settledAt = t
    cols = next
    frames.push(show())
  }
  return { frames: frames.slice(0, settledAt + 1), settledAt }
}

/** Rising-edge D flip-flop. state = { q, clk } */
export const flipFlop = (state, { d, clk }) => ({ q: state.clk === 0 && clk === 1 ? d : state.q, clk })
