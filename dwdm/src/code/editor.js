// A small code editor: a transparent <textarea> on top of a coloured copy of the same text.
import { esc } from '../ui/format.js';

const PY = 'and as assert break class continue def del elif else except False finally for from global if import in is lambda None not or pass raise return True try while with yield';
const SQL = 'select from where group by order having as and or not null is in like between join left inner on union all insert into values create table view index drop update set delete case when then else end distinct limit asc desc primary key references integer text real with if exists over partition';
const WORDS = { python: new Set(PY.split(' ')), sql: new Set(SQL.split(' ')) };
const TOKENS = {
  python: /(#.*)|([rfb]{0,2}(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'))|(\b\d[\d_]*(?:\.\d+)?\b)|([A-Za-z_]\w*)|([\s\S])/g,
  sql: /(--.*)|('(?:[^']|'')*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|([\s\S])/g,
};

export function colour(code, lang) {
  return code.replace(TOKENS[lang], (t, com, str, num, word) => {
    if (com) return `<span class="tk-com">${esc(com)}</span>`;
    if (str) return `<span class="tk-str">${esc(str)}</span>`;
    if (num) return `<span class="tk-num">${num}</span>`;
    if (word && WORDS[lang].has(lang === 'sql' ? word.toLowerCase() : word)) return `<span class="tk-kw">${word}</span>`;
    return esc(t);
  });
}

export function editor(el, { code, lang, label, onChange, onRun }) {
  el.innerHTML = `<div class="ed"><pre class="ed-back" aria-hidden="true"></pre><textarea class="ed-text" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="${esc(label)}"></textarea></div>`;
  const ta = el.querySelector('textarea'), back = el.querySelector('pre');
  const paint = () => { back.innerHTML = `${colour(ta.value, lang)}\n`; };
  let tabLeaves = false;   // Esc, then Tab, moves on: keyboard users are never trapped
  ta.value = code;
  paint();
  ta.addEventListener('input', () => { paint(); onChange(ta.value); });
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || e.shiftKey)) { e.preventDefault(); onRun(); return; }
    if (e.key === 'Escape') { tabLeaves = true; return; }
    if (e.key === 'Tab' && !e.shiftKey && !tabLeaves) { e.preventDefault(); insert('    '); }
    else if (e.key === 'Enter' && !e.isComposing) {
      const line = ta.value.slice(0, ta.selectionStart).split('\n').pop();
      const pad = line.match(/^\s*/)[0] + (lang === 'python' && /:\s*(#.*)?$/.test(line) ? '    ' : '');
      if (pad) { e.preventDefault(); insert(`\n${pad}`); }
    }
    tabLeaves = false;
  });
  function insert(text) {
    // execCommand keeps the browser's undo history; setRangeText is the fallback
    if (!document.execCommand('insertText', false, text)) { ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }
  }
  return { get value() { return ta.value; }, set value(v) { ta.value = v; paint(); }, focus: () => ta.focus() };
}
