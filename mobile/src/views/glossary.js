import { GLOSSARY } from '../data/course.js';
import { esc, fmt } from '../ui/format.js';

export function renderGlossary(el) {
  el.innerHTML = `
  <div class="page">
    <header class="page-head">
      <p class="eyebrow">Glossary · ${GLOSSARY.length} terms</p>
      <h1 class="page-title">Every word, twice</h1>
      <p class="lede">The plain version first, the grown-up version underneath.</p>
    </header>
    <div class="toolbar"><input class="search" id="q" type="search" placeholder="Find a term…" aria-label="Find a term"></div>
    <dl class="terms words-both gloss" id="gl">
      ${GLOSSARY.map((g) => `<div class="term-card" data-k="${esc((g.term + ' ' + g.kid + ' ' + g.pro).toLowerCase())}">
        <dt>${esc(g.term)} <a class="mchip" href="#/m/${g.module}/name">M${g.n}</a></dt>
        <dd class="kid">${fmt(g.kid)}</dd><dd class="pro">${fmt(g.pro)}</dd></div>`).join('')}
    </dl>
  </div>`;
  el.querySelector('#q').addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase().trim();
    el.querySelectorAll('#gl .term-card').forEach((c) => { c.hidden = q && !c.dataset.k.includes(q); });
  });
  return () => {};
}
