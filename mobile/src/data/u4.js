// Unit 4 · The device and shipping.

export const U4 = [
  // ───────────────────────── 12
  {
    id: 'sensors', part: 'u4', minutes: 35,
    title: 'Permissions and sensors',
    short: 'Some features need the user’s yes at the moment you need them. The phone also knows which way is down.',
    bigIdea: 'Dangerous features (location, camera, contacts) need ==the user’s permission at run time==, and the app must still work when they say no. Sensors like the ==accelerometer== read the world in three axes.',
    picture: {
      fig: 'spirit-level',
      story: 'A mason in Tamale checks that a wall is straight with a **spirit level**. His apprentice does it with a phone app instead: the phone’s **accelerometer** feels gravity pulling down, so it can tell how much the phone is tilted along each of three directions. Later the apprentice opens Pocket Market’s “markets near me”. The app asks to use his **location**. He taps **Don’t allow**. A good app still works: it lets him pick his town from a list.',
      points: [
        { h: 'Ask when it makes sense', fig: 'permission-dialog', t: 'Since Android 6, dangerous permissions are asked **while the app runs**, not at install. Ask when the user taps the feature, so they understand why.' },
        { h: '“No” is a valid answer', fig: 'perm-flow-mini', t: 'The user can deny, allow once, or deny twice (then Android stops showing the dialog). Each path needs a working screen.' },
        { h: 'Three axes', fig: 'axes-mini', t: 'The accelerometer reports **x** (left–right), **y** (bottom–top) and **z** (out of the screen), in m/s². Lying flat, about 9.8 sits on z: that is gravity.' },
      ],
      remember: 'Declare in the manifest, check, explain, request at the moment of use, and handle “no”. Sensors report x, y, z relative to the phone, not the room.',
    },
    lab: {
      component: 'sensorLab', medium: '3d',
      title: 'Tilt the phone',
      intro: 'The accelerometer really measures **three directions at once**, so this lab is 3D. Tilt and turn the phone, and watch gravity move between x, y and z. Then deny location and see what the app must do.',
      task: 'Use the phone as a spirit level: get it flat, then stand it upright, then on its side. Then try “markets near me” and refuse the permission.',
      goal: 'Complete all three missions.',
      data: { g: 9.81, flatTol: 0.6 },
    },
    name: {
      terms: [
        { term: 'Runtime permission', kid: 'Asking the user “may I?” while the app is running.', pro: 'A dangerous permission (location, camera, microphone, contacts, notifications on 13+) declared in the manifest and granted by the user at run time via the system dialog.' },
        { term: 'Normal permission', kid: 'A harmless permission given automatically, like using the internet.', pro: 'A permission with low risk (INTERNET, VIBRATE) granted at install without a prompt.' },
        { term: 'Rationale', kid: 'A short explanation of why you need the permission, shown before asking again.', pro: 'UI shown when shouldShowRequestPermissionRationale() returns true, i.e. the user denied once and may be persuaded with context.' },
        { term: 'ActivityResult API', kid: 'The modern way to ask for a permission and get the answer back.', pro: 'registerForActivityResult(RequestPermission()) / rememberLauncherForActivityResult: a lifecycle-safe launcher whose callback receives the grant result.' },
        { term: 'SensorManager', kid: 'The part of Android that lets you listen to the phone’s sensors.', pro: 'A system service to list sensors and register SensorEventListeners at a sampling rate; unregister in onPause/onStop to save battery.' },
        { term: 'Accelerometer', kid: 'A sensor that feels pushes and gravity in three directions.', pro: 'Measures acceleration including gravity along the device’s x, y, z axes in m/s²; at rest the vector has magnitude ≈ 9.81.' },
        { term: 'Device coordinate system', kid: 'x, y and z are fixed to the phone, not to the room.', pro: 'x to the right of the screen, y up the screen, z out of the screen toward the user (natural orientation); axes do not swap when the UI rotates.' },
      ],
      body: [
        { fig: 'perm-flow', t: '**The permission flow.** Declare it in the manifest. When the user taps the feature: if already granted, go ahead. If Android says a rationale should be shown, explain first. Then launch the request. In the callback, handle **granted** and **denied**. After two denials Android won’t show the dialog again, so offer a way forward (pick a town) and, if needed, a link to Settings.', code: {
          kotlin: `val askLocation = rememberLauncherForActivityResult(
    ActivityResultContracts.RequestPermission()
>> ) { granted -> if (granted) vm.findNearby() else vm.showTownPicker() }

Button(onClick = {
    when {
        ContextCompat.checkSelfPermission(ctx, ACCESS_COARSE_LOCATION) == PERMISSION_GRANTED -> vm.findNearby()
        else -> askLocation.launch(ACCESS_COARSE_LOCATION)
    }
}) { Text("Markets near me") }`,
          java: `private final ActivityResultLauncher<String> askLocation =
    registerForActivityResult(new ActivityResultContracts.RequestPermission(), granted -> {
>>         if (granted) vm.findNearby(); else vm.showTownPicker();
    });

nearMe.setOnClickListener(v -> {
    if (ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_COARSE_LOCATION)
            == PackageManager.PERMISSION_GRANTED) vm.findNearby();
    else askLocation.launch(Manifest.permission.ACCESS_COARSE_LOCATION);
});`, note: 'Ask for COARSE (city-level) location if that is all you need. Users trust apps that ask for less.' } },
        { fig: 'axes', t: '**Reading the accelerometer.** Register a listener when the screen is visible and unregister when it isn’t; a forgotten listener drains the battery.', code: {
          kotlin: `private val listener = object : SensorEventListener {
    override fun onSensorChanged(e: SensorEvent) {
>>         val (x, y, z) = e.values          // m/s², device axes
        vm.onTilt(x, y, z)
    }
    override fun onAccuracyChanged(s: Sensor, a: Int) {}
}
override fun onResume() { super.onResume()
    sm.registerListener(listener, sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER), SensorManager.SENSOR_DELAY_UI) }
>> override fun onPause() { super.onPause(); sm.unregisterListener(listener) }`,
          java: `@Override public void onSensorChanged(SensorEvent e) {
>>     float x = e.values[0], y = e.values[1], z = e.values[2];   // m/s², device axes
    vm.onTilt(x, y, z);
}
@Override protected void onResume() { super.onResume();
    sm.registerListener(this, sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER), SensorManager.SENSOR_DELAY_UI); }
>> @Override protected void onPause() { super.onPause(); sm.unregisterListener(this); }` } },
        { fig: 'permission-dialog', t: '**Why runtime permissions exist.** Felt et al. (2011) found that a third of apps asked for more permissions than they used, and users agreed to everything at install without reading. Android 6 moved dangerous permissions to the moment of use; later versions added “only this time”, approximate location, auto-reset for unused apps and a notification permission (Android 13).' },
      ],
      takeaway: 'Declare, check, explain, request at the point of use, and design the “denied” path. Read sensors in device axes, and unregister listeners when the screen is not visible.',
    },
    check: [
      { q: 'The phone lies flat on a table, screen up. Roughly what does the accelerometer report?', fig: 'axes-mini', options: ['x ≈ 9.8, y ≈ 0, z ≈ 0', 'x ≈ 0, y ≈ 0, z ≈ 9.8', 'All zero: it isn’t moving', 'x = y = z ≈ 3.3'], answer: 1, why: 'At rest it still feels gravity. Flat and face-up, gravity lines up with the z axis (out of the screen).' },
      { q: 'The user taps “Don’t allow” for location. What should Pocket Market do?', options: ['Close the app', 'Ask again immediately in a loop', 'Offer another way: pick a town from a list', 'Pretend they allowed it'], answer: 2, why: 'Denial is a normal outcome. Asking repeatedly is blocked by Android after two denials and annoys users.' },
      { q: 'You add INTERNET to the manifest. When is the user asked about it?', options: ['At first launch', 'Never: it is a normal permission granted at install', 'Every time the app goes online', 'In Settings only'], answer: 1, why: 'Normal permissions are granted automatically. Only dangerous ones show the runtime dialog.' },
    ],
    sources: ['permDoc', 'sensorsDoc', 'felt2011', 'wang2022', 'enck2014'],
    live: { query: 'Android runtime permissions users', label: 'permissions and privacy on Android' },
    proposal: { field: 'device', prompt: 'Add “Markets near me” to Pocket Market with ACCESS_COARSE_LOCATION, requested when the button is tapped. Design the denied path. What does your app show after two denials?' },
  },

  // ───────────────────────── 13
  {
    id: 'background', part: 'u4', minutes: 30,
    title: 'Background work and notifications',
    short: 'Work that must happen later, even if the app is closed, goes to WorkManager, which waits for the right conditions.',
    bigIdea: 'A background thread dies with your app. Work that must ==run later or reliably== goes to ==WorkManager==, which waits for conditions like Wi-Fi and charging. Tell the user with ==notifications on channels== they control.',
    picture: {
      fig: 'phone-charging',
      story: 'In a hostel at Legon, Akua plugs her phone in at midnight. Pocket Market should download the next day’s market prices **overnight**, but only on **Wi-Fi** (data bundles are expensive) and only while **charging**. If the app tried to do it at once on mobile data, or on a background thread that died when she swiped the app away, she’d wake up to either a smaller data balance or no prices. At 5 a.m. a quiet notification says: “Today’s prices are ready.”',
      points: [
        { h: 'Threads die with the app', fig: 'thread-dies', t: 'Swipe the app away and its process can be killed, taking every thread with it. A thread can’t promise to run tonight.' },
        { h: 'Rules for when to run', fig: 'constraints-work-mini', t: '**WorkManager** stores the job and runs it when its **constraints** hold (unmetered network, charging, storage not low), even after a reboot.' },
        { h: 'The phone saves battery', fig: 'doze-mini', t: 'When the phone sits still, unplugged, with the screen off, **Doze** batches background work into short windows. Your job runs in one of them, not to the minute.' },
      ],
      remember: 'Immediate and visible → coroutine/thread. Must happen eventually, even after the app closes → WorkManager. Talk to the user through a notification channel.',
    },
    lab: {
      component: 'workLab', medium: '2d',
      title: 'A day in the life of a phone',
      intro: 'Background work is about **when** it runs, so you get a 24-hour timeline of Akua’s day: screen on/off, charging, Wi-Fi. Pick how the job is scheduled and which constraints it has, then play the day and see when it runs and what it costs.',
      task: 'Schedule Pocket Market’s nightly price download so it runs only on Wi-Fi while charging, survives the app being swiped away, and notifies Akua.',
      goal: 'Complete all three missions.',
      data: {
        // Akua's day, hours 0–24
        charging: [[0, 6.5], [22.5, 24]],
        wifi: [[0, 7.5], [17, 24]],
        screenOn: [[7, 8.5], [12, 13], [17.5, 22.5]],
        swipedAt: 9,
        dozeWindows: [1, 2.5, 4.5, 6, 23.5],
        mbPerSync: 12,
      },
    },
    name: {
      terms: [
        { term: 'WorkManager', kid: 'Android’s to-do list for jobs that must run, even later or after a restart.', pro: 'Jetpack library for deferrable, guaranteed background work: persists WorkRequests, honours constraints, retries with backoff, survives process death and reboot (uses JobScheduler underneath).' },
        { term: 'Worker', kid: 'The class with the job’s code.', pro: 'A class whose doWork() (CoroutineWorker.doWork as suspend) runs off the main thread and returns success, failure or retry.' },
        { term: 'Constraints', kid: 'Rules for when a job may run: Wi-Fi, charging…', pro: 'Conditions on a WorkRequest: NetworkType (CONNECTED, UNMETERED), requiresCharging, requiresBatteryNotLow, requiresStorageNotLow, requiresDeviceIdle.' },
        { term: 'Periodic work', kid: 'A job that repeats, like every day.', pro: 'PeriodicWorkRequest with a minimum interval of 15 minutes and an optional flex window; enqueueUniquePeriodicWork avoids duplicates.' },
        { term: 'Doze', kid: 'The phone’s deep-sleep mode that saves battery.', pro: 'An idle mode (Android 6+) that defers jobs, alarms, syncs and network access to periodic maintenance windows while the device is stationary and unplugged with the screen off.' },
        { term: 'Notification channel', kid: 'A kind of notification the user can switch on or off by itself.', pro: 'Required since Android 8: each notification belongs to a NotificationChannel with an importance; users control channels in Settings.' },
        { term: 'POST_NOTIFICATIONS', kid: 'Since Android 13, apps must ask before showing notifications.', pro: 'A runtime permission (API 33+) required to post non-exempt notifications.' },
      ],
      body: [
        { fig: 'work-choice', t: '**Choosing the tool.** Work the user is waiting for right now (a refresh button): a coroutine or Executor. Work that must finish even if the user leaves, at a flexible time: **WorkManager**. Work the user is actively aware of and that must continue now (a download with progress, music): a foreground service with a visible notification.' },
        { t: '**A nightly price sync.** The worker does the job; the request says how often and under which conditions. `enqueueUniquePeriodicWork` makes sure calling it twice doesn’t schedule two copies.', code: {
          kotlin: `class PriceSyncWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result = try {
        repo.downloadTodaysPrices()
        notifyPricesReady(applicationContext)
        Result.success()
>>     } catch (e: IOException) { Result.retry() }   // try again later with backoff
}

>> val rules = Constraints(requiredNetworkType = NetworkType.UNMETERED, requiresCharging = true)
val daily = PeriodicWorkRequestBuilder<PriceSyncWorker>(1, TimeUnit.DAYS).setConstraints(rules).build()
WorkManager.getInstance(ctx).enqueueUniquePeriodicWork("price-sync", ExistingPeriodicWorkPolicy.KEEP, daily)`,
          java: `public class PriceSyncWorker extends Worker {
    public PriceSyncWorker(Context c, WorkerParameters p) { super(c, p); }
    @Override public Result doWork() {                  // already off the main thread
        try { repo.downloadTodaysPrices(); notifyPricesReady(getApplicationContext()); return Result.success(); }
>>         catch (IOException e) { return Result.retry(); }
    }
}

>> Constraints rules = new Constraints.Builder().setRequiredNetworkType(NetworkType.UNMETERED).setRequiresCharging(true).build();
PeriodicWorkRequest daily = new PeriodicWorkRequest.Builder(PriceSyncWorker.class, 1, TimeUnit.DAYS).setConstraints(rules).build();
WorkManager.getInstance(ctx).enqueueUniquePeriodicWork("price-sync", ExistingPeriodicWorkPolicy.KEEP, daily);` } },
        { fig: 'doze', t: '**Doze and timing.** When the phone is still, unplugged and dark, Android enters Doze and opens short **maintenance windows**, further apart the longer it sleeps. WorkManager runs your job in a window when the constraints hold. So “daily” means “about once a day”, not “at exactly 5:00”. For an exact-time alarm (a medication reminder) there is AlarmManager, which needs a special permission and is not for syncing.' },
        { fig: 'notification-shade', t: '**Notifications.** Create a channel once (users can mute “Price updates” and keep “Debt reminders”). From Android 13, ask for `POST_NOTIFICATIONS` first. A notification should open the right screen through a PendingIntent, usually a deep link.', code: {
          kotlin: `val channel = NotificationChannel("prices", "Price updates", NotificationManager.IMPORTANCE_DEFAULT)
ctx.getSystemService(NotificationManager::class.java).createNotificationChannel(channel)

>> val n = NotificationCompat.Builder(ctx, "prices")
    .setSmallIcon(R.drawable.ic_market)
    .setContentTitle("Today’s prices are ready")
    .setContentIntent(openPricesPendingIntent)
    .setAutoCancel(true).build()
NotificationManagerCompat.from(ctx).notify(1, n)   // needs POST_NOTIFICATIONS on Android 13+`,
          java: `NotificationChannel channel = new NotificationChannel("prices", "Price updates", NotificationManager.IMPORTANCE_DEFAULT);
ctx.getSystemService(NotificationManager.class).createNotificationChannel(channel);

>> Notification n = new NotificationCompat.Builder(ctx, "prices")
    .setSmallIcon(R.drawable.ic_market)
    .setContentTitle("Today’s prices are ready")
    .setContentIntent(openPricesPendingIntent)
    .setAutoCancel(true).build();
NotificationManagerCompat.from(ctx).notify(1, n);   // needs POST_NOTIFICATIONS on Android 13+` } },
      ],
      takeaway: 'Use WorkManager for deferrable work that must happen, with constraints that respect the user’s data and battery; expect Doze to shift timing; notify through channels and ask for POST_NOTIFICATIONS on Android 13+.',
    },
    check: [
      { q: 'Akua swipes Pocket Market away at 9 a.m. A plain background thread was going to download prices at 11 p.m. What happens?', options: ['It runs at 11 p.m.', 'It probably never runs: the thread died with the process', 'It runs at the next reboot', 'WorkManager takes it over automatically'], answer: 1, why: 'Threads live inside the process. WorkManager stores the job outside it and can start your app again to run it.' },
      { q: 'Which constraints stop the nightly sync from using Akua’s paid mobile data or draining her battery?', options: ['NetworkType.CONNECTED', 'NetworkType.UNMETERED + requiresCharging', 'requiresDeviceIdle only', 'None needed'], answer: 1, why: 'UNMETERED means Wi-Fi (not counted against her bundle); charging means it won’t drain the battery.' },
      { q: 'You schedule daily work for 5:00. The phone is in Doze. When does it run?', options: ['Exactly 5:00', 'In a maintenance window near then, when constraints hold', 'Never while Doze lasts', 'Immediately'], answer: 1, why: 'Doze batches background work into windows. WorkManager guarantees it runs, not the exact minute.' },
    ],
    sources: ['workDoc', 'notifDoc', 'pathak2012', 'phillips2022'],
    live: { query: 'Android background execution energy', label: 'background work and battery' },
    proposal: { field: 'background', prompt: 'Schedule Pocket Market’s daily price sync with WorkManager (Wi-Fi + charging) and post a “prices ready” notification on its own channel. How did you test it without waiting a day?' },
  },

  // ───────────────────────── 14
  {
    id: 'release', part: 'u4', minutes: 35,
    title: 'Testing, signing and release',
    short: 'Test the logic, sign the APK with a key you never lose, and every update must carry the same signature.',
    bigIdea: 'Before release, ==test the logic== automatically. A release APK is ==signed with your key==: Android installs an update only if it is signed by the ==same key==, and never with a ==lower version code==.',
    picture: {
      fig: 'wax-seal',
      story: 'A trader at Kejetia buys sealed cartons of tinned tomatoes. The **seal** proves who packed them; a broken or different seal means someone else touched the box, so she won’t sell it. Android treats APKs the same way. Pocket Market version 1 was sealed with Kwame’s key. When version 2 arrives, the phone checks the seal: same key, newer version? Update. A different key? **Refused**, even if the app has the same name.',
      points: [
        { h: 'Test the logic, not just the screen', fig: 'pyramid-mini', t: 'Most tests should be fast **unit tests** of ViewModels and repositories that run on your laptop in seconds. Fewer, slower **UI tests** run on a device.' },
        { h: 'A seal you must not lose', fig: 'signing-mini', t: 'A release is signed with your **private key** in a keystore file. Lose it (and its password) and you can never update your app again, unless Play App Signing holds the app key for you.' },
        { h: 'Updates must match', fig: 'update-check-mini', t: 'Android accepts an update only if the **signing certificate matches** and the **versionCode** doesn’t go down. Google Play also requires it to go up every release. That protects users from a fake “update”.' },
      ],
      remember: 'Unit-test the logic. Guard the keystore. Same key + higher versionCode = a valid update.',
    },
    lab: {
      component: 'releaseLab', medium: '2d',
      title: 'Will this update install?',
      intro: 'The install check is a **decision with real consequences** (is the user’s data kept?), so you get the phone’s installer beside the build settings. Change the key and the version, try to install, and read Android’s answer.',
      task: 'Esi has Pocket Market 1.1 (versionCode 2, Kwame’s key) with her saved items. Ship her an update that installs and keeps her data.',
      goal: 'Complete all three missions.',
      data: {
        installed: { versionName: '1.1', versionCode: 2, key: 'kwame-release', items: 23 },
        keys: [{ id: 'kwame-release', label: 'Kwame’s release key' }, { id: 'debug', label: 'Android debug key' }, { id: 'stranger', label: 'A different key' }],
        errors: {
          key: 'INSTALL_FAILED_UPDATE_INCOMPATIBLE: Existing package com.pocketmarket signatures do not match newer version; ignoring!',
          version: 'INSTALL_FAILED_VERSION_DOWNGRADE: Package Verification Result',
        },
      },
    },
    name: {
      terms: [
        { term: 'Unit test', kid: 'A tiny automatic check of one piece of logic, run on your computer.', pro: 'A local JVM test (src/test) of a class in isolation, typically with JUnit, fakes and kotlinx-coroutines-test; runs in milliseconds.' },
        { term: 'Instrumented test', kid: 'A test that runs on a real phone or emulator.', pro: 'A test in src/androidTest run on a device with AndroidJUnitRunner; used for UI (Espresso, Compose testing) and integration with Android APIs (Room).' },
        { term: 'Test pyramid', kid: 'Lots of small fast tests, fewer big slow ones.', pro: 'A guideline (≈70/20/10) favouring many unit tests, fewer integration tests and few end-to-end UI tests, for speed and reliability.' },
        { term: 'Keystore', kid: 'The locked file that holds your app’s secret signing key.', pro: 'A JKS/PKCS12 file containing private key(s) and certificates, protected by store and key passwords.' },
        { term: 'App signing', kid: 'Sealing the APK so phones can tell who made it and that nobody changed it.', pro: 'APK Signature Scheme v2/v3 signs the whole archive; the package manager verifies the signature and requires the same certificate (or a rotated lineage) for updates.' },
        { term: 'versionCode / versionName', kid: 'A number that must go up each release, and a label people see.', pro: 'versionCode: a positive integer compared on install (no downgrades); versionName: a display string such as "1.2.0".' },
        { term: 'Android App Bundle (AAB)', kid: 'The upload format for Google Play, which then builds small APKs for each phone.', pro: 'A publishing format containing all code and resources; Play generates optimised split APKs per device (ABI, density, language) and signs them with Play App Signing.' },
      ],
      body: [
        { fig: 'pyramid', t: '**Testing the ViewModel.** A unit test feeds a fake repository to the ViewModel and checks its state. No phone needed; it runs every time you build.', code: {
          kotlin: `class MarketViewModelTest {
    @Test fun addingAnItemPutsItInTheBasket() = runTest {
        val vm = MarketViewModel(FakeItemRepository(), SavedStateHandle())
        vm.add(Item(id = 1, name = "Rice (5 kg)", price = 85))
>>         assertEquals(1, vm.state.value.basket.size)
    }
}`,
          java: `public class MarketViewModelTest {
    @Rule public InstantTaskExecutorRule instant = new InstantTaskExecutorRule();   // LiveData runs synchronously

    @Test public void addingAnItemPutsItInTheBasket() {
        MarketViewModel vm = new MarketViewModel(new SavedStateHandle());
        vm.add(new Item(1, "Rice (5 kg)", 85));
>>         assertEquals(1, vm.getBasket().getValue().size());
    }
}` } },
        { fig: 'signing', t: '**Signing a release.** In Android Studio: Build → Generate Signed Bundle / APK → create a keystore (keep it **out of Git**, back it up, store the passwords safely). For Google Play you upload an **AAB** signed with an *upload key*, and **Play App Signing** keeps the real app-signing key, so losing your upload key is recoverable. For sharing an APK directly (Xender, a website), you sign the APK with your own key and must never lose it.', code: { any: `android {
    defaultConfig {
        applicationId = "com.pocketmarket"
>>         versionCode = 2          // must go up with every release
        versionName = "1.1"
    }
    signingConfigs {
        create("release") {
            storeFile = file(System.getenv("PM_KEYSTORE"))       // never commit the keystore or passwords
            storePassword = System.getenv("PM_STORE_PASS")
            keyAlias = "pocketmarket"
            keyPassword = System.getenv("PM_KEY_PASS")
        }
    }
    buildTypes { release { signingConfig = signingConfigs.getByName("release") } }
}`, label: 'app/build.gradle.kts' } },
        { fig: 'update-check', t: '**What the phone checks on update.** Same package name, a signature from the same certificate, and a `versionCode` that is not lower (Play is stricter: every upload needs a new, higher one). Pass all three and the app is replaced **with its data kept**. A different key means the user must uninstall first and **loses their data**. That is why a lost key is so serious, and why apps signed with the shared debug key should never be given to real users.' },
        '**Before you ship.** Turn on R8 and test the *release* build (shrinking can remove classes used only by reflection; add keep rules). Check the APK size in the Analyzer, raise `targetSdk` to what Play requires, write a privacy policy if you use location or the camera, and use Play’s internal-testing track before production.',
      ],
      takeaway: 'Unit-test ViewModels and repositories; sign releases with a keystore you back up (or use Play App Signing); every update needs the same key and a higher versionCode, and keeps the user’s data only if both hold.',
    },
    check: [
      { q: 'Kwame loses his keystore and signs version 2 with a new key. Esi taps the new APK. What happens?', options: ['It updates normally', 'Android refuses: signatures don’t match. She must uninstall (losing her data) to install it', 'It installs as a second copy', 'It installs but asks for a password'], answer: 1, why: 'Updates must be signed by the same certificate. That protects users from a stranger’s fake update, and is why the key must never be lost.' },
      { q: 'Esi has versionCode 2. You sideload a build signed with the right key but with versionCode 1 and versionName “2.0”. Result?', options: ['Installs: the versionName is higher', 'Refused as a downgrade', 'Installs and resets her data', 'Installs as a second app'], answer: 1, why: 'Android compares the versionCode number and refuses a lower one (INSTALL_FAILED_VERSION_DOWNGRADE). The versionName is only a label.' },
      { q: 'Which test should you write most of for a ViewModel that adds items to a basket?', options: ['A manual tap test before every release', 'A fast unit test with a fake repository', 'An end-to-end UI test on five phones', 'No test: the compiler checks it'], answer: 1, why: 'Unit tests are fast and precise, so you can run hundreds on every build. Keep a few UI tests for the main paths.' },
    ],
    sources: ['signDoc', 'testDoc', 'apkDoc', 'choudhary2015', 'mazuera2022', 'phillips2022'],
    live: { query: 'Android app testing automated', label: 'Android testing research' },
    proposal: { field: 'release', prompt: 'Write two unit tests for MarketViewModel. Then create a release keystore, build a signed release APK with R8 on, install it on your own phone, bump versionCode and install the update. Did your items survive?' },
  },
];
