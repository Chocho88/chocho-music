// steady text, swipe in the photo viewer, the home page behind Safari's bar: node touch.mjs <address> [folder for pictures]
import p from 'puppeteer-core';
const U = process.argv[2] || 'http://localhost:4181/', OUT = process.argv[3] || '', sleep = ms => new Promise(r => setTimeout(r, ms)); let n = 0, ok = 0; const bad = [];
const T = (m, v, x = '') => { n++; ok += !!v; console.log(v ? 'PASS' : 'FAIL', m, v ? '' : JSON.stringify(x)) };
const b = await p.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
async function page(o = {}) {
  const c = await b.createBrowserContext(), g = await c.newPage(); await g.setViewport(o.desk ? { width: 1440, height: 900 } : { width: 390, height: o.h || 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await g.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]); await g.evaluateOnNewDocument((l, bar) => { localStorage.setItem('lang', l); if (bar) Object.defineProperty(window, 'innerHeight', { get: () => document.documentElement.clientHeight - bar }) }, o.l || 'he', o.bar || 0); g.on('pageerror', e => bad.push(e.message)); return g;
}
const shot = (g, f) => OUT ? g.screenshot({ path: `${OUT}/${f}.png` }) : null;
// 1. which line every word stands on, watched for six seconds while a beat plays
const watch = g => g.evaluate(async () => {
  const W = [...document.querySelectorAll('.sheet .lv .wd, #rev .lv .wd')].filter(w => w.offsetWidth), key = () => W.map(w => { const r = w.closest('.lv').getBoundingClientRect(), q = w.getBoundingClientRect(); return Math.round((q.top - r.top) / 8) }).join(); const t = performance.now(); let k = key(), jumps = 0, wide = 0, frames = 0;
  while (performance.now() - t < 6000) { await new Promise(r => requestAnimationFrame(r)); const x = key(); if (x !== k) { jumps++; k = x } frames++; wide = Math.max(wide, ...[...document.querySelectorAll('.row1')].slice(0, 60).map(l => { const z = l.lastElementChild.getBoundingClientRect(), y = l.firstElementChild.getBoundingClientRect(); return Math.max(z.right, y.right) - innerWidth })) }
  return { words: W.length, jumps, frames, wide: Math.round(wide) }
});
for (const l of ['he', 'en']) for (const desk of [false, true]) {
  const g = await page({ l, desk }), tag = `${desk ? 'computer' : 'phone'} ${l}`;
  await g.goto(U + 'music/', { waitUntil: 'networkidle2' }); await sleep(900); await (await g.$$('.li[data-beat]'))[1].click(); await sleep(1500);
  for (const to of ['about', 'built', 'projects']) { await g.evaluate(u => { history.pushState({}, '', u); dispatchEvent(new PopStateEvent('popstate', { state: {} })) }, new URL(U + to + '/').pathname); await sleep(2600); const playing = await g.evaluate(() => document.querySelector('#plPlay').getAttribute('aria-label')); const w = await watch(g); T(`${tag} ${to}: no word changes lines (${w.words} words)`, w.words > 5 && !w.jumps && w.wide <= 0, { ...w, playing }); await shot(g, `steady-${to}-${desk ? 'd' : 'p'}-${l}`) }
  await g.evaluate(u => { history.pushState({}, '', u); dispatchEvent(new PopStateEvent('popstate', { state: {} })) }, new URL(U).pathname); await sleep(1500); for (const k of [4, 0]) { const a = (await g.$$('.ix'))[k]; if (desk) await a.hover(); else await a.tap(); await sleep(2200); const w = await watch(g); T(`${tag} home, ${k ? 'about' : 'player'}: no word changes lines (${w.words} words)`, w.words > 5 && !w.jumps && w.wide <= 0, w); await shot(g, `steady-home${k}-${desk ? 'd' : 'p'}-${l}`) }
  await g.goto(U + 'about/', { waitUntil: 'networkidle2' }); const L = await g.evaluate(() => [...document.querySelectorAll('.links a')].some(a => /tiktok\.com\/@chochoolmer/.test(a.href))); T(tag + ': TikTok is there', L); await g.browserContext().close();
}
// 1b. a finger moving over the words of About, with the beat playing: the letters under it swell the most
for (const l of ['he', 'en']) {
  const g = await page({ l }); await g.goto(U + 'music/', { waitUntil: 'networkidle2' }); await sleep(900); await (await g.$$('.li[data-beat]'))[1].click(); await sleep(1200); await g.evaluate(u => { history.pushState({}, '', u); dispatchEvent(new PopStateEvent('popstate', { state: {} })) }, new URL(U + 'about/').pathname); await sleep(2600);
  const look = watch(g); const t0 = Date.now(); let k = 0; while (Date.now() - t0 < 5600) { const y = 480 + (k % 5) * 45, t = await g.touchscreen.touchStart(40, y); for (let x = 40; x < 360; x += 16) { await t.move(x, y + (x % 32 ? 1 : 0)); await sleep(12) } await t.end(); k++ }
  const w = await look; T(`phone ${l} about, a finger on the text: no word changes lines, nothing past the edge`, !w.jumps && w.wide <= 0, w); await shot(g, `finger-${l}`); await g.browserContext().close();
}
// 2. the filter words do not push each other
{ const g = await page({ l: 'en' }); await g.goto(U + 'photos/', { waitUntil: 'networkidle2' }); await sleep(900); const pos = () => g.evaluate(() => [...document.querySelectorAll('.tg')].map(t => Math.round(t.getBoundingClientRect().left)).join()); const a = await pos(); await g.evaluate(() => document.querySelectorAll('.tg')[2].click()); await sleep(700); T('a chosen filter does not move the others', a === await pos()); await g.browserContext().close() }
// 3. swipe
{
  const g = await page({ l: 'he' }); await g.goto(U + 'photos/', { waitUntil: 'networkidle2' }); await sleep(1200);
  const tap = await g.evaluate(() => { const i = [...document.querySelectorAll('#pgrid button')].find(x => x.getBoundingClientRect().top > 420); i.dataset.me = 1; const r = i.getBoundingClientRect(); return [r.x + r.width / 2, r.y + 30] }); await g.touchscreen.tap(...tap); await sleep(1500);
  const st = () => g.evaluate(() => { const l = document.querySelector('.lb'); if (!l) return null; const m = l.querySelector('img[aria-hidden=false]'), r = m.getBoundingClientRect(); return { src: m.src.split('/').pop(), full: /\/p\/|photos\/img\/(?!thumb)/.test(m.src), x: Math.round(r.left + r.width / 2 - innerWidth / 2), y: Math.round(r.top + r.height / 2 - innerHeight / 2), w: Math.round(r.width), behind: document.querySelector('#sheet').inert, label: l.getAttribute('aria-label') } });
  const s0 = await st(); T('a photo opens whole, in the middle, full quality', s0 && s0.full && Math.abs(s0.x) < 2 && s0.w <= 390 && s0.behind && s0.label, s0); await shot(g, 'swipe-0');
  const drag = async (x0, y0, x1, y1, ms, hold) => { const t = await g.touchscreen.touchStart(x0, y0), k = Math.max(3, Math.round(ms / 16)); for (let i = 1; i <= k; i++) { await t.move(x0 + (x1 - x0) * i / k, y0 + (y1 - y0) * i / k); await sleep(14) } if (hold) { await sleep(140); if (hold !== 1) await shot(g, hold) } return t };
  let t = await drag(320, 400, 180, 400, 300, 'swipe-1'); const mid = await st(); T('the photo follows the finger', Math.abs(mid.x + 133) < 12, mid); await t.end(); await sleep(900); const s1 = await st(); T('let go past a third: the next photo, settled', s1.src !== s0.src && Math.abs(s1.x) < 2, s1);
  t = await drag(300, 400, 250, 400, 260, 1); await t.end(); await sleep(900); T('a small drag comes back', (await st()).src === s1.src);
  t = await drag(250, 400, 190, 400, 48); await t.end(); await sleep(900); const s2 = await st(); T('a quick flick is enough', s2.src !== s1.src && Math.abs(s2.x) < 2, s2);
  t = await drag(120, 400, 300, 400, 160); await t.end(); await sleep(900); T('the other way goes back', (await st()).src === s1.src);
  for (let i = 0; i < 4; i++) { t = await drag(330, 400, 90, 400, 60); await t.end(); await sleep(90) } await sleep(1000); const s3 = await st(); T('four quick swipes in a row: settled on a photo', s3 && Math.abs(s3.x) < 2 && s3.src !== s1.src, s3);
  t = await drag(200, 380, 200, 430, 200, 1); await t.end(); await sleep(700); T('a small pull down comes back', !!(await st()));
  t = await drag(200, 300, 200, 560, 220); await t.end(); await sleep(800); const gone = await g.evaluate(() => ({ lb: !!document.querySelector('.lb'), path: location.pathname, inert: document.querySelector('#sheet').inert })); T('pulled down: closed, back on the photos page', !gone.lb && /photos/.test(gone.path) && !gone.inert, gone);
  await g.touchscreen.tap(...tap); await sleep(900); T('arrows are gone on a phone', await g.evaluate(() => getComputedStyle(document.querySelector('.lb .nx')).display === 'none')); await g.evaluate(() => history.back()); await sleep(700); T('the back button closes only the photo', await g.evaluate(() => !document.querySelector('.lb') && /photos/.test(location.pathname))); await g.browserContext().close();
  const d = await page({ desk: 1, l: 'en' }); await d.goto(U + 'photos/', { waitUntil: 'networkidle2' }); await sleep(900); await (await d.$$('#pgrid button'))[3].click(); await sleep(900); const q = () => d.evaluate(() => document.querySelector('.lb img[aria-hidden=false]').src); const q0 = await q(); await d.keyboard.press('ArrowRight'); await sleep(500); const q1 = await q(); await d.click('.lb .pv'); await sleep(500); T('computer: arrow keys and arrows work', q1 !== q0 && await q() === q0); await shot(d, 'viewer-desk'); await d.keyboard.press('Tab'); await d.keyboard.press('Tab'); await d.keyboard.press('Tab'); await d.keyboard.press('Tab'); T('computer: Tab stays inside the photo', await d.evaluate(() => !document.activeElement || document.activeElement === document.body || !!document.activeElement.closest('.lb'))); await d.browserContext().close();
}
// 4. home, with a browser bar of 90 px over the bottom of the glass (played: the page is told the window is 90 px shorter)
{
  const g = await page({ bar: 90 }); await g.goto(U, { waitUntil: 'networkidle2' }); await sleep(900); if (OUT) await g.screenshot({ path: `${OUT}/home-bar.png` });
  const r = await g.evaluate(() => ({ glass: document.documentElement.clientHeight, canvas: document.querySelector('#stage').clientHeight, told: innerHeight })); T('home: the stage reaches the very bottom of the glass, behind the bar (look at home-bar.png too)', r.canvas === r.glass && r.told < r.glass, r); await g.browserContext().close();
}
console.log(`${ok} of ${n} passed; errors: ${bad.join(' | ') || 'none'}`); await b.close();
