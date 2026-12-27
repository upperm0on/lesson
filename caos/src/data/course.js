// ─────────────────────────────────────────────────────────────
//  THE COURSE. Modules are split by unit into u1.js … u5.js. Views and labs only *render* it.
//  PLAN.md is the teacher's plan; tools/BRIEF.md documents the module format.
//  Inline marks used in text:  **strong**   ==highlight==   [[glossary term]]   `code`
// ─────────────────────────────────────────────────────────────
import { U1 } from './u1.js';
import { U2 } from './u2.js';
import { U3 } from './u3.js';
import { U4 } from './u4.js';
import { U5 } from './u5.js';

export const COURSE = {
  title: 'Computer Architecture and Operating Systems',
  code: 'CAOS',
  credits: '(3, 0, 3)',
  hero: ['Computer architecture', 'and operating systems'],
  description: 'How a computer works, from the bottom up: bits and gates, the CPU, memory and devices, then the operating system that shares them among many programs.',
  objective: 'Students explain how hardware runs a program and how an operating system shares the CPU, memory and storage, and prove it by calculating, simulating and building small working models.',
  delivery: 'Every module is taught first, in three steps and a worked example, and practised afterwards in a lab.',
  texts: ['patterson2020', 'bryant2015', 'silberschatz2018', 'ostep'],
  intro: 'Each module teaches the idea first, in **three small steps** and a **worked example**. Then a **lab** hands you that same example to change.',
  outcomes: [
    'Trace what happens from the power button to the login screen',
    'Convert, add and overflow binary numbers, and build an adder from gates',
    'Step a program through the CPU and calculate how fast it runs',
    'Explain why cache, interrupts and DMA make a computer feel quick',
    'Schedule processes, fix a race condition and prevent a deadlock',
    'Translate a virtual address and choose which page to replace',
    'Explain what a file system stores, and compare virtual machines with containers',
  ],
  outlineTitle: 'Course outline (synthesised)',
  outlineNote: 'No official outline has been supplied yet. This one follows combined architecture and operating systems courses and the ACM/IEEE CS2023 curriculum.',
  outline: [
    { unit: 'u1', items: [
      { t: 'Computer organisation, firmware and the boot process', m: ['boot'] },
      { t: 'Data representation: binary, hexadecimal, two’s complement, floating point, text', m: ['bits'] },
      { t: 'Digital logic: gates, truth tables, adders and flip-flops', m: ['gates'] },
    ] },
    { unit: 'u2', items: [
      { t: 'The von Neumann machine, instruction sets and the fetch–decode–execute cycle', m: ['cpu'] },
      { t: 'CPU performance: CPI, pipelining, hazards, multicore and Amdahl’s law', m: ['pipeline'] },
    ] },
    { unit: 'u3', items: [
      { t: 'The memory hierarchy, locality and cache organisation', m: ['cache'] },
      { t: 'Input and output: polling, interrupts, DMA, user and kernel mode, system calls', m: ['io'] },
    ] },
    { unit: 'u4', items: [
      { t: 'Processes, threads, process states and context switching', m: ['processes'] },
      { t: 'CPU scheduling algorithms and their measures', m: ['scheduling'] },
      { t: 'Concurrency: race conditions, critical sections, locks and semaphores', m: ['sync'] },
      { t: 'Deadlock: conditions, prevention, avoidance and detection', m: ['deadlock'] },
    ] },
    { unit: 'u5', items: [
      { t: 'Virtual memory: paging, the TLB, page replacement and thrashing', m: ['paging'] },
      { t: 'Secondary storage and file systems: disks, SSDs, inodes and journaling', m: ['disks'] },
      { t: 'Protection and security, virtual machines and containers', m: ['protection'] },
    ] },
  ],
  liveCount: { query: 'operating systems computer architecture', text: 'new works on computer architecture and operating systems' },
  libraryTitle: 'From the first computers to containers',

  capstone: {
    nav: 'Mini computer',
    eyebrow: 'Capstone · one simulator, built one module at a time',
    title: 'Build a mini computer',
    lede: 'A small simulator in the language you know best. Each module’s “Your turn” adds one piece: bits, an adder, a CPU, a cache, a scheduler, locks, paging and files. By the end, one program runs through all of it. Write down what you built and what broke; everything saves in this browser.',
    untitled: 'Mini computer build log',
    placeholder: 'What did you build? What broke, and how did you fix it?',
    filename: 'mini-computer-log.md',
    fields: [
      { field: 'boot', label: 'The boot sequence', from: 'boot' },
      { field: 'bits', label: 'Binary numbers with overflow', from: 'bits' },
      { field: 'gates', label: 'An adder made of gates', from: 'gates' },
      { field: 'cpu', label: 'A tiny CPU', from: 'cpu' },
      { field: 'pipeline', label: 'Counting cycles', from: 'pipeline' },
      { field: 'cache', label: 'A cache in front of memory', from: 'cache' },
      { field: 'io', label: 'A device that interrupts', from: 'io' },
      { field: 'processes', label: 'More than one process', from: 'processes' },
      { field: 'scheduling', label: 'A scheduler', from: 'scheduling' },
      { field: 'sync', label: 'A lock', from: 'sync' },
      { field: 'deadlock', label: 'Deadlock detection', from: 'deadlock' },
      { field: 'paging', label: 'Page tables', from: 'paging' },
      { field: 'disks', label: 'A small file system', from: 'disks' },
      { field: 'protection', label: 'Permissions, and the full run', from: 'protection' },
    ],
  },

  modules: [...U1, ...U2, ...U3, ...U4, ...U5],
};

// Convenience lookups (derived, never duplicated by hand)
export const MODULES = COURSE.modules.map((m, i) => ({ ...m, n: i + 1 }));
export const moduleById = (id) => MODULES.find((m) => m.id === id);
export const GLOSSARY = MODULES.flatMap((m) => m.name.terms.map((t) => ({ ...t, module: m.id, n: m.n })))
  .sort((a, b) => a.term.localeCompare(b.term));
