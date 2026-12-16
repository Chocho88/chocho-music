// records the "a name for the baby" demo from the copy with an invented family name and shortlist
import { launch, sleep, recorder, encode, hand, sheet } from '../qa/rec.mjs';
import fs from 'node:fs';
import { tz9, watch, verdict } from './gate.mjs';
const S = '/private/tmp/claude-501/s/460360498088/scratchpad/';
const DIR = S + 'en/frames-name', OUT = S + 'en/out-name'; fs.mkdirSync(OUT, { recursive: true });
const W = 1280, H = 800;
const b = await launch(); const p = await b.newPage();
await p.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
await watch(p, '.he, #name');
const errs = []; p.on('pageerror', e => errs.push(String(e.message).slice(0, 200))); p.on('response', r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url().slice(-50)); });
await p.goto('http://127.0.0.1:4573/baby-name/index.html', { waitUntil: 'networkidle2' });
await sleep(1200);
const h = hand(p); await p.mouse.move(520, 560);
const rec = await recorder(p, DIR); await rec.start();
await h.to(600, 470, 500); rec.mark('list'); await sleep(1700);
// 1. type a name: the full name is there while you type
await h.click('#name', 750); rec.mark('type'); await sleep(350);
await p.keyboard.type('יונתן', { delay: 210 }); await sleep(1500);
await h.click('#f .btn', 600); await sleep(1400);
// 2. choose the english spelling
await h.click('.row:nth-child(1) [data-a="pick"][data-i="1"]', 750); rec.mark('spell'); await sleep(1700);
// 3. favorites
await h.click('.row:nth-child(1) .heart', 700); rec.mark('fav'); await sleep(700);
await h.click('.row:nth-child(4) .heart', 650); await sleep(900);
// 4. what a name means
await h.click('.row:nth-child(2) .ib', 800); rec.mark('info'); await sleep(3200);
// 5. only the favorites
await h.click('[data-f="fav"]', 800); rec.mark('only'); await sleep(900); await h.to(640, 520, 600); await sleep(1500);
const r = await rec.stop(); await verdict(p);
console.log(JSON.stringify(r), errs);
await b.close();
encode(DIR, OUT + '/demo.mp4', W, H, 20);
const dur = sheet(OUT + '/demo.mp4', OUT + '/sheet.jpg', 8, 4, 480);
console.log('duration', dur, 'bytes', fs.statSync(OUT + '/demo.mp4').size);
