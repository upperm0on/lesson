import { CONFIG } from '../config.js';

const REV = 2;   // 2: a Code it beat was added before Check, so saved beat numbers from there on moved up by one
const blank = () => ({ rev: REV, theme: 'auto', words: 'both', progress: {}, proposal: {}, apiKey: '', last: null });
const listeners = new Set();

function load() {
  try {
    const raw = localStorage.getItem(CONFIG.storageKey);
    if (!raw) return blank();
    const old = JSON.parse(raw);
    if (!old.rev) {
      const shift = (i) => (i >= 3 ? i + 1 : i);
      Object.values(old.progress || {}).forEach((p) => { p.stage = shift(p.stage || 0); p.visited = (p.visited || []).map(shift); });
    }
    return { ...blank(), ...old, rev: REV };
  } catch { return blank(); }
}
let state = load();
function persist() { try { localStorage.setItem(CONFIG.storageKey, JSON.stringify(state)); } catch { /* private mode */ } }

const blankMod = () => ({ stage: 0, visited: [], labDone: false, codeDone: false, code: {}, quiz: {} });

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

/** 0..1 completion for one module: beats seen 30%, lab 20%, program 25%, quiz 25%. */
export function moduleScore(mod) {
  const p = store.mod(mod.id);
  const stages = new Set(p.visited).size / CONFIG.stages.length;
  const correct = mod.check.filter((q, i) => p.quiz[i] === q.answer).length / mod.check.length;
  return Math.min(1, stages * 0.3 + (p.labDone ? 0.2 : 0) + (p.codeDone ? 0.25 : 0) + correct * 0.25);
}
