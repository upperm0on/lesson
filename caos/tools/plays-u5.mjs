// Scripted play-throughs for unit 5 (paging, disks, protection).
const until = async (ev, sleep, expr, tries = 80) => { for (let i = 0; i < tries; i++) { if (await ev(expr)) return; await sleep(150); } throw new Error(`waited too long for ${expr}`); };
const idle = (sel) => `!document.querySelector(${JSON.stringify(sel)}).disabled`;

export default {
  paging: async (d, { click, input, ev, sleep }) => {
    const look = async (t) => { await click(`[data-test="${t}"]`); await click('#look'); await sleep(120); };
    const serve = async () => { await click('#serve'); await until(ev, sleep, idle('[data-who="A"]')); };
    const run = async () => { await click('#run'); await until(ev, sleep, idle('#run')); };
    await look('B8200');
    await look('A12288'); await serve();
    await look('A16384'); await serve();
    await look('B4096');
    await click('#nextMission'); await click('#step'); await click('#step'); await run();
    await click('[data-pred="fewer"]'); await run();
    await click('#nextMission'); await run();
    await click('[data-rule="opt"]'); await run();
    await click('[data-rule="lru"]'); await input('#frames', 4); await run();
    await click('#nextMission'); await run();
    await input('#frames', 5); await run();
  },
  disks: async (d, { click, input, ev, sleep }) => {
    const wait = () => until(ev, sleep, idle('#reset'), 400);
    await click('[data-run="path"]'); await wait();
    await click('[data-run="packed"]'); await wait();
    await click('[data-guess="5"]'); await click('[data-run="scattered"]'); await wait();
    await click('#nextMission'); await click('#serve'); await wait();
    await click('[data-rule="look"]'); await click('#serve'); await wait();
    await click('#nextMission');
    await click('#del'); await click('#recover'); await click('#over'); await click('#recover');
    await click('[data-media="ssd"]'); await click('#del'); await click('#recover');
    await click('[data-trim="0"]'); await click('#trimB'); await click('#recover'); await click('#erase');
    await click('#nextMission'); await click('#plug');
    await click('[data-mode="ordered"]'); await click('#allCuts'); await sleep(200);
  },
  protection: async (d, { click, input, ev, sleep }) => {
    for (const k of ['ama-r', 'ama-w', 'ama-x', 'kofi-r', 'kofi-w']) await click(`[data-guess="${k}"]`);
    await click('#checkGuess'); await click('[data-guess="kofi-w"]'); await click('[data-guess="kofi-x"]'); await click('#checkGuess');
    await click('#nextMission');
    await click('#bit-owner-x'); await click('#bit-group-x');                                   // 640
    await click('#bit-owner-w'); await click('#bit-group-w'); await click('#bit-group-x');      // 470
    await click('[data-user="ama"]'); await click('[data-op="w"]');
    await click('#nextMission'); await input('#apps', 20); await click('[data-kind="containers"]');
    await click('#nextMission'); await input('#per', 6); await click('[data-crash="guest-kernel"]'); await sleep(200);
    await click('[data-crash="host-kernel"]'); await sleep(200);
  },
};
