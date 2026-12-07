// Lab 11 — Live cedi rates on a bad network (code + phone, 2D).
// The lab really fetches today's GHS rates from open.er-api.com once, then simulates how that same
// response arrives on Wi-Fi, Slow 2G or no network, with or without error handling and a cache.
// The student sees the raw JSON, the parsed prices, the loading/ready/failed states and real crash text.
import { createSvgStage } from '../core/stage2d.js';
import { phone, codeLabLayout } from '../core/phone2d.js';
import { missionList } from '../core/chart2d.js';
import { setCode, lang } from '../ui/code.js';
import { esc, fmt } from '../ui/format.js';
import { CONFIG } from '../config.js';

// Offline snapshot of the real response (fetched 7 Dec 2026, trimmed to the currencies the lab uses).
export const SNAPSHOT = {
  result: 'success',
  provider: 'https://www.exchangerate-api.com',
  documentation: 'https://www.exchangerate-api.com/docs/free',
  terms_of_use: 'https://www.exchangerate-api.com/terms',
  time_last_update_unix: 1796601751,
  time_last_update_utc: 'Mon, 07 Dec 2026 00:02:31 +0000',
  time_next_update_unix: 1796690141,
  time_next_update_utc: 'Tue, 08 Dec 2026 00:35:41 +0000',
  time_eol_unix: 0,
  base_code: 'GHS',
  rates: { GHS: 1, CNY: 0.560536, EUR: 0.077505, GBP: 0.064622, NGN: 114.424213, USD: 0.083988, XOF: 50.840133 },
};

const ITEMS = [['Rice 5 kg', 85], ['Gari 1 olonka', 30], ['Palm oil 1 L', 45], ['Eggs 1 crate', 75]];
const OTHER = ['EUR', 'GBP', 'NGN', 'XOF', 'CNY'];
const HOST = 'open.er-api.com';
const ERR_HOST = `java.net.UnknownHostException: Unable to resolve host "${HOST}": No address associated with hostname`;
const ERR_FIELD = "kotlinx.serialization.MissingFieldException: Field 'base_code' is required for type with serial name 'RatesResponse', but it was missing";

/**
 * Pure model: what one fetch ends in, given the network, the code's choice, the parser break,
 * the language and whether a cached copy exists. Returns { kind, cached?, error?, baseNull? }.
 *   kind: 'ready' | 'failed' | 'crash'
 */
export function outcome({ net, handling, broken, language, hasCache }) {
  if (net === 'off') {
    if (handling === 'none') return { kind: 'crash', error: language === 'java' ? `java.lang.RuntimeException: ${ERR_HOST}` : ERR_HOST, why: 'offline' };
    return hasCache ? { kind: 'ready', cached: true } : { kind: 'failed' };
  }
  // the response arrived; now it is parsed
  if (broken) {
    if (language === 'java') return { kind: 'ready', cached: false, baseNull: true };   // Gson leaves the field null
    return { kind: 'crash', error: ERR_FIELD, why: 'parse' };                            // not an IOException: catch (e: IOException) doesn't catch it
  }
  return { kind: 'ready', cached: false };
}

/** How long the simulated request takes (ms), or null if it can't connect. */
export const delayFor = (nets, id) => nets.find((n) => n.id === id)?.ms ?? null;

async function fetchLive() {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), 8000);
  try {
    const r = await fetch(CONFIG.api.rates, { signal: ac.signal });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = await r.json();
    if (!j || j.result !== 'success' || !j.rates?.USD) throw new Error('unexpected body');
    return { json: j, live: true };
  } catch (e) {
    return { json: SNAPSHOT, live: false, why: e.message };
  } finally { clearTimeout(t); }
}

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const L = codeLabLayout(canvas);
  const S = createSvgStage(L.stage, { width: 340, height: 640 });
  const col = (t) => S.color(t);

  const st = { net: 'wifi', handling: 'none', broken: false, cache: null, ui: { kind: 'idle' }, last: null, crashedOffline: false, busy: false };
  let server = null;                 // { json, live }
  const serverP = fetchLive().then((s) => { server = s; render(); say(s.live ? `Live rates arrived from **${HOST}** (updated ${esc(s.json.time_last_update_utc)}). Now tap **Fetch rates**.` : `Couldn’t reach ${HOST} from this browser (${esc(s.why)}), so the lab uses a **saved snapshot** of a real response from 7 Dec 2026. Everything else works the same.`); return s; });
  let token = 0, alive = true;

  // ── code column: Kotlin/Java, then the raw JSON, then Logcat
  L.code.innerHTML = `<div id="nwCode" style="flex:none"></div>
    <p class="cl-label" id="nwJsonLabel">Response body (first lines)</p><div class="log" id="nwJson" style="flex:none;height:150px;white-space:pre"></div>
    <p class="cl-label">Logcat</p><div class="log" id="nwLog" aria-live="polite" style="flex:none;height:110px"></div>`;
  const codeEl = L.code.querySelector('#nwCode'), jsonEl = L.code.querySelector('#nwJson'), logEl = L.code.querySelector('#nwLog');
  const logs = [];
  const log = (cls, t) => { logs.push(`<div class="${cls}">${esc(t)}</div>`); logEl.innerHTML = logs.slice(-12).join(''); logEl.scrollTop = logEl.scrollHeight; };

  function snippet() {
    const k = st.ui.kind, catchy = st.handling === 'catch';
    const failLine = k === 'crash' && st.ui.why === 'offline', parseFail = k === 'crash' && st.ui.why === 'parse';
    const cachedNow = k === 'ready' && st.ui.cached;
    const m = (cond, err) => (err ? '!! ' : cond ? '>> ' : '');
    const field = st.broken ? `${m(true, parseFail)}    @SerialName("base_code") val base: String,   // the API now sends "base"` : `${m(false, false)}    @SerialName("base_code") val base: String,`;
    const fieldJ = st.broken ? '>>     @SerializedName("base_code") public String base;   // the API now sends "base": stays null' : '    @SerializedName("base_code") public String base;';
    const kotlin = [
      '@Serializable data class RatesResponse(',
      '    val result: String,',
      field,
      '    val rates: Map<String, Double>,',
      ')',
      '',
      'fun load() = viewModelScope.launch {',
      '    _ui.value = RatesUi.Loading',
      ...(catchy ? [
        `${m(k === 'ready' && !st.ui.cached, false)}    _ui.value = try {`,
        '        val r = api.latest("GHS")',
        '        cache.save(r)',
        '        RatesUi.Ready(r.rates.getValue("USD"), r.updated, cached = false)',
        `${m(cachedNow || k === 'failed', false)}    } catch (e: IOException) {                 // no network, timeout`,
        '        cache.last()?.let { RatesUi.Ready(it.rates.getValue("USD"), it.updated, cached = true) }',
        '            ?: RatesUi.Failed("No connection and no saved rates")',
        '    }',
      ] : [
        `${m(false, failLine)}    val r = api.latest("GHS")                  // no try: nothing handles a failure`,
        `${m(k === 'ready', false)}    _ui.value = RatesUi.Ready(r.rates.getValue("USD"), r.updated, cached = false)`,
      ]),
      '}',
    ].join('\n');
    const java = [
      'public class RatesResponse {',
      '    public String result;',
      fieldJ,
      '    public Map<String, Double> rates;',
      '}',
      '',
      ...(catchy ? [
        'ui.setValue(RatesUi.loading());',
        'api.latest("GHS").enqueue(new Callback<RatesResponse>() {',
        '    @Override public void onResponse(Call<RatesResponse> c, Response<RatesResponse> r) {',
        `${m(k === 'ready' && !st.ui.cached, false)}        if (r.isSuccessful() && r.body() != null) { cache.save(r.body()); ui.setValue(RatesUi.ready(r.body(), false)); }`,
        '        else ui.setValue(RatesUi.failed("Server error " + r.code()));',
        '    }',
        `${m(cachedNow || k === 'failed', false)}    @Override public void onFailure(Call<RatesResponse> c, Throwable t) {   // no network, timeout`,
        '        RatesResponse last = cache.last();',
        '        ui.setValue(last != null ? RatesUi.ready(last, true) : RatesUi.failed("No connection and no saved rates"));',
        '    }',
        '});',
      ] : [
        'new Thread(() -> {',
        '    try {',
        `${m(false, failLine)}        RatesResponse r = api.latest("GHS").execute().body();`,
        `${m(k === 'ready', false)}        runOnUiThread(() -> ui.setValue(RatesUi.ready(r, false)));`,
        `${m(false, failLine)}    } catch (IOException e) { throw new RuntimeException(e); }   // "can't happen"`,
        '}).start();',
      ]),
    ].join('\n');
    return { kotlin, java };
  }

  function showJson() {
    if (!st.last) { jsonEl.innerHTML = '<span class="d">No response yet. Tap Fetch rates.</span>'; return; }
    // keep the server's field order, with base_code renamed in place when "broken"
    const ordered = {};
    for (const k of Object.keys(st.last.json)) {
      if (k === 'base_code') ordered[st.broken ? 'base' : 'base_code'] = st.last.json.base_code;
      else ordered[k] = st.last.json[k];
    }
    const lines = JSON.stringify(ordered, null, 2).split('\n').slice(0, 18);
    jsonEl.innerHTML = lines.map((l) => {
      const hot = /"base(_code)?"/.test(l) || /"USD"/.test(l);
      return `<div class="${/"base"/.test(l) ? 'e' : hot ? 'w' : 'i'}">${esc(l)}</div>`;
    }).join('') + `<div class="d">  … ${Object.keys(st.last.json.rates).length} rates in all · ${st.last.live ? 'live' : 'snapshot'}</div>`;
  }

  // ── stage: a caption and the phone
  const cap = S.el('text', { x: 170, y: 22, 'text-anchor': 'middle', style: `font-size:13px;font-weight:600;fill:${col('ink-2')}` });
  const P = phone(S, { cx: 170, cy: 335, height: 580, title: 'Pocket Market', onLayout: () => drawScreen() });
  let spinner = null;
  S.tick((t) => { if (spinner?.isConnected) spinner.setAttribute('transform', `rotate(${(t / 2.2) % 360} ${spinner.dataset.cx} ${spinner.dataset.cy})`); });

  const fmtUsd = (v) => `US$ ${v.toFixed(2)}`;
  const age = (ms) => { const s = Math.round(ms / 1000); return s < 60 ? `${s} s old` : `${Math.round(s / 60)} min old`; };

  function drawSpinner(cx, cy, r = 18) {
    const g = S.el('g', {}, P.screen);
    S.el('circle', { cx, cy, r, style: `fill:none;stroke:${col('line')};stroke-width:4` }, g);
    spinner = S.el('circle', { cx, cy, r, style: `fill:none;stroke:${col('accent')};stroke-width:4;stroke-linecap:round;stroke-dasharray:${(r * 2 * Math.PI * 0.3).toFixed(1)} 999` }, g);
    spinner.dataset.cx = cx; spinner.dataset.cy = cy;
  }

  function drawPrices(resp, { cached, savedAt, refreshing, baseNull }) {
    const usd = resp.rates.USD;
    let y = 22;
    P.text(14, y, 'Prices in US dollars', { size: 14, weight: 600 });
    y += 18;
    P.text(14, y, `Base: ${baseNull ? 'null' : 'GHS'} · 1 GH₵ = US$ ${usd.toFixed(4)}`, { size: 11, fill: baseNull ? 'bad' : 'muted' });
    y += 12;
    const tag = cached ? `from cache · ${age(Date.now() - savedAt)}` : 'live · just now';
    P.rect(14, y, P.w - 28, 22, { fill: cached ? 'paper' : 'bg-2', stroke: 'none', r: 11 });
    P.text(P.w / 2, y + 15, tag, { size: 11, weight: 600, anchor: 'middle', fill: cached ? 'warn' : 'good' });
    y += 34;
    ITEMS.forEach(([name, ghs]) => {
      P.rect(10, y, P.w - 20, 46, { fill: 'surface' });
      P.text(20, y + 19, name, { size: 13, weight: 600 });
      P.text(20, y + 36, `GH₵ ${ghs}`, { size: 11, fill: 'muted' });
      P.text(P.w - 20, y + 28, fmtUsd(ghs * usd), { size: 14, weight: 600, anchor: 'end', fill: 'accent' });
      y += 52;
    });
    y += 6;
    P.text(14, y, 'GH₵ 1 in other currencies', { size: 11, fill: 'muted' });
    y += 16;
    OTHER.forEach((c, i) => {
      const v = resp.rates[c];
      if (v == null) return;
      P.text(14 + (i % 3) * ((P.w - 28) / 3), y + Math.floor(i / 3) * 18, `${c} ${v >= 10 ? v.toFixed(1) : v.toFixed(3)}`, { size: 11, fill: 'ink-2' });
    });
    y += 40;
    const upd = new Date(resp.time_last_update_unix * 1000);
    P.text(14, y, `Rates updated ${upd.toUTCString().slice(5, 22)} UTC`, { size: 10, fill: 'muted' });
    if (refreshing) {
      P.rect(0, 0, P.w, 4, { fill: 'bg-2', stroke: 'none', r: 0 });
      const bar = P.rect(0, 0, P.w * 0.35, 4, { fill: 'accent', stroke: 'none', r: 2 });
      S.tween(5800, (k) => bar.setAttribute('x', (k * P.w * 1.1 - P.w * 0.35).toFixed(1)));
      P.text(P.w - 14, 22, 'Refreshing…', { size: 11, anchor: 'end', fill: 'accent' });
    }
  }

  function drawScreen() {
    if (!P.screen) return;
    P.clear(); spinner = null;
    P.statusRight.textContent = { wifi: 'Wi-Fi ▾  ▮ 82%', slow: 'E ▂  ▮ 82%', off: '✈ No signal  ▮ 82%' }[st.net];
    const u = st.ui;
    if (u.kind === 'idle') {
      P.text(P.w / 2, P.h / 2 - 30, 'Rates not loaded yet', { anchor: 'middle', size: 13, fill: 'muted' });
      P.button(P.w / 2 - 70, P.h / 2 - 10, 140, 40, 'Fetch rates', () => doFetch(), { id: 'phoneFetch' });
    } else if (u.kind === 'loading') {
      if (u.showCache && st.cache) drawPrices(st.cache.json, { cached: true, savedAt: st.cache.savedAt, refreshing: true });
      else { drawSpinner(P.w / 2, P.h / 2 - 20); P.text(P.w / 2, P.h / 2 + 26, 'Loading rates…', { anchor: 'middle', size: 13, fill: 'muted' }); }
    } else if (u.kind === 'ready') {
      drawPrices(u.cached ? st.cache.json : st.last.json, { cached: u.cached, savedAt: st.cache?.savedAt, baseNull: u.baseNull });
    } else if (u.kind === 'failed') {
      P.text(P.w / 2, P.h / 2 - 50, '⚠', { anchor: 'middle', size: 30, fill: 'warn' });
      P.text(P.w / 2, P.h / 2 - 10, 'No connection', { anchor: 'middle', size: 16, weight: 600 });
      P.text(P.w / 2, P.h / 2 + 12, 'and no saved rates', { anchor: 'middle', size: 12, fill: 'muted' });
      P.button(P.w / 2 - 55, P.h / 2 + 30, 110, 38, 'Retry', () => doFetch(), { id: 'retry' });
    } else if (u.kind === 'crash') {
      P.rect(0, 0, P.w, P.h, { fill: 'bg-2', stroke: 'none', r: 0 });
      P.text(P.w / 2, P.h / 2 + 120, 'Home screen', { anchor: 'middle', size: 12, fill: 'muted' });
      const body = u.why === 'offline'
        ? [lang() === 'java' ? 'java.lang.RuntimeException:' : 'java.net.UnknownHostException:', 'Unable to resolve host', `"${HOST}"`]
        : ['MissingFieldException:', "Field 'base_code' is required", 'but it was missing'];
      P.dialog({ title: 'Pocket Market keeps stopping', body, buttons: [{ label: 'Close app', id: 'closeApp', fn: () => { st.ui = { kind: 'idle' }; render(); say('The app was restarted from nothing. Anything not saved is gone.'); } }] });
    }
  }

  function render() {
    cap.textContent = `Network: ${D.networks.find((n) => n.id === st.net).label}${st.net === 'off' ? '' : ` · about ${(delayFor(D.networks, st.net) / 1000).toFixed(st.net === 'wifi' ? 1 : 0)} s per request`}`;
    drawScreen();
    setCode(codeEl, snippet(), { compact: true });
    showJson();
    controls.querySelectorAll('[data-net]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.net === st.net)));
    controls.querySelectorAll('[data-handling]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.handling === st.handling)));
    $('#broken').setAttribute('aria-pressed', String(st.broken));
    $('#fetch').disabled = st.ui.kind === 'loading' && !st.ui.showCache && st.busy;
    $('#src').innerHTML = !server ? 'Fetching live rates…' : server.live ? `<span class="live-dot"></span> Live from ${HOST}` : 'Offline snapshot (7 Dec 2026)';
    $('#cacheInfo').textContent = st.cache ? `Cache: rates saved ${age(Date.now() - st.cache.savedAt)}` : 'Cache: empty';
  }

  async function doFetch() {
    const my = ++token;
    const s = server || await serverP;
    if (!alive || my !== token) return;
    const language = lang();
    const ms = delayFor(D.networks, st.net);
    const showCache = st.handling === 'catch' && !!st.cache;
    st.busy = true;
    st.ui = { kind: 'loading', showCache };
    log('d', `D/Rates: GET https://${HOST}/v6/latest/GHS (${D.networks.find((n) => n.id === st.net).label})`);
    render();
    if (st.net === 'slow') {
      say(showCache ? '**Loading…** but Ekow already sees yesterday’s prices, marked as cached. That is **offline-first**: show the saved copy, refresh it behind.' : '**Loading…** on Slow 2G the user stares at a spinner for six seconds. With **try-catch + cache** and a saved copy, the old prices could show meanwhile.');
      if (showCache) ms3.done('slow');
    } else say('**Loading…** the request is on its way.');
    // offline: DNS fails almost at once; slow/wifi: the response arrives after the network's delay
    await new Promise((r) => setTimeout(r, ms == null ? 700 : ms));
    if (!alive || my !== token) return;
    st.busy = false;
    const o = outcome({ net: st.net, handling: st.handling, broken: st.broken, language, hasCache: !!st.cache });
    if (st.net !== 'off') {
      st.last = s;
      log('i', `D/OkHttp: <-- 200 OK https://${HOST}/v6/latest/GHS (${ms} ms, ${s.live ? '~3 kB' : 'snapshot'})`);
    }
    if (o.kind === 'ready' && !o.cached && st.handling === 'catch' && !o.baseNull) st.cache = { json: s.json, savedAt: Date.now() };
    st.ui = o;
    if (o.kind === 'crash') {
      log('e', 'E/AndroidRuntime: FATAL EXCEPTION: ' + (language === 'java' && o.why === 'offline' ? 'Thread-3' : 'main'));
      log('e', `E/AndroidRuntime: ${o.error}`);
      if (language === 'java' && o.why === 'offline') log('e', `E/AndroidRuntime: Caused by: ${ERR_HOST}`);
    } else if (o.kind === 'failed') log('w', `W/Rates: ${ERR_HOST}`);
    else if (o.cached) log('w', `W/Rates: offline, showing cached rates (${age(Date.now() - st.cache.savedAt)})`);
    render();
    explain(o, language, s);
  }

  function explain(o, language, s) {
    if (o.kind === 'crash' && o.why === 'offline') {
      st.crashedOffline = true;
      say(language === 'java'
        ? 'With no network, `execute()` throws an **UnknownHostException**. Java made us catch it, but rethrowing it as a RuntimeException **crashes** the app just the same. Switch to **try-catch + cache**.'
        : 'With no network, `api.latest()` throws an **UnknownHostException** (an IOException). Nothing catches it, so the app **crashes**. Switch to **try-catch + cache**.');
    } else if (o.kind === 'crash') {
      say(`The API sent **"base"** but the class still asks for **"base_code"**, so kotlinx.serialization throws **MissingFieldException** while parsing. ${st.handling === 'catch' ? 'And `catch (e: IOException)` doesn’t catch it: it is a SerializationException, not a network error.' : ''} Turn the break off, or make the field optional with a default.`);
    } else if (o.kind === 'failed') {
      say('Caught! No crash, but there is **no saved copy yet**, so all the app can show is an error with **Retry**. Go online once (Wi-Fi) so a good response is cached, then go Offline again.');
    } else if (o.cached) {
      say(`**No network, no crash, still useful.** The catch block fell back to the **cached rates**, clearly marked “from cache · ${age(Date.now() - st.cache.savedAt)}” so Ekow knows they are old.`);
      if (st.crashedOffline) ms3.done('offline');
    } else if (o.baseNull) {
      say('Gson matched the other fields and **silently left `base` null**, so the screen shows “Base: null”. Nothing crashed yet, but the first `base.equals(…)` will throw a NullPointerException far from the real cause.');
    } else {
      const usd = s.json.rates.USD;
      say(`**${s.live ? 'Live' : 'Snapshot'} JSON became prices.** \`rates.USD\` = ${usd} so Rice 5 kg (GH₵ 85) is **US$ ${(85 * usd).toFixed(2)}**. ${st.handling === 'catch' ? 'This response was also saved to the cache.' : 'Nothing was saved: with no cache, losing the signal means losing the prices.'}`);
      if (st.net === 'wifi') ms3.done('live');
    }
  }

  // ── controls
  controls.innerHTML = `
    <p class="muted small" id="src">Fetching live rates…</p>
    <ul class="missions" id="ms"></ul>
    <div><span class="slot-l">Network</span><div class="toggle-row">${D.networks.map((n) => `<button class="chip-opt" data-net="${n.id}">${esc(n.label)}</button>`).join('')}</div></div>
    <div><span class="slot-l">The code</span><div class="toggle-row">
      <button class="chip-opt" data-handling="none">no error handling</button><button class="chip-opt" data-handling="catch">try-catch + cache</button></div></div>
    <div class="toggle-row"><button class="chip-opt" id="broken" aria-pressed="false">Break the field name <small>API renames base_code → base</small></button></div>
    <div class="toggle-row"><button class="btn primary" id="fetch">Fetch rates</button></div>
    <p class="muted small" id="cacheInfo"></p>
    <div class="readout" id="read">Getting today’s rates from the internet…</div>`;
  const $ = (q) => controls.querySelector(q);
  const read = $('#read');
  const say = (h) => { read.innerHTML = fmt(h).replace(/`([^`]+)`/g, '<code>$1</code>'); };
  const ms3 = missionList($('#ms'), [
    { id: 'live', text: 'On **Wi-Fi**, fetch the live rates and watch the JSON become US$ prices.' },
    { id: 'offline', text: 'Go **Offline** with **no error handling** and crash. Then with **try-catch + cache**, show the saved rates marked as old.' },
    { id: 'slow', text: 'On **Slow 2G**, fetch with a cache: the old prices stay on screen while it loads (offline-first).' },
  ], () => ctx.complete('Your app survives a bad network.'));

  controls.querySelectorAll('[data-net]').forEach((b) => b.addEventListener('click', () => {
    st.net = b.dataset.net; token++; st.busy = false;
    if (st.ui.kind === 'loading') st.ui = { kind: 'idle' };
    render();
    say(st.net === 'off' ? 'Airplane mode: no network at all. Tap **Fetch rates** and see what this code does.' : st.net === 'slow' ? 'One bar of EDGE: each request takes about **6 seconds**. Tap **Fetch rates**.' : 'Good Wi-Fi: about 0.3 s per request. Tap **Fetch rates**.');
  }));
  controls.querySelectorAll('[data-handling]').forEach((b) => b.addEventListener('click', () => {
    st.handling = b.dataset.handling; render();
    say(st.handling === 'catch' ? 'Now the call is wrapped in **try/catch** (Java: **onFailure**) and each good response is **saved**. Look at the code.' : 'No error handling: the code assumes the network always works.');
  }));
  $('#broken').addEventListener('click', () => {
    st.broken = !st.broken; render();
    say(st.broken ? 'Pretend the API renamed **base_code** to **base**. The class still maps `base_code`. Fetch again and compare Kotlin and Java (switch the code tab).' : 'Field names match again.');
  });
  $('#fetch').addEventListener('click', () => doFetch());
  L.code.addEventListener('click', (e) => { if (e.target.closest('[data-lang-tab]')) setTimeout(() => { if (alive) render(); }, 0); });

  render();
  const baseDispose = S.dispose;
  S.dispose = () => { alive = false; token++; baseDispose(); };
  return S;
}
