// node smoke.mjs <base>   - does the site work under this address (for example https://chocho.lol/new/)
import puppeteer from 'puppeteer-core';
const BASE = process.argv[2] || 'http://localhost:4181/new/', PRE = new URL(BASE).pathname, sleep = ms => new Promise(r => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const res = [], bad = []; const t = (n, ok, x = '') => res.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${x ? '  (' + x + ')' : ''}`);
for (const [tag, vp] of [['desktop', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
  const p = await b.newPage(); await p.setViewport(vp);
  p.on('pageerror', e => bad.push(tag + ' error ' + e.message)); p.on('response', r => { if (r.status() >= 400 && !/favicon\.ico/.test(r.url())) bad.push(tag + ' ' + r.status() + ' ' + r.url()) });
  await p.goto(BASE, { waitUntil: 'networkidle2', timeout: 60000 }); await sleep(1200);
  t(tag + ': home opens, five words, ' + (PRE === '/' ? 'open to search' : 'hidden from search'), await p.evaluate(hide => document.querySelectorAll('.ix').length === 5 && !!document.querySelector('meta[name=robots][content*=noindex]') === hide, PRE !== '/'));
  t(tag + ': links stay under the address', await p.evaluate(P => [...document.querySelectorAll('.ix')].every(a => new URL(a.href).pathname.startsWith(P)), PRE));
  await p.evaluate(() => window.__chocho.play(2)); await sleep(5000);
  const a = await p.evaluate(() => ({ t: window.__chocho.audio.currentTime, src: new URL(window.__chocho.audio.src).pathname, g: !!window.__chocho.B[2].g }));
  t(tag + ': a beat plays (audio from the live site), its BeatLife file loads', a.t > 1.5 && a.g, JSON.stringify(a));
  await p.evaluate(() => window.__chocho.go('player')); await sleep(4000);
  const x = await p.evaluate(() => ({ path: location.pathname, on: window.__chocho.XY.on, shown: !!window.__chocho.XY.phShown, names: document.querySelectorAll('.dn-i').length }));
  t(tag + ': the player opens with pictures and the dial', x.path === PRE + 'player/' && x.on && x.shown && x.names === 112, JSON.stringify(x));
  await p.evaluate(() => { window.__chocho.XY.x = .2 }); await sleep(3000);
  t(tag + ': anime clips load', await p.evaluate(() => !!window.__chocho.XY.an && +document.querySelector('#xan').style.opacity === 1));
  await p.goto(BASE + 'photos/', { waitUntil: 'networkidle2', timeout: 60000 }); await sleep(1500);
  t(tag + ': photos page, pictures load', await p.evaluate(() => { const i = [...document.querySelectorAll('.masonry img')].slice(0, 6); return i.length === 6 && i.every(e => e.complete && e.naturalWidth > 0) }));
  await p.goto(BASE + 'dich-boch/', { waitUntil: 'networkidle2', timeout: 60000 }); await sleep(4000);
  t(tag + ': a demo video plays', await p.evaluate(() => { const v = document.querySelector('.dv video'); return v && v.currentTime > 1 && v.videoWidth > 0 }));
  await p.goto(BASE + 'projects/', { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep(2500);
  t(tag + ': Music & sound with the productions', await p.evaluate(() => document.querySelectorAll('.sp').length === 13 && document.querySelector('#sheetTitle .sr').textContent.length > 3));
  await p.goto(BASE + 'clips/', { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep(1500);
  t(tag + ': an old address lands on the player', (await p.evaluate(() => location.pathname)) === PRE + 'player/');
  const o = await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]); t(tag + ': no sideways overflow', o[0] <= o[1], o.join('/'));
  await p.close();
}
console.log(res.join('\n')); console.log('bad responses or errors:', [...new Set(bad)].slice(0, 8).join('\n') || 'none'); console.log(`${res.filter(r => r.startsWith('PASS')).length} of ${res.length} passed`);
await b.close();
