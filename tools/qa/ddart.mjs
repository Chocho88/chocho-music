// the beat's drawing in the player strip: for several beats, the drawing never overlaps any name and sits left of the middle name
import puppeteer from 'puppeteer-core';
const url = process.argv[2] || 'http://localhost:4180/';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); c ? pass++ : fail++ };
for (const vp of [{ width: 1280, height: 800 }, { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]) {
  const p = await b.newPage(); await p.setViewport(vp); await p.goto(url + 'player/', { waitUntil: 'networkidle2' }); await new Promise(r => setTimeout(r, 2500));
  for (let i = 0; i < 5; i++) {
    const r = await p.evaluate(() => {
      const a = document.querySelector('#dnArt'), ar = a.getBoundingClientRect(), op = +a.style.opacity;
      const items = [...document.querySelectorAll('.dn-i')].map(e => ({ t: e.textContent, r: e.getBoundingClientRect(), w: +getComputedStyle(e).fontWeight }));
      const mid = items.reduce((m, x) => x.w > m.w ? x : m, items[0]);
      const hit = items.filter(x => x.r.right > ar.left + 4 && x.r.left < ar.right - 4 && x.r.width).map(x => x.t);
      return { op, src: a.getAttribute('src'), mid: mid.t, gapToMid: Math.round(mid.r.left - ar.right), hit };
    });
    ok(r.op > .9 && r.src && r.hit.length === 0 && r.gapToMid >= 0 && r.gapToMid < 40, `${vp.width}px "${r.mid}": drawing ${r.src} shown, ${r.gapToMid}px before the name, overlaps ${r.hit.join(',') || 'nothing'}`);
    await p.click('#plNext').catch(() => {}); await p.keyboard.press('ArrowRight').catch(() => {}); await new Promise(r => setTimeout(r, 1800));
  }
  await p.close();
}
console.log(`${pass} of ${pass + fail} passed`); await b.close();
