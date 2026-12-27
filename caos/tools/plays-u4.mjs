// Scripted play-throughs for unit 4: processes, scheduling, sync, deadlock.
// Bring the lab and its buttons into view, so the final screenshot shows them.
const look = (ev) => ev(`(()=>{document.querySelector('.lab').scrollIntoView(); scrollBy(0,-20); const p=document.querySelector('.lab-panel'); p.scrollTop=p.scrollHeight; return true})()`);

export default {
  processes: async (d, { click, sleep, ev }) => {
    const on = async (card, ...acts) => { await click(`[data-card="${card}"]`); for (const a of acts) { await click(`[data-act="${a}"]`); await sleep(650); } };
    await on('1-1', 'admit', 'dispatch', 'block', 'dispatch');   // the last one is refused: still blocked
    await on('2-1', 'dispatch');
    await on('1-1', 'wake');
    await on('2-1', 'preempt');
    await on('1-1', 'dispatch');
    await click('#next'); await on('1-2', 'dispatch', 'crashThread');
    await click('#next'); await click('[data-guess="3"]'); await on('2-1', 'dispatch', 'crashThread');
    await click('#next');
    for (const t of [1, 2, 3]) await on(`1-${t}`, 'dispatch', 'exitThread');
    await on('1-3', 'reap');
    await look(ev);
  },
  scheduling: async (d, { click, sleep, ev, input }) => {
    await click('[data-algo="sjf"]'); await sleep(900);
    await click('#next'); await sleep(300); await click('[data-algo="rr"]'); await sleep(900);
    await click('#next'); await sleep(900); await input('#slice', 4); await sleep(900);
    await click('#next'); await sleep(900); await click('[data-guess="srtf"]'); await click('[data-algo="srtf"]'); await sleep(900);
    await look(ev);
  },
  sync: async (d, { click, sleep, ev }) => {
    const go = async (order) => { for (const i of order) { await click(`#s${i}`); await sleep(420); } };
    await go('111222'); await click('#reset'); await go('122211');            // 20, then 70
    await click('#next'); await go('211122'); await click('#all'); await sleep(300);   // 50, then every order
    await click('#next'); await go('2111112'); await go('2');                   // only thread 1 locks: 50
    await click('[data-lock="1"]'); await go('12'); await click('#all'); await sleep(300);
    await click('#next'); await go('12'); await go('11111'); await go('22222');  // both checks pass, ends at -30
    await click('[data-check="inside"]'); await go('12'); await click('#all'); await sleep(300);
    await look(ev);
  },
  deadlock: async (d, { click, sleep, ev }) => {
    const ask = async (t, r) => { await click(`[data-thread="${t}"]`); await click(`[data-ask="${r}"]`); await sleep(350); };
    await ask('T1', 'A'); await ask('T2', 'B'); await ask('T1', 'B'); await ask('T2', 'A'); await ask('T3', 'Printer');
    await click('#next');                                                    // starts from the frozen state
    await click('[data-thread="T1"]'); await click('[data-release="A"]');    // refused: it is waiting
    await click('[data-thread="T2"]'); await click('#end'); await sleep(300);
    await click('#next');
    await ask('T1', 'A'); await ask('T2', 'B'); await ask('T2', 'A');        // refused by the lock order
    await click('[data-release="B"]'); await ask('T2', 'A'); await ask('T1', 'B');
    await click('[data-thread="T1"]'); await click('#end'); await sleep(300);
    await ask('T2', 'B'); await click('#end'); await sleep(300);
    await click('#next'); await click('[data-guess="no"]'); await sleep(200);
    await click('[data-thread="T2"]'); await click('[data-release="R1"]'); await sleep(300);
    await look(ev);
  },
};
