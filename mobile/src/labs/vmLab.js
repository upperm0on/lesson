// Lab 8 — Same rotation, new home for the data (code + phone, 2D).
// The student chooses where the basket and search word live (a field in the Activity, a ViewModel, or a
// ViewModel with SavedStateHandle), then rotates, goes Home and lets Android kill the process.
// Lifetime bars under the phone show the Activity instances being replaced while one ViewModel carries on,
// until the process dies and takes the ViewModel with it.
import { createSvgStage } from '../core/stage2d.js';
import { phone, codeLabLayout } from '../core/phone2d.js';
import { missionList } from '../core/chart2d.js';
import { setCode } from '../ui/code.js';
import { esc, fmt } from '../ui/format.js';

/** Pure model: who holds the basket and the search word, and what each event destroys (testable in Node). */
export function createVm(D, ownerId) {
  const s = {
    owner: ownerId, t: 0, screen: 'app', land: false, nAct: 1, nVm: 1, nProc: 1,
    basket: [...D.basket], search: D.search, bundleSearch: null,
    segs: { proc: [{ n: 1, a: 0, b: null }], act: [{ n: 1, a: 0, b: null }], vm: [{ n: 1, a: 0, b: null }], saved: [] },
    events: [{ t: 0, label: 'start' }],
  };
  const end = (row) => { const g = s.segs[row].at(-1); if (g && g.b == null) g.b = s.t; };
  const begin = (row, n) => s.segs[row].push({ n, a: s.t, b: null });
  const saveBundle = () => {
    if (s.owner !== 'savedstate') return;
    s.bundleSearch = s.search;
    if (!s.segs.saved.length) begin('saved', 1);
  };
  return {
    s,
    can: (a) => ({ rotate: s.screen === 'app', home: s.screen === 'app', kill: s.screen === 'bg', open: s.screen !== 'app', fill: s.screen === 'app' }[a]),
    act(a) {
      if (a === 'fill') { s.basket = [...D.basket]; s.search = D.search; return; }
      s.t += 1;
      s.events.push({ t: s.t, label: { rotate: 'rotate', home: 'Home', kill: 'killed', open: 'open' }[a] });
      if (a === 'rotate') {
        s.land = !s.land;
        saveBundle();                       // onSaveInstanceState runs before the old Activity goes
        end('act'); s.nAct += 1; begin('act', s.nAct);
        if (s.owner === 'activity') { s.basket = []; s.search = ''; }
      } else if (a === 'home') {
        s.screen = 'bg'; saveBundle();
      } else if (a === 'kill') {
        s.screen = 'dead'; end('act'); end('vm'); end('proc');
      } else if (a === 'open') {
        if (s.screen === 'dead') {
          s.nProc += 1; s.nAct += 1; s.nVm += 1;
          begin('proc', s.nProc); begin('act', s.nAct); begin('vm', s.nVm);
          s.basket = [];                    // the old ViewModel's StateFlow died with the process
          s.search = s.owner === 'savedstate' && s.bundleSearch != null ? s.bundleSearch : '';
        }
        s.screen = 'app';
      }
    },
  };
}

export function mount({ canvas, controls }, ctx) {
  const D = ctx.data;
  const L = codeLabLayout(canvas);
  canvas.style.gridTemplateColumns = 'minmax(0, 1fr) minmax(0, 1fr)';
  const S = createSvgStage(L.stage, { width: 400, height: 660 });
  const col = (t) => S.color(t);
  let owner = D.owners[0].id;
  let M = createVm(D, owner);
  const ownerOf = (id) => D.owners.find((o) => o.id === id);

  // ── code column
  L.code.innerHTML = '<div id="vmCode"></div><p class="cl-label">Logcat · tag:Market</p><div class="log" id="vmLog" aria-live="polite"></div>';
  const codeEl = L.code.querySelector('#vmCode'), logEl = L.code.querySelector('#vmLog');
  const lines = [];
  const log = (cls, t) => { lines.push(`<div class="${cls}">${esc(t)}</div>`); logEl.innerHTML = lines.slice(-12).join(''); logEl.scrollTop = logEl.scrollHeight; };

  const SNIP = {
    activity: {
      kotlin: `class MainActivity : ComponentActivity() {
>>     private val basket = mutableStateListOf<Item>()   // a field: dies with this Activity
>>     private var search by mutableStateOf("")
    override fun onCreate(saved: Bundle?) {
        super.onCreate(saved)
        setContent { MarketScreen(basket, search, onSearch = { search = it }) }
    }
}`,
      java: `public class MainActivity extends AppCompatActivity {
>>     private final List<Item> basket = new ArrayList<>();   // a field: dies with this Activity
>>     private String search = "";
    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        setContentView(R.layout.activity_main);
        badge.setText(String.valueOf(basket.size()));
    }
}`,
    },
    viewmodel: {
      kotlin: `class MarketViewModel(private val repo: ItemRepository) : ViewModel() {
    private val _state = MutableStateFlow(MarketUiState())
    val state: StateFlow<MarketUiState> = _state.asStateFlow()

>>     var search by mutableStateOf("")       // in memory, like the basket

    fun add(item: Item) = _state.update { it.copy(basket = it.basket + item) }
}

// In the composable:
>> val vm: MarketViewModel = viewModel()     // the SAME instance after rotation
val ui by vm.state.collectAsStateWithLifecycle()`,
      java: `public class MarketViewModel extends ViewModel {
    private final MutableLiveData<List<Item>> basket = new MutableLiveData<>(new ArrayList<>());
>>     private String search = "";              // in memory, like the basket

    public LiveData<List<Item>> getBasket() { return basket; }
    public void add(Item item) { /* copy the list, add, basket.setValue(next) */ }
}

// In the Activity:
>> MarketViewModel vm = new ViewModelProvider(this).get(MarketViewModel.class);
vm.getBasket().observe(this, items -> badge.setText(String.valueOf(items.size())));`,
    },
    savedstate: {
      kotlin: `class MarketViewModel(
    private val repo: ItemRepository,
>>     private val saved: SavedStateHandle,
) : ViewModel() {
    private val _state = MutableStateFlow(MarketUiState())   // basket: memory only
    val state: StateFlow<MarketUiState> = _state.asStateFlow()

>>     var search: String
        get() = saved["search"] ?: ""
>>         set(v) { saved["search"] = v }     // written into saved instance state

    fun add(item: Item) = _state.update { it.copy(basket = it.basket + item) }
}`,
      java: `public class MarketViewModel extends ViewModel {
    private final MutableLiveData<List<Item>> basket = new MutableLiveData<>(new ArrayList<>());   // memory only
>>     private final SavedStateHandle saved;

    public MarketViewModel(SavedStateHandle saved) { this.saved = saved; }

    public LiveData<List<Item>> getBasket() { return basket; }
    public String getSearch() { String s = saved.get("search"); return s == null ? "" : s; }
>>     public void setSearch(String s) { saved.set("search", s); }   // written into saved instance state
}`,
    },
  };

  // ── stage: phone (top) and lifetime bars (bottom)
  const P = phone(S, { cx: 200, cy: 190, height: 330, title: 'Pocket Market', onLayout: () => drawScreen() });
  const bars = S.group();

  function drawScreen() {
    if (!P.screen) return;
    P.clear();
    const s = M.s;
    if (s.screen !== 'app') {
      P.setTitle('Launcher');
      P.rect(0, 0, P.w, P.h, { fill: 'bg-2', stroke: 'none', r: 0 });
      P.text(P.w / 2, P.h / 2 - 8, 'Home screen', { anchor: 'middle', size: 14, weight: 600, fill: 'muted' });
      P.text(P.w / 2, P.h / 2 + 12, s.screen === 'dead' ? 'process killed' : 'app in background', { anchor: 'middle', size: 12, fill: s.screen === 'dead' ? 'bad' : 'muted' });
      return;
    }
    P.setTitle('Pocket Market');
    const land = P.landscape;
    const fx = 8, fw = land ? 120 : P.w - 16;
    P.field(fx, 8, fw, s.search ? `🔍 ${s.search}` : '', { hint: '🔍 Search…' });
    const bx = land ? 140 : 8, by = land ? 18 : 68;
    P.text(bx, by, `Basket · ${s.basket.length} item${s.basket.length === 1 ? '' : 's'}`, { size: 13, weight: 600, fill: s.basket.length ? 'ink' : 'bad' });
    if (!s.basket.length) P.text(bx, by + 20, '(empty)', { size: 12, fill: 'muted' });
    s.basket.forEach((b, i) => P.text(bx + 4, by + 20 + i * 17, `• ${b}`, { size: 12, fill: 'ink-2' }));
    P.text(land ? 8 : 8, land ? 70 : P.h - 12, `Activity #${s.nAct}`, { size: 11, fill: 'muted' });
    if (land) P.text(8, 88, `ViewModel #${s.nVm}`, { size: 11, fill: 'muted' });
    else P.text(P.w - 8, P.h - 12, `ViewModel #${s.nVm}`, { size: 11, fill: 'muted', anchor: 'end' });
  }

  function drawBars() {
    S.clear(bars);
    const s = M.s;
    const y0 = 380, x0 = 112, x1 = 392;
    const first = Math.max(0, s.t - 7), span = Math.max(6, s.t - first + 1);
    const X = (t) => x0 + ((Math.max(t, first) - first) / span) * (x1 - x0);
    S.el('text', { x: 8, y: y0, style: `font-size:14px;font-weight:600;fill:${col('ink')}`, text: 'Who is alive, and for how long' }, bars);
    const rows = [
      ['proc', 'Process', 'muted'], ['act', 'Activity', 'ink-2'], ['vm', 'ViewModel', 'accent'],
      ...(owner === 'savedstate' ? [['saved', 'Saved state', 'good']] : []),
    ];
    rows.forEach(([k, label, tone], r) => {
      const y = y0 + 22 + r * 40;
      S.el('text', { x: 8, y: y + 20, style: `font-size:13px;font-weight:600;fill:${col(tone)}`, text: label }, bars);
      S.el('rect', { x: x0, y: y + 4, width: x1 - x0, height: 24, rx: 6, style: `fill:${col('bg-2')}` }, bars);
      s.segs[k].forEach((g) => {
        const b = g.b == null ? s.t + 1 : g.b;
        if (b <= first) return;
        const xa = X(g.a), xb = X(b);
        S.el('rect', { x: xa + 1, y: y + 4, width: Math.max(4, xb - xa - 2), height: 24, rx: 6, style: `fill:${col(tone)};opacity:${g.b == null ? 0.9 : 0.45}` }, bars);
        const lab = k === 'saved' ? `search = "${s.bundleSearch ?? ''}"` : `#${g.n}`;
        if (xb - xa > 24) S.el('text', { x: xa + 8, y: y + 21, style: `font-size:12px;font-weight:600;fill:${col('bg')}`, text: lab }, bars);
        if (g.b != null && b < s.t + 1) S.el('text', { x: xb - 2, y: y + 21, 'text-anchor': 'end', style: `font-size:13px;font-weight:700;fill:${col('bad')}`, text: '✕' }, bars);
      });
    });
    // event ticks along the bottom
    const yb = y0 + 22 + rows.length * 40 + 6;
    s.events.filter((e) => e.t >= first).forEach((e) => {
      const x = X(e.t);
      S.el('line', { x1: x, x2: x, y1: y0 + 22, y2: yb, style: `stroke:${col('line')};stroke-dasharray:3 3` }, bars);
      S.el('text', { x: x + 3, y: yb + 14, style: `font-size:11px;fill:${col(e.label === 'killed' ? 'bad' : 'muted')}`, text: e.label }, bars);
    });
    S.el('text', { x: 8, y: yb + 14, style: `font-size:11px;fill:${col('muted')}`, text: 'events →' }, bars);
  }

  function render() {
    drawScreen();
    drawBars();
    setCode(codeEl, SNIP[owner], { compact: true });
    controls.querySelectorAll('[data-act]').forEach((b) => { b.disabled = !M.can(b.dataset.act); });
  }

  // ── controls
  const ACTS = [['rotate', 'Rotate ⟳'], ['home', 'Press Home'], ['kill', 'Android kills the process'], ['open', 'Open again'], ['fill', 'Refill basket + search']];
  controls.innerHTML = `
    <ul class="missions" id="ms"></ul>
    <div><p class="cl-label" style="margin:0 0 6px">Where do the basket and search word live?</p>
      <div class="toggle-row" id="owners">${D.owners.map((o, i) => `<button class="chip-opt" data-owner="${o.id}" aria-pressed="${i === 0}">${esc(o.label)}</button>`).join('')}</div></div>
    <div class="toggle-row" id="acts">${ACTS.map(([a, l]) => `<button class="chip-opt" data-act="${a}">${esc(l)}</button>`).join('')}</div>
    <div class="readout" id="read">The basket holds 3 items and the search box says “${esc(D.search)}”. Both live in a **field in the Activity**. Rotate the phone.</div>`;
  const read = controls.querySelector('#read');
  const say = (h) => { read.innerHTML = fmt(h); };
  const ms = missionList(controls.querySelector('#ms'), [
    { id: 'lost', text: 'With the basket in a **field in the Activity**, rotate. What happens to it?' },
    { id: 'kept', text: 'Move it to a **ViewModel** and rotate again. Is it kept?' },
    { id: 'death', text: 'Go **Home**, let Android **kill the process**, then **open again**. Make the search word survive (only SavedStateHandle can).' },
  ], () => ctx.complete('You know where screen data should live.'));

  controls.querySelectorAll('[data-owner]').forEach((b) => b.addEventListener('click', () => {
    owner = b.dataset.owner;
    controls.querySelectorAll('[data-owner]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    M = createVm(D, owner);
    if (P.landscape) P.setLandscape(false);
    lines.length = 0;
    log('i', `--- app reinstalled: data now in ${ownerOf(owner).label} ---`);
    log('d', 'D/Market: onCreate Activity #1 · ViewModel #1 · basket=3');
    render();
    say({
      activity: 'Basket and search are **fields of the Activity**. They live exactly as long as that one Activity object.',
      viewmodel: 'Basket and search are in the **ViewModel**. The system keeps a ViewModel in a store that outlives one Activity.',
      savedstate: 'The basket stays in the ViewModel’s **StateFlow** (memory). The search word goes into **SavedStateHandle**, which Android writes into saved instance state.',
    }[owner]);
  }));

  controls.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => {
    const a = b.dataset.act, s = M.s;
    const had = s.basket.length, hadSearch = s.search;
    const actBefore = s.nAct, vmBefore = s.nVm;
    M.act(a);
    if (a === 'rotate') P.setLandscape(s.land);
    render();
    const o = ownerOf(owner);
    if (a === 'rotate') {
      log('d', `D/Market: onDestroy Activity #${actBefore} (isChangingConfigurations=true)`);
      log('d', `D/Market: onCreate Activity #${s.nAct} · ViewModel #${s.nVm}${owner === 'activity' ? '' : ' (same)'} · basket=${s.basket.length}`);
      if (owner === 'activity') {
        say(had ? `Activity #${actBefore} was destroyed and #${s.nAct} created. The basket was a field **of the old object**, so it is **gone**, and so is the search word.` : 'The basket is already empty. Press **Refill** and rotate again.');
        if (had) ms.done('lost');
      } else {
        say(had ? `A new Activity #${s.nAct}, but the **same ViewModel #${s.nVm}**: its bar keeps going. The new Activity asked for the ViewModel and got the old one back, basket and all.` : 'Rotation kept what the ViewModel had, but the basket is empty. Press **Refill** first.');
        if (had && o.rotate) ms.done('kept');
      }
    } else if (a === 'home') {
      log('d', `D/Market: onStop Activity #${s.nAct}${owner === 'savedstate' ? ' · saved state written (search)' : ''}`);
      say('The app is in the background. Nothing is destroyed yet, but Android may now **kill the process** at any time to free memory.');
    } else if (a === 'kill') {
      log('e', 'I/ActivityManager: Killing com.pocketmarket (cached): low memory');
      say(`The whole **process** died: Activity #${actBefore} and **ViewModel #${vmBefore}** with it. No callback ran, not even \`onCleared()\`.${owner === 'savedstate' ? ' The saved-state Bundle is kept **by the system**, outside your process.' : ''}`);
    } else if (a === 'open') {
      if (s.nVm !== vmBefore) {
        log('d', `D/Market: onCreate Activity #${s.nAct} · ViewModel #${s.nVm} (new) · basket=${s.basket.length} search="${s.search}"`);
        if (owner === 'savedstate') {
          say(s.search ? `A new process, Activity #${s.nAct} and **ViewModel #${s.nVm}**. The basket was in memory: **gone**. The search word “${s.search}” came back from **SavedStateHandle**.` : 'A new process. Nothing to restore: the search box was empty before the process died.');
          if (s.search) ms.done('death');
        } else say(`A new process and a **new ViewModel #${s.nVm}**. ${o.label === 'ViewModel' ? 'A ViewModel lives in memory, so it died with the process: ' : ''}the basket **and** the search word are **gone**.${hadSearch ? '' : ''} Only saved state survives this.`);
      } else {
        log('d', `D/Market: onStart Activity #${s.nAct} (same instance)`);
        say(`Back to the **same Activity #${s.nAct}**: nothing was lost. Try **Home → Android kills the process → Open again**.`);
      }
    } else if (a === 'fill') {
      say(`Basket refilled (3 items) and search set to “${D.search}”.`);
    }
  }));

  log('d', 'D/Market: onCreate Activity #1 · ViewModel #1 · basket=3');
  render();
  return S;
}
