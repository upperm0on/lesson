// Lab — population & sampling. 360 students in 12 lab rooms, four year groups.
// Draw samples with probability and non-probability procedures and compare
// the sample's year mix and mean coding hours with the true population.
import { createStage, THREE, col, rand, gauss, ease } from '../core/stage3d.js';
import { esc, fmt } from '../ui/format.js';

const ROOMS_X = 4, ROOMS_Z = 3, PER = 30, ROOM_W = 3.2, GAP = 0.7;

// seeded RNG so the population is the same for every student
function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }

export function mount({ canvas, controls }, ctx) {
  const { strata, procedures } = ctx.data;
  const R = rng(7);
  const S = createStage(canvas, { camera: [0, 13, 13.5], target: [0, 0, 0.4], fitAspect: 1.3, maxDistance: 40 });
  S.ground(40, -0.01);

  // ── build the population: rooms 0..11, row by row from the front (z+) to back
  const people = [];
  const roomTiles = [];
  const totalW = ROOMS_X * ROOM_W + (ROOMS_X - 1) * GAP, totalD = ROOMS_Z * ROOM_W + (ROOMS_Z - 1) * GAP;
  for (let rz = 0; rz < ROOMS_Z; rz++) for (let rx = 0; rx < ROOMS_X; rx++) {
    const room = rz * ROOMS_X + rx;
    const cx = -totalW / 2 + ROOM_W / 2 + rx * (ROOM_W + GAP), cz = totalD / 2 - ROOM_W / 2 - rz * (ROOM_W + GAP);
    const tile = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, 0.08, ROOM_W), S.mat('surface', { roughness: 0.9 }));
    tile.position.set(cx, 0.04, cz); tile.receiveShadow = true; S.scene.add(tile);
    roomTiles.push(tile);
    // front rooms hold more first-years (the intro lab), back rooms more seniors
    const tilt = rz / (ROOMS_Z - 1);
    for (let k = 0; k < PER; k++) {
      const u = R();
      const w = strata.map((s, i) => s.share * (1 + (i - 1.5) * 0.9 * (tilt - 0.5)));
      const sum = w.reduce((a, b) => a + b, 0);
      let acc = 0, y = 0;
      for (; y < w.length - 1; y++) { acc += w[y] / sum; if (u < acc) break; }
      const gx = k % 6, gz = Math.floor(k / 6);
      people.push({
        id: people.length, room, year: y,
        hours: Math.max(0, strata[y].hours + (R() - 0.5) * 2 * strata[y].spread),
        x: cx - ROOM_W / 2 + 0.3 + gx * 0.52, z: cz - ROOM_W / 2 + 0.35 + gz * 0.62,
        friends: [],
      });
    }
  }
  // friendships: mostly same room & same year → snowball stays in its bubble
  people.forEach((p) => {
    const mates = people.filter((q) => q !== p && q.room === p.room && q.year === p.year);
    const others = people.filter((q) => q !== p && q.year === p.year && q.room !== p.room);
    for (let k = 0; k < 2 && mates.length; k++) p.friends.push(mates[Math.floor(R() * mates.length)].id);
    if (R() < 0.35 && others.length) p.friends.push(others[Math.floor(R() * others.length)].id);
  });
  const N = people.length;
  const popMean = people.reduce((a, p) => a + p.hours, 0) / N;
  const popMix = strata.map((s, i) => people.filter((p) => p.year === i).length / N);

  // ── meshes
  const geo = new THREE.CapsuleGeometry(0.13, 0.26, 4, 10);
  const mats = strata.map((s) => S.mat(s.color, { roughness: 0.45 }));
  const lit = strata.map((s) => S.mat(s.color, { roughness: 0.35, emissive: col(s.color), emissiveIntensity: 0.45 }));
  const dim = new THREE.MeshStandardMaterial({ color: col('line'), roughness: 0.9, transparent: true, opacity: 0.55 });
  people.forEach((p) => {
    const m = new THREE.Mesh(geo, mats[p.year]);
    m.position.set(p.x, 0.3, p.z); m.castShadow = true; S.scene.add(m); p.mesh = m;
  });
  const researcher = new THREE.Group();
  const rb = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.5, 4, 12), S.mat('ink')); rb.position.y = 0.48; researcher.add(rb);
  const rl = S.label('<b>You</b><small>the researcher</small>', 'island-label'); rl.position.y = 1.3; researcher.add(rl);
  researcher.position.set(-totalW / 2 + 1.2, 0, totalD / 2 + 1.5); S.scene.add(researcher);

  let links = null;
  const clearLinks = () => { if (links) { S.scene.remove(links); links.geometry.dispose(); links = null; } };

  // ── procedures. Each returns { ids, order?, edges?, rooms? }
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const distToYou = (p) => Math.hypot(p.x - researcher.position.x, p.z - researcher.position.z);
  const RUN = {
    random: (n) => ({ ids: shuffle(people.map((p) => p.id)).slice(0, n) }),
    systematic: (n) => { const k = N / n, start = Math.random() * k; return { ids: Array.from({ length: n }, (_, i) => Math.floor(start + i * k)), note: `Every ${k.toFixed(1)}th name on the class list, from a random start.` }; },
    stratified: (n) => ({ ids: strata.flatMap((s, i) => shuffle(people.filter((p) => p.year === i).map((p) => p.id)).slice(0, Math.round(n * popMix[i]))) }),
    cluster: (n) => { const k = Math.max(1, Math.round(n / PER)); const rooms = shuffle([...Array(ROOMS_X * ROOMS_Z).keys()]).slice(0, k); return { ids: people.filter((p) => rooms.includes(p.room)).map((p) => p.id), rooms, note: `${k} whole room${k > 1 ? 's' : ''} picked at random.` }; },
    convenience: (n) => ({ ids: people.slice().sort((a, b) => distToYou(a) - distToYou(b)).slice(0, n).map((p) => p.id), note: 'The people standing closest to you.' }),
    purposive: (n) => ({ ids: people.slice().sort((a, b) => b.hours - a.hours).slice(0, n).map((p) => p.id), note: 'Hand-picked “experts”: the heaviest coders you know of.' }),
    snowball: (n) => {
      const seeds = people.slice().sort((a, b) => distToYou(a) - distToYou(b)).slice(0, 3);
      const seen = new Set(seeds.map((p) => p.id)), order = [...seen], edges = [], q = [...seeds];
      while (q.length && order.length < n) {
        const p = q.shift();
        for (const f of p.friends) if (!seen.has(f) && order.length < n) { seen.add(f); order.push(f); edges.push([p.id, f]); q.push(people[f]); }
      }
      return { ids: order, edges, note: `3 seeds near you, then each person refers friends. Reached ${order.length} before the chain ran dry.` };
    },
    quota: (n) => ({ ids: strata.flatMap((s, i) => people.filter((p) => p.year === i).sort((a, b) => distToYou(a) - distToYou(b)).slice(0, Math.round(n * popMix[i])).map((p) => p.id)), note: 'Right number per year — but the nearest ones in each year.' }),
  };

  controls.innerHTML = `
    <div class="proc-groups">
      ${['probability', 'non-probability'].map((fam) => `<div><p class="eyebrow">${fam === 'probability' ? 'Probability — everyone has a known chance' : 'Non-probability — chosen by convenience or judgement'}</p>
        <div class="chips">${procedures.filter((p) => p.family === fam).map((p) => `<button class="chip-opt" data-p="${p.id}" aria-pressed="false">${esc(p.name)}</button>`).join('')}</div></div>`).join('')}
    </div>
    <label class="slider"><span><b>Sample size</b> <small>n out of ${N} students</small></span><input type="range" min="12" max="120" step="6" value="36" id="n"><output id="nO">36</output></label>
    <button class="btn primary" id="draw" disabled>Pick a procedure</button>
    <div class="mix" id="mix"></div>
    <div class="feedback" id="fb" aria-live="polite"></div>
    <p class="muted small" id="tried"></p>`;
  const $ = (s) => controls.querySelector(s);
  let proc = null, busy = false;
  const tried = new Set();
  controls.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => {
    proc = b.dataset.p;
    controls.querySelectorAll('[data-p]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const d = procedures.find((p) => p.id === proc);
    $('#draw').disabled = false; $('#draw').textContent = `Draw a ${d.name.toLowerCase()} sample`;
    $('#fb').innerHTML = `<div class="fb"><b>${esc(d.name)}.</b> ${fmt(d.how)}</div>`;
  }));
  $('#n').addEventListener('input', () => { $('#nO').textContent = $('#n').value; });

  function mixBars(ids) {
    const sample = ids.map((i) => people[i]);
    const sMix = strata.map((s, i) => sample.filter((p) => p.year === i).length / (sample.length || 1));
    const sMean = sample.reduce((a, p) => a + p.hours, 0) / (sample.length || 1);
    const bar = (mix) => `<span class="mixbar">${mix.map((v, i) => `<i style="width:${(v * 100).toFixed(1)}%;background:var(--${strata[i].color})" title="${esc(strata[i].name)} ${(v * 100).toFixed(0)}%"></i>`).join('')}</span>`;
    $('#mix').innerHTML = `
      <div class="mix-row"><span>Population <small>N = ${N}</small></span>${bar(popMix)}<b>${popMean.toFixed(1)} h</b></div>
      <div class="mix-row"><span>Your sample <small>n = ${sample.length}</small></span>${bar(sMix)}<b>${sMean.toFixed(1)} h</b></div>
      <div class="mix-key">${strata.map((s) => `<span><i style="background:var(--${s.color})"></i>${esc(s.name)}</span>`).join('')}</div>`;
    return { sMean, gap: Math.abs(sMean - popMean), mixErr: sMix.reduce((a, v, i) => a + Math.abs(v - popMix[i]), 0) / 2 };
  }
  mixBars([]);

  $('#draw').addEventListener('click', async () => {
    if (!proc || busy) return; busy = true;
    const n = +$('#n').value;
    const res = RUN[proc](n);
    const set = new Set(res.ids);
    clearLinks();
    roomTiles.forEach((t, i) => { t.material = S.mat(res.rooms?.includes(i) ? 'paper' : 'surface', { roughness: 0.9 }); });
    // reset everyone, then light up the sample in order
    people.forEach((p) => { p.mesh.material = dim; p.mesh.position.y = 0.3; p.mesh.scale.setScalar(1); });
    const order = res.ids;
    const step = Math.max(4, Math.min(30, 1400 / order.length));
    if (res.edges) {
      const pos = new Float32Array(res.edges.length * 6);
      links = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)), new THREE.LineBasicMaterial({ color: col('hot'), transparent: true, opacity: 0.8 }));
      links.geometry.setDrawRange(0, 0); S.scene.add(links);
      res.edges.forEach(([a, b], i) => { pos.set([people[a].x, 0.75, people[a].z, people[b].x, 0.75, people[b].z], i * 6); });
      links.geometry.attributes.position.needsUpdate = true;
    }
    for (let i = 0; i < order.length; i++) {
      const p = people[order[i]];
      p.mesh.material = lit[p.year];
      S.tween(300, (k) => { p.mesh.position.y = 0.3 + k * 0.45; }, ease.back);
      if (links && i >= 3) links.geometry.setDrawRange(0, (i - 2) * 2);
      if (i % 2 === 0) await new Promise((r) => setTimeout(r, step));
    }
    const d = procedures.find((p) => p.id === proc);
    const { sMean, gap, mixErr } = mixBars([...set]);
    const verdict = gap < 1 && mixErr < 0.1 ? ['ok', 'Close to the population.'] : gap < 2 ? ['', 'A bit off.'] : ['no', 'Badly off — this sample is biased.'];
    $('#fb').innerHTML = `<div class="fb ${verdict[0]}"><b>${verdict[1]}</b> Sample mean ${sMean.toFixed(1)} h vs true ${popMean.toFixed(1)} h (off by ${gap.toFixed(1)} h); year mix off by ${(mixErr * 100).toFixed(0)}%. ${res.note ? esc(res.note) + ' ' : ''}${fmt(d.lesson)}</div>`;
    tried.add(proc);
    const fams = new Set([...tried].map((id) => procedures.find((p) => p.id === id).family));
    $('#tried').textContent = `Tried ${tried.size} of ${procedures.length} procedures${fams.size < 2 ? ' — try the other family too' : ''}.`;
    if (tried.size >= 4 && fams.size === 2) ctx.complete('Four sampling procedures compared');
    busy = false;
  });

  return S;
}
