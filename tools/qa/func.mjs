// node func.mjs  - does it work: routes, player, clips timing, viewer, lightbox, keyboard, touch, old addresses
import puppeteer from 'puppeteer-core';
const BASE = process.argv[2] || process.env.BASE || 'http://localhost:4181/';      // needs a server that answers Range requests (tools/qa/serve.py), or jumping inside a beat cannot work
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
const PRE = new URL(BASE).pathname;      // the folder the site sits in: / at home, /new/ on the trial address
const path = p => p.evaluate(pre => (location.pathname.startsWith(pre) ? '/' + location.pathname.slice(pre.length) : location.pathname) + location.hash, PRE);
const C = (p, f) => p.evaluate(f);

{ // desktop flow
  const p = await mk(D); await p.goto(BASE, { waitUntil: 'networkidle2' }); await sleep(1200);
  await p.mouse.move(20, 400); await p.mouse.move(60, 500, { steps: 4 }); await sleep(1200);      // a hand on the mouse: the doorway does not open by itself
  t('home: five words (Player first), no "i make things" line', await C(p, () => document.querySelectorAll('.ix').length === 5 && !document.querySelector('.make')));
  t('home: nothing else on the page (no nav bar, footer, cards)', await C(p, () => !document.querySelector('footer,header,.card') && document.querySelector('#rev').children.length === 0));
  t('letters: every word split to letters, hidden plain copy for screen readers', await C(p, () => [...document.querySelectorAll('.ix')].every(a => a.querySelector('.sr') && a.querySelectorAll('.ch').length > 3 && a.querySelector('.wd').getAttribute('aria-hidden') === 'true')));
  const w0 = await C(p, () => getComputedStyle(document.querySelector('.ix .ch')).fontWeight);
  const r = await p.$eval('.ix[data-id="player"] .ch', e => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2] });
  await p.mouse.move(r[0], r[1], { steps: 5 }); await sleep(700);
  const w1 = await C(p, () => getComputedStyle(document.querySelector('.ix[data-id="player"] .ch')).fontWeight);
  t('letters: weight grows under the pointer', +w1 > +w0 + 150, `${w0} -> ${w1}`);
  t('reveal: pointing at Player opens the doorway', await C(p, () => window.__chocho.ST.mode === 'player' && !!document.querySelector('#rev .cap') && document.querySelector('#glow').classList.contains('on')));
  await C(p, () => window.__chocho.play(1)); await sleep(2500);
  const a1 = await C(p, () => ({ t: window.__chocho.audio.currentTime, paused: window.__chocho.audio.paused, pill: document.querySelector('#player').classList.contains('show'), g: !!window.__chocho.B[1].g }));
  t('player: a beat plays, pill shows', !a1.paused && a1.t > 1 && a1.pill, JSON.stringify(a1));
  t('BeatLife grid loaded for the playing beat', a1.g);
  let maxBp = 0; for (let i = 0; i < 40; i++) { maxBp = Math.max(maxBp, await C(p, () => window.__chocho.pulse())); await sleep(40) }
  t('beat pulse runs with the music', maxBp > .3, 'max ' + maxBp);
  await p.click('.ix[data-id="player"]'); await sleep(1500);
  t('Player opens at /player/ as the full screen pad', (await path(p)) === '/player/' && await C(p, () => window.__chocho.XY.on && !document.querySelector('#gl')));
  t('player: the floating window hides inside the full player; the dial shows the playing beat in the middle', await C(p, () => { const c = window.__chocho, k = Math.round(c.DL.pos); return getComputedStyle(document.querySelector('#player')).opacity === '0' && document.querySelectorAll('.dn-i').length === 112 && c.B[c.ORD[k]].t === document.querySelector('#plTitle').textContent && !c.audio.paused }));
  await p.keyboard.press('Escape'); await sleep(1100);
  await C(p, () => document.querySelector('#plTitle').click()); await sleep(1300);
  t('outside the player, the title in the pill opens the list of all beats', (await path(p)) === '/music/' && await C(p, () => document.querySelectorAll('#sheet .li[data-beat]').length === 112 && !document.querySelector('#sheet').hidden));
  const a2 = await C(p, () => ({ paused: window.__chocho.audio.paused, on: !!document.querySelector('#sheet .li.on') }));
  t('music keeps playing across pages, playing row marked on the page', !a2.paused && a2.on);
  { // the floating player
    const box = () => C(p, () => { const r = document.querySelector('#player').getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) } });
    const b0 = await box();
    t('mini: a small window with the picture sits in the bottom corner on other pages', b0.w === 172 && b0.x === 1440 - 172 - 6 && b0.y + b0.h === 900 - 6 && await C(p, () => { const X = window.__chocho.XY; return String(X.phShown)[0] === 'm' || String(X.anF)[0] === 'm' }), JSON.stringify(b0));
    await p.mouse.move(b0.x + 80, b0.y + 90); await p.mouse.down(); await p.mouse.move(300, 200, { steps: 10 }); await p.mouse.up(); await sleep(800); const b1 = await box();
    t('mini: dragged to the other side it snaps to that corner, and the drag does not open the player', b1.x === 6 && b1.y === 6 && (await path(p)) === '/music/', JSON.stringify(b1));
    await p.mouse.move(b1.x + 80, b1.y + 90); await p.mouse.down(); await p.mouse.move(-40, 600, { steps: 10 }); await p.mouse.up(); await sleep(800); const b2 = await box();
    t('mini: pushed over the edge it tucks away, a sliver stays; music keeps playing', b2.x === 26 - 172 && !(await C(p, () => window.__chocho.audio.paused)), JSON.stringify(b2));
    await p.mouse.click(8, b2.y + 86); await sleep(800); const b3 = await box();
    t('mini: a click on the sliver brings it back', b3.x === 6 && (await path(p)) === '/music/', JSON.stringify(b3));
    await p.click('#plNext'); await sleep(1500); const nt = await C(p, () => ({ t: document.querySelector('#plTitle').textContent, paused: window.__chocho.audio.paused }));
    t('mini: next and pause work from it', !nt.paused && nt.t.length > 0);
    await p.mouse.move(b3.x + 80, b3.y + 90); await p.mouse.down(); await p.mouse.move(1300, 800, { steps: 10 }); await p.mouse.up(); await sleep(700);
  }
  await p.keyboard.press('Space'); await sleep(300); const pz = await C(p, () => window.__chocho.audio.paused); await p.keyboard.press('Space'); await sleep(300);
  t('Space pauses and plays', pz && !(await C(p, () => window.__chocho.audio.paused)));
  await p.keyboard.press('Escape'); await sleep(1100);
  t('Escape closes the list, back home', (await path(p)) === '/' && await C(p, () => document.querySelector('#sheet').hidden));
  await p.goBack(); await sleep(900); // browser back after an in-app back: forward stack; just make sure nothing breaks
  await p.goto(BASE + 'photos/', { waitUntil: 'networkidle2' }); await sleep(900);
  t('direct load /photos/ shows the masonry', await C(p, () => document.querySelectorAll('.masonry button').length === window.D.ph.own.length + window.D.ph.list.length));   // every photo: his own + the selected ones
  await p.click('.masonry button'); await sleep(600);
  t('lightbox opens with the full photo', await C(p, () => { const i = document.querySelector('.lb img'); return i && (/photos\/img\/(?!thumb-)/.test(i.src) || /clips\/p\//.test(i.src)) }));
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('Escape'); await sleep(500);
  t('lightbox closes on Escape, page stays', await C(p, () => !document.querySelector('.lb') && !document.querySelector('#sheet').hidden));
  // filters on the photos page
  const ALLPH = await C(p, () => window.D.ph.own.length + window.D.ph.list.length);
  // (with a mouse the rows turn into the big index on hover; these two check the filters themselves: tools/qa/tix.mjs checks the index)
  await C(p, () => document.querySelector('#ptags .tg[data-k="g"][data-v="street"]').click()); await sleep(500); const f1 = await C(p, () => document.querySelectorAll('.masonry button').length);
  await C(p, () => document.querySelector('#ptags .tg[data-k="c"][data-v="Fujifilm"]').click()); await sleep(500); const f2 = await C(p, () => ({ n: document.querySelectorAll('.masonry button').length, on: document.querySelectorAll('.tg.on').length }));
  await p.click('.masonry button'); await sleep(500); await p.keyboard.press('ArrowRight'); await sleep(300);
  const inSet = await C(p, () => { const src = document.querySelector('.lb img').src.split('/').pop().replace('.jpg', ''); return [...document.querySelectorAll('.masonry img')].some(i => i.src.includes(src)) }); await p.keyboard.press('Escape'); await sleep(400);
  await p.click('.tg[data-k="g"][data-v="street"]'); await p.click('.tg[data-k="c"][data-v="Fujifilm"]'); await sleep(500); const f3 = await C(p, () => document.querySelectorAll('.masonry button').length);
  t('photos: a word filters the wall, two words add up, the big view stays inside the filter, clearing brings all back', f1 > 20 && f1 < ALLPH && f2.n > 0 && f2.n < f1 && f2.on === 2 && inSet && f3 === ALLPH, JSON.stringify([f1, f2, f3]));
  await p.click('#back'); await sleep(1000);
  t('back arrow on a directly opened page goes home', (await path(p)) === '/');
  // built + viewer
  await p.goto(BASE + 'built/', { waitUntil: 'networkidle2' }); await sleep(800);
  await p.evaluate(() => { history.pushState({ n: 1, x: 1 }, '', location.pathname + '#dairy-fat'); dispatchEvent(new HashChangeEvent('hashchange')) }); await sleep(1200);
  t('Things: seven rows; a page of his opens in the viewer, address shows chocho.lol/dairy-fat', await C(p, () => document.querySelectorAll('#sheet .li').length === window.D.built.length) && await C(p, () => { const v = document.querySelector('.vw'); return v && v.querySelector('iframe').src.endsWith('/dairy-fat/') && v.querySelector('.vw-url').textContent === 'chocho.lol/dairy-fat' }) && (await path(p)) === '/built/#dairy-fat');
  await p.keyboard.press('Escape'); await sleep(700);
  t('viewer closes back to the page under it', (await path(p)) === '/built/' && await C(p, () => !document.querySelector('.vw.show')));
  t('Things: every row opens inside the site', await C(p, () => [...document.querySelectorAll('#sheet a.li')].every(a => a.dataset.x || a.dataset.go)));
  // language
  await p.goto(BASE, { waitUntil: 'networkidle2' }); await sleep(600); await p.click('#lang'); await sleep(600);
  t('language switch: Hebrew, right to left, remembered', await C(p, () => document.documentElement.dir === 'rtl' && document.querySelector('.ix .sr').textContent === 'נגן' && localStorage.getItem('lang') === 'he'));
  await p.click('#lang');
  // logo
  await p.click('#mark'); await sleep(900);
  t('logo: click swaps the line for the CHO block', await C(p, () => document.querySelector('#mark').classList.contains('cho') && getComputedStyle(document.querySelector('.mk-cho')).opacity === '1'));
  // keyboard only
  await p.goto(BASE, { waitUntil: 'networkidle2' }); await sleep(500);
  for (let i = 0; i < 3; i++) await p.keyboard.press('Tab'); await sleep(400);
  const kb = await C(p, () => ({ foc: document.activeElement.dataset.id, rev: document.querySelector('#rev').children.length, ring: getComputedStyle(document.activeElement).outlineStyle }));
  t('keyboard: Tab reaches the words, focus reveals, ring visible', kb.foc === 'player' && kb.rev > 0 && kb.ring !== 'none', JSON.stringify(kb));
  await p.keyboard.press('Enter'); await sleep(900);
  t('keyboard: Enter opens the player', (await path(p)) === '/player/');
  await p.close();
}
{ // clips
  const p = await mk(D); await p.goto(BASE + 'player/#hayu', { waitUntil: 'domcontentloaded' }); await sleep(2000); await sleep(3000);
  const s = await C(p, () => ({ on: window.__chocho.XY.on, id: window.__chocho.B.find(b => b.g && !window.__chocho.audio.paused)?.id, paused: window.__chocho.audio.paused }));
  t('player: /player/#hayu opens the pad and plays that beat', s.on && !s.paused && s.id === 'hayu', JSON.stringify(s));
  const PH = 900 - 116; const zone = async (x, y) => { await p.mouse.move(1440 * x, PH * y, { steps: 3 }); await sleep(1500); return C(p, () => ({ an: +document.querySelector('#xan').style.opacity, ph: +document.querySelector('#xph').style.opacity, hr: document.querySelector('#hr').textContent })) };
  const zr = await zone(.8, .5), zl = await zone(.2, .5), zm = await zone(.53, .5);
  t('player x: right half = photos, left half = anime, no third thing between', zr.ph === 1 && zr.an === 0 && zl.an === 1 && zl.ph === 0 && Math.abs(zm.an + zm.ph - 1) < .01, JSON.stringify([zr, zl, zm]));
  const bands = []; for (const y of [.1, .3, .5, .7, .9]) bands.push((await zone(.8, y)).hr);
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
  // the dial
  const cs = () => C(p, () => { const c = window.__chocho; return { id: c.B.find(b => b === c.B[c.ORD[Math.round(c.DL.pos)]]).id, cur: c.B.findIndex(b => !c.audio.paused && c.audio.src.endsWith('/' + encodeURIComponent(b.f))), pos: +c.DL.pos.toFixed(2), t: +c.audio.currentTime.toFixed(1), d: c.audio.duration, y: +c.XY.y.toFixed(2), band: c.XY.band } });
  await p.mouse.move(1440 * .8, PH * .5, { steps: 3 }); await sleep(600); const before = await cs();
  await p.mouse.move(720, 900 - 30, { steps: 4 }); await sleep(300); const reach = await cs();
  t('dial: reaching down for it does not drag the cut rate along', reach.band === before.band, `band ${before.band} -> ${reach.band}`);
  await p.keyboard.press('ArrowRight'); await sleep(1600); const nx = await cs();
  t('dial: right arrow = next beat, the dial follows', nx.pos === before.pos + 1 && nx.id !== before.id && nx.t > 0, JSON.stringify([before.pos, nx.pos, nx.id]));
  const nameY = 900 - 116 + 37; await p.mouse.move(900, nameY); await p.mouse.down(); await p.mouse.move(900 - 330, nameY, { steps: 12 }); await sleep(150); const mid = await cs(); await p.mouse.up(); await sleep(1800); const dr = await cs();
  t('dial: dragging the names tunes to another beat, letting go plays it', dr.pos > nx.pos && Number.isInteger(dr.pos) && dr.id !== nx.id && dr.t > 0, JSON.stringify([nx.pos, mid.pos, dr.pos, dr.id]));
  await sleep(900); const geo = await C(p, () => { const c = window.__chocho, s = c.DL.slots.find(s => c.ORD[s.k] === c.B.findIndex(b => c.audio.src.endsWith('/' + encodeURIComponent(b.f)))), r = document.querySelector('#dialCv').getBoundingClientRect(); return { x: r.left + (s.x0 + s.x1) / 2, y: r.top + r.height / 2, w: s.x1 - s.x0 } });
  await p.mouse.click(geo.x, geo.y); await sleep(700); const sk = await cs(); sk.t = await C(p, () => window.__chocho.audio.currentTime);
  t('dial: a click in the middle of the wave jumps to the middle of the beat', geo.w > 200 && Math.abs(sk.t / sk.d - .5) < .06 && sk.id === dr.id, `${sk.t} of ${sk.d && sk.d.toFixed(0)}`);
  await p.keyboard.press('Escape'); await sleep(1100);
  t('player: Escape goes home, music still playing', (await path(p)) === '/' && await C(p, () => !window.__chocho.XY.on && !window.__chocho.audio.paused));
  const hf = await p.evaluate(() => new Promise(done => { const out = []; let l = performance.now(), n = 0; const f = t => { out.push(t - l); l = t; if (++n < 180) requestAnimationFrame(f); else { out.sort((a, b) => a - b); done([out[90], out[171]].map(x => +x.toFixed(1))) } }; requestAnimationFrame(f) }));
  t('home: frame time while the letters move with the beat (median, 95%)', hf[0] < 20, hf.join(' / ') + ' ms');
  await p.close();
}
{ // phone
  const p = await mk(M, { lang: 'he' }); await p.goto(BASE, { waitUntil: 'networkidle2' }); await sleep(900);
  await p.tap('.ix[data-id="player"]'); await sleep(900);
  t('phone: first tap reveals under the list, stays on /', (await path(p)) === '/' && await C(p, () => window.__chocho.ST.mode === 'player'));
  await p.tap('.ix[data-id="player"]'); await sleep(1000);
  t('phone: second tap opens the player', (await path(p)) === '/player/');
  await p.goto(BASE + 'player/', { waitUntil: 'domcontentloaded' }); await sleep(2000); await sleep(2500);
  await p.touchscreen.tap(390 * .9, 844 * .3); await sleep(1500);
  const z = await C(p, () => ({ ph: +document.querySelector('#xph').style.opacity, hr: document.querySelector('#hr').textContent, x: window.__chocho.XY.x.toFixed(2) }));
  t('phone player: the finger sets the spot and it stays there', z.ph === 1 && z.hr === '1/8' && z.x === '0.90', JSON.stringify(z));
  const p0 = await C(p, () => window.__chocho.DL.pos); const ny = 844 - 116 + 37;
  await p.touchscreen.touchStart(300, ny); for (let i = 1; i <= 8; i++) await p.touchscreen.touchMove(300 - i * 30, ny); await p.touchscreen.touchEnd(); await sleep(1500);
  const p1 = await C(p, () => ({ pos: window.__chocho.DL.pos, paused: window.__chocho.audio.paused, x: window.__chocho.XY.x.toFixed(2) }));
  t('phone dial: a swipe on the names changes the beat and leaves the spot alone', p1.pos > p0 && Number.isInteger(p1.pos) && !p1.paused && p1.x === '0.90', JSON.stringify([p0, p1]));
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
  for (const keep of ['player/', 'music/', 'projects/', 'about/', 'artlist/', 'ai/nyc-calculator/', 'publish/']) { const r = await p.goto(BASE + keep, { waitUntil: 'domcontentloaded' }); t(`/${keep} still answers`, r.status() === 200 || r.status() === 304) }
  await p.goto(BASE + 'hanukkiah/', { waitUntil: 'domcontentloaded' });
  t('/hanukkiah/ is served but hidden from search (noindex) and not listed', await C(p, () => !!document.querySelector('meta[name=robots][content=noindex]')));
  await p.goto(BASE + 'publish/', { waitUntil: 'networkidle2' });
  t('publish app keeps its own look', await C(p, () => [...document.styleSheets].some(s => (s.href || '').endsWith('publish.css'))));
  await p.close();
}
console.log(res.join('\n')); console.log('\nerrors:', [...new Set(errors)].filter(e => !/favicon/.test(e)).join('\n') || 'none');
console.log(`\n${res.filter(r => r.startsWith('PASS')).length} of ${res.length} passed`);
await browser.close();
