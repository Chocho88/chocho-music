// browser + safety net for the KooK demo: every /api call is answered or refused here, nothing reaches the server's paid routes
import puppeteer from 'puppeteer-core';
import { library } from './sample.en.mjs';
import { tz9, watch } from '../en/gate.mjs';
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const SITE = process.env.KOOK_SITE || 'https://kook-neon.vercel.app';
// the window really runs at 16/9 device pixels per point, so a 405 x 720 phone is painted (and recorded) at 720 x 1280
export async function open({ w = 405, h = 720 } = {}) {
  const browser = await puppeteer.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', defaultViewport: null,
    args: ['--mute-audio', '--hide-scrollbars', '--window-size=600,900', '--force-device-scale-factor=1.7777778'],
  });
  const page = (await browser.pages())[0];
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 0, isMobile: true, hasTouch: true });
  await page.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1');
  await page.emulateTimezone(tz9()); await watch(page);
  const log = { api: [], blocked: [], errs: [] };
  await page.setRequestInterception(true);
  const origin = new URL(SITE).origin;
  page.on('request', req => {
    const u = new URL(req.url());
    if (u.protocol === 'data:' || u.protocol === 'blob:') return req.continue();
    if (u.origin !== origin) { log.blocked.push(req.method() + ' ' + u.origin + u.pathname); return req.abort(); }
    if (u.pathname.startsWith('/api/')) {
      log.api.push(req.method() + ' ' + u.pathname);
      if (u.pathname === '/api/auth/session') return req.respond({ status: 200, contentType: 'application/json', body: '{}' });
      if (u.pathname === '/api/health' && req.method() === 'GET' && !u.search) return req.respond({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
      return req.abort();
    }
    if (req.method() !== 'GET') { log.blocked.push(req.method() + ' ' + u.pathname); return req.abort(); }
    req.continue();
  });
  page.on('pageerror', e => log.errs.push(String(e.message).slice(0, 200)));
  await page.evaluateOnNewDocument(lib => {
    // two browser features are swapped for quiet stand-ins, so the app's own buttons can be pressed without side effects:
    // copying does not touch this Mac's real clipboard, and the "hey chef" switch never opens a microphone or sends audio anywhere
    try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { }, readText: async () => '' } }); } catch (e) { }
    class QuietRecognition { start() { } stop() { } abort() { } }
    window.SpeechRecognition = window.webkitSpeechRecognition = QuietRecognition;
    try {
      if (!sessionStorage.getItem('demo-seeded')) {
        localStorage.setItem('kook-library', JSON.stringify(lib));
        localStorage.setItem('kook-lang', 'en'); localStorage.setItem('kook-theme', 'light');
        localStorage.setItem('kook-install-seen', '1');
        sessionStorage.setItem('demo-seeded', '1');
      }
    } catch (e) { }
  }, library);
  return { browser, page, log };
}
