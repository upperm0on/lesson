// Unit 3 · Architecture and data (the intermediate core).

export const U3 = [
  // ───────────────────────── 8
  {
    id: 'viewmodel', part: 'u3', minutes: 35,
    title: 'ViewModel and app architecture',
    short: 'Split the app into layers so each part has one job, and screen data survives rotation.',
    bigIdea: 'The Activity only ==draws and listens==. A ==ViewModel== holds the screen’s state and outlives rotation. A ==repository== fetches and stores the data.',
    picture: {
      fig: 'kitchen',
      story: 'At a busy chop bar in Osu, the **waiter** takes orders and brings plates, the **cook** decides how each dish is made, and the **storekeeper** fetches rice and fish from the storeroom or the market. When the waiter goes on break and a new one takes over, the cooking doesn’t start again: the cook still has the orders. An Android app is built the same way. The Activity is the waiter; it can be replaced at any moment.',
      points: [
        { h: 'The waiter is replaceable', fig: 'vm-outlives', t: 'An Activity is destroyed on rotation. A **ViewModel** is kept by the system across that rebuild, so the new Activity gets the same one back.' },
        { h: 'One job per layer', fig: 'layers-mini', t: '**UI** layer: draws state, sends events. **ViewModel**: turns events into new state. **Data** layer (repository): gets data from the database or network.' },
        { h: 'Rotation is fine; death is not', fig: 'process-death', t: 'A ViewModel lives in memory. If Android kills the process, it’s gone too. **SavedStateHandle** keeps small values (an ID, a search word) through that.' },
      ],
      remember: 'Activity = draws. ViewModel = holds screen state. Repository = gets data. Each can change without breaking the others.',
    },
    lab: {
      component: 'vmLab', medium: '2d',
      title: 'Same rotation, new home for the data',
      intro: 'This repeats module 6’s experiment with the state in **different places**, so you see the code and the phone side by side. Move the basket to a different owner, then rotate and kill the app, and watch what survives.',
      task: 'Pocket Market keeps a basket of 3 items and a search word. Find a home for each that survives rotation, and one that also survives the process being killed.',
      goal: 'Complete all three missions.',
      data: {
        owners: [
          { id: 'activity', label: 'Field in the Activity', rotate: false, death: false },
          { id: 'viewmodel', label: 'ViewModel', rotate: true, death: false },
          { id: 'savedstate', label: 'ViewModel + SavedStateHandle', rotate: true, death: true },
        ],
        basket: ['Rice (5 kg)', 'Palm oil (1 L)', 'Onions (bag)'],
        search: 'tomato',
      },
    },
    name: {
      terms: [
        { term: 'ViewModel', kid: 'The keeper of a screen’s data, which stays alive when the screen is rebuilt.', pro: 'A Jetpack class scoped to a ViewModelStoreOwner (Activity, Fragment, nav destination); retained across configuration changes, cleared when the owner is finished (onCleared).' },
        { term: 'Repository', kid: 'The one place the app asks for data, whether it comes from the phone or the internet.', pro: 'A data-layer class that exposes data to the rest of the app and hides its sources (Room, network, cache), resolving conflicts between them.' },
        { term: 'MVVM', kid: 'Split the app into the screen, its keeper, and the data.', pro: 'Model–View–ViewModel: the View observes state exposed by the ViewModel, which talks to the Model (data layer); the ViewModel holds no reference to Views.' },
        { term: 'UI state', kid: 'Everything the screen needs to draw itself, in one object.', pro: 'An immutable data class (e.g. MarketUiState) exposed as StateFlow/LiveData; the UI renders it and nothing else.' },
        { term: 'SavedStateHandle', kid: 'A small notebook the ViewModel keeps that survives even if the app is killed.', pro: 'A key–value map injected into a ViewModel, backed by the saved-instance-state Bundle; restored after process death.' },
        { term: 'Dependency injection', kid: 'Handing a class the helpers it needs, instead of letting it build them.', pro: 'Supplying dependencies from outside (constructor parameters, Hilt/Dagger/Koin) so classes are decoupled and testable with fakes.' },
        { term: 'Separation of concerns', kid: 'Each part of the app does one job.', pro: 'The architecture principle that UI, state logic and data access live in separate classes with clear interfaces.' },
      ],
      body: [
        { fig: 'architecture', t: '**Google’s recommended architecture.** The **UI layer** (Activities, composables or Views, plus ViewModels) shows data and reacts to the user. The **data layer** (repositories and data sources) owns the data and the rules for it. Bigger apps add a **domain layer** of reusable use cases in between. Data flows up from the data layer as state; events flow down as calls.' },
        { t: '**A ViewModel for the market screen.** It exposes one UI-state object and a few functions. It never touches Views or the Activity (holding the Activity would leak it after rotation).', code: {
          kotlin: `data class MarketUiState(val items: List<Item> = emptyList(), val basket: List<Item> = emptyList())

class MarketViewModel(
    private val repo: ItemRepository,
>>     private val saved: SavedStateHandle,
) : ViewModel() {
    private val _state = MutableStateFlow(MarketUiState())
    val state: StateFlow<MarketUiState> = _state.asStateFlow()

>>     var search: String
        get() = saved["search"] ?: ""
        set(v) { saved["search"] = v }

    fun add(item: Item) = _state.update { it.copy(basket = it.basket + item) }
}

// In the composable:
val vm: MarketViewModel = viewModel()
val ui by vm.state.collectAsStateWithLifecycle()`,
          java: `public class MarketViewModel extends ViewModel {
    private final MutableLiveData<List<Item>> basket = new MutableLiveData<>(new ArrayList<>());
>>     private final SavedStateHandle saved;

    public MarketViewModel(SavedStateHandle saved) { this.saved = saved; }

    public LiveData<List<Item>> getBasket() { return basket; }
    public void add(Item item) {
        List<Item> next = new ArrayList<>(basket.getValue());
        next.add(item);
        basket.setValue(next);
    }
    public String getSearch() { String s = saved.get("search"); return s == null ? "" : s; }
    public void setSearch(String s) { saved.set("search", s); }
}

// In the Activity:
>> MarketViewModel vm = new ViewModelProvider(this).get(MarketViewModel.class);
vm.getBasket().observe(this, items -> badge.setText(String.valueOf(items.size())));` } },
        { fig: 'vm-outlives', t: '**How it survives rotation.** `ViewModelProvider` / `viewModel()` looks up the ViewModel in a store kept by the system across the Activity’s recreation. The new Activity asks for it and gets the **same instance**. When the user truly leaves (Back, or `finish()`), `onCleared()` runs and it is thrown away.' },
        { fig: 'survival-table', t: '**What survives what.** A field in the Activity: nothing. A ViewModel: rotation. SavedStateHandle: rotation **and** process death, but only small values. A Room database: everything, even reinstalling an update. Pick the home by how long the data must live.' },
      ],
      takeaway: 'Activities draw; ViewModels hold screen state across rotation; SavedStateHandle covers process death for small values; repositories own the data. Never keep a View or Activity reference in a ViewModel.',
    },
    check: [
      { q: 'Kofi’s basket is in a ViewModel. He rotates the phone. What happens to the basket?', options: ['It is lost', 'It is kept: the new Activity gets the same ViewModel', 'It is saved to disk', 'It doubles'], answer: 1, why: 'ViewModels are retained across configuration changes. That is their main job.' },
      { q: 'Kofi leaves Pocket Market in the background; Android kills the process. He returns. Which value is still there?', options: ['The basket in a plain ViewModel field', 'The search word stored in SavedStateHandle', 'A field in the Activity', 'None of them'], answer: 1, why: 'A ViewModel dies with the process; SavedStateHandle is written into saved instance state and restored.' },
      { q: 'A classmate stores a reference to the Activity’s TextView inside the ViewModel “to update it directly”. What goes wrong after rotation?', options: ['Nothing', 'The ViewModel updates a View of the destroyed Activity, and keeps it in memory (a leak)', 'The app runs faster', 'The TextView moves'], answer: 1, why: 'The ViewModel outlives the Activity, so it holds a dead View and the whole old Activity with it. Expose state and let the UI observe it.' },
    ],
    sources: ['archGuide', 'phillips2022', 'googleBasics', 'guo2022'],
    live: { query: 'Android app architecture MVVM', label: 'mobile app architecture' },
    proposal: { field: 'architecture', prompt: 'Move Pocket Market’s item list and basket into a MarketViewModel backed by an ItemRepository. Draw your three layers and the arrows between them. Which value goes in SavedStateHandle?' },
  },

  // ───────────────────────── 9
  {
    id: 'storage', part: 'u3', minutes: 35,
    title: 'Storing data: DataStore and Room',
    short: 'Settings go in DataStore, records go in a Room database, and a new table shape needs a migration.',
    bigIdea: 'Memory forgets when the app closes. Save ==small settings in DataStore== and ==records in a Room database==. When you change a table, ship a ==migration== or old users crash.',
    picture: {
      fig: 'ledger-book',
      story: 'Mama Adjoa, a susu collector in Ho, writes every deposit in a **record book**. Her phone memory is like her head: good for today, gone after a bad night’s sleep. The book is what lasts. One year she wants a new column for each client’s **phone number**. She can’t just tear the old pages out. She **copies the old entries into the new layout**, leaving the new column blank. That careful copy is what a database **migration** does.',
      points: [
        { h: 'Memory isn’t storage', fig: 'memory-vs-disk', t: 'Everything in variables, ViewModels and state disappears when the process ends. Only what you write to **disk** comes back.' },
        { h: 'Two drawers', fig: 'datastore-vs-room', t: '**DataStore**: small key–value settings (currency, dark mode). **Room**: tables of records you search and sort (items, prices, customers).' },
        { h: 'Changing the shape', fig: 'migration-mini', t: 'Users already have data in version 1. Version 2 of your app must **migrate** it to the new table shape, not throw it away.' },
      ],
      remember: 'Settings → DataStore. Records → Room. New schema → bump the version and write a migration.',
    },
    lab: {
      component: 'roomLab', medium: '2d',
      title: 'Kill the app, ship an update',
      intro: 'You’ll **see the rows in the table** next to the phone, so it’s clear what survives. Add items, kill the app, then ship version 2 with and without a migration, and watch an existing user’s data.',
      task: 'Esi has used Pocket Market for months. Add items her way, kill the app, then update her app to version 2, which adds a “market” column.',
      goal: 'Complete all three missions.',
      data: {
        seedRows: [
          { id: 1, name: 'Rice (5 kg)', price: 85 }, { id: 2, name: 'Gari (olonka)', price: 30 }, { id: 3, name: 'Palm oil (1 L)', price: 42 },
        ],
        newItem: { name: 'Tomatoes (crate)', price: 650 },
        crash: 'java.lang.IllegalStateException: A migration from 1 to 2 was required but not found. Please provide the necessary Migration path via RoomDatabase.Builder.addMigration(...) or allow for destructive migrations via fallbackToDestructiveMigration()',
      },
    },
    name: {
      terms: [
        { term: 'DataStore', kid: 'A small, safe drawer for app settings.', pro: 'Jetpack DataStore: asynchronous, transactional key–value (Preferences) or typed (Proto) storage built on coroutines/Flow; replaces SharedPreferences.' },
        { term: 'SharedPreferences', kid: 'The older settings drawer, still in many Java apps.', pro: 'A synchronous XML-backed key–value store; apply() writes asynchronously; prone to main-thread I/O and no type safety.' },
        { term: 'SQLite', kid: 'A small database engine built into every Android phone.', pro: 'An embedded, file-based relational database engine; Room is a layer over it.' },
        { term: 'Room', kid: 'A tidy way to use SQLite with checked queries.', pro: 'A Jetpack persistence library: @Entity tables, @Dao query interfaces verified at compile time, and a @Database class; returns Flow/LiveData for observable queries.' },
        { term: 'Entity', kid: 'A class that becomes a table; each object is a row.', pro: 'A class annotated @Entity mapped to a table, with a @PrimaryKey and columns from its fields.' },
        { term: 'DAO', kid: 'The list of questions and changes you can make to a table.', pro: 'Data Access Object: an interface of @Query/@Insert/@Update/@Delete methods; Room generates the implementation.' },
        { term: 'Migration', kid: 'Instructions for moving old saved data into the new table layout.', pro: 'A Migration(from, to) with SQL (ALTER TABLE, CREATE/INSERT/DROP) run when the stored schema version is older than the app’s; required unless you choose destructive migration.' },
        { term: 'Schema version', kid: 'The number of the table layout; it goes up when you change it.', pro: 'The version in @Database(version = n); Room compares it with the on-disk version to decide whether to migrate.' },
      ],
      body: [
        { fig: 'room-parts', t: '**Room’s three parts.** An **Entity** is a table; a **DAO** lists the queries; the **Database** ties them together and has a version number. Queries are checked against the table when you build, so a typo in SQL is a compile error, not a crash.', code: {
          kotlin: `@Entity(tableName = "items")
data class ItemEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val name: String,
    val price: Int,
>>     val market: String? = null,          // new in version 2
)

@Dao
interface ItemDao {
    @Query("SELECT * FROM items ORDER BY name")
    fun all(): Flow<List<ItemEntity>>     // the UI updates when the table changes
    @Insert suspend fun insert(item: ItemEntity)
}

>> @Database(entities = [ItemEntity::class], version = 2)
abstract class MarketDb : RoomDatabase() { abstract fun items(): ItemDao }`,
          java: `@Entity(tableName = "items")
public class ItemEntity {
    @PrimaryKey(autoGenerate = true) public long id;
    @NonNull public String name;
    public int price;
>>     @Nullable public String market;      // new in version 2
}

@Dao
public interface ItemDao {
    @Query("SELECT * FROM items ORDER BY name")
    LiveData<List<ItemEntity>> all();
    @Insert void insert(ItemEntity item);   // call it off the main thread
}

>> @Database(entities = {ItemEntity.class}, version = 2)
public abstract class MarketDb extends RoomDatabase { public abstract ItemDao items(); }` } },
        { fig: 'migration', t: '**Shipping a schema change.** Esi’s phone has a version-1 table. Your new APK says version 2. Room sees the mismatch and runs your migration. With no migration, it **throws on startup**. `fallbackToDestructiveMigration()` avoids the crash by **deleting all her data**, which is fine for a cache but never for user records.', code: {
          kotlin: `val MIGRATION_1_2 = object : Migration(1, 2) {
    override fun migrate(db: SupportSQLiteDatabase) {
>>         db.execSQL("ALTER TABLE items ADD COLUMN market TEXT")
    }
}
Room.databaseBuilder(context, MarketDb::class.java, "market.db")
    .addMigrations(MIGRATION_1_2)
    .build()`,
          java: `static final Migration MIGRATION_1_2 = new Migration(1, 2) {
    @Override public void migrate(@NonNull SupportSQLiteDatabase db) {
>>         db.execSQL("ALTER TABLE items ADD COLUMN market TEXT");
    }
};
Room.databaseBuilder(context, MarketDb.class, "market.db")
    .addMigrations(MIGRATION_1_2)
    .build();` } },
        { fig: 'datastore-vs-room', t: '**Settings in DataStore.** The chosen currency or “show USD prices” is one value, not a table. DataStore stores it safely off the main thread and lets the UI observe it as a Flow. Java apps often still use SharedPreferences; DataStore can be used from Java through its RxJava artifact.', code: {
          kotlin: `val Context.settings by preferencesDataStore("settings")
val SHOW_USD = booleanPreferencesKey("show_usd")

val showUsd: Flow<Boolean> = context.settings.data.map { it[SHOW_USD] ?: false }
>> suspend fun setShowUsd(v: Boolean) = context.settings.edit { it[SHOW_USD] = v }`,
          java: `SharedPreferences prefs = context.getSharedPreferences("settings", Context.MODE_PRIVATE);
boolean showUsd = prefs.getBoolean("show_usd", false);
>> prefs.edit().putBoolean("show_usd", true).apply();   // apply() writes in the background` } },
      ],
      takeaway: 'Use Room for records and DataStore for settings. Every schema change bumps the version and ships a tested migration; destructive fallback is only for data you can re-download.',
    },
    check: [
      { q: 'Pocket Market keeps the item list in a ViewModel only. The user swipes the app away and opens it tomorrow. The list is…', options: ['Still there', 'Empty: memory is cleared when the process ends', 'Half there', 'Saved in the APK'], answer: 1, why: 'ViewModels live in memory. Only data written to disk (Room, DataStore, files) survives the process ending.' },
      { q: 'You add a `market` column and change @Database to version 2, but forget the migration. Existing users open the update. What happens?', options: ['The column is added automatically', 'The app crashes on startup with “A migration from 1 to 2 was required”', 'Their data is silently kept', 'Nothing until they add an item'], answer: 1, why: 'Room refuses to guess. Without a migration (or destructive fallback) it throws when the database is opened.' },
      { q: 'Which belongs in DataStore rather than Room?', options: ['Every sale this year', 'The user’s chosen currency', 'A list of 2,000 items', 'Customers with their debts'], answer: 1, why: 'One small setting is key–value data. Records you query, sort and relate belong in Room.' },
    ],
    sources: ['roomDoc', 'phillips2022', 'googleBasics', 'horton2021'],
    live: { query: 'mobile app database schema migration', label: 'mobile data persistence' },
    proposal: { field: 'storage', prompt: 'Save Pocket Market’s items in Room and the “show USD” setting in DataStore. Then add a `market` column as version 2 with a migration. Test it: install v1, add items, install v2. Did the items survive?' },
  },

  // ───────────────────────── 10
  {
    id: 'threads', part: 'u3', minutes: 35,
    title: 'The main thread and concurrency',
    short: 'One thread draws the screen. Block it for 5 seconds and Android offers to close your app.',
    bigIdea: 'The ==main thread== draws every frame and handles every tap. Slow work (network, disk, big sums) must run ==somewhere else==, and stop when the user leaves.',
    picture: {
      fig: 'queue-counter',
      story: 'At a bank in Ho there is **one counter** open. Each customer takes a few seconds, so the queue moves. Then a customer asks the cashier to count a sack of coins, **at the counter**. Nobody else is served for ten minutes. Some customers give up and leave. A phone app has one such counter: the **main thread**. Every tap and every frame waits in its queue.',
      points: [
        { h: 'One counter for the screen', fig: 'main-queue', t: 'Taps, scrolling, drawing: all on the main thread, one job at a time. To look smooth it must draw a frame about every **16 ms** (60 per second).' },
        { h: 'Freeze, then “isn’t responding”', fig: 'anr-dialog', t: 'Block it and frames stop (**jank**). Block it for about **5 seconds** while the user taps, and Android shows “App isn’t responding” with a button to close it.' },
        { h: 'Send slow work to the back office', fig: 'dispatch-mini', t: 'Run slow work on a **background thread** (an Executor in Java, a coroutine on `Dispatchers.IO` in Kotlin), then post only the result back to the main thread.' },
      ],
      remember: 'Never block the main thread. Do slow work in the background, and cancel it when the screen goes away.',
    },
    lab: {
      component: 'mainThread', medium: '2d',
      title: 'One counter, sixty frames',
      intro: 'Jank is about **time**, so you get a frame timeline: each bar is one frame, red when it misses 16 ms. Choose where the 3-second job runs, tap the app while it works, then leave the screen half-way.',
      task: 'Pocket Market recalculates a month of prices (a 3-second job) when you tap Refresh. Make the app stay smooth, and make the job stop when the user leaves.',
      goal: 'Complete all three missions.',
      data: { jobMs: 3000, frameMs: 16.7, anrMs: 5000, windowMs: 6000 },
    },
    name: {
      terms: [
        { term: 'Main thread', kid: 'The one worker that draws the screen and listens to taps.', pro: 'The UI thread: runs the Looper that processes input, lifecycle callbacks, layout and drawing; UI toolkits are single-threaded and must be touched only from it.' },
        { term: 'Jank', kid: 'Stuttering when the app misses frames.', pro: 'Visible stutter from frames that take longer than the display’s budget (≈16.7 ms at 60 Hz, 8.3 ms at 120 Hz).' },
        { term: 'ANR', kid: 'The “App isn’t responding” box after a long freeze.', pro: 'Application Not Responding: raised when the main thread doesn’t handle an input event within ~5 s (or a broadcast/service within its timeout); a core Android vitals metric.' },
        { term: 'Executor', kid: 'A team of background workers you hand jobs to (Java).', pro: 'java.util.concurrent.Executor/ExecutorService: runs Runnables on a thread pool; results are posted back with a main-thread Handler or LiveData.postValue.' },
        { term: 'Coroutine', kid: 'A task that can pause and wait without blocking the worker.', pro: 'A suspendable computation; suspend functions free their thread while waiting; launched in a CoroutineScope.' },
        { term: 'Dispatcher', kid: 'Chooses which worker runs the code: main, disk/network or heavy maths.', pro: 'Dispatchers.Main (UI), Dispatchers.IO (blocking I/O pool), Dispatchers.Default (CPU-bound); switch with withContext.' },
        { term: 'viewModelScope', kid: 'A box of tasks that is emptied when the screen is truly finished.', pro: 'A CoroutineScope tied to a ViewModel, cancelled in onCleared, so work stops when the user leaves (structured concurrency).' },
        { term: 'Structured concurrency', kid: 'Every task has a parent; stop the parent and its tasks stop.', pro: 'Coroutines form a hierarchy within scopes; cancelling a scope cancels its children, and a scope completes only when its children do.' },
      ],
      body: [
        { fig: 'frame-budget', t: '**The frame budget.** At 60 Hz the main thread has 16.7 ms per frame to handle input, run your code, measure, lay out and draw. A 3-second loop there means about 180 missed frames. Android’s **StrictMode** can flag disk and network calls on the main thread while you develop, and Android vitals in the Play Console reports ANRs from real users.' },
        { t: '**Moving work off the main thread.** Java uses an Executor and posts the result back. Kotlin uses a coroutine in `viewModelScope` and `withContext(Dispatchers.IO)`; the code reads top to bottom, but the waiting happens off the main thread.', code: {
          kotlin: `class MarketViewModel(private val repo: ItemRepository) : ViewModel() {
    fun refresh() {
>>         viewModelScope.launch {                       // starts on Main
            _state.update { it.copy(loading = true) }
>>             val totals = withContext(Dispatchers.IO) {   // runs on a background thread
                repo.recalculateMonth()                  // the slow 3-second job
            }
            _state.update { it.copy(loading = false, totals = totals) }   // back on Main
        }
    }
}   // leaving the screen for good cancels viewModelScope, and the job with it`,
          java: `public class MarketViewModel extends ViewModel {
>>     private final ExecutorService io = Executors.newSingleThreadExecutor();
    private final MutableLiveData<Totals> totals = new MutableLiveData<>();
    private Future<?> job;

    public void refresh() {
>>         job = io.submit(() -> {
            Totals t = repo.recalculateMonth();     // slow, on a background thread
            totals.postValue(t);                    // postValue: safe from any thread
        });
    }
    @Override protected void onCleared() {
>>         if (job != null) job.cancel(true);         // stop work you no longer need
        io.shutdown();
    }
}` } },
        { fig: 'anr-dialog', t: '**Why cancellation matters.** If the user leaves and the job keeps running, it wastes battery and data, and may try to update a screen that no longer exists. Coroutines in `viewModelScope` (or `lifecycleScope`) are cancelled for you; in Java you must keep the `Future` and cancel it. Old Android code used `AsyncTask`, which is deprecated because it leaked Activities and ignored the lifecycle.' },
        { fig: 'dispatch', t: '**Which dispatcher?** `Dispatchers.Main` for touching the UI; `Dispatchers.IO` for blocking disk and network calls; `Dispatchers.Default` for heavy calculation such as sorting thousands of prices. Room and Retrofit `suspend` functions already move their work off the main thread, so you can call them from Main safely.' },
      ],
      takeaway: 'Keep the main thread for input and drawing. Put slow work on Executors or coroutines (IO/Default), post results back to Main, and tie the work to a scope that cancels it.',
    },
    check: [
      { q: 'Refresh runs a 3-second loop on the main thread. During those 3 seconds…', options: ['The spinner keeps spinning smoothly', 'No frames are drawn and taps wait: the screen freezes', 'Android moves it to the background automatically', 'Only the button freezes'], answer: 1, why: 'One thread does both the loop and the drawing, so drawing waits. The spinner itself freezes.' },
      { q: 'A user taps the frozen screen and the main thread stays blocked for about 5 seconds. What does Android do?', fig: 'anr-dialog', options: ['Nothing', 'Shows “App isn’t responding” with options to wait or close', 'Restarts the phone', 'Moves the app to the SD card'], answer: 1, why: 'An input event not handled within about 5 seconds triggers an ANR dialog, and it’s counted in Android vitals.' },
      { q: 'With `viewModelScope.launch { withContext(Dispatchers.IO) { … } }`, the user presses Back half-way through. What happens to the job?', options: ['It finishes and updates a dead screen', 'It is cancelled when the ViewModel is cleared', 'It restarts', 'It crashes the app'], answer: 1, why: 'viewModelScope is cancelled in onCleared, which cancels its children. That is structured concurrency.' },
      { q: 'Which call is fine to make directly on the main thread?', options: ['A 2 MB network download', 'Reading 10,000 rows synchronously', 'textView.setText("Done")', 'Thread.sleep(3000)'], answer: 2, why: 'Updating a View is quick and must happen on the main thread. The others block it.' },
    ],
    sources: ['anrDoc', 'coroutinesDoc', 'elizarov2021', 'liu2014', 'pathak2012', 'kotlinInAction2024'],
    live: { query: 'Android application not responding performance', label: 'responsiveness and ANRs' },
    proposal: { field: 'threads', prompt: 'Add a Refresh button that recalculates Pocket Market’s monthly averages. Run it with a coroutine on Dispatchers.Default (Kotlin) or an Executor (Java). Turn on StrictMode. What did it catch?' },
  },

  // ───────────────────────── 11
  {
    id: 'network', part: 'u3', minutes: 35,
    title: 'Talking to the internet',
    short: 'Fetch JSON from an API, show loading and error states, and keep the last good data for when the signal drops.',
    bigIdea: 'A network call can be ==slow, fail or return surprises==. Model every screen as ==loading, success or error==, and keep a ==cached copy== so the app still works offline.',
    picture: {
      fig: 'cell-tower',
      story: 'Ekow trades in a village outside Cape Coast where the signal comes and goes. Pocket Market shows his prices in **US dollars** too, using today’s exchange rate from the internet. When he has 4G it’s instant. On one bar of EDGE it takes ten seconds. In the farm with no signal, the app must still show **yesterday’s rate**, clearly marked, instead of a blank screen or a crash.',
      points: [
        { h: 'Ask, wait, answer', fig: 'http-mini', t: 'The app sends an HTTP **request** to a server’s URL. The server replies with a status code and a **JSON** body, which the app turns into objects.' },
        { h: 'Three states, always', fig: 'ui-states-mini', t: 'Every networked screen is either **loading**, showing **data**, or showing an **error** with a retry button. Design all three.' },
        { h: 'Keep the last good copy', fig: 'offline-first-mini', t: 'Save each good response on the phone. Show it straight away, then refresh it when the network allows.' },
      ],
      remember: 'Request off the main thread, parse JSON into classes, show loading/data/error, cache for offline.',
    },
    lab: {
      component: 'networkLab', medium: '2d',
      title: 'Live cedi rates on a bad network',
      intro: 'This lab fetches **real exchange rates live** (open.er-api.com), so you see a real response. Then change the network quality and the code’s choices, and watch the app’s state and what the user sees.',
      task: 'Fetch today’s GHS rates, then put the phone on Slow 2G and Offline. Make the app show something useful in every case.',
      goal: 'Complete all three missions.',
      data: { networks: [{ id: 'wifi', label: 'Wi-Fi', ms: 300 }, { id: 'slow', label: 'Slow 2G', ms: 6000 }, { id: 'off', label: 'Offline', ms: null }], timeoutMs: 10000 },
    },
    name: {
      terms: [
        { term: 'HTTP request', kid: 'A message the app sends to a server asking for something.', pro: 'A method (GET, POST…), URL, headers and optional body sent over TCP/TLS; the response carries a status code (200, 404, 500…) and body.' },
        { term: 'JSON', kid: 'A plain-text way to write data: names and values in curly brackets.', pro: 'JavaScript Object Notation: objects, arrays, strings, numbers, booleans and null; the usual format for REST APIs.' },
        { term: 'Retrofit', kid: 'A library that turns a web API into normal function calls.', pro: 'A type-safe HTTP client: an annotated interface (@GET, @Path, @Query) is turned into an implementation backed by OkHttp, with converters for JSON and suspend/Call support.' },
        { term: 'Serialization', kid: 'Turning JSON text into objects, and back.', pro: 'Mapping between JSON and classes with Gson/Moshi (Java/Kotlin) or kotlinx.serialization; field names must match or be annotated.' },
        { term: 'UI state (loading / success / error)', kid: 'The three things a network screen can be showing.', pro: 'A sealed type or state object with explicit loading, data and error cases rendered exhaustively by the UI.' },
        { term: 'Offline-first', kid: 'Show the saved copy first, update it from the internet when you can.', pro: 'The local database is the single source of truth; the network refreshes it; the UI observes the database.' },
        { term: 'Timeout', kid: 'How long to wait before giving up.', pro: 'Connect/read/call timeouts in OkHttp (default 10 s each) after which the call fails with an exception the app must handle.' },
      ],
      body: [
        { fig: 'http', t: '**A real response.** The lab calls `https://open.er-api.com/v6/latest/GHS`. The reply is JSON: a `result`, the `base_code` “GHS”, a timestamp, and a `rates` object with one number per currency. Each field becomes a property in a class.', code: {
          kotlin: `@Serializable
data class RatesResponse(
    val result: String,
>>     @SerialName("base_code") val base: String,
    @SerialName("time_last_update_unix") val updated: Long,
    val rates: Map<String, Double>,
)

interface RatesApi {
>>     @GET("v6/latest/{base}")
    suspend fun latest(@Path("base") base: String): RatesResponse
}

val api = Retrofit.Builder()
    .baseUrl("https://open.er-api.com/")
    .addConverterFactory(Json.asConverterFactory("application/json".toMediaType()))
    .build().create(RatesApi::class.java)`,
          java: `public class RatesResponse {
    public String result;
>>     @SerializedName("base_code") public String base;
    @SerializedName("time_last_update_unix") public long updated;
    public Map<String, Double> rates;
}

public interface RatesApi {
>>     @GET("v6/latest/{base}")
    Call<RatesResponse> latest(@Path("base") String base);
}

RatesApi api = new Retrofit.Builder()
    .baseUrl("https://open.er-api.com/")
    .addConverterFactory(GsonConverterFactory.create())
    .build().create(RatesApi.class);` } },
        { fig: 'ui-states', t: '**Model all three states.** In Kotlin a `sealed interface` makes the compiler check that the UI handles each case. In Java, Retrofit’s `enqueue` runs the call in the background and calls you back on the main thread with a success or a failure.', code: {
          kotlin: `sealed interface RatesUi {
    data object Loading : RatesUi
    data class Ready(val usd: Double, val updated: Long, val cached: Boolean) : RatesUi
    data class Failed(val message: String) : RatesUi
}

fun load() = viewModelScope.launch {
    _ui.value = RatesUi.Loading
>>     _ui.value = try {
        val r = api.latest("GHS")
        cache.save(r)
        RatesUi.Ready(r.rates.getValue("USD"), r.updated, cached = false)
>>     } catch (e: IOException) {                 // no network, timeout
        cache.last()?.let { RatesUi.Ready(it.rates.getValue("USD"), it.updated, cached = true) }
            ?: RatesUi.Failed("No connection and no saved rates")
    }
}`,
          java: `ui.setValue(RatesUi.loading());
api.latest("GHS").enqueue(new Callback<RatesResponse>() {
    @Override public void onResponse(Call<RatesResponse> c, Response<RatesResponse> r) {
        if (r.isSuccessful() && r.body() != null) { cache.save(r.body()); ui.setValue(RatesUi.ready(r.body(), false)); }
        else ui.setValue(RatesUi.failed("Server error " + r.code()));
    }
>>     @Override public void onFailure(Call<RatesResponse> c, Throwable t) {   // no network, timeout
        RatesResponse last = cache.last();
        ui.setValue(last != null ? RatesUi.ready(last, true) : RatesUi.failed("No connection and no saved rates"));
    }
});` } },
        { fig: 'offline-first', t: '**Offline-first.** Store each good response in Room (or DataStore for one small object). The screen observes the saved copy, so it shows data instantly; the network only **refreshes** it. Show the age (“rates from yesterday, 18:00”) so the user knows. WorkManager (module 13) can refresh it in the background when the phone is online.' },
        '**Permissions and security.** Add `<uses-permission android:name="android.permission.INTERNET"/>` to the manifest (no user prompt). Android blocks plain `http://` by default; use `https://`. Never put secret API keys in the APK: anyone can extract them (module 1).',
      ],
      takeaway: 'Use Retrofit (plus a JSON converter) off the main thread, model loading/data/error explicitly, catch network failures, and cache the last good response so the app is useful offline.',
    },
    check: [
      { q: 'The phone is offline and the app has no cache. Without a try/catch (or onFailure), the network call…', options: ['Returns an empty object', 'Throws an exception that crashes the app (or the coroutine)', 'Waits forever', 'Uses Wi-Fi anyway'], answer: 1, why: 'An unreachable host or timeout throws an IOException. Unhandled, it crashes. Always handle the failure path.' },
      { q: 'The API renames `base_code` to `base`. Your class still says `@SerialName("base_code")`. What happens?', options: ['It still works', 'Parsing fails or the field stays missing, depending on the library settings', 'The server rejects the request', 'Retrofit renames it for you'], answer: 1, why: 'The mapping is by name. kotlinx.serialization throws for a missing required field; Gson silently leaves it null, which crashes later. Test against real responses.' },
      { q: 'On Slow 2G, the rates take 8 seconds. What should the user see during those 8 seconds?', options: ['A blank screen', 'A frozen app', 'Yesterday’s cached rates, marked as old, with a loading indicator', 'An error at once'], answer: 2, why: 'Offline-first: show the saved copy immediately and refresh in the background.' },
    ],
    sources: ['phillips2022', 'coroutinesDoc', 'archGuide', 'googleBasics', 'pathak2012'],
    live: { query: 'mobile app offline network connectivity', label: 'mobile networking and offline use' },
    proposal: { field: 'network', prompt: 'Add live USD prices to Pocket Market using open.er-api.com with Retrofit. Show loading, data and error states, and cache the last rates. Test with the emulator’s network set to “None”. What did the user see?' },
  },
];
