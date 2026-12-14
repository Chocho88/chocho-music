// node shots.mjs [filter]   - screenshots of every state, desktop + iPhone, light + black, EN + HE
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const BASE = process.env.BASE || 'http://localhost:4180/';
const OUT = process.env.OUT || './out'; fs.mkdirSync(OUT, { recursive: true });
const only = process.argv[2] || '';
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new',
  args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist'],
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
const errors = [];
async function page(vp, theme, lang) {
  const p = await browser.newPage();
  await p.setViewport(vp);
  await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: theme }]);
  await p.evaluateOnNewDocument(l => { try { localStorage.setItem('lang', l) } catch (e) { } }, lang);
  p.on('pageerror', e => errors.push(`${vp.width} ${theme} ${lang}: ${e.message}`));
  p.on('console', m => { if (m.type() === 'error') errors.push(`${vp.width} ${theme} ${lang}: console ${m.text()}`) });
  p.on('response', r => { if (r.status() >= 400) errors.push('HTTP ' + r.status() + ' ' + r.url()) });
  p.on('requestfailed', r => { const u = r.url(); if (!/\.(mp3|m4a)/.test(u)) errors.push(`${vp.width}: failed ${u} ${r.failure()?.errorText}`) });
  return p;
}
const overflow = p => p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, sheet: (() => { const s = document.querySelector('#sheet'); return s && !s.hidden ? [s.scrollWidth, s.clientWidth] : null })() }));
const VP = { d: { width: 1440, height: 900, deviceScaleFactor: 1 }, m: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
const report = [];
for (const [vk, vp] of Object.entries(VP)) for (const theme of ['light', 'dark']) for (const lang of ['en', 'he']) {
  const tag = `${vk}-${theme}-${lang}`; if (only && !tag.includes(only)) continue;
  const p = await page(vp, theme, lang);
  const shot = async name => { await p.screenshot({ path: `${OUT}/${tag}-${name}.png` }); const o = await overflow(p); report.push(`${tag}-${name}: doc ${o.sw}/${o.cw}${o.sheet ? ` sheet ${o.sheet[0]}/${o.sheet[1]}` : ''}${o.sw > o.cw || (o.sheet && o.sheet[0] > o.sheet[1]) ? '  <-- OVERFLOW' : ''}`) };
  await p.goto(BASE, { waitUntil: 'networkidle2' }); await sleep(1800);
  await shot('1-home');
  // reveal: hover on desktop, first tap on the phone
  if (vk === 'd') {
    for (const [id, name] of [['player', '2-reveal-player'], ['photos', '2-reveal-photos'], ['built', '2-reveal-built']]) {
      const r = await p.$eval(`.ix[data-id="${id}"]`, e => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2] });
      await p.mouse.move(r[0], r[1], { steps: 6 }); await sleep(1500); await shot(name);
    }
  } else {
    await p.tap('.ix[data-id="player"]'); await sleep(1600); await shot('2-reveal-player');
  }
  for (const id of ['music', 'built', 'photos', 'projects', 'about', 'artlist']) {
    await p.goto(BASE + id + '/', { waitUntil: 'networkidle2' }); await sleep(1700); await shot('3-' + id);
  }
  if (theme === 'dark' || vk === 'm') {
    await p.goto(BASE + 'player/', { waitUntil: 'domcontentloaded' }); await sleep(4000);
    const W = vp.width, H = vp.height;
    for (const [nm, x, y] of [['anime', .2, .45], ['anime-fast', .2, .25], ['photos', .8, .45], ['photos-bar', .8, .8]]) {
      if (vk === 'd') await p.mouse.move(W * x, H * y, { steps: 4 }); else await p.touchscreen.tap(W * x, H * y);
      await sleep(2600); await shot('4-player-' + nm);
    }
  }
  await p.close();
}
fs.writeFileSync(`${OUT}/report.txt`, report.join('\n') + '\n\nERRORS\n' + [...new Set(errors)].join('\n'));
console.log(report.filter(r => r.includes('OVERFLOW')).join('\n') || 'no overflow');
console.log('errors:', [...new Set(errors)].length); console.log([...new Set(errors)].slice(0, 12).join('\n'));
await browser.close();
