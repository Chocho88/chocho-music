// records the KooK demo (third take: cook mode on screen by second 4, about 20 seconds in all): the live app, sample recipes placed in this browser's own storage, every /api call cut off
import { open, sleep, SITE } from './kit.en.mjs';
import { recorder, encode, sheet } from '../qa/rec.mjs';
import fs from 'node:fs';
import { verdict } from '../en/gate.mjs';
const S = '/private/tmp/claude-501/s/460360498088/scratchpad/';
const DIR = S + 'en/frames-kook', OUT = S + 'en/out-kook'; fs.mkdirSync(OUT, { recursive: true });
const DRY = process.argv.includes('--dry');
const DRAG2 = -Number(process.env.DRAG2 || 520);
const { browser, page: p, log } = await open();

await p.goto(SITE + '/', { waitUntil: 'networkidle2' }); await sleep(1500);
await p.waitForFunction(() => [...document.querySelectorAll('.lib-card img')].length === 8 && [...document.querySelectorAll('.lib-card img')].every(i => i.complete && i.naturalWidth > 0));

// a visible finger: follows the pointer, dips when it presses
await p.evaluate(() => {
  const o = document.createElement('div'), i = document.createElement('div');
  o.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;z-index:2147483647;will-change:transform';
  i.style.cssText = 'position:absolute;left:-17px;top:-17px;width:34px;height:34px;box-sizing:border-box;border-radius:50%;background:rgba(22,19,14,.2);border:2px solid rgba(255,253,248,.95);box-shadow:0 0 0 1.5px rgba(22,19,14,.5),0 3px 8px rgba(22,19,14,.18);transition:transform .12s ease-out,background .12s';
  o.appendChild(i); document.documentElement.appendChild(o);
  window.__tap = (x, y, down) => { o.style.transform = `translate(${x}px,${y}px)`; if (down != null) { i.style.transform = down ? 'scale(.72)' : 'scale(1)'; i.style.background = down ? 'rgba(22,19,14,.42)' : 'rgba(22,19,14,.2)'; } };
  addEventListener('mousemove', e => window.__tap(e.clientX, e.clientY), true);
  addEventListener('mousedown', e => window.__tap(e.clientX, e.clientY, true), true);
  addEventListener('mouseup', e => window.__tap(e.clientX, e.clientY, false), true);
});
let x = 300, y = 660; await p.mouse.move(x, y);
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const to = async (nx, ny, ms = 560) => { const sx = x, sy = y, a = Date.now(); for (;;) { const q = Math.min(1, (Date.now() - a) / ms), k = ease(q); await p.mouse.move(sx + (nx - sx) * k, sy + (ny - sy) * k); if (q >= 1) break; await sleep(8); } x = nx; y = ny; };
const mid = async (sel, n = 0) => p.evaluate((sel, n) => { const e = document.querySelectorAll(sel)[n]; if (!e) throw new Error('missing ' + sel); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.top, r.bottom]; }, sel, n);
const press = async () => { await sleep(130); await p.mouse.down(); await sleep(95); await p.mouse.up(); };
const tap = async (sel, { n = 0, ms = 560, dx = 0, dy = 0 } = {}) => {
  const [a, b] = await mid(sel, n); if (b < 0 || b > 720) throw new Error('off screen ' + sel + ' ' + b);
  // the press must land on the thing itself, not on something lying over it
  const hit = await p.evaluate((sel, n, x, y) => { const e = document.querySelectorAll(sel)[n], t = document.elementFromPoint(x, y); return !!t && (e === t || e.contains(t)); }, sel, n, a + dx, b + dy);
  if (!hit) throw new Error('covered ' + sel + ' at ' + Math.round(a + dx) + ',' + Math.round(b + dy));
  await to(a + dx, b + dy, ms); await press();
};
// a finger drag that really scrolls (touch events), with the dot riding along
const cdp = await p.createCDPSession();
const drag = async (dy, ms = 520) => {
  const sx = x, sy = y; await p.evaluate((x, y) => window.__tap(x, y, true), sx, sy);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sx, y: sy }] });
  const a = Date.now();
  for (;;) { const q = Math.min(1, (Date.now() - a) / ms), ny = sy + dy * ease(q); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: sx, y: ny }] }); await p.evaluate((x, y) => window.__tap(x, y), sx, ny); if (q >= 1) break; await sleep(10); }
  await sleep(60); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  y = sy + dy; await p.evaluate((x, y) => window.__tap(x, y, false), x, y); await p.mouse.move(x, y);
};
const shots = []; const snap = async n => { if (DRY) { await p.screenshot({ path: `shots/dry-${n}.jpg`, type: 'jpeg', quality: 80 }); shots.push(n); } };

const rec = await recorder(p, DIR); await rec.start();
// 1. the library and its dish photos, about a second
await to(292, 610, 250); rec.mark('library'); await sleep(650); await snap('1-library');
// 2. a recipe: a brief look at the page, then straight to cooking
await tap('.lib-card', { n: 2, ms: 400, dy: -20 }); rec.mark('recipe'); await sleep(950); await snap('2-recipe');
await tap('.rh2-start', { ms: 420 }); rec.mark('cook'); await sleep(1000); await snap('3-cook');
// 3. cook mode: tick an action, start the timer, next step
await tap('.step-act', { n: 0, ms: 460, dx: 150 }); await sleep(380);
await tap('.timer-play-btn', { ms: 480 }); rec.mark('timer'); await sleep(1900); await snap('3b-timer');
await tap('.cook2-nav-btn--primary', { ms: 460 }); rec.mark('step2'); await sleep(700); await snap('3c-step2');
// 4. the chef: panel opened, the "hey chef" switch turned on. Nothing is typed or sent.
await tap('[aria-label="Ask the chef"]', { ms: 500 }); rec.mark('chef'); await sleep(1150); await snap('4-chef');
await tap('.chef-wake', { ms: 500 }); rec.mark('wake'); await sleep(1150); await snap('4b-wake');
await tap('.chef-handle', { ms: 380, dx: -120 }); await sleep(300);
// 5. the last steps, then the finish. The pointer rests on share and does not press it.
await tap('.cook2-nav-btn--primary', { ms: 430 }); rec.mark('step3'); await sleep(800); await snap('5-step3');
await press(); rec.mark('step4'); await sleep(720); await snap('5b-step4');
await press(); rec.mark('done'); await sleep(1000); await snap('5c-done');
{ const [a, b] = await mid('.tk-iconbtn--primary'); await to(a + 6, b + 30, 560); } rec.mark('share'); await sleep(1100); await snap('5d-share');
const r = await rec.stop(); await verdict(p);
console.log(JSON.stringify(r)); console.log(JSON.stringify(log));
await browser.close();
if (!DRY) {
  encode(DIR, OUT + '/demo.mp4', 720, 1280, 21);
  const dur = sheet(OUT + '/demo.mp4', OUT + '/sheet.jpg', 8, 4, 360);
  console.log('duration', dur, 'bytes', fs.statSync(OUT + '/demo.mp4').size);
}
