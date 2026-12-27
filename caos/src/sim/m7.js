// M7: CPU time spent on one input request. All times in nanoseconds. Pure functions, no DOM.
// Two separate choices: how the CPU learns the device is ready (notify), and who moves the data (move).
export const COSTS = Object.freeze({
  interrupt: 5000, // enter the handler, leave it, and switch programs, in total
  copyWord: 100, // the CPU moves one 4-byte word itself
  dmaSetup: 2000, // tell the DMA engine where, how much, which way
  dmaWord: 10, // the DMA engine moves one word, without the CPU
})
export const METHODS = Object.freeze({
  polling: { notify: 'poll', move: 'cpu' },
  interrupts: { notify: 'interrupt', move: 'cpu' },
  dma: { notify: 'interrupt', move: 'dma' },
  dmaPolling: { notify: 'poll', move: 'dma' },
})
export const DEVICES = Object.freeze({
  key: { label: 'One key press', wait: 100_000_000, words: 1 }, // next key arrives after 100 ms
  disk: { label: 'Hard disk block, 4 KB', wait: 8_000_000, words: 1024 }, // 8 ms
  fast: { label: 'Very fast device, 400 bytes', wait: 3_000, words: 100 }, // 3 us
})

/** Timeline and totals for one request. */
export function request(device, method, costs = COSTS) {
  const { notify, move } = typeof method === 'string' ? METHODS[method] : method
  const bars = []
  const bar = (lane, kind, start, length) => { if (length > 0) bars.push({ lane, kind, start, end: start + length }); return start + length }
  let t = 0
  if (move === 'dma') t = bar('cpu', 'setup', t, costs.dmaSetup)
  const waitStart = t
  t = bar('device', 'working', t, device.wait)
  if (move === 'dma') t = bar('dma', 'moving data', t, device.words * costs.dmaWord)
  if (notify === 'poll') bar('cpu', 'asking', waitStart, t - waitStart)
  else {
    bar('cpu', 'other programs', waitStart, t - waitStart)
    t = bar('cpu', 'interrupt', t, costs.interrupt)
  }
  if (move === 'cpu') t = bar('cpu', 'copying', t, device.words * costs.copyWord)
  const sum = (f) => bars.filter((b) => b.lane === 'cpu' && f(b)).reduce((s, b) => s + b.end - b.start, 0)
  const cpu = sum((b) => b.kind !== 'other programs')
  return { bars, elapsed: t, cpu, wasted: sum((b) => b.kind === 'asking'), free: t - cpu, cpuShare: cpu / t }
}

/** Checking on a timer rather than non-stop. */
export const timedPolling = ({ perSecond, costEach }) => ({ cpuShare: (perSecond * costEach) / 1e9, worstDelay: 1e9 / perSecond })

/** Share of one CPU taken by handling events one interrupt each; 1 means no time is left for programs. */
export const interruptLoad = (perSecond, costs = COSTS) => Math.min(1, (perSecond * costs.interrupt) / 1e9)

/** Smallest transfer, in words, for which DMA costs the CPU less than copying. */
export const dmaBreakEven = (costs = COSTS) => Math.floor(costs.dmaSetup / costs.copyWord) + 1

export const KEY_PATH = [
  { where: 'keyboard', what: 'The switch closes and the keyboard notes which key it was.' },
  { where: 'hardware', what: 'The key code reaches the USB controller, which checks the keyboard on a schedule by itself.' },
  { where: 'hardware', what: 'The controller raises an interrupt.' },
  { where: 'kernel', what: 'The CPU pauses the running program, saves its place, and enters the kernel.' },
  { where: 'kernel', what: 'The keyboard driver turns the code into a key event and wakes the program waiting for it.' },
  { where: 'program', what: 'The program receives the key from its read request and decides what to draw.' },
  { where: 'kernel', what: 'The program asks the system to show the letter.' },
  { where: 'screen', what: 'The letter appears.' },
]
