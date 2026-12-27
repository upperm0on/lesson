// Run: node --test tools/sim-8-14.test.mjs   (from the caos folder)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as m8 from '../src/sim/m8.js';
import * as m9 from '../src/sim/m9.js';
import * as m10 from '../src/sim/m10.js';
import * as m11 from '../src/sim/m11.js';
import * as m12 from '../src/sim/m12.js';
import * as m13 from '../src/sim/m13.js';
import * as m14 from '../src/sim/m14.js';

const eq = assert.deepEqual;
const near = (a, b, tol = 0.005) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);

// ---------- M8 ----------
const stateOf = (b, pid) => m8.processState(b.processes.find((p) => p.pid === pid));
test('M8 mission 1: the editor runs, waits, is ready, runs again', () => {
  const r = m8.play(m8.startBoard(), [{ type: 'admit', pid: 1 }, { type: 'dispatch', pid: 1 }, { type: 'block', pid: 1 }, { type: 'dispatch', pid: 2 }]);
  assert.ok(r.ok);
  eq([stateOf(r.board, 1), stateOf(r.board, 2)], ['blocked', 'running']);
  assert.equal(m8.act(r.board, { type: 'dispatch', pid: 1 }).ok, false); // blocked cannot jump to running
  const woken = m8.act(r.board, { type: 'wake', pid: 1 });
  assert.equal(stateOf(woken.board, 1), 'ready');
  assert.equal(m8.act(woken.board, { type: 'dispatch', pid: 1 }).ok, false); // CPU busy
  const end = m8.play(woken.board, [{ type: 'preempt', pid: 2 }, { type: 'dispatch', pid: 1 }]);
  assert.ok(end.ok);
  eq([stateOf(end.board, 1), stateOf(end.board, 2)], ['running', 'ready']);
});
test('M8 missions 2 and 3: a crash ends the whole process, but only that process', () => {
  const shared = m8.play(m8.threadsVsProcesses(false), [{ type: 'dispatch', pid: 1, tid: 2 }, { type: 'crashThread', pid: 1, tid: 2 }]);
  assert.ok(shared.ok);
  eq(m8.survivors(shared.board), [4]);
  const apart = m8.play(m8.threadsVsProcesses(true), [{ type: 'dispatch', pid: 2 }, { type: 'crashThread', pid: 2 }]);
  assert.ok(apart.ok);
  eq(m8.survivors(apart.board), [1, 3, 4]);
});
test('M8 mission 4: threads that finish normally leave the rest alone; the last one ends the process', () => {
  let b = m8.threadsVsProcesses(false);
  for (const tid of [1, 2, 3]) {
    eq(m8.survivors(b), [1, 4]);
    b = m8.play(b, [{ type: 'dispatch', pid: 1, tid }, { type: 'exitThread', pid: 1, tid }]).board;
  }
  assert.equal(stateOf(b, 1), 'terminated');
  assert.equal(stateOf(m8.act(b, { type: 'reap', pid: 1 }).board, 1), 'gone');
});
test('M8 other rules', () => {
  const b = m8.startBoard();
  const copy = structuredClone(b);
  m8.act(b, { type: 'kill', pid: 1 });
  eq(b, copy); // input untouched
  assert.equal(m8.act(b, { type: 'crashThread', pid: 2 }).ok, false); // must be running
  const java = m8.createBoard([{ pid: 1, name: 'J', threads: 2, managed: true, state: 'ready' }]);
  const r = m8.play(java, [{ type: 'dispatch', pid: 1 }, { type: 'throwInThread', pid: 1 }]);
  assert.equal(stateOf(r.board, 1), 'ready');
  // check question 1
  const s = m8.createBoard([{ pid: 1, name: 'S', threads: 4, state: 'ready' }, { pid: 2, name: 'L', threads: 2, state: 'ready' }]);
  const c = m8.play(s, [{ type: 'dispatch', pid: 1, tid: 3 }, { type: 'crashThread', pid: 1, tid: 3 }]).board;
  assert.equal(c.processes.flatMap((p) => p.threads).filter((t) => t.state !== 'terminated').length, 2);
});

// ---------- M9 ----------
const run = (jobs, opt) => m9.schedule(jobs, opt);
const avg = (jobs, opt) => Object.values(run(jobs, opt).average);
test('M9 worked example and missions', () => {
  const table = [
    [{ algo: 'fcfs' }, 6.667, 11, 6.667], [{ algo: 'sjf' }, 2, 6.333, 2], [{ algo: 'srtf' }, 2, 6.333, 2],
    [{ algo: 'priority' }, 3, 7.333, 3], [{ algo: 'rr', quantum: 1 }, 4, 8.333, 1], [{ algo: 'rr', quantum: 2 }, 4.667, 9, 2],
    [{ algo: 'rr', quantum: 3 }, 6, 10.333, 3], [{ algo: 'rr', quantum: 4 }, 5.667, 10, 4], [{ algo: 'rr', quantum: 8 }, 6.667, 11, 6.667],
  ];
  for (const [opt, ...want] of table) avg(m9.CLINIC, opt).forEach((v, i) => near(v, want[i]));
  eq(run(m9.CLINIC, { algo: 'rr', quantum: 1 }).gantt.map((g) => `${g.id}${g.start}-${g.end}`).join(' '), 'A0-1 B1-2 C2-3 A3-4 B4-5 A5-6 B6-7 A7-8 B8-9 A9-13');
});
test('M9 mission 3: a switch cost of 1', () => {
  const waits = [1, 2, 3, 4, 5, 6, 7, 8].map((quantum) => run(m9.CLINIC, { algo: 'rr', quantum, switchCost: 1 }));
  waits.map((r) => r.average.waiting).forEach((v, i) => near(v, [10.333, 8.333, 9.667, 7.667, 8.333, 9, 9.667, 7.667][i]));
  eq(waits.map((r) => r.total), [22, 18, 18, 16, 16, 16, 16, 15]);
  near(waits[0].average.response, 2);
  assert.equal(waits[0].switchTime, 9);
});
test('M9 mission 4: late arrivals', () => {
  const want = { fcfs: [5.667, 5.667], sjf: [4.667, 4.667], srtf: [2, 0], 'priority-preemptive': [2.667, 1] };
  for (const [algo, [w, r]] of Object.entries(want)) {
    const a = run(m9.LATE_ARRIVALS, { algo }).average;
    near(a.waiting, w);
    near(a.response, r);
  }
});
test('M9 agrees with published examples', () => {
  const uic = [['P1', 0, 8], ['P2', 1, 4], ['P3', 2, 9], ['P4', 3, 5]].map(([id, arrival, burst]) => ({ id, arrival, burst }));
  near(run(uic, { algo: 'fcfs' }).average.waiting, 8.75);
  near(run(uic, { algo: 'sjf' }).average.waiting, 7.75);
  near(run(uic, { algo: 'srtf' }).average.waiting, 6.5);
  const five = [10, 29, 3, 7, 12].map((burst, i) => ({ id: `P${i + 1}`, arrival: 0, burst }));
  near(run(five, { algo: 'fcfs' }).average.waiting, 28);
  near(run(five, { algo: 'sjf' }).average.waiting, 13);
  near(run(five, { algo: 'rr', quantum: 10 }).average.waiting, 23);
});
test('M9 properties on random jobs, idle gaps, and check questions', () => {
  let seed = 7;
  const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n;
  for (let k = 0; k < 400; k++) {
    const jobs = Array.from({ length: 2 + rnd(4) }, (_, i) => ({ id: `J${i}`, arrival: rnd(12), burst: 1 + rnd(9), priority: rnd(4) }));
    const best = run(jobs, { algo: 'srtf' }).average.waiting;
    for (const algo of m9.ALGORITHMS) {
      const r = run(jobs, { algo, quantum: 1 + rnd(5) });
      assert.ok(best <= r.average.waiting + 1e-9);
      assert.equal(r.total, jobs.reduce((s, j) => s + j.burst, 0) + r.idleTime);
      const c = run(jobs, { algo, quantum: 1 + rnd(5), switchCost: 1 });
      assert.ok(c.switchTime === c.switches);
    }
  }
  assert.equal(run([{ id: 'A', arrival: 2, burst: 1 }], {}).idleTime, 2);
  const q = [['A', 6], ['B', 3], ['C', 3]].map(([id, burst]) => ({ id, arrival: 0, burst }));
  near(run(q, { algo: 'fcfs' }).average.waiting, 5);
  near(run(q, { algo: 'sjf' }).average.waiting, 3);
  assert.equal(run(q, { algo: 'rr', quantum: 3, switchCost: 1 }).total, 15);
  const late = [{ id: 'A', arrival: 0, burst: 10 }, { id: 'B', arrival: 3, burst: 2 }];
  eq(run(late, { algo: 'srtf' }).rows.map((r) => r.waiting), [2, 0]);
  eq(run(late, { algo: 'sjf' }).rows.map((r) => r.waiting), [0, 7]);
});

// ---------- M10 ----------
const W = m10.WORKED;
test('M10 missions 1 and 2: all 20 orders', () => {
  assert.equal(m10.runOrder(W, [1, 0, 0, 0, 1, 1]).state.balance, 50);
  assert.equal(m10.runOrder(W, [0, 1, 1, 1, 0, 0]).state.balance, 70);
  assert.equal(m10.runOrder(W, [0, 0, 0, 1, 1, 1]).state.balance, 20);
  const r = m10.allOrders(W);
  assert.equal(r.total, 20);
  eq(r.byBalance, { 20: 2, 50: 9, 70: 9 });
  assert.ok(r.orders.every((o) => o.paid === 80));
});
test('M10 missions 3 and 4: one lock user is not enough; two are', () => {
  eq(m10.allOrders({ ...W, guard: [true, false] }).byBalance, { 20: 8, 50: 32, 70: 16 });
  const both = m10.allOrders({ ...W, guard: [true, true] });
  eq([both.total, both.byBalance, both.wrong], [2, { 20: 2 }, 0]);
  const two = m10.allOrders({ ...W, guard: [true, true], permits: 2 });
  eq([two.total, two.byBalance], [252, { 20: 52, 50: 100, 70: 100 }]);
  assert.ok([both, two].every((x) => x.orders.every((o) => !o.stuck)));
});
test('M10 checking the balance, and check question 1', () => {
  const c = { balance: 100, amounts: [70, 60], guard: [true, true] };
  eq(m10.allOrders({ ...c, check: 'outside' }).byBalance, { 30: 2, 40: 2, '-30': 10 });
  eq(m10.allOrders({ ...c, check: 'inside' }).byBalance, { 30: 1, 40: 1 });
  eq(m10.allOrders({ ...W, balance: 200, amounts: [-50, 80] }).byBalance, { 120: 9, 170: 2, 250: 9 });
});

// ---------- M11 ----------
const doAll = (s, list) => list.reduce((x, [id, r]) => { const q = m11.request(x, id, r); assert.ok(q.ok, q.message); return q.state; }, s);
test('M11 missions 1 and 2: make the deadlock, watch T3 carry on, break it', () => {
  const s = doAll(m11.twoLocks(), [['T1', 'A'], ['T2', 'B'], ['T1', 'B'], ['T2', 'A']]);
  assert.equal(m11.findCycle(s).length, 4);
  eq(m11.deadlocked(s).stuck, ['T1', 'T2']);
  assert.equal(m11.release(s, 'T1', 'A').ok, false);
  assert.equal(m11.request(s, 'T3', 'Printer').granted, true);
  const broken = m11.endThread(s, 'T2');
  eq(broken.woken, [{ thread: 'T1', resource: 'B' }]);
  eq(m11.deadlocked(broken.state).stuck, []);
});
test('M11 mission 3: a lock order', () => {
  const s = doAll(m11.twoLocks({ order: ['A', 'B', 'Printer'] }), [['T1', 'A'], ['T2', 'B']]);
  assert.equal(m11.request(s, 'T2', 'A').reason, 'order');
  const wrong = { T1: ['+A', '+B', '-B', '-A'], T2: ['+B', '+A', '-A', '-B'] };
  const right = { T1: ['+A', '+B', '-B', '-A'], T2: ['+A', '+B', '-B', '-A'] };
  eq(m11.allRuns(wrong, { A: 1, B: 1 }), { total: 14, deadlocks: 4 });
  eq(m11.allRuns(right, { A: 1, B: 1 }), { total: 8, deadlocks: 0 });
  // no reachable state under the rule can deadlock
  const seen = new Set();
  const explore = (x) => {
    const k = JSON.stringify(x);
    if (seen.has(k)) return;
    seen.add(k);
    eq(m11.deadlocked(x).stuck, []);
    for (const id of ['T1', 'T2', 'T3']) for (const r of ['A', 'B', 'Printer']) {
      const a = m11.request(x, id, r);
      if (a.ok) explore(a.state);
      const b = m11.release(x, id, r);
      if (b.ok) explore(b.state);
    }
  };
  explore(m11.twoLocks({ order: ['A', 'B', 'Printer'] }));
  assert.ok(seen.size > 50);
});
test('M11 mission 4: a cycle that is not a deadlock', () => {
  const s = m11.cycleWithoutDeadlock();
  assert.ok(m11.findCycle(s));
  eq(m11.deadlocked(s).stuck, []);
  const next = m11.release(s, 'T2', 'R1');
  eq(next.woken, [{ thread: 'T1', resource: 'R1' }]);
  assert.equal(m11.findCycle(next.state), null);
});
test('M11 single-instance: cycle exactly when deadlocked; and other cases', () => {
  const seen = new Set();
  const explore = (x) => {
    const k = JSON.stringify(x);
    if (seen.has(k)) return;
    seen.add(k);
    assert.equal(!!m11.findCycle(x), m11.deadlocked(x).stuck.length > 0);
    for (const id of ['T1', 'T2', 'T3']) for (const r of ['A', 'B']) {
      const a = m11.request(x, id, r);
      if (a.ok) explore(a.state);
      const b = m11.release(x, id, r);
      if (b.ok) explore(b.state);
    }
  };
  explore(m11.createSystem(['T1', 'T2', 'T3'], { A: 1, B: 1 }));
  assert.ok(seen.size > 50);
  const self = doAll(m11.twoLocks(), [['T1', 'A'], ['T1', 'A']]);
  eq(m11.deadlocked(self).stuck, ['T1']);
  const chain = doAll(m11.createSystem(['T1', 'T2', 'T3'], { A: 1, B: 1, C: 1 }), [['T1', 'A'], ['T2', 'B'], ['T3', 'C'], ['T1', 'B'], ['T2', 'C']]);
  assert.equal(m11.findCycle(chain), null);
  eq(m11.deadlocked(chain).finishes, ['T3', 'T2', 'T1']);
});

// ---------- M12 ----------
test('M12 mission 1: translation', () => {
  const { A, B } = m12.startMemory();
  eq(m12.split(8200), { page: 2, offset: 8 });
  assert.equal(m12.translate(A, 8200).physical, 20488);
  assert.equal(m12.translate(B, 8200).physical, 36872);
  assert.equal(m12.translate(A, 3 * 4096).result, 'fault-disk');
  assert.equal(m12.translate(A, 4 * 4096).result, 'fault-zero');
  assert.equal(m12.translate(A, 5 * 4096).result, 'illegal');
  assert.equal(m12.translate(B, 4096).result, 'illegal');
  assert.equal(m12.translate(A, 10, { write: true }).result, 'illegal');
  assert.equal(m12.translate(m12.loadPage(A, 3, 6), 3 * 4096 + 1).physical, 6 * 4096 + 1);
  assert.equal(m12.translate({ 4: { frame: 2 } }, 20000).physical, 11808); // check question 1
});
test('M12 missions 2 to 4: fault counts', () => {
  eq(m12.sweep(m12.BELADY, 'fifo'), [12, 12, 9, 10, 5, 5]);
  eq(m12.sweep(m12.BELADY, 'lru'), [12, 12, 10, 8, 5, 5]);
  eq(m12.sweep(m12.BELADY, 'opt'), [12, 9, 7, 6, 5, 5]);
  const loop = Array.from({ length: 20 }, (_, i) => (i % 5) + 1);
  eq(m12.sweep(loop, 'lru'), [20, 20, 20, 20, 5, 5]);
  eq(m12.sweep(loop, 'fifo'), [20, 20, 20, 20, 5, 5]);
  eq(m12.sweep(loop, 'opt'), [20, 16, 12, 8, 5, 5]);
  const q = [1, 2, 3, 1, 4, 1, 2];
  eq(['fifo', 'lru', 'opt'].map((a) => m12.replace(q, 3, a).faults), [6, 5, 4]);
  near(m12.averageAccess(0.001), 10100);
});
test('M12 properties: OPT is the true minimum; LRU and OPT never get worse with more frames', () => {
  let seed = 11;
  const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n;
  const brute = (refs, n) => {
    const memo = new Map();
    const go = (i, inRam) => {
      if (i === refs.length) return 0;
      if (inRam.includes(refs[i])) return go(i + 1, inRam);
      const k = `${i}|${inRam}`;
      if (memo.has(k)) return memo.get(k);
      const next = inRam.length < n ? [[...inRam, refs[i]]] : inRam.map((_, v) => inRam.map((p, j) => (j === v ? refs[i] : p)));
      const best = 1 + Math.min(...next.map((x) => go(i + 1, x.sort())));
      memo.set(k, best);
      return best;
    };
    return go(0, []);
  };
  for (let k = 0; k < 200; k++) {
    const refs = Array.from({ length: 12 }, () => 1 + rnd(5));
    for (const n of [1, 2, 3, 4]) assert.equal(m12.replace(refs, n, 'opt').faults, brute(refs, n));
    for (const a of ['lru', 'opt']) m12.sweep(refs, a).reduce((x, y) => (assert.ok(y <= x), y));
  }
});
test('M12 TLB', () => {
  const t = m12.startMemory();
  let r = m12.lookup([], 'A', 2, t);
  eq([r.hit, r.frame], [false, 5]);
  r = m12.lookup(r.tlb, 'B', 2, t);
  eq([r.hit, r.frame], [false, 9]); // same page number, other process
  r = m12.lookup(r.tlb, 'A', 2, t);
  eq([r.hit, r.frame], [true, 5]);
});

// ---------- M13 ----------
const PATH = '/home/ama/notes.txt';
test('M13 mission 1: find the file, then packed against scattered', () => {
  const found = m13.resolvePath(m13.startFs(), PATH);
  assert.equal(found.reads.length, 7);
  eq(found.reads.map((r) => `${r.kind[0]}${r.number}`), ['i2', 'd10', 'i11', 'd11', 'i12', 'd12', 'i13']);
  const file = m13.readFile(m13.startFs(), PATH);
  eq([file.reads.length, file.text], [9, 'Dear Kofi, see you at 4.']);
  const time = (b) => m13.readBlocks(b, { track: 53 });
  near(time(file.reads).total, 86.733);
  near(time(m13.PACKED).total, 8.6);
  near(time(m13.SCATTERED).total, 147.667);
  eq([time(m13.PACKED).travel, time(m13.SCATTERED).travel], [47, 872]);
  near(m13.revolutionMs(), 8.333);
  near(m13.seekMs(200 / 3), 9);
  near(m13.revolutionMs({ rpm: 5400 }) / 2, 5.556);
});
test('M13 mission 2: head travel', () => {
  const go = (a, direction) => m13.headPath(m13.QUEUE.tracks, 53, a, { direction }).travel;
  eq([go('fcfs'), go('sstf'), go('scan', 'down'), go('look', 'down'), go('scan', 'up'), go('look', 'up')], [640, 236, 236, 208, 331, 299]);
  const q = (a) => m13.headPath([90, 20, 60, 10], 50, a).travel; // check question 1
  eq(['fcfs', 'sstf', 'scan', 'look'].map(q), [200, 120, 140, 120]);
});
test('M13 mission 3: what deleting really does', () => {
  const hdd = m13.unlink(m13.startFs('hdd'), PATH);
  eq(hdd.freed, [30, 31]);
  assert.equal(m13.readFile(hdd.fs, PATH).ok, false);
  assert.equal(m13.recoverable(hdd.fs).length, 2);
  assert.equal(m13.recoverable(m13.trim(hdd.fs).fs).length, 2); // nothing to trim on this hard disk
  eq(m13.recoverable(m13.overwrite(hdd.fs, 30, 'new photo').fs).map((b) => b.block), [31]);
  const ssd = m13.unlink(m13.startFs('ssd'), PATH);
  assert.equal(m13.recoverable(ssd.fs).length, 2); // before TRIM is sent
  const trimmed = m13.trim(ssd.fs);
  eq([trimmed.trimmed, m13.recoverable(trimmed.fs)], [[30, 31], []]);
  assert.equal(trimmed.fs.blocks[30].data, 'Dear Kofi, '); // still in the cells, but the drive will not give it
  eq(m13.eraseCells(trimmed.fs).erased, [30, 31]);
});
test('M13 a second name, or an open file, keeps the blocks', () => {
  const two = m13.link(m13.startFs(), PATH, '/home/ama/copy.txt').fs;
  const one = m13.unlink(two, PATH);
  eq(one.freed, []);
  assert.equal(m13.readFile(one.fs, '/home/ama/copy.txt').ok, true);
  const open = m13.unlink(m13.setOpen(m13.startFs(), 13, true).fs, PATH);
  eq(open.freed, []);
  eq(m13.setOpen(open.fs, 13, false).freed, [30, 31]);
});
test('M13 mission 4: crashes', () => {
  const line = (m) => m13.crashTable(m).map((r) => (r.consistent ? (r.garbage ? 'garbage' : r.saved ? 'saved' : 'old') : 'broken'));
  eq(line('none'), ['old', 'broken', 'garbage', 'saved']);
  eq(line('writeback'), ['old', 'old', 'garbage', 'garbage', 'garbage', 'saved']);
  eq(line('ordered'), ['old', 'old', 'old', 'saved', 'saved', 'saved']);
  eq(line('journal'), ['old', 'old', 'saved', 'saved', 'saved', 'saved']);
});

// ---------- M14 ----------
test('M14 missions 1 and 2: permissions', () => {
  assert.equal(m14.toOctal('rwxr-x---'), '750');
  for (let i = 0; i < 512; i++) { const o = i.toString(8).padStart(3, '0'); assert.equal(m14.toOctal(m14.toText(o)), o); }
  const ask = (mode, extra) => Object.fromEntries(m14.USERS.map((u) => [u.name, [...'rwx'].filter((op) => m14.mayAccess({ ...m14.WORKED_FILE, mode, ...extra }, u, op).allowed).join('')]));
  eq(ask('750'), { ama: 'rwx', kofi: 'rx', esi: '', root: 'rwx' });
  eq(ask('640'), { ama: 'rw', kofi: 'r', esi: '', root: 'rw' }); // root may not run a file nobody may run
  eq(ask('470'), { ama: 'r', kofi: 'rwx', esi: '', root: 'rwx' }); // the owner gets only the owner bits
  assert.equal(ask('640', { isDirectory: true }).root, 'rwx');
  assert.throws(() => m14.toOctal('rwxr-s---'));
  assert.equal(m14.toText('640'), 'rw-r-----');
});
test('M14 missions 3 and 4: packing and crashes', () => {
  eq([m14.packing('vms', 20).used, m14.packing('vms', 20).fits], [25600, false]);
  eq([m14.packing('containers', 20).used, m14.packing('containers', 20).fits], [5320, true]);
  eq([m14.mostThatFit('vms'), m14.mostThatFit('containers')], [12, 57]);
  assert.equal(m14.crash('containers', 10, 'host-kernel').length, 10);
  eq(m14.crash('vms', 10, 'guest-kernel', { app: 4 }), [4]);
  assert.equal(m14.crash('vms', 10, 'host-kernel').length, 10);
  eq(m14.crash('containers', 10, 'app', { app: 4 }), [4]);
  assert.equal(m14.crash('containers', 10, 'guest-kernel'), null);
  const good = [1, 2, 3, 5, 6, 10, 15, 30].filter((perVm) => m14.packing('mixed', 30, { perVm }).fits && m14.crash('mixed', 30, 'guest-kernel', { perVm }).length <= 10);
  eq(good, [5, 6, 10]);
  assert.equal(m14.packing('mixed', 30, { perVm: 10 }).used, 11052);
  assert.equal(m14.crash('mixed', 20, 'guest-kernel', { perVm: 5, app: 7 }).length, 5); // check question 3
});
