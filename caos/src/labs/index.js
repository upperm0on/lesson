// Lazy lab registry: a lab's code loads only when its Try-it stage opens. One file per module.
const REGISTRY = {
  boot: () => import('./bootLab.js'),
  bits: () => import('./bitsLab.js'),
  gates: () => import('./gatesLab.js'),
  cpu: () => import('./cpuLab.js'),
  pipeline: () => import('./pipelineLab.js'),
  cache: () => import('./cacheLab.js'),
  io: () => import('./ioLab.js'),
  processes: () => import('./processesLab.js'),
  scheduling: () => import('./schedulingLab.js'),
  sync: () => import('./syncLab.js'),
  deadlock: () => import('./deadlockLab.js'),
  paging: () => import('./pagingLab.js'),
  disks: () => import('./disksLab.js'),
  protection: () => import('./protectionLab.js'),
};
export function loadLab(name) {
  const f = REGISTRY[name];
  if (!f) return Promise.reject(new Error(`Unknown lab “${name}”`));
  return f();
}
