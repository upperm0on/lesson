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
      target: '.beats', title: 'Every module, five beats',
      text: () => `${beats()}. First a story a 10-year-old would get, then a lab where you change things and watch what happens, then the real terms, three quick questions, and the sources.`,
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
      target: '.stepper', title: 'The five beats',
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
      text: 'This module’s ring: seeing every beat counts 40%, reaching the lab goal 30%, and answering the questions right 30%.',
    },
  ],

  play: [
    {
      target: '.cl-code .code-tabs', wait: 6000, optional: true, title: 'The code, in both languages',
      text: 'This is the code behind the phone. The highlighted line is the one your controls change. Switch between Kotlin and Java at any time.',
    },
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
    {
      target: '.prose .code-tabs', optional: true, title: 'Kotlin or Java',
      text: 'Every example is written twice. Pick a tab and every example on the site follows. Settings sets which one opens first.',
    },
  ],

  capstone: [
    {
      target: '.prop-list', title: () => capstone(),
      text: 'Each box is one build step from a module’s “Your turn”. Write what you built in Android Studio and what broke. Everything saves as you type.',
    },
    {
      target: '.sticky-actions', title: 'Take it with you',
      text: 'Download it as Markdown, copy it, or print it when you are done.',
    },
  ],
};
