// Module 9: CPU scheduling on one CPU, in whole time units. Pure functions, no DOM.
export const ALGORITHMS = ['fcfs', 'sjf', 'srtf', 'rr', 'priority', 'priority-preemptive'];

/** The worked example: three patients, all here at minute 0. */
export const CLINIC = [
  { id: 'A', arrival: 0, burst: 8, priority: 3 },
  { id: 'B', arrival: 0, burst: 4, priority: 1 },
  { id: 'C', arrival: 0, burst: 1, priority: 2 },
];
export const LATE_ARRIVALS = [
  { id: 'A', arrival: 0, burst: 8, priority: 3 },
  { id: 'B', arrival: 1, burst: 4, priority: 1 },
  { id: 'C', arrival: 2, burst: 1, priority: 2 },
];

/**
 * jobs: [{id, arrival, burst, priority?}] with whole-number times. Lower priority number = more urgent.
 * Rules (they must be shown to the student):
 *  - Ties: the running job keeps the CPU; then earlier arrival; then list order.
 *  - Round robin: a job arriving at the instant a slice ends joins the queue before the job that was cut off.
 *  - A switch costs `switchCost` only when the CPU goes from one job to a different one (not for the first job).
 *  - The choice is made when the switch starts, and the chosen job then runs for at least 1 unit.
 */
export function schedule(jobs, { algo = 'fcfs', quantum = 1, switchCost = 0 } = {}) {
  if (!ALGORITHMS.includes(algo)) throw new Error(`unknown algorithm ${algo}`);
  if (!Number.isInteger(quantum) || quantum < 1) throw new Error('quantum must be a whole number of at least 1');
  if (!Number.isInteger(switchCost) || switchCost < 0) throw new Error('switchCost must be a whole number of at least 0');
  for (const j of jobs)
    if (!Number.isInteger(j.arrival) || j.arrival < 0 || !Number.isInteger(j.burst) || j.burst < 1)
      throw new Error(`job ${j.id}: arrival must be a whole number >= 0 and burst a whole number >= 1`);

  const all = jobs.map((j, order) => ({ ...j, order, left: j.burst, start: null, end: null }));
  const incoming = [...all].sort((a, b) => a.arrival - b.arrival || a.order - b.order);
  const key = { sjf: (j) => j.burst, srtf: (j) => j.left, priority: (j) => j.priority ?? 0, 'priority-preemptive': (j) => j.priority ?? 0 }[algo];
  const preemptive = algo === 'srtf' || algo === 'priority-preemptive';
  const gantt = [];
  const queue = []; // ready jobs, in the order they joined
  let time = 0;
  let last = null;

  const admit = () => {
    while (incoming.length && incoming[0].arrival <= time) queue.push(incoming.shift());
  };
  const paint = (id, kind, from, to) => {
    const prev = gantt.at(-1);
    if (prev && prev.id === id && prev.kind === kind && prev.end === from) prev.end = to;
    else gantt.push({ id, kind, start: from, end: to });
  };
  const best = () => {
    if (!key) return queue[0];
    return queue.reduce((a, b) => (key(b) - key(a) || b.arrival - a.arrival || b.order - a.order) < 0 ? b : a);
  };

  admit();
  while (queue.length || incoming.length) {
    if (!queue.length) {
      paint(null, 'idle', time, incoming[0].arrival);
      time = incoming[0].arrival;
      admit();
    }
    const job = best();
    queue.splice(queue.indexOf(job), 1);
    if (last && last !== job && switchCost) {
      paint(null, 'switch', time, time + switchCost);
      time += switchCost;
      admit();
    }
    job.start ??= time;
    let slice = 0;
    while (true) {
      paint(job.id, 'run', time, time + 1);
      time += 1;
      job.left -= 1;
      slice += 1;
      admit();
      if (job.left === 0) {
        job.end = time;
        break;
      }
      if (algo === 'rr' && slice === quantum) {
        queue.push(job);
        break;
      }
      if (preemptive && queue.length && key(best()) < key(job)) {
        queue.push(job);
        break;
      }
    }
    last = job;
  }

  const rows = all.map((j) => ({
    id: j.id,
    arrival: j.arrival,
    burst: j.burst,
    start: j.start,
    end: j.end,
    turnaround: j.end - j.arrival,
    waiting: j.end - j.arrival - j.burst, // everything that was not its own running, switches included
    response: j.start - j.arrival,
  }));
  const mean = (k) => (rows.length ? rows.reduce((s, r) => s + r[k], 0) / rows.length : 0);
  const sum = (kind) => gantt.filter((g) => g.kind === kind).reduce((s, g) => s + g.end - g.start, 0);
  return {
    gantt,
    rows,
    average: { waiting: mean('waiting'), turnaround: mean('turnaround'), response: mean('response') },
    total: time,
    switches: switchCount(gantt),
    switchTime: sum('switch'),
    idleTime: sum('idle'),
  };
}

function switchCount(gantt) {
  const runs = gantt.filter((g) => g.kind === 'run');
  return runs.filter((g, i) => i && g.id !== runs[i - 1].id).length;
}
