# Quarry — Data Warehousing & Data Mining

An interactive course: 13 modules in 5 units, each with six beats (**Picture it → Try it → Name it → Code it → Check → Go deeper**), plus a capstone that builds a warehouse & mining plan for a real organisation, one module at a time.

## Run
```
python3 -m http.server 5174
```
Then open http://localhost:5174. No build step. Three.js (used only by the two 3D labs) comes from jsDelivr through an import map.

## How it teaches
`PLAN.md` is the teacher's plan: for every module, what the student should be able to do, the usual misconception, the real-world evidence, and **why the lab uses its medium**. Labs are 2D unless the idea really has three dimensions (the OLAP cube and the three-feature customer data). Every module opens with a real photo or drawing, and every claim has a figure: 95 in total (26 credited Wikimedia Commons photos, 69 drawings).

## Where things live
| What | File |
|---|---|
| Global values, units, API settings, **all design tokens** (CSS and 3D colours) | `src/config.js` |
| All teaching content: text, quizzes, lab data, outline, capstone prompts | `src/data/course.js` |
| Bibliography (classic ↔ modern, DOIs for live citation counts) | `src/data/sources.js` |
| Live literature (OpenAlex, Crossref fallback; cached 24 h) | `src/core/api.js` |
| Live World Bank data for the OLAP cube (+ offline snapshot) | `src/core/worldbank.js`, `src/data/worldbank-snapshot.js` |
| **Every figure** (photos with credits, drawings with captions) | `src/data/figures.js` |
| Drawings, built from basic shapes with token colours | `src/figures/*.js` (`kit.js` = the shapes) |
| Photos (resized, self-hosted) | `assets/img/` |
| Figure gallery for review | `tools/gallery.html` |
| 2D lab stage and chart helpers | `src/core/stage2d.js`, `src/core/chart2d.js` |
| 3D lab stage (OLAP cube, preprocessing) | `src/core/stage3d.js` |
| Seeded randomness (same lab data for every student) | `src/core/rng.js` |
| One file per lab | `src/labs/*.js` |
| Scripted lab play-throughs for the headless checker | `tools/plays.mjs` |

## Modules and labs
| # | Module | Lab | Medium |
|---|---|---|---|
| 1 | Why a data warehouse? | Rush hour at the till: run a history report on the till vs the warehouse, watch the queue; change a price | 2D |
| 2 | Architecture & ETL | Three disagreeing source tables; switch on transforms, load, inspect every cell; quarantine | 2D |
| 3 | Dimensional modelling | Build a star from a receipt, then snowflake it and count the joins | 2D |
| 4 | Data cube & OLAP | Roll-up / drill-down / slice / dice / pivot on **live World Bank data** | 3D |
| 5 | Fast warehouses | The same 72 values in six disk pages, row vs column layout; compression; materialised view | 2D |
| 6 | Lakes & lakehouses | Bronze → silver → gold tables; click a gold total to trace its lineage | 2D |
| 7 | KDD & preprocessing | Clean and normalise until k-means finds the real groups | 3D |
| 8 | Association rules | Apriori on a Hasse lattice; support, confidence, lift | 2D |
| 9 | Decision trees | Scatter plot + tree; grow with Gini and watch overfitting | 2D |
| 10 | Evaluating classifiers | Drag a fraud threshold over two histograms; confusion matrix, ROC | 2D |
| 11 | Clustering | k-means step by step vs DBSCAN on blobs and rings | 2D |
| 12 | Outliers | Hour × amount: isolate points with random cuts; Isolation Forest vs z-score | 2D |
| 13 | Privacy & ethics | The released table grouped into crowds; generalise to k-anonymity and ℓ-diversity | 2D |

The outline in `COURSE.outline` is a standard DWDM syllabus (Han/Pei/Tong, Tan et al., Kimball & Ross). When the official outline arrives, replace `CONFIG.parts` and `COURSE.outline` and check each line maps to a module.

Progress and the project draft are saved in this browser's localStorage.

## Code it: programs you run and change

Every module has a small program in `src/data/code.js`, split into cells. Python and SQL (SQLite) run in the browser with [Pyodide](https://pyodide.org), fetched on the first Run (about 6 MB; the optional scikit-learn cells add about 25 MB). Each module ends with a task the page checks, and its cells download as one `.py` file.

| File | Job |
|---|---|
| `src/data/code.js` | the programs, line notes and tasks |
| `src/code/codeStage.js`, `editor.js` | the page: cells, editor, output |
| `src/code/runner.js`, `worker.js`, `runtime.py` | runs the code in a worker, so Stop always works |
| `src/code/export.js` | builds the `.py` download |

After editing a program, run both checks:

```bash
python3 tools/check_code.py            # fast, desktop Python; add -v to see output
node tools/check-code-browser.mjs http://127.0.0.1:5174 /tmp/code-check   # real Pyodide
```
