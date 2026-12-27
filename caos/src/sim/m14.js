// Module 14: permission bits, and VMs beside containers. Pure functions, no DOM.

/** 'rwxr-x---' -> '750'. Only plain r, w, x and - (no setuid, setgid or sticky). */
export function toOctal(text) {
  if (!/^([r-][w-][x-]){3}$/.test(text)) throw new Error(`not a permission string: ${text}`);
  return text.match(/.../g).map((g) => [...g].reduce((n, c, i) => n + (c === '-' ? 0 : 4 >> i), 0)).join('');
}

export function toText(octal) {
  if (!/^[0-7]{3}$/.test(octal)) throw new Error(`not three octal digits: ${octal}`);
  return [...octal].map((d) => [...'rwx'].map((c, i) => (d & (4 >> i) ? c : '-')).join('')).join('');
}

/** Exactly one group of three is used: owner if you own it, else group if you are in it, else others. */
export function whichClass(file, user) {
  if (user.name === file.owner) return 'owner';
  return user.groups.includes(file.group) ? 'group' : 'others';
}

/** op: 'r' | 'w' | 'x'. On a directory x means "may pass through it". */
export function mayAccess(file, user, op) {
  const bits = file.mode.split('').map(Number);
  const mask = { r: 4, w: 2, x: 1 }[op];
  if (user.name === 'root') {
    const allowed = op !== 'x' || !!file.isDirectory || bits.some((b) => b & 1);
    return { allowed, used: 'root' };
  }
  const used = whichClass(file, user);
  return { allowed: !!(bits[{ owner: 0, group: 1, others: 2 }[used]] & mask), used };
}

export const WORKED_FILE = { name: 'report.sh', owner: 'ama', group: 'src', mode: '750' };
export const USERS = [
  { name: 'ama', groups: ['ama', 'src'] },
  { name: 'kofi', groups: ['kofi', 'src'] },
  { name: 'esi', groups: ['esi'] },
  { name: 'root', groups: ['root'] },
];

/**
 * Sizes in MiB. guest: memory given to each VM for its own kernel and system services.
 * 1024 is the minimum RAM Ubuntu states for its server cloud image. app, box and system are lab choices.
 */
export const HOST = { ram: 16384, system: 1024, guest: 1024, app: 256, box: 10 };

/** groups: how many apps sit in each VM. kind 'containers' puts every app on the host kernel. */
export function packing(kind, apps, { perVm = 1, ...sizes } = {}) {
  const h = { ...HOST, ...sizes };
  const available = h.ram - h.system;
  if (kind === 'containers') {
    const used = apps * (h.app + h.box);
    return { kernels: 1, vms: 0, used, available, fits: used <= available, layout: [Array.from({ length: apps }, (_, i) => i + 1)] };
  }
  const n = kind === 'vms' ? 1 : perVm;
  const extra = kind === 'vms' ? 0 : h.box; // a VM running one app needs no container
  const layout = [];
  for (let i = 1; i <= apps; i += n) layout.push(Array.from({ length: Math.min(n, apps - i + 1) }, (_, k) => i + k));
  const used = layout.length * h.guest + apps * (h.app + extra);
  return { kernels: 1 + layout.length, vms: layout.length, used, available, fits: used <= available, layout };
}

export function mostThatFit(kind, options) {
  let n = 0;
  while (packing(kind, n + 1, options).fits) n += 1;
  return n;
}

/**
 * what: 'app' (one app stops), 'guest-kernel' (the kernel inside the VM holding `app`), 'host-kernel'.
 * Returns the apps lost. With containers on the host there is no guest kernel.
 */
export function crash(kind, apps, what, { app = 1, perVm = 1 } = {}) {
  const { layout } = packing(kind, apps, { perVm });
  if (app < 1 || app > apps) throw new Error('no such app');
  if (what === 'app') return [app];
  if (what === 'host-kernel') return layout.flat();
  if (what === 'guest-kernel') return kind === 'containers' ? null : layout.find((vm) => vm.includes(app));
  throw new Error(`unknown crash ${what}`);
}
