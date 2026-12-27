# Syllabus comparison and sources

Checked 27 December 2026. PLAN.md is unchanged.

## Syllabi read

| Course | What it covers | Link |
|---|---|---|
| Roanoke CPSC 370A, Computer Architecture and Operating Systems (2004, predecessor of CPSC 290A) | digital logic, data representation, assembly, memory and cache, pipelining and ILP, OS overview and principles, concurrency, scheduling, memory management | https://cs.roanoke.edu/Fall2004/CPSC370A/syllabus.html |
| Stevens CS 383, Computer Organization and Programming | number systems, floating point, assembly (68k), CPU design, I/O and peripherals, clusters and networks, OS overview and internals. Weekly list may be out of date | https://web.stevens.edu/academic_files/courses/syllabus/CS383syl.pdf |
| Pomona CS 105, Computer Systems (Fall 2026) | integers, floats, assembly and procedures, buffer overflows, caching, optimisation, dynamic memory, processes, virtual memory, scheduling, synchronisation, files, parallel systems, networking | https://cs.pomona.edu/classes/cs105/schedule.html |
| CMU 15-213 | bits, machine programming, linking, memory hierarchy and caches, virtual memory, malloc, code optimisation, processes, exceptional control flow, system I/O, network and concurrent programming, synchronisation | https://www.cs.cmu.edu/~213/schedule.html |
| University of Ghana, CPEN 303 + CPEN 307 (2017 handbook, paired courses) | 303: instruction formats, addressing, I/O, DMA, buses, arithmetic, memory, pipelining, CISC/RISC, Amdahl. 307: structure, concurrency, semaphores and monitors, deadlock, scheduling, paging and segmentation, file systems, devices, security | https://www.ug.edu.gh/sites/default/files/manual_uploads/CBAS%20handbook%202017.pdf |
| ACM/IEEE-CS/AAAI CS2023, AR and OS knowledge areas | the reference for "core" below | https://csed.acm.org/wp-content/uploads/2025/11/CS2023-Report.htm |

Not used: the Roanoke CPSC 290A PDFs returned 404; the HKMU course page returned 403; the HSE calendar lists topic numbers only.

## Core material our 14 modules miss or only touch

"CS Core" and "KA Core" are CS2023 labels. The judgement is from the PLAN.md module table and teaching steps, so a module may already intend to cover some of these.

| Gap | Who has it | Suggested home |
|---|---|---|
| Functions and the stack: call, return, stack frames; heap vs stack | CS2023 AR-Assembly (KA), CMU, Pomona, Roanoke | 4, or 8 for the memory layout |
| Security attacks and vulnerabilities (buffer overflow, privilege, authentication, speculative execution) | CS2023 OS-Protection (CS Core), CMU/CS:APP, Pomona, UG 307 | 14, which now covers permissions only |
| Cache address mapping, write policy, prefetching | CS2023 AR-Memory (CS Core), UG 303 | 6 |
| Multicore cache coherence and shared memory; SIMD vs MIMD (Flynn) | CS2023 AR-Memory and AR-Assembly (CS Core) | 5 |
| Reliability: parity, error-correcting codes, data integrity | CS2023 AR-Memory (CS Core), Roanoke | 2 or 6 |
| Buses, arbitration, interrupt priority and vectoring | CS2023 AR-IO (CS Core), UG 303 | 7 |
| OS structure (monolithic, layered, microkernel) and the purpose of an OS | CS2023 OS-Principles and OS-Purpose (CS Core), UG 307, Roanoke | 1 |
| Condition variables, monitors, producer-consumer | CS2023 OS-Concurrency (KA), UG 307 | 10 |
| Multilevel feedback queues, preemption | CS2023 OS-Scheduling (KA), UG 307; MLFQ in OSTEP ch. 8 | 9 |
| Inter-process communication and signals | CS2023 OS-Process (KA), CMU | 8 |
| Dynamic memory allocation, segmentation, fragmentation | CS2023 OS-Memory (KA), CMU, Pomona, UG 307 | 12 |
| Compiling, linking and loading | CS2023 OS-Process (KA), CMU | 4 |
| Instruction formats, addressing modes, CISC vs RISC | CS2023 AR-Assembly (KA), UG 303 | 4 |
| Performance and energy (power as the limit on clock speed) | CS2023 AR-Performance-Energy (KA) | 5 |

The first three are the ones most worth adding.

## What we have that they mostly do not

- Boot process as a module of its own (1). CS2023 only names boot loaders and boot security inside OS-Purpose.
- Containers compared with virtual machines (14). In CS2023 (OS-Virtualization, KA) but in none of the course schedules above.
- Gates up to an adder (3). In Roanoke and CS2023 AR-Logic (KA); absent from CMU and Pomona.
- Deadlock as a full module (11). Listed by UG and CS2023; CMU and Pomona schedules do not name it.
- A 3D disk and a single capstone simulator that grows module by module. These are teaching choices, not extra topics.

They teach networking (CMU, Pomona, Stevens); PLAN.md leaves it to its own course.

## Course texts

| Id | Text | Current edition confirmed | Identifier | Checked against |
|---|---|---|---|---|
| patterson2020 | Patterson & Hennessy, *Computer Organization and Design RISC-V Edition* | 2nd, December 2020, Morgan Kaufmann/Elsevier (marked latest) | ISBN 978-0-12-820331-6 | Elsevier shop page; Open Library |
| bryant2015 | Bryant & O'Hallaron, *CS:APP* | 3rd, 2015, Pearson | ISBN 978-0-13-409266-9 | csapp.cs.cmu.edu; Open Library |
| silberschatz2018 | Silberschatz, Galvin & Gagne, *Operating System Concepts* | 10th, 2018, Wiley (no 11th found) | ISBN 978-1-119-32091-3 | search results and Open Library; os-book.com opened but shows no edition data |
| ostep | Arpaci-Dusseau, *Operating Systems: Three Easy Pieces* | version 1.10, 2023, free | https://pages.cs.wisc.edu/~remzi/OSTEP/ | the book's site |

PLAN.md names Patterson & Hennessy without an ISA edition. The RISC-V edition was chosen here; MIPS and ARM editions also exist.

## Sources by module

The course texts apply to every module.

| Module | Topic | Source ids |
|---|---|---|
| 1 | power button and boot | vonneumann1993, bootMan, bootup, x86BootDoc, uefiMemsafety2025 |
| 2 | bits, numbers and overflow | goldberg1991, ieee754, dietz2012, unicode, rlibm2025 |
| 3 | logic gates to an adder | shannon1938, bardeen1948, kogge1973, nand2tetris, riscv2d2025 |
| 4 | fetch, decode, execute | backus1978, patterson1980, riscvSpec, godbolt, weaver2023, vonneumann1993 |
| 5 | pipelines and cores | amdahl1967, hill2008, tomasulo1967, hennessy2019, specasan2025 |
| 6 | memory hierarchy and cache | denning2005, wulf1995, liptay1968, drepper2007, yang2023fifo |
| 7 | input, output and interrupts | ostepDevices, ostepLde, mogul1997, syscalls, aeolia2025 |
| 8 | processes and threads | dennis1966, ritchie1974, baumann2019, ostepProcess, lin2024uproc |
| 9 | CPU scheduling | corbato1962, liu1973, ostepSched, eevdfDoc, skyloft2024 |
| 10 | synchronisation | dijkstra1965, hoare1974, lu2008, leveson1993, ozz2024 |
| 11 | deadlock | coffman1971, dijkstra1971, holt1972, ostepBugs, saioc2025 |
| 12 | virtual memory and paging | kilburn1962, belady1966, belady1969, denning1968, pagerepl2024 |
| 13 | disks, SSDs and file systems | mckusick1984, rosenblum1992, ostepJournal, ext4Doc, holepunch2024 |
| 14 | protection, virtual machines and containers | popek1974, saltzer1975, barham2003, felter2015, namespaces, chmod, containers2025 |

## Verification

- All 53 DOIs resolve in Crossref, with title, authors, year and volume compared with sources.js. OpenAlex was not used: its free keyless daily budget was used up (HTTP 429). Re-run the OpenAlex check before relying on live citation counts.
- All URL-only entries returned HTTP 200. A 200 confirms the page exists, not that every description was read in full.
- The `why` sentences for papers come from their titles and general knowledge of the works; the full texts were not re-read.
- ieee754: Crossref gives no year or authors for this record; 2019 is the year in the standard's designation.
- Publication years for living web pages (manual pages, kernel and specification pages) are nominal.
