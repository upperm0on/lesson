// Run: node --test tools/sim-1-7.test.mjs
// Proves the simulations for modules 1 to 7, every mission, and every check-question answer in FACTS-1-7.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as m1 from '../src/sim/m1.js'
import * as m2 from '../src/sim/m2.js'
import * as m3 from '../src/sim/m3.js'
import * as m4 from '../src/sim/m4.js'
import * as m5 from '../src/sim/m5.js'
import * as m6 from '../src/sim/m6.js'
import * as m7 from '../src/sim/m7.js'

const { equal, deepEqual, ok } = assert
const near = (a, b, e = 1e-9) => ok(Math.abs(a - b) < e, `${a} is not ${b}`)

test('M1 missions: reach login, same stop for two faults, stop at three other stages, rescue by USB', () => {
  equal(m1.boot().stoppedAt, null)
  deepEqual(m1.boot().events.map((e) => e.stage), m1.STAGES.map((s) => s.id))
  equal(m1.boot({ disk: false }).stoppedAt, 'device')
  equal(m1.boot({ loader: false }).stoppedAt, 'device')
  notEqualTried()
  equal(m1.boot({ ram: false }).stoppedAt, 'memory')
  equal(m1.boot({ kernel: false }).stoppedAt, 'loader')
  equal(m1.boot({ root: false }).stoppedAt, 'kernel')
  equal(m1.boot({ disk: false, usb: true }).bootedFrom, 'usb')
  function notEqualTried() { assert.notDeepEqual(m1.boot({ disk: false }).tried, m1.boot({ loader: false }).tried) }
})
test('M1 USB helps a missing kernel only when it is first in the boot order; it never fixes missing RAM', () => {
  equal(m1.boot({ kernel: false, usb: true }).stoppedAt, 'loader')
  equal(m1.boot({ kernel: false, usb: true, bootOrder: ['usb', 'disk'] }).bootedFrom, 'usb')
  equal(m1.boot({ ram: false, usb: true }).stoppedAt, 'memory')
})

test('M2 mission 1: 100 is 01100100', () => {
  let bits = '00000000'
  for (const i of [1, 2, 5]) bits = m2.flip(bits, i)
  equal(bits, m2.toBits(100))
  deepEqual(m2.readByte(bits), { bits, hex: '64', unsigned: 100, signed: 100, char: 'd', grey: 'rgb(100, 100, 100)' })
})
test('M2 missions 2 and 3: signed overflow and carry-out are different', () => {
  deepEqual(m2.add(m2.toBits(127), m2.toBits(1)), { bits: '10000000', unsigned: 128, signed: -128, carryOut: false, signedOverflow: true })
  deepEqual(m2.add(m2.toBits(-1), m2.toBits(1)), { bits: '00000000', unsigned: 0, signed: 0, carryOut: true, signedOverflow: false })
})
test('M2 add agrees with plain arithmetic for all 65,536 pairs of bytes', () => {
  for (let a = 0; a < 256; a++) for (let b = 0; b < 256; b++) {
    const A = m2.toBits(a), B = m2.toBits(b), r = m2.add(A, B)
    const s = m2.signed(A) + m2.signed(B)
    if (r.unsigned !== (a + b) % 256 || r.signed !== new Int8Array([s])[0] || r.carryOut !== a + b > 255 || r.signedOverflow !== (s > 127 || s < -128)) assert.fail(`${a} + ${b}`)
  }
})
test('M2 negation, range, UTF-8', () => {
  deepEqual(m2.negate('01100100'), { inverted: '10011011', result: '10011100' })
  equal(m2.signed('10011100'), -100)
  equal(m2.negate('10000000').result, '10000000')
  deepEqual(m2.range(8), { unsigned: [0, 255], signed: [-128, 127] })
  deepEqual(m2.utf8('d'), ['01100100'])
  deepEqual(m2.utf8('é'), ['11000011', '10101001'])
})
test('M2 mission 4: 0.1 + 0.2 misses 0.3 by one step; 0.25 + 0.5 is exact', () => {
  deepEqual(m2.sumCheck(0.1, 0.2, 0.3), { sum: 0.30000000000000004, equal: false, steps: 1 })
  deepEqual(m2.sumCheck(0.25, 0.5, 0.75), { sum: 0.75, equal: true, steps: 0 })
  equal(m2.sumCheck(0.1, 0.4, 0.5).equal, true) // equal even though 0.1 and 0.4 are inexact
  equal(m2.double(0.1).exact, '0.1000000000000000055511151231257827021181583404541015625')
  equal(m2.double(0.1 + 0.2).exact, '0.3000000000000000444089209850062616169452667236328125')
  equal(m2.double(0.3).exact, '0.299999999999999988897769753748434595763683319091796875')
  equal(m2.double(-6.25).exact, '-6.25')
  equal(m2.double(100).exact, '100')
  equal(m2.double(2 ** 60).exact, String(2n ** 60n))
  equal(m2.double(0).exact, '0')
  equal(m2.double(0.1).exponent, -4)
  equal(m2.double(-6.25).sign, '1')
})
test('M2 check questions', () => {
  equal(m2.add(m2.toBits(100), m2.toBits(50)).signed, -106)
  equal(m2.signed('11111110'), -2)
  equal(m2.unsigned('11111110'), 254)
  for (const [a, b, c, e] of [[0.5, 0.125, 0.625, true], [0.1, 0.7, 0.8, false], [0.3, 0.6, 0.9, false], [0.2, 0.7, 0.9, false]]) equal(a + b === c, e, `${a}+${b}`)
})

test('M3 missions 1 and 2: half and full adder', () => {
  ok(m3.isAdder(m3.HALF_ADDER))
  ok(m3.isAdder(m3.FULL_ADDER))
  ok(!m3.isAdder({ ...m3.HALF_ADDER, outputs: { sum: 'n', carry: 'x' } }))
  ok(!m3.isAdder({ inputs: ['a', 'b'], gates: [{ id: 'x', type: 'OR', in: ['a', 'b'] }, { id: 'n', type: 'AND', in: ['a', 'b'] }], outputs: { sum: 'x', carry: 'n' } }))
})
test('M3 mission 3: chain, 3 + 1 = 100 with two carries', () => {
  const r = m3.ripple(3, 1, 3)
  deepEqual([r.bits, r.value, r.carryOut, r.carries], ['100', 4, 0, 2])
  deepEqual(r.columns.map((c) => [c.cin, c.sum, c.cout]), [[0, 0, 1], [1, 0, 1], [1, 1, 0]])
  for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) {
    const x = m3.ripple(a, b, 4)
    equal(x.value + 16 * x.carryOut, a + b)
    equal(m3.rippleFrames(a, b, 4).frames.at(-1), x.bits)
  }
  deepEqual(m3.rippleFrames(3, 1, 3), { frames: ['000', '000', '010', '000', '000', '100'], settledAt: 5 })
  equal(m3.rippleFrames(2, 1, 3).settledAt, 2) // no carry travels
  equal(m3.rippleFrames(7, 1, 4).settledAt, 7)
})
test('M3 mission 4: flip-flop keeps its bit until a rising edge', () => {
  let s = { q: 0, clk: 0 }
  s = m3.flipFlop(s, { d: 1, clk: 0 }); equal(s.q, 0)
  s = m3.flipFlop(s, { d: 1, clk: 1 }); equal(s.q, 1)
  s = m3.flipFlop(s, { d: 0, clk: 1 }); equal(s.q, 1)
  s = m3.flipFlop(s, { d: 0, clk: 0 }); equal(s.q, 1)
  s = m3.flipFlop(s, { d: 0, clk: 1 }); equal(s.q, 0)
})
test('M3 bad circuits are reported, not thrown; check questions', () => {
  equal(m3.evaluate({ inputs: ['a'], gates: [{ id: 'g', type: 'NOT', in: ['g'] }], outputs: { sum: 'g' } }, { a: 0 }).error, 'loop')
  ok(m3.evaluate({ inputs: ['a'], gates: [{ id: 'g', type: 'AND', in: ['a', null] }], outputs: { sum: 'g' } }, { a: 0 }).ok === false)
  deepEqual(m3.evaluate(m3.FULL_ADDER, { a: 1, b: 1, cin: 1 }).outputs, { sum: 1, carry: 1 })
  const r = m3.ripple(5, 3, 3)
  deepEqual([r.bits, r.carryOut], ['000', 1])
})

test('M4 mission 1: worked example trace', () => {
  const { state, trace } = m4.run(m4.load(m4.PROGRAMS.worked))
  deepEqual(trace.map((t) => [t.at, t.instruction, t.ir, t.pc, t.acc]), [[0, 'LOAD 13', 0x1d, 1, 5], [1, 'ADD 14', 0x2e, 2, 8], [2, 'STORE 15', 0x4f, 3, 8], [3, 'HALT', 0, 4, 8]])
  equal(state.mem[15], 8)
  equal(state.status, 'halted')
  let s = m4.load(m4.PROGRAMS.worked)
  s = m4.tick(s); deepEqual([s.pc, s.ir, s.acc, s.phase], [1, 0x1d, 0, 'decode'])
  s = m4.tick(s); s = m4.tick(s); deepEqual([s.pc, s.acc, s.phase], [1, 5, 'fetch'])
})
test('M4 mission 2: HALT -> JUMP 1 makes a loop; JUMP 0 loops without growing', () => {
  const stores = (cell) => m4.run(m4.load({ ...m4.PROGRAMS.worked, 3: cell }), 12).trace.filter((t) => t.instruction === 'STORE 15').map((t) => t.acc)
  deepEqual(stores('JUMP 1'), [8, 11, 14, 17])
  deepEqual(stores('JUMP 0'), [8, 8, 8])
  ok(m4.run(m4.load({ ...m4.PROGRAMS.worked, 3: 'JUMP 1' })).timedOut)
})
test('M4 mission 3: multiply by a loop that ends', () => {
  const r = m4.run(m4.load(m4.PROGRAMS.multiply))
  deepEqual([r.state.mem[12], r.trace.length, r.state.status], [12, 24, 'halted'])
  equal(m4.run(m4.load({ ...m4.PROGRAMS.multiply, 13: 6, 14: 7 })).state.mem[12], 42)
})
test('M4 mission 4: a program overwrites its own instruction', () => {
  const r = m4.run(m4.load({ ...m4.PROGRAMS.worked, 2: 'STORE 3', 13: 77, 14: 3 }), 12)
  equal(m4.decode(r.state.mem[3]).text, 'JUMP 0')
  deepEqual(r.trace.slice(0, 5).map((t) => t.instruction), ['LOAD 13', 'ADD 14', 'STORE 3', 'JUMP 0', 'LOAD 13'])
  ok(r.timedOut)
})
test('M4 errors, wrapping, check questions', () => {
  equal(m4.run(m4.load({ 0: 200 })).state.status, 'illegal instruction')
  assert.throws(() => m4.encode('ADD 16'))
  assert.throws(() => m4.encode('300'))
  equal(m4.run(m4.load({ ...m4.PROGRAMS.worked, 13: 250, 14: 10 })).state.mem[15], 4)
  let s = m4.load({ 0: 'LOAD 13', 1: 'SUB 14', 2: 'STORE 13', 3: 'HALT', 13: 9, 14: 4 })
  s = m4.tick(m4.step(s)); equal(s.pc, 2); equal(s.acc, 9)
  deepEqual(m4.run(m4.load({ ...m4.PROGRAMS.worked, 3: 'JUMP 1', 13: 10, 14: 4 }), 10).trace.filter((t) => t.instruction === 'STORE 15').map((t) => t.acc), [14, 18, 22])
  equal(m4.encode('ADD 14'), 46)
})

const cost = (p, forwarding) => { const r = m5.pipeline(p, { forwarding }); return [r.cycles, r.stalls] }
test('M5 mission 1: worked example, 20 against 8', () => {
  deepEqual(cost(m5.PROGRAMS.independent, false), [8, 0])
  equal(m5.pipeline(m5.PROGRAMS.independent).oneByOne, 20)
})
test('M5 mission 2: forwarding removes all stalls but the load-use one', () => {
  deepEqual(cost(m5.PROGRAMS.chain, false), [14, 6])
  deepEqual(cost(m5.PROGRAMS.chain, true), [9, 1])
  deepEqual(m5.pipeline(m5.PROGRAMS.chain, { forwarding: true }).grid[1], ['', 'IF', 'id*', 'ID', 'EX', 'MEM', 'WB', '', ''])
  deepEqual(m5.pipeline(m5.PROGRAMS.chain, { forwarding: true }).grid[2], ['', '', 'IF', 'if*', 'ID', 'EX', 'MEM', 'WB', ''])
})
test('M5 mission 3: safe reordering removes the last stalls', () => {
  const p = m5.PROGRAMS.twoSums
  deepEqual(cost(p, false), [19, 8])
  deepEqual(cost(p, true), [13, 2])
  const order = [0, 1, 4, 2, 3, 5, 6]
  ok(m5.safeOrder(p, order))
  deepEqual(cost(order.map((i) => p[i]), true), [11, 0])
  ok(!m5.safeOrder(p, [0, 2, 1, 3, 4, 5, 6]))
  ok(!m5.safeOrder(p, [0, 0, 1, 2, 3, 4, 5]))
})
test('M5: no stage holds two instructions in one cycle', () => {
  for (const p of Object.values(m5.PROGRAMS)) for (const forwarding of [false, true]) {
    const { grid, cycles } = m5.pipeline(p, { forwarding })
    for (let c = 0; c < cycles; c++) {
      const used = grid.map((r) => r[c].replace('*', '').toUpperCase()).filter(Boolean)
      equal(new Set(used).size, used.length)
    }
    for (const row of grid) ok(!row.slice(row.findIndex(Boolean), row.findLastIndex(Boolean) + 1).includes(''))
  }
})
test('M5 mission 4: Amdahl and CPU time', () => {
  near(m5.amdahl(0.8, 4), 2.5)
  near(m5.amdahl(0.8, 8), 10 / 3)
  near(m5.amdahl(0.8, 16), 4)
  ok(m5.amdahl(0.8, 15) < 4)
  ok(m5.amdahl(0.8, 1e6) < 5)
  near(m5.amdahlLimit(0.8), 5)
  near(m5.cpuTime({ instructions: 6e9, cpi: 2, ghz: 3 }), 4)
  near(m5.cpuTime({ instructions: 6e9, cpi: 1, ghz: 2 }), 3)
})
test('M5 check questions', () => {
  const six = Array.from({ length: 6 }, (_, i) => ({ text: '', op: 'alu', rd: `r${i}`, rs: ['r9'] }))
  deepEqual(cost(six, false), [10, 0])
  const two = m5.PROGRAMS.chain.slice(0, 2)
  deepEqual(cost(two, true), [7, 1])
  deepEqual(cost(two, false), [8, 2])
  near(m5.amdahl(0.9, 8), 4.70588, 1e-5)
  near(m5.amdahlLimit(0.9), 10)
})

const cacheRun = (pattern, cache) => { const r = m6.simulate(pattern, cache); return [r.hits, r.accesses, +m6.averageTime(r.missRate).toFixed(6)] }
const base = { size: 64, block: 16, ways: 1 }
test('M6 mission 1: worked example, 10% misses gives 11 ns', () => {
  near(m6.averageTime(0.1, 1, 100), 11)
  deepEqual(cacheRun(m6.PATTERNS.same(10), base), [9, 10, 11])
})
test('M6 mission 2: rows against columns', () => {
  deepEqual(cacheRun(m6.PATTERNS.rows(), base), [48, 64, 26])
  deepEqual(cacheRun(m6.PATTERNS.cols(), base), [0, 64, 101])
})
test('M6 mission 3: block size at a fixed 64-byte cache; a cache that holds the array', () => {
  const at = (block, p) => cacheRun(m6.PATTERNS[p](), { ...base, block })
  deepEqual([4, 16, 32, 64].map((b) => at(b, 'rows')), [[0, 64, 101], [48, 64, 26], [56, 64, 13.5], [60, 64, 7.25]])
  deepEqual([4, 16, 32, 64].map((b) => at(b, 'cols')), [[0, 64, 101], [0, 64, 101], [0, 64, 101], [32, 64, 51]])
  deepEqual(cacheRun(m6.PATTERNS.cols(), { ...base, size: 256 }), [48, 64, 26])
  deepEqual(cacheRun(m6.PATTERNS.cols(), { ...base, size: 128 }), [0, 64, 101])
  deepEqual(cacheRun(m6.PATTERNS.cols(), { size: 128, block: 16, ways: 8 }), [48, 64, 26])
})
test('M6 mission 4: two arrays fighting for the same lines', () => {
  deepEqual(cacheRun(m6.PATTERNS.pair(), base), [0, 16, 101])
  deepEqual(cacheRun(m6.PATTERNS.pair(), { ...base, ways: 2 }), [12, 16, 26])
})
test('M6 address split, bad geometry, check questions', () => {
  deepEqual(m6.locate(100, base), { blockNumber: 6, offset: 4, set: 2, tag: 1 })
  assert.throws(() => m6.geometry({ size: 64, block: 24 }))
  near(m6.averageTime(0.05, 2, 80), 6)
  const eights = Array.from({ length: 64 }, (_, i) => i * 8)
  equal(m6.simulate(eights, { size: 64, block: 32, ways: 1 }).hitRate, 0.75)
  deepEqual(cacheRun(m6.PATTERNS.cols(), { ...base, ways: 4 }), [0, 64, 101])
})

const cpu = (device, method) => m7.request(m7.DEVICES[device], method).cpu
test('M7 mission 1: one key press', () => {
  deepEqual(['polling', 'interrupts', 'dma'].map((m) => cpu('key', m)), [100_000_100, 5_100, 7_000])
})
test('M7 mission 2: one disk block', () => {
  deepEqual(['polling', 'interrupts', 'dma'].map((m) => cpu('disk', m)), [8_102_400, 107_400, 7_000])
  equal(m7.request(m7.DEVICES.disk, 'polling').wasted, 8_000_000)
  equal(m7.request(m7.DEVICES.disk, 'dma').elapsed, 8_017_240)
})
test('M7 mission 3: DMA pays off from 21 words', () => {
  equal(m7.dmaBreakEven(), 21)
  const c = (words, m) => m7.request({ wait: 8_000_000, words }, m).cpu
  equal(c(20, 'dma'), c(20, 'interrupts'))
  ok(c(21, 'dma') < c(21, 'interrupts') && c(19, 'dma') > c(19, 'interrupts'))
})
test('M7 mission 4: a very fast device, where polling wins', () => {
  deepEqual(Object.keys(m7.METHODS).map((m) => [cpu('fast', m), m7.request(m7.DEVICES.fast, m).elapsed]), [[13_000, 13_000], [15_000, 18_000], [7_000, 11_000], [6_000, 6_000]])
})
test('M7 bars: CPU does one thing at a time, and totals add up', () => {
  for (const d of Object.values(m7.DEVICES)) for (const m of Object.keys(m7.METHODS)) {
    const r = m7.request(d, m)
    const bars = r.bars.filter((b) => b.lane === 'cpu').sort((a, b) => a.start - b.start)
    let t = 0
    for (const b of bars) { equal(b.start, t); t = b.end }
    equal(t, r.elapsed)
    equal(r.cpu + r.free, r.elapsed)
  }
})
test('M7 timed polling, interrupt flood, check questions', () => {
  deepEqual(m7.timedPolling({ perSecond: 1000, costEach: 1000 }), { cpuShare: 0.001, worstDelay: 1_000_000 })
  equal(m7.interruptLoad(200_000), 1)
  equal(m7.interruptLoad(100_000), 0.5)
  const quick = { wait: 1_000, words: 1 }
  deepEqual([m7.request(quick, 'polling').cpu, m7.request(quick, 'interrupts').cpu], [1_100, 5_100])
  const small = { wait: 8_000_000, words: 10 }
  deepEqual([m7.request(small, 'interrupts').cpu, m7.request(small, 'dma').cpu], [6_000, 7_000])
})
