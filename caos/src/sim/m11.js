// Module 11: resource-allocation graph. Pure functions, no DOM.

/** resources: {A: 1, printer: 2}. order: ['A','B'] switches the lock-order rule on. */
export function createSystem(threadIds, resources, { order = null } = {}) {
  return {
    order,
    resources: { ...resources },
    threads: Object.fromEntries(threadIds.map((id) => [id, { holds: {}, wants: null, ended: false }])),
    queue: [], // threads waiting, oldest first
  };
}

export const free = (s, r) => s.resources[r] - Object.values(s.threads).reduce((n, t) => n + (t.holds[r] ?? 0), 0);

/** Asks for one instance. Granted if one is free; otherwise the thread waits. */
export function request(state, id, r) {
  const s = structuredClone(state);
  const t = s.threads[id];
  const no = (reason, message) => ({ state, ok: false, reason, message });
  if (!t || t.ended) return no('ended', `${id} is not running.`);
  if (!(r in s.resources)) return no('unknown', `There is no ${r}.`);
  if (t.wants) return no('waiting', `${id} is waiting for ${t.wants} and cannot do anything else.`);
  if (s.order) {
    const rank = s.order.indexOf(r);
    const late = Object.keys(t.holds).find((h) => s.order.indexOf(h) >= rank);
    if (late) return no('order', `Lock order: ${r} must be taken before ${late}, and ${id} already holds ${late}.`);
  }
  if (free(s, r) > 0) {
    t.holds[r] = (t.holds[r] ?? 0) + 1;
    return { state: s, ok: true, granted: true, message: `${id} now holds ${r}.` };
  }
  t.wants = r;
  s.queue.push(id);
  return { state: s, ok: true, granted: false, message: `${id} waits for ${r}.` };
}

export function release(state, id, r) {
  const s = structuredClone(state);
  const t = s.threads[id];
  if (!t || t.ended || !t.holds[r]) return { state, ok: false, reason: 'not-held', message: `${id} does not hold ${r}.` };
  if (t.wants) return { state, ok: false, reason: 'waiting', message: `${id} is waiting, so it never reaches the line that releases ${r}.` };
  drop(t, r);
  return { state: s, ok: true, woken: wake(s), message: `${id} released ${r}.` };
}

/** Ends a thread and takes back all it holds: the "break the deadlock by force" button. */
export function endThread(state, id) {
  const s = structuredClone(state);
  const t = s.threads[id];
  if (!t || t.ended) return { state, ok: false, reason: 'ended', message: `${id} is not running.` };
  t.holds = {};
  t.wants = null;
  t.ended = true;
  s.queue = s.queue.filter((x) => x !== id);
  return { state: s, ok: true, woken: wake(s), message: `${id} was ended and everything it held was taken back.` };
}

function drop(t, r) {
  t.holds[r] -= 1;
  if (!t.holds[r]) delete t.holds[r];
}

function wake(s) {
  const woken = [];
  for (const id of [...s.queue]) {
    const t = s.threads[id];
    if (free(s, t.wants) > 0) {
      t.holds[t.wants] = (t.holds[t.wants] ?? 0) + 1;
      woken.push({ thread: id, resource: t.wants });
      t.wants = null;
      s.queue = s.queue.filter((x) => x !== id);
    }
  }
  return woken;
}

/** Arrows: a request goes thread -> resource, an assignment goes resource -> thread. */
export function edges(s) {
  return Object.entries(s.threads).flatMap(([id, t]) => [
    ...(t.wants ? [{ from: `t:${id}`, to: `r:${t.wants}`, kind: 'request' }] : []),
    ...Object.entries(t.holds).map(([r, count]) => ({ from: `r:${r}`, to: `t:${id}`, kind: 'assignment', count })),
  ]);
}

/** One cycle as a list of nodes, or null. */
export function findCycle(s) {
  const out = {};
  for (const e of edges(s)) (out[e.from] ??= []).push(e.to);
  const state = {};
  const path = [];
  const visit = (n) => {
    state[n] = 'open';
    path.push(n);
    for (const m of out[n] ?? []) {
      if (state[m] === 'open') return path.slice(path.indexOf(m));
      if (!state[m]) {
        const c = visit(m);
        if (c) return c;
      }
    }
    path.pop();
    state[n] = 'closed';
    return null;
  };
  for (const n of Object.keys(out)) {
    if (!state[n]) {
      const c = visit(n);
      if (c) return c;
    }
  }
  return null;
}

/**
 * Deadlock test that is right for any number of instances: suppose every thread that is not
 * waiting finishes and gives everything back. Repeat. Whoever can never get what it wants is deadlocked
 * (or stuck behind a deadlock).
 */
export function deadlocked(s) {
  const spare = Object.fromEntries(Object.keys(s.resources).map((r) => [r, free(s, r)]));
  let left = Object.keys(s.threads).filter((id) => !s.threads[id].ended);
  const finishes = [];
  let moved = true;
  while (moved) {
    moved = false;
    for (const id of left) {
      const t = s.threads[id];
      if (t.wants && spare[t.wants] === 0) continue;
      for (const [r, n] of Object.entries(t.holds)) spare[r] += n;
      finishes.push(id);
      left = left.filter((x) => x !== id);
      moved = true;
    }
  }
  return { stuck: left, finishes };
}

/** Runs every order of fixed scripts, e.g. {T1: ['+A','+B','-B','-A'], T2: ['+B','+A','-A','-B']}. */
export function allRuns(scripts, resources) {
  const ids = Object.keys(scripts);
  let total = 0;
  let dead = 0;
  const visit = (s, pc) => {
    const can = ids.filter((id) => pc[id] < scripts[id].length && !s.threads[id].wants);
    if (!can.length) {
      total += 1;
      if (deadlocked(s).stuck.length) dead += 1;
      return;
    }
    for (const id of can) {
      const op = scripts[id][pc[id]];
      const r = op[0] === '+' ? request(s, id, op.slice(1)) : release(s, id, op.slice(1));
      if (!r.ok) throw new Error(r.message);
      visit(r.state, { ...pc, [id]: pc[id] + 1 });
    }
  };
  visit(createSystem(ids, resources), Object.fromEntries(ids.map((id) => [id, 0])));
  return { total, deadlocks: dead };
}

/** The worked example, plus a bystander that shows a deadlock does not freeze everybody. */
export const twoLocks = (opts) => createSystem(['T1', 'T2', 'T3'], { A: 1, B: 1, Printer: 1 }, opts);

/** A cycle that is not a deadlock: R1 and R2 have two instances each; T2 and T4 are not waiting. */
export function cycleWithoutDeadlock() {
  let s = createSystem(['T1', 'T2', 'T3', 'T4'], { R1: 2, R2: 2 });
  for (const [id, r] of [['T1', 'R2'], ['T2', 'R1'], ['T3', 'R1'], ['T4', 'R2'], ['T1', 'R1'], ['T3', 'R2']]) s = request(s, id, r).state;
  return s;
}
