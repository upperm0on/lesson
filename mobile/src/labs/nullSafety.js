// Lab 2 — The customer with no name (code + phone, 2D).
// The same greeting function in Java and Kotlin, fed a customer whose name is null. Java compiles and crashes
// on the phone; Kotlin refuses to compile until the null is handled; `!!` compiles and crashes like Java.
import { createSvgStage } from '../core/stage2d.js';
import { phone, codeLabLayout } from '../core/phone2d.js';
import { missionList } from '../core/chart2d.js';
import { setCode, lang, syncLang } from '../ui/code.js';
import { store } from '../core/state.js';
import { esc, fmt } from '../ui/format.js';

/** Pure model: does it build, and what does greeting(c) give or throw? Testable in Node. */
export function outcome(language, fix, name) {
  const f = language === 'java' && fix === 'bang' ? 'none' : fix;       // Java has no !!
  if (language === 'kotlin' && f === 'none') return { builds: false };
  if (name != null) return { builds: true, text: `Hello ${name.toUpperCase()}` };
  if (f === 'safe') return { builds: true, text: 'Hello customer' };
  return { builds: true, crash: language === 'java' ? 'java' : 'bang' };
}

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const L = codeLabLayout(canvas);
  if (matchMedia('(min-width: 1081px)').matches) canvas.style.gridTemplateColumns = 'minmax(0, .95fr) minmax(0, 1.05fr)';
  const S = createSvgStage(L.stage, { width: 300, height: 600 });
  const col = (t) => S.color(t);
  let fix = 'none', screen = 'list', current = null, crashed = false, log = [];
  const L_ = () => (lang() === 'java' ? 'java' : 'kotlin');

  L.code.innerHTML = '<div id="nsCode"></div><div id="nsBuild"></div><p class="cl-label">Logcat · package:com.pocketmarket</p><div class="log" id="nsLog" aria-live="polite"></div>';
  const codeEl = L.code.querySelector('#nsCode'), buildEl = L.code.querySelector('#nsBuild'), logEl = L.code.querySelector('#nsLog');

  const snippet = () => {
    const k = L_() === 'kotlin';
    const kLine = {
      none: `${'!! '}    return "Hello " + c.name.uppercase()`,
      safe: '>>     return "Hello " + (c.name?.uppercase() ?: "customer")',
      bang: `${crashed && k ? '!! ' : '>> '}    return "Hello " + c.name!!.uppercase()`,
    }[fix];
    const jMark = crashed && !k ? '!! ' : '>> ';
    const jBody = fix === 'safe'
      ? ['>>     String name = c.getName();', '>>     return "Hello " + (name != null ? name.toUpperCase() : "customer");']
      : [`${jMark}    return "Hello " + c.getName().toUpperCase();`];
    return {
      kotlin: [
        'data class Customer(val name: String?, val owes: Int)',
        '',
        '// CustomerScreen.kt',
        'fun greeting(c: Customer): String {',
        kLine,
        '}',
      ].join('\n'),
      java: [
        'public final class Customer {',
        '    private final String name;   // may be null: nothing says so',
        '    public String getName() { return name; }',
        '}',
        '',
        '// CustomerActivity.java',
        'String greeting(Customer c) {',
        ...jBody,
        '}',
      ].join('\n'),
    };
  };

  const P = phone(S, { cx: 150, cy: 300, height: 590, title: 'Pocket Market', onBack: () => { if (screen === 'greet') { screen = 'list'; drawScreen(); } } });

  function drawScreen() {
    P.clear();
    const o = outcome(L_(), fix, 'x');
    if (!o.builds) {
      P.setTitle('Launcher');
      P.rect(0, 0, P.w, P.h, { fill: 'bg-2', stroke: 'none', r: 0 });
      P.text(P.w / 2, P.h / 2 - 30, '⛔', { anchor: 'middle', size: 30 });
      P.text(P.w / 2, P.h / 2 + 6, 'Build failed — app not installed', { anchor: 'middle', size: 13, weight: 600, fill: 'bad' });
      P.text(P.w / 2, P.h / 2 + 28, 'Kotlin stopped the bug before', { anchor: 'middle', size: 11, fill: 'muted' });
      P.text(P.w / 2, P.h / 2 + 44, 'it could reach a phone.', { anchor: 'middle', size: 11, fill: 'muted' });
      return;
    }
    P.setTitle('Pocket Market');
    if (screen === 'list') {
      P.text(14, 24, 'Customers · tap one', { size: 12, fill: 'muted' });
      D.customers.forEach((c, i) => {
        const y = 36 + i * 64;
        const g = S.el('g', {}, P.screen);
        g.dataset.cust = String(i);
        g.setAttribute('aria-label', `Open customer ${c.name ?? '(no name)'}`);
        P.rect(10, y, P.w - 20, 56, { fill: 'surface', stroke: 'line', r: 10, parent: g });
        P.text(24, y + 24, c.name ?? '(name missing)', { size: 14, weight: 600, fill: c.name ? 'ink' : 'muted', parent: g });
        P.text(24, y + 43, c.owes ? `owes GH₵ ${c.owes}` : 'paid up', { size: 11, fill: 'muted', parent: g });
        P.text(P.w - 24, y + 33, '›', { anchor: 'end', size: 20, fill: 'muted', parent: g });
        S.pick(g, () => tap(i));
      });
    } else {
      const c = D.customers[current];
      const r = outcome(L_(), fix, c.name);
      P.text(14, 26, '‹ Customers', { size: 12, fill: 'accent' });
      P.rect(10, 44, P.w - 20, 150, { fill: 'phone-bar', stroke: 'none', r: 14 });
      P.text(P.w / 2, 108, r.text, { anchor: 'middle', size: 22, weight: 700 });
      P.text(P.w / 2, 140, c.owes ? `You owe GH₵ ${c.owes}` : 'All paid. Thank you!', { anchor: 'middle', size: 13, fill: 'ink-2' });
    }
  }

  function render() {
    setCode(codeEl, snippet(), { compact: true });
    const o = outcome(L_(), fix, 'x');
    buildEl.innerHTML = o.builds
      ? `<div class="fb ok"><b>BUILD SUCCESSFUL</b> Installed on the phone.</div>`
      : `<div class="fb no"><b>BUILD FAILED</b><br><code style="font-size:12px">e: CustomerScreen.kt:5:29 ${esc(D.errors.kotlin)}</code></div>`;
    logEl.innerHTML = log.slice(-10).map(([c, t]) => `<div class="${c}">${esc(t)}</div>`).join('') || '<div class="d">(nothing yet)</div>';
    logEl.scrollTop = logEl.scrollHeight;
    drawScreen();
    syncControls();
  }

  // ── controls
  controls.innerHTML = `
    <ul class="missions" id="ms"></ul>
    <p class="cl-label" style="margin:0">Language</p>
    <div class="toggle-row">
      <button class="chip-opt" data-lang="kotlin">Kotlin</button>
      <button class="chip-opt" data-lang="java">Java</button>
    </div>
    <p class="cl-label" style="margin:0">How greeting() handles a missing name</p>
    <div class="toggle-row">${D.fixes.map((f) => `<button class="chip-opt" data-fix="${f.id}">${esc(f.label)}</button>`).join('')}</div>
    <div class="readout" id="read"></div>`;
  const read = controls.querySelector('#read');
  const say = (h) => { read.innerHTML = fmt(h); };
  const ms = missionList(controls.querySelector('#ms'), [
    { id: 'java', text: 'In **Java** with no check, tap the customer with **no name**. What happens on the phone?' },
    { id: 'kotlin', text: 'Switch to **Kotlin** with no check. Can you even install the app?' },
    { id: 'fix', text: 'Fix it with **?. and ?:** so everyone is greeted, then try **!!** on the nameless customer.' },
  ], () => ctx.complete('You know what null safety buys you.'));
  const seenFix = { safe: false, bang: false };

  function syncControls() {
    controls.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === L_())));
    controls.querySelectorAll('[data-fix]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.fix === fix));
      b.disabled = b.dataset.fix === 'bang' && L_() === 'java';
      b.title = b.disabled ? 'Java has no !! operator' : '';
    });
  }

  function explainBuild() {
    const k = L_() === 'kotlin';
    if (k && fix === 'none') { say(`**Kotlin won’t compile it.** \`name\` is a \`String?\`, so calling \`.uppercase()\` on it directly is an error: “${D.errors.kotlin}”. The bug can’t reach a phone.`); ms.done('kotlin'); return; }
    if (!k && fix === 'none') say('**Java compiles happily.** `getName()` returns a `String` that might be null, and nothing in the type says so. Now tap the customer with no name.');
    else if (fix === 'safe') say(k ? '**Compiles.** `?.` gives null instead of calling on null, and `?:` swaps null for `"customer"`. Tap the nameless customer.' : '**Compiles.** The `!= null` check means `toUpperCase()` is only called on a real string. Tap the nameless customer.');
    else if (fix === 'bang') say('**Compiles.** `!!` tells the compiler “trust me, it’s not null”. The compiler stops checking… Tap the nameless customer.');
  }

  function tap(i) {
    const c = D.customers[i];
    const r = outcome(L_(), fix, c.name);
    if (!r.builds) return;
    if (r.crash) {
      crashed = true;
      const proc = 'Process: com.pocketmarket, PID: 8231';
      log.push(['e', 'E/AndroidRuntime: FATAL EXCEPTION: main'], ['e', proc]);
      if (r.crash === 'java') log.push(['e', D.errors.java], ['e', '    at com.pocketmarket.CustomerActivity.greeting(CustomerActivity.java:8)']);
      else log.push(['e', D.errors.bang]);
      screen = 'list';
      render();
      P.dialog({ title: 'Pocket Market keeps stopping', body: ['The app crashed and closed.'], buttons: [{ label: 'App info', id: 'appinfo', fn: () => {} }, { label: 'Close app', id: 'closeapp', fn: () => { log.push(['i', 'I/ActivityManager: Start proc com.pocketmarket for activity']); crashed = false; render(); } }] });
      if (r.crash === 'java') {
        say('**Crash at run time.** Java compiled the call, and on the phone `getName()` returned **null**, so `toUpperCase()` was called on nothing: a **NullPointerException**. A real customer would see this dialog.');
        ms.done('java');
      } else {
        say('**The same crash, in Kotlin.** `!!` turned the compile error into a run-time **NullPointerException**. You told the compiler to trust you, and you were wrong. Use `?.` and `?:` instead.');
        seenFix.bang = true;
      }
    } else {
      crashed = false;
      log.push(['d', `D/Greeting: ${r.text}`]);
      screen = 'greet'; current = i;
      render();
      say(c.name == null
        ? `**${esc(r.text)}.** No crash: the missing name became the default \`"customer"\`. The app chose what to do *before* it shipped.`
        : `**${esc(r.text)}.** This customer has a name, so every version works. Bugs hide in the rare cases. Press ◁ and try the one with no name.`);
      if (c.name == null && fix === 'safe') seenFix.safe = true;
    }
    if (seenFix.safe && seenFix.bang) ms.done('fix');
  }

  function setLang(l) {
    if (l === 'java' && fix === 'bang') fix = 'none';
    screen = 'list'; crashed = false; P.closeDialog();
    render();
    explainBuild();
  }
  controls.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.lang !== L_()) { store.set({ lang: b.dataset.lang }); syncLang(); }   // the store listener below redraws
    else setLang(b.dataset.lang);
  }));
  // the code block's own Kotlin/Java tabs switch language too
  let lastLang = L_();
  const unsub = store.sub(() => { if (L_() !== lastLang) { lastLang = L_(); setLang(lastLang); } });
  controls.querySelectorAll('[data-fix]').forEach((b) => b.addEventListener('click', () => {
    if (b.disabled) return;
    fix = b.dataset.fix; screen = 'list'; crashed = false; P.closeDialog();
    render();
    explainBuild();
  }));

  render();
  explainBuild();
  return { dispose() { unsub(); S.dispose(); } };
}
