// System screens drawn after Android's real UI, for claims where no freely licensed screenshot exists.
import { svg, rect, text, circle, c } from './kit.js';

/** A phone outline with a light screen; returns [parts, screen box]. */
const frame = (w = 260, h = 360, x = 20, y = 10) => [[
  rect(x, y, w, h, { fill: 'phone-body', r: 26 }),
  rect(x + 10, y + 10, w - 20, h - 20, { fill: 'phone-screen', r: 16 }),
  text(x + 26, y + 28, '12:30', { anchor: 'start', size: 11, weight: 600, fill: 'ink-2' }),
], { x: x + 10, y: y + 10, w: w - 20, h: h - 20 }];

export const logcatShot = () => {
  const lines = [
    ['D', 'Life', 'onCreate  saved=false', 'muted'],
    ['D', 'Life', 'onStart', 'muted'],
    ['D', 'Life', 'onResume', 'muted'],
    ['D', 'Life', 'onPause', 'muted'],
    ['E', 'AndroidRuntime', 'FATAL EXCEPTION: main', 'bad'],
    ['E', 'AndroidRuntime', 'java.lang.NullPointerException: Attempt to invoke virtual method', 'bad'],
    ['E', 'AndroidRuntime', "   'String.toUpperCase()' on a null object reference", 'bad'],
    ['E', 'AndroidRuntime', '   at com.pocketmarket.CustomerActivity.greeting(CustomerActivity.java:42)', 'bad'],
  ];
  return svg(640, 236, [
    rect(0, 0, 640, 236, { fill: 'code-bg', stroke: 'line', r: 10 }),
    rect(0, 0, 640, 30, { fill: 'bg-2', r: 10 }),
    text(14, 20, 'Logcat', { anchor: 'start', size: 13, weight: 600 }),
    text(80, 20, 'package:com.pocketmarket', { anchor: 'start', size: 12, fill: 'muted' }),
    ...lines.map(([lv, tag, msg, col], i) => `<text x="14" y="${54 + i * 23}" style="font-family:ui-monospace,Menlo,monospace;font-size:12px;fill:${c(col === 'muted' ? 'ink-2' : col)}">${lv}  ${tag.padEnd(15, ' ').replace(/ /g, ' ')} ${msg.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`),
  ]);
};

export const permissionShot = () => {
  const [f, s] = frame();
  const dx = s.x + 14, dy = s.y + 92, dw = s.w - 28;
  return svg(300, 380, [
    ...f,
    rect(s.x, s.y + 24, s.w, s.h - 24, { fill: 'ink', op: 0.35, r: 0 }),
    rect(dx, dy, dw, 196, { fill: 'surface', r: 18 }),
    circle(dx + dw / 2, dy + 24, 11, { fill: 'accent' }),
    text(dx + dw / 2, dy + 54, 'Allow Pocket Market to', { size: 13, weight: 600 }),
    text(dx + dw / 2, dy + 71, 'access this device’s', { size: 13, weight: 600 }),
    text(dx + dw / 2, dy + 88, 'approximate location?', { size: 13, weight: 600 }),
    rect(dx + 12, dy + 104, dw - 24, 26, { fill: 'phone-bar', r: 13 }),
    text(dx + dw / 2, dy + 121, 'While using the app', { size: 12, fill: 'accent', weight: 600 }),
    rect(dx + 12, dy + 134, dw - 24, 26, { fill: 'phone-bar', r: 13 }),
    text(dx + dw / 2, dy + 151, 'Only this time', { size: 12, fill: 'accent', weight: 600 }),
    rect(dx + 12, dy + 164, dw - 24, 26, { fill: 'phone-bar', r: 13 }),
    text(dx + dw / 2, dy + 181, 'Don’t allow', { size: 12, fill: 'accent', weight: 600 }),
  ]);
};

export const notificationShot = () => {
  const [f, s] = frame();
  const card = (y, title, body, app, hi) => [
    rect(s.x + 10, y, s.w - 20, 66, { fill: hi ? 'surface' : 'bg-2', stroke: hi ? 'accent' : 'none', r: 14 }),
    circle(s.x + 30, y + 20, 8, { fill: hi ? 'part-find' : 'muted' }),
    text(s.x + 44, y + 24, app, { anchor: 'start', size: 11, fill: 'muted' }),
    text(s.x + 22, y + 44, title, { anchor: 'start', size: 12, weight: 600 }),
    text(s.x + 22, y + 59, body, { anchor: 'start', size: 11, fill: 'ink-2' }),
  ];
  return svg(300, 380, [
    ...f,
    rect(s.x, s.y + 24, s.w, 44, { fill: 'bg-2', r: 0 }),
    text(s.x + 16, s.y + 52, 'Notifications', { anchor: 'start', size: 13, weight: 600 }),
    ...card(s.y + 80, 'Today’s prices are ready', 'Rice GH₵ 85 · Gari GH₵ 30 · …', 'Pocket Market · Price updates', true),
    ...card(s.y + 154, 'Battery 82%', 'Charging', 'System', false),
    ...card(s.y + 228, '2 new messages', 'Abena: Are you at Kejetia?', 'Messages', false),
  ]);
};

export const shareShot = () => {
  const [f, s] = frame();
  const apps = [['Messages', 'part-share'], ['WhatsApp', 'good'], ['Gmail', 'bad'], ['Bluetooth', 'accent'], ['Drive', 'part-listen'], ['Copy', 'muted']];
  const sy = s.y + 118;
  return svg(300, 380, [
    ...f,
    rect(s.x, s.y + 24, s.w, s.h - 24, { fill: 'ink', op: 0.3, r: 0 }),
    rect(s.x, sy, s.w, s.h - (sy - s.y), { fill: 'surface', r: 18 }),
    text(s.x + 18, sy + 28, 'Share price', { anchor: 'start', size: 13, weight: 600 }),
    rect(s.x + 16, sy + 40, s.w - 32, 34, { fill: 'bg-2', r: 8 }),
    text(s.x + 26, sy + 62, 'Rice is GH₵ 85 at Kejetia today', { anchor: 'start', size: 11, fill: 'ink-2' }),
    ...apps.flatMap(([name, col], i) => {
      const x = s.x + 38 + (i % 3) * ((s.w - 76) / 2), y = sy + 104 + Math.floor(i / 3) * 58;
      return [circle(x, y, 17, { fill: col }), text(x, y + 32, name, { size: 11, fill: 'ink-2' })];
    }),
  ]);
};
