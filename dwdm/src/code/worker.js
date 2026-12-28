// Runs Python (Pyodide) off the page's thread, so a long loop never freezes the lesson.
// Messages in: {id, type:'reset'} | {id, type:'run', lang, code, check, packages}. Out: {id, ...result} | {status}.
let ready = null, base = '';

async function boot(indexURL, runtimeURL) {
  base = indexURL;
  importScripts(`${base}pyodide.js`);
  const py = await loadPyodide({ indexURL: base });
  await py.loadPackage('sqlite3', { messageCallback: () => {} });
  const res = await fetch(runtimeURL);
  if (!res.ok) throw new Error(`runtime.py: HTTP ${res.status}`);
  py.runPython(await res.text());
  return py;
}

let queue = Promise.resolve();
self.onmessage = ({ data: m }) => { queue = queue.then(() => handle(m)); };

async function handle(m) {
  try {
    if (m.type === 'boot') ready = boot(m.indexURL, m.runtimeURL);
    const py = await ready;
    if (m.type === 'reset') py.globals.get('reset')();
    if (m.type !== 'run') { self.postMessage({ id: m.id, ok: true }); return; }
    if (m.packages?.length) {
      self.postMessage({ status: `Downloading ${m.packages.join(', ')}…` });
      const failed = [];
      await py.loadPackage(m.packages, { messageCallback: () => {}, errorCallback: (e) => failed.push(e) });
      if (failed.length) throw new Error(failed[0]);
    }
    self.postMessage({ status: 'Running…' });
    self.postMessage({ id: m.id, ok: true, result: JSON.parse(py.globals.get('run_cell')(m.lang, m.code, m.check || '')) });
  } catch (e) {
    self.postMessage({ id: m.id, ok: false, message: e.message || String(e) });
  }
}
