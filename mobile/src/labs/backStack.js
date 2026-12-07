// Lab 7 — The back stack (code + phone, 2D).
// The phone shows only the top screen; beside it the back stack is drawn as a pile of cards (bottom = Home).
// The student navigates, presses Back, and flips two settings: what Save does (navigate forward vs popBackStack)
// and how the Basket tab navigates (plain vs launchSingleTop), and watches cards get pushed, popped or duplicated.
import { createSvgStage } from '../core/stage2d.js';
import { phone, codeLabLayout } from '../core/phone2d.js';
import { missionList } from '../core/chart2d.js';
import { setCode } from '../ui/code.js';
import { esc, fmt } from '../ui/format.js';

const START_PRICES = [85, 42];   // GH₵ prices for data.items, in order

/** Pure model of a NavController-style back stack (testable in Node). */
export function createNav(items, { saveMode = 'navigate', tabMode = 'plain' } = {}) {
  let uid = 0;
  const s = { stack: [], saveMode, tabMode, prices: {}, closed: false };
  items.forEach((it, i) => { s.prices[it.id] = START_PRICES[i] ?? 50; });
  const mk = (e) => ({ uid: ++uid, ...e });
  s.stack.push(mk({ r: 'home' }));
  const top = () => s.stack[s.stack.length - 1];
  const route = (e) => (e.r === 'item' || e.r === 'edit' ? `${e.r}/${e.id}` : e.r);
  return {
    s, top, route,
    open(id) { s.stack.push(mk({ r: 'item', id })); return { op: 'push', e: top() }; },
    edit() { const id = top().id; s.stack.push(mk({ r: 'edit', id })); return { op: 'push', e: top() }; },
    save() {
      const t = top();
      s.prices[t.id] += 5;
      t.saved = true;                       // this Edit form's job is done
      if (s.saveMode === 'navigate') { s.stack.push(mk({ r: 'item', id: t.id })); return { op: 'push', e: top() }; }
      s.stack.pop(); return { op: 'pop', e: t };
    },
    basket() {
      if (s.tabMode === 'single' && top().r === 'basket') return { op: 'none', e: top() };   // launchSingleTop: already on top
      s.stack.push(mk({ r: 'basket' })); return { op: 'push', e: top() };
    },
    home() { const gone = s.stack.slice(1); s.stack = s.stack.slice(0, 1); return { op: gone.length ? 'popTo' : 'none', gone }; },
    back() {
      const e = s.stack.pop();
      if (!s.stack.length) s.closed = true;   // Back on the last screen finishes the app
      return { op: 'pop', e };
    },
    reopen() { s.stack = [mk({ r: 'home' })]; s.closed = false; },
  };
}

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const L = codeLabLayout(canvas);
  canvas.style.gridTemplateColumns = 'minmax(0, 1fr) minmax(0, 1fr)';
  const S = createSvgStage(L.stage, { width: 400, height: 570 });
  const col = (t) => S.color(t);
  const N = createNav(D.items);
  const nameOf = (id) => D.items.find((i) => i.id === id)?.name || `Item ${id}`;
  let hl = '';                       // which code line to highlight
  let afterPopSave = false, dupSeen = false, singleTaps = 0;

  // ── code column
  L.code.innerHTML = '<div id="bsCode"></div><p class="cl-label">Back stack changes</p><div class="log" id="bsLog" aria-live="polite"></div>';
  const codeEl = L.code.querySelector('#bsCode'), logEl = L.code.querySelector('#bsLog');
  const logLines = [];
  const log = (cls, t) => { logLines.push(`<div class="${cls}">${esc(t)}</div>`); logEl.innerHTML = logLines.slice(-12).join(''); logEl.scrollTop = logEl.scrollHeight; };

  const snippet = () => {
    const m = (k) => (hl === k ? '>> ' : '');
    const pop = N.s.saveMode === 'pop', single = N.s.tabMode === 'single';
    return {
      kotlin: [
        'NavHost(nav, startDestination = "home") {',
        `${m('open')}    composable("home") { HomeScreen(onOpen = { id -> nav.navigate("item/$id") }) }`,
        `${m('edit')}    composable("item/{id}") { e -> ItemScreen(e.id, onEdit = { nav.navigate("edit/\${e.id}") }) }`,
        '    composable("edit/{id}") { e -> EditScreen(e.id, onSaved = {',
        pop ? `${m('save')}        nav.popBackStack()             // close Edit: back to Item`
          : `${m('save')}        nav.navigate("item/\${e.id}")   // pushes ANOTHER Item on top of Edit`,
        '    }) }',
        '    composable("basket") { BasketScreen() }',
        '}',
        'BottomBar(',
        `${m('home')}    onHome = { nav.navigate("home") { popUpTo("home"); launchSingleTop = true } },`,
        single ? `${m('basket')}    onBasket = { nav.navigate("basket") { launchSingleTop = true } },`
          : `${m('basket')}    onBasket = { nav.navigate("basket") },   // a new copy every tap`,
        ')',
        `${m('back')}// system Back → nav.popBackStack(): the top entry is removed`,
      ].join('\n'),
      java: [
        '// HomeActivity: tap an item (explicit intent, pass the ID)',
        `${m('open')}startActivity(new Intent(this, ItemActivity.class).putExtra("item_id", id));`,
        '// ItemActivity: Edit price',
        `${m('edit')}startActivity(new Intent(this, EditActivity.class).putExtra("item_id", id));`,
        '// EditActivity: after Save',
        pop ? `${m('save')}finish();   // close Edit: back to the Item underneath`
          : `${m('save')}startActivity(new Intent(this, ItemActivity.class).putExtra("item_id", id));   // a NEW ItemActivity on top`,
        '// Bottom bar: Basket',
        single ? `${m('basket')}startActivity(new Intent(this, BasketActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP));`
          : `${m('basket')}startActivity(new Intent(this, BasketActivity.class));   // a new copy every tap`,
        '// Bottom bar: Home',
        `${m('home')}startActivity(new Intent(this, HomeActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP));`,
        `${m('back')}// system Back: the top Activity finishes and is removed`,
      ].join('\n'),
    };
  };

  // ── stage: phone (left) and the pile of cards (right)
  S.el('text', { x: 116, y: 26, 'text-anchor': 'middle', style: `font-size:13px;font-weight:600;fill:${col('ink')}`, text: 'What the user sees' }, S.svg);
  S.el('text', { x: 316, y: 26, 'text-anchor': 'middle', style: `font-size:13px;font-weight:600;fill:${col('ink')}`, text: 'The back stack' }, S.svg);
  S.el('text', { x: 316, y: 44, 'text-anchor': 'middle', style: `font-size:11px;fill:${col('muted')}`, text: 'top card = on screen' }, S.svg);
  const P = phone(S, { cx: 116, cy: 300, height: 470, title: 'Pocket Market', onBack: () => act('back'), onHome: null });
  const pile = S.group();
  const base = S.group();
  S.el('line', { x1: 240, x2: 392, y1: 532, y2: 532, style: `stroke:${col('ink-2')};stroke-width:2` }, base);
  S.el('text', { x: 316, y: 550, 'text-anchor': 'middle', style: `font-size:11px;fill:${col('muted')}`, text: 'bottom of the pile' }, base);
  const caption = S.el('text', { x: 316, y: 66, 'text-anchor': 'middle', style: `font-size:12px;font-weight:600;fill:${col('ink-2')}`, text: '' }, S.svg);
  const caption2 = S.el('text', { x: 316, y: 84, 'text-anchor': 'middle', style: `font-size:11px;fill:${col('accent')}`, text: '' }, S.svg);
  const cards = new Map();   // uid -> g

  const CARD_H = 34;
  function cardLabel(e) {
    if (e.r === 'home') return ['Home', 'home'];
    if (e.r === 'item') return [nameOf(e.id).split(' (')[0], `item/${e.id}`];
    if (e.r === 'edit') return [`Edit price${e.saved ? ' (stale)' : ''}`, `edit/${e.id}`];
    return ['Basket', 'basket'];
  }
  function drawPile() {
    const st = N.s.stack;
    const gap = Math.min(40, (532 - 100) / Math.max(1, st.length));
    const live = new Set(st.map((e) => e.uid));
    // popped cards slide off to the right and fade
    for (const [uid, g] of cards) {
      if (live.has(uid)) continue;
      cards.delete(uid);
      const y0 = +g.dataset.y;
      S.tween(320, (k) => { g.setAttribute('transform', `translate(${k * 60},${y0 - k * 20})`); g.setAttribute('opacity', 1 - k); }).then(() => g.remove());
    }
    const basketCount = st.filter((e) => e.r === 'basket').length;
    st.forEach((e, i) => {
      const y = 532 - (i + 1) * gap - (CARD_H - gap > 0 ? 0 : 0);
      const isTop = i === st.length - 1;
      const stale = e.r === 'edit' && e.saved;
      const dup = e.r === 'basket' && basketCount > 1;
      const tone = stale || dup ? 'warn' : isTop ? 'accent' : 'ink-2';
      let g = cards.get(e.uid);
      const fresh = !g;
      if (fresh) { g = S.el('g', {}, pile); cards.set(e.uid, g); g.dataset.uid = e.uid; }
      S.clear(g);
      g.dataset.route = N.route(e);
      S.el('rect', { x: 244, y: 0, width: 144, height: CARD_H, rx: 8, style: `fill:${col(isTop ? 'surface' : 'bg-2')};stroke:${col(tone)};stroke-width:${isTop || stale || dup ? 2 : 1}` }, g);
      const [label, r] = cardLabel(e);
      S.el('text', { x: 254, y: 15, style: `font-size:12px;font-weight:600;fill:${col(stale || dup ? 'warn' : 'ink')}`, text: label }, g);
      S.el('text', { x: 254, y: 28, style: `font-size:10px;fill:${col('muted')}`, text: r }, g);
      S.el('text', { x: 382, y: 22, 'text-anchor': 'end', style: `font-size:10px;fill:${col('muted')}`, text: `#${i + 1}` }, g);
      const yPrev = g.dataset.y != null ? +g.dataset.y : y - 50;
      g.dataset.y = y;
      if (fresh) {
        g.setAttribute('opacity', 0);
        S.tween(300, (k) => { g.setAttribute('transform', `translate(0,${y - 50 * (1 - k)})`); g.setAttribute('opacity', k); });
      } else S.tween(220, (k) => g.setAttribute('transform', `translate(0,${yPrev + (y - yPrev) * k})`));
      pile.appendChild(g);   // keep pile order bottom → top
    });
    if (!st.length) {
      caption.textContent = 'Empty: the app closed';
      caption2.textContent = 'Open it again on the phone';
    } else {
      caption.textContent = `${st.length} screen${st.length > 1 ? 's' : ''} on the stack`;
      caption2.textContent = st.length > 1 ? `Back → ${cardLabel(st[st.length - 2])[0]}` : 'Back → closes the app';
    }
  }

  function drawScreen() {
    if (!P.screen) return;
    P.clear();
    const t = N.top();
    if (!t) {
      P.setTitle('Launcher');
      P.rect(0, 0, P.w, P.h, { fill: 'bg-2', stroke: 'none', r: 0 });
      P.text(P.w / 2, P.h / 2 - 30, 'Home screen', { anchor: 'middle', size: 14, weight: 600, fill: 'muted' });
      P.button(20, P.h / 2 - 10, P.w - 40, 38, 'Open Pocket Market', () => act('reopen'), { id: 'open-app' });
      return;
    }
    const barH = 46, body = P.h - barH;
    if (t.r === 'home') {
      P.setTitle('Pocket Market');
      P.text(12, 22, 'Today at Kejetia', { size: 12, fill: 'muted' });
      D.items.forEach((it, i) => {
        const g = S.el('g', {}, P.screen);
        g.dataset.id = `item-${it.id}`;
        const y = 34 + i * 58;
        P.rect(8, y, P.w - 16, 50, { parent: g });
        P.text(20, y + 21, it.name, { size: 13, weight: 600, parent: g });
        P.text(20, y + 39, `GH₵ ${N.s.prices[it.id]}`, { size: 12, fill: 'ink-2', parent: g });
        P.text(P.w - 20, y + 31, '›', { size: 18, fill: 'muted', anchor: 'end', parent: g });
        S.pick(g, () => act('open', it.id));
      });
    } else if (t.r === 'item') {
      P.setTitle(nameOf(t.id).split(' (')[0]);
      P.rect(12, 12, P.w - 24, 70, { fill: 'bg-2', stroke: 'none' });
      P.text(P.w / 2, 54, '🛒', { anchor: 'middle', size: 26 });
      P.text(12, 110, nameOf(t.id), { size: 15, weight: 600 });
      P.text(12, 136, `GH₵ ${N.s.prices[t.id]}`, { size: 20, weight: 700, fill: 'accent' });
      P.text(12, 158, `Item ID ${t.id} (passed as an argument)`, { size: 11, fill: 'muted' });
      P.button(12, 176, P.w - 24, 38, 'Edit price', () => act('edit'), { id: 'edit' });
    } else if (t.r === 'edit') {
      P.setTitle('Edit price');
      P.text(12, 26, nameOf(t.id), { size: 13, weight: 600 });
      P.text(12, 54, 'New price (GH₵)', { size: 12, fill: 'ink-2' });
      P.field(12, 62, P.w - 24, String(t.saved ? N.s.prices[t.id] : N.s.prices[t.id] + 5));
      P.button(12, 116, P.w - 24, 38, 'Save', () => act('save'), { id: 'save' });
    } else {
      P.setTitle('Basket');
      P.text(12, 26, 'Your basket', { size: 13, weight: 600 });
      P.text(12, 50, `${D.items[0].name} × 1`, { size: 12, fill: 'ink-2' });
      P.text(12, 70, `${D.items[1].name} × 2`, { size: 12, fill: 'ink-2' });
    }
    // bottom navigation bar (part of the app, not the system keys)
    P.rect(0, body, P.w, barH, { fill: 'phone-bar', stroke: 'none', r: 0 });
    [['home', '⌂ Home'], ['basket', '🧺 Basket']].forEach(([k, l], i) => {
      const g = S.el('g', {}, P.screen);
      g.dataset.id = `tab-${k}`;
      const x = (P.w / 2) * i;
      const on = (k === 'home' && t.r === 'home') || (k === 'basket' && t.r === 'basket');
      S.el('rect', { x: x + 6, y: body + 6, width: P.w / 2 - 12, height: barH - 12, rx: 16, style: `fill:${on ? col('surface') : 'transparent'}` }, g);
      P.text(x + P.w / 4, body + 28, l, { anchor: 'middle', size: 12, weight: on ? 600 : 400, fill: on ? 'accent' : 'ink-2', parent: g });
      S.pick(g, () => act(k === 'home' ? 'tabHome' : 'tabBasket'));
    });
  }

  // ── controls
  controls.innerHTML = `
    <ul class="missions" id="ms"></ul>
    <div><p class="cl-label" style="margin:0 0 6px">After Save, the Edit screen calls…</p>
      <div class="toggle-row" id="saveRow">
        <button class="chip-opt" data-save="navigate" aria-pressed="true">navigate("item/{id}")</button>
        <button class="chip-opt" data-save="pop" aria-pressed="false">popBackStack()</button>
      </div></div>
    <div><p class="cl-label" style="margin:0 0 6px">The Basket tab calls…</p>
      <div class="toggle-row" id="tabRow">
        <button class="chip-opt" data-tab="plain" aria-pressed="true">navigate("basket")</button>
        <button class="chip-opt" data-tab="single" aria-pressed="false">… { launchSingleTop = true }</button>
      </div></div>
    <div class="toggle-row"><button class="btn chip" id="backBtn">◁ Back</button><button class="btn chip" id="resetBtn">Start again at Home</button></div>
    <div class="readout" id="read">Tap an item on the phone to open it. Use the phone’s ◁ key (or the Back button here) to go back.</div>`;
  const read = controls.querySelector('#read');
  const say = (h) => { read.innerHTML = fmt(h); };
  const ms = missionList(controls.querySelector('#ms'), [
    { id: 'stale', text: 'Open an item, **Edit price**, **Save**, then press **Back**. Where do you land?' },
    { id: 'pop', text: 'Switch Save to **popBackStack()**. Save, then Back: you should go Item → **Home**.' },
    { id: 'single', text: 'Tap the **Basket** tab 3 times and count the cards. Then stop the copies with **launchSingleTop**.' },
  ], () => ctx.complete('You can read and fix a back stack.'));

  function render() {
    drawScreen();
    drawPile();
    setCode(codeEl, snippet(), { compact: true });
    controls.querySelector('#backBtn').disabled = N.s.closed;
  }

  function act(a, arg) {
    if (N.s.closed && a !== 'reopen') return;
    const before = N.top();
    if (a !== 'tabBasket') singleTaps = 0;
    if (a !== 'back') afterPopSave = false;
    if (a === 'open') {
      const r = N.open(arg); hl = 'open'; log('d', `push  ${N.route(r.e)}`);
      say(`**Pushed** \`item/${arg}\`. Only its **ID** travels to the new screen; the screen looks the item up itself.`);
    } else if (a === 'edit') {
      const r = N.edit(); hl = 'edit'; log('d', `push  ${N.route(r.e)}`);
      say('**Pushed** the Edit screen. Now press **Save**.');
    } else if (a === 'save') {
      const r = N.save(); hl = 'save';
      if (r.op === 'push') {
        log('w', `push  ${N.route(r.e)}   (Edit stays underneath)`);
        say('Save called `navigate("item/…")`: a **second Item card** went on top, and the finished Edit form is **still underneath**. Press Back and see.');
      } else {
        log('d', `pop   ${N.route(r.e)}`);
        afterPopSave = true;
        say('Save called `popBackStack()`: the Edit card was **removed**, so you are back on the Item it came from. Press Back once more.');
      }
    } else if (a === 'back') {
      const r = N.back(); hl = 'back'; log('d', `pop   ${N.route(r.e)}`);
      const t = N.top();
      if (!t) say('Back on the last screen **finished the app**. The stack is empty.');
      else if (t.r === 'edit' && t.saved) {
        say('You landed on the **old Edit form**, even though you already saved. It was left on the stack because Save navigated *forward* instead of popping. That is the bug.');
        if (N.s.saveMode === 'navigate') ms.done('stale');
      } else if (t.r === 'home' && afterPopSave && before?.r === 'item') {
        say('Item → **Home**. With `popBackStack()`, saving closed the form, so Back walks the path the user actually took.');
        ms.done('pop');
      } else if (t.r === 'basket' && r.e.r === 'basket') say('Back revealed **another Basket**: each tap of the tab stacked a copy, so the user must press Back once per copy.');
      else say(`**Popped** \`${N.route(r.e)}\`. The card under it is shown again: **${cardLabel(t)[0]}**.`);
      afterPopSave = false;
    } else if (a === 'tabBasket') {
      const r = N.basket(); hl = 'basket';
      if (N.s.tabMode === 'single') singleTaps += 1;
      const n = N.s.stack.filter((e) => e.r === 'basket').length;
      if (r.op === 'none') {
        log('d', 'launchSingleTop: basket already on top, nothing pushed');
        say(`**No new card.** \`launchSingleTop\` sees Basket is already on top and reuses it (${singleTaps} tap${singleTaps > 1 ? 's' : ''} so far).${dupSeen ? '' : ' Try the plain tab first to see the copies it prevents.'}`);
        if (dupSeen && singleTaps >= 3) ms.done('single');
      } else {
        log(n > 1 ? 'w' : 'd', `push  basket${n > 1 ? `   (copy #${n})` : ''}`);
        if (n > 1) { dupSeen = true; say(`Another **Basket** card: now **${n} copies**. The user would need ${n} Backs just to get past them.`); }
        else say(N.s.tabMode === 'single' ? '**Pushed** Basket once. Keep tapping the tab: no copies will follow.' : '**Pushed** Basket. Tap the Basket tab again and watch the pile.');
      }
    } else if (a === 'tabHome') {
      const r = N.home(); hl = 'home';
      log('d', r.op === 'none' ? 'already at home' : `popUpTo home: removed ${r.gone.length} card${r.gone.length > 1 ? 's' : ''}`);
      say('The Home tab uses `popUpTo("home")`: every card above Home is removed in one go.');
    } else if (a === 'reopen') {
      N.reopen(); hl = 'open'; logLines.length = 0; log('d', 'app launched: push home');
      say('A fresh start: one card, **Home**.');
    }
    if (a === 'save' && N.s.saveMode === 'pop') afterPopSave = true;
    render();
  }

  controls.querySelectorAll('[data-save]').forEach((b) => b.addEventListener('click', () => {
    N.s.saveMode = b.dataset.save; hl = 'save';
    controls.querySelectorAll('[data-save]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    render();
    say(N.s.saveMode === 'pop' ? 'Save now **pops** the Edit screen (Kotlin `popBackStack()`, Java `finish()`). Try open → edit → save → Back.' : 'Save now **navigates forward** to Item again. Watch what is left underneath.');
  }));
  controls.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => {
    N.s.tabMode = b.dataset.tab; hl = 'basket'; singleTaps = 0;
    controls.querySelectorAll('[data-tab]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    render();
    say(N.s.tabMode === 'single' ? '`launchSingleTop = true` (Java: `FLAG_ACTIVITY_SINGLE_TOP`): if Basket is already on top, reuse it. Tap the tab 3 times.' : 'Plain `navigate("basket")`: every tap pushes a new copy.');
  }));
  controls.querySelector('#backBtn').addEventListener('click', () => act('back'));
  controls.querySelector('#resetBtn').addEventListener('click', () => { N.s.stack.length = 0; N.s.closed = true; act('reopen'); });

  log('d', 'app launched: push home');
  render();
  return S;
}
