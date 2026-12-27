// Module 13: disk timing, head scheduling, a tiny file system, journaling. Pure functions, no DOM.

/** A teaching disk. 250 blocks of 4 KB per track at 7200 rpm is 120 MB/s; the average random seek is about 9 ms. */
export const DISK = { tracks: 200, blocksPerTrack: 250, rpm: 7200, settleMs: 1, perTrackMs: 0.12 };

export const revolutionMs = (d = DISK) => 60000 / d.rpm;
export const seekMs = (distance, d = DISK) => (distance === 0 ? 0 : d.settleMs + d.perTrackMs * distance);

/**
 * Reads blocks [{track, sector}] in order. The platter never stops, so the wait depends on where it is when the head arrives.
 * At time 0 the head is on `track` and sector 0 is just arriving under it.
 */
export function readBlocks(blocks, { track = 0, disk = DISK } = {}) {
  const rev = revolutionMs(disk);
  let time = 0;
  const steps = blocks.map((b) => {
    const seek = seekMs(Math.abs(b.track - track), disk);
    const travel = Math.abs(b.track - track);
    const angle = ((time + seek) / rev) % 1;
    let turn = (((b.sector / disk.blocksPerTrack - angle) % 1) + 1) % 1;
    if (turn > 1 - 1e-6) turn = 0; // rounding, not a real extra turn
    const rotation = turn * rev;
    const transfer = rev / disk.blocksPerTrack;
    track = b.track;
    time += seek + rotation + transfer;
    return { ...b, travel, seek, rotation, transfer, done: time };
  });
  const sum = (k) => steps.reduce((s, x) => s + x[k], 0);
  return { steps, total: time, travel: sum('travel'), seek: sum('seek'), rotation: sum('rotation'), transfer: sum('transfer') };
}

export const PACKED = Array.from({ length: 8 }, (_, i) => ({ track: 100, sector: i }));
export const SCATTERED = [20, 180, 45, 150, 5, 120, 70, 199].map((track, i) => ({ track, sector: (i * 97) % 250 }));

/** The usual textbook queue. */
export const QUEUE = { start: 53, tracks: [98, 183, 37, 122, 14, 124, 65, 67] };

/**
 * algo: 'fcfs' | 'sstf' | 'scan' | 'look'. direction: 'down' (towards 0) or 'up', for scan and look.
 * SCAN goes to the edge before turning, and only if requests remain behind it. LOOK turns at the last request.
 * SSTF ties go to the request that came first. All requests are already in the queue.
 */
export function headPath(tracks, start, algo, { direction = 'down', maxTrack = 199 } = {}) {
  let order;
  let edge = null;
  if (algo === 'fcfs') order = [...tracks];
  else if (algo === 'sstf') {
    const left = [...tracks];
    order = [];
    let at = start;
    while (left.length) {
      const next = left.reduce((a, b) => (Math.abs(b - at) < Math.abs(a - at) ? b : a));
      left.splice(left.indexOf(next), 1);
      order.push(next);
      at = next;
    }
  } else if (algo === 'scan' || algo === 'look') {
    const low = tracks.filter((t) => t < start || (t === start && direction === 'down')).sort((a, b) => b - a);
    const high = tracks.filter((t) => t > start || (t === start && direction === 'up')).sort((a, b) => a - b);
    const [first, second] = direction === 'down' ? [low, high] : [high, low];
    order = [...first, ...second];
    if (algo === 'scan' && second.length) edge = { after: first.length, track: direction === 'down' ? 0 : maxTrack };
  } else throw new Error(`unknown algorithm ${algo}`);
  const path = [start, ...order];
  if (edge) path.splice(edge.after + 1, 0, edge.track);
  const travel = path.slice(1).reduce((s, t, i) => s + Math.abs(t - path[i]), 0);
  return { order, path, travel };
}

/** Tiny file system. Directories hold names -> inode numbers; an inode holds block numbers and a link count, never a name. */
export function startFs(media = 'hdd') {
  return {
    media,
    trimPending: [],
    inodes: {
      2: { type: 'dir', links: 3, blocks: [10], at: { track: 20, sector: 0 } },
      11: { type: 'dir', links: 3, blocks: [11], at: { track: 20, sector: 40 } },
      12: { type: 'dir', links: 2, blocks: [12], at: { track: 21, sector: 0 } },
      13: { type: 'file', links: 1, blocks: [30, 31], at: { track: 21, sector: 40 }, open: 0 },
    },
    // data: what the chips or platter hold. mapped: whether the drive will still hand it over.
    blocks: {
      10: { data: { home: 11 }, used: true, mapped: true, at: { track: 60, sector: 10 } },
      11: { data: { ama: 12 }, used: true, mapped: true, at: { track: 61, sector: 90 } },
      12: { data: { 'notes.txt': 13 }, used: true, mapped: true, at: { track: 62, sector: 30 } },
      30: { data: 'Dear Kofi, ', used: true, mapped: true, at: { track: 120, sector: 100 } },
      31: { data: 'see you at 4.', used: true, mapped: true, at: { track: 120, sector: 101 } },
    },
  };
}

/** Finds a path one directory at a time; `reads` is every disk read with nothing in memory yet. */
export function resolvePath(fs, path) {
  if (!path.startsWith('/')) return { ok: false, reason: 'not-absolute', reads: [] };
  const reads = [];
  const readInode = (n) => {
    reads.push({ kind: 'inode', number: n, why: `inode ${n}`, ...fs.inodes[n].at });
    return fs.inodes[n];
  };
  let number = 2; // the root's inode number is fixed, so the search has somewhere to start
  let inode = readInode(number);
  for (const name of path.split('/').filter(Boolean)) {
    if (inode.type !== 'dir') return { ok: false, reason: 'not-a-directory', reads };
    let found;
    for (const b of inode.blocks) {
      reads.push({ kind: 'directory', number: b, why: `look for "${name}"`, ...fs.blocks[b].at });
      if (Object.hasOwn(fs.blocks[b].data, name)) {
        found = fs.blocks[b].data[name];
        break;
      }
    }
    if (found === undefined) return { ok: false, reason: 'no-such-name', reads };
    number = found;
    inode = readInode(number);
  }
  return { ok: true, number, inode, reads };
}

export function readFile(fs, path) {
  const r = resolvePath(fs, path);
  if (!r.ok || r.inode.type !== 'file') return { ...r, ok: false };
  const reads = [...r.reads, ...r.inode.blocks.map((b) => ({ kind: 'data', number: b, why: 'file contents', ...fs.blocks[b].at }))];
  return { ok: true, number: r.number, reads, text: r.inode.blocks.map((b) => fs.blocks[b].data).join('') };
}

const parentOf = (path) => [path.slice(0, path.lastIndexOf('/')) || '/', path.slice(path.lastIndexOf('/') + 1)];

/** A second name for the same file. */
export function link(fs, from, to) {
  const s = structuredClone(fs);
  const file = resolvePath(s, from);
  const [dir, name] = parentOf(to);
  const parent = resolvePath(s, dir);
  if (!file.ok || file.inode.type !== 'file' || !parent.ok || parent.inode.type !== 'dir') return { fs, ok: false };
  const entries = s.blocks[parent.inode.blocks[0]].data;
  if (Object.hasOwn(entries, name)) return { fs, ok: false };
  entries[name] = file.number;
  file.inode.links += 1;
  return { fs: s, ok: true };
}

/** Removes the name. The blocks are freed only when no name is left and no program has the file open. */
export function unlink(fs, path) {
  const s = structuredClone(fs);
  const file = resolvePath(s, path);
  if (!file.ok || file.inode.type !== 'file') return { fs, ok: false, reason: file.reason ?? 'not-a-file' };
  const [dir, name] = parentOf(path);
  const parent = resolvePath(s, dir);
  delete s.blocks[parent.inode.blocks[0]].data[name];
  file.inode.links -= 1;
  const freed = file.inode.links === 0 && !file.inode.open ? freeInode(s, file.number) : [];
  return { fs: s, ok: true, freed };
}

export function setOpen(fs, number, open) {
  const s = structuredClone(fs);
  const inode = s.inodes[number];
  if (!inode || inode.type !== 'file') return { fs, ok: false };
  inode.open = open ? 1 : 0;
  const freed = !open && inode.links === 0 ? freeInode(s, number) : [];
  return { fs: s, ok: true, freed };
}

function freeInode(s, number) {
  const { blocks } = s.inodes[number];
  for (const b of blocks) s.blocks[b].used = false;
  if (s.media === 'ssd') s.trimPending.push(...blocks);
  delete s.inodes[number];
  return blocks;
}

/** The system tells the SSD which blocks are free. Often weekly, not at once. Does nothing here on a hard disk. */
export function trim(fs) {
  const s = structuredClone(fs);
  const trimmed = s.trimPending.filter((b) => !s.blocks[b].used);
  for (const b of trimmed) s.blocks[b].mapped = false;
  s.trimPending = [];
  return { fs: s, trimmed };
}

/** Later, in its own time, the SSD erases the cells it no longer needs. */
export function eraseCells(fs) {
  const s = structuredClone(fs);
  const erased = Object.keys(s.blocks).filter((b) => !s.blocks[b].mapped && s.blocks[b].data !== null).map(Number);
  for (const b of erased) s.blocks[b].data = null;
  return { fs: s, erased };
}

/** New data lands on a free block. */
export function overwrite(fs, block, data) {
  if (!fs.blocks[block] || fs.blocks[block].used) return { fs, ok: false };
  const s = structuredClone(fs);
  Object.assign(s.blocks[block], { data, used: true, mapped: true });
  s.trimPending = s.trimPending.filter((b) => b !== block);
  return { fs: s, ok: true };
}

/** What a recovery app can still read from free blocks by asking the drive. */
export const recoverable = (fs) =>
  Object.entries(fs.blocks).filter(([, b]) => !b.used && b.mapped && typeof b.data === 'string').map(([n, b]) => ({ block: Number(n), data: b.data }));

/**
 * Adding one block to a file changes three things: the data block (D), the inode (I) and the free-block map (B).
 * Each step below is one write that lands completely; a crash falls between steps.
 */
export const JOURNAL_STEPS = {
  none: ['I', 'B', 'D'],
  writeback: ['log I B', 'commit', 'I', 'B', 'D'],
  ordered: ['D', 'log I B', 'commit', 'I', 'B'],
  journal: ['log D I B', 'commit', 'D', 'I', 'B'],
};

/** Crash after `done` steps, restart, replay the journal if it was committed. */
export function crashAfter(mode, done, steps = JOURNAL_STEPS[mode]) {
  const ran = steps.slice(0, done);
  const disk = new Set(ran.filter((s) => s.length === 1));
  const log = ran.find((s) => s.startsWith('log'));
  const replayed = ran.includes('commit');
  if (replayed) for (const x of log.split(' ').slice(1)) disk.add(x);
  const [d, i, b] = ['D', 'I', 'B'].map((x) => disk.has(x));
  return {
    onDisk: { data: d, inode: i, bitmap: b },
    replayed,
    consistent: i === b, // the inode and the free-block map agree
    garbage: i && !d, // the file now points at a block with old contents
    saved: d && i && b, // the student's new text is really there
  };
}
export const crashTable = (mode) => JOURNAL_STEPS[mode].map((_, i) => crashAfter(mode, i)).concat(crashAfter(mode, JOURNAL_STEPS[mode].length));
