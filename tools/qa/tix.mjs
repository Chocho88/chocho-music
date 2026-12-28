// the photos page's big tag index, and About's English after his capitals (2026-12-27). node tools/qa/tix.mjs [BASE]
import puppeteer from 'puppeteer-core';
const B = process.argv[2] || 'http://localhost:4181/new/';
const br = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' });
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'ok   ' : 'FAIL ') + m) };
const w = ms => new Promise(r => setTimeout(r, ms));
const st = p => p.evaluate(() => { const x = document.querySelector('#tix'); return { on: !!x && !x.hidden && x.classList.contains('on'), rows: x ? x.querySelectorAll('.tix-r').length : 0, imgs: document.querySelectorAll('#tix img').length } });
for (const [dev, vp] of [['desk', { width: 1512, height: 900 }], ['phone', { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) for (const [lang, dark] of [['en', 0], ['he', 1]]) {
  const tag = `${dev} ${lang}${dark ? ' dark' : ''}:`, p = await br.newPage(); await p.setViewport(vp);
  await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }]);
  await p.evaluateOnNewDocument(l => localStorage.setItem('lang', l), lang);
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(B + 'photos/', { waitUntil: 'networkidle2' }); await w(1200);
  let s = await st(p); ok(!s.on && s.imgs === 0, `${tag} closed at first, no thumbnails loaded`);
  const tb = await (await p.$('#ptags')).boundingBox();
  if (dev === 'desk') {
    await p.mouse.move(tb.x + 200, tb.y - 40); await p.mouse.move(tb.x + 200, tb.y + tb.height + 60, { steps: 3 }); await w(400);
    s = await st(p); ok(!s.on, `${tag} passing quickly over the rows does not open it`);
    await p.mouse.move(tb.x + 60, tb.y + 14, { steps: 3 }); await w(700); s = await st(p);
    ok(s.on && s.rows >= 30 && s.imgs > 50, `${tag} hovering opens it (${s.rows} rows, ${s.imgs} thumbnails)`);
    const lay = await p.evaluate(() => { const L = [...document.querySelectorAll('.tix-l')].map(l => l.getBoundingClientRect()), x = document.querySelector('#tix').getBoundingClientRect(), t = document.querySelector('#ptags').getBoundingClientRect(), r = document.querySelector('.tix-r').getBoundingClientRect(), n = getComputedStyle(document.querySelector('.tix-n')); return { cols: L.length, sameTop: L.every(q => Math.abs(q.top - L[0].top) < 2), covers: x.top <= t.top && x.bottom >= t.bottom && x.left <= t.left && x.right >= t.right, bottom: x.bottom, rowH: r.height, fs: n.fontSize, tt: n.textTransform, color: n.color, bg: getComputedStyle(document.querySelector('#tix')).backgroundColor } });
    ok(lay.cols === 3 && lay.sameTop && lay.covers && lay.bottom <= 900 && lay.rowH === 41 && lay.fs === '41px' && lay.tt === 'uppercase', `${tag} three columns, covers the small rows, fits the screen (${JSON.stringify(lay)})`);
    const cam = await p.$('#tix .tix-c .tg[data-k="c"]'); ok(!!cam, `${tag} the camera row is there too, small`);
    ok(dark ? lay.bg === 'rgb(0, 0, 0)' && lay.color !== 'rgb(17, 17, 17)' : lay.bg === 'rgb(255, 255, 255)', `${tag} colors follow the theme`);
    const yr = await p.evaluate(() => [...document.querySelectorAll('.tix-r[data-k="y"]')].map(b => +b.dataset.v)); ok(yr.every((y, i) => !i || y < yr[i - 1]), `${tag} years newest first`);
    const sub = await p.evaluate(() => [...document.querySelectorAll('.tix-r[data-k="g"] sup')].map(s => +s.textContent)); ok(sub.every((n, i) => !i || n <= sub[i - 1]), `${tag} subjects by count`);
    const th = await p.evaluate(() => [...document.querySelectorAll('.tix-r')].map(r => [+r.querySelector('sup').textContent, r.querySelectorAll('img').length])); ok(th.every(([n, k]) => k >= 1 && k <= 10) && th.find(x => x[0] > 500)[1] >= 9 && th.every(([n, k]) => k <= n && th.every(([m, j]) => m <= n || j >= k)), `${tag} strip length grows with the count`);
    // moving around inside, over many rows: stays open, no flicker
    const flick = []; for (let y = 0; y < 500; y += 50) { await p.mouse.move(tb.x + 300 + y, tb.y + y, { steps: 2 }); flick.push((await st(p)).on) } ok(flick.every(Boolean), `${tag} moving inside keeps it open`);
    // dim the others
    const r1 = await (await p.$('.tix-r[data-k="p"]')).boundingBox(); await p.mouse.move(r1.x + 40, r1.y + 20); await w(350);
    const dim = await p.evaluate(() => { const a = document.querySelector('.tix-r[data-k="p"]'), b = document.querySelector('.tix-r[data-k="g"]'); return [+getComputedStyle(a).opacity, +getComputedStyle(b).opacity] }); ok(dim[0] > .9 && dim[1] < .5, `${tag} the hovered row stays, the others dim ${dim}`);
    // Escape closes, the page stays
    await p.keyboard.press('Escape'); await w(400); s = await st(p); ok(!s.on && await p.evaluate(() => !document.querySelector('#sheet').hidden), `${tag} Escape closes it, the page stays`);
    // leave closes
    await p.mouse.move(tb.x + 60, tb.y + 14, { steps: 2 }); await w(600); await p.mouse.move(tb.x + 60, 860, { steps: 4 }); await w(700); s = await st(p); ok(!s.on, `${tag} leaving it brings the small rows back`);
    // click a name: filters, closes, marked
    await p.mouse.move(tb.x + 60, tb.y + 14, { steps: 2 }); await w(600);
    const ny = await p.$('.tix-r[data-k="p"][data-v="New York"]'); const nb = await ny.boundingBox(); await p.mouse.click(nb.x + 40, nb.y + 20); await w(900);
    const f = await p.evaluate(() => ({ tg: document.querySelector('.tg.on')?.dataset.v, n: document.querySelectorAll('#pgrid [data-photo]').length })); s = await st(p);
    ok(!s.on && f.tg === 'New York' && f.n > 100 && f.n < 400, `${tag} a name filters the wall like the small one and closes (${JSON.stringify(f)})`);
    await w(500); ok(!(await st(p)).on, `${tag} it stays closed while the hand is still on the rows`);
    await p.mouse.move(tb.x + 60, 860, { steps: 3 }); await w(400); await p.mouse.move(tb.x + 60, tb.y + 14, { steps: 3 }); await w(700); ok(await p.evaluate(() => document.querySelector('.tix-r.on')?.dataset.v === 'New York'), `${tag} out and back in: it opens, the active tag marked`);
  } else {
    await p.touchscreen.tap(tb.x + 40, tb.y + 12); await w(700); s = await st(p); ok(s.on && s.rows >= 30, `${tag} a tap on the rows opens it`);
    const lay = await p.evaluate(() => { const L = [...document.querySelectorAll('.tix-l')].map(l => l.getBoundingClientRect()), r = document.querySelector('.tix-r').getBoundingClientRect(), n = getComputedStyle(document.querySelector('.tix-n')), maxImg = Math.max(...[...document.querySelectorAll('.tix-r')].map(r => r.querySelectorAll('img').length)); return { col: L.every(q => Math.abs(q.left - L[0].left) < 2), gap: Math.round(L[1].top - L[0].bottom), rowH: r.height, fs: n.fontSize, maxImg, wide: document.documentElement.scrollWidth <= innerWidth } });
    ok(lay.col && lay.gap === 30 && lay.rowH === 34 && lay.fs === '33px' && lay.maxImg <= 6 && lay.wide, `${tag} one column, 30px between lists, 6 thumbnails at most (${JSON.stringify(lay)})`);
    await p.touchscreen.tap(200, 120); await w(500); s = await st(p); ok(!s.on, `${tag} a tap outside closes it`);
    await p.touchscreen.tap(tb.x + 40, tb.y + 12); await w(600);
    const it = await p.evaluate(() => { const b = document.querySelector('.tix-r[data-k="y"][data-v="2024"]'); b.scrollIntoView({ block: 'center' }); return 1 }); await w(300);
    const yb = await (await p.$('.tix-r[data-k="y"][data-v="2024"]')).boundingBox(); await p.touchscreen.tap(yb.x + 30, yb.y + 15); await w(900);
    s = await st(p); const f = await p.evaluate(() => document.querySelector('.tg.on')?.dataset.v); ok(!s.on && f === '2024', `${tag} a tap on a name filters and closes (${f})`);
    const cam = await p.$('.tg[data-k="c"]'); if (cam) { const cb = await cam.boundingBox(); await p.touchscreen.tap(cb.x + cb.width / 2, cb.y + cb.height / 2); await w(700) }
    s = await st(p); const c = await p.evaluate(() => document.querySelector('.tg.on[data-k="c"]')?.dataset.v); ok(!cam || (!s.on && c), `${tag} the camera row still works at once (${c})`);
  }
  ok(errs.length === 0, `${tag} no page errors ${errs.join(' | ')}`); await p.close();
}
// About after the capitals
for (const lang of ['en', 'he']) {
  const p = await br.newPage(); await p.setViewport({ width: 1440, height: 900 }); await p.evaluateOnNewDocument(l => localStorage.setItem('lang', l), lang);
  await p.goto(B + 'about/', { waitUntil: 'networkidle2' }); await w(1500);
  const a = await p.evaluate(() => ({ kw: [...document.querySelectorAll('#sheetBody a.kw')].map(x => x.dataset.kw), dd: document.querySelectorAll('#sheetBody .dd').length, text: document.querySelector('#sheetBody').innerText }));
  ok(['tlv', 'ny', 'artlist', 'beats', 'tools', 'skate'].every(k => a.kw.includes(k)), `about ${lang}: all word links (${a.kw.join(',')})`);
  ok(a.dd === 8, `about ${lang}: all 8 drawings (${a.dd})`);
  if (lang === 'en') ok(/i'm Chocho\. my real name is Isac/.test(a.text) && /from Tel Aviv, now living in New York with Adi, Adam and Andy/.test(a.text) && /pressed every button, opened every menu, and checked what every option changes/.test(a.text) && /an AI startup based in New York/.test(a.text), 'about en: the new text shows');
  await p.click('#sheetBody a.kw[data-kw="ny"]'); await w(1200);
  ok(await p.evaluate(() => location.pathname.endsWith('/photos/') && document.querySelector('.tg.on')?.dataset.v === 'New York'), `about ${lang}: "New York" opens the photos of New York`);
  await p.close();
}
console.log(`\n${pass} passed, ${fail} failed`); await br.close();
