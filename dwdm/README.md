# Quarry — Data Warehousing & Data Mining

An interactive course: 13 modules in 5 units, each with five beats — **Picture it → Play (3D lab) → Name it → Check → Go deeper** — plus a capstone that builds a warehouse & mining plan for a real organisation, one module at a time.

## Run
```
python3 -m http.server 5174
```
Then open http://localhost:5174. No build step. Three.js comes from jsDelivr through an import map.

## Where things live
| What | File |
|---|---|
| Global values, units, API settings, **all design tokens** (CSS and 3D colours) | `src/config.js` |
| All teaching content: text, quizzes, lab data, outline, capstone prompts | `src/data/course.js` |
| Bibliography (classic ↔ modern, DOIs for live citation counts) | `src/data/sources.js` |
| Live literature (OpenAlex, Crossref fallback; cached 24 h) | `src/core/api.js` |
| Live World Bank data for the OLAP cube (+ offline snapshot) | `src/core/worldbank.js`, `src/data/worldbank-snapshot.js` |
| Shared 3D engine (camera, picking, tweening, disposal) | `src/core/stage3d.js` |
| Seeded randomness (same lab data for every student) | `src/core/rng.js` |
| One file per 3D lab | `src/labs/*.js` |

## Modules and labs
| # | Module | Lab |
|---|---|---|
| 1 | Why a data warehouse? | Till (OLTP) or warehouse (OLAP)? |
| 2 | Architecture & ETL | ETL conveyor with transform gates and quarantine |
| 3 | Dimensional modelling | Build a star, then snowflake it |
| 4 | Data cube & OLAP | Roll-up / drill-down / slice / dice / pivot on **live World Bank data** |
| 5 | Fast warehouses | Row vs column store, compression, materialised views |
| 6 | Lakes & lakehouses | Bronze → silver → gold refinery |
| 7 | KDD & preprocessing | Clean + normalise until k-means finds the real groups |
| 8 | Association rules | Apriori on an itemset lattice; support, confidence, lift |
| 9 | Decision trees | Grow a Gini tree; watch overfitting |
| 10 | Evaluating classifiers | Fraud threshold, confusion matrix, ROC |
| 11 | Clustering | k-means step by step vs DBSCAN on blobs and rings |
| 12 | Outliers | Isolation Forest vs z-score on mobile money transfers |
| 13 | Privacy & ethics | k-anonymity and ℓ-diversity; Ghana's Act 843 |

The outline in `COURSE.outline` is a standard DWDM syllabus (Han/Pei/Tong, Tan et al., Kimball & Ross). When the official outline arrives, replace `CONFIG.parts` and `COURSE.outline` and check each line maps to a module.

Progress and the project draft are saved in this browser's localStorage.
