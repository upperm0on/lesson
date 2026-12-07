// Lab 12 — Tilt the phone (3D: the accelerometer really has three axes).
// A phone with its own x, y, z axes sits in a room where gravity points down. The student tilts it
// (sliders or poses) and the panel shows what TYPE_ACCELEROMETER would report: gravity's reaction
// expressed in the PHONE's axes. Then "Markets near me" walks the runtime-permission flow, including
// what Android does after two denials and the fallback the app must offer.
import { createStage, THREE, col } from '../core/stage3d.js';
import { token } from '../core/theme.js';
import { missionList } from '../core/chart2d.js';
import { setCode } from '../ui/code.js';
import { esc, fmt } from '../ui/format.js';

const RAD = Math.PI / 180;

/**
 * Pure model: accelerometer reading (m/s², device axes) for a phone at rest.
 * Orientation: start flat, face up, top edge away from you; pitch = turn about the phone's x axis
 * (top edge rises), roll = turn about the phone's y axis (right edge goes down), yaw = turn about
 * the room's vertical (changes nothing: gravity is vertical).
 * At rest the sensor reports the reaction to gravity: the room's "up" written in phone axes.
 */
export function accel(pitchDeg, rollDeg, g = 9.81) {
  const p = pitchDeg * RAD, r = rollDeg * RAD;
  return { x: -g * Math.cos(p) * Math.sin(r), y: g * Math.sin(p), z: g * Math.cos(p) * Math.cos(r) };
}

/** Pure model of the location-permission flow (Android 11+: two denials = stop asking). */
export function permModel() {
  const s = { granted: false, denials: 0 };
  return {
    s,
    /** What happens when the user taps "Markets near me". */
    tap: () => (s.granted ? 'granted' : s.denials >= 2 ? 'blocked' : s.denials === 1 ? 'rationale' : 'dialog'),
    answer(a) { if (a === 'deny') s.denials += 1; else s.granted = a; return a !== 'deny'; },
    reset() { s.granted = false; s.denials = 0; },
  };
}

const POSES = [
  ['flat', 'Flat on a table', 0, 0],
  ['upright', 'Upright (portrait)', 90, 0],
  ['side', 'On its left side', 0, -90],
  ['down', 'Face down', 0, 180],
];
const TOWNS = { Tamale: ['Tamale Central Market', 'Aboabo Market', 'Lamashegu Market'], Accra: ['Makola Market', 'Agbogbloshie Market', 'Madina Market'], Kumasi: ['Kejetia Market', 'Asafo Market'], 'Cape Coast': ['Kotokuraba Market'] };

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const G = D.g;
  const S = createStage(canvas, { camera: [2.3, 2.7, 5.4], target: [0, 1.15, 0], minDistance: 3, maxDistance: 14, fitAspect: 1.1 });
  S.ground(10, 0);
  const st = { pitch: 35, roll: 20, yaw: -20 };
  const perm = permModel();
  let alive = true;

  // ── the phone: body, screen (a live bubble-level app), and its own axes
  const ph = new THREE.Group();
  ph.position.set(0, 1.1, 0);
  S.scene.add(ph);
  const PW = 0.76, PH = 1.5, PT = 0.09;
  const body = new THREE.Mesh(new THREE.BoxGeometry(PW, PH, PT), S.mat('phone-body', { roughness: 0.4 }));
  body.castShadow = true;
  ph.add(body);
  const scr = document.createElement('canvas'); scr.width = 256; scr.height = 512;
  const tex = new THREE.CanvasTexture(scr); tex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(PW - 0.08, PH - 0.12), new THREE.MeshBasicMaterial({ map: tex }));
  screen.position.z = PT / 2 + 0.002;
  ph.add(screen);
  const axis = (dir, len, tok, name) => {
    const a = new THREE.ArrowHelper(new THREE.Vector3(...dir), new THREE.Vector3(0, 0, 0), len, col(tok).getHex(), 0.14, 0.08);
    a.line.material.linewidth = 2;
    ph.add(a);
    const l = S.label(`<b style="color:var(--${tok})">${name}</b>`, 'pill');
    l.position.set(...dir.map((d) => d * (len + 0.16)));
    ph.add(l);
  };
  axis([1, 0, 0], 0.85, 'bad', 'x');
  axis([0, 1, 0], 1.15, 'good', 'y');
  axis([0, 0, 1], 0.85, 'accent', 'z');

  // gravity, fixed to the room
  const grav = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(-1.6, 2.3, 0), 1.3, col('hot').getHex(), 0.22, 0.13);
  S.scene.add(grav);
  const gl = S.label(`<b>gravity</b><small>${G} m/s² ↓</small>`, 'pill');
  gl.position.set(-1.6, 2.5, 0);
  S.scene.add(gl);

  const qBase = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);   // flat, face up
  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
  function orient() {
    const q = new THREE.Quaternion().setFromAxisAngle(Y, st.yaw * RAD).multiply(qBase)
      .multiply(new THREE.Quaternion().setFromAxisAngle(X, st.pitch * RAD))
      .multiply(new THREE.Quaternion().setFromAxisAngle(Y, st.roll * RAD));
    ph.quaternion.copy(q);
  }

  function drawScreen(a) {
    const g = scr.getContext('2d');
    g.fillStyle = token('phone-screen'); g.fillRect(0, 0, 256, 512);
    g.fillStyle = token('phone-bar'); g.fillRect(0, 0, 256, 60);
    g.fillStyle = token('ink'); g.font = '600 24px Inter, sans-serif'; g.fillText('Level', 18, 40);
    const cx = 128, cy = 250, R = 92;
    g.strokeStyle = token('ink-2'); g.lineWidth = 3;
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(cx, cy, 22, 0, Math.PI * 2); g.stroke();
    // the bubble floats to the high side: towards "up" written in phone axes
    const k = R / G;
    const bx = cx + Math.max(-R, Math.min(R, a.x * k)), by = cy - Math.max(-R, Math.min(R, a.y * k));
    const flat = Math.abs(a.x) < D.flatTol && Math.abs(a.y) < D.flatTol;
    g.fillStyle = token(flat ? 'good' : 'gold'); g.beginPath(); g.arc(bx, by, 18, 0, Math.PI * 2); g.fill();
    g.fillStyle = token('ink'); g.font = '600 22px Inter, sans-serif'; g.textAlign = 'center';
    g.fillText(`x ${a.x.toFixed(1)}  y ${a.y.toFixed(1)}`, 128, 410); g.fillText(`z ${a.z.toFixed(1)}`, 128, 442);
    g.textAlign = 'start';
    tex.needsUpdate = true;
  }

  // ── controls
  const slider = (id, label, hint, min, max) => `<label class="slider"><span>${label} <small>${hint}</small></span><input type="range" id="${id}" min="${min}" max="${max}" step="1"><output id="${id}O"></output></label>`;
  const bar = (k, tok) => `<div style="display:grid;grid-template-columns:18px 1fr 54px;align-items:center;gap:8px">
      <b style="color:var(--${tok})">${k}</b>
      <div style="position:relative;height:14px;background:var(--bg-2);border-radius:7px"><div style="position:absolute;left:50%;top:-2px;bottom:-2px;width:1px;background:var(--ink-2)"></div><div id="b${k}" style="position:absolute;top:2px;height:10px;border-radius:5px;background:var(--${tok})"></div></div>
      <output id="n${k}" style="font-variant-numeric:tabular-nums;text-align:right;font-weight:600"></output></div>`;
  controls.innerHTML = `
    <ul class="missions" id="ms"></ul>
    <div><span class="slot-l">Put the phone…</span><div class="toggle-row">${POSES.map(([id, l]) => `<button class="chip-opt" data-pose="${id}">${esc(l)}</button>`).join('')}</div></div>
    ${slider('pitch', 'Pitch', 'top edge up', -180, 180)}
    ${slider('roll', 'Roll', 'right edge down', -180, 180)}
    ${slider('yaw', 'Yaw', 'turn on the table', -180, 180)}
    <div><span class="slot-l">Accelerometer · m/s² in the phone’s axes</span>
      <div style="display:grid;grid-template-columns:1fr 84px;gap:12px;align-items:center;margin-top:6px">
        <div style="display:flex;flex-direction:column;gap:6px">${bar('x', 'bad')}${bar('y', 'good')}${bar('z', 'accent')}</div>
        <svg viewBox="-42 -42 84 84" width="84" height="84" aria-label="Bubble level"><circle r="38" style="fill:var(--bg-2);stroke:var(--ink-2);stroke-width:1.5"/><circle r="9" style="fill:none;stroke:var(--ink-2);stroke-width:1"/><line x1="-38" x2="38" style="stroke:var(--line)"/><line y1="-38" y2="38" style="stroke:var(--line)"/><circle id="bub" r="7" style="fill:var(--gold)"/></svg>
      </div></div>
    <div class="readout" id="read">Tilt the phone and watch where gravity goes.</div>
    <div><span class="slot-l">Permission · Pocket Market</span><div class="toggle-row" style="margin-top:4px">
      <button class="btn primary" id="nearMe">📍 Markets near me</button>
      <button class="chip-opt" id="resetPerm" title="App info → Permissions → Location → Ask every time">Settings: ask every time</button></div>
      <p class="muted small" id="permState" style="margin-top:6px"></p></div>
    <div id="permCode"></div>`;
  const $ = (q) => controls.querySelector(q);
  const read = $('#read');
  const say = (h) => { read.innerHTML = fmt(h).replace(/`([^`]+)`/g, '<code>$1</code>'); };
  const ms = missionList($('#ms'), [
    { id: 'flat', text: 'Make it a **spirit level**: get the phone flat, so x and y are both near 0.' },
    { id: 'upright', text: 'Stand it **upright**, so gravity moves onto **y**.' },
    { id: 'perm', text: 'Tap **Markets near me** and **Don’t allow**, twice. Tap again: Android stops asking. Reach the app’s **town picker**.' },
  ], () => ctx.complete('You read three axes and handle “no”.'));

  function update() {
    orient();
    const a = accel(st.pitch, st.roll, G);
    for (const k of ['x', 'y', 'z']) {
      const v = a[k], w = Math.min(1, Math.abs(v) / G) * 50;
      const b = $(`#b${k}`);
      b.style.left = `${v >= 0 ? 50 : 50 - w}%`; b.style.width = `${w}%`;
      $(`#n${k}`).textContent = (Math.abs(v) < 0.005 ? 0 : v).toFixed(2);
    }
    const K = 38 / G;
    $('#bub').setAttribute('cx', (Math.max(-31, Math.min(31, a.x * K))).toFixed(1));
    $('#bub').setAttribute('cy', (-Math.max(-31, Math.min(31, a.y * K))).toFixed(1));
    for (const k of ['pitch', 'roll', 'yaw']) { $(`#${k}`).value = Math.round(st[k]); $(`#${k}O`).textContent = `${Math.round(st[k])}°`; }
    drawScreen(a);
    const tol = D.flatTol;
    const flat = Math.abs(a.x) < tol && Math.abs(a.y) < tol;
    if (flat && a.z > 0) say(`**Flat, face up.** x ≈ 0 and y ≈ 0, and all ${G} m/s² sit on **z**, out of the screen. The phone isn’t moving, yet z isn’t 0: the sensor feels gravity.`);
    else if (flat) say(`**Flat, face down.** Gravity is still on z, but now **z ≈ −${G}**: the screen points at the floor.`);
    else if (a.y > G - tol) say(`**Upright.** Gravity moved onto **y ≈ +${G}** (bottom to top of the screen). x and z are near 0.`);
    else if (Math.abs(a.x) > G - tol) say(`**On its ${a.x > 0 ? 'left' : 'right'} side.** Now **x ≈ ${a.x > 0 ? '+' : '−'}${G}**. The axes belong to the phone, so when it turns, gravity moves between them.`);
    else say(`Tilted: gravity is **shared** between axes (x ${a.x.toFixed(1)}, y ${a.y.toFixed(1)}, z ${a.z.toFixed(1)}). The total is still ${Math.hypot(a.x, a.y, a.z).toFixed(2)} m/s². Yaw changes nothing: turning on the table keeps gravity where it was.`);
    if (flat) ms.done('flat');
    if (a.y > G - tol) ms.done('upright');
  }

  let anim = 0;
  async function goTo(p, r) {
    const my = ++anim, from = { ...st };
    await S.tween(700, (k) => { if (my !== anim) return; st.pitch = from.pitch + (p - from.pitch) * k; st.roll = from.roll + (r - from.roll) * k; update(); });
  }
  controls.querySelectorAll('[data-pose]').forEach((b) => b.addEventListener('click', () => {
    const [, , p, r] = POSES.find((x) => x[0] === b.dataset.pose);
    controls.querySelectorAll('[data-pose]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    goTo(p, r);
  }));
  for (const k of ['pitch', 'roll', 'yaw']) $(`#${k}`).addEventListener('input', (e) => { anim++; st[k] = +e.target.value; controls.querySelectorAll('[data-pose]').forEach((x) => x.setAttribute('aria-pressed', 'false')); update(); });

  // ── permission flow: an overlay on the stage (system dialog, rationale, picker, results)
  const ov = document.createElement('div');
  ov.style.cssText = 'position:absolute;right:12px;bottom:12px;width:min(290px,calc(100% - 24px));max-height:62%;overflow:auto;z-index:3;display:none;border-radius:20px';
  canvas.appendChild(ov);
  const card = (inner) => `<div style="background:var(--surface);border-radius:20px;box-shadow:var(--shadow);border:1px solid var(--line);padding:18px 18px 12px">${inner}</div>`;
  const obtn = (attr, label, primary = false) => `<button ${attr} style="display:block;width:100%;margin-top:8px;padding:10px;border-radius:999px;border:1px solid var(--line);background:${primary ? 'var(--accent)' : 'var(--bg-2)'};color:${primary ? 'var(--accent-ink)' : 'var(--accent)'};font:inherit;font-weight:600;cursor:pointer">${label}</button>`;
  let codeHl = 'check';
  function showOv(html) { ov.innerHTML = html; ov.style.display = html ? 'block' : 'none'; wireOv(); }
  function markets(where, how) {
    showOv(card(`<p class="slot-l">${esc(how)}</p><p style="font-weight:600;margin:4px 0 8px">Markets in ${esc(where)}</p>
      <ul style="margin:0;padding-left:18px;line-height:1.6">${TOWNS[where].map((m) => `<li>${esc(m)}</li>`).join('')}</ul>${obtn('data-close', 'Close')}`));
  }
  function picker(blocked) {
    showOv(card(`<p style="font-weight:600;margin:0 0 4px">Pick your town</p><p class="muted small" style="margin:0 0 8px">${blocked ? 'Location is off for Pocket Market. You can still choose a town, or turn location on in Settings.' : 'No problem. Choose a town instead of using location.'}</p>
      <div class="toggle-row">${Object.keys(TOWNS).map((t) => `<button class="chip-opt" data-town="${esc(t)}">${esc(t)}</button>`).join('')}</div>${blocked ? obtn('data-settings', 'Open Settings') : ''}`));
  }
  function systemDialog() {
    codeHl = 'launch'; showCode();
    showOv(card(`<div style="text-align:center;font-size:22px">📍</div>
      <p style="font-weight:600;text-align:center;margin:6px 0 10px;line-height:1.35">Allow <b>Pocket Market</b> to access this device’s approximate location?</p>
      ${obtn('data-perm="while"', 'While using the app')}${obtn('data-perm="once"', 'Only this time')}${obtn('data-perm="deny"', 'Don’t allow')}
      <p class="muted small" style="text-align:center;margin:8px 0 0">Android system dialog</p>`));
  }
  function wireOv() {
    ov.querySelectorAll('[data-perm]').forEach((b) => b.addEventListener('click', () => {
      const a = b.dataset.perm;
      if (a === 'continue') return systemDialog();
      if (a === 'notnow') { codeHl = 'check'; showCode(); picker(false); say('You chose not to ask again right now, so the app goes straight to the **town picker**.'); return; }
      const granted = perm.answer(a);
      codeHl = 'callback'; showCode(); syncPerm();
      if (granted) {
        markets('Tamale', a === 'once' ? 'Approximate location · this time only' : 'Approximate location');
        say(a === 'once' ? '**Only this time**: granted until the user leaves the app; next time Android asks again. `granted = true`, so the app calls `vm.findNearby()`.' : '**While using the app**: granted, and Android remembers. `granted = true` → `vm.findNearby()`. To try the “no” path, reset it with **Settings: ask every time**.');
      } else {
        picker(false);
        say(perm.s.denials === 1
          ? '**Denied once.** The callback gets `granted = false`, so the app shows the **town picker**. Next time, `shouldShowRequestPermissionRationale()` is true: explain *why* before asking again. Tap **Markets near me** again.'
          : '**Denied twice.** Android now treats it as “don’t ask again”: `launch()` will return **false at once, with no dialog**. Tap **Markets near me** again and see.');
      }
    }));
    ov.querySelectorAll('[data-town]').forEach((b) => b.addEventListener('click', () => { markets(b.dataset.town, 'Chosen by hand'); say(`The app works without location: ${esc(b.dataset.town)} was picked from a list.`); }));
    ov.querySelector('[data-close]')?.addEventListener('click', () => showOv(''));
    ov.querySelector('[data-settings]')?.addEventListener('click', () => say('A real app opens **App info** with `Settings.ACTION_APPLICATION_DETAILS_SETTINGS`. Here, use **Settings: ask every time** to reset.'));
  }
  $('#nearMe').addEventListener('click', () => {
    const t = perm.tap();
    if (t === 'granted') { codeHl = 'check'; showCode(); markets('Tamale', 'Approximate location'); say('`checkSelfPermission` returns **PERMISSION_GRANTED**, so there is no dialog: the app goes straight to `vm.findNearby()`.'); }
    else if (t === 'dialog') { systemDialog(); say('The app calls `askLocation.launch(ACCESS_COARSE_LOCATION)` and Android shows **its own** dialog. The app can’t change its words.'); }
    else if (t === 'rationale') {
      codeHl = 'check'; showCode();
      showOv(card(`<p style="font-weight:600;margin:0 0 6px">Find markets near you?</p><p class="muted small" style="margin:0">Pocket Market uses your <b>approximate</b> location only to list markets in your town. It is never shared.</p>${obtn('data-perm="continue"', 'Continue', true)}${obtn('data-perm="notnow"', 'Not now')}`));
      say('This card is the **app’s** rationale, shown because the user said no once. Tap **Continue** to ask again.');
    } else {
      codeHl = 'callback'; showCode();
      picker(true);
      say('**No dialog this time.** After two denials Android stops showing it: the launcher calls back at once with `granted = false`. The app must still work, so it shows the **town picker**.');
      ms.done('perm');
    }
  });
  $('#resetPerm').addEventListener('click', () => { perm.reset(); syncPerm(); showOv(''); codeHl = 'check'; showCode(); say('Reset in Settings: the permission is **not granted** and Android will ask again.'); });
  function syncPerm() {
    const s = perm.s;
    $('#permState').textContent = `ACCESS_COARSE_LOCATION: ${s.granted ? `granted (${s.granted === 'once' ? 'only this time' : 'while using the app'})` : 'not granted'} · denials: ${s.denials}${s.denials >= 2 ? ' → Android won’t ask again' : ''}`;
  }

  function showCode() {
    const h = (k) => (codeHl === k ? '>> ' : '');
    setCode($('#permCode'), {
      kotlin: `val askLocation = rememberLauncherForActivityResult(
    ActivityResultContracts.RequestPermission()
${h('callback')}) { granted -> if (granted) vm.findNearby() else vm.showTownPicker() }

Button(onClick = {
    when {
${h('check')}        ContextCompat.checkSelfPermission(ctx, ACCESS_COARSE_LOCATION) == PERMISSION_GRANTED -> vm.findNearby()
${h('launch')}        else -> askLocation.launch(ACCESS_COARSE_LOCATION)
    }
}) { Text("Markets near me") }`,
      java: `private final ActivityResultLauncher<String> askLocation =
    registerForActivityResult(new ActivityResultContracts.RequestPermission(), granted -> {
${h('callback')}        if (granted) vm.findNearby(); else vm.showTownPicker();
    });

nearMe.setOnClickListener(v -> {
${h('check')}    if (ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_COARSE_LOCATION)
            == PackageManager.PERMISSION_GRANTED) vm.findNearby();
${h('launch')}    else askLocation.launch(Manifest.permission.ACCESS_COARSE_LOCATION);
});`,
    }, { compact: true });
  }

  update(); syncPerm(); showCode();
  const baseDispose = S.dispose;
  S.dispose = () => { alive = false; anim++; tex.dispose(); baseDispose(); };
  return S;
}
