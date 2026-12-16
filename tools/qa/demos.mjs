// node demos.mjs <base>   - every demo shows its own language: video, poster, step times, pictures on the rows
import puppeteer from 'puppeteer-core';
const BASE = process.argv[2] || 'http://localhost:4181/', OUT = process.argv[3] || '', sleep = ms => new Promise(r => setTimeout(r, ms)); let bad = 0; const T = (n, ok, x = '') => { bad += !ok; console.log(ok ? 'PASS' : 'FAIL', n, ok ? '' : x) };
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--mute-audio'] });
const V = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
for (const vp in V) for (const lang of ['en', 'he']) {
  const c = await b.createBrowserContext(), p = await c.newPage(), errs = []; await p.setViewport(V[vp]); await p.evaluateOnNewDocument(l => localStorage.getItem('lang') || localStorage.setItem('lang', l), lang);
  p.on('pageerror', e => errs.push(e.message)); p.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) errs.push(r.status() + ' ' + r.url()) });
  for (const d of ['kook', 'dich-boch', 'feedings', 'baby-name']) {
    await p.goto(BASE + d + '/', { waitUntil: 'networkidle2' }); await sleep(900);
    const look = () => p.evaluate(() => { const v = document.querySelector('.dv video'), r = v.getBoundingClientRect(); return { src: v.currentSrc, poster: v.poster, w: v.videoWidth, h: v.videoHeight, ar: r.width / r.height, dur: v.duration, t: v.currentTime, st: [...document.querySelectorAll('#demoS .st')].map(e => +e.dataset.t), wide: document.documentElement.scrollWidth - document.documentElement.clientWidth } });
    const s = await look(), en = /\.en\.mp4$/.test(s.src);
    T(`${vp} ${lang} ${d}: right take and poster`, en === (lang === 'en') && /\.en\.jpg$/.test(s.poster) === en, JSON.stringify(s));
    T(`${vp} ${lang} ${d}: plays, right shape, no sideways overflow`, s.t > .3 && Math.abs(s.ar - s.w / s.h) < .03 && s.wide <= 0, JSON.stringify(s));
    const last = s.st.length - 1; await p.evaluate(() => [...document.querySelectorAll('#demoS .st')].pop().click()); await sleep(500); const j = await p.evaluate(() => ({ t: document.querySelector('.dv video').currentTime, on: [...document.querySelectorAll('#demoS .st')].findIndex(e => e.classList.contains('on')) }));
    T(`${vp} ${lang} ${d}: a line jumps to its moment`, Math.abs(j.t - s.st[last]) < 1.2 && j.on === last, JSON.stringify(j));
    if (OUT) { await p.evaluate(() => { const v = document.querySelector('.dv video'); v.pause() }); await p.screenshot({ path: `${OUT}/${vp}-${lang}-${d}.jpg`, type: 'jpeg', quality: 80 }) }
    await p.evaluate(() => document.querySelector('#lang').click()); await sleep(900); const o = await look(); T(`${vp} ${lang} ${d}: the language button swaps the take`, /\.en\.mp4$/.test(o.src) === (lang === 'he'), o.src); await p.evaluate(() => document.querySelector('#lang').click()); await sleep(300);
  }
  await p.goto(BASE + 'built/', { waitUntil: 'networkidle2' }); await sleep(700);
  const r = await p.evaluate(() => [...document.querySelectorAll('#sheet [data-go]')].filter(e => ['kook', 'dich-boch', 'feedings', 'baby-name'].includes(e.dataset.go)).map(e => (e.dataset.peeks || '').split('|')));
  T(`${vp} ${lang} rows: pictures in the language`, r.length === 4 && r.every(l => l.length === 4 && l.every(x => /\.en\.(jpg|webp)$/.test(x) === (lang === 'en'))), JSON.stringify(r));
  T(`${vp} ${lang}: no errors`, !errs.length, errs.join(' | ')); await c.close();
}
await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
