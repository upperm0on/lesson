import { CONFIG } from '../config.js';

const blank = () => ({ theme: 'auto', words: 'both', progress: {}, proposal: {}, apiKey: '', last: null, lang: null });
const listeners = new Set();

function load() {
  try {
    const raw = localStorage.getItem(CONFIG.storageKey);
    return raw ? { ...blank(), ...JSON.parse(raw) } : blank();
  } catch { return blank(); }
}
let state = load();
function persist() { try { localStorage.setItem(CONFIG.storageKey, JSON.stringify(state)); } catch { /* private mode */ } }

const blankMod = () => ({ stage: 0, visited: [], labDone: false, quiz: {} });

export const store = {
  get: () => state,
  set(patch) {
    const next = typeof patch === 'function' ? patch(state) : patch;
    state = { ...state, ...next };
    persist();
    listeners.forEach((l) => l(state));
  },
  sub(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  mod: (id) => ({ ...blankMod(), ...(state.progress[id] || {}) }),
  updateMod(id, patch) {
    const cur = store.mod(id);
    store.set((s) => ({ progress: { ...s.progress, [id]: { ...cur, ...(typeof patch === 'function' ? patch(cur) : patch) } } }));
  },
  saveProposal(field, value) { store.set((s) => ({ proposal: { ...s.proposal, [field]: value } })); },
  reset() { state = blank(); persist(); listeners.forEach((l) => l(state)); },
};

/** 0..1 completion for one module: stages seen 40%, lab 30%, quiz 30%. */
export function moduleScore(mod) {
  const p = store.mod(mod.id);
  const stages = new Set(p.visited).size / CONFIG.stages.length;
  const correct = mod.check.filter((q, i) => p.quiz[i] === q.answer).length / mod.check.length;
  return Math.min(1, stages * 0.4 + (p.labDone ? 0.3 : 0) + correct * 0.3);
}
