// records the Dich & Boch dashboard demo from the sample-data copy
import { launch, sleep, recorder, encode, hand, sheet } from '../qa/rec.mjs';
import fs from 'node:fs';
import { tz9, watch, verdict } from './gate.mjs';
const S = '/private/tmp/claude-501/s/460360498088/scratchpad/';
const DIR = S + 'en/frames-dich', OUT = S + 'en/out-dich'; fs.mkdirSync(OUT, { recursive: true });
const W = 1280, H = 800;
const b = await launch(); const p = await b.newPage();
await p.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
await p.emulateTimezone(tz9());
await watch(p, '');
const errs = []; p.on('pageerror', e => errs.push(String(e.message).slice(0, 200))); p.on('response', r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url().slice(-50)); });
await p.goto('http://127.0.0.1:4573/dich-boch/index.html', { waitUntil: 'networkidle2' });
await sleep(1200);
const h = hand(p); await p.mouse.move(980, 520);
const rec = await recorder(p, DIR); await rec.start();
await h.to(900, 470, 400); rec.mark('board'); await sleep(900);
// 1. write a line
await h.click('[data-new] input', 700); rec.mark('write'); await sleep(250);
await p.keyboard.type('a night light for the baby\'s room, warm light', { delay: 44 }); await sleep(350);
await h.click('[data-new] button.send', 450); rec.mark('filed');
await p.waitForFunction(() => document.querySelector('#toast.on') && /Added/.test(document.querySelector('#toast').textContent), { timeout: 8000 });
await sleep(1300);
// 2. ask for a round
await h.click('.runbtn', 700); rec.mark('round');
await p.waitForFunction(() => [...document.querySelectorAll('.card .name')].some(n => n.textContent.includes('Night light')), { timeout: 12000 });
await sleep(700);
const card = 'article.card:has(button.name[data-id="new1"])';
await h.toEl(card + ' .pic', 700); await sleep(900);
// 3. open and swipe
await page_click(card + ' .pic'); rec.mark('swipe');
await p.waitForSelector('#sheet.on .sw:not(.back)'); await sleep(1000);
for (const dx of [190, -190, 190]) { await h.toEl('#sheet .sw:not(.back) img', 420); await sleep(220); await h.drag(dx, 460); await sleep(720); }
// 4. pick one
rec.mark('pick'); for (let i = 0; i < 6; i++) { await p.mouse.wheel({ deltaY: 60 }); await sleep(45); } await sleep(450);
await h.click('#s-opts .opt', 600); await sleep(1100);
await h.clickAt(1175, 430, 600); await sleep(700);
await h.click('.card .st[data-id="new1"]', 700); await sleep(700);
await h.click('#pop [data-s="ordered"]', 500); await sleep(1000);
// 5. the list itself
await h.click('#nav a[href="#baby"]', 700); rec.mark('list'); await sleep(1400); await h.to(760, 560, 700); await sleep(1300);
const r = await rec.stop(); await verdict(p);
console.log(JSON.stringify(r), errs);
await b.close();
encode(DIR, OUT + '/demo.mp4', W, H, 23);
const dur = sheet(OUT + '/demo.mp4', OUT + '/sheet.jpg');
console.log('duration', dur, 'bytes', fs.statSync(OUT + '/demo.mp4').size);
async function page_click(sel) { await sleep(160); await p.mouse.down(); await sleep(90); await p.mouse.up(); }
