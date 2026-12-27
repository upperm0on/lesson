# Build brief: one unit per agent

The user's rule: **teaching comes first.** You are a teacher who writes the lesson, then builds the lab that practises it. A student with no electronics and basic programming must understand the idea from "Learn it" alone.

## Read first
- `PLAN.md` (goals, hooks, teaching steps, worked examples) and your modules' sections of `tools/FACTS-1-7.md` or `tools/FACTS-8-14.md`. **Where FACTS corrects PLAN, FACTS wins.** Never state something FACTS contradicts.
- `src/views/lesson.js` (how content is rendered), `src/figures/kit.js`, `src/ui/figure.js`, `src/ui/code.js`, `src/core/stage2d.js`, `src/core/chart2d.js`, `styles/main.css`.
- A finished unit from another course for quality and lab structure: `../mobile/src/data/u2.js`, `../mobile/src/labs/recycleList.js`, `../mobile/src/figures/u2.js`. (Its opening section used an older format; use the one below.)

## Files you own (N = your unit). Edit nothing else.
| File | Holds |
|---|---|
| `src/data/uN.js` | `export const UN = [ module, … ]` |
| `src/data/figs-uN.js` | `export const FIGS = { 'fig-id': { kind:'svg', draw:'fnName', args?, alt, caption }, … }` |
| `src/figures/uN.js` | the drawing functions (names unique: prefix with the module id, e.g. `cacheWalk`) |
| `src/labs/<moduleId>Lab.js` | one per module (names are fixed in `src/labs/index.js`) |
| `tools/plays-uN.mjs` | scripted play-through per module |

Photos are already in `src/data/photos.js`: use them by id, and open each image you use. `src/sim/mK.js` holds tested pure simulation functions: import them, do not rewrite them. If one is wrong or lacks something, put a helper in your lab file and report it. `src/data/sources.js` has the bibliography; `tools/SYLLABI.md` maps modules to source ids.
Other agents are editing their own units at the same time. Run `node --check` on every file you save so you never break the shared page; if another unit's file is briefly broken, wait a minute and retry. Never commit, push or touch git.

## Module format
```js
{
  id, part: 'uN', minutes, title, short /* one sentence for the card */,
  bigIdea /* the one idea, one sentence, ==key words== marked */,
  teach: {
    recall,              // one sentence linking to the previous module (omit in module 1)
    hook: { q, story, fig },            // a question they cannot answer yet; story = string or array of paragraphs; a real photo if there is one
    steps: [ { h, t, fig, ask: { q, a } } ×3 ],  // t = string or array of paragraphs / { t, fig?, code? }
    worked: { title, problem, fig?, steps: [ { do, why } ×4–7 ], answer },
    remember,
  },
  lab: { component: '<moduleId>', medium: '2d' | '3d', title, intro, task, goal, data },
  name: { misconception: { think, fact }, terms: [ { term, kid, pro } ×5–9 ], body: [ { t, fig?, code? } ×3–4 ], takeaway },
  check: [ { q, fig?, options: [4], answer, why, back } ×3 ],   // back = 1|2|3|'worked': the teaching step that explains it
  sources: [ids], live: { query, label },
  proposal: { field: '<moduleId>', prompt },   // this module's piece of the mini computer simulator, with a concrete test to pass
}
```
Module ids in order: boot, bits, gates | cpu, pipeline | cache, io | processes, scheduling, sync, deadlock | paging, disks, protection.
Code snippets: `{ any: 'code', label: 'Python' }` (or 'C', 'Assembly', 'Shell'); start a line with `>> ` to highlight it and `!! ` to mark an error.

## Teaching standard
- **Hook:** a familiar scene (Ghanaian places, cedis, MoMo, trotros where they fit naturally) and a real question. The steps must answer it, and say so.
- **Steps:** each step is one idea and builds on the last. 2–3 short paragraphs (roughly 80–150 words) that *explain why*, not just state. Everyday words first; introduce a technical term in **bold** only after its idea is clear, and use it from then on. Every step has its own figure, showing exactly what the text says. `ask` is a question whose answer needs the step just taught, answered with reasoning.
- **Worked example:** real numbers, solved slowly. `do` is the line a teacher writes on the board; `why` is what they say while writing it. No skipped arithmetic.
- **Analogies** must map part by part to the real thing; say where they stop being true if that would mislead.
- **Style:** short plain sentences. No "Imagine…" openings on every module, no recurring character, no hype, no em dashes, no "not just X but Y". British spelling. Vary people and settings.
- **Check:** new cases or predictions, not recall; four plausible options; vary the position of the right answer; `why` explains the reasoning, including why the tempting option is wrong.

## Figures
- At least 7 per module: hook, each step, and most Name-it paragraphs. Real photo first; draw what a photo cannot show.
- Drawings use `kit.js` with token colours only (names in `src/config.js`), few words, text ≥ 12 px. Step and Name-it figures: about 640 wide, 200–340 high. A narrow figure (viewBox ≤ 400) is shown at 380 px.
- `alt` says what is shown; `caption` says what it proves. Review them at `http://127.0.0.1:5176/tools/gallery.html?only=<id prefix>` in a headless screenshot, and look at it.

## Labs
- `export function mount({ canvas, controls }, ctx)` returns the stage (see the /lesson contract in `~/.claude/skills/lesson/SKILL.md`, step 7).
- **Start from the worked example, already on screen, with the same numbers.** The student then changes one thing at a time.
- 3–4 missions with `missionList`, taken from the FACTS lab spec, unlocking one at a time, showing only the controls each one needs. Before a surprising result, ask for a prediction when it fits. After each action a `.readout` says *why* it happened. `ctx.complete(msg)` when all are done. Missions are idempotent, and a reset button exists.
- The canvas is about 610×640 px on a 1400 px window, so use the space and keep text ≥ 12 px on screen. Colours via tokens only. `lab.intro` says in a sentence or two what to change and what to notice. Say plainly what the model simplifies.
- Stable `id`/`data-*` selectors on all controls. Buttons disabled while animating. Works with the keyboard and with reduced motion. Dispose cleanly.

## Verify (required)
The server is already running at http://127.0.0.1:5176. Do not start or stop it.
```
CDP_PORT=<yours> node ~/.claude/skills/lesson/scripts/cdp-check.mjs http://127.0.0.1:5176 <your scratch>/runK tools/plays-uN.mjs <moduleIds,comma>
```
Use a new `runK` folder every time (browser cache). It must report `goal: true` for each lab, with no figure problems and no errors from your files. Then **open the screenshots with Read** (`-a`, `-b`, `-picture.jpg`, `-name.jpg`) and look as a student would: is anything cut off, overlapping, tiny, or not showing what its caption claims? Fix and re-run. `?notour` (used by the checker) opens all worked-example lines.
Also check your three questions per module against the simulation numbers.

## Report (short)
Per module: what the lab lets the student change, checker result, facts you changed and why, problems left, wishes for shared files.

## Photo ids (fixed names)
The picture researcher is adding these to `src/data/photos.js` while you build (Wikimedia limits search speed). Write text and drawings first, and plan to use these ids in hooks and steps:
- boot: `m1-open-pc`, `m1-motherboard`, `m1-firmware-screen` · bits: `m2-odometer`, `m2-dip-switches` · gates: `m3-transistor`, `m3-chip-breadboard`
- cpu: `m4-cpu`, `m4-cook` · pipeline: `m5-serving-line`, `m5-multicore-die`
- cache: `m6-ram`, `m6-market-stall` · io: `m7-ports`, `m7-bell`
- processes: `m8-task-manager`, `m8-kitchen` · scheduling: `m9-queue` · sync: `m10-momo-kiosk`, `m10-padlock` · deadlock: `m11-gridlock`
- paging: `m12-memory-monitor`, `m12-library-shelves` · disks: `m13-open-disk`, `m13-ssd` · protection: `m14-server-rack`, `m14-flats`, `m14-containers`

Before your final checker run, look at `photos.js`. Use an id only if it is there, open the image, and write text that fits what it really shows. If one is still missing, use a drawing in its place, so that nothing on the page is broken, and list the missing id in your report.
