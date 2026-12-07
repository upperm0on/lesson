// Unit 2 · Screens that behave.

export const U2 = [
  // ───────────────────────── 4
  {
    id: 'lists', part: 'u2', minutes: 30,
    title: 'Lists that scroll',
    short: 'A list of 1,000 items uses about a dozen row views, reused as you scroll.',
    bigIdea: 'A scrolling list ==reuses a handful of row views==, refilling each one as it scrolls back into sight. It never builds a view for every item.',
    picture: {
      fig: 'price-board',
      story: 'At Makola, Auntie Dede keeps prices for over a thousand goods. Her board has room for **twelve lines**. When a buyer asks about something lower down, she doesn’t buy a bigger board. She **wipes a line** whose item nobody is looking at and **chalks the new one** in its place. The board stays the same size however long the list gets. A phone list works the same way, and that is why it can scroll a thousand items smoothly on a cheap phone.',
      points: [
        { h: 'Only what you can see', fig: 'list-window', t: 'A phone screen shows about 10 rows at a time. Building views for the other 990 would waste memory and time.' },
        { h: 'Wipe and rewrite', fig: 'recycle-loop', t: 'A row that scrolls off the top goes into a pool. The row about to appear at the bottom takes one from the pool and is **bound** to new data.' },
        { h: 'Change only what changed', fig: 'diff-mini', t: 'When one price changes, update **one row**, not the whole list. List tools compare old and new lists to find the difference.' },
      ],
      remember: 'Rows are reused. Data is bound into them. Tell the list exactly what changed.',
    },
    lab: {
      component: 'recycleList', medium: '2d',
      title: 'The thousand-item board',
      intro: 'The thing to notice is a **count over time**: views created as you scroll. Scroll the list, then switch recycling off and watch the counters and the frame times.',
      task: 'Pocket Market lists 1,000 market prices. Scroll far down with recycling on, then off. Then change one price and update the list in two different ways.',
      goal: 'Complete all three missions.',
      data: { items: 1000, rowDp: 64, visible: 10, msPerCreate: 1.6, msPerBind: 0.25, kbPerView: 18, seed: 7,
        goods: ['Rice (5 kg)', 'Gari (olonka)', 'Palm oil (1 L)', 'Tomatoes (crate)', 'Onions (bag)', 'Yam (tuber)', 'Plantain (bunch)', 'Kenkey (ball)', 'Tilapia (1 kg)', 'Sugar (1 kg)', 'Beans (olonka)', 'Groundnuts (olonka)', 'Pepper (basket)', 'Eggs (crate)', 'Maize (bag)', 'Cassava (sack)'] },
    },
    name: {
      terms: [
        { term: 'RecyclerView', kid: 'The View that shows a long list by reusing a few rows.', pro: 'A ViewGroup that displays large data sets by recycling item views through a pool, delegating layout to a LayoutManager and binding to an Adapter.' },
        { term: 'Adapter', kid: 'The helper that makes row views and fills them with data.', pro: 'RecyclerView.Adapter: onCreateViewHolder inflates a row; onBindViewHolder binds data at a position; getItemCount reports the size.' },
        { term: 'ViewHolder', kid: 'One reusable row, holding its pieces ready to fill.', pro: 'Caches references to a row’s child views so binding doesn’t repeat findViewById; the unit of recycling.' },
        { term: 'LayoutManager', kid: 'Decides how rows are laid out: a list, a grid…', pro: 'Measures and positions item views (LinearLayoutManager, GridLayoutManager) and decides when to recycle them.' },
        { term: 'DiffUtil / ListAdapter', kid: 'Compares the old list with the new one and updates only the changed rows.', pro: 'Computes a minimal edit script (Myers diff) between lists; ListAdapter runs it on a background thread and dispatches precise notifyItem* calls.' },
        { term: 'LazyColumn', kid: 'Compose’s scrolling list that only draws what is on screen.', pro: 'A lazy layout that composes and lays out only visible items, reusing slots; items(list, key = { it.id }) gives stable identity.' },
        { term: 'Stable key', kid: 'An ID that follows an item even if it moves in the list.', pro: 'A unique, stable identifier per item (key in Compose, getItemId/DiffUtil.areItemsTheSame in RecyclerView) so state and animations follow items, not positions.' },
      ],
      body: [
        { fig: 'recycle-loop-full', t: '**The recycling loop.** As you scroll, a row leaving the screen is detached and put in the **recycled view pool**. The LayoutManager needs a row at the other edge and asks the Adapter. If the pool has one, the Adapter only **binds** it (cheap). If not, it **creates** one (expensive: inflate XML, measure, allocate).' },
        { t: '**The same list in both toolkits.** RecyclerView needs an Adapter and a ViewHolder. In Compose, `LazyColumn` does the reuse for you.', code: {
          kotlin: `@Composable
fun PriceList(items: List<Item>) {
    LazyColumn {
>>         items(items, key = { it.id }) { item ->
            PriceRow(item)          // composed only while visible
        }
    }
}`,
          java: `class PriceAdapter extends ListAdapter<Item, PriceAdapter.Holder> {
    PriceAdapter() { super(DIFF); }

>>     @Override public Holder onCreateViewHolder(ViewGroup parent, int type) {   // rare: ~12 times
        View v = LayoutInflater.from(parent.getContext()).inflate(R.layout.row_price, parent, false);
        return new Holder(v);
    }
>>     @Override public void onBindViewHolder(Holder h, int pos) {                // often: every scroll
        Item item = getItem(pos);
        h.name.setText(item.getName());
        h.price.setText("GH₵ " + item.getPrice());
    }
    static class Holder extends RecyclerView.ViewHolder {
        final TextView name, price;
        Holder(View v) { super(v); name = v.findViewById(R.id.name); price = v.findViewById(R.id.price); }
    }
}` } },
        { fig: 'diff-mini', t: '**Telling the list what changed.** `notifyDataSetChanged()` says “everything might be different”: every visible row is re-bound and animations are lost. `ListAdapter` + `DiffUtil` compares the lists and calls `notifyItemChanged(42)` for just the changed row. In Compose, giving each item a stable `key` does the same job.', code: {
          kotlin: `// Compose: change the state list; only the item with that key recomposes
prices[i] = prices[i].copy(price = 92)`,
          java: `static final DiffUtil.ItemCallback<Item> DIFF = new DiffUtil.ItemCallback<Item>() {
>>     public boolean areItemsTheSame(Item a, Item b) { return a.getId() == b.getId(); }
    public boolean areContentsTheSame(Item a, Item b) { return a.equals(b); }
};
adapter.submitList(newList);   // DiffUtil finds the one changed row` } },
      ],
      takeaway: 'Lists create a few rows and bind them many times. Use RecyclerView + ListAdapter/DiffUtil (Java) or LazyColumn with keys (Kotlin), and never rebuild the whole list for one change.',
    },
    check: [
      { q: 'A RecyclerView shows 10 rows on screen. You scroll through 1,000 items. Roughly how many times is onCreateViewHolder called?', options: ['1,000', 'About 12–15', 'Exactly 10', 'Once'], answer: 1, why: 'It creates enough rows to fill the screen plus a few spare ones for the edges. After that, rows come from the pool and only onBindViewHolder runs.' },
      { q: 'A row shows the wrong price after scrolling, the price of an item further up. The most likely bug is…', options: ['Too many ViewHolders', 'onBindViewHolder doesn’t set every field, so old data stays in a reused row', 'The list is too long', 'The key is too short'], answer: 1, why: 'A recycled row still shows whatever it was last bound with. Bind **every** field every time, including resetting colours and visibility.' },
      { q: 'One price changes. Which update keeps the list smooth and animated?', options: ['notifyDataSetChanged()', 'Rebuild the adapter', 'submitList(newList) with a DiffUtil callback (or keyed items in LazyColumn)', 'Scroll to the top'], answer: 2, why: 'DiffUtil finds the single changed row and only that row is re-bound. Compose uses keys to do the same.' },
    ],
    sources: ['listsDoc', 'phillips2022', 'horton2021', 'liu2014'],
    live: { query: 'Android RecyclerView performance', label: 'list performance on mobile' },
    proposal: { field: 'list', prompt: 'Show Pocket Market’s items in a RecyclerView with ListAdapter (Java) or a LazyColumn with keys (Kotlin). Add 500 test items and scroll on the emulator. Did any row show stale data?' },
  },

  // ───────────────────────── 5
  {
    id: 'state', part: 'u2', minutes: 30,
    title: 'State and events',
    short: 'The screen shows state. Change the state the right way and the screen follows.',
    bigIdea: 'The screen is a ==picture of the state==. Changing a variable the screen doesn’t watch changes nothing you can see. Events go ==up==, state comes ==down==.',
    picture: {
      fig: 'scoreboard',
      story: 'At a Sunday match in a Tamale park, the scorer keeps the score **in his head**. When a goal goes in, he shouts “two–one!” but forgets to flip the number cards. The crowd still sees one–one. The score did change, but the **board** didn’t, because nothing connected the two. Then the board-boy is told: whenever the scorer says the score, flip the cards. Now the board always matches.',
      points: [
        { h: 'A variable is not the screen', fig: 'var-vs-screen', t: 'Changing `count = 3` changes memory. Nothing tells the screen to redraw unless the UI **observes** that value.' },
        { h: 'Observable state redraws', fig: 'recompose-mini', t: 'In Compose, `mutableStateOf` is watched: when it changes, every composable that **read** it runs again (recomposition). In Views, you call `setText` yourself, or observe LiveData.' },
        { h: 'Events up, state down', fig: 'udf-mini', t: 'Put the state in **one owner** above the parts that need it. The button sends an event up; the owner changes the state; both the button and the badge get the new value.' },
      ],
      remember: 'One owner per piece of state. UI reads it, events change it, and the screen follows automatically.',
    },
    lab: {
      component: 'stateBasket', medium: '2d',
      title: 'The basket counter that won’t count',
      intro: 'You’ll **see which parts of the screen redraw** each time you tap, so the code sits beside the phone. Change how the count is stored, tap, and watch the screen and the flashing areas.',
      task: 'Pocket Market has an “Add to basket” button and a basket badge in the top bar. Make the count show up, then make the badge and the button agree.',
      goal: 'Complete all three missions.',
      data: { modes: ['plain', 'state', 'hoisted'] },
    },
    name: {
      terms: [
        { term: 'State', kid: 'Any value that can change and that the screen shows.', pro: 'Data that determines what the UI displays at a moment; in Compose, reads of State<T> are tracked so changes trigger recomposition.' },
        { term: 'Event', kid: 'Something that happens: a tap, typing, a message arriving.', pro: 'An input (user action or system signal) that should cause a state change; handled by callbacks such as onClick.' },
        { term: 'Recomposition', kid: 'Compose redrawing just the parts that used a changed value.', pro: 'Re-executing composable functions whose observed State changed; Compose skips composables whose inputs are unchanged.' },
        { term: 'remember', kid: 'Keep a value between redraws instead of starting from zero.', pro: 'Stores an object in the composition so it survives recomposition (but not configuration changes; use rememberSaveable or a ViewModel for that).' },
        { term: 'State hoisting', kid: 'Move the value up to the parent so everyone below can share it.', pro: 'Making a composable stateless by passing value and onValueChange from its caller; the single source of truth lives at the lowest common ancestor.' },
        { term: 'Unidirectional data flow', kid: 'Data flows down, events flow up, in one loop.', pro: 'An architecture pattern where state flows down from its owner to the UI and events flow up to the owner, which is the only place state changes.' },
        { term: 'LiveData / StateFlow', kid: 'A value that tells its watchers when it changes.', pro: 'Lifecycle-aware observable holders; Views observe LiveData (or collect StateFlow) to call setText etc. on change.' },
      ],
      body: [
        { fig: 'var-vs-screen', t: '**Why the plain variable fails.** Compose only re-runs a composable when a **State object it read** changes. A plain `var` isn’t watched, and worse, it is created fresh every time the function runs. In Views, a field changes, but the TextView keeps showing what you last passed to `setText`.', code: {
          kotlin: `@Composable
fun AddButton() {
!!     var count = 0                                    // not watched, reset on every recomposition
>>     var count by remember { mutableStateOf(0) }      // watched and kept
    Button(onClick = { count++ }) { Text("Add to basket ($count)") }
}`,
          java: `private int count = 0;

addButton.setOnClickListener(v -> {
    count++;
>>     countView.setText("Add to basket (" + count + ")");   // forget this line and the screen stays at 0
});` } },
        { fig: 'udf', t: '**Hoisting.** If the top bar badge and the button both show the count, neither should own it. Move it to their parent and pass it down, with a callback going up. Now there is **one source of truth**, and the two can never disagree.', code: {
          kotlin: `@Composable
fun MarketScreen() {
>>     var count by rememberSaveable { mutableStateOf(0) }   // the one owner
    Scaffold(topBar = { BasketBar(count) }) {
        AddButton(count = count, onAdd = { count++ })     // state down, event up
    }
}

@Composable
fun AddButton(count: Int, onAdd: () -> Unit) {           // stateless: easy to reuse and test
    Button(onClick = onAdd) { Text("Add to basket ($count)") }
}`,
          java: `// Views: keep the state in one place and render everything from it
private int count = 0;

private void onAdd() { count++; render(); }

>> private void render() {
    badge.setText(String.valueOf(count));
    addButton.setText("Add to basket (" + count + ")");
}` } },
        { fig: 'recompose', t: '**Recomposition is targeted.** When `count` changes, Compose re-runs only the composables that read it. The product photo and the price list are skipped. Keep composables small and pass them only what they need, and recomposition stays cheap.' },
      ],
      takeaway: 'Hold UI state in observable holders (`mutableStateOf`, LiveData, StateFlow), keep one owner per value, pass state down and events up.',
    },
    check: [
      { q: 'In a composable, `var count = 0` and a button does `count++`. The button text shows `$count`. After three taps it shows…', options: ['3', '0', '1', 'It crashes'], answer: 1, why: 'A plain variable isn’t observed, so no recomposition happens. Even if something else recomposed the button, the variable would be re-created as 0.' },
      { q: 'You switch to `remember { mutableStateOf(0) }`. You tap three times, then **rotate the phone**. The count shows…', options: ['3', '0', '6', 'An error'], answer: 1, why: 'remember survives recomposition, not the Activity being re-created on rotation. Use rememberSaveable, or keep it in a ViewModel (module 8).' },
      { q: 'The basket badge says 2 and the button says 3. What is the design mistake?', fig: 'udf', options: ['Using Compose', 'Two separate copies of the count instead of one hoisted owner', 'Too many recompositions', 'The badge is too small'], answer: 1, why: 'Two owners drift apart. Hoist the count to the common parent and pass it to both.' },
    ],
    sources: ['stateDoc', 'archGuide', 'googleBasics', 'phillips2022'],
    live: { query: 'declarative user interface state management mobile', label: 'UI state management' },
    proposal: { field: 'state', prompt: 'Add an “Add to basket” button and a basket badge to Pocket Market. Where does the basket state live? Draw the arrows: which way does state flow, which way do events flow?' },
  },

  // ───────────────────────── 6
  {
    id: 'lifecycle', part: 'u2', minutes: 35,
    title: 'The Activity lifecycle',
    short: 'Turn the phone sideways and Android destroys your screen and builds a new one.',
    bigIdea: 'Android ==starts, pauses, stops and destroys== your Activity whenever it needs to, even when you just rotate the phone. Anything kept only in the Activity is ==lost==.',
    picture: {
      fig: 'phone-landscape',
      story: 'On a trotro to Kasoa, Kofi is typing a long list of prices into Pocket Market. A friend sends a video, so he **turns his phone sideways** to watch it. When he turns it back, every price he typed is **gone**. He didn’t close the app. Android did something he couldn’t see: on rotation it **destroyed** the screen and built a fresh one for the new shape.',
      points: [
        { h: 'A screen has a life', fig: 'lifecycle-mini', t: 'Created → started → resumed (in front, you can tap it) → paused → stopped → destroyed. Android calls a method on your Activity at each step.' },
        { h: 'Rotation rebuilds it', fig: 'rotate-rebuild', t: 'A rotation is a **configuration change**. By default Android destroys the Activity and creates a new one, so it can load landscape layouts and resources.' },
        { h: 'The system can kill you', fig: 'process-death', t: 'When the phone is short of memory, Android may **kill your whole process** while it is in the background. The user comes back expecting to find it as they left it.' },
      ],
      remember: 'Rotation, language change, dark mode and low memory all destroy your Activity. Plan for it.',
    },
    lab: {
      component: 'lifecycleLab', medium: '2d',
      title: 'Turn, leave, come back',
      intro: 'The lifecycle is a **sequence in time**, so you get a timeline of callbacks next to the phone. Do things a real user does, and watch which callbacks fire, in what order, and what happens to the text you typed.',
      task: 'Type a price into Pocket Market. Then rotate the phone, press Home and come back, take a phone call, and finally let Android kill the app in the background.',
      goal: 'Complete all four missions.',
      data: {
        actions: {
          launch: ['onCreate', 'onStart', 'onResume'],
          rotate: ['onPause', 'onStop', 'onDestroy', 'onCreate', 'onStart', 'onResume'],
          home: ['onPause', 'onStop'],
          back_to_app: ['onRestart', 'onStart', 'onResume'],
          call: ['onPause'],
          end_call: ['onResume'],
          kill: ['(process killed, no callback)'],
          relaunch_after_kill: ['onCreate', 'onStart', 'onResume'],
        },
        typed: 'Rice 5 kg · 85',
      },
    },
    name: {
      terms: [
        { term: 'Lifecycle', kid: 'The stages a screen goes through, from being made to being thrown away.', pro: 'The states an Activity (or Fragment) moves through, with callbacks onCreate, onStart, onResume, onPause, onStop, onDestroy (and onRestart).' },
        { term: 'onCreate', kid: 'Where you set up the screen, once per new Activity.', pro: 'Called when the Activity is created: inflate/set content, bind views, restore from savedInstanceState.' },
        { term: 'onResume / onPause', kid: 'Coming to the front, and losing the front.', pro: 'The Activity enters/leaves the foreground and interactive state; keep onPause fast (start/stop camera, sensors, animations here).' },
        { term: 'onStop', kid: 'The screen is fully hidden.', pro: 'No longer visible; release heavy resources, persist user data. After onStop the process may be killed without further callbacks.' },
        { term: 'Configuration change', kid: 'The phone changes shape or settings, e.g. rotation or language.', pro: 'A change to Configuration (orientation, screen size, locale, uiMode, font scale) that by default recreates the Activity so resources can be reloaded.' },
        { term: 'Process death', kid: 'Android closing your app in the background to free memory.', pro: 'The system kills a cached/background process under memory pressure; on return the task is restored with a new process and saved instance state.' },
        { term: 'Saved instance state', kid: 'A small note Android keeps for you so it can rebuild the screen as it was.', pro: 'A Bundle written in onSaveInstanceState and returned to onCreate after recreation or process death; small, serialisable UI state only (≈ under 50 KB).' },
      ],
      body: [
        { fig: 'lifecycle', t: '**The callbacks, in order.** On launch: onCreate → onStart → onResume. Pressing Home: onPause → onStop. Coming back: onRestart → onStart → onResume. Rotating: onPause → onStop → onDestroy, then a **new instance**: onCreate → onStart → onResume.', code: {
          kotlin: `class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
>>         Log.d("Life", "onCreate  saved=\${savedInstanceState != null}")
        setContent { MarketScreen() }
    }
    override fun onStart()  { super.onStart();  Log.d("Life", "onStart") }
    override fun onResume() { super.onResume(); Log.d("Life", "onResume") }
    override fun onPause()  { super.onPause();  Log.d("Life", "onPause") }
    override fun onStop()   { super.onStop();   Log.d("Life", "onStop") }
    override fun onDestroy(){ super.onDestroy();Log.d("Life", "onDestroy") }
}`,
          java: `public class MainActivity extends AppCompatActivity {
    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
>>         Log.d("Life", "onCreate  saved=" + (savedInstanceState != null));
        setContentView(R.layout.activity_main);
    }
    @Override protected void onStart()  { super.onStart();  Log.d("Life", "onStart"); }
    @Override protected void onResume() { super.onResume(); Log.d("Life", "onResume"); }
    @Override protected void onPause()  { super.onPause();  Log.d("Life", "onPause"); }
    @Override protected void onStop()   { super.onStop();   Log.d("Life", "onStop"); }
    @Override protected void onDestroy(){ super.onDestroy();Log.d("Life", "onDestroy"); }
}` } },
        { fig: 'logcat', t: '**See it yourself.** Run the code above, open **Logcat** in Android Studio, filter by the tag `Life`, and rotate the emulator. You will see six lines for one rotation. This is the quickest way to learn the lifecycle: log it and watch.' },
        { fig: 'rotate-rebuild', t: '**Saving a little state.** For small UI values (text in a field, a scroll position), save to the instance-state Bundle; Android hands it back after rotation **and** after process death. XML Views with an `android:id` save their own text automatically. In Compose, `rememberSaveable` does it for you.', code: {
          kotlin: `>> var draft by rememberSaveable { mutableStateOf("") }   // survives rotation and process death
TextField(value = draft, onValueChange = { draft = it })`,
          java: `@Override protected void onSaveInstanceState(Bundle out) {
    super.onSaveInstanceState(out);
>>     out.putString("draft", draftField.getText().toString());
}
// in onCreate: if (savedInstanceState != null) draftField.setText(savedInstanceState.getString("draft"));` } },
        '**Don’t fight it.** Some tutorials add `android:configChanges="orientation|screenSize"` to stop recreation. That only hides rotation; language changes, dark mode, multi-window and process death still recreate the Activity. Handle state properly instead: saved state for small UI values, a **ViewModel** for screen data (module 8), and a database for anything that must last (module 9).',
      ],
      takeaway: 'Activities are recreated on configuration changes and killed in the background. Log the callbacks, save small UI state (rememberSaveable / onSaveInstanceState), and keep real data out of the Activity.',
    },
    check: [
      { q: 'The user rotates the phone. Which callbacks run, in order?', options: ['onPause, onResume', 'onPause, onStop, onDestroy, onCreate, onStart, onResume', 'onRestart only', 'Nothing: rotation doesn’t affect the Activity'], answer: 1, why: 'By default a configuration change destroys the Activity and creates a new instance, so you see the full teardown and full startup.' },
      { q: 'A phone call comes in over your app. Which callback is guaranteed to run first?', options: ['onDestroy', 'onStop', 'onPause', 'onCreate'], answer: 2, why: 'Losing the foreground always calls onPause. Whether onStop follows depends on whether your Activity becomes fully hidden.' },
      { q: 'After onStop, Android kills your process to free memory. Which code is guaranteed to run before that?', options: ['onDestroy', 'Nothing more: anything important must be saved by onStop', 'onPause again', 'A special onKill callback'], answer: 1, why: 'There is no callback for process death. Save user data by onStop, and rely on saved instance state to restore the screen.' },
      { q: 'Kofi’s typed prices vanish on rotation. Which fix also survives the system killing the app in the background?', options: ['android:configChanges="orientation"', 'A plain field in the Activity', 'rememberSaveable / onSaveInstanceState (and a database for real data)', 'remember { }'], answer: 2, why: 'Saved instance state is restored after both rotation and process death. configChanges only blocks some changes, and remember/fields die with the Activity.' },
    ],
    sources: ['lifecycleDoc', 'phillips2022', 'horton2021', 'guo2022', 'chen2023'],
    live: { query: 'Android activity lifecycle data loss', label: 'lifecycle and data-loss bugs' },
    proposal: { field: 'lifecycle', prompt: 'Add lifecycle logging to Pocket Market’s MainActivity. Rotate, press Home, come back, and enable “Don’t keep activities” in Developer options. Paste the Logcat lines and note which text survived.' },
  },

  // ───────────────────────── 7
  {
    id: 'navigation', part: 'u2', minutes: 30,
    title: 'Navigation and intents',
    short: 'Screens pile up like stops on a journey; Back takes you to the last one. Some jobs you hand to other apps.',
    bigIdea: 'Moving between screens builds a ==back stack==: Back pops the top. To dial, share or open a map, you send an ==intent== and let another app do it.',
    picture: {
      fig: 'trotro',
      story: 'On the trotro from Kumasi to Accra, every stop the bus passes is a place you could go **back** to, in reverse order: Konongo, Nkawkaw, Bunso. Pocket Market works the same way. Home → Item → Edit price. Press **Back** and you return to Item, then Home. And when a trader taps **Call supplier**, Pocket Market doesn’t build a phone app: it **asks Android** for one that can make calls.',
      points: [
        { h: 'A pile of screens', fig: 'backstack-mini', t: 'Each new screen goes on top of the **back stack**. Back removes the top one. Only the top screen is visible.' },
        { h: 'Pass what the next screen needs', fig: 'args-mini', t: 'Opening an item’s detail screen, you pass its **ID**, not the whole item. The detail screen loads it itself.' },
        { h: 'Ask other apps for help', fig: 'share-sheet', t: 'An **implicit intent** says *what* you want done (“dial this number”, “share this text”). Android finds apps that can do it, and the user may choose one.' },
      ],
      remember: 'Know what is on the back stack. Pass IDs, not objects. Use implicit intents for jobs other apps already do well.',
    },
    lab: {
      component: 'backStack', medium: '2d',
      title: 'The back stack',
      intro: 'A back stack is a **pile**, so you see it as a pile of cards beside the phone. Navigate, press Back and use navigation options, then watch cards get added, removed or duplicated.',
      task: 'Move around Pocket Market: open items, edit a price, press Back. Then fix the bug where saving an edit leaves a stale Edit screen behind.',
      goal: 'Complete all three missions.',
      data: {
        screens: { home: 'Home', item: 'Item', edit: 'Edit price', basket: 'Basket' },
        items: [{ id: 12, name: 'Rice (5 kg)' }, { id: 31, name: 'Palm oil (1 L)' }],
      },
    },
    name: {
      terms: [
        { term: 'Back stack', kid: 'The pile of screens you’ve opened; Back takes the top one off.', pro: 'A LIFO stack of destinations (or Activities in a task); system Back pops the top entry.' },
        { term: 'Intent', kid: 'A message asking Android to start something.', pro: 'A messaging object describing an operation: component (explicit) or action + data + category (implicit), plus extras.' },
        { term: 'Explicit intent', kid: '“Open *this* screen of *my* app.”', pro: 'An Intent naming the target component class, e.g. new Intent(this, DetailActivity.class).' },
        { term: 'Implicit intent', kid: '“Somebody please do this job.”', pro: 'An Intent with an action (ACTION_DIAL, ACTION_SEND, ACTION_VIEW) and data, resolved against intent filters of installed apps.' },
        { term: 'Navigation component', kid: 'A library that manages screens and the back stack for you.', pro: 'Jetpack Navigation: a NavHost and NavController with a graph of destinations, typed arguments, deep links and back-stack operations (popUpTo, launchSingleTop).' },
        { term: 'popUpTo', kid: 'When going to a screen, also remove screens above a certain one.', pro: 'A NavOptions setting that pops destinations off the back stack up to (optionally including) a given destination before navigating.' },
        { term: 'Deep link', kid: 'A web-style address that opens a specific screen inside the app.', pro: 'A URI mapped to a destination (via intent filters / NavDeepLink) so external links and notifications open the right screen with its arguments.' },
      ],
      body: [
        { fig: 'backstack', t: '**Navigating with arguments.** Compose apps use a `NavHost`; View apps often use the same Navigation component with fragments, or start Activities directly with explicit intents. Either way, pass a small **ID** and let the next screen load the data.', code: {
          kotlin: `NavHost(nav, startDestination = "home") {
    composable("home") { HomeScreen(onOpen = { id -> nav.navigate("item/$id") }) }
>>     composable("item/{id}") { entry ->
        val id = entry.arguments?.getString("id")?.toInt() ?: return@composable
        ItemScreen(id, onEdit = { nav.navigate("edit/$id") })
    }
    composable("edit/{id}") { EditScreen(onSaved = {
>>         nav.popBackStack()   // back to Item, don't stack another one
    }) }
}`,
          java: `// From the list: open the detail screen for one item
>> Intent i = new Intent(this, ItemActivity.class);   // explicit intent
i.putExtra("item_id", item.getId());
startActivity(i);

// In ItemActivity.onCreate
int id = getIntent().getIntExtra("item_id", -1);

// After saving in EditActivity: just close it
>> finish();` } },
        { fig: 'share-sheet', t: '**Implicit intents** hand work to other apps. You describe the job; Android shows a chooser if several apps can do it.', code: {
          kotlin: `val dial = Intent(Intent.ACTION_DIAL, Uri.parse("tel:0244123456"))
startActivity(dial)

val share = Intent(Intent.ACTION_SEND).apply {
    type = "text/plain"
>>     putExtra(Intent.EXTRA_TEXT, "Rice is GH₵ 85 at Kejetia today")
}
startActivity(Intent.createChooser(share, "Share price"))`,
          java: `Intent dial = new Intent(Intent.ACTION_DIAL, Uri.parse("tel:0244123456"));
startActivity(dial);

Intent share = new Intent(Intent.ACTION_SEND);
share.setType("text/plain");
>> share.putExtra(Intent.EXTRA_TEXT, "Rice is GH₵ 85 at Kejetia today");
startActivity(Intent.createChooser(share, "Share price"));` } },
        '**Common back-stack bugs.** Navigating forward after a save (instead of popping) leaves a stale screen behind, so Back returns to the old edit form. Tapping a bottom-bar tab repeatedly stacks copies of the same screen: use `launchSingleTop`. After login, the login screen should be removed with `popUpTo("login") { inclusive = true }` so Back doesn’t return to it.',
      ],
      takeaway: 'Navigate with IDs, pop when a task is done, avoid duplicates with launchSingleTop/popUpTo, and use implicit intents (dial, share, view) to borrow other apps.',
    },
    check: [
      { q: 'Pocket Market wants to let the trader send today’s prices on WhatsApp, SMS or email, whichever they choose. Which intent?', fig: 'share-sheet', options: ['An explicit intent to WhatsApp’s Activity', 'An implicit ACTION_SEND intent with a chooser', 'A deep link', 'No intent: build a chat screen'], answer: 1, why: 'You describe the job (send text) and let any capable app do it; the chooser lets the user pick.' },
      { q: 'Stack: Home → Item → Edit. After saving, the code calls `navigate("item/12")`. The user presses Back. Where do they land?', options: ['Home', 'The old Edit screen', 'Item', 'The app closes'], answer: 1, why: 'Navigating forward pushed a second Item on top of Edit. Back pops it and reveals the stale Edit screen. Pop back instead.' },
      { q: 'Why pass an item’s ID to the detail screen instead of the whole item object?', options: ['IDs are faster to type', 'Arguments must be small and saveable; the screen can load fresh data by ID, even after process death', 'Objects can’t be passed at all', 'It hides the price'], answer: 1, why: 'Arguments are kept in saved state. A small ID survives process death; the screen then reads the current data from the repository.' },
    ],
    sources: ['navDoc', 'googleBasics', 'phillips2022', 'horton2021'],
    live: { query: 'Android intents inter-component communication', label: 'intents and navigation' },
    proposal: { field: 'nav', prompt: 'Add Item and Edit screens to Pocket Market, passing the item ID. Make Save pop back to the Item screen. Add a Share button with ACTION_SEND. Draw the back stack after: open item → edit → save → back.' },
  },
];
