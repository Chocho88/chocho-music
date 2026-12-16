// shared helpers for the demo recordings: a browser, a screen recorder with real timestamps, a human-ish pointer
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const launch = () => puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new',
  args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist', '--hide-scrollbars'],
});
// records what the page paints, each frame with the time it was painted
export async function recorder(page, dir) {
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const cdp = await page.createCDPSession();
  const frames = []; let n = 0;
  cdp.on('Page.screencastFrame', async f => {
    const name = `f${String(++n).padStart(5, '0')}.jpg`;
    fs.writeFileSync(`${dir}/${name}`, Buffer.from(f.data, 'base64'));
    frames.push({ name, t: f.metadata.timestamp });
    try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) { }
  });
  const marks = [];
  return {
    async start() { await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1 }); },
    mark(label) { marks.push({ label, t: Date.now() / 1000 }); },
    async stop() {
      await sleep(250); await cdp.send('Page.stopScreencast'); await sleep(150);
      const t0 = frames[0].t, end = Date.now() / 1000;
      fs.mkdirSync(`${dir}/seq`, { recursive: true });
      const total = Math.round((end - t0) * 30); let j = 0;
      for (let k = 0; k < total; k++) { const t = t0 + k / 30; while (j + 1 < frames.length && frames[j + 1].t <= t) j++; fs.copyFileSync(`${dir}/${frames[j].name}`, `${dir}/seq/s${String(k).padStart(5, '0')}.jpg`); }
      const out = marks.map(m => ({ label: m.label, t: +(m.t - t0).toFixed(2) }));
      fs.writeFileSync(`${dir}/marks.json`, JSON.stringify({ seconds: +(end - t0).toFixed(2), frames: frames.length, marks: out }, null, 1));
      return { seconds: end - t0, frames: frames.length, marks: out };
    },
  };
}
// frames -> mp4 at a steady 30 fps (frames are repeated, nothing is invented in between)
export function encode(dir, out, w, h, crf = 22) {
  execFileSync('/opt/homebrew/bin/ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', `${dir}/seq/s%05d.jpg`,
    '-vf', `scale=${w}:${h}:flags=lanczos:in_range=pc:out_range=tv,format=yuv420p`, '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', String(crf), '-color_range', 'tv', '-an', '-movflags', '+faststart', out]);
}
// a pointer that travels like a hand: eased, a little time to get there
export function hand(page) {
  let x = 640, y = 400;
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const h = {
    async to(nx, ny, ms = 650) {
      const sx = x, sy = y, a = Date.now();
      for (;;) { const q = Math.min(1, (Date.now() - a) / ms), k = ease(q); await page.mouse.move(sx + (nx - sx) * k, sy + (ny - sy) * k); if (q >= 1) break; await sleep(8); }
      x = nx; y = ny;
    },
    async center(sel, dx = 0, dy = 0) { const b = await page.$eval(sel, e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); return [b[0] + dx, b[1] + dy]; },
    async toEl(sel, ms, dx = 0, dy = 0) { const [a, b] = await h.center(sel, dx, dy); await h.to(a, b, ms); },
    async click(sel, ms, dx = 0, dy = 0) { await h.toEl(sel, ms, dx, dy); await sleep(160); await page.mouse.down(); await sleep(90); await page.mouse.up(); },
    async clickAt(nx, ny, ms) { await h.to(nx, ny, ms); await sleep(160); await page.mouse.down(); await sleep(90); await page.mouse.up(); },
    async drag(dx, ms = 520) { await page.mouse.down(); await sleep(120); const sx = x, a = Date.now(); for (;;) { const q = Math.min(1, (Date.now() - a) / ms); await page.mouse.move(sx + dx * ease(q), y + Math.sin(q * Math.PI) * -6); if (q >= 1) break; await sleep(8); } x = sx + dx; await sleep(90); await page.mouse.up(); },
    get pos() { return [x, y]; },
  };
  return h;
}
// one sheet of evenly spaced frames from a finished video, to look at before handing over
export function sheet(video, out, n = 8, cols = 4, w = 480) {
  const dur = parseFloat(execFileSync('/opt/homebrew/bin/ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video]).toString());
  const sel = Array.from({ length: n }, (_, i) => `lt(prev_pts*TB\\,${(dur * (i + .5) / n).toFixed(3)})*gte(pts*TB\\,${(dur * (i + .5) / n).toFixed(3)})`).join('+');
  execFileSync('/opt/homebrew/bin/ffmpeg', ['-y', '-loglevel', 'error', '-i', video, '-vf', `select='${sel}',scale=${w}:-2,tile=${cols}x${Math.ceil(n / cols)}:padding=6:color=0x222222`, '-frames:v', '1', '-q:v', '3', out]);
  return dur;
}
