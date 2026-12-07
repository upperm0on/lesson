# Drawing specs for the mobile course

Each drawing is an SVG function in `src/figures/` built with `src/figures/kit.js` (`svg, box, circle, arrow, line, text, person, table, rect, dot, path, grid`).
Rules (from the /lesson skill):
- Token colours only (`c('accent')`, names from `src/config.js` tokens: ink, ink-2, muted, line, surface, bg-2, accent, hot, good, warn, bad, part-think, part-find, part-listen, part-test, part-share, phone-body, phone-screen, phone-bar, code-bg, code-kw, code-str…). Never hex.
- Few words; label only what the caption talks about. Text ≥ 12px at the drawn size.
- **Point figures ("-mini" and any marked 300)** are drawn on a ~300×200 viewBox (cards are narrow). **Name-it figures** are ~640 wide (height as needed, 200–340).
- One function may serve several ids through `args` (e.g. `apkTree({ mini: true })`).
- Every entry also needs `alt` (what is shown) and `caption` (the claim it proves, 1 short sentence, may use **bold**).

Write your figures into the files named in your brief, and export the registry entries as an object of `draw(name, alt, caption, args)` entries (same helper as `~/ects/lesson/dwdm/src/data/figures.js`).

## Module 1 · What's inside an APK
- `apk-tree` (300, also used in a check question): an APK as a zip folder icon opening to a file list: AndroidManifest.xml, classes.dex (biggest, highlighted accent), res/, resources.arsc, META-INF/ (with a small seal/lock mark). No .kt file. Caption: An APK is a zip with a fixed layout. Your source files aren't in it.
- `pipeline-mini` (300): .kt/.java → .class → classes.dex, three boxes with arrows; labels "kotlinc / javac", "D8".
- `build-pipeline` (640): full pipeline: MainActivity.kt and Item.java → (kotlinc, javac) → .class files → D8 (R8 in release) → classes.dex; res/ + manifest → AAPT2 → resources.arsc; both → zip → sign (key icon) → app.apk → phone. Caption: From source to a signed APK.
- `stack-mini` (300) and `android-stack` (640): layered stack bottom→top: Linux kernel; Native libraries + ART; Android framework (Activity, View, LocationManager…); Apps (Pocket Market highlighted, Phone, Chrome). Mini: 4 bars only.

## Module 2 · Java and Kotlin
- `two-compilers` (640) and `two-compilers-mini` (300): Customer.java → javac, ItemScreen.kt → kotlinc, both arrows meet at "Java bytecode (.class)" → D8 → classes.dex → one app. A two-way arrow between the source files labelled "call each other".
- `nullable-boxes` (300 and used in name at same size): two boxes: `String` box always has "Akosua" inside (solid border); `String?` box drawn with dashed border, shown twice: once with "Esi", once empty with "null". Small note under String?: "check first: ?.  ?:".
- `pojo-vs-data` (300): left a tall Java class card with many lines (fields, constructor, getters, equals, hashCode, toString — drawn as grey lines, "≈ 40 lines"), right a short Kotlin card "data class Customer(val name: String?, val owes: Int)" ("1 line").

## Module 3 · Screens
- `dp-density` (300, also name): two phone screens side by side: low density (big pixels grid, 160 dpi) and high density (fine grid, 480 dpi). A button drawn "48 px" is fat on the left and tiny on the right; underneath, a "48 dp" button the same physical size on both. Labels small.
- `constraints-mini` (300) and `constraints` (640): a phone screen with a card; a Pay button with springs/lines to the left and right edges labelled "16 dp" and top constraint to the price text. The 640 version shows the same rule on a narrow and a wide phone side by side, button stretched in both.
- `tree-mini` (300): a small tree: Column → Text, Text, Button (Compose) — compact.
- `view-vs-compose` (640): left "XML Views": ConstraintLayout → TextView, TextView, Button as a tree, with label "XML file + Activity code"; right "Compose": PriceCard() → Column → Text, Text, Button, label "Kotlin functions". Same shape, two notations.

## Module 4 · Lists
- `list-window` (300): a long strip of 1,000 rows (drawn as many thin bars fading out) with a phone-shaped window covering ~10 of them; label "visible: ~10" and "1,000 items".
- `recycle-loop` (300 and 640): a phone list; a row scrolling off the top goes into a "pool" box on the side and comes back in at the bottom with new text; arrows forming a loop; labels "off screen → pool", "bind new data". 640 version also labels onCreateViewHolder (rare) vs onBindViewHolder (often).
- `diff-mini` (300, also name): two lists old/new, 6 rows each; only one row differs (price 85 → 92) highlighted; arrow "notifyItemChanged(2)". Small crossed-out note "notifyDataSetChanged: all 6".

## Module 5 · State
- `var-vs-screen` (300, also name): a "memory" box with count = 3 and a phone screen showing "Basket (0)"; a broken link between them (dashed, red ✕). Caption: Changing a variable doesn't change the screen.
- `recompose-mini` (300) and `recompose` (640): a composable tree (MarketScreen → TopBar(badge), PhotoCard, PriceList, AddButton); after count changes, only TopBar badge and AddButton are highlighted (accent glow), others greyed "skipped".
- `udf-mini` (300) and `udf` (640, also a check question): a parent box "MarketScreen (owns count)" above two children "Basket badge" and "Add button"; down arrows labelled "state: count", up arrow from button labelled "event: onAdd". 640 version adds a crossed-out alternative where each child has its own count (2 vs 3).

## Module 6 · Lifecycle
- `lifecycle-mini` (300) and `lifecycle` (640): the Activity lifecycle diagram redrawn: states Created, Started, Resumed, (Paused), Stopped, Destroyed as boxes; arrows with callback names onCreate, onStart, onResume, onPause, onStop, onDestroy, onRestart. Resumed highlighted "in front, interactive". Mini: horizontal chain of 6 callback dots only.
- `rotate-rebuild` (300, also name): phone portrait "Activity #1" with typed text → rotate arrow → ✕ destroyed → new landscape phone "Activity #2" with empty field. Caption: rotation destroys and recreates.
- `process-death` (300): a phone's Recents with several app cards; "low memory" sweeps Pocket Market's card into a bin; then the user returns and the app is re-created (a fresh card). Caption: Android may kill a background app to free memory.
- `survival-table` (640): a table "Where data lives" with columns "Rotation" and "Process death": Field in the Activity ✕ ✕; ViewModel ✓ ✕; SavedStateHandle ✓ ✓ (small values); Room database ✓ ✓. Ticks green, crosses red.

## Module 7 · Navigation
- `backstack-mini` (300) and `backstack` (640): a pile of cards: Home (bottom), Item, Edit (top). A Back arrow removes the top. 640 version shows two sequences: "navigate after save" → Home, Item, Edit, Item (stale Edit inside), vs "popBackStack()" → Home, Item.
- `args-mini` (300): Home screen → arrow labelled "id = 12" → Item screen which loads "Rice (5 kg)" from a repository box. Caption: pass the ID, load the item.

## Module 8 · ViewModel & architecture
- `vm-outlives` (300, also name): timeline: Activity #1 bar ends at "rotate", Activity #2 bar starts; a long ViewModel bar spans both, ending at "user leaves (onCleared)".
- `layers-mini` (300) and `architecture` (640): three stacked layers: UI (Activity/composables + ViewModel), (optional, dashed) Domain, Data (Repository → Room, Network). Arrows: state up, events down. Labels.

## Module 9 · Storage
- `memory-vs-disk` (300): RAM box (variables, ViewModel) with "cleared when process ends" vs Disk box (Room, DataStore, files) "kept".
- `datastore-vs-room` (300, also name): left a small key–value list (currency = GHS, show_usd = true) labelled DataStore; right a table of items labelled Room.
- `room-parts` (640): @Entity (table) ← @Dao (queries list) ← @Database(version = 2) → app; three boxes with arrows and short labels.
- `migration-mini` (300) and `migration` (640): table v1 (id, name, price) with 3 rows → arrow "ALTER TABLE items ADD COLUMN market" → table v2 (id, name, price, market) with same rows and empty market cells. 640 version adds a red branch: "no migration → crash on startup" and an orange branch "destructive fallback → empty table".

## Module 10 · Threads
- `main-queue` (300): one counter labelled "main thread" with a queue of small cards: tap, draw frame, tap, draw frame, and one huge card "3-second job" blocking.
- `frame-budget` (640): a row of frame bars along time; most ≤16.7 ms (green, dashed line at 16.7 ms), then a long run of red missing frames during a job, labelled "jank"; a mark at 5 s "ANR".
- `dispatch-mini` (300) and `dispatch` (640): three lanes: Main (UI), IO (disk, network), Default (heavy maths); the job moves from Main to IO and its result comes back to Main. 640 version names withContext(Dispatchers.IO) / Executor + postValue.

## Module 11 · Network
- `http-mini` (300) and `http` (640): phone → GET https://open.er-api.com/v6/latest/GHS → server; response 200 with JSON snippet {"base_code":"GHS","rates":{"USD":0.064…}} → data class box. 640 shows the JSON keys mapping by name to fields.
- `ui-states-mini` (300) and `ui-states` (640): three small phone screens: Loading (spinner), Ready (rates shown, small "from cache" tag), Error ("No connection" + Retry button).
- `offline-first-mini` (300) and `offline-first` (640): UI observes Local database (single source of truth); Network only writes into the database; dashed "offline" break on the network arrow while UI still shows data.

## Module 12 · Permissions & sensors
- `perm-flow-mini` (300) and `perm-flow` (640): flowchart: tap feature → granted? yes → use it; no → show rationale? → request → allowed → use / denied → fallback (pick a town). 640 version adds "denied twice → no more dialogs → link to Settings".
- `axes-mini` (300) and `axes` (640, also check): a phone in perspective-free 2D drawing with x arrow right, y arrow up the screen, z arrow out of the screen (drawn as a dot with circle ⊙ or diagonal arrow). 640 version shows three poses: flat on table (z ≈ 9.8), upright (y ≈ 9.8), on its side (x ≈ 9.8), with the gravity arrow.

## Module 13 · Background
- `thread-dies` (300): process box containing a thread line → user swipes app away → process box crossed → the thread's "11 p.m. job" never runs. Next to it WorkManager store (outside the process) still holding the job.
- `constraints-work-mini` (300): a job card with three checkboxes: Wi-Fi (unmetered) ✓, charging ✓, battery not low ✓, and a clock "runs when all hold".
- `doze-mini` (300) and `doze` (640): a night timeline with long dark sleep blocks and short maintenance windows (getting further apart); jobs wait and run inside windows.
- `work-choice` (640): a 3-row decision table: "User is waiting now" → coroutine/Executor; "Must happen, time is flexible, even after closing" → WorkManager; "User is aware, must continue now (download, music)" → foreground service + notification.

## Module 14 · Release
- `pyramid-mini` (300) and `pyramid` (640): test pyramid: wide base Unit tests (many, fast, laptop), middle Integration, small top UI tests (few, slow, device). 640 adds rough 70/20/10.
- `signing-mini` (300) and `signing` (640): keystore (lock) → sign → APK with a seal; 640 version shows upload key → Play App Signing (Google holds app key) → AABs to split APKs for phones.
- `update-check-mini` (300) and `update-check` (640): installed app v1 (key K, versionCode 1, data) vs new APK: three checks: same package ✓, same signature ?, higher versionCode ? → "Update, data kept" (green) / "Refused" (red). 640 version shows the three outcomes side by side: different key → refused; same versionCode → refused; same key + 2 → updated, data kept.
