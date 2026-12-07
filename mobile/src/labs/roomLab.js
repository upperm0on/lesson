// Lab 9 — Kill the app, ship an update (code + phone + table, 2D).
// Beside the phone: what is in memory, and the market.db "items" table on disk with its schema version.
// The student adds an item, kills the app (memory vs Room), then ships version 2 (a new `market` column)
// with no migration (crash on startup), destructive fallback (Esi's rows wiped) or Migration(1, 2) (rows kept).
import { createSvgStage } from '../core/stage2d.js';
import { phone, codeLabLayout } from '../core/phone2d.js';
import { missionList } from '../core/chart2d.js';
import { setCode } from '../ui/code.js';
import { esc, fmt } from '../ui/format.js';

/** Pure model of Esi's phone: process memory, the on-disk database and the installed app version (testable in Node). */
export function createStore(D) {
  const s = {
    storage: 'memory', appVersion: 1, choice: 'none', installed: 'none',
    running: true, crashed: false,
    db: { version: 1, cols: ['id', 'name', 'price'], rows: D.seedRows.map((r) => ({ ...r })) },
    mem: [],
  };
  const load = () => { s.mem = s.storage === 'room' ? s.db.rows.map((r) => ({ ...r })) : []; };
  load();
  return {
    s,
    setStorage(v) { s.storage = v; s.running = true; s.crashed = false; load(); },   // a new build of the app
    add() {
      const id = Math.max(0, ...s.db.rows.map((r) => r.id), ...s.mem.map((r) => r.id)) + 1;
      const row = { id, ...D.newItem, ...(s.db.cols.includes('market') ? { market: null } : {}) };
      s.mem.push({ ...row });
      if (s.storage === 'room') s.db.rows.push({ ...row });
      return row;
    },
    kill() { s.running = false; s.crashed = false; s.mem = []; },
    reopen() {
      s.running = true; s.crashed = false;
      if (s.storage === 'room' && s.appVersion > s.db.version) {
        if (s.installed === 'none') { s.crashed = true; s.running = false; return 'crash'; }
        if (s.installed === 'destructive') { s.db = { version: 2, cols: ['id', 'name', 'price', 'market'], rows: [] }; load(); return 'wiped'; }
        s.db.version = 2; s.db.cols.push('market'); s.db.rows.forEach((r) => { r.market = null; }); load(); return 'migrated';
      }
      load(); return 'ok';
    },
    /** Install version 2 over the top: the process restarts, the disk is untouched until Room opens it. */
    update() { s.appVersion = 2; s.installed = s.choice; s.mem = []; s.running = false; return this.reopen(); },
    resetPhone() {
      s.appVersion = 1; s.crashed = false; s.running = true;
      s.db = { version: 1, cols: ['id', 'name', 'price'], rows: D.seedRows.map((r) => ({ ...r })) };
      load();
    },
  };
}

/** A system dialog sized for a small drawn phone (title may be several short lines). */
function sysDialog(S, P, { title, body = [], buttons = [] }) {
  S.clear(P.overlay);
  const col = (t) => S.color(t);
  const { x, y, W, H } = P.frame;
  S.el('rect', { x: x + 12, y: y + 12, width: W - 24, height: H - 24, rx: 16, style: 'fill:rgba(0,0,0,.45)' }, P.overlay);
  const dw = Math.min(W - 36, 240), dh = 26 + title.length * 18 + body.length * 16 + buttons.length * 32 + 8;
  const dx = x + (W - dw) / 2, dy = y + (H - dh) / 2;
  S.el('rect', { x: dx, y: dy, width: dw, height: dh, rx: 12, style: `fill:${col('surface')}` }, P.overlay);
  title.forEach((t, i) => S.el('text', { x: dx + 12, y: dy + 24 + i * 18, style: `font-size:13px;font-weight:600;fill:${col('ink')}`, text: t }, P.overlay));
  body.forEach((t, i) => S.el('text', { x: dx + 12, y: dy + 26 + title.length * 18 + i * 16, style: `font-size:11px;fill:${col('ink-2')}`, text: t }, P.overlay));
  buttons.forEach((b, i) => {
    const g = S.el('g', {}, P.overlay);
    if (b.id) g.dataset.id = b.id;
    const by = dy + 18 + title.length * 18 + body.length * 16 + i * 32;
    S.el('rect', { x: dx + 8, y: by, width: dw - 16, height: 26, rx: 7, style: `fill:${col('bg-2')}` }, g);
    S.el('text', { x: dx + 20, y: by + 17, style: `font-size:12px;font-weight:600;fill:${col('accent')}`, text: b.label }, g);
    S.pick(g, () => { S.clear(P.overlay); b.fn?.(); });
  });
}

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const L = codeLabLayout(canvas);
  canvas.style.gridTemplateColumns = 'minmax(0, 1fr) minmax(0, 1fr)';
  const S = createSvgStage(L.stage, { width: 400, height: 660 });
  const col = (t) => S.color(t);
  const M = createStore(D);
  const seedN = D.seedRows.length;
  let memLost = false, roomKept = false, addedMem = false, addedRoom = false, hl = '';

  // ── code column
  L.code.innerHTML = '<div id="rmCode"></div><p class="cl-label">Logcat</p><div class="log" id="rmLog" aria-live="polite"></div>';
  const codeEl = L.code.querySelector('#rmCode'), logEl = L.code.querySelector('#rmLog');
  const lines = [];
  const log = (cls, t) => { lines.push(`<div class="${cls}">${esc(t)}</div>`); logEl.innerHTML = lines.slice(-12).join(''); logEl.scrollTop = logEl.scrollHeight; };

  function snippet() {
    const s = M.s;
    if (s.storage === 'memory') return {
      kotlin: `class MarketViewModel : ViewModel() {
>>     private val items = mutableStateListOf<Item>()   // memory only
    fun add(name: String, price: Int) { items += Item(name, price) }
}`,
      java: `public class MarketViewModel extends ViewModel {
>>     private final List<Item> items = new ArrayList<>();   // memory only
    public void add(String name, int price) { items.add(new Item(name, price)); }
}`,
    };
    const v2 = s.appVersion === 2, c = s.choice;
    const m = (k) => (hl === k ? '>> ' : '');
    const crash = s.crashed ? '!! ' : '';
    const kotlin = [
      '@Entity(tableName = "items")',
      'data class ItemEntity(',
      '    @PrimaryKey(autoGenerate = true) val id: Long = 0,',
      '    val name: String,',
      '    val price: Int,',
      ...(v2 ? [`${m('col')}    val market: String? = null,          // new in version 2`] : []),
      ')',
      '',
      `${m('version')}@Database(entities = [ItemEntity::class], version = ${s.appVersion})`,
      'abstract class MarketDb : RoomDatabase() { abstract fun items(): ItemDao }',
      '',
      ...(v2 && c === 'migration' ? [
        'val MIGRATION_1_2 = object : Migration(1, 2) {',
        '    override fun migrate(db: SupportSQLiteDatabase) {',
        `${m('choice')}        db.execSQL("ALTER TABLE items ADD COLUMN market TEXT")`,
        '    }',
        '}'] : []),
      'Room.databaseBuilder(context, MarketDb::class.java, "market.db")',
      ...(v2 && c === 'migration' ? [`${m('choice')}    .addMigrations(MIGRATION_1_2)`] : []),
      ...(v2 && c === 'destructive' ? [`${m('choice')}    .fallbackToDestructiveMigration()   // deletes every row`] : []),
      `${crash}    .build()${v2 && c === 'none' ? '                          // no path from 1 to 2' : ''}`,
    ].join('\n');
    const java = [
      '@Entity(tableName = "items")',
      'public class ItemEntity {',
      '    @PrimaryKey(autoGenerate = true) public long id;',
      '    @NonNull public String name;',
      '    public int price;',
      ...(v2 ? [`${m('col')}    @Nullable public String market;      // new in version 2`] : []),
      '}',
      '',
      `${m('version')}@Database(entities = {ItemEntity.class}, version = ${s.appVersion})`,
      'public abstract class MarketDb extends RoomDatabase { public abstract ItemDao items(); }',
      '',
      ...(v2 && c === 'migration' ? [
        'static final Migration MIGRATION_1_2 = new Migration(1, 2) {',
        '    @Override public void migrate(@NonNull SupportSQLiteDatabase db) {',
        `${m('choice')}        db.execSQL("ALTER TABLE items ADD COLUMN market TEXT");`,
        '    }',
        '};'] : []),
      'Room.databaseBuilder(context, MarketDb.class, "market.db")',
      ...(v2 && c === 'migration' ? [`${m('choice')}    .addMigrations(MIGRATION_1_2)`] : []),
      ...(v2 && c === 'destructive' ? [`${m('choice')}    .fallbackToDestructiveMigration()   // deletes every row`] : []),
      `${crash}    .build();`,
    ].join('\n');
    return { kotlin, java };
  }

  // ── stage: phone (top left), memory box (top right), the table (bottom)
  const P = phone(S, { cx: 100, cy: 200, height: 370, title: 'Pocket Market' });
  const side = S.group(), tbl = S.group();

  function drawScreen() {
    P.clear();
    const s = M.s;
    if (!s.running) {
      P.setTitle('Launcher');
      P.rect(0, 0, P.w, P.h, { fill: 'bg-2', stroke: 'none', r: 0 });
      P.text(P.w / 2, P.h / 2 - 8, 'Home screen', { anchor: 'middle', size: 14, weight: 600, fill: 'muted' });
      P.text(P.w / 2, P.h / 2 + 12, s.crashed ? 'app crashed' : 'app not running', { anchor: 'middle', size: 12, fill: s.crashed ? 'bad' : 'muted' });
      if (s.crashed) sysDialog(S, P, { title: ['Pocket Market', 'keeps stopping'], buttons: [{ label: 'App info' }, { label: 'Close app', id: 'close-app' }] });
      return;
    }
    P.setTitle(`Pocket Market v${s.appVersion}`);
    if (!s.mem.length) {
      P.text(P.w / 2, 50, 'No items yet', { anchor: 'middle', size: 13, weight: 600, fill: 'muted' });
      P.text(P.w / 2, 70, 'Tap “Add item”', { anchor: 'middle', size: 11, fill: 'muted' });
    }
    s.mem.slice(0, 6).forEach((r, i) => {
      const y = 8 + i * 36;
      P.rect(6, y, P.w - 12, 30);
      P.text(12, y + 19, r.name.length > 16 ? r.name.slice(0, 15) + '…' : r.name, { size: 11, weight: 600 });
      P.text(P.w - 12, y + 19, `₵${r.price}`, { size: 11, anchor: 'end', fill: 'ink-2' });
    });
    if (s.mem.length > 6) P.text(8, 8 + 6 * 36 + 10, `+ ${s.mem.length - 6} more`, { size: 11, fill: 'muted' });
  }

  function drawSide() {
    S.clear(side);
    const s = M.s, x = 205, y = 30, w = 188;
    S.el('text', { x, y, style: `font-size:14px;font-weight:600;fill:${col('ink')}`, text: 'In memory' }, side);
    S.el('text', { x, y: y + 16, style: `font-size:11px;fill:${col('muted')}`, text: 'the running process (RAM)' }, side);
    const h = 150;
    S.el('rect', { x, y: y + 26, width: w, height: h, rx: 10, style: `fill:${col(s.running ? 'surface' : 'bg-2')};stroke:${col(s.running ? 'accent' : 'line')};stroke-width:1.5;stroke-dasharray:${s.running ? 'none' : '5 4'}` }, side);
    if (!s.running) {
      S.el('text', { x: x + w / 2, y: y + 26 + h / 2, 'text-anchor': 'middle', style: `font-size:13px;font-weight:600;fill:${col('bad')}`, text: s.crashed ? 'crashed: nothing loaded' : 'process gone: empty' }, side);
    } else {
      if (!s.mem.length) S.el('text', { x: x + 12, y: y + 50, style: `font-size:12px;fill:${col('muted')}`, text: '(empty list)' }, side);
      s.mem.slice(0, 7).forEach((r, i) => S.el('text', { x: x + 12, y: y + 50 + i * 18, style: `font-size:12px;fill:${col('ink-2')}`, text: `• ${r.name}` }, side));
    }
    S.el('text', { x, y: y + h + 50, style: `font-size:12px;fill:${col('muted')}`, text: s.storage === 'room' ? 'The list is loaded from' : 'This build never writes' }, side);
    S.el('text', { x, y: y + h + 66, style: `font-size:12px;fill:${col('muted')}`, text: s.storage === 'room' ? 'market.db and saved back to it.' : 'to market.db.' }, side);
  }

  function drawTable() {
    S.clear(tbl);
    const s = M.s, db = s.db, x = 8, y0 = 420, W = 384;
    const used = s.storage === 'room';
    S.el('text', { x, y: y0 - 14, style: `font-size:14px;font-weight:600;fill:${col('ink')}`, text: 'market.db · table “items”' }, tbl);
    S.el('text', { x: x + W, y: y0 - 14, 'text-anchor': 'end', style: `font-size:13px;font-weight:700;fill:${col(db.version === 2 ? 'good' : 'ink-2')}`, text: `schema v${db.version}` }, tbl);
    const widths = { id: 40, name: 170, price: 70, market: 104 };
    const cols = db.cols;
    const g = S.el('g', { opacity: used ? 1 : 0.45 }, tbl);
    let cx = x;
    const rowH = 26;
    cols.forEach((c) => {
      const fresh = c === 'market';
      S.el('rect', { x: cx, y: y0, width: widths[c], height: rowH, style: `fill:${col(fresh ? 'mark' : 'bg-2')};stroke:${col('line')}` }, g);
      S.el('text', { x: cx + 8, y: y0 + 17, style: `font-size:12px;font-weight:600;fill:${col('ink')}`, text: c }, g);
      cx += widths[c];
    });
    const rows = db.rows.slice(0, 6);
    if (!rows.length) S.el('text', { x: x + 10, y: y0 + rowH + 22, style: `font-size:13px;font-weight:600;fill:${col('bad')}`, text: '0 rows' }, g);
    rows.forEach((r, i) => {
      let cx2 = x;
      const y = y0 + rowH * (i + 1);
      const isNew = r.id > seedN;
      cols.forEach((c) => {
        S.el('rect', { x: cx2, y, width: widths[c], height: rowH, style: `fill:${col(isNew ? 'surface' : 'surface')};stroke:${col('line')}` }, g);
        const v = c === 'market' ? (r.market == null ? 'NULL' : r.market) : c === 'price' ? `${r.price}` : String(r[c]);
        S.el('text', { x: cx2 + 8, y: y + 17, style: `font-size:12px;fill:${col(c === 'market' ? 'muted' : isNew ? 'accent' : 'ink-2')}`, text: v }, g);
        cx2 += widths[c];
      });
    });
    if (db.rows.length > 6) S.el('text', { x, y: y0 + rowH * 7 + 16, style: `font-size:11px;fill:${col('muted')}`, text: `+ ${db.rows.length - 6} more rows` }, g);
    const note = !used ? 'Not used by this build (in-memory storage)' : `${db.rows.length} row${db.rows.length === 1 ? '' : 's'} on disk · Esi’s data: ${D.seedRows.filter((r) => db.rows.some((x2) => x2.id === r.id)).length}/${seedN}`;
    S.el('text', { x, y: 650, style: `font-size:12px;font-weight:600;fill:${col(used && db.rows.length === 0 ? 'bad' : 'muted')}`, text: note }, tbl);
  }

  function render() {
    drawScreen(); drawSide(); drawTable();
    setCode(codeEl, snippet(), { compact: true });
    const s = M.s;
    const btn = (id) => controls.querySelector(id);
    btn('#add').disabled = !s.running;
    btn('#kill').disabled = !s.running;
    btn('#reopen').disabled = s.running;
    btn('#ship').disabled = s.storage !== 'room' || s.db.version >= 2;
    btn('#resetPhone').disabled = s.appVersion === 1 && s.db.version === 1 && s.db.rows.length === seedN;
    controls.querySelector('#v2').style.opacity = s.storage === 'room' ? 1 : 0.5;
  }

  // ── controls
  controls.innerHTML = `
    <ul class="missions" id="ms"></ul>
    <div><p class="cl-label" style="margin:0 0 6px">1 · Where does the list live?</p>
      <div class="toggle-row"><button class="chip-opt" data-storage="memory" aria-pressed="true">In memory only</button><button class="chip-opt" data-storage="room" aria-pressed="false">Room (market.db)</button></div></div>
    <div class="toggle-row">
      <button class="chip-opt" id="add">Add “${esc(D.newItem.name)}”</button>
      <button class="chip-opt" id="kill">Kill the app</button>
      <button class="chip-opt" id="reopen">Reopen</button>
    </div>
    <div id="v2"><p class="cl-label" style="margin:0 0 6px">2 · Update to v2 (adds a <code class="ic">market</code> column), with…</p>
      <div class="toggle-row">
        <button class="chip-opt" data-choice="none" aria-pressed="true">no migration</button>
        <button class="chip-opt" data-choice="destructive" aria-pressed="false">fallbackToDestructiveMigration()</button>
        <button class="chip-opt" data-choice="migration" aria-pressed="false">Migration(1, 2) with ALTER TABLE</button>
      </div>
      <div class="toggle-row" style="margin-top:8px"><button class="btn chip" id="ship">Ship v2 to Esi’s phone</button><button class="btn chip" id="resetPhone">Put Esi back on v1</button></div>
    </div>
    <div class="readout" id="read">Esi already has ${seedN} items saved in market.db (version 1). Right now the app keeps its list **in memory only**. Add an item, then kill the app.</div>`;
  const read = controls.querySelector('#read');
  const say = (h) => { read.innerHTML = fmt(h); };
  const ms = missionList(controls.querySelector('#ms'), [
    { id: 'persist', text: 'Add an item and **kill** the app with **memory-only** storage, then reopen: lost. Do the same with **Room**: kept.' },
    { id: 'crash', text: 'With Room, ship **v2 without a migration**. What happens on Esi’s phone?' },
    { id: 'migrate', text: 'Ship v2 **with Migration(1, 2)** and keep all of Esi’s rows.' },
  ], () => ctx.complete('You can ship a schema change safely.'));

  controls.querySelectorAll('[data-storage]').forEach((b) => b.addEventListener('click', () => {
    M.setStorage(b.dataset.storage);
    controls.querySelectorAll('[data-storage]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    addedMem = addedRoom = false; hl = '';
    log('i', `--- new build installed: ${M.s.storage === 'room' ? 'Room' : 'in-memory list'} ---`);
    render();
    say(M.s.storage === 'room' ? `Now the list is **read from market.db** when the app opens: Esi’s ${M.s.db.rows.length} rows appear. Add an item, kill, reopen.` : 'The list lives in a ViewModel field: **memory only**. It starts empty every time the process starts.');
  }));
  controls.querySelectorAll('[data-choice]').forEach((b) => b.addEventListener('click', () => {
    M.s.choice = b.dataset.choice; hl = 'choice';
    controls.querySelectorAll('[data-choice]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    render();
    say({
      none: 'v2 bumps `version = 2` and adds the column, but gives Room **no way** to get from 1 to 2.',
      destructive: '`fallbackToDestructiveMigration()`: if there is no migration, Room **drops the tables and starts empty**. Fine for a cache, never for user records.',
      migration: '`Migration(1, 2)` runs `ALTER TABLE items ADD COLUMN market TEXT` on the old table: the rows stay, the new column starts as NULL.',
    }[M.s.choice]);
  }));
  controls.querySelector('#add').addEventListener('click', () => {
    const r = M.add(); hl = '';
    if (M.s.storage === 'room') { addedRoom = true; log('d', `D/Room: INSERT INTO items (name, price) VALUES ('${r.name}', ${r.price})`); }
    else { addedMem = true; log('d', `D/Market: items += ${r.name} (memory)`); }
    render();
    say(M.s.storage === 'room' ? `Added “${r.name}”. It is in memory **and** written as a row in market.db.` : `Added “${r.name}”. It is only in the **memory** box: the table on disk didn’t change.`);
  });
  controls.querySelector('#kill').addEventListener('click', () => {
    M.kill();
    log('e', 'I/ActivityManager: Killing com.pocketmarket (cached): low memory');
    render();
    say('The process is gone, and with it **everything in memory**. Only the disk is left. Reopen the app.');
  });
  controls.querySelector('#reopen').addEventListener('click', () => {
    M.reopen();
    const s = M.s;
    log('d', `D/Market: app started · ${s.mem.length} items loaded`);
    render();
    if (s.storage === 'memory') {
      say(addedMem ? `The list starts **empty**: “${D.newItem.name}” existed only in memory, so it died with the process.` : 'The list is empty, as always for memory-only storage. Add an item first, then kill and reopen.');
      if (addedMem) memLost = true;
      addedMem = false;
    } else {
      const kept = s.mem.some((r) => r.name === D.newItem.name);
      say(kept ? `Room read the table back: **${s.mem.length} items**, including “${D.newItem.name}”. Disk outlives the process.` : `Room read ${s.mem.length} rows back from market.db. Add an item, kill and reopen to see it stay.`);
      if (kept && addedRoom) roomKept = true;
    }
    if (memLost && roomKept) ms.done('persist');
    else if (memLost && !roomKept && s.storage === 'memory') say(read.textContent + ' Now switch to **Room** and try again.');
  });
  controls.querySelector('#ship').addEventListener('click', () => {
    const before = M.s.db.rows.length;
    const r = M.update();
    hl = 'choice';
    log('i', '--- Play Store: Pocket Market updated to v2 ---');
    if (r === 'crash') {
      hl = 'version';
      log('e', 'E/AndroidRuntime: FATAL EXCEPTION: arch_disk_io_0');
      log('e', 'E/AndroidRuntime: Process: com.pocketmarket, PID: 4821');
      log('e', `E/AndroidRuntime: ${D.crash}`);
      render();
      say('**Crash on startup.** The disk says version 1, the app says version 2, and there is no migration, so Room **refuses to open** the database rather than guess. Every existing user sees this. (Esi’s rows are still on disk: pick a fix and ship again.)');
      ms.done('crash');
    } else if (r === 'wiped') {
      log('w', 'W/ROOM: Destroying all tables: no migration from 1 to 2 (fallbackToDestructiveMigration)');
      log('d', 'D/Market: app started · 0 items loaded');
      render();
      say(`No crash, but the app opened with an **empty table**. Room dropped “items” and made a new v2 one: **all ${before} of Esi’s rows are gone**. Put her back on v1 and try a real migration.`);
    } else {
      log('d', 'D/ROOM: Migrating market.db 1 → 2: ALTER TABLE items ADD COLUMN market TEXT');
      log('d', `D/Market: app started · ${M.s.mem.length} items loaded`);
      render();
      const all = D.seedRows.every((x) => M.s.db.rows.some((y) => y.id === x.id));
      say(`The migration **added the column** and kept every row: ${M.s.db.rows.length} items, \`market\` = NULL until Esi fills it in.`);
      if (all) ms.done('migrate');
    }
  });
  controls.querySelector('#resetPhone').addEventListener('click', () => {
    M.resetPhone(); hl = '';
    log('i', '--- Esi’s phone back on v1 with her original data ---');
    render();
    say(`Esi is back on version 1 with her ${seedN} rows. Choose how v2 handles the change and ship again.`);
  });

  log('d', 'D/Market: app started · 0 items loaded');
  render();
  return S;
}
