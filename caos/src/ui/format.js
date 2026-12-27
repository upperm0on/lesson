// Tiny, safe formatter for course text.  **strong**  ==mark==  *em*  [[term]]  `code`
export const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function fmt(s = '') {
  // `inline code` first, and keep it out of the other marks
  const codes = [];
  const out = esc(s).replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(c) - 1}\u0000`)
    .replace(/==(.+?)==/g, '<mark>$1</mark>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/\[\[(.+?)\]\]/g, '<span class="term" data-term="$1">$1</span>');
  return out.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code class="ic">${codes[i]}</code>`);
}

export const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const num = (n) => (n == null ? '—' : n >= 10000 ? `${(n / 1000).toFixed(n >= 100000 ? 0 : 1)}k` : n.toLocaleString());
