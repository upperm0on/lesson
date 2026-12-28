// Runs every Code it cell in a real browser through the page's own buttons, in real Pyodide.
// Usage: node tools/check-code-browser.mjs <baseUrl> <outDir> [moduleId,moduleId]
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';

const [BASE, OUT, ONLY] = process.argv.slice(2);
const PORT = process.env.CDP_PORT || 9344;
mkdirSync(OUT, { recursive: true });
const chrome = spawn('google-chrome', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(`${OUT}/prof-`)}`, '--window-size=1400,900', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0, problems = 0;
const pending = new Map(), errors = new Set();
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
const until = async (expr, ms, what) => { for (let t = 0; t < ms; t += 200) { if (await ev(expr)) return; await sleep(200); } throw new Error(`timed out: ${what}`); };
const shot = async (name, width) => {
  await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 700 });
  await sleep(400);
  const height = Math.min(await ev('document.documentElement.scrollHeight'), 7000);
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width, height, scale: 1 } });
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.data, 'base64'));
  const over = await ev('document.documentElement.scrollWidth - document.documentElement.clientWidth');
  if (over > 1) bad(name, `page is ${over}px too wide`);
};
const bad = (where, what) => { problems += 1; console.log(`  PROBLEM ${where}: ${what}`); };
const cell = (c) => `document.querySelector('[data-cell="${c}"]')`;
const runCell = async (c) => {
  const t = Date.now();
  await ev(`${cell(c)}.querySelector('[data-act="run"]').click()`);
  await until(`!${cell(c)}.querySelector('[data-act="run"]').disabled`, 180000, c);
  return { ms: Date.now() - t, err: await ev(`${cell(c)}.querySelector('.cell-out > .fb.no')?.innerText || ''`), out: await ev(`${cell(c)}.querySelector('.cell-out').innerText`) };
};

try {
  let url;
  for (let i = 0; i < 40 && !url; i += 1) { try { url = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((x) => x.type === 'page')?.webSocketDebuggerUrl; } catch { /* starting */ } await sleep(250); }
  ws = new WebSocket(url);
  await new Promise((r) => ws.addEventListener('open', r));
  ws.addEventListener('message', ({ data }) => {
    const j = JSON.parse(data);
    if (j.id) { const p = pending.get(j.id); pending.delete(j.id); if (j.error) p.rej(new Error(j.error.message)); else p.res(j.result); }
    if (j.method === 'Runtime.exceptionThrown') errors.add(j.params.exceptionDetails.exception?.description || j.params.exceptionDetails.text);
    if (j.method === 'Runtime.consoleAPICalled' && j.params.type === 'error') errors.add(j.params.args.map((a) => a.value ?? a.description).join(' '));
  });
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url: `${BASE}/?notour` });
  await until('!!document.querySelector(".mod-card, .mod-grid")', 15000, 'home');
  const mods = await ev(`import('${BASE}/src/data/course.js').then((m) => m.MODULES.map((x) => ({ id: x.id, n: x.n, cells: x.code.cells.map((c) => ({ id: c.id, optional: !!c.optional })), solution: x.code.task.solution })))`);
  for (const m of mods.filter((x) => !ONLY || ONLY.split(',').includes(x.id))) {
    await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });
    await ev(`location.hash = '#/m/${m.id}/code'`);
    await until(`!!${cell(m.cells[0].id)}`, 5000, 'cells');
    const times = [];
    // the last main cell replays every cell above it; library cells are run one by one
    for (const c of [m.cells.filter((x) => !x.optional).at(-1), ...m.cells.filter((x) => x.optional)]) {
      const r = await runCell(c.id);
      times.push(`${c.id} ${r.ms}ms`);
      if (r.err) bad(`${m.id}/${c.id}`, r.err);
      if (c.optional) console.log(r.out.replace(/^/gm, '    '));
    }
    await runCell('task');
    if (await ev(`!!${cell('task')}.querySelector('.fb.ok')`)) bad(m.id, 'the starter already passes');
    await ev(`(() => { const t = ${cell('task')}.querySelector('textarea'); t.value = ${JSON.stringify(m.solution)}; t.dispatchEvent(new Event('input')); })()`);
    await runCell('task');
    if (!(await ev(`!!${cell('task')}.querySelector('.fb.ok')`))) bad(m.id, 'the solution does not pass');
    console.log(`${m.n} ${m.id}: ${times.join(', ')}`);
    await shot(`${String(m.n).padStart(2, '0')}-${m.id}`, 1400);
    if (m.n <= 2 || m.id === 'trees') await shot(`${String(m.n).padStart(2, '0')}-${m.id}-phone`, 390);
  }

  // Stop must end an endless loop, and the session must work again afterwards
  await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });
  await ev(`location.hash = '#/m/etl/code'`);
  await until(`!!${cell('extract')}`, 5000, 'etl');
  const type = (v) => ev(`(() => { const t = ${cell('extract')}.querySelector('textarea'); t.value = ${JSON.stringify(v)}; t.dispatchEvent(new Event('input')); })()`);
  await type('while True: pass');
  await ev(`${cell('extract')}.querySelector('[data-act="run"]').click()`);
  await sleep(4000);
  await ev(`${cell('extract')}.querySelector('[data-act="stop"]').click()`);
  await sleep(300);
  if (!/Stopped/.test(await ev(`${cell('extract')}.querySelector('.cell-out').innerText`))) bad('stop', 'no Stopped message');
  await type('x = 1\nprint(x / 0)');
  const e = await runCell('extract');
  if (!/Line 2 ZeroDivisionError/.test(e.err)) bad('error line', e.err);
  const d = await runCell('dates');
  if (!/Cell 1 above/.test(d.err)) bad('earlier error', d.out);
  await ev(`${cell('extract')}.querySelector('[data-act="undo"]').click()`);
  if (/ERROR|Line/.test((await runCell('dates')).err)) bad('reset', 'still failing after Reset code');
  console.log('page errors:', [...errors].join('\n') || 'none');
  console.log('problems:', problems);
} catch (e) { console.error('FATAL', e); problems += 1; }
chrome.kill();
process.exit(problems ? 1 : 0);
