// drawings: see tools/DRAWINGS.md (modules 8–14)
const draw = (name, alt, caption, args) => ({ kind: 'svg', draw: name, alt, caption, ...(args ? { args } : {}) });
export const DRAWN_B = {
  // Module 8 · ViewModel & architecture
  'vm-outlives': draw('vmOutlives', 'A timeline: Activity #1 ends at the rotation, Activity #2 starts, and one ViewModel bar spans both until the user leaves', 'One **ViewModel** outlives both Activities; it is cleared only when the user really leaves.'),
  'layers-mini': draw('layersMini', 'Three stacked layers: UI, an optional dashed domain layer, and data; state arrow up, events arrow down', 'Each layer has one job: **state flows up, events flow down**.'),
  'architecture': draw('architecture', 'UI layer with Activity and ViewModel, optional domain layer with use cases, data layer with a repository over Room and the network; state flows up, events flow down', 'Google’s recommended architecture: UI layer, optional domain layer, data layer.'),
  'survival-table': draw('survivalTable', 'A table of where data lives against rotation and process death: Activity field fails both, ViewModel survives only rotation, SavedStateHandle and Room survive both', 'Pick the home by how long the data must live.'),
  // Module 9 · Storage
  'memory-vs-disk': draw('memoryVsDisk', 'A dashed RAM box with variables, ViewModel and state marked “cleared when the process ends”, next to a disk box with Room, DataStore and files marked “kept”', 'Only what you write to **disk** comes back after the process ends.'),
  'datastore-vs-room': draw('datastoreVsRoom', 'Left: DataStore key–value pairs currency = GHS and show_usd = true. Right: a Room table of items with id, name and price', '**DataStore** for a few settings, **Room** for tables of records.'),
  'room-parts': draw('roomParts', 'Three boxes: @Entity table, @Dao with getAll, insert and delete, and @Database with entities and version 2, feeding the app', 'Entity is the table, DAO the queries, Database ties them together with a **version**.'),
  'migration-mini': draw('migrationMini', 'A version-1 items table becomes a version-2 table with a new empty market column and the same three rows', 'A migration changes the table’s shape and **keeps the rows**.'),
  'migration': draw('migration', 'From Esi’s version-1 table, three branches: a migration gives v2 with her rows kept; no migration crashes on startup; destructive fallback gives an empty table', 'Migrate, crash, or wipe: only a migration keeps the user’s data.'),
  // Module 10 · Threads
  'main-queue': draw('mainQueue', 'The main thread at a counter busy with a big 3-second job while taps and frames wait in a queue', 'One main thread, one job at a time: a slow job makes everything else **wait**.'),
  'frame-budget': draw('frameBudget', 'Frame bars under a dashed 16.7 ms line, then a long main-thread job with missed frames labelled jank, and a red line at about 5 seconds labelled ANR', 'Each frame gets **16.7 ms**; block longer and frames drop; block about 5 s and Android shows an ANR.'),
  'dispatch-mini': draw('dispatch', 'Three lanes, Main, IO and Default: a tap on Main sends loading to IO, and the result comes back to Main to show', 'Slow work goes to a **background** lane; only the result comes back to Main.', { mini: true }),
  'dispatch': draw('dispatch', 'Main, IO and Default lanes: tap Refresh on Main, download rates on IO via withContext(Dispatchers.IO), show rates back on Main; sorting prices on Default', 'Main for the UI, IO for disk and network, Default for heavy maths.'),
  // Module 11 · Network
  'http-mini': draw('httpExchange', 'A phone sends GET to a server, gets 200 OK with JSON containing base_code and rates, which becomes a Rates object', 'Ask with a **request**, get a status and a **JSON** body, turn it into an object.', { mini: true }),
  'http': draw('httpExchange', 'A phone sends GET https://open.er-api.com/v6/latest/GHS to a server, gets 200 OK with JSON; its keys result, base_code and rates map by name to fields of a data class', 'JSON keys become class fields **by name**.'),
  'ui-states-mini': draw('uiStates', 'Three phone screens: a spinner for Loading, rates with a “from cache” tag for Ready, and No connection with a Retry button for Error', 'Every networked screen has **three** states.', { mini: true }),
  'ui-states': draw('uiStates', 'Three phone screens labelled Loading, Success(rates) with a “from cache” tag, and Error(message) with a Retry button', 'Model loading, success and error, and draw a screen for each.'),
  'offline-first-mini': draw('offlineFirst', 'The UI observes a Room database; the network arrow into the database is crossed out as offline, yet the phone still shows rates', 'The screen reads the **saved copy**, so it still works offline.', { mini: true }),
  'offline-first': draw('offlineFirst', 'The UI observes Room, the single source of truth, and shows rates from yesterday; the network only writes refreshes into Room and is cut while offline', 'Room is the **single source of truth**; the network only refreshes it.'),
  // Module 12 · Permissions & sensors
  'perm-flow-mini': draw('permFlow', 'A small flowchart: tap map, granted? yes use it; no explain and ask; allow use it; deny pick a town', 'Every answer leads to a **working** screen.', { mini: true }),
  'perm-flow': draw('permFlow', 'Flowchart: tap feature, granted? yes use it; no, show rationale? then request; allow uses it, deny falls back to picking a town; denied twice means no more dialogs and a link to Settings', 'The runtime permission flow, including the “no” paths.'),
  'axes-mini': draw('axes', 'A phone face-on with x pointing right, y pointing up the screen, and z coming out of the screen', 'The accelerometer’s **x, y, z** are fixed to the phone, not to the room.', { mini: true }),
  'axes': draw('axes', 'Three poses on a table: flat with z pointing up (z ≈ 9.8), upright with y up (y ≈ 9.8), on its side with x up (x ≈ 9.8); gravity points down', 'At rest, about **9.8 m/s²** sits on whichever axis points up.'),
  // Module 13 · Background
  'thread-dies': draw('threadDies', 'An app process holding a thread and an 11 p.m. job is crossed out when the app is swiped away; a WorkManager box outside the app still holds the job', 'A thread dies with its process; **WorkManager** keeps the job outside it.'),
  'constraints-work-mini': draw('constraintsWorkMini', 'A “Sync prices” job card with ticked boxes for unmetered network, charging and storage not low, next to a clock', 'The job runs only when **all its constraints hold**.'),
  'doze-mini': draw('doze', 'A night timeline of dark Doze blocks with short green maintenance windows getting further apart; jobs wait and run in the next window', 'In **Doze**, jobs wait for the next maintenance window.', { mini: true }),
  'doze': draw('doze', 'Screen on, then Doze: dark sleep blocks with green maintenance windows further and further apart; Sync prices asked at 23:00 and Backup at 00:30 each run in the next window', 'Maintenance windows get further apart; work runs inside them, not to the minute.'),
  'work-choice': draw('workChoice', 'A table: user waiting now → coroutine or Executor; must happen at a flexible time even after closing → WorkManager; user aware, must continue now → foreground service with a notification', 'Choose the tool by **who is waiting** and **when it must run**.'),
  // Module 14 · Release
  'pyramid-mini': draw('pyramid', 'A test pyramid: a wide base of unit tests (many, fast, on a laptop), integration in the middle, a small top of UI tests (few, slow, on a device)', 'Most tests should be fast **unit tests**.', { mini: true }),
  'pyramid': draw('pyramid', 'A test pyramid with unit tests about 70%, integration about 20% and UI tests about 10%, with examples for each', 'Roughly **70 / 20 / 10**: many unit tests, few UI tests.'),
  'signing-mini': draw('signing', 'A keystore with a lock signs app.apk, which gets a seal; note: lose the key and there are no more updates', 'Your **private key** seals the APK.', { mini: true }),
  'signing': draw('signing', 'Your upload key signs app.aab; Google Play, which holds the app signing key, re-signs it into split APKs for each phone', 'With **Play App Signing**, Google holds the app key; you keep the upload key.'),
  'update-check-mini': draw('updateCheck', 'Installed app with key K and versionCode 1 next to a new APK; checks for same package, same signature and higher versionCode lead to Updated, data kept or Refused', 'An update must match the **signature** and raise the **versionCode**.', { mini: true }),
  'update-check': draw('updateCheck', 'Three new APKs against the installed one: different key → refused; same versionCode → refused; same key and versionCode 2 → updated with data kept', 'Only the same key **and** a higher versionCode update the app with its data.'),
};
