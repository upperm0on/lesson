// Scripted play-throughs for unit 1.
const svg = (sel) => `(()=>{const e=document.querySelector('${sel}'); if(!e) throw new Error('no ${sel}'); e.dispatchEvent(new MouseEvent('click',{bubbles:true})); return true})()`;
export default {
  boot: async (d, { click, ev, sleep }) => {
    const free = async () => { for (let i = 0; i < 60; i++) { await sleep(150); if (await ev(`![...document.querySelectorAll('#act button')].some(b=>b.disabled && b.id!=='power')`)) return; } throw new Error('stuck'); };
    await click('#power'); await sleep(200);
    await click('[data-who="kernel"]'); await sleep(100);              // wrong on purpose
    for (const w of ['firmware', 'firmware', 'loader', 'kernel', 'login']) { await click(`[data-who="${w}"]`); await free(); }
    await click('#nextM'); await sleep(200);
    const run = async (parts, guess) => { for (const p of parts) await click(`[data-part="${p}"]`); await click(`[data-guess="${guess}"]`); await click('#power'); await free(); await sleep(150); };
    await run(['disk'], 'firmware'); await run(['disk', 'loader'], 'loader');
    await click('#goNext'); await sleep(150);
    await run(['kernel'], 'loader'); await run(['kernel', 'root'], 'kernel');
    await click('#goNext'); await sleep(150);
    await click('#usb'); await run([], 'login');                       // disk first: still fails
    await click('#order'); await run([], 'login');
    await sleep(300);
  },
  bits: async (d, { click, ev, input, sleep }) => {
    const bit = async (n) => { await ev(svg(`[data-bit="${n}"]`)); await sleep(80); };
    await click('#clear'); for (const n of ['A1', 'A2', 'A5', 'A2']) await bit(n);
    await click('#allOn'); await click('#add'); await sleep(100); await click('[data-pred="0"]'); await sleep(1500);
    await click('[data-view="signed"]'); await sleep(200);
    await bit('A0'); await click('#add'); await sleep(100); await click('[data-pred="128"]'); await sleep(1500);
    await click('[data-view="unsigned"]'); await sleep(200);
    await click('[data-tab="frac"]'); await sleep(100); await click('#cmp'); await sleep(200);
    await input('#fx', '0.25'); await sleep(100); await input('#fy', '0.5'); await sleep(100); await click('#cmp'); await sleep(300);
  },
  gates: async (d, { click, ev, input, sleep }) => {
    const wire = async (s, t) => { await ev(svg(`[data-src="${s}"]`)); await ev(svg(`[data-dst="${t}"]`)); await sleep(40); };
    await click('[data-add="XOR"]'); await click('[data-add="AND"]');
    for (const [s, t] of [['a', 'g1:0'], ['b', 'g1:1'], ['a', 'g2:0'], ['b', 'g2:1'], ['g1', 'out:sum'], ['g2', 'out:carry']]) await wire(s, t);
    await click('#test'); await sleep(200);
    for (const t of ['XOR', 'AND', 'OR']) await click(`[data-add="${t}"]`);
    for (const [s, t] of [['g1', 'g3:0'], ['cin', 'g3:1'], ['g1', 'g4:0'], ['cin', 'g4:1'], ['g2', 'g5:0'], ['g4', 'g5:1'], ['g3', 'out:sum'], ['g5', 'out:carry']]) await wire(s, t);
    await click('#test'); await sleep(200);
    await click('[data-bench="chain"]'); for (let i = 0; i < 5; i++) { await click('#step'); await sleep(60); }
    await input('#na', 2); for (let i = 0; i < 2; i++) { await click('#step'); await sleep(60); }
    await click('[data-bench="memory"]'); await click('#dsw'); await click('#clk'); await sleep(60); await click('#dsw'); await sleep(60); await click('[data-pred="1"]'); await sleep(200);
  },
};
