// Lab 1 — Open the APK (2D, no phone).
// An APK is a ZIP file tree with sizes, like Android Studio's APK Analyzer. The student changes what goes
// into the build (a photo, a library, WebP, debug vs release with R8) and watches which entries grow or shrink.
// They also search for their source code and find it isn't there: only DEX bytecode is.
import { createSvgStage } from '../core/stage2d.js';
import { codeLabLayout } from '../core/phone2d.js';
import { missionList } from '../core/chart2d.js';
import { setCode } from '../ui/code.js';
import { esc, fmt } from '../ui/format.js';

/** Pure model: the APK's entries for a build configuration (sizes in KB). Testable in Node. */
export function apkEntries(D, { photo = false, library = false, webp = false, release = false } = {}) {
  const r8 = D.r8;
  const rows = D.base.map((b) => ({ ...b, appKb: b.kb, libKb: 0 }));
  const dex = rows.find((r) => r.kind === 'dex');
  if (library) dex.libKb = D.library.dexKb;
  if (release) {
    dex.appKb = Math.round(dex.appKb * r8.dexKeep);          // isMinifyEnabled: unused code removed, names shortened
    dex.libKb = Math.round(dex.libKb * r8.libKeep);
    const arsc = rows.find((r) => r.path === 'resources.arsc');
    arsc.appKb = Math.round(arsc.appKb * r8.arscKeep);       // isShrinkResources: unused resources dropped
  }
  rows.forEach((r) => { r.kb = r.appKb + r.libKb; });
  if (photo) {
    const kb = webp ? D.photo.webpKb : D.photo.kb;
    const p = { path: webp ? D.photo.path.replace(/\.jpe?g$/, '.webp') : D.photo.path, kb, appKb: kb, libKb: 0, kind: 'img', note: webp ? 'The same photo, re-encoded as WebP' : 'A 2 MB JPEG straight from the camera' };
    rows.splice(rows.findIndex((r) => r.path.startsWith('res/mipmap')) + 1, 0, p);
  }
  const total = rows.reduce((a, r) => a + r.kb, 0);
  return { rows, total };
}
export const mb = (kb) => kb / 1024;
export const sizeLabel = (kb) => (kb >= 1024 ? `${(kb / 1024).toFixed(2)} MB` : `${Math.round(kb)} KB`);

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const L = codeLabLayout(canvas);
  if (matchMedia('(min-width: 1081px)').matches) canvas.style.gridTemplateColumns = 'minmax(0, .8fr) minmax(0, 1.2fr)';
  const S = createSvgStage(L.stage, { width: 460, height: 600 });
  const col = (t) => S.color(t);
  const cfg = { photo: false, library: false, webp: false, release: false };
  const seen = { search: false, dex: false };
  let showDex = false, searchMsg = null, prev = apkEntries(D, cfg);
  const LIMIT_KB = 2.5 * 1024;

  // ── code column: the Gradle file that decides what goes into the APK
  L.code.innerHTML = '<div id="apkCode"></div><p class="cl-label">Build output</p><div class="log" id="apkLog" aria-live="polite"></div>';
  const codeEl = L.code.querySelector('#apkCode'), logEl = L.code.querySelector('#apkLog');
  const gradle = (changed) => {
    const m = (k) => (changed === k ? '>> ' : '');
    return {
      label: 'app/build.gradle.kts',
      any: [
        'android {',
        '  namespace = "com.pocketmarket"',
        '  defaultConfig { minSdk = 24 }',
        '  buildTypes {',
        '    release {',
        `${m('release')}      isMinifyEnabled = ${cfg.release}    // R8`,
        `${m('release')}      isShrinkResources = ${cfg.release}`,
        '      proguardFiles(…)',
        '    }',
        '  }',
        '}',
        'dependencies {',
        '  implementation(libs.compose.ui)',
        ...(cfg.library ? [
          `${m('library')}  implementation("com.squareup.retrofit2:retrofit:2.11.0")`,
          `${m('library')}  implementation("com.squareup.retrofit2:converter-gson:2.11.0")`,
        ] : ['  // no networking library yet']),
        '}',
        ...(cfg.photo ? ['', `${m('photo')}// + res/drawable/${cfg.webp ? 'market.webp' : 'market.jpg'}`] : []),
      ].join('\n'),
    };
  };

  // ── stage: total size, then the file tree with size bars, then a detail panel (classes / search)
  const head = S.group(), tree = S.group(), detail = S.group();

  function draw() {
    const { rows, total } = apkEntries(D, cfg);
    const prevBy = Object.fromEntries(prev.rows.map((r) => [r.path.replace('.webp', '.jpg'), r.kb]));
    S.clear(head); S.clear(tree); S.clear(detail);
    const name = cfg.release ? 'app-release.apk' : 'app-debug.apk';
    S.el('text', { x: 14, y: 22, style: `font-size:13px;fill:${col('muted')}`, text: `${name}  ·  APK Analyzer` }, head);
    const under = total <= LIMIT_KB;
    const big = S.el('text', { x: 14, y: 62, style: `font-size:36px;font-weight:700;fill:${col(cfg.release && under ? 'good' : 'ink')}`, text: sizeLabel(total) }, head);
    const dT = total - prev.total;
    let bigW = sizeLabel(total).length * 23;
    try { bigW = big.getComputedTextLength() || bigW; } catch { /* not laid out */ }
    if (Math.abs(dT) >= 1) S.el('text', { x: 24 + bigW, y: 60, style: `font-size:15px;font-weight:600;fill:${col(dT > 0 ? 'bad' : 'good')}`, text: `${dT > 0 ? '+' : '−'}${sizeLabel(Math.abs(dT))}` }, head);
    S.el('text', { x: 450, y: 22, 'text-anchor': 'end', style: `font-size:12px;fill:${col('muted')}`, text: 'Mission 3 target' }, head);
    S.el('text', { x: 450, y: 40, 'text-anchor': 'end', style: `font-size:13px;font-weight:600;fill:${col(under ? 'good' : 'ink-2')}`, text: `under 2.50 MB ${under ? '✓' : ''}` }, head);

    // the bar scale is fixed (0 … 9 MB) so growing and shrinking is visible across changes
    const maxKb = 8 * 1024, x0 = 14, barX = 196, barW = 160, top = 88, rowH = 34;
    const sx = (kb) => (kb / maxKb) * barW;
    S.el('text', { x: x0, y: top, style: `font-size:11px;font-weight:600;fill:${col('muted')}`, text: 'FILE' }, tree);
    S.el('text', { x: barX, y: top, style: `font-size:11px;font-weight:600;fill:${col('muted')}`, text: 'SIZE (bar: 0 – 8 MB)' }, tree);
    rows.forEach((r, i) => {
      const y = top + 12 + i * rowH;
      const g = S.el('g', {}, tree);
      const isDex = r.kind === 'dex';
      S.el('rect', { x: 6, y: y - 2, width: 448, height: rowH - 4, rx: 6, style: `fill:${col(isDex && showDex ? 'code-hl' : 'surface')};stroke:${col('line')}` }, g);
      const icon = { manifest: '📄', dex: '⚙', res: '🗂', img: '🖼', other: '📁', sig: '🔏' }[r.kind] || '📁';
      S.el('text', { x: x0 + 2, y: y + 20, style: `font-size:13px;fill:${col('ink')}`, text: `${icon} ${r.path.replace(' (app icons)', ' (icons)').replace(' (signature)', '').replace(' (metadata)', '')}` }, g);
      const w1 = Math.max(1.5, sx(r.appKb)), w2 = sx(r.libKb);
      S.el('rect', { x: barX, y: y + 8, width: w1, height: 14, rx: 3, style: `fill:${col(r.kind === 'img' ? 'hot' : isDex ? 'accent' : 'ink-2')}` }, g);
      if (w2 > 0) S.el('rect', { x: barX + w1, y: y + 8, width: w2, height: 14, rx: 3, style: `fill:${col('part-find')}` }, g);
      S.el('text', { x: Math.min(barX + w1 + w2 + 5, 334), y: y + 20, style: `font-size:12px;font-weight:600;fill:${col('ink')}`, text: sizeLabel(r.kb) }, g);
      const was = prevBy[r.path.replace('.webp', '.jpg')];
      const d = was == null ? r.kb : r.kb - was;
      if (Math.abs(d) >= 1) S.el('text', { x: 450, y: y + 20, 'text-anchor': 'end', style: `font-size:11px;font-weight:600;fill:${col(d > 0 ? 'bad' : 'good')}`, text: `${d > 0 ? '+' : '−'}${sizeLabel(Math.abs(d))}` }, g);
      if (isDex) { g.dataset.entry = 'dex'; g.setAttribute('aria-label', 'Open classes.dex'); S.pick(g, () => openDex()); }
    });
    const legendY = top + 12 + rows.length * rowH + 6;
    [['accent', 'app + Compose code'], ['part-find', 'library code'], ['hot', 'image'], ['ink-2', 'other']].forEach(([c, t], i) => {
      const lx = 14 + [0, 140, 250, 330][i];
      S.el('rect', { x: lx, y: legendY, width: 10, height: 10, rx: 2, style: `fill:${col(c)}` }, tree);
      S.el('text', { x: lx + 14, y: legendY + 9, style: `font-size:10.5px;fill:${col('muted')}`, text: t }, tree);
    });

    // detail panel: classes inside classes.dex, or the search result
    const dy = legendY + 22;
    if (showDex || searchMsg) {
      S.el('rect', { x: 6, y: dy, width: 448, height: 600 - dy - 6, rx: 10, style: `fill:${col('bg-2')};stroke:${col('line')}` }, detail);
    }
    if (searchMsg) {
      S.el('text', { x: 16, y: dy + 22, style: `font-size:13px;font-weight:600;fill:${col('bad')}`, text: `🔍 ${D.searchFor.join(', ')}: 0 matches` }, detail);
      S.el('text', { x: 16, y: dy + 40, style: `font-size:12px;fill:${col('ink-2')}`, text: 'Source files are compiled, never packed into the APK.' }, detail);
    }
    if (showDex) {
      const cy = dy + (searchMsg ? 62 : 22);
      const list = cfg.release ? D.r8Classes : D.dexClasses;
      S.el('text', { x: 16, y: cy, style: `font-size:13px;font-weight:600;fill:${col('ink')}`, text: `classes.dex: ${cfg.release ? 'after R8 (names shortened)' : 'debug (every class, full names)'}` }, detail);
      list.forEach((c, i) => {
        const yy = cy + 20 + i * 18;
        if (yy > 592) return;
        const mine = c.includes('pocketmarket');
        S.el('text', { x: 26, y: yy, style: `font-size:12px;font-family:ui-monospace,Menlo,Consolas,monospace;fill:${col(c.startsWith('…') ? 'muted' : mine ? 'accent' : 'ink-2')};font-weight:${mine ? 600 : 400}`, text: c }, detail);
      });
      if (cfg.library && !cfg.release && cy + 20 + list.length * 18 < 592) S.el('text', { x: 26, y: cy + 20 + list.length * 18, style: `font-size:12px;font-family:ui-monospace,Menlo,Consolas,monospace;fill:${col('part-find')}`, text: 'retrofit2.Retrofit, okhttp3.OkHttpClient, …' }, detail);
    }
  }

  function render(changed) {
    draw();
    setCode(codeEl, gradle(changed), { compact: true });
    const { total } = apkEntries(D, cfg);
    logEl.innerHTML = [
      `<div class="i">&gt; Task :app:assemble${cfg.release ? 'Release' : 'Debug'}</div>`,
      cfg.release ? '<div class="d">&gt; Task :app:minifyReleaseWithR8</div><div class="d">&gt; Task :app:shrinkReleaseRes</div>' : '<div class="d">&gt; Task :app:mergeDexDebug</div>',
      `<div class="d">&gt; Task :app:package${cfg.release ? 'Release' : 'Debug'}</div>`,
      `<div class="i">BUILD SUCCESSFUL · ${esc(cfg.release ? 'app-release.apk' : 'app-debug.apk')} ${esc(sizeLabel(total))}</div>`,
    ].join('');
    sync();
  }

  // ── controls
  controls.innerHTML = `
    <ul class="missions" id="ms"></ul>
    <p class="cl-label" style="margin:0">Put into the app</p>
    <div class="toggle-row">
      <button class="chip-opt" data-opt="photo" aria-pressed="false">Add 2 MB photo <small>market.jpg</small></button>
      <button class="chip-opt" data-opt="library" aria-pressed="false">Add library <small>Retrofit + OkHttp</small></button>
      <button class="chip-opt" data-opt="webp" aria-pressed="false">Convert photo to WebP</button>
    </div>
    <p class="cl-label" style="margin:0">Build type</p>
    <div class="toggle-row">
      <button class="chip-opt" data-build="debug" aria-pressed="true">debug</button>
      <button class="chip-opt" data-build="release" aria-pressed="false">release (R8 on)</button>
    </div>
    <div class="toggle-row">
      <button class="btn chip" id="search">🔍 Search the APK for MainActivity.kt</button>
      <button class="btn chip" id="openDex">Open classes.dex</button>
    </div>
    <div class="readout" id="read">This is the debug APK of Pocket Market. Look for your source code first.</div>`;
  const read = controls.querySelector('#read');
  const say = (h) => { read.innerHTML = fmt(h); };
  const ms = missionList(controls.querySelector('#ms'), [
    { id: 'look', text: '**Search** the APK for your source file, then **open classes.dex**. Where did your code go?' },
    { id: 'grow', text: 'Add the **photo** and the **library**. Which entries grew, and by how much?' },
    { id: 'shrink', text: 'Keep both, build **release** with R8 and get the APK **under 2.5 MB**.' },
  ], () => ctx.complete('You can read an APK.'));

  function sync() {
    controls.querySelectorAll('[data-opt]').forEach((b) => b.setAttribute('aria-pressed', String(cfg[b.dataset.opt])));
    controls.querySelector('[data-opt="webp"]').disabled = !cfg.photo;
    controls.querySelectorAll('[data-build]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.build === 'release') === cfg.release)));
    controls.querySelector('#openDex').textContent = showDex ? 'Close classes.dex' : 'Open classes.dex';
  }
  function checkMissions() {
    if (seen.search && seen.dex) ms.done('look');
    if (cfg.photo && cfg.library) ms.done('grow');
    const { total } = apkEntries(D, cfg);
    if (cfg.photo && cfg.library && cfg.release && total <= LIMIT_KB) ms.done('shrink');
  }
  function change(k, changed) {
    prev = apkEntries(D, cfg);
    k();
    render(changed);
    checkMissions();
  }
  function openDex() {
    showDex = !showDex;
    if (showDex) seen.dex = true;
    prev = apkEntries(D, cfg);
    render();
    if (showDex) say(cfg.release
      ? 'After R8, most classes are **gone** (never called) and the rest have **short names** like `a.a`. Classes the system must find by name, like `MainActivity` from the manifest, keep theirs.'
      : 'Here is your code: `com.pocketmarket.MainActivity` is a **class in DEX bytecode**, next to thousands of Compose and Kotlin library classes. No `.kt` text, only compiled instructions for ART.');
    checkMissions();
  }

  controls.querySelectorAll('[data-opt]').forEach((b) => b.addEventListener('click', () => {
    const o = b.dataset.opt;
    if (o === 'webp' && !cfg.photo) return;
    const before = apkEntries(D, cfg).total;
    change(() => { cfg[o] = !cfg[o]; if (o === 'photo' && !cfg.photo) cfg.webp = false; }, o === 'webp' ? 'photo' : o);
    const after = apkEntries(D, cfg).total, d = after - before;
    const delta = `${d >= 0 ? '+' : '−'}${sizeLabel(Math.abs(d))}`;
    if (o === 'photo') say(cfg.photo ? `**${delta}.** A new entry, \`${D.photo.path}\`, is copied in byte for byte. Images are already compressed, so the ZIP can’t squeeze it.` : `Photo removed: ${delta}.`);
    if (o === 'library') say(cfg.library ? `**${delta}**, all of it inside **classes.dex** (the teal part). A library arrives as compiled code and is merged into your DEX.` : `Library removed: ${delta}.`);
    if (o === 'webp') say(cfg.webp ? `**${delta}.** WebP stores the same picture in about a fifth of the bytes. R8 can’t do this for you: it removes unused files, it doesn’t re-encode used ones.` : `Back to the JPEG: ${delta}.`);
  }));
  controls.querySelectorAll('[data-build]').forEach((b) => b.addEventListener('click', () => {
    const rel = b.dataset.build === 'release';
    if (rel === cfg.release) return;
    const before = apkEntries(D, cfg).total;
    change(() => { cfg.release = rel; }, 'release');
    const after = apkEntries(D, cfg).total, d = after - before;
    const delta = `${d >= 0 ? '+' : '−'}${sizeLabel(Math.abs(d))}`;
    if (rel) {
      const left = after - LIMIT_KB;
      say(`**Release + R8: ${delta}.** classes.dex keeps only code that is reachable (about ${Math.round(D.r8.dexKeep * 100)}% of yours, ${Math.round(D.r8.libKeep * 100)}% of the library) and resources.arsc drops unused entries.${cfg.photo && after > LIMIT_KB ? ` Still **${sizeLabel(left)} too big**: R8 can’t shrink a photo your app uses. What else could?` : ''}${!(cfg.photo && cfg.library) ? ' (Mission 3 needs the photo and the library in the app: the shop needs them.)' : ''}`);
    } else say(`**Debug: ${delta}.** No shrinking: every class from every library is packed, so you can debug quickly. Debug APKs are always bigger.`);
  }));
  controls.querySelector('#search').addEventListener('click', () => {
    searchMsg = true; seen.search = true;
    prev = apkEntries(D, cfg);
    render();
    say('**0 matches.** An APK never contains `.kt` or `.java` files. `kotlinc`/`javac` turned them into bytecode, and **D8** turned that into **DEX**. Open **classes.dex** to find what is left of `MainActivity`.');
    checkMissions();
  });
  controls.querySelector('#openDex').addEventListener('click', openDex);

  render();
  return S;
}
