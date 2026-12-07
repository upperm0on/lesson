// Every hand-drawn illustration, by name. Figures in src/data/figures.js point here with { kind: 'svg', draw: '<name>' }.
// u1: modules 1–4 · u2: modules 5–7 · u3: modules 8–11 · u4: modules 12–14
import * as u1 from './u1.js';
import * as u2 from './u2.js';
import * as u3 from './u3.js';
import * as u4 from './u4.js';
import * as screens from './screens.js';

export const DRAWINGS = { ...u1, ...u2, ...u3, ...u4, ...screens };
