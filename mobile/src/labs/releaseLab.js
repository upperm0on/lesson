// Lab 14 — Will this update install? (code + phone with the package installer, 2D).
// Esi's phone has Pocket Market 1.0 (versionCode 1, signed with Kwame's key, 23 saved items).
// The student picks the signing key and versionCode in build.gradle.kts, taps Install update and
// watches the installer check package, signature and versionCode, then the outcome: refused,
// updated with data kept, or (after uninstalling) installed fresh with the data gone.
import { createSvgStage } from '../core/stage2d.js';
import { phone, codeLabLayout } from '../core/phone2d.js';
import { missionList } from '../core/chart2d.js';
import { setCode } from '../ui/code.js';
import { esc, fmt } from '../ui/format.js';

const PKG = 'com.pocketmarket';
const ITEMS = ['Rice 5 kg', 'Gari 1 olonka', 'Palm oil 1 L', 'Eggs 1 crate', 'Tomatoes 1 box', 'Onions 1 bag'];

/** Pure model: the three checks the package manager makes on an update, in order. */
export function installCheck(installed, apk) {
  const rules = [
    { id: 'pkg', label: `Same package (${PKG})`, ok: true },
    { id: 'sig', label: 'Signed by the same certificate', ok: apk.key === installed.key },
    { id: 'ver', label: `versionCode ${apk.versionCode} ≥ installed ${installed.versionCode}`, ok: apk.versionCode >= installed.versionCode },
  ];
  const fail = rules.find((r) => !r.ok);
  return { rules, fail: fail?.id || null, result: !fail ? 'updated' : fail.id === 'sig' ? 'key' : 'version' };
}

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const L = codeLabLayout(canvas);
  const S = createSvgStage(L.stage, { width: 360, height: 640 });
  const col = (t) => S.color(t);
  const keyLabel = (id) => D.keys.find((k) => k.id === id)?.label || id;

  const fresh = () => ({ ...D.installed });
  const st = { installed: fresh(), key: 'stranger', vc: D.installed.versionCode, vname: '1.1', busy: false, last: null, screen: 'app', failedKey: false };
  let alive = true;

  // ── code column: build.gradle.kts, then the install log
  L.code.innerHTML = '<div id="rlCode" style="flex:none"></div><p class="cl-label">Terminal · adb install -r</p><div class="log" id="rlLog" aria-live="polite" style="flex:none;height:150px"></div>';
  const codeEl = L.code.querySelector('#rlCode'), logEl = L.code.querySelector('#rlLog');
  const logs = [];
  const log = (cls, t) => { logs.push(`<div class="${cls}">${esc(t)}</div>`); logEl.innerHTML = logs.slice(-14).join(''); logEl.scrollTop = logEl.scrollHeight; };

  function snippet() {
    const f = st.last?.fail;
    const sign = {
      'kwame-release': ['            storeFile = file(System.getenv("PM_KEYSTORE"))       // Kwame’s release keystore', '            keyAlias = "pocketmarket"'],
      debug: ['            storeFile = file(System.getProperty("user.home") + "/.android/debug.keystore")   // the shared debug key', '            keyAlias = "androiddebugkey"'],
      stranger: ['            storeFile = file("new-release.jks")                  // a NEW keystore: a different key', '            keyAlias = "upload"'],
    }[st.key];
    return {
      any: [
        'android {',
        '    defaultConfig {',
        `        applicationId = "${PKG}"`,
        `${f === 'ver' ? '!! ' : '>> '}        versionCode = ${st.vc}          // must never go down; Play needs it higher every release (installed: ${st.installed.versionCode})`,
        `        versionName = "${st.vname.replace(/"/g, '')}"        // only a label`,
        '    }',
        '    signingConfigs {',
        '        create("release") {',
        `${f === 'sig' ? '!! ' : ''}${sign[0]}`,
        '            storePassword = System.getenv("PM_STORE_PASS")',
        sign[1],
        '            keyPassword = System.getenv("PM_KEY_PASS")',
        '        }',
        '    }',
        '    buildTypes { release { signingConfig = signingConfigs.getByName("release") } }',
        '}',
      ].join('\n'),
      label: 'app/build.gradle.kts',
    };
  }

  // ── stage: phone (top), the installer's three checks (bottom)
  const P = phone(S, { cx: 180, cy: 236, height: 440, title: 'Pocket Market', onLayout: () => drawScreen() });
  const checksG = S.group();
  S.el('text', { x: 14, y: 490, style: `font-size:13px;font-weight:600;fill:${col('ink')}`, text: 'What the phone checks before updating' }, checksG);
  const checkBody = S.group(checksG);

  function drawChecks(rules = null, shown = 0) {
    S.clear(checkBody);
    const list = rules || installCheck(st.installed, { key: st.key, versionCode: st.vc }).rules;
    list.forEach((r, i) => {
      const y = 502 + i * 42;
      const known = rules && i < shown;
      const tok = !known ? 'muted' : r.ok ? 'good' : 'bad';
      S.el('rect', { x: 14, y, width: 332, height: 34, rx: 8, style: `fill:${col('surface')};stroke:${col(known ? tok : 'line')};stroke-width:1.5` }, checkBody);
      S.el('text', { x: 28, y: y + 23, style: `font-size:16px;font-weight:700;fill:${col(tok)}`, text: !known ? '·' : r.ok ? '✓' : '✕' }, checkBody);
      S.el('text', { x: 50, y: y + 22, style: `font-size:13px;fill:${col(known ? 'ink' : 'muted')}`, text: `${i + 1}. ${r.label}` }, checkBody);
    });
  }

  function drawScreen() {
    if (!P.screen) return;
    P.clear();
    const I = st.installed;
    if (st.screen === 'installer') {
      P.setTitle('Package installer');
      P.rect(14, 16, 44, 44, { fill: 'accent', stroke: 'none', r: 12 });
      P.text(36, 45, 'PM', { anchor: 'middle', size: 15, weight: 700, fill: 'accent-ink' });
      P.text(70, 34, 'Pocket Market', { size: 15, weight: 600 });
      P.text(70, 52, `version ${st.vname} · code ${st.vc}`, { size: 11, fill: 'muted' });
      P.text(14, 96, 'Do you want to update this app?', { size: 13 });
      P.text(14, 116, 'Your existing data will not be lost.', { size: 11, fill: 'muted' });
      P.rect(14, 140, P.w - 28, 6, { fill: 'bg-2', stroke: 'none', r: 3 });
      st.bar = P.rect(14, 140, 0, 6, { fill: 'accent', stroke: 'none', r: 3 });
      P.text(P.w / 2, 170, 'Checking…', { anchor: 'middle', size: 12, fill: 'muted' });
      return;
    }
    if (st.screen === 'empty') {
      P.setTitle('Launcher');
      P.rect(0, 0, P.w, P.h, { fill: 'bg-2', stroke: 'none', r: 0 });
      P.text(P.w / 2, P.h / 2, 'Pocket Market uninstalled', { anchor: 'middle', size: 13, fill: 'muted' });
      P.text(P.w / 2, P.h / 2 + 20, 'Its data was deleted with it', { anchor: 'middle', size: 11, fill: 'bad' });
      return;
    }
    P.setTitle('Pocket Market');
    P.text(14, 24, `v${I.versionName} · versionCode ${I.versionCode}`, { size: 11, fill: 'muted' });
    P.text(14, 40, `signed with: ${keyLabel(I.key)}`, { size: 11, fill: I.key === D.installed.key ? 'muted' : 'warn' });
    P.text(14, 70, 'Esi’s saved items', { size: 14, weight: 600 });
    P.text(P.w - 14, 70, String(I.items), { size: 22, weight: 700, anchor: 'end', fill: I.items ? 'good' : 'bad' });
    if (!I.items) {
      P.text(P.w / 2, 150, 'Nothing saved yet', { anchor: 'middle', size: 13, fill: 'muted' });
      P.text(P.w / 2, 170, '23 items were lost on uninstall', { anchor: 'middle', size: 11, fill: 'bad' });
    } else {
      ITEMS.forEach((n, i) => { P.rect(10, 84 + i * 36, P.w - 20, 30, { fill: 'surface' }); P.text(20, 104 + i * 36, n, { size: 12 }); });
      P.text(P.w / 2, 84 + ITEMS.length * 36 + 18, `… and ${I.items - ITEMS.length} more`, { anchor: 'middle', size: 11, fill: 'muted' });
    }
  }

  function render() {
    drawScreen();
    if (!st.busy) drawChecks(st.last?.rules || null, st.last ? 3 : 0);
    setCode(codeEl, snippet(), { compact: true });
    controls.querySelectorAll('[data-key]').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.key === st.key)); b.disabled = st.busy; });
    $('#vc').textContent = st.vc;
    $('#vcDown').disabled = st.busy || st.vc <= 1;
    $('#vcUp').disabled = st.busy || st.vc >= 3;
    $('#install').disabled = st.busy || st.screen === 'empty';
    $('#uninstall').hidden = !(st.last?.result === 'key');
    $('#uninstall').disabled = st.busy;
    $('#reset').disabled = st.busy;
    $('#esi').textContent = `Esi’s phone: Pocket Market ${st.installed.versionName} (code ${st.installed.versionCode}, ${keyLabel(st.installed.key)}), ${st.installed.items} items`;
  }

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function install() {
    const apk = { key: st.key, versionCode: st.vc, versionName: st.vname };
    const res = installCheck(st.installed, apk);
    st.busy = true; st.last = null; st.screen = 'installer'; render();
    log('i', `$ adb install -r app-release.apk      # code ${apk.versionCode}, ${keyLabel(apk.key)}`);
    log('d', 'Performing Streamed Install');
    say('The package installer compares the new APK with the installed one…');
    drawChecks(res.rules, 0);
    const n = res.fail ? res.rules.findIndex((r) => r.id === res.fail) + 1 : 3;
    for (let i = 1; i <= n; i++) {
      await wait(480);
      if (!alive) return;
      if (st.bar) st.bar.setAttribute('width', ((P.w - 28) * i) / 3);
      drawChecks(res.rules, i);
    }
    await wait(350);
    if (!alive) return;
    st.busy = false; st.last = res; st.screen = 'app';
    if (res.result === 'updated') {
      const prevCode = st.installed.versionCode;
      st.installed = { ...st.installed, versionName: apk.versionName, versionCode: apk.versionCode };
      log('i', 'Success');
      render();
      P.snack(`App ${apk.versionCode > prevCode ? 'updated' : 'reinstalled'} · ${st.installed.items} items kept`);
      if (apk.versionCode === prevCode) {
        say(`**Reinstalled, not updated.** Same key and the same versionCode ${apk.versionCode}: a sideloaded APK may replace itself, so Esi keeps her data. But **Google Play rejects any versionCode it has already seen**, so a real release must raise it.`);
      } else {
        say(`**App updated.** Same key and versionCode ${apk.versionCode} > ${prevCode}, so Android **replaced the code and kept the data**: Esi still has her **${st.installed.items} items**. (versionName “${esc(apk.versionName)}” is only a label.)`);
        if (st.installed.items === D.installed.items && st.installed.key === D.installed.key) ms.done('ok');
      }
    } else if (res.result === 'key') {
      log('e', `adb: failed to install app-release.apk: Failure [${D.errors.key}]`);
      render();
      P.dialog({ title: 'App not installed', body: ['App not installed as package', 'conflicts with an existing', 'package.'], buttons: [{ label: 'OK', id: 'ok' }] });
      say(`**Refused: the signatures don’t match.** The installed app was sealed with **${esc(keyLabel(st.installed.key))}**; this APK with **${esc(keyLabel(apk.key))}**. Android won’t let anyone else “update” Esi’s app, even with the same package name. The only way in is to **uninstall first**, which deletes her data.`);
      ms.done('key');
    } else {
      log('e', `adb: failed to install app-release.apk: Failure [${D.errors.version}]`);
      render();
      P.dialog({ title: 'App not installed', body: [`versionCode ${apk.versionCode} is lower`, `than the installed ${st.installed.versionCode}.`], buttons: [{ label: 'OK', id: 'ok' }] });
      say(`**Refused: that would be a downgrade.** The key matches, but ${apk.versionCode} is lower than the installed ${st.installed.versionCode}. Changing versionName to “${esc(apk.versionName)}” doesn’t help: Android compares the **number**. Raise versionCode.`);
      if (apk.key === st.installed.key) ms.done('version');
    }
  }

  async function uninstallAnyway() {
    st.busy = true; render();
    log('i', `$ adb uninstall ${PKG}`); log('d', 'Success');
    st.screen = 'empty'; drawScreen();
    say(`Uninstalled. Android deleted the app **and its data**: Esi’s ${st.installed.items} items are gone.`);
    await wait(900);
    if (!alive) return;
    log('i', '$ adb install app-release.apk'); log('d', 'Performing Streamed Install'); log('i', 'Success');
    st.installed = { versionName: st.vname, versionCode: st.vc, key: st.key, items: 0 };
    st.screen = 'app'; st.busy = false; st.last = null;
    render();
    say(`It installed, as a **new** app signed with ${esc(keyLabel(st.key))}, with **0 items**. That is what a lost key costs your users. From now on, only this key can update it. Press **Reset Esi’s phone** to try again.`);
  }

  // ── controls
  controls.innerHTML = `
    <p class="muted small" id="esi"></p>
    <ul class="missions" id="ms"></ul>
    <div><span class="slot-l">Sign the release with</span><div class="toggle-row">${D.keys.map((k) => `<button class="chip-opt" data-key="${esc(k.id)}">${esc(k.label)}</button>`).join('')}</div></div>
    <div style="display:flex;gap:16px;align-items:end;flex-wrap:wrap">
      <div><span class="slot-l">versionCode</span><div class="toggle-row" style="align-items:center">
        <button class="chip-opt" id="vcDown" aria-label="Lower versionCode">−</button><b id="vc" style="min-width:2ch;text-align:center;font-size:var(--step-1)"></b><button class="chip-opt" id="vcUp" aria-label="Raise versionCode">+</button></div></div>
      <label><span class="slot-l">versionName</span><br><input id="vname" style="width:90px;padding:6px 10px;border:1.5px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);font:inherit" value="1.1" maxlength="10"></label>
    </div>
    <div class="toggle-row"><button class="btn primary" id="install">Install update</button>
      <button class="btn danger" id="uninstall" hidden>Uninstall and install anyway</button></div>
    <div class="toggle-row"><button class="chip-opt" id="reset">Reset Esi’s phone</button></div>
    <div class="readout" id="read">Choose a key and a versionCode, then tap <b>Install update</b>.</div>`;
  const $ = (q) => controls.querySelector(q);
  const read = $('#read');
  const say = (h) => { read.innerHTML = fmt(h); };
  const ms = missionList($('#ms'), [
    { id: 'key', text: 'Sign with a **different key** and try to install. What does Android say?' },
    { id: 'version', text: 'Use **Kwame’s key** with a **lower versionCode (1)**. Does it install?' },
    { id: 'ok', text: 'Ship a **valid update** that keeps Esi’s **23 items**.' },
  ], () => ctx.complete('You can ship an update that installs.'));

  controls.querySelectorAll('[data-key]').forEach((b) => b.addEventListener('click', () => { st.key = b.dataset.key; st.last = null; render(); say(st.key === D.installed.key ? 'Kwame’s release key: the same seal as the installed app.' : st.key === 'debug' ? 'The **debug key** is created by Android Studio on every computer. Apps signed with it should never reach real users.' : 'A brand-new keystore, as if Kwame had lost his and made another.'); }));
  $('#vcDown').addEventListener('click', () => { st.vc = Math.max(1, st.vc - 1); st.last = null; render(); });
  $('#vcUp').addEventListener('click', () => { st.vc = Math.min(3, st.vc + 1); st.last = null; render(); });
  $('#vname').addEventListener('input', (e) => { st.vname = e.target.value.trim() || '1.1'; render(); });
  $('#install').addEventListener('click', () => install());
  $('#uninstall').addEventListener('click', () => uninstallAnyway());
  $('#reset').addEventListener('click', () => { st.installed = fresh(); st.last = null; st.screen = 'app'; P.closeDialog(); render(); say('Esi’s phone is back to Pocket Market 1.0 with 23 items, signed with Kwame’s key.'); });

  render();
  const baseDispose = S.dispose;
  S.dispose = () => { alive = false; baseDispose(); };
  return S;
}
