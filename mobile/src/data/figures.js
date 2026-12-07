// ─────────────────────────────────────────────────────────────
//  EVERY FIGURE in the course: real photos (credited) and drawings.
//  Lessons refer to these ids from course.js. Each caption says which
//  claim the picture proves. Photos live in assets/img/ and were fetched
//  with ~/.claude/skills/lesson/scripts/commons.mjs (free licences only).
//  Drawings are functions in src/figures/ (token colours only); their
//  registry entries live in figs-drawn-a.js (modules 1–7) and figs-drawn-b.js (8–14).
// ─────────────────────────────────────────────────────────────
import { DRAWN_A } from './figs-drawn-a.js';
import { DRAWN_B } from './figs-drawn-b.js';

const draw = (name, alt, caption, args) => ({ kind: 'svg', draw: name, alt, caption, ...(args ? { args } : {}) });
// System screens drawn after Android's real UI (no freely licensed screenshots exist on Commons).
export const SCREENS = {
  'logcat': draw('logcatShot', 'Logcat lines: lifecycle logs, then a red FATAL EXCEPTION with a NullPointerException and a stack trace', 'Drawn after Android Studio’s **Logcat**: your log lines, and a crash with the exact line that caused it.'),
  'permission-dialog': draw('permissionShot', 'A phone showing the system dialog: Allow Pocket Market to access this device’s approximate location? While using the app / Only this time / Don’t allow', 'Drawn after Android’s **runtime permission** dialog. The user can say yes, yes once, or no.'),
  'notification-shade': draw('notificationShot', 'A phone with the notification shade pulled down showing a Pocket Market notification: Today’s prices are ready', 'Drawn after Android’s **notification shade**: each notification belongs to a channel the user controls.'),
  'share-sheet': draw('shareShot', 'A phone showing the Android share sheet with app icons: Messages, WhatsApp, Gmail, Bluetooth', 'Drawn after Android’s **share sheet**: an implicit intent lets the user choose which app does the job.'),
};

const commons = (file) => `https://commons.wikimedia.org/wiki/File:${file}`;
const photo = (src, alt, caption, by, license, file, extra = {}) => ({ kind: 'photo', src: `assets/img/${src}`, alt, caption, credit: { by, license, url: commons(file) }, ...extra });

export const PHOTOS = {
  // ── 1 · APK
  'repair-stall': photo('repair-stall.jpg', 'A small phone accessories and repair stall with screen protectors hung on the wall and a seller at the counter', 'Phone stalls like this one are where many people in Ghana get apps: often as an **APK file** shared from another phone.', 'Michael Kalimukwa', 'CC BY-SA 4.0', 'Phone_Repair_%26_Accessories_Stall.jpg'),
  'android-phones': photo('android-phones.jpg', 'Four smartphones in a row on a laptop: a Samsung Android phone, a BlackBerry, a Windows Phone and an iPhone', 'Around 2011 there were many phone platforms. **Android** (left) is the one that took over, and the one this course builds for.', 'Carlos Varela', 'CC BY 2.0', 'Various_smartphones_-_Android,_Blackberry,_Windows_Phone,_and_iOS.jpg'),
  'android-studio': photo('android-studio.png', 'Android Studio with Kotlin code on the left, the Layout Inspector showing a phone screen on the right, and a problems panel below', 'Android Studio: the code, a live view of the app’s screen, and the tools that build the APK.', 'Google LLC', 'CC BY 2.5', 'Android_Studio_Giraffe_(2022.3.1)_screenshot.png', { fit: 'contain' }),
  // ── 3 · Screens
  'phone-and-tablet': photo('phone-and-tablet.jpg', 'A small blue phone lying below a much larger black tablet', 'The same app must fit both of these screens, and everything in between.', 'Cookie Nguyen', 'CC BY-SA 4.0', 'A_comparison_between_a_smartphone_and_a_tablet-PC.jpg'),
  // ── 4 · Lists
  'price-board': photo('price-board.jpg', 'A chalkboard menu with a few dishes and their prices', 'A board has room for only a few lines. To show something new, you **rub one out and rewrite it**, which is how a list reuses its rows.', 'Tim Sheerman-Chase', 'CC BY 2.0', 'Menu_Board_at_the_Hibernian_Hotel,_Mallow.jpg', { fit: 'contain' }),
  // ── 5 · State
  'scoreboard': photo('scoreboard.jpg', 'A cricket scoreboard with hand-flipped number cards reading TARGET 254', 'A hand-flipped board shows the score only when **someone flips the cards**. Knowing the new score isn’t enough.', 'Acabashi', 'CC BY-SA 4.0', 'Highgate_Cricket_Club_manual_scoreboard_detail_at_Crouch_End,_London_1.jpg'),
  // ── 6 · Lifecycle
  'phone-landscape': photo('phone-landscape.jpg', 'A phone lying sideways with its menu redrawn in landscape', 'Turn a phone sideways and the screen changes shape. On Android, that **rebuilds the Activity**.', 'Acdx', 'CC BY-SA 3.0', 'Nokia_N95_landscape.jpg'),
  // ── 7 · Navigation
  'trotro': photo('trotro.jpg', 'Trotro minibuses parked at a station in Accra with people walking past', 'A trotro journey is a list of stops you could go back through, in reverse order, like a **back stack**.', 'Lisa Coulaud', 'CC BY-SA 4.0', 'Gare_routi%C3%A8re_de_minibus_Tro_Tro_(Accra).jpg'),
  // ── 8 · ViewModel
  'kitchen': photo('kitchen.jpg', 'Two cooks at a restaurant kitchen pass with stacks of plates', 'In a kitchen, waiters, cooks and the storeroom each have **one job**. If a waiter changes shift, the cooking carries on.', 'MarkBuckawicki', 'CC0', 'Restaurant_Kitchen_expo_station.jpg'),
  // ── 9 · Storage
  'ledger-book': photo('ledger-book.jpg', 'An open handwritten account book with dated entries and a column of amounts', 'A record book lasts after its writer forgets. Saving to **disk** is the app’s record book.', 'John Carlin (The Met)', 'CC0', 'Account_Book_Ledger_MET_DP214203.jpg'),
  // ── 10 · Threads
  'queue-counter': photo('queue-counter.jpg', 'A single information window at a railway station with a woman waiting at it', 'One window, one person served at a time. The **main thread** is a single counter like this.', 'philip.mallis', 'CC BY-SA 2.0', 'People_queuing_at_the_single_information_window_at_Bandar_Tasik_Selatan_(BTS)_Railway_Station_in_Kuala_Lumpur,_Malaysia.jpg'),
  'anr-dialog': photo('anr-dialog.jpg', 'An Android Wear smartwatch showing the message: Android Wear isn’t responding. Do you want to close it? with Wait and OK buttons', 'The real **“isn’t responding”** dialog, here on an Android watch. Phones show the same message with Close app and Wait.', 'Xiaoan888', 'CC0', 'Android_Wear_Isn%27t_Responding.jpg'),
  // ── 11 · Network
  'cell-tower': photo('cell-tower.jpg', 'A tall mobile network mast with antenna panels against a blue sky', 'Every network request travels through a mast like this. Far from one, requests get **slow or fail**.', 'TapticInfo', 'CC BY-SA 4.0', '5G_Cell_Tower_in_Johannesburg.jpg', { fit: 'contain' }),
  // ── 12 · Sensors
  'spirit-level': photo('spirit-level.jpg', 'A small bubble spirit level with the bubble centred', 'A spirit level feels which way is down. A phone’s **accelerometer** does the same along three axes.', 'Ka23 13', 'CC BY-SA 4.0', 'Spirit_level_20200524.jpg'),
  // ── 13 · Background
  'phone-charging': photo('phone-charging.jpg', 'An Android phone plugged into a power bank with a red cable', 'Charging, on Wi-Fi, screen off: the best time for an app’s **background work**.', 'OnionBulb', 'CC BY-SA 4.0', 'XiaomiMiNote2charging20210904183242.jpg'),
  // ── 14 · Release
  'wax-seal': photo('wax-seal.jpg', 'A red wax seal impression in a frame above the printed stamp it came from', 'A seal proves who sent something and that nobody opened it. An APK **signature** does the same.', 'Eden Aviv', 'CC0', 'Original_seal_for_the_Haynes_Flute_Co.jpg', { fit: 'contain' }),
};

export const FIGURES = { ...PHOTOS, ...SCREENS, ...DRAWN_A, ...DRAWN_B };
