// records the BeatLife demo: the timeline with vetted photos, the lens moving, one beat opened and playing
import { open, sleep, SITE } from './kit.mjs';
import { recorder, encode, hand } from './rec.mjs';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const DRY = process.argv.includes('--dry'), WANT = process.env.BEAT || '';
const DIR = './frames', OUT = './out'; fs.mkdirSync(OUT, { recursive: true });
const { browser, page: p, log } = await open();
await p.goto(SITE + '/', { waitUntil: 'domcontentloaded' }); await sleep(6500);
// find the beats on screen (not recorded)
const found = {};
for (let y = 96; y <= 184; y += 11) for (let x = 110; x <= 1120; x += 6) { await p.mouse.move(x, y); const id = await p.evaluate(() => window.__beatlife.S.hoverBeat && window.__beatlife.S.hoverBeat.id); if (id && !found[id]) found[id] = [x, y]; }
const pick = WANT && found[WANT] ? WANT : Object.keys(found).find(id => found[id][0] > 600 && found[id][0] < 700);
const [bx, by] = found[pick];
// warm up (not recorded): open the beat once so its sound and photos are already in the browser, then close it
try { await p.waitForNetworkIdle({ idleTime: 1500, timeout: 90000 }); } catch (e) { }
await p.mouse.move(bx, by); await sleep(300); await p.mouse.down(); await sleep(90); await p.mouse.up(); await sleep(14000);
await p.evaluate(() => { const b = document.querySelector('#closeBtn, .closeBtn'); if (b) b.click(); }); await sleep(1500); await p.evaluate(() => { if (document.activeElement) document.activeElement.blur(); });
try { await p.waitForNetworkIdle({ idleTime: 1500, timeout: 90000 }); } catch (e) { }
for (let x = 440; x <= 900; x += 4) { await p.mouse.move(x, 262); await sleep(25); }
try { await p.waitForNetworkIdle({ idleTime: 1500, timeout: 90000 }); } catch (e) { }
await p.mouse.move(440, 262); await sleep(1500);
// a visible pointer
await p.evaluate(() => {
  const o = document.createElement('div');
  o.style.cssText = 'position:fixed;left:-11px;top:-11px;width:22px;height:22px;box-sizing:border-box;border-radius:50%;background:rgba(29,29,31,.18);border:2px solid rgba(255,255,255,.95);box-shadow:0 0 0 1.5px rgba(29,29,31,.55);pointer-events:none;z-index:2147483647;transition:scale .12s';
  document.documentElement.appendChild(o);
  addEventListener('pointermove', e => { o.style.translate = e.clientX + 'px ' + e.clientY + 'px' }, true);
  addEventListener('pointerdown', () => { o.style.scale = '.7' }, true); addEventListener('pointerup', () => { o.style.scale = '1' }, true);
});
const h = hand(p); await h.to(440, 262, 50); await sleep(400);
const shots = []; const snap = async n => { if (DRY) await p.screenshot({ path: `${OUT}/dry-${n}.jpg`, type: 'jpeg', quality: 72 }); };
const rec = await recorder(p, DIR); await rec.start();
rec.mark('timeline'); await sleep(1300); await snap('1');
await h.to(640, 262, 1500); await sleep(550); await snap('2');
await h.to(900, 262, 1600); await sleep(650); await snap('3');
rec.mark('beat'); await h.to(bx, by, 1100); await sleep(650); await snap('4');
await p.mouse.down(); await sleep(90); await p.mouse.up(); rec.mark('open'); await sleep(700); await h.to(640, 716, 600);
for (let i = 0; i < 400; i++) { if (await p.evaluate(() => window.__beatlife.player.playing === true)) break; await sleep(50); }
rec.mark('playing'); await sleep(1500); await snap('5'); await sleep(4000); await snap('6'); await sleep(4000); await snap('7'); await sleep(2700); rec.mark('end');
const state = await p.evaluate(() => { const b = window.__beatlife; return { t: b.player && (b.player.time ?? b.player.currentTime ?? null), play: b.S.play, beat: b.S.beat && b.S.beat.id } });
const r = await rec.stop();
console.log(JSON.stringify({ pick, at: [bx, by], state, ...r }));
console.log(JSON.stringify({ ...log, refused: log.refused.length, blocked: [...new Set(log.blocked)] }));
await browser.close();
// the wait for the sound to load is cut out: frames from 0.7 s after the click until just before the beat starts are dropped
const mk = Object.fromEntries(r.marks.map(m => [m.label, m.t])), a = Math.round((mk.open + 0.7) * 30), b = Math.round((mk.playing - 0.1) * 30);
const seq = fs.readdirSync(DIR + '/seq').sort(); let cut = 0;
if (b > a) { for (let k = a; k < b; k++) { fs.rmSync(`${DIR}/seq/${seq[k]}`); cut++; } const left = fs.readdirSync(DIR + '/seq').sort(); left.forEach((f, i) => fs.renameSync(`${DIR}/seq/${f}`, `${DIR}/seq/t${String(i).padStart(5, '0')}.jpg`)); fs.readdirSync(DIR + '/seq').sort().forEach((f, i) => fs.renameSync(`${DIR}/seq/${f}`, `${DIR}/seq/s${String(i).padStart(5, '0')}.jpg`)); }
console.log('cut', cut, 'frames =', (cut / 30).toFixed(2), 's; playing starts in the film at', (mk.open + 0.7 + 0.1).toFixed(2));
if (!DRY) { encode(DIR, OUT + '/demo.mp4', 1280, 800, 21); console.log(execFileSync('/opt/homebrew/bin/ffprobe', ['-v', 'error', '-show_entries', 'format=duration,size', '-of', 'csv=p=0', OUT + '/demo.mp4']).toString().trim()); }
