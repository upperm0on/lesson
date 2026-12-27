// M1: boot sequence of a simplified UEFI PC running Linux. Pure functions, no DOM.
export const STAGES = [
  { id: 'power', label: 'Power on', runs: 'nothing yet: the hardware releases the processor from reset' },
  { id: 'memory', label: 'Firmware prepares the RAM', runs: 'firmware, from a flash chip on the motherboard' },
  { id: 'device', label: 'Firmware looks for something to boot', runs: 'firmware, now using RAM' },
  { id: 'loader', label: 'Bootloader loads the kernel', runs: 'bootloader' },
  { id: 'kernel', label: 'Kernel starts and mounts the root filesystem', runs: 'kernel' },
  { id: 'login', label: 'Services start and the login screen appears', runs: 'operating system' },
]

export const DEFAULTS = Object.freeze({
  ram: true, // a working memory module is fitted
  disk: true, // the internal disk is connected
  loader: true, // the disk holds a bootloader
  kernel: true, // the disk holds the kernel file the bootloader asks for
  root: true, // the disk holds a root filesystem the kernel can mount
  usb: false, // a bootable, complete USB stick is plugged in
  bootOrder: Object.freeze(['disk', 'usb']),
})

/** Run one boot. stoppedAt is null when the login screen is reached. */
export function boot(changes = {}) {
  const c = { ...DEFAULTS, ...changes }
  const events = []
  const ok = (stage, note) => events.push({ stage, ok: true, note })
  const stop = (stage, code, screen) => {
    events.push({ stage, ok: false, note: screen })
    return { events, stoppedAt: stage, code, screen, bootedFrom: null }
  }

  ok('power', 'The processor starts running firmware.')
  if (!c.ram) return stop('memory', 'no-ram', 'Black screen. Many PCs beep or blink a light in a pattern; the pattern depends on the maker.')
  ok('memory', 'RAM is ready.')

  const tried = []
  let source = null
  for (const d of c.bootOrder) {
    if (d === 'disk') {
      if (!c.disk) tried.push('disk: not found')
      else if (!c.loader) tried.push('disk: found, but no bootloader on it')
      else source = 'disk'
    } else if (d === 'usb') {
      if (c.usb) source = 'usb'
      else tried.push('usb: nothing plugged in')
    }
    if (source) break
  }
  if (!source) {
    return { ...stop('device', 'nothing-bootable', 'The firmware is alive and reports that it found nothing to boot (the wording depends on the maker).'), tried }
  }
  ok('device', `Bootloader found on the ${source}.`)

  // The USB stick is a complete system of its own, so disk faults no longer matter.
  if (source === 'disk' && !c.kernel) return { ...stop('loader', 'no-kernel', 'The bootloader is running, but it cannot find the kernel file. It shows an error or a prompt.'), tried }
  ok('loader', 'Kernel copied into RAM and started.')
  if (source === 'disk' && !c.root) return { ...stop('kernel', 'no-root', 'The kernel is running, but cannot mount the root filesystem. It panics or drops to an emergency shell.'), tried }
  ok('kernel', 'Root filesystem mounted.')
  ok('login', 'Login screen.')
  return { events, stoppedAt: null, code: 'login', screen: 'Login screen', bootedFrom: source, tried }
}
