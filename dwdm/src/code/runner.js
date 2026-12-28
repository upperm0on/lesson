// One Python session per page: start it, send it cells, stop it. The heavy lifting is in worker.js.
import { CONFIG } from '../config.js';

let worker = null, seq = 0, booted = false;
const waiting = new Map();
let onStatus = () => {};

function fail(message) {
  waiting.forEach(({ reject }) => reject(new Error(message)));
  waiting.clear();
}

function send(msg) {
  return new Promise((resolve, reject) => {
    const id = ++seq;
    waiting.set(id, { resolve, reject });
    worker.postMessage({ ...msg, id });
  });
}

async function start() {
  if (worker) return;
  const w = new Worker(new URL('./worker.js', import.meta.url));
  worker = w;
  w.onmessage = ({ data }) => {
    if (data.status) { onStatus(data.status); return; }
    const p = waiting.get(data.id);
    if (!p) return;
    waiting.delete(data.id);
    if (data.ok) p.resolve(data.result); else p.reject(new Error(data.message));
  };
  w.onerror = (e) => { e.preventDefault(); if (worker === w) { runner.stop(); fail(e.message || 'Python could not start'); } };
  onStatus(booted ? 'Starting Python…' : `Starting Python… (first time only: about ${CONFIG.python.sizeMB} MB)`);
  try {
    await send({ type: 'boot', indexURL: CONFIG.python.url, runtimeURL: new URL('./runtime.py', import.meta.url).href });
    booted = true;
  } catch (e) {
    if (worker === w) runner.stop();
    throw e;
  }
}

export const runner = {
  /** Forget every variable and table. */
  async reset() { await start(); return send({ type: 'reset' }); },
  /** Run one cell; resolves to {out, tables, error, verdict}. */
  async run(cell) { await start(); return send({ type: 'run', ...cell }); },
  /** Kill the session, even in the middle of an endless loop. */
  stop() { worker?.terminate(); worker = null; fail('stopped'); },
  set status(fn) { onStatus = fn || (() => {}); },
};
