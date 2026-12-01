// Scripted play-throughs for ~/.claude/skills/lesson/scripts/cdp-check.mjs — each drives one lab to its goal.
// Run: node ~/.claude/skills/lesson/scripts/cdp-check.mjs http://127.0.0.1:5174 /tmp/dwdm-check tools/plays.mjs
export default {
  'what-is-dw': async (d, { ev, click, input, sleep, done }) => { for (const t of d.tasks) { await click(`[data-h="${t.a}"]`); await sleep(700); } },
  etl: async (d, { ev, click, input, sleep, done }) => { for (const s of d.steps) await click(`[data-step="${s.id}"]`); await click('#run'); await sleep(9000); },
  star: async (d, { ev, click, input, sleep, done }) => { for (const c of d.columns) { await click(`[data-to="${c.a}"]`); await sleep(120); } await sleep(800); await click('[data-shape="snow"]'); await sleep(900); },
  olap: async (_, { ev, click, input, sleep, done }) => { await sleep(3000); await click('[data-time="all"]'); await sleep(400); await click('[data-geo="country"]'); await sleep(400); await click('[data-slice="0"]'); await sleep(300);
    await click('[data-slice="off"]'); await click('[data-geo="region"]'); await click('[data-time="period"]'); await click('#diceBtn'); await sleep(200);
    await click('[data-dg="SSF"]'); await click('[data-dg="SAS"]'); await click('[data-dt="2010"]'); await click('[data-dt="2015"]'); await sleep(300); await click('#pivot'); await sleep(1200); },
  storage: async (_, { ev, click, input, sleep, done }) => { for (const l of ['row', 'col']) { await click(`[data-l="${l}"]`); await sleep(800); for (const q of ['agg', 'one']) { await click(`[data-q="${q}"]`); await sleep(400); } } await click('#cmp'); await sleep(800); await click('#mvb'); await sleep(500); await click('[data-q="agg"]'); await sleep(600); },
  lakehouse: async (d, { ev, click, input, sleep, done }) => { await click('#ing'); await sleep(3500); await click('#sil'); await sleep(1600); await click('#gol'); await sleep(2200); for (const r of d.requests) { await click(`[data-layer="${r.a}"]`); await sleep(350); } },
  preprocess: async (_, { ev, click, input, sleep, done }) => { for (let i = 0; i < 4; i++) { await click('[data-step]'); await sleep(900); } },
  association: async (_, { ev, click, input, sleep, done }) => { for (let i = 0; i < 3; i++) { await click('#step'); await sleep(900); }
    const n = await ev(`document.querySelectorAll('[data-rule]').length`); for (let i = 0; i < n && !(await done()); i++) { await click(`[data-rule="${i}"]`); await sleep(150); } },
  trees: async (_, { ev, click, input, sleep, done }) => { await input('#depth', 7); await sleep(800); await input('#depth', 3); await sleep(800); await click('[data-mode="hand"]'); await sleep(300); await click('#best'); await click('#doSplit'); await sleep(500); },
  evaluation: async (_, { ev, click, input, sleep, done }) => { await input('#t', 1); await sleep(400); await input('#t', 0.6); await sleep(600); },
  clustering: async (_, { ev, click, input, sleep, done }) => { await click('#all'); await sleep(900); await click('[data-set="rings"]'); await sleep(300); await click('#all'); await sleep(600); await click('[data-algo="dbscan"]'); await input('#eps', 1.0); await sleep(900); },
  outliers: async (_, { ev, click, input, sleep, done }) => { await click('[data-m="z"]'); await sleep(600); await click('[data-m="iso"]'); await input('#pct', 5); await sleep(700);
    const hits = await ev(`(()=>{const c=document.querySelector('#labCanvas canvas'), r=c.getBoundingClientRect(), out=[];
      for(let y=r.top+10;y<r.bottom-10;y+=7) for(let x=r.left+10;x<r.right-10;x+=7){ c.dispatchEvent(new PointerEvent('pointermove',{clientX:x,clientY:y,bubbles:true})); if(c.style.cursor==='pointer') out.push([x,y]); }
      return out;})()`);
    const cx = hits.reduce((s, h) => s + h[0], 0) / hits.length, cy = hits.reduce((s, h) => s + h[1], 0) / hits.length;
    hits.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(b[0] - cx, b[1] - cy));
    const tryAt = async ([x, y]) => { await ev(`(()=>{const c=document.querySelector('#labCanvas canvas'); for (const t of ['pointermove','pointerdown','pointerup']) c.dispatchEvent(new PointerEvent(t,{clientX:${x},clientY:${y},bubbles:true}));})()`);
      for (let i = 0; i < 60; i++) { await sleep(200); const t = await ev(`document.querySelector('#read').innerText`); if (/Isolated in/.test(t)) return t; } return ''; };
    console.log('  hits', hits.length, '| normal:', (await tryAt(hits[0])).split('\n')[1]);
    for (const h of hits.slice(-6).reverse()) { const t = await tryAt(h); if (/planted fraud/.test(t)) { console.log('  odd:', t.split('\n')[1]); break; } } },
  privacy: async (_, { ev, click, input, sleep, done }) => { await click('[data-age="2"]'); await click('[data-place="1"]'); await click('[data-gender="1"]'); await sleep(1200); },
};
