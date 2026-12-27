import { CONFIG } from '../config.js';
import { COURSE, MODULES, moduleById } from '../data/course.js';
import { SOURCES } from '../data/sources.js';
import { store } from '../core/state.js';
import { esc, fmt } from '../ui/format.js';
import { figure, para } from '../ui/figure.js';
import { toast } from '../ui/toast.js';
import { sourceCard, hydrateCites, mountLatest, era } from '../ui/live.js';
import { loadLab } from '../labs/index.js';

const STAGES = CONFIG.stages;

export function renderLesson(el, id, stageId) {
  const m = moduleById(id);
  if (!m) { location.hash = '#/'; return () => {}; }
  let si = Math.max(0, STAGES.findIndex((s) => s.id === stageId));
  if (!stageId) si = store.mod(m.id).stage || 0;
  const part = CONFIG.parts.find((p) => p.id === m.part);

  store.updateMod(m.id, (p) => ({ stage: si, visited: [...new Set([...p.visited, si])] }));
  store.set({ last: m.id });
  const prog = store.mod(m.id);
  const next = MODULES[m.n] || null;
  const prev = MODULES[m.n - 2] || null;

  const nextHref = si < STAGES.length - 1 ? `#/m/${m.id}/${STAGES[si + 1].id}` : next ? `#/m/${next.id}` : '#/capstone';
  const nextLabel = si < STAGES.length - 1 ? `Next: ${STAGES[si + 1].label}` : next ? `Module ${next.n}: ${next.title}` : `Open ${COURSE.capstone.nav.toLowerCase()}`;
  const prevHref = si > 0 ? `#/m/${m.id}/${STAGES[si - 1].id}` : prev ? `#/m/${prev.id}/deeper` : '#/';

  el.innerHTML = `
  <article class="lesson" style="--part: var(--${part.color})" data-stage="${STAGES[si].id}">
    <header class="lesson-head">
      <p class="eyebrow"><span class="part-chip">Unit ${part.unit} · ${esc(part.label)}</span> Module ${m.n} of ${MODULES.length} · ${m.minutes} min</p>
      <h1 class="lesson-title">${esc(m.title)}</h1>
      <ol class="stepper" aria-label="Lesson stages">
        ${STAGES.map((s, i) => {
          const done = prog.visited.includes(i) && i !== si && (s.id !== 'play' || prog.labDone) && (s.id !== 'check' || m.check.every((q, qi) => prog.quiz[qi] === q.answer));
          return `<li><a class="step ${i === si ? 'is-current' : ''} ${done ? 'is-done' : ''}" href="#/m/${m.id}/${s.id}" ${i === si ? 'aria-current="step"' : ''}>
            <span class="step-n">${done ? '✓' : i + 1}</span><span class="step-l">${esc(s.label)}</span></a></li>`;
        }).join('')}
      </ol>
    </header>
    <section class="stage-body" id="stageBody"></section>
    <nav class="next-bar" aria-label="Lesson navigation">
      <a class="btn ghost" href="${prevHref}" aria-label="Previous">←</a>
      <span class="next-hint">${esc(STAGES[si].hint)}</span>
      <a class="btn primary" href="${nextHref}" id="nextBtn">${esc(nextLabel)} →</a>
    </nav>
  </article>`;

  const body = el.querySelector('#stageBody');
  const disposers = [];
  const renderers = { picture, play, name, check, deeper };
  const r = renderers[STAGES[si].id](body, m, disposers);
  if (r) disposers.push(r);

  // keyboard: ← → move between stages (not while typing)
  const onKey = (e) => {
    if (e.target.closest('input,textarea,select,[contenteditable]') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowRight') location.hash = nextHref;
    if (e.key === 'ArrowLeft') location.hash = prevHref;
  };
  window.addEventListener('keydown', onKey);
  disposers.push(() => window.removeEventListener('keydown', onKey));
  return () => disposers.forEach((d) => d());
}

// ───────────────────────── 1. Learn it: the taught lesson
// recall → hook (a question they can't answer yet) → three teaching steps → worked example → remember.
// The worked example opens one line at a time, so the student can predict the next line first.
function picture(el, m) {
  const T = m.teach;
  const all = location.search.includes('notour');   // review mode: everything open
  const paras = (t) => [].concat(t).map((x) => (typeof x === 'string' ? `<p>${fmt(x)}</p>` : para(x))).join('');
  el.innerHTML = `
    <div class="picture teach">
      ${T.recall ? `<p class="recall"><b>Last time</b> ${fmt(T.recall)}</p>` : ''}
      <div class="story ${T.hook.fig ? 'has-fig' : ''}">
        <div><h2 class="hook-q">${fmt(T.hook.q)}</h2>${paras(T.hook.story)}</div>
        ${figure(T.hook.fig, 'side')}
      </div>
      <p class="big-idea">${fmt(m.bigIdea)}</p>
      <ol class="t-steps">
        ${T.steps.map((s, i) => `<li class="t-step" id="step-${i + 1}">
          <span class="t-n">${i + 1}</span>
          <div class="t-body"><h3>${fmt(s.h)}</h3>${paras(s.t)}
            ${figure(s.fig, 'wide')}
            ${s.ask ? `<details class="ask" ${all ? 'open' : ''}><summary><b>Stop and think.</b> ${fmt(s.ask.q)}</summary><p>${fmt(s.ask.a)}</p></details>` : ''}
          </div></li>`).join('')}
      </ol>
      <section class="worked" id="worked">
        <p class="story-label">Worked example</p>
        <h3>${fmt(T.worked.title)}</h3>
        ${paras(T.worked.problem)}
        ${figure(T.worked.fig, 'wide')}
        <ol class="w-lines">${T.worked.steps.map((s, i) => `<li ${all || i === 0 ? '' : 'hidden'}><div class="w-do">${fmt(s.do)}</div><p>${fmt(s.why)}</p></li>`).join('')}</ol>
        <p class="w-answer" ${all ? '' : 'hidden'}><b>Answer</b> ${fmt(T.worked.answer)}</p>
        <div class="row gap w-ctl" ${all ? 'hidden' : ''}><button class="btn primary" id="wNext">Show the next line</button><button class="btn ghost" id="wAll">Show all</button></div>
      </section>
      <aside class="remember"><span>Remember</span><p>${fmt(T.remember)}</p></aside>
    </div>`;
  const hiddenLines = () => [...el.querySelectorAll('.w-lines li[hidden], .w-answer[hidden]')];
  const ctl = el.querySelector('.w-ctl');
  const reveal = (n) => {
    hiddenLines().slice(0, n).forEach((x) => { x.hidden = false; });
    const left = hiddenLines().length;
    if (left === 1) el.querySelector('#wNext').textContent = 'Show the answer';
    if (!left) ctl.hidden = true;
  };
  el.querySelector('#wNext').addEventListener('click', () => reveal(1));
  el.querySelector('#wAll').addEventListener('click', () => reveal(99));
  // arriving from a wrong answer in Check: go to the step that explains it
  const want = sessionStorage.getItem('teachStep');
  if (want) {
    sessionStorage.removeItem('teachStep');
    setTimeout(() => { const t = el.querySelector(want === 'worked' ? '#worked' : `#step-${want}`); t?.scrollIntoView({ block: 'center' }); t?.classList.add('is-target'); }, 80);
  }
}

// ───────────────────────── 2. Try it (lab: 2d | 3d)
function play(el, m, disposers) {
  const prog = store.mod(m.id);
  const is3d = m.lab.medium === '3d';
  el.innerHTML = `
    <div class="lab lab-${is3d ? '3d' : '2d'}">
      <div class="lab-canvas" id="labCanvas">
        <div class="lab-loading"><span class="spinner"></span>Setting up…</div>
        ${is3d ? '<div class="lab-hint">Drag to orbit · scroll or pinch to zoom</div>' : ''}
      </div>
      <aside class="lab-panel">
        <p class="eyebrow">Lab · ${esc(m.lab.title)}</p>
        ${m.lab.intro ? `<p class="lab-why">${fmt(m.lab.intro)}</p>` : ''}
        <p class="lab-task">${fmt(m.lab.task)}</p>
        <div class="goal ${prog.labDone ? 'is-done' : ''}" id="labGoal"><span class="goal-dot"></span><span><b>Goal</b> ${fmt(m.lab.goal)}</span></div>
        <div class="lab-controls" id="labControls"></div>
      </aside>
    </div>`;
  const canvas = el.querySelector('#labCanvas');
  const controls = el.querySelector('#labControls');
  const goal = el.querySelector('#labGoal');
  let inst = null, alive = true;
  const ctx = {
    data: m.lab.data,
    module: m,
    complete(msg = 'Goal reached!') {
      if (!store.mod(m.id).labDone) { store.updateMod(m.id, { labDone: true }); toast(`✓ ${msg}`, 'good'); }
      goal.classList.add('is-done');
      document.getElementById('nextBtn')?.classList.add('pulse');
    },
    save(field, value) { store.saveProposal(field, value); toast(`Saved to ${COURSE.capstone.nav.toLowerCase()}`); },
    proposal: (field) => store.get().proposal[field] || '',
    toast,
  };
  loadLab(m.lab.component).then((lab) => {
    if (!alive) return;
    canvas.querySelector('.lab-loading')?.remove();
    inst = lab.mount({ canvas, controls }, ctx);
  }).catch((e) => {
    console.error(e);
    (canvas.querySelector('.lab-loading') || canvas).innerHTML = is3d ? `3D could not start here (${esc(e.message)}). Try a browser with WebGL turned on.` : `The lab could not start (${esc(e.message)}).`;
  });
  return () => { alive = false; inst?.dispose?.(); };
}

// ───────────────────────── 3. Name it
function name(el, m) {
  const mode = store.get().words || 'both';
  el.innerHTML = `
    <div class="name">
      <div class="name-head">
        <h2 class="section-title">The technical words</h2>
        <div class="seg" role="group" aria-label="Definition style">
          ${[['kid', 'Plain'], ['both', 'Both'], ['pro', 'Pro']].map(([k, l]) => `<button data-words="${k}" aria-pressed="${mode === k}">${l}</button>`).join('')}
        </div>
      </div>
      <dl class="terms words-${mode}">
        ${m.name.terms.map((t) => `<div class="term-card"><dt>${esc(t.term)}</dt><dd class="kid">${fmt(t.kid)}</dd><dd class="pro">${fmt(t.pro)}</dd></div>`).join('')}
      </dl>
      ${m.name.misconception ? `<aside class="myth"><p><b>Many people think</b> ${fmt(m.name.misconception.think)}</p><p><b>In fact</b> ${fmt(m.name.misconception.fact)}</p></aside>` : ''}
      <div class="prose">${m.name.body.map((p) => para(p)).join('')}</div>
      <aside class="takeaway"><span>Key takeaway</span><p>${fmt(m.name.takeaway)}</p></aside>
    </div>`;
  el.querySelectorAll('[data-words]').forEach((b) => b.addEventListener('click', () => {
    store.set({ words: b.dataset.words });
    el.querySelector('.terms').className = `terms words-${b.dataset.words}`;
    el.querySelectorAll('[data-words]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  }));
}

// ───────────────────────── 4. Check
function check(el, m) {
  let i = m.check.findIndex((q, qi) => store.mod(m.id).quiz[qi] !== q.answer);
  if (i < 0) i = m.check.length; // all done → summary

  function draw() {
    const quiz = store.mod(m.id).quiz;
    if (i >= m.check.length) {
      const score = m.check.filter((q, qi) => quiz[qi] === q.answer).length;
      el.innerHTML = `<div class="quiz-done">
        <p class="eyebrow">Check complete</p>
        <p class="score"><b>${score}</b><span>/ ${m.check.length}</span></p>
        <p class="muted">${score === m.check.length ? 'All correct — this idea is yours now.' : 'Have another go at the ones you missed. Each try shows you why.'}</p>
        <div class="row gap center">
          ${score < m.check.length ? '<button class="btn primary" id="retry">Retry missed questions</button>' : ''}
          <button class="btn ghost" id="restart">Start over</button>
        </div></div>`;
      el.querySelector('#retry')?.addEventListener('click', () => { i = m.check.findIndex((q, qi) => quiz[qi] !== q.answer); draw(); });
      el.querySelector('#restart').addEventListener('click', () => { store.updateMod(m.id, { quiz: {} }); i = 0; draw(); });
      return;
    }
    const q = m.check[i];
    el.innerHTML = `<div class="quiz">
      <div class="quiz-progress">${m.check.map((qq, qi) => `<span class="${qi === i ? 'cur' : quiz[qi] === qq.answer ? 'ok' : quiz[qi] != null ? 'no' : ''}"></span>`).join('')}</div>
      <p class="eyebrow">Question ${i + 1} of ${m.check.length}</p>
      <h2 class="quiz-q">${fmt(q.q)}</h2>
      ${figure(q.fig, 'wide')}
      <div class="options">${q.options.map((o, oi) => `<button class="option" data-oi="${oi}"><span class="opt-k">${'ABCD'[oi]}</span>${fmt(o)}</button>`).join('')}</div>
      <div class="feedback" id="fb" aria-live="polite"></div>
    </div>`;
    el.querySelectorAll('.option').forEach((b) => b.addEventListener('click', () => {
      const oi = +b.dataset.oi;
      const ok = oi === q.answer;
      store.updateMod(m.id, (p) => ({ quiz: { ...p.quiz, [i]: oi } }));
      el.querySelectorAll('.option').forEach((x) => {
        x.disabled = true;
        if (+x.dataset.oi === q.answer) x.classList.add('correct');
        else if (x === b) x.classList.add('wrong');
      });
      el.querySelector('#fb').innerHTML = `<div class="fb ${ok ? 'ok' : 'no'}"><b>${ok ? 'Yes!' : 'Not quite.'}</b> ${fmt(q.why)}
        ${!ok && q.back ? `<br><a href="#/m/${m.id}/picture" id="qback">${q.back === 'worked' ? 'See the worked example again' : `See step ${q.back} again: ${fmt(m.teach.steps[q.back - 1].h)}`}</a>` : ''}</div>
        <button class="btn primary" id="qnext">${i + 1 < m.check.length ? 'Next question' : 'See result'} →</button>`;
      el.querySelector('#qback')?.addEventListener('click', () => sessionStorage.setItem('teachStep', String(q.back)));
      el.querySelector('#qnext').addEventListener('click', () => { i += 1; draw(); });
      el.querySelector('#qnext').focus();
    }));
  }
  draw();
}

// ───────────────────────── 5. Go deeper
function deeper(el, m) {
  const ids = m.sources.filter((id) => SOURCES[id]);
  const classic = ids.filter((id) => era(SOURCES[id]) === 'classic');
  const modern = ids.filter((id) => era(SOURCES[id]) === 'modern');
  const field = m.proposal.field;
  el.innerHTML = `
    <div class="deeper">
      <section class="turn">
        <p class="eyebrow">Your turn · builds ${esc(COURSE.capstone.nav.toLowerCase())}</p>
        <h2 class="section-title">${esc(COURSE.capstone.fields.find((f) => f.field === field)?.label || COURSE.capstone.nav)}</h2>
        <p class="turn-text">${fmt(m.proposal.prompt)}</p>
        <textarea id="turnText" rows="4" placeholder="${esc(COURSE.capstone.placeholder || 'Write a first draft — rough is fine.')}">${esc(store.get().proposal[field] || '')}</textarea>
        <p class="muted small" id="turnSaved">Saves automatically · see it all in <a href="#/capstone">${esc(COURSE.capstone.nav)}</a></p>
      </section>
      <div class="src-cols">
        <section><h3 class="col-title"><span class="era-dot classic"></span>Classics <small>before ${CONFIG.classicBefore}</small></h3><ul class="srcs">${classic.map((id) => sourceCard(id, SOURCES[id])).join('') || '<li class="empty">—</li>'}</ul></section>
        <section><h3 class="col-title"><span class="era-dot modern"></span>Modern <small>${CONFIG.classicBefore}–today</small></h3><ul class="srcs">${modern.map((id) => sourceCard(id, SOURCES[id])).join('') || '<li class="empty">—</li>'}</ul></section>
      </div>
      <section class="live">
        <div class="live-head">
          <h3 class="col-title"><span class="live-dot"></span>Live from the field <small>${esc(m.live.label)} · last ${CONFIG.api.recentYears} years</small></h3>
          <div class="seg" role="group" aria-label="Sort live results">
            <button data-mode="cited" aria-pressed="true">Most cited</button><button data-mode="new" aria-pressed="false">Newest</button>
          </div>
        </div>
        <ul class="papers" id="livePapers"></ul>
        <p class="muted small" id="liveSrc"></p>
      </section>
    </div>`;
  hydrateCites(el, ids);
  const ta = el.querySelector('#turnText');
  let t;
  ta.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { store.saveProposal(field, ta.value); el.querySelector('#turnSaved').firstChild.textContent = 'Saved ✓ · see it all in '; }, 400); });
  const list = el.querySelector('#livePapers');
  const load = async (mode) => {
    const r = await mountLatest(list, m.live.query, mode);
    if (r) el.querySelector('#liveSrc').textContent = `Live from ${r.source} · ${r.count.toLocaleString()} matching works · cached for ${CONFIG.api.cacheHours} h`;
  };
  el.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
    el.querySelectorAll('[data-mode]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    load(b.dataset.mode);
  }));
  load('cited');
  return () => clearTimeout(t);
}
