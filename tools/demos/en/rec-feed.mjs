// records the feedings page demo ("הילד שלנו") from the sample-data copy, phone shaped
import { launch, sleep, recorder, encode, hand, sheet } from '../qa/rec.mjs';
import fs from 'node:fs';
import { tz9, watch, verdict } from './gate.mjs';
const S = '/private/tmp/claude-501/s/460360498088/scratchpad/';
const DIR = S + 'en/frames-feed', OUT = S + 'en/out-feed'; fs.mkdirSync(OUT, { recursive: true });
const b = await launch(); const p = await b.newPage();
// the recorder grabs layout pixels, so the phone layout (400 wide) is drawn 1.8 times larger on a 720 x 1280 window
await p.setViewport({ width: 720, height: 1280, deviceScaleFactor: 1 });
await p.evaluateOnNewDocument(() => { addEventListener('DOMContentLoaded', () => { document.body.style.zoom = '1.8'; }); });
await p.emulateTimezone(tz9());
await watch(p, '');
const errs = []; p.on('pageerror', e => errs.push(String(e.message).slice(0, 200))); p.on('response', r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url().slice(-50)); });
await p.goto('http://127.0.0.1:4573/feedings/index.html', { waitUntil: 'networkidle2' });
await sleep(1200);
const h = hand(p); await p.mouse.move(540, 1000);
const wheel = async (dy, n = 14) => { for (let i = 0; i < n; i++) { await p.mouse.wheel({ deltaY: dy / n }); await sleep(28); } };
const rec = await recorder(p, DIR); await rec.start();
await h.to(450, 850, 400); rec.mark('now'); await sleep(1700);
// 1. start a feeding on the side the page suggests
await h.click('#feed-idle .btn.hot', 700); rec.mark('start'); await sleep(3300);
// 2. switch side, then finish
await h.click('#live-switch', 600); rec.mark('switch'); await sleep(2600);
await h.click('#live-end', 600); rec.mark('end'); await sleep(2300);
// 3. a diaper in one sheet
await h.click('.tile[data-open="pee"]', 700); rec.mark('diaper'); await sleep(900);
await h.click('#g-kind .chip[data-val="poop"]', 550); await sleep(550);
await h.click('#g-size .chip[data-val="Normal"]', 500); await sleep(400);
await h.click('#g-color .chip[data-val="Yellow"]', 500); await sleep(500);
await h.click('#sh-save', 600); await sleep(1900);
// 4. the day at a glance, then the log
await h.to(360, 940, 400); rec.mark('day'); await wheel(920, 18); await sleep(1800);
await h.click('[data-fold="log"]', 700); rec.mark('log'); await sleep(700); if (await p.$eval('#log', e => e.hidden)) throw new Error('the log did not open'); await wheel(540); await sleep(2000);
const r = await rec.stop(); await verdict(p);
console.log(JSON.stringify(r), errs);
await b.close();
encode(DIR, OUT + '/demo.mp4', 720, 1280, 20);
const dur = sheet(OUT + '/demo.mp4', OUT + '/sheet.jpg', 8, 8, 300);
console.log('duration', dur, 'bytes', fs.statSync(OUT + '/demo.mp4').size);
