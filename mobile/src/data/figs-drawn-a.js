const draw = (name, alt, caption, args) => ({ kind: 'svg', draw: name, alt, caption, ...(args ? { args } : {}) });
export const DRAWN_A = {
  // ── Module 1 · What's inside an APK
  'apk-tree': draw('apkTree', 'An APK zip opened to show AndroidManifest.xml, classes.dex (highlighted), res/, resources.arsc and a signed META-INF/ folder; no .kt or .java files', 'An APK is a **zip with a fixed layout**. Your source files aren’t in it.'),
  'pipeline-mini': draw('pipelineMini', 'Three boxes: .kt/.java goes through kotlinc or javac to .class, then D8 turns it into classes.dex', 'Your code is compiled twice: to **bytecode**, then to **DEX**.'),
  'build-pipeline': draw('buildPipeline', 'Kotlin and Java files compile to .class files, D8 makes classes.dex; res/ and the manifest go through AAPT2 to resources; both are zipped, signed with a key and installed on a phone as app.apk', 'From source to a **signed APK**.'),
  'stack-mini': draw('androidStack', 'Four layers from the top: Apps, Android framework, Native libraries + ART, Linux kernel', 'Your app sits on top of a **stack**: framework, ART, Linux kernel.', { mini: true }),
  'android-stack': draw('androidStack', 'The Android stack: Linux kernel at the bottom, native libraries and ART, the framework (Activity, View, LocationManager), and apps on top with Pocket Market highlighted', 'Android is a stack; your app is **one guest** at the top.'),

  // ── Module 2 · Java and Kotlin
  'two-compilers': draw('twoCompilers', 'Customer.java goes through javac and ItemScreen.kt through kotlinc; both make Java bytecode, which D8 turns into one classes.dex; a two-way arrow shows the files call each other', 'Two languages, **one bytecode**, one app.'),
  'two-compilers-mini': draw('twoCompilers', 'Customer.java and ItemScreen.kt both compile to .class bytecode, then D8 makes classes.dex; the two files call each other', 'Java and Kotlin meet at **bytecode**.', { mini: true }),
  'nullable-boxes': draw('nullableBoxes', 'A solid String box holding "Akosua"; two dashed String? boxes, one holding "Esi" and one holding null; a note says check first with ?. and ?:', '`String` always holds text; `String?` **might be null**, so you check first.'),
  'pojo-vs-data': draw('pojoVsData', 'A long Java class card with fields, constructor, getters, equals, hashCode and toString (about 40 lines) next to a short Kotlin data class card', 'A Kotlin **data class** says in one line what a Java class says in 40.'),

  // ── Module 3 · Screens
  'dp-density': draw('dpDensity', 'Two phone screens: 160 dpi with a coarse pixel grid and 480 dpi with a fine grid; a 48 px button is fat on the first and tiny on the second, while a 48 dp button is the same size on both', '**48 px** shrinks on a sharp screen; **48 dp** stays the same size.'),
  'constraints-mini': draw('constraints', 'A phone with a price card; the Pay button is tied to the left and right edges by 16 dp springs and to the price text above', 'Give **rules** (16 dp from each edge), not positions.', { mini: true }),
  'constraints': draw('constraints', 'The same card on a narrow and a wide phone; the Pay button keeps 16 dp from each edge and stretches to fit both', 'The **same constraints** fit a narrow and a wide screen.'),
  'tree-mini': draw('treeMini', 'A tree: Column at the top with two Text children and a Button child', 'A screen is a **tree** of UI pieces.'),
  'view-vs-compose': draw('viewVsCompose', 'Left: price_card.xml with ConstraintLayout holding two TextViews and a Button. Right: PriceCard() with a Column holding two Texts and a Button', 'Same tree, **two notations**: XML Views and Compose.'),

  // ── Module 4 · Lists
  'list-window': draw('listWindow', 'A long strip of 1,000 rows fading out above and below; a phone window shows only about 10 of them', 'Of **1,000 items**, only about **10** are on screen.'),
  'recycle-loop-full': draw('recycleLoop', 'The recycling loop: a row leaves the top into the pool and returns at the bottom; onCreateViewHolder runs rarely, onBindViewHolder often', 'Creating a row is rare and expensive; **binding** is frequent and cheap.', { full: true }),
  'recycle-loop': draw('recycleLoop', 'A list on a phone: the row leaving the top goes into a pool, then comes back in at the bottom bound to new data', 'Rows are **recycled**: off screen into a pool, back in with new data.'),
  'diff-mini': draw('diffMini', 'Old and new lists of six prices; only row 2 differs (Rice 85 to 92), marked notifyItemChanged(2); notifyDataSetChanged for all 6 is crossed out', 'When one price changes, **update one row**, not all six.'),

  // ── Module 5 · State
  'var-vs-screen': draw('varVsScreen', 'A memory box with count = 3 and a phone showing Basket (0); the dashed link between them is broken with a red cross', 'Changing a variable **doesn’t change the screen**.'),
  'recompose-mini': draw('recompose', 'A MarketScreen tree with TopBar, PhotoCard, PriceList and AddButton; after count changes, only TopBar and AddButton are highlighted, the others skipped', 'Only composables that **read** the state run again.'),
  'recompose': draw('recompose', 'When count goes from 2 to 3, TopBar (badge) and AddButton run again; PhotoCard and PriceList are greyed out as skipped', 'Recomposition is **targeted**: the rest is skipped.', { full: true }),
  'udf-mini': draw('udf', 'MarketScreen owns count and passes it down to the basket badge and the add button; the button sends the event onAdd back up', '**State down, events up**, from one owner.'),
  'udf': draw('udf', 'Left: MarketScreen owns count, passes it down to the badge and button and receives onAdd. Right, crossed out: the badge and button each keep their own count (2 and 3)', '**One owner** keeps the badge and the button in agreement.', { full: true }),

  // ── Module 6 · Lifecycle
  'lifecycle-mini': draw('lifecycle', 'Six callbacks in order: onCreate, onStart, onResume, then onPause, onStop, onDestroy, with the in-front stretch highlighted', 'Android calls **one method at each step** of a screen’s life.', { mini: true }),
  'lifecycle': draw('lifecycle', 'Activity states Created, Started, Resumed (highlighted, in front and interactive), Paused, Stopped and Destroyed, linked by onCreate, onStart, onResume, onPause, onStop, onDestroy and onRestart', 'The Activity lifecycle: **states** and the **callbacks** between them.'),
  'rotate-rebuild': draw('rotateRebuild', 'A portrait phone, Activity #1, with typed text is crossed out as destroyed; after rotating, a new landscape Activity #2 shows an empty field', 'Rotation **destroys and recreates** the Activity.'),
  'process-death': draw('processDeath', 'Recents shows Chrome, Pocket Market and Camera; low memory sweeps Pocket Market into a bin; when the user returns, it is re-created', 'Android may **kill a background app** to free memory.'),

  // ── Module 7 · Navigation
  'backstack-mini': draw('backstack', 'A pile of screens: Home at the bottom, Item, and Edit on top; Back lifts Edit off so Item is visible', 'Screens pile up; **Back removes the top one**.'),
  'backstack': draw('backstack', 'From Home, Item, Edit: navigating to Item after save leaves Home, Item, Edit, Item with a stale Edit inside; popBackStack leaves Home, Item', 'After saving, **pop** back; don’t stack another copy.', { full: true }),
  'args-mini': draw('argsMini', 'The Home list with Rice selected sends id = 12 to the Item screen, which loads Rice (5 kg) from a Repository', '**Pass the ID**, load the item.'),
};
