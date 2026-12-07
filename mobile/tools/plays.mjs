// Scripted play-throughs for ~/.claude/skills/lesson/scripts/cdp-check.mjs — each drives one lab to its goal.
// Run: node ~/.claude/skills/lesson/scripts/cdp-check.mjs http://127.0.0.1:5175 <outDir> tools/plays.mjs
// (CDP_PORT=<port> when several checks run at once.) Labs 1–5, 7–10 and 11–14 keep their plays in plays-a/b/c.mjs.
import A from './plays-a.mjs';
import B from './plays-b.mjs';
import C from './plays-c.mjs';

export default {
  ...A,
  lifecycle: async (d, { click, sleep }) => {
    for (const a of ['launch', 'type', 'rotate', 'home', 'back_to_app', 'call', 'end_call']) { await click(`[data-act="${a}"]`); await sleep(500); }
    await click('#save'); await sleep(200);
    for (const a of ['type', 'rotate']) { await click(`[data-act="${a}"]`); await sleep(600); }
  },
  ...B,
  ...C,
};
