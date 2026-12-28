// The first-visit walkthrough. Each tour is a list of steps; a step points at
// a CSS selector (or nothing, for a centred card). Copy is generic so the same
// file works in every course; course names come from CONFIG / the page.
//   target       selector to spotlight (first visible match)
//   mobileTarget used when the target is hidden (e.g. the rail on phones)
//   optional     skip the step if the target never shows up
//   wait         ms to wait for the target to appear (async labs)
//   cta          final-button override: () => ({ label, href })
import { CONFIG } from '../config.js';
import { MODULES } from '../data/course.js';

const beats = () => CONFIG.stages.map((s) => `**${s.label}**`).join(' → ');
const capstone = () => (document.querySelector('.rail-links a')?.textContent || 'Your project').replace(/^\W+/, '').trim();

export const TOURS = {
  home: [
    {
      title: () => `Welcome to ${CONFIG.app.name}`,
      text: () => `${CONFIG.app.course}, in ${MODULES.length} short modules. This 1-minute tour shows you around. Use the buttons or your arrow keys.`,
    },
    {
      target: '.rail', mobileTarget: '#menuBtn', title: 'Your course map',
      text: 'Every module, grouped into units. The ring around each number fills as you go. Your progress saves in this browser, so there is no account to make.',
      mobileText: 'Tap ☰ for every module, grouped into units. The ring around each number fills as you go. Your progress saves in this browser, so there is no account to make.',
    },
    {
      target: '.hero .btn.primary', title: 'Start, then continue',
      text: 'This button opens Module 1. Next time, it takes you straight back to where you stopped.',
    },
    {
      target: '#heroMap svg', optional: true, title: 'The route through the course',
      text: 'One column per unit, one stop per module. Filled stops are done. Click any stop to jump into that module.',
    },
    {
      target: '.beats', title: 'Every module, six beats',
      text: () => `${beats()}. First a story a 10-year-old would get, then a lab where you change things and watch what happens, then the real terms, a program you run and change, three quick questions, and the sources.`,
    },
    {
      target: '.part-block', title: 'Or open any module',
      text: 'The modules build on each other, but nothing is locked. The thin bar on each card shows how far you got.',
    },
    {
      target: '.outline', optional: true, title: 'Mapped to the outline',
      text: 'Each line of the course outline links to the modules that teach it, so you can study for exactly what is examined.',
    },
    {
      target: '.rail-links', mobileTarget: '#menuBtn', title: 'Three pages that follow you',
      text: () => `**${capstone()}**: one module adds one piece, so you finish with real work. **Library**: every source, with live citation counts. **Glossary**: every term, in plain and pro words. Hover any dotted word for its meaning.`,
    },
    {
      target: '.rail-foot', mobileTarget: '#menuBtn', title: 'Live data, and this tour',
      text: 'See which live sources are connected, change settings, or take this tour again whenever you like.',
    },
    {
      title: 'You’re set',
      text: 'Each new screen gives you a short tip the first time you see it. Ready?',
      cta: () => {
        const b = document.querySelector('.hero .btn.primary');
        return { label: (b?.textContent || 'Start Module 1').replace('→', '').trim(), href: b?.getAttribute('href') || '#/' };
      },
    },
  ],

  lesson: [
    {
      target: '.stepper', title: 'The six beats',
      text: 'You are on the highlighted beat. A tick appears when you finish one. Click any beat to jump to it.',
    },
    {
      target: '#stageBody', title: 'This beat',
      text: 'Read, play or answer here. A word with a dotted underline shows its meaning when you hover over it.',
    },
    {
      target: '.next-bar', title: 'Move on',
      text: 'Next takes you to the next beat, and then the next module. The ← and → keys do the same. Your place is saved.',
    },
    {
      target: '.rail-mod.is-active', mobileTarget: '#menuBtn', title: 'Watch the ring fill',
      text: 'This module’s ring: seeing every beat counts 30%, reaching the lab goal 20%, getting your program to work 25%, and answering the questions right 25%.',
    },
  ],

  play: [
    {
      target: '#labCanvas', wait: 6000, optional: true, title: 'The lab',
      text: () => document.querySelector('.lab-3d') ? 'This one is in 3D because the idea has three dimensions. Drag to turn it, scroll or pinch to zoom, and click objects when the cursor becomes a hand.' : 'Change something with the controls and watch the picture respond. When your cursor becomes a hand, you can click that object.',
    },
    { target: '.lab-task', title: 'Your task', text: 'Start here. It says what to try in the lab.' },
    {
      target: '#labGoal', title: 'The goal',
      text: 'Reach this to finish the lab. The dot turns green and the Next button starts to glow.',
    },
    {
      target: '#labControls', wait: 6000, optional: true, title: 'Your controls',
      text: 'Sliders and buttons appear one step at a time, so you only see what you need right now. Keep poking until it clicks. You can’t break anything.',
    },
  ],

  name: [
    {
      target: '.seg', title: 'Plain or pro',
      text: 'Choose plain words, precise definitions, or both side by side. Your choice is remembered.',
    },
  ],

  code: [
    {
      target: '.cell', title: 'A program in small cells',
      text: 'Each cell does one job. Read what it does, press **Run**, and look at the output below it. Running a cell also runs the ones above it.',
    },
    {
      target: '.cell-ed', title: 'Change the code',
      text: 'Click into the code and edit it. If you break it, **Reset code** brings the original back. Ctrl + Enter runs the cell.',
    },
    {
      target: '.cell.is-task', title: 'Your turn',
      text: 'The last cell is yours to finish. **Run and check** tells you if your answer is right, and what to look at if it isn’t.',
    },
  ],

  capstone: [
    {
      target: '.prop-list', title: () => capstone(),
      text: 'Each box is filled from one module’s “Your turn” step, and you can edit it here too. Everything saves as you type.',
    },
    {
      target: '.sticky-actions', title: 'Take it with you',
      text: 'Download it as Markdown, copy it, or print it when you are done.',
    },
  ],
};
