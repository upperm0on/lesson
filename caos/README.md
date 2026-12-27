# Kernel: Computer Architecture and Operating Systems

How a computer works, from the bottom up: 14 modules in 5 units, from bits and gates to paging and containers. **Teaching comes first.** Every module opens with a question, teaches the idea in three small steps, solves a worked example one line at a time, and only then opens a lab, which starts from that same example. A wrong quiz answer links back to the step that explains it.

Each module: **Learn it → Try it → Name it → Check → Go deeper**. The capstone, *Mini computer*, is a simulator the student builds one module at a time.

## Run
```
python3 -m http.server 5176
```
Then open http://localhost:5176. No build step. Three.js (used only by the 3D disk lab) comes from jsDelivr through an import map.

## Where things live
| What | File |
|---|---|
| The teacher's plan: goals, misconceptions, teaching steps, labs | `PLAN.md` |
| Fact check with sources, and exact lab specs | `tools/FACTS-1-7.md`, `tools/FACTS-8-14.md` |
| Comparison with real syllabi, and sources per module | `tools/SYLLABI.md` |
| Module format and teaching standard | `tools/BRIEF.md` |
| Global values, units, design tokens | `src/config.js` |
| Course meta, outline, capstone | `src/data/course.js` |
| Module content | `src/data/u1.js` … `u5.js` |
| Bibliography | `src/data/sources.js` |
| Photos (Wikimedia Commons, credited) and drawings | `src/data/photos.js`, `src/data/figs-u*.js`, `src/figures/u*.js` |
| Tested simulation models, no page code | `src/sim/m1.js` … `m14.js` |
| One lab per module | `src/labs/*Lab.js` |

## Tests
```
node --test tools/sim-1-7.test.mjs tools/sim-8-14.test.mjs
```
`tools/plays.mjs` plays every lab to its goal in a headless browser.

## Modules
| # | Module | Lab |
|---|---|---|
| 1 | What happens when you press the power button | Break a start-up and say who was in charge |
| 2 | Bits: numbers, text and overflow | Flip bits, cross the edge, miss 0.3 |
| 3 | Logic gates to an adder | Wire a full adder, chain it, store a bit |
| 4 | Fetch, decode, execute | Step and change a program on a tiny machine |
| 5 | Making it faster: pipelines and cores | Remove the stalls, find the limit of more cores |
| 6 | The memory hierarchy and cache | Walk rows and columns, change the cache |
| 7 | Input, output and interrupts | Polling or interrupt, CPU copy or DMA |
| 8 | Processes and threads | Move processes between states, crash a thread |
| 9 | CPU scheduling | Same jobs, different rules, on a Gantt chart |
| 10 | Synchronisation | Choose the order of two withdrawals, then add a lock |
| 11 | Deadlock | Build a cycle in a resource graph, then prevent it |
| 12 | Virtual memory and paging | Translate an address, compare page replacement |
| 13 | Disks, SSDs and file systems | A 3D disk: move the head, delete a file |
| 14 | Protection, virtual machines and containers | Pack a server, crash a kernel |

No official outline was supplied, so this one is synthesised from real syllabi and the ACM/IEEE CS2023 curriculum. An official outline replaces it: remap `COURSE.outline` and `CONFIG.parts`.
