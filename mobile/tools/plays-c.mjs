// Play-throughs for the labs built by agent "c" (network, sensors, background, release).
// Run: node ~/.claude/skills/lesson/scripts/cdp-check.mjs http://127.0.0.1:5193 /tmp/claude-1000/labs-c tools/plays-c.mjs network,sensors,background,release
export default {
  network: async (d, { click, sleep }) => {
    await sleep(2500);                                   // the live fetch from open.er-api.com
    await click('[data-net="wifi"]'); await click('#fetch'); await sleep(1200);
    await click('[data-net="off"]'); await click('[data-handling="none"]'); await click('#fetch'); await sleep(1300);
    await click('[data-handling="catch"]'); await click('[data-net="wifi"]'); await click('#fetch'); await sleep(1200);
    await click('[data-net="off"]'); await click('#fetch'); await sleep(1300);
    await click('[data-net="slow"]'); await click('#fetch'); await sleep(1500);
  },
  sensors: async (d, { click, sleep }) => {
    await click('[data-pose="flat"]'); await sleep(1000);
    await click('[data-pose="upright"]'); await sleep(1000);
    await click('#nearMe'); await sleep(200); await click('[data-perm="deny"]'); await sleep(200);
    await click('#nearMe'); await sleep(200); await click('[data-perm="continue"]'); await sleep(200); await click('[data-perm="deny"]'); await sleep(200);
    await click('#nearMe'); await sleep(300);
    await click('[data-pose="side"]'); await sleep(900); await click('[data-pose="upright"]'); await sleep(900);
  },
  background: async (d, { click, sleep }) => {
    await click('[data-mode="thread"]'); await click('#play'); await sleep(4900);
    await click('[data-mode="work"]'); await click('#unmetered'); await click('#charging'); await click('#play'); await sleep(4900);
    await click('#channel'); await click('#play'); await sleep(4900);
  },
  release: async (d, { click, sleep }) => {
    await click('[data-key="stranger"]'); await click('#install'); await sleep(1900);
    await click('[data-key="kwame-release"]'); await click('#vcDown'); await click('#install'); await sleep(2300);   // versionCode 1 < 2: downgrade
    await click('#vcUp'); await click('#vcUp'); await click('#install'); await sleep(2300);                         // versionCode 3: update
  },
};
