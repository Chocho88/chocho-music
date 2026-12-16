// the unlisted family page: node adam.mjs <address of the page> [folder for pictures]
import p from 'puppeteer-core';
const U = process.argv[2] || 'http://localhost:4181/adam812/', OUT = process.argv[3] || '', sleep = ms => new Promise(r => setTimeout(r, ms)); let n = 0, ok = 0;
const T = (m, v, x = '') => { n++; ok += !!v; console.log(v ? 'PASS' : 'FAIL', m, v ? '' : x) };
const b = await p.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--mute-audio'] });
const bad = [];
for (const [name, w, h, m] of [['desk', 1440, 900, false], ['phone', 390, 844, true]]) {
  const c = await b.createBrowserContext(), g = await c.newPage(); await g.setViewport({ width: w, height: h, deviceScaleFactor: m ? 2 : 1, isMobile: m, hasTouch: m });
  g.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()) }); g.on('pageerror', e => bad.push(e.message)); g.on('console', e => e.type() === 'error' && bad.push(e.text()));
  await g.goto(U, { waitUntil: 'networkidle2' }); await sleep(800);
  T(name + ': hidden from search engines', await g.$eval('meta[name=robots]', e => e.content.includes('noindex')));
  T(name + ': title and Hebrew', await g.evaluate(() => document.title.startsWith('שלום עולם') && document.documentElement.dir === 'rtl'));
  if (OUT) await g.screenshot({ path: `${OUT}/${name}-0.png` });
  const H = await g.evaluate(() => document.documentElement.scrollHeight); let i = 1;
  for (let y = 0; y < H; y += h * .7) { await g.evaluate(y => scrollTo(0, y), y); await sleep(350); if (OUT && i % 4 === 0) await g.screenshot({ path: `${OUT}/${name}-${i}.png` }); i++ }
  await sleep(1500);
  const st = await g.evaluate(() => ({ img: [...document.querySelectorAll('#page img')].filter(i => !i.complete || !i.naturalWidth).length, all: document.querySelectorAll('#page img').length, vid: document.querySelectorAll('#page video').length, vbad: [...document.querySelectorAll('#page video')].filter(v => !v.src || v.error).length, side: document.documentElement.scrollWidth - innerWidth, age: document.getElementById('age').textContent }));
  T(name + ': all pictures and videos loaded', !st.img && !st.vbad && st.all === 25 && st.vid === 18, JSON.stringify(st)); T(name + ': nothing spills sideways', st.side <= 0, st.side); console.log('  ', JSON.stringify(st));
  T(name + ': Sharbut and Bricolage fonts', await g.evaluate(() => document.fonts.check('18px Sharbut') && document.fonts.check('900 30px "Noto Sans Hebrew"', 'א')));
  await g.evaluate(() => scrollTo(0, 0)); await sleep(500); await g.click('#musicBtn'); await sleep(1500); T(name + ': music plays', await g.$eval('#musicBtn', e => e.getAttribute('aria-pressed') === 'true'));
  await g.click('#musicBtn'); await sleep(700); T(name + ': music pauses', await g.$eval('#musicBtn', e => e.getAttribute('aria-pressed') === 'false'));
  const v = await g.$('.fr.vid[data-f=IMG_7403]'); await v.scrollIntoView(); await sleep(900); await v.click(); await sleep(800); T(name + ': a tap gives a video its sound', await v.$eval('video', e => !e.muted && !e.paused)); await v.click();
  const f = await g.$('.fr[data-f=_DSF0405]'); await f.scrollIntoView(); await sleep(600); await f.click(); await sleep(900); T(name + ': a photo opens big', await g.$eval('#lb', e => !e.hidden)); if (OUT) await g.screenshot({ path: `${OUT}/${name}-lb.png` });
  await g.click('#lbClose'); await sleep(300); T(name + ': and closes', await g.$eval('#lb', e => e.hidden));
  await g.click('#langBtn'); await sleep(900); T(name + ': English', await g.evaluate(() => document.documentElement.dir === 'ltr' && document.getElementById('page').textContent.includes('Hello world'))); await g.evaluate(() => scrollTo(0, 0)); await sleep(700); if (OUT) await g.screenshot({ path: `${OUT}/${name}-en.png` });
  await c.close();
}
console.log(`${ok} of ${n} passed; bad: ${bad.join(' | ') || 'none'}`); await b.close();
