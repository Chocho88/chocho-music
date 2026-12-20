import puppeteer from 'puppeteer-core';
const BASE = process.argv[2] || 'http://localhost:4181/', PRE = new URL(BASE).pathname, sleep = ms => new Promise(r => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const res = [], bad = []; const t = (n, ok, x = '') => res.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${x ? '  (' + x + ')' : ''}`);
const p = await b.newPage(); await p.setViewport({ width: 1440, height: 900 });
p.on('pageerror', e => bad.push('error ' + e.message)); p.on('response', r => { if (r.status() >= 400 && !/favicon\.ico/.test(r.url())) bad.push(r.status() + ' ' + r.url()) });
await p.goto(BASE + 'player/#hayu', { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep(4500);
await p.mouse.move(1440 * .2, 400, { steps: 3 }); await sleep(1500);
// anime: clips over 10 seconds at the quarter rate, and how close each switch is to BeatLife's cut time
const an = await p.evaluate(() => new Promise(done => { const c = window.__chocho, X = c.XY, a = c.audio, G = c.B.find(b => b.id === 'hayu').g, V = G.an.v['1']; let last = X.anKey; const seen = [], err = []; const t0 = performance.now();
  const f = () => { if (X.anKey !== last) { last = X.anKey; seen.push(X.an.clip[0]); let best = 1e9; for (const tt of V[0]) { const d = a.currentTime - tt; if (Math.abs(d) < Math.abs(best)) best = d } err.push(Math.round(best * 1000)) } if (performance.now() - t0 < 10000) requestAnimationFrame(f); else done({ cuts: seen.length, unique: new Set(seen).size, err, variants: Object.keys(G.an.v).join(','), clips: G.an.clips.length, op: +document.querySelector('#xan').style.opacity }) }; requestAnimationFrame(f) }));
t('player: anime follows BeatLife\'s own quarter cut, no repeats in 10 s, switches within a frame or two of the cut', an.cuts >= 8 && an.unique === an.cuts && an.err.every(e => e > -25 && e < 45) && an.op === 1, JSON.stringify(an));
const bands = []; for (const y of [.1, .3, .7, .9]) { await p.mouse.move(1440 * .2, 796 * y, { steps: 2 }); await sleep(1800); bands.push(await p.evaluate(() => window.__chocho.XY.anKey)) }
t('player: every rate has its own cut', bands.every(k => /^v/.test(k)) && new Set(bands.map(k => k.split(':')[0])).size === 4, bands.join(' '));
await p.mouse.move(1440 * .8, 400, { steps: 3 }); await sleep(2000);
t('player: photos side still plays', await p.evaluate(() => !!window.__chocho.XY.phShown && +document.querySelector('#xph').style.opacity === 1));
await p.keyboard.press('Escape'); await sleep(1200); await sleep(2500);
t('mini player draws on the home page', await p.evaluate(() => { const X = window.__chocho.XY; return String(X.phShown)[0] === 'm' || String(X.anF)[0] === 'm' }));
await p.evaluate(() => window.__chocho.go('built')); await sleep(1500);
const rows = await p.evaluate(() => [...document.querySelectorAll('#sheet .li')].map(a => a.querySelector('.sr').textContent + (a.dataset.peeks ? ' [' + a.dataset.peeks.split('|').length + ' pics]' : '') + (a.dataset.go ? ' >' + a.dataset.go : '') + (a.dataset.x ? ' x:' + a.dataset.x : '')));
t('Things: eight rows, KooK opens its demo, TLV-MON has nine hover pictures, Four Colors and BeatLife are in', rows.length === await p.evaluate(() => window.D.built.length) && rows.some(r => /^BeatLife.*>beatlife/.test(r)) && /^KooK.*>kook/.test(rows[0]) && rows.some(r => /TLV-MON \[9 pics\]/.test(r)) && rows.some(r => /x:four-colors/.test(r)), rows.join(' | '));
const r = await p.$eval('#sheet a.li[data-peeks*="tlv-mon"]', e => { const q = e.getBoundingClientRect(); return [q.left + 80, q.top + q.height / 2] }); await p.mouse.move(r[0], r[1], { steps: 4 }); await sleep(600); const s1 = await p.evaluate(() => document.querySelector('#sheet a.li[data-peeks*="tlv-mon"] .li-p').src); await sleep(1700); const s2 = await p.evaluate(() => document.querySelector('#sheet a.li[data-peeks*="tlv-mon"] .li-p').src);
t('hover: the picture changes while the pointer stays', s1 !== s2 && /tlv-mon/.test(s1));
await p.evaluate(() => document.querySelector('a[data-go="kook"]').click()); await sleep(4000);
t('KooK demo page: video plays, link to the app', await p.evaluate(P => { const v = document.querySelector('.dv video'), l = document.querySelector('.try'); return location.pathname === P + 'kook/' && v.currentTime > 1 && l && /kook-neon/.test(l.href) }, PRE));
await p.goto(BASE + 'built/', { waitUntil: 'networkidle2' }); await sleep(800); await p.evaluate(() => document.querySelector('a[data-x="four-colors"]').click()); await sleep(2500);
const fc = await p.evaluate(() => { const f = document.querySelector('.vw iframe'); return { src: f && new URL(f.src).pathname, title: f && f.contentDocument && f.contentDocument.title, fonts: f && f.contentDocument ? [...f.contentDocument.fonts].filter(x => x.status === 'loaded').length : -1 } });
t('Four Colors opens in the viewer with the site fonts', fc.src === PRE + 'four-colors/' && fc.fonts >= 1, JSON.stringify(fc));
console.log(res.join('\n')); console.log('bad:', [...new Set(bad)].slice(0, 6).join(' | ') || 'none'); console.log(`${res.filter(r => r.startsWith('PASS')).length} of ${res.length} passed`); await b.close();
