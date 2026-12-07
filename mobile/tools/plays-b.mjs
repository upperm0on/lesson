// Scripted play-throughs (agent b): navigation, viewmodel, storage, threads.
// Run: node ~/.claude/skills/lesson/scripts/cdp-check.mjs http://127.0.0.1:5192 /tmp/claude-1000/labs-b tools/plays-b.mjs navigation,viewmodel,storage,threads
export default {
  navigation: async (d, { click, sleep }) => {
    const id = d.items[0].id;
    const path = async (back) => { for (const s of [`[data-id="item-${id}"]`, '[data-id="edit"]', '[data-id="save"]', back]) { await click(s); await sleep(450); } };
    await path('#backBtn');                         // mission 1: lands on the stale Edit
    await click('[data-save="pop"]'); await click('#resetBtn'); await sleep(300);
    await path('[data-key="back"]');                // mission 2: Save pops to Item, phone Back → Home
    for (let i = 0; i < 3; i++) { await click('[data-id="tab-basket"]'); await sleep(350); }
    await click('[data-tab="single"]');
    for (let i = 0; i < 3; i++) { await click('[data-id="tab-basket"]'); await sleep(350); }
  },
  viewmodel: async (d, { click, sleep }) => {
    await click('[data-act="rotate"]'); await sleep(500);                        // mission 1: Activity field → lost
    await click('[data-owner="viewmodel"]'); await sleep(200);
    await click('[data-act="rotate"]'); await sleep(500);                        // mission 2: ViewModel → kept
    for (const a of ['home', 'kill', 'open']) { await click(`[data-act="${a}"]`); await sleep(400); }   // ViewModel dies with the process
    await click('[data-owner="savedstate"]'); await sleep(200);
    for (const a of ['rotate', 'home', 'kill', 'open']) { await click(`[data-act="${a}"]`); await sleep(450); }   // mission 3
  },
  storage: async (d, { click, sleep }) => {
    for (const s of ['#add', '#kill', '#reopen']) { await click(s); await sleep(350); }   // memory only: lost
    await click('[data-storage="room"]'); await sleep(200);
    for (const s of ['#add', '#kill', '#reopen']) { await click(s); await sleep(350); }   // Room: kept → mission 1
    await click('#ship'); await sleep(500);                                               // no migration → crash (mission 2)
    await click('[data-choice="migration"]'); await sleep(200);
    await click('#ship'); await sleep(500);                                               // Migration(1, 2) → rows kept (mission 3)
  },
  threads: async (d, { click, sleep }) => {
    await click('[data-job="heavy"]');
    await click('#refresh'); await sleep(250);
    await click('[data-id="tap"]');                                                       // tap at once during the 6-s block
    await sleep(d.anrMs + 600);                                                           // ANR dialog
    await click('[data-id="anr-wait"]'); await sleep(1200);                               // mission 1
    await click('[data-mode="bg"]'); await click('[data-job="normal"]');
    await click('#refresh'); await sleep(500); await click('[data-id="tap"]');
    await sleep(d.jobMs + 300);                                                           // mission 2: all green
    await click('[data-scope="vm"]');
    await click('#refresh'); await sleep(1200);
    await click('#leave'); await sleep(600);                                              // mission 3: cancelled
  },
};
