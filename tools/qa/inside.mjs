// everything opens inside the site: node inside.mjs <address> [folder for pictures]
import p from 'puppeteer-core';
const U = process.argv[2] || 'http://localhost:4181/', OUT = process.argv[3] || '', sleep = ms => new Promise(r => setTimeout(r, ms)); let n = 0, ok = 0; const bad = [];
const T = (m, v, x = '') => { n++; ok += !!v; console.log(v ? 'PASS' : 'FAIL', m, v ? '' : JSON.stringify(x)) };
const b = await p.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
for (const [l, desk] of [['he', 0], ['en', 1]]) {
  const tag = `${desk ? 'computer' : 'phone'} ${l}`, c = await b.createBrowserContext(), g = await c.newPage(); let tabs = 0; c.on('targetcreated', t => { if (t.type() === 'page') tabs++ });
  await g.setViewport(desk ? { width: 1440, height: 900 } : { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); await g.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]); await g.evaluateOnNewDocument(l => { if (self === top) localStorage.setItem('lang', l) }, l); g.on('pageerror', e => bad.push(e.message));
  for (const page of ['built', 'projects']) {
    await g.goto(U + page + '/', { waitUntil: 'networkidle2' }); await sleep(900);
    const rows = await g.evaluate(() => [...document.querySelectorAll('#sheet a.li')].map(a => ({ t: a.querySelector('.sr').textContent, x: a.dataset.x, go: a.dataset.go, tgt: a.target })));
    T(`${tag} ${page}: all ${rows.length} rows stay in the site`, rows.length > 6 && rows.every(r => (r.x || r.go) && !r.tgt), rows);
    for (const r of rows.filter(r => r.x)) {
      await g.evaluate(x => document.querySelector(`#sheet a.li[data-x="${x}"]`).click(), r.x); await sleep(r.x.startsWith('yt-') ? 3500 : 4000);
      const v = await g.evaluate(() => { const v = document.querySelector('.vw'); if (!v) return null; const f = v.querySelector('iframe').getBoundingClientRect(); return { bar: v.querySelector('.vw-url').textContent, out: v.querySelector('.vw-out')?.href, h: Math.round(f.height), w: Math.round(f.width), side: document.documentElement.scrollWidth - innerWidth, hash: location.hash } });
      const el = await g.$('.vw iframe'), fr = el && await el.contentFrame(), body = fr ? await fr.evaluate(() => ({ n: document.body.innerText.trim().length, els: document.body.querySelectorAll('*').length, err: /Video unavailable|הסרטון אינו זמין|refused|Error 15/i.test(document.body.innerText) })).catch(e => ({ e: String(e) })) : null;
      T(`${tag}: ${r.t} opens inside and works`, v && v.h > 500 && v.side <= 0 && body && body.els > 8 && !body.err, { v, body }); if (OUT) await g.screenshot({ path: `${OUT}/in-${r.x}-${desk ? 'd' : 'p'}.png` });
      await g.evaluate(() => history.back()); await sleep(700); T(`${tag}: ${r.t}: back closes it`, await g.evaluate(pg => !document.querySelector('.vw') && location.pathname.includes(pg), page));
    }
  }
  await g.goto(U + 'kook/', { waitUntil: 'networkidle2' }); await sleep(900); await g.evaluate(() => document.querySelector('a.try').click()); await sleep(5000); const k = await (await g.$('.vw iframe')).contentFrame(); T(`${tag}: KooK's "try me" opens the app inside`, await k.evaluate(() => document.body.innerText.length > 40), ''); if (OUT) await g.screenshot({ path: `${OUT}/in-kook-${desk ? 'd' : 'p'}.png` }); await g.click('.vw-bar button'); await sleep(600); T(`${tag}: the x closes it, back on KooK's page`, await g.evaluate(() => !document.querySelector('.vw') && location.pathname.includes('kook')));
  T(`${tag}: no new tab was opened`, tabs === 0, tabs);
  if (desk) { await g.goto(U + 'built/#tlv-mon', { waitUntil: 'networkidle2' }); await sleep(3500); const f = await (await g.$('.vw iframe')).contentFrame(); T('computer: the game gets the keys at once, on his own address', await g.evaluate(() => document.activeElement.tagName === 'IFRAME') && f.url().startsWith(U + 'tlv-mon/'), f.url()) }
  await c.close();
}
console.log(`${ok} of ${n} passed; errors: ${[...new Set(bad)].join(' | ') || 'none'}`); await b.close();
