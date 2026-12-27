// EVERY FIGURE in the course. Photos (credited, assets/img/) are in photos.js; drawings are listed per unit.
import { PHOTOS } from './photos.js';
import { FIGS as F1 } from './figs-u1.js';
import { FIGS as F2 } from './figs-u2.js';
import { FIGS as F3 } from './figs-u3.js';
import { FIGS as F4 } from './figs-u4.js';
import { FIGS as F5 } from './figs-u5.js';

export const FIGURES = { ...PHOTOS, ...F1, ...F2, ...F3, ...F4, ...F5 };
