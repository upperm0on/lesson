// Lab 3 — a live 3D citation map built from OpenAlex. Snowball back & forward.
import { createStage, THREE, col, rand } from '../core/stage3d.js';
import { CONFIG } from '../config.js';
import { SOURCES } from '../data/sources.js';
import { workByDoi, searchFirst, worksByIds, citedBy } from '../core/api.js';
import { esc, num } from '../ui/format.js';

const MAX_NODES = 140;

export function mount({ canvas, controls }, ctx) {
  const { seeds } = ctx.data;
  const S = createStage(canvas, { camera: [0, 4, 16], target: [0, 0, 0], minDistance: 5, maxDistance: 40, shadows: false, autoRotate: true });
  const nodes = new Map();      // id -> node
  const edges = [];             // {a: node(citing), b: node(cited)}
  let selected = null, expansions = 0, seedNode = null;
  const cOld = col('old'), cNew = col('new');
  const yearColor = (y) => cOld.clone().lerp(cNew, Math.max(0, Math.min(1, ((y || 2000) - 1960) / (new Date().getFullYear() - 1960))));

  // edges as one LineSegments buffer
  const eGeo = new THREE.BufferGeometry();
  const ePos = new Float32Array(MAX_NODES * 8 * 6);
  eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
  const lines = new THREE.LineSegments(eGeo, new THREE.LineBasicMaterial({ color: col('muted'), transparent: true, opacity: 0.35 }));
  S.scene.add(lines);
  const selRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.04, 8, 48), new THREE.MeshBasicMaterial({ color: col('hot') }));
  selRing.visible = false; S.scene.add(selRing);
  const hoverLabel = S.label('', 'graph-label'); hoverLabel.visible = false; S.scene.add(hoverLabel);

  function addNode(w, near) {
    if (nodes.has(w.id)) return nodes.get(w.id);
    if (nodes.size >= MAX_NODES) return null;
    const r = 0.16 + Math.log10((w.cites || 0) + 1) * 0.12;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshStandardMaterial({ color: yearColor(w.year), roughness: 0.35, emissive: yearColor(w.year), emissiveIntensity: 0.12 }));
    const p = near ? near.pos.clone().add(new THREE.Vector3(rand(-2, 2), rand(-2, 2), rand(-2, 2))) : new THREE.Vector3();
    mesh.position.copy(p);
    S.scene.add(mesh);
    const n = { id: w.id, w, mesh, r, pos: p, vel: new THREE.Vector3() };
    nodes.set(w.id, n);
    S.pick(mesh, () => select(n), (on) => {
      hoverLabel.visible = on && n !== selected;
      if (on) { hoverLabel.element.innerHTML = `<b>${w.year ?? ''}</b> ${esc(w.title.slice(0, 70))}${w.title.length > 70 ? '…' : ''}`; mesh.add(hoverLabel); hoverLabel.position.set(0, r + 0.35, 0); }
    });
    return n;
  }
  function link(citing, cited) {
    if (!citing || !cited || citing === cited) return;
    if (edges.some((e) => e.a === citing && e.b === cited)) return;
    edges.push({ a: citing, b: cited });
  }

  // simple 3D force layout
  S.tick((dt) => {
    const arr = [...nodes.values()];
    const k = Math.min(dt, 0.033) * 60;
    for (let i = 0; i < arr.length; i++) {
      const a = arr[i];
      for (let j = i + 1; j < arr.length; j++) {
        const b = arr[j];
        const d = a.pos.clone().sub(b.pos); const L = Math.max(d.length(), 0.3);
        const f = d.multiplyScalar(0.035 / (L * L * L));
        a.vel.add(f); b.vel.sub(f);
      }
      a.vel.add(a.pos.clone().multiplyScalar(-0.0016)); // gentle pull to centre
    }
    for (const e of edges) {
      const d = e.b.pos.clone().sub(e.a.pos); const L = d.length() || 0.01;
      const f = d.multiplyScalar(((L - 2.4) * 0.006) / L);
      e.a.vel.add(f); e.b.vel.sub(f);
    }
    for (const n of arr) {
      if (n === seedNode) { n.vel.multiplyScalar(0); n.pos.lerp(new THREE.Vector3(), 0.05); }
      n.vel.multiplyScalar(0.86);
      n.pos.addScaledVector(n.vel, k);
      n.mesh.position.copy(n.pos);
    }
    let o = 0;
    for (const e of edges) { if (o + 6 > ePos.length) break; ePos.set([e.a.pos.x, e.a.pos.y, e.a.pos.z, e.b.pos.x, e.b.pos.y, e.b.pos.z], o); o += 6; }
    eGeo.setDrawRange(0, o / 3);
    eGeo.attributes.position.needsUpdate = true;
    if (selected) { selRing.position.copy(selected.pos); selRing.scale.setScalar(selected.r + 0.25); selRing.lookAt(S.camera.position); }
  });

  controls.innerHTML = `
    <label class="field"><span>Seed paper</span>
      <select id="seed">${seeds.map((s, i) => `<option value="${i}">${esc(s.label)}</option>`).join('')}</select></label>
    <form id="seedSearch" class="inline-form"><input name="q" placeholder="…or seed from any title" aria-label="Seed from any paper title"><button class="btn ghost">Go</button></form>
    <div class="paper-card" id="card"><p class="muted">Loading the seed paper…</p></div>
    <div class="row gap">
      <button class="btn chip" id="back" disabled>← Look back <small>references</small></button>
      <button class="btn chip" id="fwd" disabled>Look forward → <small>cited by</small></button>
    </div>
    <div class="legend"><span class="grad"></span><span>older</span><span class="spacer"></span><span>newer</span></div>
    <p class="muted small" id="stats">Size = citations · data live from OpenAlex</p>`;
  const $ = (s) => controls.querySelector(s);

  function select(n) {
    selected = n; selRing.visible = true; hoverLabel.visible = false;
    const w = n.w;
    $('#card').innerHTML = `<p class="paper-year">${w.year ?? '—'} · <b>${num(w.cites)}</b> citations</p>
      <a class="paper-title" href="${esc(w.url)}" target="_blank" rel="noopener">${esc(w.title)}</a>
      <p class="muted small">${esc(w.authors)}${w.venue ? ` · <i>${esc(w.venue)}</i>` : ''}</p>`;
    $('#back').disabled = !(w.refs && w.refs.length) || offline;
    $('#fwd').disabled = !w.cites || offline;
  }
  function stats(msg) { $('#stats').innerHTML = `${nodes.size} papers · ${edges.length} links · ${expansions} expansions${msg ? ` — ${esc(msg)}` : ''}`; }

  function clear() {
    for (const n of nodes.values()) { S.scene.remove(n.mesh); n.mesh.geometry.dispose(); n.mesh.material.dispose(); }
    nodes.clear(); edges.length = 0; S.unpickAll(); selected = null; selRing.visible = false;
  }
  let offline = false;
  async function seedWith(getter) {
    clear();
    $('#card').innerHTML = '<p class="muted"><span class="spinner"></span> Asking OpenAlex…</p>';
    try {
      const w = await getter();
      offline = false;
      seedNode = addNode(w);
      select(seedNode);
      stats();
    } catch (e) {
      offlineMap(e);
    }
  }
  // Fallback: the course’s own bibliography as a small, illustrative map.
  function offlineMap(e) {
    offline = true;
    const ids = Object.keys(SOURCES);
    const made = ids.map((id) => addNode({ id, title: SOURCES[id].title, year: SOURCES[id].year, cites: 200, authors: SOURCES[id].authors, venue: SOURCES[id].venue, url: SOURCES[id].url || `https://doi.org/${SOURCES[id].doi}`, refs: [] }, { pos: new THREE.Vector3() }));
    made.forEach((a, i) => made.forEach((b, j) => { if (a.w.year > b.w.year && (i * 7 + j * 3) % 9 === 0) link(a, b); }));
    seedNode = null; select(made[0]);
    stats(`live index unreachable (${e.message}); showing the course bibliography instead`);
  }

  async function expand(dir) {
    if (!selected || offline) return;
    const n = selected;
    const btn = $(dir === 'back' ? '#back' : '#fwd'); btn.disabled = true;
    const old = btn.innerHTML; btn.innerHTML = '<span class="spinner"></span> fetching…';
    try {
      const works = dir === 'back' ? await worksByIds(n.w.refs.slice(0, CONFIG.api.graphRefs)) : await citedBy(n.id);
      let added = 0;
      for (const w of works) {
        const before = nodes.size;
        const m = addNode(w, n);
        if (!m) break;
        if (nodes.size > before) added++;
        dir === 'back' ? link(n, m) : link(m, n);
        // cross-links between nodes already on the map
        for (const r of w.refs || []) if (nodes.has(r)) link(m, nodes.get(r));
      }
      expansions++;
      stats(`${added} new from ${dir === 'back' ? 'references' : 'citing papers'}`);
      if (expansions >= 2) ctx.complete('You snowballed the literature');
      if (nodes.size >= MAX_NODES) stats('map is full — reseed to start again');
    } catch (e) {
      stats(`couldn’t fetch (${e.message})`);
    } finally { btn.innerHTML = old; select(n); }
  }
  $('#back').addEventListener('click', () => expand('back'));
  $('#fwd').addEventListener('click', () => expand('fwd'));
  $('#seed').addEventListener('change', (e) => seedWith(() => workByDoi(seeds[+e.target.value].doi)));
  $('#seedSearch').addEventListener('submit', (e) => { e.preventDefault(); const q = new FormData(e.target).get('q').trim(); if (q) seedWith(() => searchFirst(q)); });
  seedWith(() => workByDoi(seeds[0].doi));
  return S;
}
