// Lazy lab registry: 3D code loads only when a Play stage opens.
const REGISTRY = {
  twoHouses: () => import('./twoHouses.js'),
  etlPipeline: () => import('./etlPipeline.js'),
  starSchema: () => import('./starSchema.js'),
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
