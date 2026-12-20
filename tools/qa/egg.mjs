// the new parts: node egg.mjs <address>
import p from 'puppeteer-core';
const U = process.argv[2] || 'http://localhost:4181/', sl = ms => new Promise(r => setTimeout(r, ms)); let n = 0, ok = 0; const bad = [];
const T = (m, v, x = '') => { n++; ok += !!v; console.log(v ? 'PASS' : 'FAIL', m, v ? '' : JSON.stringify(x)) };
const b = await p.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
let last = null; const mk = async (w, h, l, m) => { if (last) await last.close(); const c = last = await b.createBrowserContext(), g = await c.newPage(); g.on('pageerror', e => bad.push(e.message)); await g.setViewport({ width: w, height: h, isMobile: !!m, hasTouch: !!m }); await g.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]); await g.evaluateOnNewDocument(l => { localStorage.setItem('lang', l); localStorage.setItem('hint2', 1) }, l); return g };
// About, computer
let g = await mk(1440, 900, 'en'); await g.goto(U + 'about/', { waitUntil: 'networkidle2' }); await sl(1500); await g.evaluate(async () => { const s = document.querySelector('#sheet'); for (let y = 0; y < s.scrollHeight; y += 200) { s.scrollTo(0, y); await new Promise(r => setTimeout(r, 100)) } s.scrollTo(0, 0) }); await g.mouse.move(5, 5); await sl(2000);
let r = await g.evaluate(() => [...document.querySelectorAll('.about .dd')].map(d => ({ hov: d.classList.contains('hov'), op: +getComputedStyle(d.querySelector('path')).opacity })));
T('About at rest: 3 drawings show, 5 wait', r.length === 8 && r.filter(x => !x.hov && x.op > .5).length === 3 && r.filter(x => x.hov && x.op < .1).length === 5, r);
const hovP = await g.evaluate(() => { const d = document.querySelector('.about .dd.hov'); const p = d.closest('.ap').getBoundingClientRect(); d.closest('.ap').scrollIntoView({ block: 'center' }); return 1 }); await sl(400);
const box = await g.evaluate(() => { const q = document.querySelector('.about .dd.hov').closest('.ap').getBoundingClientRect(); return [q.left + 30, q.top + q.height / 2] }); await g.mouse.move(box[0], box[1], { steps: 5 }); await sl(1600);
T('the hand on a paragraph draws its drawing', await g.evaluate(() => +getComputedStyle(document.querySelector('.about .dd.hov').querySelector('path')).opacity) > .5);
await g.mouse.move(5, 5); await sl(1500); T('the hand leaves: it goes away again', await g.evaluate(() => +getComputedStyle(document.querySelector('.about .dd.hov').querySelector('path')).opacity) < .2);
// kickflip
await g.evaluate(() => document.querySelector('.about .dd.toy:not(.hov)').scrollIntoView({ block: 'center' })); await sl(300);
const sk = await g.evaluate(() => { const ds = [...document.querySelectorAll('.about .dd')]; return ds.findIndex(d => d.querySelector('svg').getAttribute('viewBox').startsWith('0 0 74')) }); 
const ys = async () => g.evaluate(i => { const p = document.querySelectorAll('.about .dd')[i].querySelector('path').getAttribute('d'); const n = [...p.matchAll(/[ML]([\d.-]+) ([\d.-]+)/g)].map(m => +m[2]); return [Math.min(...n), Math.max(...n)] }, sk);
await g.evaluate(i => document.querySelectorAll('.about .dd')[i].scrollIntoView({ block: 'center' }), sk); await sl(400);
const c = await g.evaluate(i => { const q = document.querySelectorAll('.about .dd')[i].getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2] }, sk); await g.mouse.click(c[0], c[1]); const seen = []; for (let k = 0; k < 9; k++) { seen.push(await ys()); await sl(90) }
T('a click on the skateboard: a kickflip (the wheels go over the top)', seen.some(([lo, hi]) => hi - lo < 14), seen);
// float
const fi = await g.evaluate(() => [...document.querySelectorAll('.about .dd.toy')].findIndex(d => !d.classList.contains('hov') && !d.querySelector('svg').getAttribute('viewBox').startsWith('0 0 74')));
await g.evaluate(() => { const d = [...document.querySelectorAll('.about .dd.toy')].find(d => !d.classList.contains('hov') && !d.querySelector('svg').getAttribute('viewBox').startsWith('0 0 74')); d.scrollIntoView({ block: 'center' }) }); await sl(300);
const fc = await g.evaluate(() => { const d = [...document.querySelectorAll('.about .dd.toy')].find(d => !d.classList.contains('hov') && !d.querySelector('svg').getAttribute('viewBox').startsWith('0 0 74')); const q = d.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2] });
await g.mouse.click(fc[0], fc[1]); await sl(2500); const fl = await g.evaluate(() => { const f = document.querySelector('.dd-fly'); if (!f) return null; const q = f.getBoundingClientRect(); return { x: q.left, y: q.top, w: q.width, gone: !!document.querySelector('.dd.gone'), d: f.querySelector('path').getAttribute('d').length } });
await sl(800); const fl2 = await g.evaluate(() => { const q = document.querySelector('.dd-fly').getBoundingClientRect(); return { x: q.left, y: q.top } });
T('a click on the logo drawing: it leaves the text, grows and drifts', fl && fl.gone && fl.d > 50 && fl.w > 60 && Math.hypot(fl.x - fl2.x, fl.y - fl2.y) > 5, { fl, fl2 });
await g.screenshot({ path: '../n1/fly.png' });
await g.evaluate(() => document.querySelector('.dd-fly').click()); await sl(1300); T('a touch on it sends it home', await g.evaluate(() => !document.querySelector('.dd-fly') && !document.querySelector('.dd.gone')));
const lh = await g.evaluate(() => [...new Set([...document.querySelectorAll('.about .row1')].map(x => x.offsetHeight))]); T('no line changed height', lh.length === 1, lh);
// About, phone: the waiting drawings come in the middle of the screen
g = await mk(390, 844, 'he', 1); await g.goto(U + 'about/', { waitUntil: 'networkidle2' }); await sl(1500);
const mid = []; for (let y = 0; y < 2400; y += 300) { await g.evaluate(y => document.querySelector('#sheet').scrollTo(0, y), y); await sl(700); mid.push(await g.evaluate(() => [...document.querySelectorAll('.about .dd.hov')].filter(d => +getComputedStyle(d.querySelector('path')).opacity > .5).length)) }
T('phone: while scrolling, the waiting drawings show one or two at a time', Math.max(...mid) >= 1 && Math.max(...mid) <= 3, mid);
await g.screenshot({ path: '../n1/ab-mid.png' });
// player: bursts, corner, seam
g = await mk(1440, 900, 'he'); await g.goto(U + 'player/why/', { waitUntil: 'domcontentloaded' }); await sl(4500);
r = await g.evaluate(() => { const b = window.__chocho; return b ? 1 : 0 }); 
const PH = 900 - 116; await g.mouse.move(1440 * .8, PH * .5, { steps: 6 }); await sl(1500);
await g.mouse.move(1440 * .95, PH * .06, { steps: 6 }); await sl(400);
const cornerTags = new Set(); let lbl = ''; for (let k = 0; k < 16; k++) { const s = await g.evaluate(() => ({ t: window.__chocho ? window.__chocho.XY.phShown : '', l: document.querySelector('#hr').textContent })); cornerTags.add(s.t); lbl = s.l; await sl(60) }
T('top right corner: 1/32, the photos fly by', lbl === '1/32' && cornerTags.size >= 6, { lbl, n: cornerTags.size });
await g.screenshot({ path: '../n1/corner.png' });
await g.mouse.move(1440 * .5, PH * .5, { steps: 8 }); await sl(300); const ops = []; for (let k = 0; k < 24; k++) { ops.push(await g.evaluate(() => [document.querySelector('#xph').style.opacity, document.querySelector('#xan').style.opacity, document.querySelector('#hr').textContent].join('/'))); await sl(110) }
T('the seam: a photo, then its anime twin, beat after beat', ops.some(o => o.startsWith('1/0/♥')) && ops.some(o => o.startsWith('0/1/♥')), ops);
await g.screenshot({ path: '../n1/seam.png' });
await g.mouse.move(1440 * .75, PH * .5, { steps: 8 }); await sl(1200); T('away from the seam: photos as before', await g.evaluate(() => document.querySelector('#xph').style.opacity === '1' && document.querySelector('#hr').textContent === '1/4'));
await g.mouse.move(1440 * .75, PH * .1, { steps: 6 }); await sl(400); const ft = new Set(); for (let k = 0; k < 20; k++) { ft.add(await g.evaluate(() => window.__chocho.XY.phShown)); await sl(70) } T('1/16: a burst of photos near each other', ft.size >= 4, [...ft]);
console.log(`${ok} of ${n} passed; errors: ${[...new Set(bad)].join(' | ') || 'none'}`); await b.close();
