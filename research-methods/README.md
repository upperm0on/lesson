# Method — Research Methods for Computer Scientists

An interactive course: 10 modules, each with five beats — **Picture it → Play (3D lab) → Name it → Check → Go deeper**.

## Run
```
python3 -m http.server 5173   # from this folder (or open /research-methods/ on the hub)
```
Then open http://localhost:5173. No build step. Three.js comes from jsDelivr through an import map.

## Where things live
| What | File |
|---|---|
| Global values, stages, API settings, **all design tokens** (CSS and 3D colours) | `src/config.js` |
| All teaching content: text, quizzes, lab data, proposal prompts | `src/data/course.js` |
| Bibliography (classic ↔ modern, DOIs for live citation counts) | `src/data/sources.js` |
| Live data (OpenAlex, with Crossref as fallback; cached 24 h) | `src/core/api.js` |
| Shared 3D engine (camera, picking, tweening, disposal) | `src/core/stage3d.js` |
| One file per 3D lab | `src/labs/*.js` |

To add a module, add an entry to `COURSE.modules` and, if it has a new lab, a file in `src/labs/` plus a line in `src/labs/index.js`.
Progress and the proposal draft are saved in this browser's localStorage.
