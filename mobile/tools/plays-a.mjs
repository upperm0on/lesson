// Scripted play-throughs for labs 1–5 (apk, languages, screens, lists, state).
// Run: node ~/.claude/skills/lesson/scripts/cdp-check.mjs http://127.0.0.1:5191 /tmp/claude-1000/labs-a tools/plays-a.mjs apk,languages,screens,lists,state
const svgClick = (sel) => `(()=>{const e=document.querySelector(${JSON.stringify(sel)}); if(!e) throw new Error('no ${sel}'); e.dispatchEvent(new MouseEvent('click',{bubbles:true})); return true})()`;

export default {
  apk: async (d, { click, sleep }) => {
    await click('#search'); await sleep(300);
    await click('#openDex'); await sleep(300);
    await click('[data-opt="photo"]'); await sleep(300);
    await click('[data-opt="library"]'); await sleep(300);
    await click('[data-build="release"]'); await sleep(300);
    await click('[data-opt="webp"]'); await sleep(300);
    await click('#openDex'); await sleep(200); await click('#openDex'); await sleep(400);   // reopen to show R8 class names
  },
  languages: async (d, { click, ev, sleep }) => {
    await click('[data-lang="java"]'); await sleep(300);
    await click('[data-fix="none"]'); await sleep(300);
    await ev(svgClick('[data-cust="2"]')); await sleep(500);
    await ev(svgClick('[data-id="closeapp"]')); await sleep(300);
    await click('[data-lang="kotlin"]'); await sleep(300);
    await click('[data-fix="safe"]'); await sleep(300);
    await ev(svgClick('[data-cust="2"]')); await sleep(400);
    await click('[data-fix="bang"]'); await sleep(300);
    await ev(svgClick('[data-cust="2"]')); await sleep(500);
  },
  screens: async (d, { click, sleep }) => {
    await click('[data-dev="small"]'); await sleep(300);
    await click('[data-mode="constraints"]'); await sleep(300);
    await click('[data-dev="typical"]'); await sleep(300);
    await click('[data-dev="tablet"]'); await sleep(300);
    await click('[data-dev="typical"]'); await sleep(200);
    await click('[data-scale="1.3"]'); await sleep(300);
    await click('[data-unit="sp"]'); await sleep(400);
  },
  lists: async (d, { click, ev, sleep }) => {
    await click('#jump');                                    // fling to #500 with recycling on
    for (let i = 0; i < 40 && (await ev(`document.querySelector('#posOut').textContent`)) !== '#501'; i++) await sleep(250);
    await click('#recycle'); await sleep(200);               // off
    await click('[data-scroll="10"]'); await sleep(300);     // one page in one frame: > 16.7 ms
    await click('[data-update="diff"]'); await sleep(400);
  },
  state: async (d, { click, ev, sleep }) => {
    for (let i = 0; i < 3; i++) { await ev(svgClick('[data-id="add"]')); await sleep(200); }
    await click('[data-mode="state"]'); await sleep(200);
    await click('#tap'); await sleep(200);
    await click('[data-mode="hoisted"]'); await sleep(200);
    for (let i = 0; i < 3; i++) { await click('#tap'); await sleep(200); }
  },
};
