// M2: fixed-width integers and IEEE 754 doubles. Pure functions, no DOM.
export const toBits = (n, width = 8) => {
  const m = 1n << BigInt(width)
  return (((BigInt(n) % m) + m) % m).toString(2).padStart(width, '0')
}
export const unsigned = (bits) => Number(BigInt('0b' + bits))
export const signed = (bits) => unsigned(bits) - (bits[0] === '1' ? 2 ** bits.length : 0)
export const hex = (bits) => BigInt('0b' + bits).toString(16).toUpperCase().padStart(Math.ceil(bits.length / 4), '0')
export const flip = (bits, i) => bits.slice(0, i) + (bits[i] === '1' ? '0' : '1') + bits.slice(i + 1)
export const negate = (bits) => {
  const inverted = [...bits].map((b) => (b === '1' ? '0' : '1')).join('')
  return { inverted, result: toBits(unsigned(inverted) + 1, bits.length) }
}

/** One byte read four ways. char is null outside printable ASCII. */
export function readByte(bits) {
  const u = unsigned(bits)
  return { bits, hex: hex(bits), unsigned: u, signed: signed(bits), char: u >= 32 && u <= 126 ? String.fromCharCode(u) : null, grey: `rgb(${u}, ${u}, ${u})` }
}

/** Add two equal-width bit strings, keeping only that width. */
export function add(a, b) {
  if (a.length !== b.length) throw new Error('widths differ')
  const width = a.length
  const total = unsigned(a) + unsigned(b)
  const bits = toBits(total, width)
  return {
    bits,
    unsigned: unsigned(bits),
    signed: signed(bits),
    carryOut: total >= 2 ** width, // the UNSIGNED answer did not fit
    signedOverflow: a[0] === b[0] && bits[0] !== a[0], // the SIGNED answer did not fit
  }
}

export const range = (width) => ({ unsigned: [0, 2 ** width - 1], signed: [-(2 ** (width - 1)), 2 ** (width - 1) - 1] })
export const utf8 = (text) => [...new TextEncoder().encode(text)].map((n) => toBits(n, 8))

/** Fields and exact decimal value of a finite double. */
export function double(x) {
  const v = new DataView(new ArrayBuffer(8))
  v.setFloat64(0, x)
  const bits = v.getBigUint64(0).toString(2).padStart(64, '0')
  const field = parseInt(bits.slice(1, 12), 2)
  if (field === 2047) throw new Error('not a finite number')
  const fraction = bits.slice(12)
  const significand = BigInt('0b' + fraction) + (field ? 1n << 52n : 0n)
  const exponent = (field || 1) - 1023 // of the leading bit
  const shift = exponent - 52
  let exact
  if (shift >= 0) exact = (significand << BigInt(shift)).toString()
  else {
    const digits = (significand * 5n ** BigInt(-shift)).toString().padStart(-shift + 1, '0')
    exact = `${digits.slice(0, shift)}.${digits.slice(shift)}`.replace(/\.?0+$/, '')
  }
  return { bits, sign: bits[0], exponentField: bits.slice(1, 12), exponent, fraction, exact: (bits[0] === '1' ? '-' : '') + exact }
}

/** Compare a + b with c as doubles, and count the representable steps between them (positive values). */
export function sumCheck(a, b, c) {
  const n = (x) => BigInt('0b' + double(x).bits)
  const sum = a + b
  const d = n(sum) - n(c)
  return { sum, equal: sum === c, steps: Number(d < 0n ? -d : d) }
}
