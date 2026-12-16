// how heavy is the site: bytes by kind, work per second at rest, memory, unused code. phone size, processor slowed 4 times
import p from 'puppeteer-core';
const B = process.argv[2] || 'https://chocho.lol/new/', sl = ms => new Promise(r => setTimeout(r, ms));
const b = await p.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const kind = u => /\.mp3/.test(u) ? 'sound' : /clips\/[pt]\//.test(u) ? 'photos' : /clips\/[ah]\//.test(u) ? 'anime' : /clips\/b\//.test(u) ? 'cut data' : /fonts\//.test(u) ? 'fonts' : /\.js/.test(u) ? 'code' : /\.css/.test(u) ? 'style' : /me\/|demos\/|img\//.test(u) ? 'site pictures' : 'page';
for (const [name, path, act] of [['home', ''], ['photos', 'photos/'], ['about', 'about/'], ['player playing', 'player/#hayu', 1]]) {
  const c = await b.createBrowserContext(), g = await c.newPage(); await g.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const s = await g.createCDPSession(); await s.send('Network.enable'); await s.send('Performance.enable'); await s.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const U = {}, K = {}; let n = 0; s.on('Network.responseReceived', e => { U[e.requestId] = e.response.url }); s.on('Network.loadingFinished', e => { const k = kind(U[e.requestId] || ''); K[k] = (K[k] || 0) + e.encodedDataLength; n++ });
  if (name === 'home') await Promise.all([g.coverage.startJSCoverage({ resetOnNavigation: false }), g.coverage.startCSSCoverage({ resetOnNavigation: false })]);
  await g.goto(B + path, { waitUntil: 'domcontentloaded' }); await sl(3000); const first = Object.values(K).reduce((a, x) => a + x, 0), n1 = n;
  if (act) { const t = await g.$('#xyGo'); if (t) await g.evaluate(() => { const e = document.querySelector('#xyGo'); if (!e.hidden) e.click() }) }
  await sl(17000);
  const M = async () => Object.fromEntries((await s.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value])); const a = await M(); const f = await g.evaluate(async () => { let n = 0, long = 0, l = performance.now(); const t = l; while (performance.now() - t < 8000) { await new Promise(r => requestAnimationFrame(r)); const x = performance.now(); if (x - l > 34) long++; l = x; n++ } return [Math.round(n / 8), long] }); const z = await M(), dt = z.Timestamp - a.Timestamp, pc = k => Math.round((z[k] - a[k]) / dt * 100);
  console.log(`\n== ${name}: first 3 s ${(first / 1e6).toFixed(2)} MB in ${n1} files; after 28 s ${(Object.values(K).reduce((a, x) => a + x, 0) / 1e6).toFixed(1)} MB in ${n} files`);
  console.log('   ', Object.entries(K).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / 1e3).toFixed(0)} KB`).join(', '));
  console.log(`    frames/s ${f[0]}, slow frames ${f[1]} of ${f[0] * 8}; busy ${pc('TaskDuration')}% (script ${pc('ScriptDuration')}, layout ${pc('LayoutDuration')}, style ${pc('RecalcStyleDuration')}); memory ${(z.JSHeapUsedSize / 1e6).toFixed(0)} MB, elements ${z.Nodes}`);
  if (name === 'home') { const [j, cs] = await Promise.all([g.coverage.stopJSCoverage(), g.coverage.stopCSSCoverage()]); for (const e of [...j, ...cs]) if (/app\.js|style\.css/.test(e.url)) { const used = e.ranges.reduce((a, r) => a + r.end - r.start, 0); console.log(`    ${e.url.split('/').pop()}: ${(e.text.length / 1e3).toFixed(0)} KB, used on home ${Math.round(used / e.text.length * 100)}%`) } }
  await c.close();
}
await b.close();
