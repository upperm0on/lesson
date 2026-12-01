import { COURSE, moduleById } from '../data/course.js';
import { store } from '../core/state.js';
import { esc } from '../ui/format.js';
import { toast } from '../ui/toast.js';

export function renderProposal(el) {
  const P = () => store.get().proposal;
  const filled = () => COURSE.proposal.filter((f) => (P()[f.field] || '').trim()).length;
  el.innerHTML = `
  <div class="page proposal">
    <header class="page-head">
      <p class="eyebrow">Capstone · built one module at a time</p>
      <h1 class="page-title">Your research proposal</h1>
      <p class="lede">Each module’s “Your turn” box writes one section. Edit anything here — it all saves in this browser.</p>
      <div class="meter"><span class="bar"><i id="pbar"></i></span><span id="pcount"></span></div>
    </header>
    <ol class="prop-list">
      ${COURSE.proposal.map((f, i) => {
        const m = moduleById(f.from);
        return `<li class="prop-item">
          <div class="prop-label"><span class="prop-n">${i + 1}</span><div><h2>${esc(f.label)}</h2><a href="#/m/${m.id}">from Module ${m.n} · ${esc(m.title)}</a></div></div>
          <textarea data-field="${f.field}" rows="${f.field === 'title' ? 1 : 4}" placeholder="${esc(m.proposal.prompt)}">${esc(P()[f.field] || '')}</textarea>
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
    el.querySelector('#pbar').style.width = `${(n / COURSE.proposal.length) * 100}%`;
    el.querySelector('#pcount').textContent = `${n} of ${COURSE.proposal.length} sections drafted`;
  };
  meter();
  el.querySelectorAll('textarea').forEach((ta) => ta.addEventListener('input', () => { store.saveProposal(ta.dataset.field, ta.value); meter(); }));
  const md = () => {
    const p = P();
    return `# ${p.title || 'Untitled research proposal'}\n\n` + COURSE.proposal.filter((f) => f.field !== 'title')
      .map((f) => `## ${f.label}\n\n${(p[f.field] || '_To do_').trim()}\n`).join('\n');
  };
  el.querySelector('#dl').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([md()], { type: 'text/markdown' }));
    a.download = 'research-proposal.md'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  el.querySelector('#cp').addEventListener('click', async () => { try { await navigator.clipboard.writeText(md()); toast('Copied as Markdown'); } catch { toast('Copy blocked by the browser', 'bad'); } });
  el.querySelector('#pr').addEventListener('click', () => window.print());
  return () => {};
}
