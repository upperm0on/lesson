# Handset — Mobile Application Development (Android, Java + Kotlin)

A level-300 course that takes you from nothing to intermediate Android development: 14 modules in 4 units, each with five beats (**Picture it → Try it → Name it → Check → Go deeper**), and a capstone app, **Pocket Market**, built one module at a time in Android Studio. Every code example is shown in **Kotlin (Jetpack Compose)** and **Java (XML Views)** as tabs; choose which opens first in Settings.

## Run
```
python3 -m http.server 5175
```
Then open http://localhost:5175. No build step. Three.js (used only by the 3D sensor lab) comes from jsDelivr through an import map.

## How it teaches
`PLAN.md` is the teacher's plan: what each module lets the student do, the misconception it targets, the real-world evidence, and why each lab uses its medium. Most labs are **code + phone** labs: the code (in both languages) beside a drawn phone, log or timeline, where changing one thing shows what real Android does (a crash, an ANR, a lost draft, a refused update). Only the accelerometer lab is 3D, because the sensor really has three axes. No official outline was supplied, so the outline is synthesised from Google's Android Basics with Compose and level-300 syllabi (CMU-Africa, Colorado School of Mines, UT Austin, Johns Hopkins).

## Where things live
| What | File |
|---|---|
| Global values, units, languages, APIs, **all design tokens** | `src/config.js` |
| Course meta, outline, capstone | `src/data/course.js` |
| Module content (text, code in both languages, quizzes, lab data) | `src/data/u1.js` … `u4.js` |
| Bibliography (DOIs verified on OpenAlex) | `src/data/sources.js` |
| Every figure (photos with credits, drawings with captions) | `src/data/figures.js`, `figs-drawn-a.js`, `figs-drawn-b.js` |
| Drawings from basic shapes, token colours only | `src/figures/*.js` |
| Photos (Wikimedia Commons, resized, self-hosted) | `assets/img/` (credits in `tools/PHOTOS.md`) |
| Two-language code blocks | `src/ui/code.js` |
| Drawn phone for labs, code | stage layout | `src/core/phone2d.js` |
| One file per lab | `src/labs/*.js` |
| Scripted lab play-throughs for the headless checker | `tools/plays.mjs` |
| Specs the drawings and labs were built from | `tools/DRAWINGS.md`, `tools/LABS.md` |

## Live data
- Exchange rates for the cedi (open.er-api.com) in the networking lab, with an offline snapshot.
- The latest Kotlin release (GitHub API) on the home page.
- New papers and citation counts (OpenAlex, Crossref fallback) in every module.

## Modules and labs
| # | Module | Lab | Medium |
|---|---|---|---|
| 1 | What's inside an APK | Open the APK: add a photo and a library, build release with R8, look for your source | 2D |
| 2 | Java and Kotlin, side by side | The customer with no name: Java crashes, Kotlin won't compile, `?.`/`?:` fix it, `!!` crashes | code + phone |
| 3 | Screens, layouts and sizes | Make it fit: px vs constraints across three devices, dp vs sp at large font | code + phone |
| 4 | Lists that scroll | The thousand-item board: rows created vs bound, recycling off, DiffUtil | 2D |
| 5 | State and events | The basket counter: plain variable, observable state, hoisted state | code + phone |
| 6 | The Activity lifecycle | Turn, leave, come back: callbacks, Logcat and the lost draft | code + phone |
| 7 | Navigation and intents | The back stack: stale screens, popBackStack, launchSingleTop | 2D |
| 8 | ViewModel and app architecture | Same rotation, new home: Activity field, ViewModel, SavedStateHandle | code + phone |
| 9 | Storing data: DataStore and Room | Kill the app, ship v2: memory vs Room, missing migration crash | 2D |
| 10 | The main thread and concurrency | One counter, sixty frames: jank, ANR, Dispatchers.IO, cancellation | 2D |
| 11 | Talking to the internet | Live cedi rates on a bad network: loading/error/cache | code + phone |
| 12 | Permissions and sensors | Tilt the phone (accelerometer axes); deny location and fall back | **3D** |
| 13 | Background work and notifications | A day in the life of a phone: WorkManager constraints, Doze, channels | 2D |
| 14 | Testing, signing and release | Will this update install? Keys, versionCode, data kept | code + phone |
