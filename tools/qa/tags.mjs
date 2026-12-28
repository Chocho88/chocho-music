// the photos' subjects, places and years (content/photos/tags.json): every photo is on the wall and can be found by each of its tags. node tools/qa/tags.mjs [BASE] [folder for pictures]
import puppeteer from 'puppeteer-core';
const B = process.argv[2] || 'http://localhost:4181/new/', OUT = process.argv[3];
const br = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' });
let fail = 0; const ok = (c, m) => { if (!c) fail++; console.log((c ? 'ok   ' : 'FAIL ') + m) }, w = ms => new Promise(r => setTimeout(r, ms));
for (const [dev, vp] of [['desk', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
  const p = await br.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.setViewport(vp);
  await p.evaluateOnNewDocument(() => localStorage.setItem('lang', 'he'));
  await p.goto(B + 'photos/', { waitUntil: 'networkidle2' }); await w(900);
  if (OUT) await p.screenshot({ path: `${OUT}/${dev}-rows.png` });
  const r = await p.evaluate(dev => {      // the photos from the page's own data; every word is clicked, and the wall must hold exactly the photos that carry it
    const H = window.D.ph, L = H.own.map(x => ({ g: x.g.map(t => t[0]), p: x.p && x.p[0], c: x.c, y: x.y })).concat(H.list.map(x => ({ g: x[3].map(i => H.g[i][0]), p: x[4] < 0 ? null : H.p[x[4]][0], c: x[5] < 0 ? null : H.c[x[5]], y: x[6] })));
    const shown = () => [...document.querySelectorAll('#pgrid [data-photo]')].map(b => +b.dataset.photo), all = shown(), q = (k, v) => document.querySelector(`#ptags .tg[data-k="${k}"][data-v="${CSS.escape(String(v))}"]`), miss = new Set(), bad = [];
    for (const x of L) for (const [k, v] of [...x.g.map(t => ['g', t]), ['p', x.p], ['y', x.y]]) if (v && !q(k, v)) miss.add(v);
    const words = [...document.querySelectorAll('#ptags .tg')].map(b => [b.dataset.k, b.dataset.v]), h = document.querySelector('#ptags').offsetHeight;
    if (dev === 'desk') for (const [k, v] of words) { q(k, v).click(); const s = new Set(shown()), want = L.filter(x => k === 'g' ? x.g.includes(v) : String(x[k]) === v).length; if (s.size !== want || !want || [...s].some(i => k === 'g' ? !L[i].g.includes(v) : String(L[i][k]) !== v)) bad.push(`${v} ${s.size}/${want}`); q(k, v).click() }
    return { n: L.length, wall: new Set(all).size, back: shown().length, miss: [...miss], bad, tags: words.length, none: L.filter(x => !x.g.length).length, h, music: L.filter(x => x.g.includes('music')).length };
  }, dev);
  ok(r.wall === r.n && r.back === r.n, `${dev}: all ${r.n} photos are on the wall`); ok(!r.miss.length && !r.bad.length, `${dev}: every subject, place and year has a word, and each word finds its photos (${r.tags} words, ${r.none} photos without a subject) ${r.miss} ${r.bad}; rows ${r.h}px`);
  if (dev === 'phone') ok(r.h < 190, `phone: the quiet rows stay four lines (${r.h}px)`);
  if (dev === 'desk') { const b = await (await p.$('#ptags')).boundingBox(); await p.mouse.move(b.x + b.width - 60, b.y + 14, { steps: 3 }) } else await p.tap('#ptags .tg');
  await w(1800); const t = await p.evaluate(() => { const x = document.querySelector('#tix'), s = new Set([...x.querySelectorAll('[data-k]')].map(b => b.dataset.k + b.dataset.v)); return { words: s.size, bottom: x.getBoundingClientRect().bottom, side: document.documentElement.scrollWidth > innerWidth } });
  ok(t.words === r.tags, `${dev}: the big index has all ${t.words} words`); if (dev === 'desk') ok(t.bottom <= 900, `desk: it fits the screen (${Math.round(t.bottom)})`); ok(!t.side, `${dev}: nothing overflows sideways`);
  if (OUT) await p.screenshot({ path: `${OUT}/${dev}-index.png` });
  await p.evaluate(() => { const b = document.querySelector('#tix [data-k="g"][data-v="music"]'); b.click() }); await w(1500);
  const m = await p.evaluate(() => [document.querySelector('#ptags .tg.on')?.dataset.v, document.querySelectorAll('#pgrid [data-photo]').length]); ok(m[0] === 'music' && m[1] === r.music, `${dev}: a word in the index filters the wall (${m})`);
  if (OUT) await p.screenshot({ path: `${OUT}/${dev}-music.png` }); ok(!errs.length, `${dev}: no errors ${errs}`); await p.close();
}
await br.close(); console.log(fail ? `${fail} failed` : 'all ok'); process.exit(fail ? 1 : 0);
