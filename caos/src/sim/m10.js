// Module 10: two threads withdrawing from one balance. Pure functions, no DOM.
export const STEP_TEXT = {
  check: 'read the balance: is there enough?',
  acquire: 'take the lock',
  read: 'read balance into my register',
  compute: 'subtract in my register',
  write: 'write my register back to balance',
  release: 'give the lock back',
};

/**
 * config: {balance, amounts: [30, 50], guard: [bool, bool], permits: 1, check: 'none'|'outside'|'inside'}
 * guard says which threads use the lock. The lock is a counting semaphore: permits 1 makes it a lock.
 * check 'outside' tests the balance before taking the lock, 'inside' tests it while holding the lock.
 */
export const WORKED = { balance: 100, amounts: [30, 50], guard: [false, false], permits: 1, check: 'none' };

export function programFor(config, i) {
  const { guard = [false, false], check = 'none' } = config;
  const work = ['read', 'compute', 'write'];
  const inside = check === 'inside' ? ['check', ...work] : work;
  const locked = guard[i] ? ['acquire', ...inside, 'release'] : inside;
  return check === 'outside' ? ['check', ...locked] : locked;
}

export function createRace(config = WORKED) {
  const c = { permits: 1, check: 'none', guard: [false, false], ...config };
  return {
    config: c,
    balance: c.balance,
    permits: c.permits,
    paid: 0,
    threads: c.amounts.map((amount, i) => ({ amount, program: programFor(c, i), pc: 0, register: null, holding: false, refused: false })),
    history: [],
  };
}

export const isDone = (s) => s.threads.every((t) => t.pc >= t.program.length);

/** Threads that can take a step now. A thread wanting a taken lock cannot. */
export const enabled = (s) =>
  s.threads.flatMap((t, i) => (t.pc < t.program.length && !(t.program[t.pc] === 'acquire' && s.permits === 0) ? [i] : []));

export function step(state, i) {
  if (!enabled(state).includes(i)) return { state, ok: false, message: 'That thread cannot move now.' };
  const s = structuredClone(state);
  const t = s.threads[i];
  const op = t.program[t.pc];
  t.pc += 1;
  if (op === 'acquire') {
    s.permits -= 1;
    t.holding = true;
  } else if (op === 'release') {
    s.permits += 1;
    t.holding = false;
  } else if (op === 'check') {
    if (s.balance < t.amount) {
      t.refused = true;
      t.pc = t.holding ? t.program.indexOf('release') : t.program.length;
    }
  } else if (op === 'read') t.register = s.balance;
  else if (op === 'compute') t.register -= t.amount;
  else if (op === 'write') {
    s.balance = t.register;
    s.paid += t.amount;
  }
  s.history.push({ thread: i, op, balance: s.balance, register: t.register });
  return { state: s, ok: true, message: `Thread ${i + 1}: ${STEP_TEXT[op]}` };
}

/** What the balance should be, given the cash actually handed out. */
export const correctBalance = (s) => s.config.balance - s.paid;
export const isCorrect = (s) => isDone(s) && s.balance === correctBalance(s) && (s.config.check === 'none' || s.balance >= 0);

export function runOrder(config, order) {
  let s = createRace(config);
  for (const i of order) {
    const r = step(s, i);
    if (!r.ok) return { state: s, ok: false };
    s = r.state;
  }
  return { state: s, ok: isDone(s) };
}

/** Every possible order. Steps are the listed ones only; waiting for the lock is not a step. */
export function allOrders(config = WORKED) {
  const orders = [];
  const visit = (s, order) => {
    const next = enabled(s);
    if (!next.length) {
      orders.push({ order, balance: s.balance, paid: s.paid, correct: isCorrect(s), stuck: !isDone(s) });
      return;
    }
    for (const i of next) visit(step(s, i).state, [...order, i]);
  };
  visit(createRace(config), []);
  const byBalance = {};
  for (const o of orders) byBalance[o.balance] = (byBalance[o.balance] ?? 0) + 1;
  return { orders, total: orders.length, byBalance, wrong: orders.filter((o) => !o.correct).length };
}
