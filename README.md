# Lessons — what I’m learning

Interactive courses I’m studying, each rebuilt as a website. Every module goes from a real-world picture to a lab, then the technical words, a check and the sources. The newest course, Kernel, teaches each idea step by step with a worked example before its lab.

**Live site:** https://upperm0on.github.io/lesson/

| Course | Folder | Modules |
|---|---|---|
| Computer Architecture and Operating Systems (“Kernel”) | [`caos/`](caos/) | 14 modules, 14 labs (13 in 2D, 1 in 3D), each idea taught in three steps with a worked example first |
| Mobile Application Development (“Handset”) | [`mobile/`](mobile/) | 14 modules, 14 labs (13 in 2D, 1 in 3D), every example in Kotlin and Java, live cedi exchange rates |
| Data Warehousing & Data Mining (“Quarry”) | [`dwdm/`](dwdm/) | 13 modules, 13 labs (11 in 2D, 2 in 3D), a Python or SQL program to run and change in every module, 95 real-world photos and drawings, live World Bank OLAP cube |
| Research Methods for Computer Scientists (BTCT 303) | [`research-methods/`](research-methods/) | 13 modules, 13 3D labs, live citation graph |

## Run locally
```
python3 -m http.server 5170
```
Open http://localhost:5170. No build step. Each course is a static folder with its own `src/config.js` (tokens and settings) and `src/data/course.js` (all content).

## Add a course
Create the folder (the `/lesson` skill scaffolds it), then add one line to `lessons.js`. The home page reads the title, code, units and modules from the course itself.

Progress is saved only in each visitor’s own browser.
