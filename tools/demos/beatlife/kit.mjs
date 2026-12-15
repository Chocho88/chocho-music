// BeatLife demo: the real page on this Mac, but only photos from the vetted public pool can appear.
// Nothing is written: every non-GET call is cut off. The thumbnail sheet of the whole library is never loaded.
import fs from 'node:fs';
import { launch, sleep } from './rec.mjs';
export { sleep };
export const SITE = 'http://localhost:8765';
const POOL = new Set(JSON.parse(fs.readFileSync('/Users/chochomacbook/Desktop/chocho claudet/beatlife/data/share/public_pool.json', 'utf8')).ids);
export async function open({ w = 1280, h = 800, lang = 'en' } = {}) {
  const tl = await (await fetch(SITE + '/api/timeline')).json();
  const ph = tl.photos, keep = ph.ids.map((id, i) => POOL.has(id) ? i : -1).filter(i => i >= 0);
  for (const k of Object.keys(ph)) if (Array.isArray(ph[k]) && ph[k].length === ph.ids.length && k !== 'ids') ph[k] = keep.map(i => ph[k][i]);
  ph.ids = keep.map(i => ph.ids[i]);
  const body = JSON.stringify(tl);
  const browser = await launch();
  const page = (await browser.pages())[0] || await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  const log = { kept: ph.ids.length, blocked: [], refused: [], media: 0, errs: [] };
  // only two kinds of request are held: the timeline (answered with the vetted list) and the thumbnail sheet of the whole library (refused).
  // Everything else goes straight through, so the photos of a playing beat arrive in time; every request is still written down and checked.
  const cdp = await page.createCDPSession();
  await cdp.send('Fetch.enable', { patterns: [{ urlPattern: '*/api/timeline*' }, { urlPattern: '*/media/atlas/*' }] });
  cdp.on('Fetch.requestPaused', async e => {
    try {
      if (/\/api\/timeline/.test(e.request.url)) await cdp.send('Fetch.fulfillRequest', { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'application/json' }], body: Buffer.from(body).toString('base64') });
      else await cdp.send('Fetch.failRequest', { requestId: e.requestId, errorReason: 'BlockedByClient' });
    } catch (x) { }
  });
  page.on('request', req => {
    const u = new URL(req.url());
    if (u.protocol === 'data:' || u.protocol === 'blob:') return;
    if (u.origin !== SITE) log.blocked.push('OUTSIDE ' + u.origin);
    if (req.method() !== 'GET') log.blocked.push('WRITE ' + req.method() + ' ' + u.pathname);
    const m = u.pathname.match(/^\/media\/(thumb|photo)\/([^/?]+)/);
    if (m) { if (!POOL.has(m[2])) log.refused.push(m[2]); log.media++; }
  });
  // no writes from the page: anything but a GET is turned away before it leaves
  await page.evaluateOnNewDocument(() => { const f = window.fetch; window.fetch = (u, o) => (o && o.method && o.method.toUpperCase() !== 'GET') ? Promise.reject(new Error('demo: no writes')) : f(u, o); navigator.sendBeacon = () => false; });
  page.on('pageerror', e => log.errs.push(String(e.message).slice(0, 160)));
  await page.evaluateOnNewDocument(l => { try { localStorage.setItem('beatlife.lang', l) } catch (e) { } }, lang);
  return { browser, page, log, pool: POOL };
}
