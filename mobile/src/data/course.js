// ─────────────────────────────────────────────────────────────
//  THE COURSE. All teaching content lives here (modules are split by unit
//  into u1.js … u4.js). Views and labs only *render* it.
//  Figures live in src/data/figures.js; PLAN.md says why each lab uses its medium.
//  Code examples are { kotlin, java } pairs rendered as tabs by src/ui/code.js.
//
//  Inline marks used in text:  **strong**   ==highlight==   [[glossary term]]   `code`
// ─────────────────────────────────────────────────────────────
import { U1 } from './u1.js';
import { U2 } from './u2.js';
import { U3 } from './u3.js';
import { U4 } from './u4.js';

export const COURSE = {
  title: 'Mobile Application Development',
  code: 'MAD 300',
  credits: '(3, 0, 3)',
  hero: ['Mobile app development', 'for Android, in Java & Kotlin'],
  description: 'A level-300 course that takes you from nothing to intermediate Android development. The start is quick (what an APK is, both languages, screens); most of the course is what makes apps hold up on real phones: lists, state, the lifecycle, navigation, ViewModels, Room, threads, networking, permissions, background work, testing and signed releases.',
  objective: 'Students build, test and ship a signed Android app with a layered architecture, local persistence, background-safe networking and runtime permissions, reading and writing the code in both Java and Kotlin.',
  delivery: 'Lectures plus lab practicals in Android Studio. Every example is given in Kotlin (with Jetpack Compose) and Java (with XML Views).',
  texts: ['phillips2022', 'horton2021', 'kotlinInAction2024', 'googleBasics'],
  intro: 'Each module starts with something you have seen in real life, then a **lab** where you change the code or the phone and watch what happens, then the technical words with code in **both languages**. Pick Kotlin or Java in Settings; you can switch on any example.',
  outcomes: [
    'Explain what is inside an APK and how source code becomes an installed app',
    'Read and write Android code in both Java and Kotlin, using Kotlin’s null safety',
    'Build screens that fit any phone, with lists, state and navigation that behave',
    'Survive rotation and process death with the lifecycle, ViewModels and saved state',
    'Store data with Room and DataStore, and fetch it from the internet off the main thread',
    'Use permissions, sensors, background work and notifications responsibly',
    'Test the logic and ship a signed release APK that updates cleanly',
  ],
  outlineTitle: 'Course outline (synthesised)',
  outlineNote: 'No official outline has been supplied yet. This one follows Google’s Android Basics with Compose and level-300 syllabi from CMU-Africa, Colorado School of Mines, UT Austin and Johns Hopkins.',
  outline: [
    { unit: 'u1', items: [
      { t: 'The Android platform: architecture, ART, the build process, the APK and its manifest', m: ['apk'] },
      { t: 'Programming languages for Android: Java and Kotlin, interoperability, null safety', m: ['languages'] },
      { t: 'Activities, resources and layouts (XML Views and Jetpack Compose); screen sizes and densities', m: ['screens'] },
    ] },
    { unit: 'u2', items: [
      { t: 'Lists and adapters: RecyclerView, ViewHolder, DiffUtil; LazyColumn', m: ['lists'] },
      { t: 'User input, events and UI state', m: ['state'] },
      { t: 'The Activity lifecycle and configuration changes', m: ['lifecycle'] },
      { t: 'Intents (explicit and implicit), multiple screens and the back stack', m: ['navigation'] },
    ] },
    { unit: 'u3', items: [
      { t: 'App architecture: MVVM, ViewModel, repositories, saved state', m: ['viewmodel'] },
      { t: 'Data persistence: SharedPreferences/DataStore, SQLite and Room, migrations', m: ['storage'] },
      { t: 'Threads and concurrency: the main thread, ANRs, Executors, coroutines', m: ['threads'] },
      { t: 'Networking: HTTP, JSON, REST APIs with Retrofit, offline use', m: ['network'] },
    ] },
    { unit: 'u4', items: [
      { t: 'Permissions, location and sensors', m: ['sensors'] },
      { t: 'Background processing and notifications', m: ['background'] },
      { t: 'Testing, debugging, signing and publishing (APK and App Bundle)', m: ['release'] },
    ] },
  ],
  liveCount: { query: 'Android application development', text: 'new works on Android app development' },
  libraryTitle: 'From the APK to the Play Store',

  capstone: {
    nav: 'Pocket Market',
    eyebrow: 'Capstone · one app, built one module at a time',
    title: 'Build Pocket Market',
    lede: 'A market-price notebook for a trader at Kejetia: items and prices, a basket, live US-dollar prices, offline storage, a nightly sync and a signed release. Each module’s “Your turn” adds one piece in Android Studio. Write down what you built and what broke; everything saves in this browser.',
    untitled: 'Pocket Market build log',
    placeholder: 'What did you build? What broke, and how did you fix it?',
    filename: 'pocket-market-log.md',
    fields: [
      { field: 'setup', label: 'Project and first APK', from: 'apk' },
      { field: 'model', label: 'The Item class in both languages', from: 'languages' },
      { field: 'home', label: 'Home card that fits every phone', from: 'screens' },
      { field: 'list', label: 'The price list', from: 'lists' },
      { field: 'state', label: 'Basket state', from: 'state' },
      { field: 'lifecycle', label: 'Lifecycle log', from: 'lifecycle' },
      { field: 'nav', label: 'Screens, back stack and sharing', from: 'navigation' },
      { field: 'architecture', label: 'ViewModel and repository', from: 'viewmodel' },
      { field: 'storage', label: 'Room, DataStore and a migration', from: 'storage' },
      { field: 'threads', label: 'Work off the main thread', from: 'threads' },
      { field: 'network', label: 'Live USD prices, offline-ready', from: 'network' },
      { field: 'device', label: 'Markets near me (permissions)', from: 'sensors' },
      { field: 'background', label: 'Nightly sync and notification', from: 'background' },
      { field: 'release', label: 'Tests and signed release', from: 'release' },
    ],
  },

  modules: [...U1, ...U2, ...U3, ...U4],
};

// Convenience lookups (derived, never duplicated by hand)
export const MODULES = COURSE.modules.map((m, i) => ({ ...m, n: i + 1 }));
export const moduleById = (id) => MODULES.find((m) => m.id === id);
export const GLOSSARY = MODULES.flatMap((m) => m.name.terms.map((t) => ({ ...t, module: m.id, n: m.n })))
  .sort((a, b) => a.term.localeCompare(b.term));
