# Lab build brief (for the agents implementing labs)

Course: /home/barimah/ects/lesson/mobile (static site, vanilla ES modules, no build step). Read before writing:
- `src/labs/lifecycleLab.js` — **the reference lab**. Copy its structure: a pure, exported model (testable in Node) + `mount({ canvas, controls }, ctx)`; `codeLabLayout(canvas)` → code column (two-language code via `setCode(el, { kotlin, java }, { compact: true })`, plus optional `.log` div) and an SVG stage (`createSvgStage(L.stage, …)`) with a drawn phone (`phone(S, …)`); missions via `missionList` from `core/chart2d.js`; `ctx.complete(msg)` when all missions are done; a `.readout` that explains *why* after each action.
- `src/core/phone2d.js` (phone frame + tiny UI kit: text, rect, button, field, dialog, snack, setLandscape), `src/ui/code.js` (snippet format: `>> ` highlights a line, `!! ` marks an error line; `{ any, label }` for a file that is the same in both languages), `src/core/stage2d.js`, `src/core/chart2d.js` (axes, missionList, svgTable), `src/core/stage3d.js` (3D only).
- The module's data and text: `src/data/u1.js` … `u4.js` (each module's `lab` object holds component, intro, task, goal, data; the Name-it code shows the canonical code — keep lab code consistent with it). `PLAN.md` row for the module says what the student changes → notices.
- Reusable control CSS classes: `.missions .toggle-row .chip-opt[aria-pressed] .btn.chip .slider .stats/.stat .readout .fb.ok/.no .mini .log` (see `styles/main.css`).

Rules:
- Colours only via tokens (`S.color('accent')`, CSS `var(--token)`); never hex. Names in `src/config.js` tokens.
- The behaviour shown must be **what real Android does** (callback order, error messages, sizes). Use the exact error strings given in the module data.
- Show only the controls for the current step when it helps; disable buttons that make no sense in the current state; missions idempotent; feedback says *why*.
- Code panel: show Kotlin and Java versions of the relevant code, highlighting (`>> `) the line the current setting changes, and `!! ` for the line that fails.
- Every lab must be reachable to its goal by a scripted play-through. Use stable selectors (`data-*` attributes / ids) for controls.
- Do not edit shared files (anything outside your own lab files and your own plays file). If you truly need an engine/CSS change, make it as small inline styles inside your lab, and list the wish in your report.
- Simulate pure logic in Node where there is any (`node -e "import('./src/labs/x.js')"` will fail because labs import DOM helpers; extract the pure function into a scratch .mjs with sed/cat or keep the model in a separate exported function that only uses plain JS and test it by copying).

Verify in a real browser:
1. `python3 -m http.server <your port> --bind 127.0.0.1 --directory /home/barimah/ects/lesson/mobile` in the background.
2. Write your play-throughs in your own file `tools/plays-<letter>.mjs` (same format as `tools/plays.mjs`: `export default { '<moduleId>': async (data, { click, input, ev, sleep, done }) => {...} }`).
3. `node ~/.claude/skills/lesson/scripts/cdp-check.mjs http://127.0.0.1:<port> /tmp/claude-1000/labs-<letter> tools/plays-<letter>.mjs <moduleId,moduleId,…>` — it reports goal reached and console errors and saves screenshots (`*-play.png` etc.). Read the play screenshots with the Read tool and fix anything cut off, overlapping, unreadable or meaningless. Labs are seen at ~1440×900 desktop (canvas ≈ 760×640 px split in code | stage).
4. Kill your server when done.

Report: per lab, what the student can change and notice, the missions, the selectors your play uses, checker result (goal reached? errors?), and any shared-file wishes.
