// Lab 3 — Make it fit every phone (code + device, 2D).
// The same price card on a small phone, a typical phone and a tablet, drawn to scale (1 dp = the same length
// on every device, so the tablet is visibly wider). A Pay button placed at x = 900 px lands in a different
// place on each density; constraints + 16 dp adapt. Text in sp follows the user's font scale, dp text doesn't.
import { createSvgStage } from '../core/stage2d.js';
import { codeLabLayout } from '../core/phone2d.js';
import { missionList } from '../core/chart2d.js';
import { setCode } from '../ui/code.js';
import { esc, fmt } from '../ui/format.js';

/** Pure model: where the button lands (in dp) and how big the text is, for one device + settings. */
export function layout(dev, { mode, unit, scale }, B, T) {
  const k = unit === 'sp' ? scale : 1;
  const text = { name: T.size * k, price: 24 * k };
  let btn;
  if (mode === 'px') {
    const x = B.pxX / dev.density, w = B.pxW / dev.density, y = 360 / dev.density;
    btn = { x, y, w, fate: x >= dev.dpW ? 'off' : x + w > dev.dpW ? 'cut' : 'odd' };
  } else {
    btn = { x: B.dpMargin, w: dev.dpW - 2 * B.dpMargin, y: null, fate: 'fit' };
  }
  return { text, btn };
}

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const L = codeLabLayout(canvas);
  if (matchMedia('(min-width: 1081px)').matches) canvas.style.gridTemplateColumns = 'minmax(0, .75fr) minmax(0, 1.25fr)';
  const S = createSvgStage(L.stage, { width: 430, height: 610 });
  const col = (t) => S.color(t);
  const K = 0.5;                                   // SVG units per dp: the same for every device, so sizes compare
  const st = { dev: 'typical', mode: 'px', unit: 'dp', scale: D.fontScales[0] };
  const fitSeen = new Set();
  let hl = 'mode';

  L.code.innerHTML = '<div id="lfCode"></div>';
  const codeEl = L.code.querySelector('#lfCode');
  const snippet = () => {
    const m = (k) => (hl === k ? '>> ' : '');
    const t = (k) => (hl === 'unit' || hl === 'scale' ? '>> ' : '') + k;
    const sp = st.unit === 'sp';
    const kName = sp ? '        Text(item.name, fontSize = 18.sp)' : '        Text(item.name, fontSize = with(LocalDensity.current) { 18.dp.toSp() })';
    const kPrice = sp ? '        Text("GH₵ ${item.price}", fontSize = 24.sp)' : '        Text("GH₵ ${item.price}", fontSize = with(LocalDensity.current) { 24.dp.toSp() })';
    const kotlin = st.mode === 'px' ? [
      '@Composable',
      'fun PriceCard(item: Item, onPay: () -> Unit) {',
      '    Box(Modifier.fillMaxSize()) {',
      '      Column(Modifier.padding(16.dp)) {',
      t(kName), t(kPrice),
      '      }',
      `${m('mode')}      Button(onClick = onPay, modifier = Modifier`,
      `${m('mode')}          .offset { IntOffset(x = 900, y = 360) }            // raw pixels`,
      `${m('mode')}          .width(with(LocalDensity.current) { 300.toDp() })  // 300 px`,
      '      ) { Text("Pay") }',
      '    }',
      '}',
    ] : [
      '@Composable',
      'fun PriceCard(item: Item, onPay: () -> Unit) {',
      '    Column(Modifier.fillMaxWidth().padding(16.dp)) {',
      t(kName), t(kPrice),
      `${m('mode')}        Button(onClick = onPay, modifier = Modifier.fillMaxWidth()) { Text("Pay") }`,
      '    }',
      '}',
    ];
    const u = sp ? 'sp' : 'dp';
    const java = st.mode === 'px' ? [
      '<!-- res/layout/card_price.xml -->',
      '<AbsoluteLayout android:layout_width="match_parent"',
      '    android:layout_height="match_parent">',
      t(`    <TextView android:id="@+id/name" android:textSize="18${u}"`),
      '        android:layout_x="16dp" android:layout_y="16dp" />',
      t(`    <TextView android:id="@+id/price" android:textSize="24${u}"`),
      '        android:layout_x="16dp" android:layout_y="44dp" />',
      `${m('mode')}    <Button android:id="@+id/pay" android:text="Pay"`,
      `${m('mode')}        android:layout_x="900px" android:layout_y="360px"`,
      `${m('mode')}        android:layout_width="300px" />`,
      '</AbsoluteLayout>',
    ] : [
      '<!-- res/layout/card_price.xml -->',
      '<androidx.constraintlayout.widget.ConstraintLayout',
      '    android:layout_width="match_parent" android:layout_height="wrap_content"',
      '    android:padding="16dp">',
      t(`    <TextView android:id="@+id/name" android:textSize="18${u}"`),
      '        app:layout_constraintStart_toStartOf="parent" app:layout_constraintTop_toTopOf="parent" />',
      t(`    <TextView android:id="@+id/price" android:textSize="24${u}"`),
      '        app:layout_constraintTop_toBottomOf="@id/name" app:layout_constraintStart_toStartOf="parent" />',
      `${m('mode')}    <Button android:id="@+id/pay" android:text="Pay" android:layout_width="0dp"`,
      `${m('mode')}        app:layout_constraintStart_toStartOf="parent" app:layout_constraintEnd_toEndOf="parent"`,
      '        app:layout_constraintTop_toBottomOf="@id/price" />',
      '</androidx.constraintlayout.widget.ConstraintLayout>',
    ];
    return { kotlin: kotlin.join('\n'), java: java.join('\n') };
  };

  const root = S.group();
  function draw() {
    S.clear(root);
    const dev = D.devices.find((d) => d.id === st.dev);
    const R = layout(dev, st, D.button, D.text);
    S.el('text', { x: 215, y: 18, 'text-anchor': 'middle', style: `font-size:13px;font-weight:600;fill:${col('ink')}`, text: `${dev.label} · ${dev.dpW} × ${dev.dpH} dp · density ${dev.density} (≈${Math.round(dev.dpW * dev.density / 10) * 10} px wide)` }, root);
    const bez = 9, sw = dev.dpW * K, sh = dev.dpH * K;
    const x0 = 215 - sw / 2, y0 = 34 + bez;
    S.el('rect', { x: x0 - bez, y: y0 - bez, width: sw + 2 * bez, height: sh + 2 * bez, rx: 18, style: `fill:${col('phone-body')}` }, root);
    S.el('rect', { x: x0, y: y0, width: sw, height: sh, rx: 8, style: `fill:${col('phone-screen')}` }, root);
    const statusH = 24 * K, barH = 56 * K;
    S.el('text', { x: x0 + 8, y: y0 + statusH - 4, style: `font-size:9px;font-weight:600;fill:${col('ink-2')}`, text: '12:30' }, root);
    S.el('rect', { x: x0, y: y0 + statusH, width: sw, height: barH, style: `fill:${col('phone-bar')}` }, root);
    S.el('text', { x: x0 + 16 * K, y: y0 + statusH + barH / 2 + 5, style: `font-size:${20 * K}px;font-weight:600;fill:${col('ink')}`, text: 'Pocket Market' }, root);
    const cx = x0, cy = y0 + statusH + barH;               // content origin
    const clipId = `lfclip${Math.random().toString(36).slice(2, 7)}`;
    const cp = S.el('clipPath', { id: clipId }, root);
    S.el('rect', { x: cx, y: cy, width: sw, height: sh - statusH - barH }, cp);
    const g = S.el('g', { 'clip-path': `url(#${clipId})` }, root);
    const px = (dp) => dp * K;
    // card + texts (padding 16 dp)
    const nameY = 16 + R.text.name, priceY = nameY + 8 + R.text.price;
    const btnTop = st.mode === 'px' ? R.btn.y : priceY + 14;
    const cardBottom = st.mode === 'px' ? priceY + 16 : btnTop + 48 + 16;
    S.el('rect', { x: cx + px(8), y: cy + px(8), width: sw - px(16), height: px(cardBottom - 4), rx: 8, style: `fill:${col('surface')};stroke:${col('line')}` }, g);
    const textCol = st.scale > 1 && st.unit === 'dp' ? 'warn' : 'ink';
    S.el('text', { x: cx + px(16), y: cy + px(nameY), style: `font-size:${px(R.text.name)}px;fill:${col(textCol)}`, text: 'Rice (5 kg) · Makola' }, g);
    S.el('text', { x: cx + px(16), y: cy + px(priceY), style: `font-size:${px(R.text.price)}px;font-weight:700;fill:${col(textCol)}`, text: 'GH₵ 85' }, g);
    // the Pay button (48 dp tall)
    const b = S.el('g', {}, g);
    S.el('rect', { x: cx + px(R.btn.x), y: cy + px(btnTop), width: px(R.btn.w), height: px(48), rx: px(24), style: `fill:${col('accent')}` }, b);
    S.el('text', { x: cx + px(R.btn.x + R.btn.w / 2), y: cy + px(btnTop + 24) + 5, 'text-anchor': 'middle', style: `font-size:${px(16)}px;font-weight:600;fill:${col('accent-ink')}`, text: 'Pay' }, b);
    // a dp ruler under the device top edge
    const ry = y0 + sh + bez + 14;
    if (ry + 16 <= 610) {
      S.el('line', { x1: x0, y1: ry, x2: x0 + sw, y2: ry, style: `stroke:${col('muted')};stroke-width:1` }, root);
      [x0, x0 + sw].forEach((x) => S.el('line', { x1: x, y1: ry - 4, x2: x, y2: ry + 4, style: `stroke:${col('muted')}` }, root));
      S.el('text', { x: 215, y: ry + 14, 'text-anchor': 'middle', style: `font-size:11px;fill:${col('muted')}`, text: `${dev.dpW} dp` }, root);
    } else {
      S.el('text', { x: 215, y: 602, 'text-anchor': 'middle', style: `font-size:11px;fill:${col('bg')}`, text: '▼ the tablet continues below ▼' }, root);
    }
    // where is the button? a tag on the device
    if (st.mode === 'px' && R.btn.fate === 'off') {
      const ty = cy + px(btnTop + 24);
      S.el('text', { x: x0 + sw - 6, y: ty, 'text-anchor': 'end', style: `font-size:11px;font-weight:600;fill:${col('bad')}`, text: `Pay → x = ${Math.round(R.btn.x)} dp ⇢` }, root);
      S.el('text', { x: x0 + sw - 6, y: ty + 14, 'text-anchor': 'end', style: `font-size:10px;fill:${col('bad')}`, text: 'off the screen' }, root);
    }
    return R;
  }

  function render() {
    const R = draw();
    setCode(codeEl, snippet(), { compact: true });
    sync();
    return R;
  }

  controls.innerHTML = `
    <ul class="missions" id="ms"></ul>
    <p class="cl-label" style="margin:0">Device</p>
    <div class="toggle-row">${D.devices.map((d) => `<button class="chip-opt" data-dev="${d.id}">${esc(d.label)}</button>`).join('')}</div>
    <p class="cl-label" style="margin:0">Pay button position</p>
    <div class="toggle-row">
      <button class="chip-opt" data-mode="px">x = 900 px</button>
      <button class="chip-opt" data-mode="constraints">constraints + 16 dp</button>
    </div>
    <p class="cl-label" style="margin:0">Text size unit</p>
    <div class="toggle-row">
      <button class="chip-opt" data-unit="dp">dp</button>
      <button class="chip-opt" data-unit="sp">sp</button>
    </div>
    <p class="cl-label" style="margin:0">User’s font size (Settings › Display)</p>
    <div class="toggle-row">${D.fontScales.map((f) => `<button class="chip-opt" data-scale="${f}">${f.toFixed(1)}×${f > 1 ? ' <small>large</small>' : ''}</button>`).join('')}</div>
    <div class="readout" id="read"></div>`;
  const read = controls.querySelector('#read');
  const say = (h) => { read.innerHTML = fmt(h); };
  const ms = missionList(controls.querySelector('#ms'), [
    { id: 'break', text: 'With **x = 900 px**, switch to the **small phone**. Where is the Pay button?' },
    { id: 'fit', text: 'Switch to **constraints + 16 dp** and check it on **all three** devices.' },
    { id: 'sp', text: 'Set the font size to **1.3×** and make the text **follow the user’s setting**.' },
  ], () => ctx.complete('Your card fits every phone.'));

  function sync() {
    controls.querySelectorAll('[data-dev]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.dev === st.dev)));
    controls.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === st.mode)));
    controls.querySelectorAll('[data-unit]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.unit === st.unit)));
    controls.querySelectorAll('[data-scale]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.scale) === st.scale)));
  }

  function explain(what) {
    const dev = D.devices.find((d) => d.id === st.dev);
    const R = layout(dev, st, D.button, D.text);
    const pos = `900 px ÷ density ${dev.density} = **${Math.round(R.btn.x)} dp**`;
    let s = '';
    if (what === 'unit' || what === 'scale') {
      if (st.scale > 1 && st.unit === 'dp') s = `The user asked for text **${st.scale}× bigger**, but your text is in **dp**, so it stayed ${D.text.size} dp: **the user’s setting was ignored**. Someone with weak eyes can’t read your prices.`;
      else if (st.scale > 1) s = `Text in **sp** = dp × the user’s font scale: ${D.text.size} × ${st.scale} = **${(D.text.size * st.scale).toFixed(1)} dp**. It grew, and the card grew with it (wrap_content).`;
      else s = `At the normal font scale (1.0) sp and dp look the same. The difference only shows when the user changes their text size.`;
    } else if (st.mode === 'px') {
      s = {
        off: `${pos}, but this screen is only **${dev.dpW} dp** wide. The Pay button is **off the screen**: a customer can’t pay.`,
        cut: `${pos}, and the button is ${Math.round(R.btn.w)} dp wide, so it runs past the **${dev.dpW} dp** edge: **cut off**.`,
        odd: `${pos}. It fits, but floats in the middle-right, ${Math.round(R.btn.w)} dp wide, lined up with nothing. Pixels mean something different on every density.`,
      }[R.btn.fate];
    } else s = `Start and end are tied to the card’s edges with **16 dp** of space, so the button is **${Math.round(R.btn.w)} dp** wide here: it stretches to fit **${dev.dpW} dp**.`;
    say(s);
    if (st.mode === 'px' && st.dev === 'small') ms.done('break');
    if (st.mode === 'constraints') { fitSeen.add(st.dev); if (fitSeen.size === D.devices.length) ms.done('fit'); }
    if (st.scale > 1 && st.unit === 'sp') ms.done('sp');
  }

  const bind = (attr, key, conv = (v) => v) => controls.querySelectorAll(`[data-${attr}]`).forEach((b) => b.addEventListener('click', () => {
    st[key] = conv(b.dataset[attr]);
    hl = key === 'dev' ? hl : key === 'scale' ? 'scale' : key;
    render();
    explain(key);
  }));
  bind('dev', 'dev'); bind('mode', 'mode'); bind('unit', 'unit'); bind('scale', 'scale', Number);

  render();
  say('Efua placed the Pay button at **x = 900 px**. On this typical phone, where does it land? Try the other devices.');
  return S;
}
