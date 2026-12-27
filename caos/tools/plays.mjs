// Scripted play-throughs, one file per unit. Run:
// node ~/.claude/skills/lesson/scripts/cdp-check.mjs http://127.0.0.1:5176 <outDir> tools/plays.mjs
import a from './plays-u1.mjs';
import b from './plays-u2.mjs';
import c from './plays-u3.mjs';
import d from './plays-u4.mjs';
import e from './plays-u5.mjs';
export default { ...a, ...b, ...c, ...d, ...e };
