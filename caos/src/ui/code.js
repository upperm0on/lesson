// Code examples in two languages, side by side as tabs (Kotlin + Compose / Java + XML Views).
// A snippet is { kotlin: '...', java: '...', note?: '...' }. Either may be missing.
// Line markers inside a snippet string:
//   ">> " at the start of a line  → highlight it (the line the lab or paragraph is about)
//   "!! " at the start of a line  → mark it as the line with the error
// The chosen language is remembered (store.lang) and every code block on the page follows it.
import { CONFIG } from '../config.js';
import { store } from '../core/state.js';
import { esc, fmt } from './format.js';

const KW = new Set(('abstract as break by catch class companion const constructor continue data do else enum extends false final finally for fun if implements import in init inline interface internal is lateinit new null object open operator out override package private protected public return sealed static super suspend switch this throw true try val var void when while boolean int long float double char byte short String Int Long Float Double Boolean Unit List MutableList def elif not and or pass with None True False lambda global struct unsigned uint8_t include').split(' '));

/** Colour one line of Kotlin/Java/XML. Returns HTML. */
export function highlight(line, label = '') {
  const out = [];
  // Comments differ by language: '#' in Python and shell, ';' in assembly, '//' elsewhere.
  const mark = /python|shell|bash/i.test(label) ? '#' : /assembly|tiny/i.test(label) ? ';' : '';
  const at = mark ? line.search(mark === '#' ? /(^|\s)#/ : /;/) : -1;
  if (at >= 0) return `${highlight(line.slice(0, at), '')}<span class="tk-com">${esc(line.slice(at))}</span>`;
  // XML layout lines (<TextView ... android:text="..."/>) colour their tags; code lines don't, so List<String> stays plain.
  const xml = /^\s*(<|\/?>|android:|app:|tools:|xmlns)/.test(line);
  const re = xml
    ? /(<!--.*?-->)|("(?:[^"\\]|\\.)*")|(@[A-Za-z+/]+)|(<\/?[A-Za-z][\w.:]*|\/?>)|(\b\d+(?:\.\d+)?(?:dp|sp)?\b)|([A-Za-z_][\w:]*)|([^A-Za-z_"@<\/\d]+|.)/g
    : /(\/\/.*$)|("(?:[^"\\]|\\.)*")|(@[A-Za-z]+)|(\0)|(\b\d+(?:\.\d+)?[fLd]?(?:\.dp|\.sp)?\b)|([A-Za-z_]\w*)|([^A-Za-z_"@\/#;\d]+|.)/g;
  let m;
  while ((m = re.exec(line))) {
    const [t, com, str, ann, tag, num, word] = m;
    if (com) out.push(`<span class="tk-com">${esc(com)}</span>`);
    else if (str) out.push(`<span class="tk-str">${esc(str)}</span>`);
    else if (ann) out.push(`<span class="tk-ann">${esc(ann)}</span>`);
    else if (tag) out.push(`<span class="tk-tag">${esc(tag)}</span>`);
    else if (num) out.push(`<span class="tk-num">${esc(num)}</span>`);
    else if (word) out.push(KW.has(word) ? `<span class="tk-kw">${esc(word)}</span>` : esc(word));
    else out.push(esc(t));
  }
  return out.join('');
}

function pane(src = '', label = '') {
  return src.replace(/^\n+|\s+$/g, '').split('\n').map((raw) => {
    let cls = '', line = raw;
    if (line.startsWith('>> ')) { cls = 'hl'; line = line.slice(3); }
    else if (line.startsWith('!! ')) { cls = 'err'; line = line.slice(3); }
    return `<span class="ln ${cls}">${highlight(line, label) || ' '}</span>`;
  }).join('');
}

export const lang = () => store.get().lang || CONFIG.defaultLang || (CONFIG.languages || [])[0]?.id;

/** HTML for a two-language code block. opts.compact = smaller text for lab panels. */
export function codeBlock(snip, { compact = false, title = '' } = {}) {
  if (!snip) return '';
  // A file that is the same in both languages (a manifest, a Gradle file): { any: '...', label: 'AndroidManifest.xml' }
  if (snip.any != null) {
    return `<div class="code ${compact ? 'compact' : ''}" data-lang="any">
      <div class="code-tabs"><button role="tab" aria-selected="true" tabindex="-1">${esc(snip.label || 'Both languages')}</button></div>
      <pre class="code-pane" data-pane="any" style="display:block"><code>${pane(snip.any, snip.label)}</code></pre>
      ${snip.note ? `<p class="code-note">${fmt(snip.note)}</p>` : ''}</div>`;
  }
  const langs = (CONFIG.languages || [{ id: 'code', label: 'Code', sub: '' }]).filter((l) => snip[l.id] != null);
  const cur = langs.some((l) => l.id === lang()) ? lang() : langs[0]?.id;
  return `<div class="code ${compact ? 'compact' : ''}" data-lang="${cur}">
    <div class="code-tabs" role="tablist" aria-label="Language">
      ${title ? `<span class="code-title">${esc(title)}</span>` : ''}
      ${langs.map((l) => `<button role="tab" data-lang-tab="${l.id}" aria-selected="${l.id === cur}">${esc(l.label)}<small>${esc(l.sub)}</small></button>`).join('')}
    </div>
    ${langs.map((l) => `<pre class="code-pane" data-pane="${l.id}"><code>${pane(snip[l.id])}</code></pre>`).join('')}
    ${snip.note ? `<p class="code-note">${fmt(snip.note)}</p>` : ''}
  </div>`;
}

/** Put a code block into an element (labs call this whenever their code changes). */
export function setCode(el, snip, opts) { el.innerHTML = codeBlock(snip, opts); }

// One delegated listener: clicking any tab switches every block on the page and remembers the choice.
export function syncLang(root = document) {
  root.querySelectorAll('.code').forEach((b) => {
    if (b.querySelector(`[data-pane="${lang()}"]`)) {
      b.dataset.lang = lang();
      b.querySelectorAll('[data-lang-tab]').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.langTab === lang())));
    }
  });
}
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-lang-tab]');
  if (!t) return;
  store.set({ lang: t.dataset.langTab });
  syncLang();
});
