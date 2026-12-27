// Module 8: process and thread states. Pure functions, no DOM.
// Threads are what the CPU runs. A process's state is worked out from its threads.
export const MOVES = {
  admit: ['new', 'ready'],
  dispatch: ['ready', 'running'],
  preempt: ['running', 'ready'],
  block: ['running', 'blocked'],
  wake: ['blocked', 'ready'],
};

/** specs: [{pid, name, threads?: 1, state?: 'new'|'ready'|'running'|'blocked', managed?: false}] */
export function createBoard(specs, { cores = 1 } = {}) {
  const processes = specs.map((s) => ({
    pid: s.pid,
    name: s.name,
    managed: !!s.managed,
    ended: null, // 'exit' | 'killed' | 'crash' once it has terminated
    threads: Array.from({ length: s.threads ?? 1 }, (_, i) => ({ tid: i + 1, state: s.state ?? 'new' })),
  }));
  const board = { cores, processes, log: [] };
  if (runningThreads(board).length > cores) throw new Error('more running threads than cores');
  return board;
}

/** The worked example: one editor waiting for a file, and a music player that wants the CPU too. */
export const startBoard = () =>
  createBoard([
    { pid: 1, name: 'Editor', state: 'new' },
    { pid: 2, name: 'Music', state: 'ready' },
  ]);

/** Three tabs drawn two ways: three threads of one process, or three processes. */
export const threadsVsProcesses = (separate) =>
  createBoard(
    separate
      ? [1, 2, 3].map((n) => ({ pid: n, name: `Tab ${n}`, state: 'ready' })).concat({ pid: 4, name: 'Music', state: 'ready' })
      : [{ pid: 1, name: 'Browser', threads: 3, state: 'ready' }, { pid: 4, name: 'Music', state: 'ready' }],
  );

export const runningThreads = (b) =>
  b.processes.flatMap((p) => p.threads.filter((t) => t.state === 'running').map((t) => ({ pid: p.pid, tid: t.tid })));

export function processState(p) {
  if (p.ended) return p.reaped ? 'gone' : 'terminated';
  for (const s of ['running', 'ready', 'blocked', 'new']) if (p.threads.some((t) => t.state === s)) return s;
  return 'terminated';
}

export const survivors = (b) => b.processes.filter((p) => !p.ended).map((p) => p.pid);

/**
 * action: {type, pid, tid?}. Types: admit, dispatch, preempt, block, wake,
 * crashThread, throwInThread, exitThread, exitProcess, kill, reap.
 * Returns {board, ok, message}. The input board is never changed.
 */
export function act(board, { type, pid, tid = 1 }) {
  const b = structuredClone(board);
  const p = b.processes.find((x) => x.pid === pid);
  const done = (message) => {
    b.log.push({ type, pid, tid, message });
    return { board: b, ok: true, message };
  };
  const refuse = (message) => ({ board, ok: false, message });
  if (!p || p.reaped) return refuse('There is no such process.');
  const end = (how) => {
    p.ended = how;
    for (const t of p.threads) t.state = 'terminated';
  };

  if (type === 'reap') {
    if (!p.ended) return refuse('It has not ended, so there is no exit status to collect.');
    p.reaped = true;
    return done(`The parent collected process ${pid}'s exit status. Its last record is removed.`);
  }
  if (p.ended) return refuse(`Process ${pid} has already ended.`);
  if (type === 'kill') {
    end('killed');
    return done(`Process ${pid} was killed, with all its threads.`);
  }
  const t = p.threads.find((x) => x.tid === tid);
  if (!t) return refuse('There is no such thread.');

  if (type in MOVES) {
    const [from, to] = MOVES[type];
    if (t.state !== from) {
      if (type === 'dispatch' && t.state === 'blocked')
        return refuse('It is still waiting. When the wait ends it becomes ready, and only then can it be given the CPU.');
      return refuse(`"${type}" needs a ${from} thread; this one is ${t.state}.`);
    }
    if (type === 'dispatch' && runningThreads(b).length >= b.cores)
      return refuse('Every core is busy. Something must leave the CPU first.');
    t.state = to;
    return done(`Process ${pid}, thread ${tid}: ${from} to ${to}.`);
  }
  // A thread can only do these to itself by executing, so it must be running.
  if (t.state !== 'running') return refuse('Only a running thread can do that: it takes an instruction to do it.');
  if (type === 'exitProcess') {
    end('exit');
    return done(`Process ${pid} exited, with all its threads.`);
  }
  if (type === 'crashThread') {
    end('crash');
    return done(`Thread ${tid} touched memory it may not use. The signal ends all of process ${pid}. Other processes carry on.`);
  }
  if (type === 'exitThread' || type === 'throwInThread') {
    if (type === 'throwInThread' && !p.managed) return refuse('Only for a managed (Java-style) process.');
    t.state = 'terminated';
    if (p.threads.every((x) => x.state === 'terminated')) {
      p.ended = 'exit';
      return done(`That was the last thread, so process ${pid} ended too.`);
    }
    return done(`Only thread ${tid} ended. The rest of process ${pid} carries on.`);
  }
  return refuse(`Unknown action "${type}".`);
}

/** Apply a list of actions; stops being ok at the first refusal but reports every result. */
export function play(board, actions) {
  const results = [];
  for (const a of actions) {
    const r = act(board, a);
    results.push(r);
    board = r.board;
  }
  return { board, results, ok: results.every((r) => r.ok) };
}
