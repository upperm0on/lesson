// Unit 1 · From zero to a running APK (quick: setup is assumed, the ideas are not).
// Code: { kotlin, java } snippets render as tabs (src/ui/code.js). ">> " highlights a line, "!! " marks an error line.

export const U1 = [
  // ───────────────────────── 1
  {
    id: 'apk', part: 'u1', minutes: 25,
    title: 'What’s inside an APK',
    short: 'The file people share on Xender is not your code. It is your code, compiled, packed and signed.',
    bigIdea: 'An APK is a ==packed, compiled and signed== copy of your app. Your `.kt` and `.java` files never leave your laptop.',
    picture: {
      fig: 'repair-stall', figs: ['android-phones', 'android-studio'],
      story: 'At a phone stall at Kwame Nkrumah Circle, a customer asks Kojo to “put the app” on her new phone. Kojo opens Xender on his own phone and sends her **one file** that ends in **.apk**. Thirty seconds later the app is installed. Kojo can’t see the source code of that app, and nor can she. So what was in the file? It held a **finished, packed** version of the app, the way a sealed box of biscuits holds biscuits and not the recipe.',
      points: [
        { h: 'A zip with a fixed layout', fig: 'apk-tree', t: 'Rename an APK to `.zip` and open it. You find `AndroidManifest.xml`, `classes.dex`, a `res/` folder of pictures and layouts, and a `META-INF/` folder holding the **signature**.' },
        { h: 'Your code, compiled twice', fig: 'pipeline-mini', t: 'Kotlin and Java are first compiled to Java bytecode (`.class` files). A tool called **D8** then turns those into one `classes.dex` file that Android’s runtime understands.' },
        { h: 'The phone runs it, not your laptop', fig: 'stack-mini', t: 'On the phone, **ART** (Android Runtime) runs the DEX code on top of the Android framework, which sits on the Linux kernel. Your app is one guest in that building.' },
      ],
      remember: 'Source code stays on your machine. The APK carries compiled DEX code, resources, a manifest and a signature.',
    },
    lab: {
      component: 'apkAnalyzer', medium: '2d',
      title: 'Open the APK',
      intro: 'An APK is a file tree with sizes, so you’ll see it as one. **Change what goes into the build** and watch which files grow or shrink, and look for your source code.',
      task: 'This is the Pocket Market app, built in debug mode. Look inside, add a photo and a networking library, then build a release with shrinking turned on.',
      goal: 'Complete all three missions.',
      data: {
        // sizes in KB, realistic for a small Compose app (debug, unshrunk)
        base: [
          { path: 'AndroidManifest.xml', kb: 6, kind: 'manifest' },
          { path: 'classes.dex', kb: 6200, kind: 'dex', note: 'All your Kotlin/Java code plus Compose and the Kotlin standard library, as DEX bytecode' },
          { path: 'res/layout + res/values', kb: 180, kind: 'res' },
          { path: 'res/mipmap (app icons)', kb: 220, kind: 'res' },
          { path: 'resources.arsc', kb: 310, kind: 'res', note: 'A compiled table of every string, colour and dimension' },
          { path: 'kotlin/ (metadata)', kb: 90, kind: 'other' },
          { path: 'META-INF/ (signature)', kb: 40, kind: 'sig', note: 'Certificate and signature: proof of who built this APK' },
        ],
        photo: { path: 'res/drawable/market.jpg', kb: 2048, webpKb: 390 },
        library: { name: 'Retrofit + OkHttp + Gson', dexKb: 1150 },
        r8: { dexKeep: 0.16, libKeep: 0.22, arscKeep: 0.8 },
        searchFor: ['MainActivity.kt', 'MainActivity.java'],
        dexClasses: ['com.pocketmarket.MainActivity', 'com.pocketmarket.ItemListKt', 'androidx.compose.runtime.Recomposer', 'kotlin.collections.CollectionsKt', '…6,412 more classes'],
        r8Classes: ['a.a', 'a.b', 'com.pocketmarket.MainActivity', 'b.c', '…1,038 more classes'],
      },
    },
    name: {
      terms: [
        { term: 'APK', kid: 'The single file that installs an Android app, like a sealed box with the finished app inside.', pro: 'Android Package: a ZIP archive containing the manifest, DEX bytecode, compiled resources, native libraries and a signature block, installed by the package manager.' },
        { term: 'DEX', kid: 'The kind of compiled code Android phones read.', pro: 'Dalvik Executable: a register-based bytecode format produced by D8 from Java bytecode; ART compiles it ahead-of-time and just-in-time to machine code.' },
        { term: 'ART', kid: 'The engine on the phone that runs your compiled app.', pro: 'Android Runtime: executes DEX using a mix of interpretation, JIT and profile-guided AOT compilation; replaced the Dalvik VM in Android 5.' },
        { term: 'AndroidManifest.xml', kid: 'The app’s ID card: its name, its screens and what it asks permission for.', pro: 'Declares the package name, components (activities, services, receivers, providers), permissions, minimum and target SDK, and the launcher activity.' },
        { term: 'Gradle', kid: 'The machine in Android Studio that turns your project into an APK.', pro: 'The build system: resolves dependencies, compiles Kotlin/Java, merges manifests and resources, runs D8/R8, packages and signs the APK or AAB per build variant.' },
        { term: 'R8', kid: 'A tool that throws away the code you never use and shortens names, so the app gets smaller.', pro: 'Google’s shrinker, optimiser and obfuscator: tree-shakes unreachable classes and members, inlines, renames, and outputs DEX in one step; enabled with isMinifyEnabled in release builds.' },
        { term: 'Debug vs release build', kid: 'Debug is for testing on your phone; release is the finished, shrunk, properly signed app.', pro: 'Build types: debug is debuggable and signed with an auto-generated debug key; release is typically minified and must be signed with your own upload/app-signing key.' },
        { term: 'minSdk / targetSdk', kid: 'The oldest Android your app works on, and the newest one it was tested for.', pro: 'minSdk sets the lowest API level that can install the app; targetSdk tells the system which behaviour changes the app has opted into. Play requires a recent targetSdk.' },
      ],
      body: [
        { fig: 'build-pipeline', t: '**The build pipeline.** When you press Run, Gradle compiles `.kt` files with `kotlinc` and `.java` files with `javac`. Both produce the same thing: Java bytecode. **D8** turns that bytecode into DEX. Resources are compiled by **AAPT2** into `resources.arsc` and binary XML. Everything is zipped, then **signed**. Only a signed APK will install.' },
        { fig: 'android-stack', t: '**Where your app lives.** Android is a stack. At the bottom is the **Linux kernel** (drivers, processes, memory). Above it, native libraries and **ART**. Above that, the **framework** your code calls (`Activity`, `View`, `LocationManager`…). Your app sits on top, in its own Linux process with its own user ID, so apps can’t read each other’s files.' },
        { t: '**The manifest** is read before any of your code runs. It tells Android which Activity to open when the icon is tapped, and which permissions the app may ask for.', code: { any: `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.INTERNET" />
    <application android:label="Pocket Market" android:icon="@mipmap/ic_launcher">
>>         <activity android:name=".MainActivity" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>`, label: 'AndroidManifest.xml (same for Java and Kotlin)' } },
        { t: '**Release builds** turn on R8. One switch in the module’s Gradle file removes unused classes and shortens names. That is why a release APK is often a fraction of the debug size, and why its stack traces need a mapping file to read.', code: { any: `android {
    buildTypes {
        release {
>>             isMinifyEnabled = true        // R8: shrink + obfuscate code
            isShrinkResources = true      // drop unused pictures and layouts
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }
}`, label: 'app/build.gradle.kts', note: 'Java projects use the same Gradle file. Older projects write it in Groovy (`minifyEnabled true`).' } },
      ],
      takeaway: 'Source → bytecode → DEX → packed with resources and a manifest → signed APK. The phone’s ART runs the DEX; your source never ships.',
    },
    check: [
      { q: 'Kojo sends Ama an APK over Xender. Can she open it and read the app’s original Kotlin source files?', fig: 'apk-tree', options: ['Yes, they are in the src/ folder', 'No: it holds compiled DEX code, not .kt files', 'Only if it was written in Java', 'Only on a rooted phone'], answer: 1, why: 'The APK carries `classes.dex`, compiled bytecode. Tools can decompile it into something readable, but the original source files, comments and (after R8) names are gone.' },
      { q: 'You turn on `isMinifyEnabled` for the release build and the APK drops from 9 MB to 2 MB. What mostly disappeared?', options: ['Your photos', 'Unused library and framework code, and long class names', 'The manifest', 'The signature'], answer: 1, why: 'R8 removes classes and methods nothing calls (most of a big library) and renames the rest to short names like `a.b`. Photos only shrink if you also convert them or remove unused ones.' },
      { q: 'Which file decides which screen opens when the user taps the app’s icon?', options: ['classes.dex', 'resources.arsc', 'AndroidManifest.xml', 'build.gradle.kts'], answer: 2, why: 'The Activity with the MAIN action and LAUNCHER category in the manifest is the one the launcher opens.' },
      { q: 'A classmate wrote half the app in Java and you wrote half in Kotlin. What ends up in the APK?', options: ['Two dex files that can’t talk to each other', 'One set of DEX code: both languages compile to the same bytecode', 'Only the Kotlin part', 'The APK won’t build'], answer: 1, why: 'Both compilers emit Java bytecode, D8 merges it into DEX. That is why Java and Kotlin classes can call each other freely.' },
    ],
    sources: ['phillips2022', 'horton2021', 'apkDoc', 'googleBasics', 'zhou2012', 'enck2014'],
    live: { query: 'Android APK analysis', label: 'APK and app analysis research' },
    proposal: { field: 'setup', prompt: 'Create the Pocket Market project in Android Studio (Empty Activity, minSdk 24). Build a debug APK, open it with Build → Analyze APK, and write down its size and the three biggest entries.' },
  },

  // ───────────────────────── 2
  {
    id: 'languages', part: 'u1', minutes: 30,
    title: 'Java and Kotlin, side by side',
    short: 'Two languages, one app. Kotlin’s biggest gift is catching missing values before the app runs.',
    bigIdea: 'Java and Kotlin compile to the ==same bytecode== and call each other freely. Kotlin adds ==null safety==: it refuses to compile code that could crash on a missing value.',
    picture: {
      fig: 'two-compilers', figs: ['logcat'],
      story: 'Abena and Yaw share a group project at KNUST. Abena writes Java because that’s what Level 200 taught. Yaw writes Kotlin because the Android docs use it. Their files sit in **one project**, and the app works. Then a tester saves a customer with **no name**. Abena’s Java screen crashes the moment that customer is opened. Yaw’s Kotlin screen never even built until he decided what to show when the name is missing.',
      points: [
        { h: 'Same destination', fig: 'two-compilers-mini', t: 'Both compilers produce Java bytecode. A Kotlin class can call a Java class, and the other way round, in the same app.' },
        { h: 'Two kinds of box', fig: 'nullable-boxes', t: 'In Kotlin, `String` is a box that **always** holds text. `String?` is a box that **might be empty**. You must check before you use it.' },
        { h: 'Less to type', fig: 'pojo-vs-data', t: 'A Java class with fields, getters, `equals` and `toString` can be 40 lines. A Kotlin `data class` says the same in one.' },
      ],
      remember: 'Java finds missing values when the app crashes. Kotlin finds most of them before the app is built.',
    },
    lab: {
      component: 'nullSafety', medium: '2d',
      title: 'The customer with no name',
      intro: 'The bug only shows up when the code **runs on a phone**, so you get the code next to a phone. Change the language and the fix, then tap customers and watch who crashes.',
      task: 'Pocket Market greets each customer by name in capitals. One customer, saved in a hurry, has no name. Find out what each language does about it.',
      goal: 'Complete all three missions.',
      data: {
        customers: [{ name: 'Akosua', owes: 120 }, { name: 'Kwabena', owes: 45 }, { name: null, owes: 80 }, { name: 'Esi', owes: 0 }],
        fixes: [
          { id: 'none', label: 'No check' },
          { id: 'safe', label: '?. and ?: default' },
          { id: 'bang', label: '!! (trust me)' },
        ],
        errors: {
          kotlin: 'Only safe (?.) or non-null asserted (!!.) calls are allowed on a nullable receiver of type String?',
          java: 'java.lang.NullPointerException: Attempt to invoke virtual method \'java.lang.String java.lang.String.toUpperCase()\' on a null object reference',
          bang: 'java.lang.NullPointerException at com.pocketmarket.CustomerScreenKt.greeting',
        },
      },
    },
    name: {
      terms: [
        { term: 'Bytecode', kid: 'The halfway language both Java and Kotlin are translated into.', pro: 'JVM class-file instructions emitted by javac and kotlinc; on Android it is converted to DEX by D8.' },
        { term: 'Interoperability', kid: 'Java and Kotlin code can call each other as if they were one language.', pro: 'Kotlin compiles to JVM types and exposes Java-friendly signatures (@JvmStatic, @JvmOverloads); Java types appear in Kotlin as platform types (String!).' },
        { term: 'Nullable type', kid: 'A box that might be empty, marked with a question mark.', pro: 'In Kotlin, T? admits null and T does not; the compiler tracks nullability and rejects unsafe dereferences of T?.' },
        { term: 'NullPointerException', kid: 'The crash you get when the code reaches into an empty box.', pro: 'A runtime exception thrown when a method or field is accessed on a null reference; historically the most common Android crash.' },
        { term: 'Safe call ?.', kid: '“If it’s there, use it. If not, give back nothing.”', pro: 'a?.b evaluates to null instead of throwing when a is null.' },
        { term: 'Elvis operator ?:', kid: '“…or use this instead.”', pro: 'a ?: b returns a when it is non-null, otherwise b; often used for defaults or early return.' },
        { term: 'Not-null assertion !!', kid: '“Trust me, it’s there.” If you’re wrong, it crashes just like Java.', pro: 'a!! converts T? to T and throws NullPointerException if a is null; a code smell outside tests.' },
        { term: 'Data class', kid: 'A one-line class for holding values.', pro: 'A Kotlin class whose compiler generates equals, hashCode, toString, copy and componentN from the primary-constructor properties; Java 16+ records are similar.' },
        { term: 'Lambda', kid: 'A small piece of code you pass around like a value, e.g. “do this when clicked”.', pro: 'An anonymous function; Kotlin lambdas and Java 8 lambdas both implement single-method interfaces such as View.OnClickListener.' },
      ],
      body: [
        { fig: 'two-compilers', t: '**One app, two languages.** Google has said “Kotlin-first” since 2019, so new docs and libraries (Compose, coroutines) are Kotlin. Huge amounts of working Android code, and many lecturers, are Java. You need to **read both**. This course shows every example in both, with Java paired with XML Views and Kotlin with Jetpack Compose, because Compose can only be written in Kotlin.' },
        { t: '**The same class.** Here is a customer in each language. The Kotlin version gets `equals`, `hashCode`, `toString` and `copy` for free.', code: {
          kotlin: `>> data class Customer(val name: String?, val owes: Int)

val ama = Customer(name = null, owes = 80)
val paid = ama.copy(owes = 0)   // a changed copy; ama is untouched`,
          java: `public final class Customer {
    private final String name;   // may be null: nothing says so
    private final int owes;

    public Customer(String name, int owes) { this.name = name; this.owes = owes; }
    public String getName() { return name; }
    public int getOwes() { return owes; }
    // + equals(), hashCode(), toString() … another 25 lines
}` } },
        { fig: 'nullable-boxes', t: '**Null safety** is a promise checked by the compiler. A `String` can never be null, so you can call methods on it freely. A `String?` might be, so the compiler makes you choose what happens when it is.', code: {
          kotlin: `fun greeting(c: Customer): String {
!!     // return "Hello " + c.name.uppercase()            ← won't compile
>>     return "Hello " + (c.name?.uppercase() ?: "customer")
}`,
          java: `String greeting(Customer c) {
!!     // return "Hello " + c.getName().toUpperCase();   ← compiles, crashes at run time
>>     String name = c.getName();
>>     return "Hello " + (name != null ? name.toUpperCase() : "customer");
}`, note: 'Java can be helped with @Nullable annotations, which Kotlin and Android Studio read and warn about.' } },
        { t: '**Lambdas** replace the anonymous classes older Java needed. Both languages hand a block of code to the button to run later.', code: {
          kotlin: `Button(onClick = { basket.add(item) }) { Text("Add") }`,
          java: `addButton.setOnClickListener(v -> basket.add(item));` } },
      ],
      takeaway: 'Read both languages. Prefer Kotlin for new code: nullable types (`?`), safe calls (`?.`) and Elvis (`?:`) turn many run-time crashes into compile errors. Avoid `!!`.',
    },
    check: [
      { q: 'In Kotlin, `val name: String? = customer.name` and then `name.length`. What happens?', options: ['It crashes at run time if name is null', 'It doesn’t compile', 'It returns 0', 'It returns null'], answer: 1, why: 'Calling a member on a nullable type without `?.` or `!!` is a compile error. That is the point: you must decide before the app ships.' },
      { q: 'Yaw “fixes” the error by writing `name!!.length`. A customer has no name. What happens?', options: ['It shows 0', 'It shows “null”', 'The app crashes with a NullPointerException', 'It won’t compile'], answer: 2, why: '`!!` tells the compiler “trust me”. If you’re wrong, you get the same crash as Java. Use `?.` with `?:` to choose a real default.' },
      { q: 'What does `c.name?.uppercase() ?: "customer"` give when name is null?', options: ['null', '"customer"', 'An exception', '"NULL"'], answer: 1, why: '`?.` turns the call into null, then `?:` replaces null with the default on its right.' },
      { q: 'Can a Kotlin screen in your app use a Java `Customer` class written by a teammate?', options: ['No, you must rewrite it', 'Yes, they compile to the same bytecode and call each other directly', 'Only through a web API', 'Only if the Java class is a data class'], answer: 1, why: 'Interoperability is built in. Java’s unannotated types show up in Kotlin as “platform types”, so be careful with nulls coming from Java.' },
    ],
    sources: ['kotlinInAction2024', 'horton2021', 'mateus2019', 'coppola2019', 'phillips2022'],
    live: { query: 'Kotlin Android null safety', label: 'Kotlin on Android' },
    proposal: { field: 'model', prompt: 'Write Pocket Market’s `Item` class (name, price in cedis, unit, market) in both Kotlin (data class) and Java. Which fields may be missing? Mark them nullable in Kotlin and @Nullable in Java.' },
  },

  // ───────────────────────── 3
  {
    id: 'screens', part: 'u1', minutes: 30,
    title: 'Screens, layouts and sizes',
    short: 'Describe a screen with rules, not pixel positions, so it fits a small Itel and a big tablet alike.',
    bigIdea: 'Android phones come in ==hundreds of sizes and densities==. Size things in **dp** and **sp**, and place them with ==constraints==, not pixel coordinates.',
    picture: {
      fig: 'phone-and-tablet',
      story: 'Efua designs the Pocket Market home screen on her big phone. She puts the **Pay** button exactly 900 pixels from the left, and it looks perfect. Her mother runs the market stall and has a small, cheap phone with fewer pixels. On it, the button is **off the edge of the screen**. Efua’s auntie has set her text size larger for her eyes, and the prices now overlap. Nothing was wrong with the code. The screen was described with the wrong kind of rules.',
      points: [
        { h: 'Pixels lie', fig: 'dp-density', t: 'A 48-pixel button is fat on a low-density phone and tiny on a sharp one. A **dp** (density-independent pixel) is the same physical size everywhere: about 1/160 of an inch.' },
        { h: 'Rules, not positions', fig: 'constraints-mini', t: 'Say “stick to the left and right edges with 16 dp of space”, not “x = 900”. The layout then works out positions for each screen.' },
        { h: 'Two ways to write a screen', fig: 'tree-mini', t: 'Java apps usually describe screens in **XML layouts** (a tree of Views). Kotlin apps increasingly use **Jetpack Compose**: functions that describe the UI.' },
      ],
      remember: 'dp for sizes, sp for text, constraints for positions. Test on a small phone, a big phone and in landscape.',
    },
    lab: {
      component: 'layoutFit', medium: '2d',
      title: 'Make it fit every phone',
      intro: 'Layout is about what you **see**, so you get the code beside a phone you can swap. Change the units and the layout rule, then switch phones and watch the screen hold or break.',
      task: 'The Pocket Market home card shows today’s price of rice and a Pay button. Get it to fit a small phone, a big phone and a tablet, and to survive large text.',
      goal: 'Complete all three missions.',
      data: {
        devices: [
          { id: 'small', label: 'Small phone', dpW: 320, dpH: 640, density: 1.5 },
          { id: 'typical', label: 'Typical phone', dpW: 393, dpH: 852, density: 2.75 },
          { id: 'tablet', label: 'Tablet', dpW: 800, dpH: 1280, density: 2 },
        ],
        button: { pxX: 900, pxW: 300, dpMargin: 16 },
        text: { size: 18 },
        fontScales: [1, 1.3],
      },
    },
    name: {
      terms: [
        { term: 'Activity', kid: 'One screen of your app, the thing Android opens.', pro: 'A component declared in the manifest that hosts a window and its UI, receives lifecycle callbacks and is the entry point for user interaction.' },
        { term: 'View', kid: 'One thing on the screen: a button, a picture, some text.', pro: 'The base class of the classic UI toolkit: draws itself and handles input; ViewGroups (LinearLayout, ConstraintLayout) arrange child Views into a tree.' },
        { term: 'XML layout', kid: 'A file that lists what is on a screen and where.', pro: 'A resource (res/layout/*.xml) that is inflated into a View tree at run time; referenced from code via the generated R class or View Binding.' },
        { term: 'ConstraintLayout', kid: 'A layout where you tie each item to edges or to other items.', pro: 'A flat ViewGroup that positions children with constraints (start/end/top/bottom to parent or siblings), chains, guidelines and bias.' },
        { term: 'Composable', kid: 'A Kotlin function that draws part of the screen.', pro: 'A function annotated @Composable that emits UI into the Compose tree; called again (recomposed) when the state it reads changes.' },
        { term: 'Modifier', kid: 'Instructions stuck on a composable: size, padding, click.', pro: 'An ordered chain (Modifier.fillMaxWidth().padding(16.dp)) that decorates a composable’s layout, drawing and input.' },
        { term: 'dp', kid: 'A size unit that looks the same on every phone.', pro: 'Density-independent pixel: px = dp × (dpi / 160). Use for dimensions and spacing.' },
        { term: 'sp', kid: 'Like dp, but it also grows when the user picks bigger text.', pro: 'Scale-independent pixel: dp multiplied by the user’s font-scale setting. Use for text size only.' },
      ],
      body: [
        { fig: 'dp-density', t: '**Density.** Phones pack different numbers of pixels into an inch: about 160 dpi (mdpi) up to 640 dpi (xxxhdpi). Android converts dp to pixels for you: `px = dp × dpi / 160`. A 48 dp button is about 9 mm on every phone, which is why 48 dp is the minimum touch target.' },
        { fig: 'view-vs-compose', t: '**The same card in both toolkits.** In Views you write the tree in XML and find views from code. In Compose the tree *is* the code.', code: {
          kotlin: `@Composable
fun PriceCard(item: Item, onPay: () -> Unit) {
    Column(Modifier.fillMaxWidth().padding(16.dp)) {
>>         Text(item.name, fontSize = 18.sp)
        Text("GH₵ \${item.price}", style = MaterialTheme.typography.headlineSmall)
>>         Button(onClick = onPay, modifier = Modifier.fillMaxWidth()) { Text("Pay") }
    }
}`,
          java: `<!-- res/layout/card_price.xml -->
<androidx.constraintlayout.widget.ConstraintLayout
    android:layout_width="match_parent" android:layout_height="wrap_content"
    android:padding="16dp">
>>     <TextView android:id="@+id/name" android:textSize="18sp"
        app:layout_constraintStart_toStartOf="parent" app:layout_constraintTop_toTopOf="parent" />
>>     <Button android:id="@+id/pay" android:text="Pay"
        android:layout_width="0dp" android:layout_height="wrap_content"
        app:layout_constraintStart_toStartOf="parent" app:layout_constraintEnd_toEndOf="parent"
        app:layout_constraintTop_toBottomOf="@id/name" />
</androidx.constraintlayout.widget.ConstraintLayout>`, note: 'In XML, a width of 0dp with start and end constraints means “stretch between them”.' } },
        { fig: 'constraints', t: '**Constraints.** A ConstraintLayout child needs at least one horizontal and one vertical constraint. Tie it to the parent or to a sibling, and it will move when the screen changes size. Compose gets the same effect with `Row`, `Column`, `Box`, `weight` and `fillMaxWidth`.' },
        { t: '**Resources** keep text, colours and sizes out of code: `R.string.pay`, `R.dimen.card_padding`. Android picks the right variant for the phone (`values-fr/`, `layout-land/`, `drawable-xxhdpi/`) at run time. That is how one APK fits many phones and languages.' },
      ],
      takeaway: 'Use dp for sizes, sp for text, and constraints (or Compose’s Row/Column/fillMaxWidth) for positions. Never place things at pixel coordinates.',
    },
    check: [
      { q: 'A button is 96 **px** wide. On a phone with 480 dpi, how wide is it in dp?', options: ['96 dp', '32 dp', '288 dp', '48 dp'], answer: 1, why: 'dp = px × 160 / dpi = 96 × 160 / 480 = 32 dp: too small to tap comfortably. Write sizes in dp and let Android convert.' },
      { q: 'A user sets Font size to Largest in Settings. Which text grows?', options: ['Text sized in dp', 'Text sized in sp', 'Both', 'Neither'], answer: 1, why: 'sp includes the user’s font scale. That is why text uses sp, and why your layout must leave room for it to grow.' },
      { q: 'On the small phone the Pay button is cut off at the right. Which change fixes it on every phone?', options: ['Move it to x = 600 px', 'Constrain its start and end to the parent (or fillMaxWidth with padding)', 'Make it 300 dp wide', 'Use a bigger font'], answer: 1, why: 'Rules tied to the edges adapt to every width. Any fixed position or fixed large width breaks somewhere.' },
    ],
    sources: ['densityDoc', 'googleBasics', 'phillips2022', 'horton2021'],
    live: { query: 'Android user interface layout adaptive', label: 'adaptive mobile UI' },
    proposal: { field: 'home', prompt: 'Build Pocket Market’s home card (item name, price, Pay button) in Compose or XML. Check it on a small-phone emulator, in landscape, and with Font size set to Largest. What broke, and what did you change?' },
  },
];
