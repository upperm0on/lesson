// Lazy lab registry: a lab's code (and three.js, for the two 3D labs) loads only when its Try-it stage opens.
const REGISTRY = {
  tillRush: () => import('./tillRush.js'),
  etlTables: () => import('./etlTables.js'),
  starBuild: () => import('./starBuild.js'),
  olapCube: () => import('./olapCube.js'),
  columnStore: () => import('./columnStore.js'),
  medallion: () => import('./medallion.js'),
  preprocess: () => import('./preprocess.js'),
  apriori: () => import('./apriori.js'),
  decisionTree: () => import('./decisionTree.js'),
  confusion: () => import('./confusion.js'),
  clustering: () => import('./clustering.js'),
  outliers: () => import('./outliers.js'),
  anonymity: () => import('./anonymity.js'),
};
export function loadLab(name) {
  const f = REGISTRY[name];
  if (!f) return Promise.reject(new Error(`Unknown lab “${name}”`));
  return f();
}
