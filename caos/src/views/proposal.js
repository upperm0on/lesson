import { COURSE, moduleById } from '../data/course.js';
import { store } from '../core/state.js';
import { esc, fmt } from '../ui/format.js';
import { toast } from '../ui/toast.js';

export function renderProposal(el) {
  const P = () => store.get().proposal;
  const filled = () => COURSE.capstone.fields.filter((f) => (P()[f.field] || '').trim()).length;
  el.innerHTML = `
  <div class="page proposal">
    <header class="page-head">
      <p class="eyebrow">${esc(COURSE.capstone.eyebrow)}</p>
      <h1 class="page-title">${esc(COURSE.capstone.title)}</h1>
      <p class="lede">${esc(COURSE.capstone.lede)}</p>
      <div class="meter"><span class="bar"><i id="pbar"></i></span><span id="pcount"></span></div>
    </header>
    <ol class="prop-list">
      ${COURSE.capstone.fields.map((f, i) => {
        const m = moduleById(f.from);
        return `<li class="prop-item">
          <div class="prop-label"><span class="prop-n">${i + 1}</span><div><h2>${esc(f.label)}</h2><a href="#/m/${m.id}">from Module ${m.n} · ${esc(m.title)}</a></div></div>
          <div class="prop-work"><p>${fmt(m.proposal.prompt)}</p>
          <textarea data-field="${f.field}" rows="${f.field === 'title' ? 1 : 4}" placeholder="${esc(COURSE.capstone.placeholder)}">${esc(P()[f.field] || '')}</textarea></div>
        </li>`;
      }).join('')}
    </ol>
    <div class="row gap sticky-actions">
      <button class="btn primary" id="dl">Download as Markdown</button>
      <button class="btn ghost" id="cp">Copy</button>
      <button class="btn ghost" id="pr">Print</button>
    </div>
  </div>`;
  const meter = () => {
    const n = filled();
    el.querySelector('#pbar').style.width = `${(n / COURSE.capstone.fields.length) * 100}%`;
    el.querySelector('#pcount').textContent = `${n} of ${COURSE.capstone.fields.length} sections drafted`;
  };
  meter();
  el.querySelectorAll('textarea').forEach((ta) => ta.addEventListener('input', () => { store.saveProposal(ta.dataset.field, ta.value); meter(); }));
  const md = () => {
    const p = P();
    return `# ${p.title || COURSE.capstone.untitled}\n\n` + COURSE.capstone.fields.filter((f) => f.field !== 'title')
      .map((f) => `## ${f.label}\n\n${(p[f.field] || '_To do_').trim()}\n`).join('\n');
  };
  el.querySelector('#dl').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([md()], { type: 'text/markdown' }));
    a.download = COURSE.capstone.filename; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  el.querySelector('#cp').addEventListener('click', async () => { try { await navigator.clipboard.writeText(md()); toast('Copied as Markdown'); } catch { toast('Copy blocked by the browser', 'bad'); } });
  el.querySelector('#pr').addEventListener('click', () => window.print());
  return () => {};
}
