import puppeteer from 'puppeteer-core';
const B = process.argv[2] || 'http://localhost:4181/new/', PRE = new URL(B).pathname;      // / on the live site, /new/ on the trial copy
const br = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'ok   ' : 'FAIL ') + m) };
const wait = ms => new Promise(r => setTimeout(r, ms));
for (const lang of ['en', 'he']) for (const [dev, vp] of [['phone', { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }], ['desk', { width: 1440, height: 900 }]]) {
  const tag = `${lang} ${dev}:`, p = await br.newPage(); await p.setViewport(vp);
  await p.evaluateOnNewDocument(l => { try { localStorage.setItem('lang', l) } catch (e) { } }, lang);
  const errs = [], toyReq = []; p.on('pageerror', e => errs.push(e.message)); p.on('request', r => { if (/\/line\/(three|index|$)/.test(r.url())) toyReq.push(r.url()) });
  const vw = () => p.evaluate(() => { const v = document.querySelector('.vw.show'); return v ? { toy: v.classList.contains('toy'), src: v.querySelector('iframe')?.getAttribute('src'), dock: !!v.querySelector('.dock'), hash: location.hash, path: location.pathname } : null });
  await p.goto(B, { waitUntil: 'networkidle2' }); await wait(800);
  ok(toyReq.length === 0, `${tag} the toy is not loaded with the page`);
  const pre = await p.evaluate(() => document.querySelector('.vw-bar') === null);
  await p.click('#mark'); await wait(3500);
  let v = await vw(); ok(v && v.toy && v.src === PRE + 'line/' && v.hash === '#line', `${tag} logo opens the toy (${JSON.stringify(v)})`);
  ok(toyReq.length > 0, `${tag} the toy loads on the click`);
  const dk = await p.evaluate(() => { const d = document.querySelector('.dock'), r = d.getBoundingClientRect(), x = document.querySelector('.dock-x').getBoundingClientRect(); return { b: innerHeight - r.bottom, w: r.width, l: r.left, r: innerWidth - r.right, xw: x.width, xh: x.height, n: d.querySelectorAll('[data-sec]').length, txt: d.textContent } });
  ok(dk.b >= 10 && dk.l >= 8 && dk.r >= 8 && dk.xw >= 44 && dk.xh >= 44, `${tag} dock at the bottom, inside the screen, x is 44px (${JSON.stringify(dk)})`);
  await p.screenshot({ path: `shots/t-${lang}-${dev}.png` });
  // Escape with the focus inside the toy
  const inFrame = await p.evaluate(() => document.activeElement && document.activeElement.tagName);
  await p.keyboard.press('Escape'); await wait(500);
  v = await vw(); ok(!v && await p.evaluate(() => !location.hash), `${tag} Escape closes it while the frame has focus (focus was ${inFrame})`);
  // phone back
  await p.click('#mark'); await wait(1200); await p.goBack(); await wait(500);
  v = await vw(); ok(!v && await p.evaluate(pre => location.pathname === pre && !location.hash, PRE), `${tag} back closes it, same page`);
  // from About: its little logo, and the x returns to the same scroll
  await p.goto(B + 'about/', { waitUntil: 'networkidle2' }); await wait(1500);
  const has = await p.evaluate(() => { const s = document.querySelector('#sheet'); const d = [...document.querySelectorAll('#sheetBody .dd.toy')][0]; if (!d) return null; d.scrollIntoView({ block: 'center' }); return s.scrollTop });
  await wait(1200);
  const st0 = await p.evaluate(() => document.querySelector('#sheet').scrollTop);
  const dd = await p.$('#sheetBody .dd.toy'); if (dd) { const bb = await dd.boundingBox(); await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2) }
  await wait(1500); v = await vw(); ok(v && v.toy, `${tag} About's small logo opens the toy`);
  await p.click('.dock-x'); await wait(700);
  const st1 = await p.evaluate(() => ({ open: !document.querySelector('#sheet').hidden, st: document.querySelector('#sheet').scrollTop, path: location.pathname, vw: !!document.querySelector('.vw.show') }));
  ok(st1.open && !st1.vw && Math.abs(st1.st - st0) < 2 && st1.path.endsWith('/about/'), `${tag} x goes back to About at the same scroll (${st0} -> ${JSON.stringify(st1)})`);
  // on to a section from inside the toy
  await p.goto(B, { waitUntil: 'networkidle2' }); await wait(600); await p.click('#mark'); await wait(1200);
  await p.click('.dock [data-sec="photos"]'); await wait(1200);
  const s2 = await p.evaluate(() => ({ path: location.pathname, vw: !!document.querySelector('.vw.show'), sheet: !document.querySelector('#sheet').hidden && document.querySelector('#sheet').dataset.id }));
  ok(s2.path.endsWith('/photos/') && !s2.vw && s2.sheet === 'photos', `${tag} dock word goes straight to Photos (${JSON.stringify(s2)})`);
  await p.goBack(); await wait(900);
  const s3 = await p.evaluate(() => ({ path: location.pathname, hash: location.hash, vw: !!document.querySelector('.vw.show') }));
  ok(s3.path === PRE && !s3.vw, `${tag} back from Photos goes home, not into the toy (${JSON.stringify(s3)})`);
  // Things row
  await p.goto(B + 'built/', { waitUntil: 'networkidle2' }); await wait(1200);
  const row = await p.evaluate(() => { const a = [...document.querySelectorAll('#sheetBody a[data-x="line"]')]; return a.length ? (a[0].scrollIntoView({ block: 'center' }), [...document.querySelectorAll('#sheetBody a[data-x]')].map(x => x.dataset.x).indexOf('line') + 1) : 0 });
  ok(row > 0, `${tag} Things has the row, place ${row} among the viewer rows`);
  await wait(600); const ra = await p.$('#sheetBody a[data-x="line"]'); if (ra) { await ra.click(); if (dev === 'phone') { await wait(300); const v1 = await vw(); if (!v1) await ra.click() } }
  await wait(1500); v = await vw(); ok(v && v.toy, `${tag} the Things row opens the same toy`);
  // the beat stops when it opens
  await p.goto(B, { waitUntil: 'networkidle2' }); await wait(600);
  await p.evaluate(() => document.querySelector('#plPlay') && document.querySelector('#plPlay').click()); await wait(1500);
  const before = await p.evaluate(() => [...document.querySelectorAll('audio')].some(a => !a.paused));
  await p.click('#mark'); await wait(1000);
  const after = await p.evaluate(() => [...document.querySelectorAll('audio')].some(a => !a.paused));
  ok(!after, `${tag} the beat pauses when the toy opens (was playing: ${before})`);
  await p.click('.dock-x'); await wait(120);
  const gone = await p.evaluate(() => { const f = document.querySelector('.vw iframe'); return !f });
  ok(gone, `${tag} closing drops the toy at once (its sound stops)`);
  ok(errs.length === 0, `${tag} no page errors ${errs.join(' | ')}`);
  await p.close();
}
console.log(`\n${pass} passed, ${fail} failed`); await br.close();
