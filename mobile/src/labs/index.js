// Lazy lab registry: a lab's code (and three.js, for the one 3D lab) loads only when its Try-it stage opens.
const REGISTRY = {
  apkAnalyzer: () => import('./apkAnalyzer.js'),
  nullSafety: () => import('./nullSafety.js'),
  layoutFit: () => import('./layoutFit.js'),
  recycleList: () => import('./recycleList.js'),
  stateBasket: () => import('./stateBasket.js'),
  lifecycleLab: () => import('./lifecycleLab.js'),
  backStack: () => import('./backStack.js'),
  vmLab: () => import('./vmLab.js'),
  roomLab: () => import('./roomLab.js'),
  mainThread: () => import('./mainThread.js'),
  networkLab: () => import('./networkLab.js'),
  sensorLab: () => import('./sensorLab.js'),
  workLab: () => import('./workLab.js'),
  releaseLab: () => import('./releaseLab.js'),
};
export function loadLab(name) {
  const f = REGISTRY[name];
  if (!f) return Promise.reject(new Error(`Unknown lab “${name}”`));
  return f();
}
