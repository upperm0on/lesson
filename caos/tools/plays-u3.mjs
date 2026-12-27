// Scripted play-throughs for unit 3 (cache, io).
const until = async (h, sel = '#reset') => { for (let i = 0; i < 60; i++) { await h.sleep(200); if (await h.ev(`!document.querySelector('${sel}').disabled`)) return; } throw new Error('still running'); };
const pick = async (h, attr, v) => { await h.click(`[data-${attr}="${v}"]`); await h.sleep(80); };
const run = async (h) => { await h.click('#run'); await until(h); };
export default {
  cache: async (d, h) => {
    await h.click('#step'); await h.sleep(100); await run(h);
    await pick(h, 'predict', 'equal'); await run(h); await pick(h, 'pattern', 'cols'); await run(h);
    await pick(h, 'block', 32); await run(h); await pick(h, 'block', 16); await pick(h, 'size', 256); await run(h);
    await pick(h, 'size', 64); await pick(h, 'pattern', 'rows'); await run(h);
    await run(h); await pick(h, 'ways', 2); await run(h);
  },
  io: async (d, h) => {
    await run(h); await pick(h, 'notify', 'interrupt'); await run(h); await h.click('#next');
    await run(h); await pick(h, 'move', 'dma'); await run(h); await h.click('#next');
    for (const w of [40, 10, 22, 20]) { await h.input('#size', w); await h.sleep(60); }
    await h.click('#claim'); await h.sleep(60); await h.click('#more'); await h.sleep(60); await h.click('#claim'); await h.sleep(150); await h.click('#next');
    await pick(h, 'predict', 'interrupt'); await run(h); await pick(h, 'notify', 'interrupt'); await run(h);
  },
};
