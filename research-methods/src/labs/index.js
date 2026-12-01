// Lazy lab registry: 3D code loads only when a Play stage opens.
const REGISTRY = {
  threeDoors: () => import('./threeDoors.js'),
  trustTest: () => import('./trustTest.js'),
  sampling: () => import('./sampling.js'),
  referenceBuilder: () => import('./referenceBuilder.js'),
  questionFunnel: () => import('./questionFunnel.js'),
  citationGraph: () => import('./citationGraph.js'),
  methodSpace: () => import('./methodSpace.js'),
  benchmarkLab: () => import('./benchmarkLab.js'),
  galton: () => import('./galton.js'),
  dartboard: () => import('./dartboard.js'),
  affinity: () => import('./affinity.js'),
  reproTower: () => import('./reproTower.js'),
  paperShape: () => import('./paperShape.js'),
};
export function loadLab(name) {
  const f = REGISTRY[name];
  if (!f) return Promise.reject(new Error(`Unknown lab “${name}”`));
  return f();
}
