// Lab — build a reference brick by brick. Each style orders the same parts
// differently (author–date vs numbered). Italic parts lean. Then generate
// real references from any DOI via Crossref.
import { createStage, THREE, col, ease } from '../core/stage3d.js';
import { CONFIG } from '../config.js';
import { esc, fmt } from '../ui/format.js';
import { parts, reference, inText, plain, fromCrossref } from '../core/cite.js';
import { crossrefWork } from '../core/api.js';

const KCOL = { authors: 'part-think', year: 'hot', title: 'accent', venue: 'part-find', vol: 'part-share', pages: 'part-listen', doi: 'muted' };
const KNAME = { authors: 'Authors', year: 'Year', title: 'Title', venue: 'Journal / publisher', vol: 'Volume (issue)', pages: 'Pages', doi: 'DOI / link' };
const SHELF_W = 9.5;

export function mount({ canvas, controls }, ctx) {
  const { example, goalStyles, hints } = ctx.data;
  const styles = CONFIG.citeStyles;
  const S = createStage(canvas, { camera: [0, 9.5, 9], target: [0, 0, -0.3], fitAspect: 1.7 });
  S.ground();
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(SHELF_W + 1, 0.12, 3.6), S.mat('surface', { roughness: 0.85 }));
  shelf.position.set(0, 0.06, -2.2); shelf.receiveShadow = true; S.scene.add(shelf);
  const sl = S.label('Reference list', 'tray-label'); sl.position.set(-SHELF_W / 2 - 0.2, 0.2, -4.3); S.scene.add(sl);

  let record = example, style = 'apa', bricks = [], next = 0, busy = false;
  const built = new Set();

  controls.innerHTML = `
    <div class="seg" role="group" aria-label="Reference style" id="styles">${styles.map((s) => `<button data-s="${s.id}" aria-pressed="${s.id === style}">${esc(s.label)}</button>`).join('')}</div>
    <p class="muted small" id="fam"></p>
    <div class="qcard"><span class="qcard-n" id="stepN"></span><p id="stepT"></p></div>
    <div class="chips" id="brickBtns" aria-label="Bricks"></div>
    <div class="feedback" id="fb" aria-live="polite"></div>
    <div class="ref-out" id="out" hidden></div>
    <details class="doi-gen" id="gen" ${built.size ? '' : 'hidden'}>
      <summary><b>Generate references from any DOI</b> <small>live from Crossref</small></summary>
      <form id="doiForm" class="toolbar"><input class="search" name="doi" placeholder="e.g. 10.1145/1273445.1273458" aria-label="DOI"><button class="btn primary">Generate</button></form>
      <div id="genOut"></div>
    </details>
    <p class="muted small">Done: <span id="done">none yet</span> · Goal: ${goalStyles.map((g) => styles.find((s) => s.id === g).label).join(' and ')}</p>`;
  const $ = (s) => controls.querySelector(s);

  function clearBricks() { bricks.forEach((b) => { S.scene.remove(b.g); b.g.traverse((o) => { o.geometry?.dispose(); if (o.isCSS2DObject) o.element.remove(); }); }); bricks = []; S.unpickAll(); }

  function setup() {
    clearBricks(); next = 0;
    const ps = parts(record, style);
    const order = ps.map((_, i) => i).sort(() => Math.random() - 0.5);
    ps.forEach((p, i) => {
      const txt = plain(p.h);
      const w = Math.min(4.2, Math.max(1.1, txt.length * 0.07));
      const g = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(w, 0.42, 0.7), S.mat(KCOL[p.k], { roughness: 0.5 }));
      box.position.y = 0.21; box.castShadow = true; g.add(box);
      const lab = S.label(`<span class="brick-k">${esc(KNAME[p.k])}</span><span class="brick-t">${p.h}</span>`, 'brick-label'); lab.position.y = 0.62; g.add(lab);
      const slot = order.indexOf(i);
      g.position.set(((slot % 3) - 1) * 3.3 + (Math.random() - 0.5) * 0.4, 0, 1.4 + Math.floor(slot / 3) * 1.35);
      g.rotation.y = (Math.random() - 0.5) * 0.35;
      if (/<i>/.test(p.h)) box.rotation.z = 0.12;   // italic bricks lean
      S.scene.add(g);
      const b = { p, g, w, i, lab };
      bricks.push(b);
      S.pick(g, () => place(b), (on) => { if (!b.placed) g.position.y = on ? 0.12 : 0; });
    });
    $('#brickBtns').innerHTML = order.map((i) => `<button class="chip-opt" data-b="${i}">${esc(KNAME[ps[i].k])}</button>`).join('');
    controls.querySelectorAll('[data-b]').forEach((btn) => btn.addEventListener('click', () => place(bricks[+btn.dataset.b])));
    const s = styles.find((x) => x.id === style);
    $('#fam').innerHTML = `${esc(s.label)} is an <b>${esc(s.family)}</b> style. In the text you would write <b>${esc(inText(record, style))}</b>.`;
    $('#out').hidden = true;
    draw();
  }

  function draw() {
    const ps = parts(record, style);
    if (next >= ps.length) { $('#stepN').textContent = 'Built'; $('#stepT').innerHTML = 'Reference complete. Try another style — watch which bricks move.'; return; }
    $('#stepN').textContent = `Brick ${next + 1} / ${ps.length}`;
    $('#stepT').innerHTML = next ? `<span class="ref-so-far">${ps.slice(0, next).map((p) => p.h).join(' ')} …</span>` : 'Click the brick that comes first.';
  }

  async function place(b) {
    if (busy || b.placed) return;
    const ps = parts(record, style);
    if (b.i !== next) {
      busy = true;
      const x0 = b.g.position.x;
      await S.tween(380, (k) => { b.g.position.x = x0 + Math.sin(k * Math.PI * 6) * 0.12 * (1 - k); });
      b.g.position.x = x0;
      const want = ps[next].k;
      $('#fb').innerHTML = `<div class="fb no"><b>Not yet.</b> ${fmt(hints[style]?.[want] || `Next comes the ${KNAME[want].toLowerCase()}.`)}</div>`;
      busy = false; return;
    }
    busy = true; b.placed = true;
    // shelf position: wrap into rows
    let x = -SHELF_W / 2, row = 0;
    for (const o of bricks.filter((q) => q.placed && q !== b).sort((a, c) => a.i - c.i)) { x += o.w + 0.15; if (x > SHELF_W / 2 - 0.5) { x = -SHELF_W / 2; row += 1; } }
    if (x + b.w > SHELF_W / 2) { x = -SHELF_W / 2; row += 1; }
    const to = new THREE.Vector3(x + b.w / 2, 0.12, -3.4 + row * 1.1);
    const from = b.g.position.clone(), r0 = b.g.rotation.y;
    await S.tween(520, (k) => { b.g.position.lerpVectors(from, to, k); b.g.position.y += Math.sin(k * Math.PI) * 1.6; b.g.rotation.y = r0 * (1 - k); }, ease.inOut);
    b.lab.element.innerHTML = `<span class="brick-k">${esc(KNAME[b.p.k])}</span>`;
    next += 1;
    controls.querySelector(`[data-b="${b.i}"]`)?.setAttribute('hidden', '');
    $('#fb').innerHTML = '';
    if (next >= ps.length) finish();
    draw(); busy = false;
  }

  function finish() {
    built.add(style);
    const html = reference(record, style, 1);
    $('#out').hidden = false;
    $('#out').innerHTML = `<p class="eyebrow">${esc(styles.find((s) => s.id === style).label)} reference</p><p class="ref-text">${html}</p>
      <div class="row gap"><button class="btn ghost sm" id="copy">Copy</button><span class="muted small">In-text: <b>${esc(inText(record, style))}</b></span></div>`;
    $('#copy').addEventListener('click', () => copy(plain(html)));
    $('#done').textContent = [...built].map((id) => styles.find((s) => s.id === id).label).join(', ');
    $('#gen').hidden = false;
    if (goalStyles.every((g) => built.has(g))) ctx.complete('Built references in both families of style');
  }

  function copy(t) { navigator.clipboard?.writeText(t).then(() => ctx.toast('Copied'), () => ctx.toast('Select the text to copy')); }

  controls.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => {
    if (busy) return;
    style = b.dataset.s;
    controls.querySelectorAll('[data-s]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $('#fb').innerHTML = '';
    setup();
  }));

  $('#doiForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = new FormData(e.target).get('doi');
    const out = $('#genOut');
    out.innerHTML = '<p class="muted small"><span class="spinner"></span> Asking Crossref…</p>';
    try {
      const r = fromCrossref(await crossrefWork(v));
      out.innerHTML = `${styles.map((s) => {
        const h = reference(r, s.id, 1);
        return `<div class="gen-row"><span class="gen-s">${esc(s.label)}</span><p class="ref-text">${h}</p><button class="btn ghost sm" data-copy="${esc(plain(h))}">Copy</button></div>`;
      }).join('')}
        <p class="muted small">In-text: APA <b>${esc(inText(r, 'apa'))}</b> · Harvard <b>${esc(inText(r, 'harvard'))}</b> · IEEE/ACM <b>[1]</b>. Always check the result against the style guide — metadata can be messy.</p>
        <button class="btn ghost sm" id="useIt">Build this one in 3D</button>`;
      out.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', () => copy(b.dataset.copy)));
      out.querySelector('#useIt').addEventListener('click', () => { record = r; setup(); });
    } catch (err) {
      out.innerHTML = `<p class="fb no">${esc(err.message.startsWith('HTTP 404') ? 'Crossref does not know that DOI.' : err.message)}</p>`;
    }
  });

  setup();
  return S;
}
