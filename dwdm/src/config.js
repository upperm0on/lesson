// ─────────────────────────────────────────────────────────────
//  ONE place for every global value: app meta, stages, API, and
//  design tokens. CSS variables AND 3D scene colours are both
//  generated from here, so the whole site changes from one file.
// ─────────────────────────────────────────────────────────────

export const CONFIG = {
  app: {
    name: 'Quarry',
    mark: 'Q',
    course: 'Data Warehousing & Data Mining',
    tagline: 'Store data so it can answer questions — then dig through it for patterns nobody has noticed yet.',
    code: 'DWDM',
    credits: '(3, 0, 3)',
    version: '1.0.0',
  },

  storageKey: 'dwdm.v1',

  theme: 'light',            // the whole site renders with tokens.light

  // The six-beat rhythm every module follows.
  stages: [
    { id: 'picture', label: 'Picture it', hint: 'The idea, in plain words' },
    { id: 'play',    label: 'Try it',     hint: 'Change something and watch what happens' },
    { id: 'name',    label: 'Name it',    hint: 'The grown-up words' },
    { id: 'code',    label: 'Code it',    hint: 'Read it, run it, change it' },
    { id: 'check',   label: 'Check',      hint: 'Prove it to yourself' },
    { id: 'deeper',  label: 'Go deeper',  hint: 'Classic + live sources' },
  ],

  // Course units. Swap these for the official outline's units when one is supplied.
  parts: [
    { id: 'u1', unit: 1, label: 'Warehouse foundations',     color: 'part-think' },
    { id: 'u2', unit: 2, label: 'OLAP & modern platforms',   color: 'part-find' },
    { id: 'u3', unit: 3, label: 'Mining & patterns',         color: 'part-listen' },
    { id: 'u4', unit: 4, label: 'Predicting & grouping',     color: 'part-test' },
    { id: 'u5', unit: 5, label: 'Outliers & responsible mining', color: 'part-share' },
  ],

  // Reference styles the citation tools can produce (see src/core/cite.js).
  citeStyles: [
    { id: 'apa', label: 'APA 7', family: 'author–date' },
    { id: 'harvard', label: 'Harvard', family: 'author–date' },
    { id: 'ieee', label: 'IEEE', family: 'numbered' },
    { id: 'acm', label: 'ACM', family: 'author–date (numbered in text)' },
  ],

  // Live public APIs (both send CORS headers, no key needed).
  api: {
    openalex: 'https://api.openalex.org',
    crossref: 'https://api.crossref.org',
    worldbank: 'https://api.worldbank.org/v2',   // live data for the OLAP cube lab (CORS-enabled, no key)
    wbYears: [2000, 2023],
    cacheHours: 24,          // keyless OpenAlex has a small shared daily budget
    recentYears: 2,          // "latest research" window
    perPage: 6,
    graphRefs: 18,           // max references to pull per expansion
    graphCites: 12,          // max citing works per expansion
  },

  // Python in the browser (Pyodide), used by the Code it beat. Fetched on the first Run, then cached.
  python: { url: 'https://cdn.jsdelivr.net/pyodide/v0.29.0/full/', sizeMB: 6 },

  classicBefore: 2010,       // sources older than this are tagged "Classic"

  tokens: {
    shared: {
      'font-display': "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
      'font-body': "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
      'font-mono': "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
      'font-code': "ui-monospace, 'JetBrains Mono', 'SFMono-Regular', Menlo, Consolas, monospace",
      'step--2': '0.75rem',
      'step--1': '0.875rem',
      'step-0': '1rem',
      'step-1': '1.0625rem',
      'step-2': '1.1875rem',
      'step-3': 'clamp(1.35rem, 1.25rem + 0.4vw, 1.6rem)',
      'step-4': 'clamp(1.5rem, 1.35rem + 0.6vw, 1.85rem)',
      'step-5': 'clamp(1.75rem, 1.5rem + 1vw, 2.25rem)',
      'radius': '14px',
      'radius-lg': '24px',
      'rail-w': '288px',
      'ease': 'cubic-bezier(.2,.8,.2,1)',
      'shadow': '0 1px 2px rgba(20,20,40,.06), 0 8px 30px rgba(20,20,40,.08)',
    },
    light: {
      'bg': '#F5F2EA',
      'bg-2': '#EDE8DC',
      'surface': '#FFFFFF',
      'ink': '#15151C',
      'ink-2': '#3A3944',
      'muted': '#6B6875',
      'line': '#E0DACC',
      'accent': '#3348F0',
      'accent-ink': '#FFFFFF',
      'hot': '#FF5A2E',            // reserved for "this matters" emphasis
      'mark': 'rgba(255,196,0,.45)',
      'good': '#11875B',
      'warn': '#B87900',
      'bad': '#D93A3F',
      'part-think': '#6E4CF5',
      'part-find': '#0E9488',
      'part-test': '#F0582A',
      'part-listen': '#C98A00',
      'part-share': '#2F62F0',
      'scene-ground': '#E9E3D5',
      'scene-grid': '#D6CEBC',
      'paper': '#FFF3B8',
      'old': '#8D6BFF',
      'new': '#FF6B3D',
      'bronze': '#B0703A',
      'silver': '#A3ACB8',
      'gold': '#E0AE2E',
      'lake': '#5FA8D3',
      'code-bg': '#FBFAF6',
      'code-kw': '#5B3FD6',
      'code-str': '#11704C',
      'code-num': '#A8461B',
      'code-com': '#6F6B78',
    },
    dark: {
      'bg': '#0D0E12',
      'bg-2': '#14161C',
      'surface': '#181A22',
      'ink': '#F3F1EA',
      'ink-2': '#CFCCD6',
      'muted': '#9693A1',
      'line': '#2A2D38',
      'accent': '#8496FF',
      'accent-ink': '#0D0E12',
      'hot': '#FF7A52',
      'mark': 'rgba(255,196,0,.28)',
      'good': '#3DD598',
      'warn': '#F2B33D',
      'bad': '#FF6B6F',
      'part-think': '#9B82FF',
      'part-find': '#2FC7B9',
      'part-test': '#FF7A52',
      'part-listen': '#F2B33D',
      'part-share': '#6E93FF',
      'scene-ground': '#151821',
      'scene-grid': '#262A36',
      'paper': '#F7E7A1',
      'old': '#A58CFF',
      'new': '#FF8A5C',
      'bronze': '#C98450',
      'silver': '#B9C1CC',
      'gold': '#F0C14B',
      'lake': '#4D93BF',
      'code-bg': '#12141A',
      'code-kw': '#B3A1FF',
      'code-str': '#6FD9A9',
      'code-num': '#FFA37F',
      'code-com': '#9693A1',
    },
  },
};
