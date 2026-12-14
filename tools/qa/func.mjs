// node func.mjs  - does it work: routes, player, clips timing, viewer, lightbox, keyboard, touch, old addresses
import puppeteer from 'puppeteer-core';
const BASE = process.env.BASE || 'http://localhost:4180/';
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new',
  args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist'],
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
const res = []; const errors = [];
const t = (name, ok, extra = '') => { res.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  (' + extra + ')' : ''}`) };
async function mk(vp, opt = {}) {
  const p = await browser.newPage(); await p.setViewport(vp);
  await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }, ...(opt.calm ? [{ name: 'prefers-reduced-motion', value: 'reduce' }] : [])]);
  await p.evaluateOnNewDocument(l => { try { localStorage.setItem('lang', l) } catch (e) { } }, opt.lang || 'en');
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()) });
  p.on('response', r => { if (r.status() >= 400) errors.push('HTTP ' + r.status() + ' ' + r.url()) });
  return p;
}
const D = { width: 1440, height: 900, deviceScaleFactor: 1 }, M = { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const path = p => p.evaluate(() => location.pathname + location.hash);
const C = (p, f) => p.evaluate(f);

{ // desktop flow
  const p = await mk(D); await p.goto(BASE, { waitUntil: 'networkidle2' }); await sleep(1200);
  t('home: five words (Player first), one sentence', await C(p, () => document.querySelectorAll('.ix').length === 5 && document.querySelector('.make').textContent === 'i make things'));
  t('home: nothing else on the page (no nav bar, footer, cards)', await C(p, () => !document.querySelector('footer,header,.card') && document.querySelector('#rev').children.length === 0));
  t('letters: every word split to letters, hidden plain copy for screen readers', await C(p, () => [...document.querySelectorAll('.ix')].every(a => a.querySelector('.sr') && a.querySelectorAll('.ch').length > 3 && a.querySelector('.wd').getAttribute('aria-hidden') === 'true')));
  const w0 = await C(p, () => getComputedStyle(document.querySelector('.ix .ch')).fontWeight);
  const r = await p.$eval('.ix[data-id="player"] .ch', e => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2] });
  await p.mouse.move(r[0], r[1], { steps: 5 }); await sleep(700);
  const w1 = await C(p, () => getComputedStyle(document.querySelector('.ix[data-id="player"] .ch')).fontWeight);
  t('letters: weight grows under the pointer', +w1 > +w0 + 150, `${w0} -> ${w1}`);
  t('reveal: pointing at Player fills the other side with beats', await C(p, () => document.querySelectorAll('#rev .li[data-beat]').length === 10 && document.querySelector('#glow').classList.contains('on')));
  // play straight from the reveal
  await p.click('#rev .li[data-beat="1"]'); await sleep(2500);
  const a1 = await C(p, () => ({ t: window.__chocho.audio.currentTime, paused: window.__chocho.audio.paused, pill: document.querySelector('#player').classList.contains('show'), on: !!document.querySelector('#rev .li.on'), g: !!window.__chocho.B[1].g }));
  t('player: a row plays the beat, pill shows, row marked', !a1.paused && a1.t > 1 && a1.pill && a1.on, JSON.stringify(a1));
  t('BeatLife grid loaded for the playing beat', a1.g);
  let maxBp = 0; for (let i = 0; i < 40; i++) { maxBp = Math.max(maxBp, +(await C(p, () => document.querySelector('#hdPlay').style.getPropertyValue('--bp')))); await sleep(40) }
  t('beat pulse runs with the music', maxBp > .3, 'max ' + maxBp);
  await p.click('.ix[data-id="player"]'); await sleep(1500);
  t('Player opens at /player/ as the full screen pad', (await path(p)) === '/player/' && await C(p, () => window.__chocho.XY.on && !document.querySelector('#gl')));
  await p.click('#plTitle'); await sleep(1300);
  t('the title in the pill opens the list of all beats', (await path(p)) === '/music/' && await C(p, () => document.querySelectorAll('#sheet .li[data-beat]').length === 112 && !document.querySelector('#sheet').hidden));
  const a2 = await C(p, () => ({ paused: window.__chocho.audio.paused, on: !!document.querySelector('#sheet .li.on') }));
  t('music keeps playing across pages, playing row marked on the page', !a2.paused && a2.on);
  await p.keyboard.press('Space'); await sleep(300); const pz = await C(p, () => window.__chocho.audio.paused); await p.keyboard.press('Space'); await sleep(300);
  t('Space pauses and plays', pz && !(await C(p, () => window.__chocho.audio.paused)));
  await p.keyboard.press('Escape'); await sleep(1100);
  t('Escape closes the list, back in the player', (await path(p)) === '/player/' && await C(p, () => document.querySelector('#sheet').hidden && window.__chocho.XY.on));
  await p.keyboard.press('Escape'); await sleep(1100);
  t('Escape again goes home', (await path(p)) === '/');
  await p.goBack(); await sleep(900); // browser back after an in-app back: forward stack; just make sure nothing breaks
  await p.goto(BASE + 'photos/', { waitUntil: 'networkidle2' }); await sleep(900);
  t('direct load /photos/ shows the masonry', await C(p, () => document.querySelectorAll('.masonry button').length === 63));
  await p.click('.masonry button'); await sleep(600);
  t('lightbox opens with the full photo', await C(p, () => { const i = document.querySelector('.lb img'); return i && /photos\/img\/(?!thumb-)/.test(i.src) }));
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('Escape'); await sleep(500);
  t('lightbox closes on Escape, page stays', await C(p, () => !document.querySelector('.lb') && !document.querySelector('#sheet').hidden));
  await p.click('#back'); await sleep(1000);
  t('back arrow on a directly opened page goes home', (await path(p)) === '/');
  // built + viewer
  await p.goto(BASE + 'built/', { waitUntil: 'networkidle2' }); await sleep(800);
  await p.click('a[data-x="dairy-fat"]'); await sleep(1200);
  t('his own page opens in the viewer, address shows chocho.lol/dairy-fat', await C(p, () => { const v = document.querySelector('.vw'); return v && v.querySelector('iframe').src.endsWith('/dairy-fat/') && v.querySelector('.vw-url').textContent === 'chocho.lol/dairy-fat' }) && (await path(p)) === '/built/#dairy-fat');
  await p.keyboard.press('Escape'); await sleep(700);
  t('viewer closes back to the page under it', (await path(p)) === '/built/' && await C(p, () => !document.querySelector('.vw.show')));
  t('external projects open in a new tab', await C(p, () => [...document.querySelectorAll('#sheet a.li:not([data-x])')].every(a => a.target === '_blank' || a.getAttribute('href').startsWith('/'))));
  // language
  await p.goto(BASE, { waitUntil: 'networkidle2' }); await sleep(600); await p.click('#lang'); await sleep(600);
  t('language switch: Hebrew, right to left, remembered', await C(p, () => document.documentElement.dir === 'rtl' && document.querySelector('.ix .sr').textContent === 'נגן' && localStorage.getItem('lang') === 'he' && document.querySelector('.make').textContent === 'אני עושה דברים'));
  await p.click('#lang');
  // logo
  await p.click('#mark'); await sleep(900);
  t('logo: click swaps the line for the CHO block', await C(p, () => document.querySelector('#mark').classList.contains('cho') && getComputedStyle(document.querySelector('.mk-cho')).opacity === '1'));
  // keyboard only
  await p.goto(BASE, { waitUntil: 'networkidle2' }); await sleep(500);
  for (let i = 0; i < 4; i++) await p.keyboard.press('Tab'); await sleep(400);
  const kb = await C(p, () => ({ foc: document.activeElement.dataset.id, rev: document.querySelector('#rev').children.length, ring: getComputedStyle(document.activeElement).outlineStyle }));
  t('keyboard: Tab reaches the words, focus reveals, ring visible', kb.foc === 'player' && kb.rev > 0 && kb.ring !== 'none', JSON.stringify(kb));
  await p.keyboard.press('Enter'); await sleep(900);
  t('keyboard: Enter opens the player', (await path(p)) === '/player/');
  await p.close();
}
{ // clips
  const p = await mk(D); await p.goto(BASE + 'player/#hayu', { waitUntil: 'networkidle2' }); await sleep(3000);
  const s = await C(p, () => ({ on: window.__chocho.XY.on, id: window.__chocho.B.find(b => b.g && !window.__chocho.audio.paused)?.id, paused: window.__chocho.audio.paused }));
  t('player: /player/#hayu opens the pad and plays that beat', s.on && !s.paused && s.id === 'hayu', JSON.stringify(s));
  const zone = async (x, y) => { await p.mouse.move(1440 * x, 900 * y, { steps: 3 }); await sleep(1500); return C(p, () => ({ an: +document.querySelector('#xan').style.opacity, ph: +document.querySelector('#xph').style.opacity, hr: document.querySelector('#hr').textContent })) };
  const zr = await zone(.8, .5), zl = await zone(.2, .5), zm = await zone(.5, .5);
  t('player x: right half = photos, left half = anime, no third thing between', zr.ph === 1 && zr.an === 0 && zl.an === 1 && zl.ph === 0 && Math.abs(zm.an + zm.ph - 1) < .01, JSON.stringify([zr, zl, zm]));
  const bands = []; for (const y of [.1, .3, .5, .7, .9]) bands.push((await zone(.9, y)).hr);
  t('player y: five bands 1/16 1/8 1/4 1/2 1', bands.join(' ') === '1/16 1/8 1/4 1/2 1', bands.join(' '));
  // cut timing on the photo side at 1/4: when does the picture change, against the real grid
  await p.mouse.move(1440 * .9, 450); await sleep(600);
  const timing = await p.evaluate(() => new Promise(done => {
    const X = window.__chocho.XY, a = window.__chocho.audio, G = window.__chocho.B.find(b => b.id === 'hayu').g; let last = X.phKey; const out = []; const t0 = performance.now();
    const f = () => { if (X.phKey !== last) { last = X.phKey; const ct = a.currentTime; let best = 1e9; for (let i = 0; i < G.g.length; i += 4) { const d = ct - G.g[i]; if (Math.abs(d) < Math.abs(best)) best = d } out.push(Math.round(best * 1000)) } if (performance.now() - t0 < 9000) requestAnimationFrame(f); else done(out) }; requestAnimationFrame(f)
  }));
  t('player: photo cuts land on the beat (ms from the real hit, one frame = 17)', timing.length >= 8 && timing.every(x => Math.abs(x) <= 20), timing.join(' '));
  const edit = await C(p, () => { const G = window.__chocho.B.find(b => b.id === 'hayu').g; return G.ph.q.slice(0, 8).join(',') + ' | photos ' + G.ph.ids.length + ' | clips ' + G.an.clips.length + ' ' + G.an.mood });
  t('player: the beat carries its BeatLife edit and anime deck', /photos \d+ \| clips \d+ night_nostalgia/.test(edit), edit);
  await p.mouse.move(1440 * .1, 450); await sleep(1200);
  const fr = await p.evaluate(() => new Promise(done => { const out = []; let l = performance.now(), n = 0; const f = t => { out.push(t - l); l = t; if (++n < 180) requestAnimationFrame(f); else { out.sort((a, b) => a - b); done([out[90], out[171]].map(x => +x.toFixed(1))) } }; requestAnimationFrame(f) }));
  t('player: frame time on the anime side (median, 95%)', fr[0] < 20, fr.join(' / ') + ' ms');
  await p.keyboard.press('Escape'); await sleep(1100);
  t('player: Escape goes home, music still playing', (await path(p)) === '/' && await C(p, () => !window.__chocho.XY.on && !window.__chocho.audio.paused));
  const hf = await p.evaluate(() => new Promise(done => { const out = []; let l = performance.now(), n = 0; const f = t => { out.push(t - l); l = t; if (++n < 180) requestAnimationFrame(f); else { out.sort((a, b) => a - b); done([out[90], out[171]].map(x => +x.toFixed(1))) } }; requestAnimationFrame(f) }));
  t('home: frame time while the letters move with the beat (median, 95%)', hf[0] < 20, hf.join(' / ') + ' ms');
  await p.close();
}
{ // phone
  const p = await mk(M, { lang: 'he' }); await p.goto(BASE, { waitUntil: 'networkidle2' }); await sleep(900);
  await p.tap('.ix[data-id="player"]'); await sleep(900);
  t('phone: first tap reveals under the list, stays on /', (await path(p)) === '/' && await C(p, () => document.querySelectorAll('#rev .li').length === 10));
  await p.tap('#rev .li[data-beat="0"]'); await sleep(1800);
  t('phone: rows are tappable right away', await C(p, () => !window.__chocho.audio.paused));
  await p.tap('.ix[data-id="player"]'); await sleep(1000);
  t('phone: second tap opens the player', (await path(p)) === '/player/');
  await p.goto(BASE + 'player/', { waitUntil: 'networkidle2' }); await sleep(2500);
  await p.touchscreen.tap(390 * .9, 844 * .3); await sleep(1500);
  const z = await C(p, () => ({ ph: +document.querySelector('#xph').style.opacity, hr: document.querySelector('#hr').textContent, x: window.__chocho.XY.x.toFixed(2) }));
  t('phone player: the finger sets the spot and it stays there', z.ph === 1 && z.hr === '1/8' && z.x === '0.90', JSON.stringify(z));
  t('phone: clips page is left to right even in Hebrew', await C(p, () => getComputedStyle(document.querySelector('#xy')).direction === 'ltr'));
  await p.close();
}
{ // reduced motion
  const p = await mk(D, { calm: true }); await p.goto(BASE, { waitUntil: 'networkidle2' }); await sleep(700);
  t('reduced motion: no entry animation', await C(p, () => getComputedStyle(document.querySelector('.ix .ch')).animationName === 'none'));
  const r = await p.$eval('.ix[data-id="photos"] .ch', e => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2] });
  await p.mouse.move(r[0], r[1], { steps: 4 }); await sleep(600);
  t('reduced motion: letters still answer the pointer', +(await C(p, () => getComputedStyle(document.querySelector('.ix[data-id="photos"] .ch')).fontWeight)) > 500);
  await p.close();
}
{ // old addresses and his pages
  const p = await mk(D);
  for (const [from, to] of [['ai/', '/built/'], ['clips/', '/player/'], ['garden/', '/'], ['photos/tag/kawaii/', '/photos/'], ['notes/', '/']]) { await p.goto(BASE + from, { waitUntil: 'networkidle2' }); await sleep(500); t(`old address /${from} lands on ${to}`, (await path(p)) === to) }
  for (const keep of ['player/', 'music/', 'projects/', 'about/', 'artlist/', 'ai/nyc-calculator/', 'publish/']) { const r = await p.goto(BASE + keep, { waitUntil: 'domcontentloaded' }); t(`/${keep} still answers`, r.status() === 200) }
  await p.goto(BASE + 'hanukkiah/', { waitUntil: 'domcontentloaded' });
  t('/hanukkiah/ is served but hidden from search (noindex) and not listed', await C(p, () => !!document.querySelector('meta[name=robots][content=noindex]')));
  await p.goto(BASE + 'publish/', { waitUntil: 'networkidle2' });
  t('publish app keeps its own look', await C(p, () => [...document.styleSheets].some(s => (s.href || '').endsWith('publish.css'))));
  await p.close();
}
console.log(res.join('\n')); console.log('\nerrors:', [...new Set(errors)].filter(e => !/favicon/.test(e)).join('\n') || 'none');
console.log(`\n${res.filter(r => r.startsWith('PASS')).length} of ${res.length} passed`);
await browser.close();
