// The "Code it" beat: small programs the student reads, runs and changes, then one to finish alone.
// Content lives in src/data/code.js. Running a cell replays every cell above it from a clean start,
// so results never depend on the order the buttons were pressed in.
import { store } from '../core/state.js';
import { esc, fmt } from '../ui/format.js';
import { toast } from '../ui/toast.js';
import { editor } from './editor.js';
import { runner } from './runner.js';
import { toPython } from './export.js';

const LANG = { python: 'Python', sql: 'SQL' };

const table = (t) => `<div class="res-wrap"><table class="res"><thead><tr>${t.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
  <tbody>${t.rows.map((r) => `<tr>${r.map((v) => `<td class="${typeof v === 'number' ? 'n' : ''}">${v === null ? '<i>NULL</i>' : esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>
  ${t.rows.length ? '' : '<p class="muted small">No rows matched.</p>'}${t.more ? '<p class="muted small">Showing the first 200 rows.</p>' : ''}</div>`;

const notes = (lines) => (lines?.length ? `<dl class="line-notes">${lines.map(([c, t]) => `<div><dt><code>${esc(c)}</code></dt><dd>${fmt(t)}</dd></div>`).join('')}</dl>` : '');

export function renderCode(el, m) {
  const C = m.code;
  const cells = [...C.cells, { ...C.task, id: 'task', isTask: true, code: C.task.starter }];
  const saved = { ...(store.mod(m.id).code || {}) };
  let busy = false, alive = true, saveTimer = null;

  el.innerHTML = `
    <div class="code-stage">
      <p class="code-intro">${fmt(C.intro)}</p>
      <p class="muted small">Edit anything, then press Run. Your changes save in this browser. <button class="link-btn inline" id="codeDl">Download as a .py file</button></p>
      <ol class="cells">
        ${cells.map((c, i) => `
        <li class="cell ${c.isTask ? 'is-task' : ''} ${c.optional ? 'is-extra' : ''}" data-cell="${c.id}">
          <div class="cell-head">
            <span class="cell-n">${i + 1}</span>
            <h2>${c.isTask ? 'Your turn: ' : ''}${fmt(c.title)}</h2>
            <span class="cell-lang">${LANG[c.lang]}</span>
          </div>
          <div class="cell-does">${fmt(c.does)}</div>
          <div class="cell-main ${c.lines?.length ? 'has-notes' : ''}">
            <div class="cell-code">
              <div class="cell-ed"></div>
              <div class="cell-bar">
                <button class="btn primary sm" data-act="run">${c.isTask ? 'Run and check' : 'Run'}</button>
                <button class="btn ghost sm" data-act="stop" hidden>Stop</button>
                <button class="btn ghost sm" data-act="undo" hidden>Reset code</button>
                ${c.packages ? `<span class="muted small">First run downloads about ${c.sizeMB} MB</span>` : ''}
                <span class="cell-status" role="status"></span>
              </div>
            </div>
            ${notes(c.lines)}
          </div>
          <div class="cell-out" aria-live="polite" hidden></div>
          ${c.isTask ? `<details class="ask"><summary><b>Hint</b></summary><p>${fmt(c.hint)}</p></details>
          <details class="ask"><summary><b>Show one answer</b></summary><pre class="answer"><code>${esc(c.solution)}</code></pre></details>` : ''}
        </li>`).join('')}
      </ol>
    </div>`;

  const views = cells.map((c, i) => {
    const li = el.querySelector(`[data-cell="${c.id}"]`);
    const $ = (s) => li.querySelector(s);
    const v = { li, out: $('.cell-out'), status: $('.cell-status'), run: $('[data-act="run"]'), stop: $('[data-act="stop"]'), undo: $('[data-act="undo"]') };
    v.ed = editor($('.cell-ed'), {
      code: saved[c.id] ?? c.code, lang: c.lang, label: `${c.title}: ${LANG[c.lang]} code`,
      onRun: () => run(i),
      onChange: (text) => {
        if (text === c.code) delete saved[c.id]; else saved[c.id] = text;
        v.undo.hidden = !(c.id in saved);
        views.slice(i).forEach((x) => x.li.classList.add('is-old'));
        clearTimeout(saveTimer);
        saveTimer = setTimeout(save, 500);
      },
    });
    v.undo.hidden = !(c.id in saved);
    v.run.addEventListener('click', () => run(i));
    v.stop.addEventListener('click', () => runner.stop());
    v.undo.addEventListener('click', () => {
      v.ed.value = c.code; delete saved[c.id]; v.undo.hidden = true; save();
      views.slice(i).forEach((x) => x.li.classList.add('is-old'));
    });
    return v;
  });

  function save() { clearTimeout(saveTimer); saveTimer = null; store.updateMod(m.id, { code: { ...saved } }); }

  function show(i, r) {
    const v = views[i];
    v.li.classList.remove('is-old');
    v.out.hidden = false;
    const text = r.out.replace(/\s+$/, '');
    v.out.innerHTML = (text ? `<pre>${esc(text)}</pre>` : '') + r.tables.map(table).join('')
      + (r.error ? `<div class="fb no"><b>${r.error.line ? `Line ${r.error.line}` : 'Error'}</b> ${esc(r.error.text)}</div>` : '')
      + (!text && !r.tables.length && !r.error ? '<p class="muted small">Done. Nothing was printed.</p>' : '')
      + (r.verdict ? `<div class="fb ${r.verdict.ok ? 'ok' : 'no'}"><b>${r.verdict.ok ? 'Correct.' : 'Not yet.'}</b> ${fmt(r.verdict.ok ? C.task.done : r.verdict.text)}</div>` : '');
  }

  async function run(i) {
    if (busy) return;
    busy = true;
    const v = views[i];
    views.forEach((x) => { x.run.disabled = true; });
    v.stop.hidden = false;
    runner.status = (t) => { if (alive) v.status.textContent = t; };
    try {
      await runner.reset();
      for (let k = 0; k <= i; k += 1) {
        const c = cells[k];
        if (k < i && c.optional) continue;
        const r = await runner.run({ lang: c.lang, code: views[k].ed.value, check: c.isTask ? c.check : '', packages: c.packages });
        if (!alive) return;
        show(k, r);
        if (r.error && k < i) { v.out.hidden = false; v.out.innerHTML = `<div class="fb no"><b>Not run.</b> Cell ${k + 1} above has an error. Fix that one first.</div>`; break; }
        if (r.verdict?.ok && !store.mod(m.id).codeDone) {
          store.updateMod(m.id, { codeDone: true });
          toast('✓ Your program works', 'good');
          document.getElementById('nextBtn')?.classList.add('pulse');
        }
      }
    } catch (e) {
      if (!alive) return;
      v.out.hidden = false;
      v.out.innerHTML = e.message === 'stopped'
        ? '<p class="muted small">Stopped. Press Run to start again.</p>'
        : `<div class="fb no"><b>Could not run.</b> ${esc(e.message)}. The first run needs an internet connection to fetch Python; check it and press Run again.</div>`;
    } finally {
      busy = false;
      if (alive) { views.forEach((x) => { x.run.disabled = false; }); v.stop.hidden = true; v.status.textContent = ''; }
    }
  }

  el.querySelector('#codeDl').addEventListener('click', () => {
    const src = toPython(m, cells.map((c, i) => ({ ...c, code: views[i].ed.value })));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([src], { type: 'text/x-python' }));
    a.download = `${m.n}-${m.id}.py`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  return () => { alive = false; if (saveTimer) save(); if (busy) runner.stop(); runner.status = null; };
}
