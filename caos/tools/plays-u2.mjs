// Scripted play-throughs for Unit 2.
const until = async (ev, sleep, expr, n = 60) => { for (let i = 0; i < n; i++) { if (await ev(expr)) return; await sleep(150); } throw new Error('timed out: ' + expr); };
const must = async (ev, expr) => { if (!(await ev(expr))) throw new Error('expected ' + expr + ' · readout: ' + (await ev(`document.querySelector('.lab-canvas .readout')?.innerText`))); };
const done = (id) => `document.querySelector('[data-mission="${id}"]').classList.contains('done')`;
export default {
  cpu: async (d, { ev, click, input, sleep }) => {
    for (const [pc, acc] of [[1, 5], [1, 8], [3, 8], [4, 8]]) {                 // the second PC guess is wrong on purpose
      await input('#pPc', pc); await input('#pAcc', acc); await click('#pGo');
      await sleep(200); await until(ev, sleep, `document.querySelector('#pPc').value === ''`);
    }
    await must(ev, done('run')); await click('#next');
    const write = async (cell, v) => { await input('#eCell', cell); await input('#eVal', v); await click('#eSet'); };
    await write(3, 'JUMP 0'); await click('#run'); await must(ev, `!${done('loop')}`);      // loops, but always 8
    await write(3, 'JUMP 1'); await click('#run'); await must(ev, done('loop')); await click('#next');
    await click('#run'); await must(ev, `!${done('mul')}`);
    await write(13, '6'); await write(14, '7'); await click('#run'); await must(ev, done('mul')); await click('#next');
    await write(2, 'STORE 3'); await click('#run'); await must(ev, `!${done('self')}`);      // 5 + 3 = 8 is not a jump
    await write(13, '77'); await click('#run'); await must(ev, done('self'));
  },
  pipeline: async (d, { ev, click, input, sleep }) => {
    await click('#cyc'); await click('#play'); await until(ev, sleep, done('overlap')); await click('#next');
    await click('[data-guess="6"]'); await click('#fwd'); await must(ev, `document.querySelectorAll('[data-stall]').length === 1`);
    await click('[data-stall]'); await must(ev, done('forward')); await click('#next');
    await click('[data-up="2"]'); await must(ev, `document.querySelector('#pipeRead').innerText.includes('Not allowed')`);
    await click('[data-up="4"]'); await click('[data-up="3"]'); await must(ev, done('reorder')); await click('#next');
    await input('#cores', 20); await click('#few'); await must(ev, `!document.querySelector('#five').offsetParent`);
    await input('#cores', 16); await click('#few'); await click('[data-cores="1000000"]'); await click('[data-five="no"]'); await must(ev, done('cores'));
  },
};
