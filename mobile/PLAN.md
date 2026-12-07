# Mobile Application Development (Android, Java + Kotlin): the teaching plan

This is the plan each module is built from (see the `/lesson` skill: *teach like a teacher, not a template*).
Read it before changing a module. If a lab or picture no longer matches its row, fix the plan first.

## The brief

- **Level 300.** It takes a student **from nothing to intermediate**. Setup and the first screens are covered quickly (Unit 1 is three modules). Most of the time goes to what makes an app hold up: lifecycle, state, architecture, persistence, concurrency, networking and shipping.
- **Android, ending in an APK.** The lecturer said the course focuses on the APK, so the course opens with "what is inside an APK" and closes with a signed release the student installs on a phone.
- **Java and Kotlin side by side.** Every code example has two tabs: **Java + XML Views** (what many lecturers and older codebases use) and **Kotlin + Jetpack Compose** (what Google recommends today). Compose has no Java API, so the pairing is *Java/Views* vs *Kotlin/Compose*. Where the UI toolkit doesn't matter (Room, Retrofit, WorkManager), both tabs show the same library. The student picks a default language in Settings, and both tabs stay visible.
- **No official outline yet.** The outline is synthesised from Google's *Android Basics with Compose* units, CMU-Africa 04-801, Colorado School of Mines CSCI 448, UT Austin CS 371M and JHU 605.686, plus the Big Nerd Ranch ordering (lifecycle → ViewModel → Room → coroutines/networking). If the official outline turns up, it wins: remap `COURSE.outline` line by line.

**Medium rule.** 2D is the default. 3D is used only when the idea has three real dimensions; here that is only the motion sensor (x, y, z). Sorting or routing tasks are check questions, not labs.
**New medium: code + phone.** Most labs are a **code panel beside a drawn phone** (both 2D SVG/HTML, `core/phone2d.js` + `ui/codepane.js`). The student changes one thing (a line, an attribute, a toggle) and the phone (or a log or timeline beside it) shows the consequence. It is a faithful simulation, not an emulator: the behaviour shown must match what real Android does, and each Name-it section shows a real screenshot as proof.
**Evidence rule.** Each picture point and each Name-it paragraph shows something real: a credited Commons photo, a screenshot (Android Studio, Logcat, system dialogs, from Commons or the AOSP/Android docs under their licences), or a drawing built from basic shapes.

## Modules

| # | Module | After it, the student can… | Misconception they arrive with | Real-world evidence | Lab medium & why | What the lab lets them change → notice |
|---|---|---|---|---|---|---|
| **Unit 1: From zero to a running APK** (quick) |||||||
| 1 | What's inside an APK | trace source code → bytecode → DEX → signed APK → installed app, and read an APK's contents | "the APK is my source code, zipped" | photo: a phone repair stall full of Android handsets; drawing: the Android stack (Linux kernel → ART → framework → apps); drawing: the build pipeline (`.java/.kt` → `.class` → D8 → `classes.dex` → APK → sign → install); Android Studio APK Analyzer screenshot | **2D** APK analyser (an APK is a file tree with sizes) | add a 2 MB photo, add a library, turn on R8 shrinking, build debug vs release → watch the file tree and the APK size change, and see that no `.kt`/`.java` file is inside |
| 2 | Java and Kotlin, side by side | read and write the same small class in both languages, and say what Kotlin's null safety catches | "Kotlin is a separate platform; you must choose one" | drawing: both compilers feeding the same `.class`/DEX; screenshot of a `NullPointerException` crash in Logcat; drawing: `String` vs `String?` as two kinds of boxes | **code + phone** (the consequence is a crash vs a compile error) | send a missing name (`null`) into the same function → the **Java** phone crashes at runtime with an NPE; the **Kotlin** editor refuses to compile until you handle it (`?.`, `?:`); then call the Java class from Kotlin to see that they share one app |
| 3 | Screens: Activities, layouts and units | build one screen in XML and in Compose, and size things in dp/sp so they fit every phone | "position things in pixels and it'll look the same everywhere" | photos: a small cheap phone beside a big phone or tablet; drawing: px vs dp on two densities; drawing: View tree vs composable tree; Android Studio layout editor screenshot | **code + phone** (layout is about what you see) | change constraints / `Modifier`s, then flip the device between small phone, big phone, tablet and landscape → px layouts break, dp + constraints adapt; set font scale to 1.3 → sp text grows, dp text doesn't |
| **Unit 2: Screens that behave** |||||||
| 4 | Lists that scroll | build a list with RecyclerView + Adapter (Java) and LazyColumn (Kotlin) | "every row is its own view, so 1,000 items = 1,000 views" | photo: a long market price board / phone contacts list; drawing: rows scrolling off the top and being reused at the bottom; Profiler memory screenshot | **2D** phone + counters | scroll a 1,000-item list → only ~12 row views ever get created, and you watch them recycle; turn recycling off → views and memory climb until the app stutters |
| 5 | State and events | explain why the screen updates (or doesn't), and hoist state so two parts of a screen share it | "changing a variable updates the screen" | photo: a scoreboard someone updates by hand; drawing: unidirectional data flow (event up, state down); drawing: recomposition as a highlighted subtree | **code + phone** | tap "Add to basket" with a plain variable → nothing changes on screen; switch to `mutableStateOf` / `setText` → it updates, and the parts that re-drew flash; move the count up a level → the header badge and the list stay in sync |
| 6 | The Activity lifecycle | predict which callbacks run when the phone rotates, goes to the background or is killed, and what is lost | "an Activity lives as long as the app is open" | photo: a phone being turned sideways; screenshot: Logcat lifecycle lines; drawing: the official lifecycle diagram, redrawn | **2D** phone + callback timeline | type a name, then rotate / press Home / take a call / kill the process → each callback lights up in order on the timeline, and the typed text disappears on rotation |
| 7 | Navigation and intents | move between screens with arguments, manage the back stack, and hand a job to another app | "Back just closes the app" / "my app must do everything itself" | photo: a trotro route with stops (a stack of places you can go back through); screenshot: the Android share sheet; drawing: back stack as a pile of cards | **2D** back stack beside the phone (a stack is a drawing) | open item → detail → edit, press Back, use `popUpTo` / single-top → the card pile grows and shrinks and shows duplicates appearing or being avoided; explicit vs implicit intent is a **Check** question |
| **Unit 3: Architecture and data** (the intermediate core) |||||||
| 8 | ViewModel and app architecture | split an app into UI, ViewModel and repository layers, and keep state across rotation and process death | "put all the code in the Activity" | drawing: Google's recommended app architecture (UI → domain → data); drawing: ViewModel outliving the Activity across a rotation; photo: a restaurant kitchen (waiter / chef / storeroom as layers) | **code + phone** (repeat of module 6, fixed) | rotate with the text held in the Activity vs a ViewModel → it now survives; then kill the process → it is lost again until you use `SavedStateHandle` |
| 9 | Storing data: DataStore and Room | choose between DataStore and Room, write an Entity/DAO, and ship a schema migration | "variables are saved" / "I can change the table and old users will be fine" | photo: a paper ledger / record book; drawing: Entity → DAO → Database; screenshot: Database Inspector; drawing: v1 table → migration → v2 table | **2D** phone + table view | add items, kill the app → in-memory items vanish, Room items stay; bump the schema to v2 without a migration → the updated app crashes for an existing user; write the migration → their data carries over |
| 10 | The main thread and concurrency | keep work off the main thread with Executors (Java) and coroutines (Kotlin), and cancel it when the screen goes away | "the phone is fast enough to do it right there" | screenshot: the "App isn't responding" dialog; drawing: the main thread as a single queue at a counter; drawing: 16 ms frame budget bars | **2D** frame timeline (time is the x-axis) | run a 3-second job on Main → frames go red, the spinner freezes, and at 5 s the ANR dialog appears; move it to `Dispatchers.IO` / an Executor → smooth; leave the screen mid-job → with `viewModelScope` it cancels, with a raw thread it leaks |
| 11 | Talking to the internet | call a JSON API with Retrofit, model loading/success/error states, and cache for offline use | "the network always works and is instant" | photo: a phone with weak signal / mobile network mast; drawing: request → JSON → data class; screenshot: a JSON response; **live**: cedi exchange rates (open.er-api.com) | **code + phone** with a network switch | fetch live GHS rates, then switch to Slow 3G / Offline → see the loading and error states, and whether the cached rates still show; break the JSON field name → see the parse error |
| **Unit 4: The device and shipping** |||||||
| 12 | Permissions and sensors | request a runtime permission properly, handle "deny", and read the motion sensor | "permissions are granted at install" / "the accelerometer measures tilt only" | screenshot: a runtime permission dialog; photo: phone on a table vs held; drawing: the phone's x/y/z axes | **3D** (the sensor really has three axes) | tilt and turn a 3D phone → watch x, y and z change, and see gravity move between axes; then deny location / camera → the app must offer a fallback |
| 13 | Background work and notifications | schedule reliable work with WorkManager and constraints, and post a notification on a channel | "a background thread keeps running after I close the app" | photo: a phone charging overnight; drawing: Doze maintenance windows; screenshot: notification shade and the notification-channel settings | **2D** 24-hour timeline | schedule "sync prices" with constraints (Wi-Fi, charging) → simulate a day, see when it actually runs and how Doze delays it; turn the channel off → the notification never shows |
| 14 | Testing, signing and release | write a unit test for a ViewModel, build a signed release APK/AAB, and ship an update | "debug build = release build" / "any APK can update my app" | drawing: test pyramid (unit / integration / UI); screenshot: Generate Signed Bundle/APK dialog; drawing: keystore → signature → install check | **2D** phone + install check | install an update signed with a **different key** → rejected; with a **lower versionCode** → rejected; same key + higher versionCode → updates and keeps data; (testing goes in Name-it + Check) |

## Capstone: build one app across the course

**Pocket Market**: a market-price notebook for a trader at Kejetia. Each module adds a real piece, and the capstone page gives the code (Java and Kotlin) and, at the end, a downloadable Android Studio project.

| Module | What the app gains |
|---|---|
| 1–3 | a project that builds, and a home screen that fits any phone |
| 4–5 | the item list and an "add item" form with live state |
| 6–8 | survives rotation; detail and edit screens; ViewModel + repository |
| 9 | items saved in Room; currency preference in DataStore |
| 10–11 | prices shown in USD too, from the live cedi exchange rate, off the main thread, cached offline |
| 12–13 | "near me" market with a permission fallback; a daily price-sync reminder |
| 14 | a tested ViewModel and a signed release APK installed on the student's own phone |

## Live data

- **Exchange rates** (open.er-api.com, no key) for module 11 and the capstone, with an offline snapshot.
- **Kotlin and AndroidX release versions** (GitHub releases API) on the home page, so the "current versions" box is never stale.
- **OpenAlex** for the library page (citation counts), as in the other courses.

## Texts (to check before building)

- B. Phillips, C. Stewart, K. Marsicano, B. Gardner: *Android Programming: The Big Nerd Ranch Guide*, 5th ed. (2022), Kotlin.
- J. Horton: *Android Programming for Beginners*, 3rd ed. (2021), Java.
- S. Aleksandrov, R. Elizarov, S. Isakova, D. Jemerov: *Kotlin in Action*, 2nd ed. (2024).
- Google: *Android Basics with Compose* and the *Guide to app architecture* (developer.android.com).
- Papers for "Go deeper": Felt et al. 2011, *Android Permissions Demystified* (CCS); plus recent work on Android energy/ANR and Kotlin adoption, verified on OpenAlex.

## Settings for stories

Vary them: a phone repair stall at Circle (1), two classmates, one writing Java and one Kotlin, on the same group project (2), a cheap Itel phone and a big Samsung side by side (3), Makola price boards (4), a football scoreboard at a park in Tamale (5), a trotro passenger turning their phone to watch a video (6), a Kumasi–Accra trotro route with stops (7), a chop bar kitchen (8), a susu collector's record book (9), a single counter at a bank in Ho (10), weak signal in a village outside Cape Coast (11), a phone used as a spirit level by a mason (12), a phone charging overnight at a hostel (13), a shop's stamp that proves goods are genuine (14).

## Engine work this course needs

- `core/phone2d.js`: a drawn phone frame (status bar, screen area, rotate/size presets, Back/Home buttons), used by most labs.
- `ui/codepane.js`: a read-only code panel with **Java / Kotlin tabs**, highlighting the line a control changes, with light syntax colouring from tokens.
- A **language preference** in Settings (default Kotlin), read by every code panel and by Name-it code snippets.
- Capstone page variant: steps with code per module and a project download, instead of a proposal form.
These go back into `~/.claude/skills/lesson/engine/` so later coding courses inherit them.
