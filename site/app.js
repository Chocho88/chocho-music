/* chocho.lol - one page: living letters, reveal on hover, sheets, the player, the XY clips page.
   Data comes from build.js (window.D), the line logo from site/logo/chocho-line.json (window.LINE).
   Per-beat files (clips/b/<beat>.json) come from BeatLife via tools/beatlife/export.py. */
(() => {
'use strict';
const D = window.D, LINE = window.LINE, B = D.beats, P = D.photos, PRE = D.prefix;
const u = p => PRE + p;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild };
const I = {
  play: '<svg width="18" height="18" viewBox="0 0 18 18"><path d="M5 2.8v12.4L15.2 9z" fill="currentColor"/></svg>',
  pause: '<svg width="18" height="18" viewBox="0 0 18 18"><path d="M4.5 3h3v12h-3zM10.5 3h3v12h-3z" fill="currentColor"/></svg>',
  next: '<svg width="18" height="18" viewBox="0 0 18 18"><path d="M3 3.2v11.6L11 9zM12.5 3h2.2v12h-2.2z" fill="currentColor"/></svg>',
  x: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 4l10 10M14 4 4 14"/></svg>',
  l: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4 6 9l5 5"/></svg>',
  r: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m7 4 5 5-5 5"/></svg>',
  back: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 10H4M9 5l-5 5 5 5"/></svg>',
  copy: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 3.5v-1h-8v8h1"/></svg>',
  ok: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3.5 8.5 3 3 6-7"/></svg>'
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const bi = (en, he) => `data-en="${esc(en)}" data-he="${esc(he)}"`;
const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
const clampI = (i, n) => Math.max(0, Math.min(n - 1, i));

/* ---------- content ---------- */
const SECTIONS = [
  { id: 'player', en: 'Player', he: 'נגן', tint: '#e39a2c', has: B.length },
  { id: 'built', en: 'Things', he: 'דברים', tint: '#6f62ee', has: D.built.length },
  { id: 'adam', en: 'Adam', he: 'אדם', tint: '#4f9be6', has: D.adam.length },
  { id: 'photos', en: 'Photos', he: 'תמונות', tint: '#2f9d63', has: P.length },
  { id: 'projects', en: 'Music & sound', he: 'מוזיקה וסאונד', tint: '#ea6f2e', has: D.projects.length },
  { id: 'about', en: 'About', he: 'מי אני', tint: '#8d877c', has: D.about.en.length }
].filter(s => s.has);
const SEC = Object.fromEntries(SECTIONS.map(s => [s.id, s]));
const ART = D.articles || {};
// the list of all beats is a page of the player (opened from the title in the player pill); it carries the player's name
const pageOf = id => SEC[id] && id !== 'player' ? SEC[id] : ART[id] || (id === 'music' ? SEC.player : null);
const pageRows = list => list.map(r => ({ en: r.en, he: r.he, den: r.den, dhe: r.dhe, m: r.y, href: r.x ? u(r.x + '/') : r.url, ext: r.ext, x: r.x, art: r.art, peek: r.imgs && r.imgs.length ? r.imgs[0] : r.img, peeks: r.imgs && r.imgs.length > 1 ? r.imgs : null }));
const ROWS = {
  music: full => (full ? B : B.slice(0, 10)).map((b, i) => ({ t: b.t, m: [b.y, fmt(b.d)].filter(Boolean).join(' · '), beat: i, peek: b.c ? u(b.c) : null })),
  built: () => pageRows(D.built), adam: () => pageRows(D.adam),
  projects: full => pageRows(D.projects).concat(!full && D.produced ? [{ en: 'Productions', he: 'הפקות', href: u('projects/'), art: 'projects' }] : [])
};
function rows(id, full) {
  return '<div class="rows">' + ROWS[id](full).map((r, i) => {
    const tag = r.href ? 'a' : 'button';
    const at = r.href ? `href="${esc(r.href)}"${r.ext ? ' target="_blank" rel="noopener"' : ''}${r.x ? ` data-x="${esc(r.x)}"` : ''}${r.art ? ` data-go="${esc(r.art)}"` : ''}` : `data-beat="${r.beat}"`;
    const tx = r.t != null ? `data-t="${esc(r.t)}"` : bi(r.en, r.he);
    return `<${tag} class="li" ${at} ${r.peek ? `data-peek="${esc(r.peek)}"` : ''}${r.peeks ? ` data-peeks="${esc(r.peeks.join('|'))}"` : ''} style="--n:${Math.min(i, 14)}"><span class="lt lv" ${tx} data-d0="${60 + Math.min(i, 16) * 38}"></span>${r.m ? `<span class="lm">${r.m}</span>` : ''}${full && r.den ? `<span class="ld" ${bi(r.den, r.dhe)}></span>` : ''}</${tag}>`
  }).join('') + '</div>'
}
const pim = (p, th) => { const f = th ? p.t : p.u; return (/^clips\/[pta]\//.test(f) ? D.media : PRE) + f.split('/').map(encodeURIComponent).join('/') };
const order = [7, 19, 31, 44, 3, 58, 12, 26, 39, 51, 9, 22, 35, 47, 60, 16].map(i => i % Math.max(1, P.length));
// photos page: quiet rows of words filter the wall. One choice per row (subject, place, camera, year); they add up.
const PF = { g: null, p: null, c: null, y: null }; let PV = P.map((_, i) => i);
const pMatch = p => (!PF.g || p.g.some(t => t[0] === PF.g)) && (!PF.p || (p.p && p.p[0] === PF.p)) && (!PF.c || p.c === PF.c) && (!PF.y || p.y === PF.y);
function tagRows() {
  const count = (get) => { const m = new Map(); for (const p of P) for (const v of get(p)) { const e = m.get(v[0]) || [v, 0]; e[1]++; m.set(v[0], e) } return [...m.values()].sort((a, b) => b[1] - a[1]) };
  const row = (k, list, max) => list.length > 1 ? `<div class="tgs">${list.slice(0, max).map(([v]) => `<button class="tg${PF[k] === v[0] ? ' on' : ''}" data-k="${k}" data-v="${esc(v[0])}" aria-pressed="${PF[k] === v[0]}" ${bi(v[0], v[1])}></button>`).join('')}</div>` : '';
  return row('g', count(p => p.g), 16) + row('p', count(p => p.p ? [p.p] : []), 12) + row('c', count(p => p.c ? [[p.c, p.c]] : []), 6)
    + row('y', count(p => p.y ? [[p.y, String(p.y)]] : []).sort((a, b) => b[0][0] - a[0][0]), 12)
}
const PORD = P.map((p, i) => [i, (p.r == null ? .5 : p.r) + Math.random() * .35]).sort((a, b) => b[1] - a[1]).map(x => x[0]);   // rating (0..1) plus luck
function grid() {
  PV = PORD.filter(i => pMatch(P[i]));
  const W = Math.min(innerWidth, 1720) - 16, n = Math.max(2, Math.min(8, Math.round(W / (innerWidth < 700 ? 124 : 214)))), cols = Array.from({ length: n }, () => ({ h: 0, html: '' }));
  PV.forEach((i, k) => {       // each photo goes to the column that is shortest so far
    let c = cols[0]; for (const x of cols) if (x.h < c.h - 1e-6) c = x; c.h += P[i].h / P[i].w;
    c.html += `<button data-photo="${i}" aria-label="Photo ${k + 1}" style="--n:${Math.min(k, 20)}"><img src="${pim(P[i], 1)}" width="${P[i].w}" height="${P[i].h}" alt="" loading="lazy" decoding="async"></button>`
  });
  return cols.map(c => `<div class="mcol">${c.html}</div>`).join('')
}
let gridW = innerWidth; addEventListener('resize', () => { const g = $('#pgrid'); if (g && Math.abs(innerWidth - gridW) > 60) { gridW = innerWidth; g.innerHTML = grid() } });
document.addEventListener('click', e => {
  const b = e.target.closest('.tg'); if (!b) return; const k = b.dataset.k, v = k === 'y' ? +b.dataset.v : b.dataset.v;
  PF[k] = PF[k] === v ? null : v; const tg = $('#ptags'), g = $('#pgrid'); if (!tg || !g) return;
  tg.innerHTML = tagRows(); fill(tg); g.innerHTML = grid(); sheet.scrollTop = Math.min(sheet.scrollTop, tg.offsetTop); const again = tg.querySelector(`.tg[data-k="${k}"][data-v="${CSS.escape(String(v))}"]`); if (again && keys) again.focus()
});
// a demo: a short silent video of the thing running on sample data; the lines beside it follow the video, and a line jumps the video to its moment
function demoView(d) {
  return `${d.en ? `<p class="dl" ${bi(d.en, d.he || d.en)}></p>` : ''}${d.url ? `<a class="dlink" href="${esc(d.url)}" target="_blank" rel="noopener"><span>${esc(d.url.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</span><svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true"><path d="M4 11 11 4M5.2 4H11v5.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></a>` : ''}<div class="demo${d.h > d.w ? ' tall' : ''}"><button class="dv" id="demoV" aria-label="Play" style="aspect-ratio:${d.w}/${d.h}"><video src="${esc(d.src)}" ${d.poster ? `poster="${esc(d.poster)}"` : ''} muted playsinline loop autoplay preload="metadata"></video></button>
  <ol class="steps" id="demoS">${d.steps.map((st, i) => `<li><button class="st" data-t="${+st.t || 0}" ${bi(st.en, st.he || st.en)} style="--n:${i}"></button></li>`).join('')}</ol></div>`
}
function demoInit() {
  const b = $('#demoV'), v = b && $('video', b), list = $('#demoS'); if (!v) return; const st = $$('.st', list);
  const mark = () => { let on = -1; st.forEach((el, i) => { if (v.currentTime + .05 >= +el.dataset.t) on = i }); st.forEach((el, i) => el.classList.toggle('on', i === on)) };
  v.addEventListener('timeupdate', mark); mark();
  b.onclick = () => { v.paused ? v.play().catch(() => { }) : v.pause() };
  list.onclick = e => { const el = e.target.closest('.st'); if (!el) return; v.currentTime = +el.dataset.t; v.play().catch(() => { }) };
  if (calm) { v.removeAttribute('autoplay'); v.pause() }
}
// the songs he produced for other artists, under the projects: the words are his, from the old site
function productions() {
  const R = D.produced, dark = matchMedia('(prefers-color-scheme:dark)').matches;
  return `<div class="prod"><h2 class="lv" ${bi('Productions', 'הפקות')} data-b="560" data-a="200" data-st="30" data-d0="200"></h2>
  <p class="ld"><span ${bi('Songs I produced for other artists', 'שירים שהפקתי לאמנים אחרים')}></span>${R.playlist ? ` · <a href="${esc(R.playlist)}" target="_blank" rel="noopener" ${bi('full playlist on Spotify', 'הפלייליסט המלא בספוטיפיי')}></a>` : ''}</p>
  ${R.artists.map(a => `<h3 dir="auto">${esc(a.name)}</h3>${a.tracks.map(t => `<iframe class="sp" src="https://open.spotify.com/embed/track/${encodeURIComponent(t.id)}?theme=${dark ? 0 : 1}" title="${esc(t.title)}" height="80" loading="lazy" allow="encrypted-media; clipboard-write"></iframe>`).join('')}`).join('')}</div>`
}
function content(id, full) {
  if (id === 'player') return rows('music', false);
  if (id === 'projects' && full && D.produced) return rows(id, full) + productions();
  if (ROWS[id]) return rows(id, full);
  if (id === 'photos') return full ? `<div class="tags" id="ptags">${tagRows()}</div><div class="masonry" id="pgrid">${grid()}</div>`
    : `<div class="thumbs">${[...new Set(order)].slice(0, 9).map((i, n) => `<button data-photo="${i}" aria-label="Photo ${i + 1}" style="--n:${n}"><img src="${pim(P[i], 1)}" alt=""></button>`).join('')}</div>`;
  if (id === 'about') {
    const A = D.about;
    return full ? `<div class="about">${D.me ? `<button class="me" id="me" aria-label="Play" aria-pressed="false"><span class="me-bg" style="background-image:url(${esc(D.me.bg)})"></span><img class="me-fg" src="${esc(D.me.fg)}" width="1200" height="900" alt="Chocho" decoding="async"></button>` : ''}${A.en.map((_, i) => `<p class="ap lv" ${bi(A.en[i], A.he[i] || A.en[i])} data-b="320" data-a="380" data-st="3" data-d0="${120 + i * 120}" style="--n:${i + 1}"></p>`).join('')}
    ${A.mail ? `<div class="mail" style="--n:4"><span>${esc(A.mail)}</span><button class="copy" id="copy" aria-label="Copy email">${I.copy}</button></div>` : ''}
    <div class="links" style="--n:5">${A.links.map(l => `<a href="${esc(l[2])}" target="_blank" rel="noopener" ${bi(l[0], l[1])}></a>`).join('')}</div></div>`
      : `<p class="ap lv" ${bi(A.en[0], A.he[0] || A.en[0])} data-b="320" data-a="380" data-st="5" data-d0="60"></p>`;
  }
  if (ART[id] && ART[id].demo) return demoView(ART[id].demo);
  if (ART[id]) return `<div class="art" dir="${lang === 'he' && ART[id].htmlHe ? 'rtl' : 'ltr'}">${lang === 'he' && ART[id].htmlHe ? ART[id].htmlHe : ART[id].html}</div>`;
  return '';
}

/* ---------- living letters ---------- */
let lang = 'en'; try { lang = localStorage.getItem('lang') || ((navigator.language || '').startsWith('he') ? 'he' : 'en') } catch (e) { lang = (navigator.language || '').startsWith('he') ? 'he' : 'en' }
const LV = { home: [], rev: [], sheet: [] }; let ACT = [], dirty = true, awake = 0;
const wake = () => { awake = performance.now() };
const HEB = /[֐-׿]/, LAT = /[A-Za-zÀ-ɏ0-9]/;
// words in the About text that open a place on the site (each one once, at its first appearance). `to` is the page, `pf` a photo filter.
const KW = [
  { id: 'beats', en: 'beats', he: 'ביטים', to: 'player' },
  { id: 'artlist', en: 'artlist', he: 'ארטליסט', to: 'artlist' },
  { id: 'tools', en: 'tools', he: 'כלים', to: 'built' },
  { id: 'ny', en: 'new york', he: 'ניו יורק', to: 'photos', pf: { p: 'New York' } },
  { id: 'skate', en: 'skater', he: 'סקייטר', to: 'photos', pf: { g: 'Skate' } }
];
let kwSeen = new Set();
function kwFind(tokens) {
  const out = {}, low = tokens.map(t => t.toLowerCase());
  for (const k of KW) {
    if (kwSeen.has(k.id)) continue; const parts = k[lang].split(' ');
    for (let i = 0; i + parts.length <= low.length; i++) {
      const at = parts.map((pt, j) => { const x = low[i + j].indexOf(pt), end = x + pt.length; return x >= 0 && x <= (lang === 'he' ? 1 : 0) && !/[a-z\u0590-\u05ff]/.test(low[i + j].slice(end)) && !out[i + j] ? [x, end] : null });
      if (at.every(Boolean)) { at.forEach((r, j) => { out[i + j] = { k, s: r[0], e: r[1] } }); kwSeen.add(k.id); break }
    }
  }
  return out
}
document.addEventListener('click', e => {
  const a = e.target.closest('a.kw'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; const k = KW.find(x => x.id === a.dataset.kw); if (!k) return;
  e.preventDefault(); if (k.pf) { PF.g = PF.p = PF.c = PF.y = null; Object.assign(PF, k.pf) } go(k.to)
});
// a word of two parts ("new york") lights up as one
document.addEventListener('pointerover', e => { const a = e.target.closest && e.target.closest('a.kw'); for (const x of $$('a.kw.hot')) x.classList.toggle('hot', false); if (a) for (const x of $$('a.kw')) if (x.dataset.kw === a.dataset.kw) x.classList.add('hot') });
function fill(root) { $$('[data-en]', root).forEach(el => { if (!el.classList.contains('lv')) el.textContent = el.dataset[lang] }) }
function liven(root, key) {
  $$('.lv', root).forEach(el => {
    const text = el.dataset.t != null ? el.dataset.t : el.dataset[lang]; if (text == null) return;
    const b = +el.dataset.b || 300, a = +el.dataset.a || 440, ix = el.dataset.ix != null ? +el.dataset.ix : -1, st = +el.dataset.st || 9, d0 = +el.dataset.d0 || 100; let n = 0;
    // a title in the other script keeps its own reading direction, but stays on the page's side
    const strong = (text.match(/[֐-׿A-Za-z]/) || [''])[0], ed = strong ? (HEB.test(strong) ? 'rtl' : 'ltr') : null;
    if (ed && ed !== document.documentElement.dir) { el.dir = ed; el.style.textAlign = document.documentElement.dir === 'rtl' ? 'right' : 'left' } else { el.removeAttribute('dir'); el.style.textAlign = '' }
    el.textContent = ''; el.appendChild(h(`<span class="sr">${esc(text)}</span>`));
    const kws = el.classList.contains('ap') && key === 'sheet' ? kwFind(text.split(' ')) : null;
    text.split(' ').forEach((wd, wi, arr) => {
      const w = document.createElement('span'); w.className = 'wd'; w.setAttribute('aria-hidden', 'true');
      const wdir = HEB.test(wd) ? 'rtl' : LAT.test(wd) ? 'ltr' : null; if (wdir) w.dir = wdir;   // letters are separate boxes: each word needs its own direction
      const kw = kws && kws[wi]; let box = w, ci = 0;
      if (kw) w.removeAttribute('aria-hidden');
      for (const c of wd) {
        const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; s.style.setProperty('--d', d0 + (n++) * st);
        if (kw) {   // only the letters of the word itself are the link; a Hebrew prefix or a comma stays outside it
          s.setAttribute('aria-hidden', 'true');
          if (ci === kw.s) { box = document.createElement('a'); box.className = 'kw'; box.href = u(kw.k.to + '/'); box.dataset.kw = kw.k.id; box.setAttribute('aria-label', kw.k[lang]); box.style.setProperty('--d', d0 + n * st); w.appendChild(box) }
          (ci >= kw.s && ci < kw.e ? box : w).appendChild(s); ci++
        } else w.appendChild(s);
        LV[key].push({ el: s, b, a, ix, w: 100, cx: 0, cy: 0, last: 0 })
      }
      el.appendChild(w); if (wi < arr.length - 1) el.appendChild(document.createTextNode(' '))
    })
  });
  act()
}
function act() { ACT = openId ? LV.sheet : LV.home.concat(LV.rev); dirty = true; wake() }
function measure() { dirty = false; for (const l of ACT) { const r = l.el.getBoundingClientRect(); l.cx = r.left + r.width / 2; l.cy = r.top + r.height / 2 } }
addEventListener('resize', () => { dirty = true; wake() }); addEventListener('scroll', () => { dirty = true; wake() }, { passive: true });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { dirty = true; wake() });

/* ---------- home: index and reveal ---------- */
const index = $('#index'), rev = $('#rev'), sheet = $('#sheet'), sbody = $('#sheetBody'), home = $('#home'), glow = $('#glow');
SECTIONS.forEach((s, i) => index.appendChild(h(`<a class="ix lv" href="${u(s.id + '/')}" data-id="${s.id}" data-ix="${i}" data-b="280" data-a="520" data-st="17" data-d0="${140 + i * 75}" ${bi(s.en, s.he)}></a>`)));
const ixs = $$('.ix', index); let focusId = null, focusIx = -1, lastPT = 'mouse', keys = false;
addEventListener('keydown', e => { if (e.key === 'Tab' || e.key.startsWith('Arrow') || e.key === 'Escape') { keys = true; document.documentElement.classList.remove('quiet') } }, true);
addEventListener('pointerdown', () => { keys = false; document.documentElement.classList.add('quiet') }, true);
const focusOn = el => { if (el) el.focus({ preventScroll: true }) };
function setFocus(id) {
  if (focusId === id) return; focusId = id; focusIx = SECTIONS.findIndex(s => s.id === id);
  ixs.forEach(a => a.classList.toggle('foc', a.dataset.id === id));
  rev.innerHTML = id ? content(id, false) : ''; fill(rev); LV.rev = []; liven(rev, 'rev'); markBeat();
  if (id) { glow.style.setProperty('--t', SEC[id].tint); glow.classList.add('on') } else glow.classList.remove('on');
}
ixs.forEach(el => {
  el.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') setFocus(el.dataset.id) });
  el.addEventListener('focus', () => { if (lastPT !== 'touch') setFocus(el.dataset.id) });
  el.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault();
    if (lastPT === 'touch' && focusId !== el.dataset.id) { setFocus(el.dataset.id); setTimeout(() => rev.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' }), 120); return }
    go(el.dataset.id)
  });
});

/* ---------- routes: real paths (/music/, /clips/ ...), moved between without a reload so the music keeps playing ---------- */
const routeOf = () => { let p = location.pathname; if (p.startsWith(PRE)) p = p.slice(PRE.length); return decodeURIComponent(p.replace(/\/+$/, '').split('/')[0] || '') };
let depth = 0;
function go(id) { if (routeOf() !== id) { try { history.pushState({ n: ++depth }, '', u(id ? id + '/' : '')) } catch (e) { location.href = u(id ? id + '/' : ''); return } } fromRoute() }
function up(parent) { if (history.state && history.state.n) history.back(); else { try { history.replaceState(null, '', u(parent ? parent + '/' : '')) } catch (e) { } fromRoute() } }
function fromRoute() {
  const id = routeOf(), hash = decodeURIComponent(location.hash.slice(1));
  if (D.x[hash]) vwOpen(hash); else vwClose();
  if (id === 'player') { closeSheet(true); xyOpen() } else { xyClose(); if (pageOf(id)) openSheet(id); else closeSheet() }
  setTitle()
}
function setTitle() {
  const id = routeOf(), me = lang === 'he' ? "צ'וצ'ו" : 'Chocho', s = SEC[id] || pageOf(id);
  document.title = s ? s[lang] + ' - ' + me : me
}
addEventListener('popstate', fromRoute); addEventListener('hashchange', fromRoute);
document.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.defaultPrevented) return;
  const a = e.target.closest('a[data-go],a[data-x]'); if (!a) return; e.preventDefault();
  if (a.dataset.x) { try { history.pushState({ n: ++depth, x: 1 }, '', location.pathname + '#' + a.dataset.x) } catch (_) { } vwOpen(a.dataset.x) } else go(a.dataset.go)
});

/* ---------- page: opens from the point that was touched, closes back into its word ---------- */
let openId = null, origin = [innerWidth / 2, innerHeight / 2], mx = -1e4, my = -1e4, pact = false;
addEventListener('pointerdown', e => { lastPT = e.pointerType; origin = [e.clientX, e.clientY]; mx = e.clientX; my = e.clientY; pact = true; wake() }, true);
const circle = r => `circle(${r}px at ${origin[0]}px ${origin[1]}px)`;
function reveal(el) { if (calm) return; el.style.transition = 'none'; el.style.clipPath = circle(0); void el.offsetWidth; el.style.transition = ''; el.style.clipPath = circle(Math.hypot(innerWidth, innerHeight)); setTimeout(() => { if (!el.hidden) el.style.clipPath = '' }, 700) }
function conceal(el, id, done) {
  if (calm) return done(); const w = index.querySelector(`[data-id="${id}"]`);
  if (w) { const r = w.getBoundingClientRect(); origin = [lang === 'he' ? r.right - 40 : r.left + 40, r.top + r.height / 2] } else origin = [innerWidth / 2, innerHeight / 2];
  el.style.transition = 'none'; el.style.clipPath = circle(Math.hypot(innerWidth, innerHeight)); void el.offsetWidth; el.style.transition = ''; el.style.clipPath = circle(0); setTimeout(done, 660)
}
function renderSheet() {
  const t = $('#sheetTitle'), s = pageOf(openId); t.dataset.en = s.en; t.dataset.he = s.he; sbody.innerHTML = content(openId, true); fill(sbody); LV.sheet = []; kwSeen = new Set(); liven(sheet, 'sheet'); markBeat();
  const c = $('#copy'); if (c) c.onclick = copyMail; demoInit()
}
function openSheet(id) {
  if (openId === id) return; const first = !openId; openId = id; renderSheet();
  sheet.dataset.id = id; sheet.hidden = false; sheet.scrollTop = 0; home.inert = true; peekOff(); if (first) reveal(sheet);
  focusOn($('#back'));
}
function closeSheet(now) {
  if (!openId) return; const id = ART[openId] ? ART[openId].back : openId === 'music' ? 'player' : openId; openId = null; home.inert = false; act();
  const end = () => { if (!openId) { sheet.hidden = true; sheet.style.clipPath = ''; sbody.innerHTML = ''; LV.sheet = [] } };
  if (now) end(); else conceal(sheet, id, end);
  const el = index.querySelector(`[data-id="${id}"]`); if (el && !now) focusOn(el);
}
sheet.addEventListener('scroll', () => { dirty = true; wake() }, { passive: true });
$('#back').innerHTML = $('#xyBack').innerHTML = I.back;
$('#back').onclick = () => up(ART[openId] ? ART[openId].back : '');

/* ---------- in-site viewer: his own pages, each also lives at chocho.lol/<slug>/ ---------- */
let vw = null;
function vwOpen(id) {
  if (vw && vw.dataset.id === id) return; vwClose(); try { audio.pause() } catch (e) { }
  document.documentElement.classList.remove('hascur');
  vw = h(`<div class="vw" role="dialog" aria-modal="true" data-id="${esc(id)}"><div class="vw-bar"><button aria-label="Close">${I.x}</button><span class="vw-url">chocho.lol/<b>${esc(id)}</b></span></div><iframe src="${u(encodeURIComponent(id) + '/')}" title="${esc(D.x[id] || id)}" allow="fullscreen"></iframe></div>`);
  document.body.appendChild(vw); requestAnimationFrame(() => vw && vw.classList.add('show'));
  $('button', vw).onclick = () => { if (history.state && history.state.x) history.back(); else { try { history.replaceState(history.state, '', location.pathname + location.search) } catch (e) { } vwClose() } };
  $('button', vw).focus();
}
function vwClose() { if (!vw) return; const el = vw; vw = null; el.classList.remove('show'); setTimeout(() => el.remove(), 300); if (fine) document.documentElement.classList.add('hascur') }
addEventListener('keydown', e => { if (e.key !== 'Escape' || lb) return; if (vw) $('button', vw).click(); else if (XY.on) $('#xyBack').click(); else if (openId) $('#back').click(); else if (focusId) setFocus(null) });

/* ---------- language ---------- */
function applyLang() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
  fill(document); $('#lang').textContent = lang === 'he' ? 'EN' : 'עב'; $('#lang').setAttribute('aria-label', lang === 'he' ? 'English' : 'עברית');
  LV.home = []; liven(index, 'home'); const f = focusId; focusId = null; setFocus(f); if (openId) renderSheet(); setTitle(); miniPlace(false)
}
$('#lang').onclick = () => { lang = lang === 'he' ? 'en' : 'he'; try { localStorage.setItem('lang', lang) } catch (e) { } applyLang() };

/* ---------- audio ---------- */
const audio = new Audio(); audio.preload = 'none'; let cur = -1, beatPulse = 0, shuffle = false;
const player = $('#player'), plPlay = $('#plPlay'), hdPlay = $('#hdPlay');
plPlay.innerHTML = hdPlay.innerHTML = $('#xyGo').innerHTML = I.play; $('#plNext').innerHTML = I.next;
function markBeat() { $$('.li[data-beat]').forEach(r => { const on = +r.dataset.beat === cur; r.classList.toggle('on', on); if (!on) r.style.removeProperty('--pr') }) }
// the beat's own file from BeatLife: the grid on its real drum hits, loudness, the photo order and the anime deck
function gridOf(i) {
  const b = B[i]; if (!b || !b.v || b.g || b.gp) return;
  b.gp = fetch(u('clips/b/' + encodeURIComponent(b.id) + '.json')).then(r => r.ok ? r.json() : null).then(d => { if (d && d.g && d.g.length > 8) b.g = d }).catch(() => { })
}
function load(i) { cur = i; audio.src = D.audio + encodeURIComponent(B[i].f); $('#plTitle').textContent = B[i].t; if (!player.classList.contains('show')) { player.classList.add('show'); miniPlace(false) } markBeat(); gridOf(i); XY.phKey = XY.anKey = null; XY.phShown = ''; XY.anF = -1 }
function play(i) { if (i !== cur) load(i); return audio.play().catch(() => { }) }
// the player's own order of the beats: shuffled anew on every visit. The dial shows this order and "next" follows it.
const ORD = B.map((_, i) => i); for (let i = ORD.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[ORD[i], ORD[j]] = [ORD[j], ORD[i]] }
const POS = []; ORD.forEach((b, k) => POS[b] = k);
function nextI(step = 1) { const n = B.length; if (!shuffle) return ((cur < 0 ? 0 : cur + step) + n) % n; return ORD[((cur < 0 ? n >> 1 : POS[cur] + step) + n * 2) % n] }   // a visit starts in the middle of the dial, so there are beats on both sides
function toggle() { if (cur < 0) return play(shuffle ? nextI() : 0); audio.paused ? audio.play().catch(() => { }) : audio.pause() }
function sync() {
  const p = !audio.paused, l = p ? 'Pause' : 'Play';
  [plPlay, hdPlay].forEach(b => { b.innerHTML = p ? I.pause : I.play; b.setAttribute('aria-label', l) }); const me = $('#me'); if (me) { me.setAttribute('aria-label', l); me.setAttribute('aria-pressed', p) } hdPlay.classList.toggle('on', p); if (p) { $('#xyGo').hidden = true; loop() } else beatPulse = 0
}
audio.addEventListener('play', sync); audio.addEventListener('pause', sync);
audio.addEventListener('ended', () => play(nextI()));
audio.addEventListener('error', () => { if (cur >= 0 && !audio.paused) play(nextI()) });
plPlay.onclick = hdPlay.onclick = $('#xyGo').onclick = toggle; $('#plNext').onclick = () => play(nextI());
$('#plTitle').onclick = () => { if (routeOf() === 'music') up('player'); else go('music') };
document.addEventListener('click', e => {
  const r = e.target.closest('[data-beat]'); if (r) { const i = +r.dataset.beat; if (i === cur) toggle(); else play(i); return }
  const p = e.target.closest('[data-photo]'); if (p) lbOpen(+p.dataset.photo, p);
});
// Space plays and pauses. Only when someone is moving through the page with the keyboard does Space press the focused button instead.
let spaceUsed = false;
addEventListener('keydown', e => {
  if (e.code !== 'Space' || e.isComposing || vw || e.target.closest('input,textarea,select,[contenteditable]')) return;
  if (!(cur >= 0 || XY.on) || (keys && e.target.closest('button,a'))) return;
  e.preventDefault(); spaceUsed = true; if (!e.repeat) toggle()
});
addEventListener('keyup', e => { if (e.code === 'Space' && spaceUsed) { spaceUsed = false; e.preventDefault() } });
// position in beats (quarter notes) on the beat's real grid; g holds one time per 1/16
function beatPos(t, g) {
  const n = g.length; if (n < 2) return 0; if (t < g[0]) return (t - g[0]) / (g[1] - g[0]) / 4;
  let lo = 0, hi = n - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (g[m] <= t) lo = m; else hi = m - 1 }
  const d = lo < n - 1 ? g[lo + 1] - g[lo] : g[lo] - g[lo - 1]; return (lo + (t - g[lo]) / (d || 1)) / 4;
}
let raf = 0, lastBar = null;
function loop() {
  cancelAnimationFrame(raf);
  const tick = () => {
    if (cur < 0) return; const b = B[cur], t = audio.currentTime, G = b.g;
    if (G) {
      const pos = beatPos(t, G.g), fr = pos - Math.floor(pos), lvl = G.pk[Math.min(G.pk.length - 1, Math.floor(t / (G.d || b.d || 1) * G.pk.length))] || 0;
      beatPulse = audio.paused || calm ? 0 : Math.exp(-5 * fr) * (.45 + .55 * lvl);
      if (!calm && !audio.paused && cho) { const bar = Math.floor((pos - G.q0) / 4); if (bar !== lastBar) { if (lastBar !== null) cho.classList.toggle('play'); lastBar = bar } }
    } else beatPulse = 0;
    hdPlay.style.setProperty('--bp', beatPulse.toFixed(3));
    const pr = Math.min(1, t / (audio.duration || b.d || 1));
    $('#plBar').style.transform = 'scaleX(' + pr + ')';
    const on = $('.li.on'); if (on) on.style.setProperty('--pr', pr.toFixed(4));
    if (!audio.paused) raf = requestAnimationFrame(tick);
  }; raf = requestAnimationFrame(tick);
}

/* ---------- logo: his line, drawn as one stroke, moving like a sound wave around its own shape; click swaps it with the CHO block ---------- */
const mark = $('#mark'), mkLine = $('#mkLine'), mkPath = $('path', mkLine), cho = $('.mk-cho svg');
mkLine.setAttribute('viewBox', `0 0 ${LINE.w} ${LINE.h}`); mkPath.setAttribute('stroke-width', LINE.sw * 1.15);
const LP = LINE.p, wx0 = LINE.w * .5, wpts = LP.filter(p => p[0] > wx0), wyb = wpts.reduce((s, p) => s + p[1], 0) / Math.max(1, wpts.length);
function drawLine(t) {
  let d = ''; const k = calm ? 0 : 1;
  for (let i = 0; i < LP.length; i++) {
    const x = LP[i][0], y0 = LP[i][1], e = sstep(wx0 - 40, wx0 + 140, x);
    const y = wyb + (y0 - wyb) * (1 + k * e * (.2 * Math.sin(t * .0026 - x * .016) + .6 * beatPulse)) + k * e * 5 * Math.sin(t * .004 - x * .03);
    d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)
  }
  mkPath.setAttribute('d', d)
}
drawLine(0);
let rip = -1e9;
mark.addEventListener('click', () => { const toCho = !mark.classList.contains('cho'); mark.classList.toggle('cho', toCho); if (cho) cho.classList.remove('play'); rip = performance.now() / 1000; wake() });
if (!calm && cho) setInterval(() => { if (!mark.classList.contains('cho') || beatPulse || document.hidden) return; cho.classList.add('play'); setTimeout(() => { if (!beatPulse) cho.classList.remove('play') }, 1400) }, 8000);

/* ---------- peek image for rows that have one ---------- */
const peek = $('#peek'), peekImg = $('img', peek); let peekOn = false, px = 0, py = 0, pr = 0;
let peekLi = null, peekT = 0;
function peekOff() { peekOn = false; peekLi = null; clearInterval(peekT); peek.classList.remove('on') }
if (fine) {
  document.addEventListener('pointerover', e => {
    const li = e.target.closest && e.target.closest('[data-peek]');
    if (li) { if (li !== peekLi) { peekLi = li; clearInterval(peekT); const list = li.dataset.peeks ? li.dataset.peeks.split('|') : [li.dataset.peek]; let k = 0; peekImg.src = list[0]; if (list.length > 1) { list.forEach(u2 => { new Image().src = u2 }); peekT = setInterval(() => { k = (k + 1) % list.length; peekImg.src = list[k] }, calm ? 2600 : 1300) } } if (!peekOn) { px = mx; py = my } peekOn = true; peek.classList.add('on') } else if (peekOn) peekOff()
  })
}

/* ---------- pointer, cursor and the frame loop ---------- */
const curEl = $('#cur'), curPath = $('path', curEl); let cxp = 0, cyp = 0, camp = 0, hot = false, gx = innerWidth / 2, gy = innerHeight / 2, fc = 0, started = performance.now();
const buf = new Array(48).fill(0);
if (fine) document.documentElement.classList.add('hascur');
addEventListener('pointermove', e => {
  lastPT = e.pointerType; mx = e.clientX; my = e.clientY; pact = true; wake();
  if (fine) { hot = !!(e.target.closest && e.target.closest('a,button')); curEl.classList.add('show') }
}, { passive: true });
const rest = e => { if (e.pointerType !== 'mouse') { pact = false; wake() } };
addEventListener('pointerup', rest); addEventListener('pointercancel', rest);
document.documentElement.addEventListener('mouseleave', () => { pact = false; curEl.classList.remove('show'); wake() });
// the portrait on the About page: he stays black and white and still; while a beat plays the city behind him takes its colour back,
// sways with the bar and jumps a little on every beat. A fine pointer nudges the city the other way.
let meC = 0, meX = 0, meY = 0;
function meFrame() {
  const el = openId === 'about' && $('#me'); if (!el) { meC = 0; return }
  const playing = cur >= 0 && !audio.paused, G = playing && B[cur].g, pos = G ? beatPos(audio.currentTime, G.g) : 0;
  meC += ((playing ? 1 : 0) - meC) * .05; if (meC < .002) meC = 0;
  let tx = 0, ty = 0; if (fine && !calm) { const r = el.getBoundingClientRect(); tx = Math.max(-1, Math.min(1, (mx - r.left - r.width / 2) / innerWidth * 2)) * -4; ty = Math.max(-1, Math.min(1, (my - r.top - r.height / 2) / innerHeight * 2)) * -3 }
  if (!calm) { tx += Math.sin(pos * Math.PI / 2) * 6 * meC; ty += Math.cos(pos * Math.PI / 4) * 2 * meC }
  meX += (tx - meX) * .12; meY += (ty - meY) * .12;
  el.style.setProperty('--c', meC.toFixed(3)); el.style.setProperty('--x', meX.toFixed(2) + 'px'); el.style.setProperty('--y', meY.toFixed(2) + 'px'); el.style.setProperty('--k', (calm ? 0 : beatPulse * meC).toFixed(3))
}
document.addEventListener('click', e => { if (e.target.closest('#me')) toggle() });
function frame(t) {
  requestAnimationFrame(frame); if (document.hidden) return;
  const now = t / 1000, rtl = lang === 'he', W = innerWidth, H = innerHeight;
  if (fine && !vw) {
    const dx = mx - cxp, dy = my - cyp; cxp += dx * .5; cyp += dy * .5; camp += ((Math.min(8, Math.hypot(dx, dy) * .4) + beatPulse * 6 + (calm ? 0 : 1)) - camp) * .2;
    let d = ''; for (let i = 0; i <= 16; i++) { d += (i ? 'L' : 'M') + (i * 2.5) + ' ' + (10 + camp * Math.sin(i * .85 - t * .012) * Math.sin(Math.PI * i / 16)).toFixed(2) }
    curPath.setAttribute('d', d); curEl.style.transform = `translate(${(cxp - 20).toFixed(1)}px,${(cyp - 10).toFixed(1)}px)`; curEl.classList.toggle('hot', hot && !XY.on)
  }
  if (XY.on) { xyFrame(t); return }
  miniFrame(); meFrame();
  if (vw) return;
  if (!mark.classList.contains('cho') && (!calm || fc < 2)) drawLine(t);
  buf.unshift(beatPulse); buf.pop();
  if (!calm && !pact && !beatPulse && !openId && t - started > 2800 && now - rip > 7.5) rip = now;
  if (beatPulse || now - rip < 2.6) wake();
  if (t - awake < 2600) {
    if (dirty || ++fc % 24 === 0) measure();
    const fsz = ixs.length ? parseFloat(getComputedStyle(ixs[0]).fontSize) : 60;
    for (const l of ACT) {
      const big = l.ix >= 0, R = big ? fsz * 1.02 : 44, uu = rtl ? 1 - l.cx / W : l.cx / W; let g = l.b + (big && l.ix === focusIx ? 260 : 0);
      if (pact) { const dy = (l.cy - my) * 1.15; if (dy < R * 3 && dy > -R * 3) { const dx = l.cx - mx; g += l.a * Math.exp(-(dx * dx + dy * dy) / (2 * R * R)) } }
      if (!calm) { g += buf[Math.max(0, Math.min(47, Math.round(uu * 16 + l.cy / H * 14)))] * (big ? 340 : 200); if (!openId) { const dd = now - rip - (uu * .6 + l.cy / H * .8); g += (big ? 290 : 170) * Math.exp(-dd * dd * 13) } }
      l.w += (Math.min(800, g) - l.w) * .2; const v = Math.round(l.w); if (v !== l.last) { l.last = v; l.el.style.fontWeight = v }
    }
  }
  if (fine && pact) { gx += (mx - gx) * .1; gy += (my - gy) * .1; glow.style.setProperty('--mx', gx.toFixed(0) + 'px'); glow.style.setProperty('--my', gy.toFixed(0) + 'px') }
  if (peekOn) {
    const ox = px; px += (mx - px) * .16; py += (my - py) * .16; pr += ((px - ox) * .9 - pr) * .2; const w = peek.offsetWidth, hh = peek.offsetHeight;
    let x = rtl ? px - w - 40 : px + 40; x = Math.max(12, Math.min(W - w - 12, x)); const y = Math.max(12, Math.min(H - hh - 12, py - hh / 2));
    peek.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${Math.max(-9, Math.min(9, pr)).toFixed(2)}deg)`
  }
}

/* ---------- the player: the screen is an XY pad, fed by BeatLife ----------
   x: anime clips on the left half, his photos on the right half.   y: a cut every 1/16, 1/8, 1/4, 1/2 or whole bar.
   Photos: the beat's own BeatLife edit - at 1/4 it is that edit photo for photo. Every photo whole, in a thin white frame.
   Anime: the beat's own deck of clips in BeatLife's linked order; random only at 1/16. */
const xy = $('#xy'), XY = { on: false, x: .75, y: .5, band: 2, t0: 0, phKey: null, phShown: '', anKey: null, an: null, anF: -1 };
const RATES = [.25, .5, 1, 2, 4], RLBL = ['1/16', '1/8', '1/4', '1/2', '1'], LEAD = .014;
const xan = $('#xan'), xph = $('#xph'), actx = xan.getContext('2d'), pctx = xph.getContext('2d'), mcv = $('#miniCv');
const TA = { c: xan, x: actx }, TP = { c: xph, x: pctx }, TM = { c: mcv, x: mcv.getContext('2d'), mini: true };
function xySize() {
  const d2 = Math.min(devicePixelRatio || 1, 2);
  XY.h = Math.max(120, innerHeight - dial.offsetHeight);
  for (const c of [xan, xph]) { c.width = Math.round(innerWidth * d2); c.height = Math.round(XY.h * d2) }
  XY.phShown = ''; XY.anF = -1; dialSize()
}
addEventListener('resize', () => { if (XY.on) xySize() });

// small caches of pictures, oldest out first. An anime sheet or a full photo is several MB once opened, so few are kept (fewer on a phone)
const small = matchMedia('(pointer:coarse)').matches, saver = !!(navigator.connection && navigator.connection.saveData);
const CACHE = { a: [new Map(), small ? 14 : 26], p: [new Map(), small ? 6 : 10], t: [new Map(), 48] };
function pic(src, kind) {
  const [m, cap] = CACHE[kind]; let im = m.get(src); if (im) { m.delete(src); m.set(src, im); return im }
  im = new Image(); im.decoding = 'async'; im.src = src; m.set(src, im);
  while (m.size > cap) { const k = m.keys().next().value, old = m.get(k); m.delete(k); old.src = '' }
  return im
}
const ok = im => im && im.complete && im.naturalWidth > 0;
const pFull = id => D.media + 'clips/p/' + id + '.jpg', pThumb = id => D.media + 'clips/t/' + id + '.jpg', aSheet = id => D.media + 'clips/a/' + id + '.webp';   // D.media: the site itself, or the pictures' own host

// a soft, dark copy of a picture behind it: drawn tiny, then doubled in size a few times (a smooth blur in every browser, almost free)
const SB = [8, 16, 32, 64, 128].map(w => { const c = document.createElement('canvas'); return { c, x: c.getContext('2d'), w } });
function softBack(ctx, W, H, im, sx, sy, sw, sh) {
  const ar = sw / sh, tr = W / H; let cx = sx, cy = sy, cw = sw, chh = sh, prev = null;
  if (ar > tr) { cw = sh * tr; cx = sx + (sw - cw) / 2 } else { chh = sw / tr; cy = sy + (sh - chh) / 2 }
  for (const s of SB) {
    const hh = Math.max(4, Math.round(s.w / tr)); if (s.c.width !== s.w || s.c.height !== hh) { s.c.width = s.w; s.c.height = hh }
    s.x.imageSmoothingEnabled = true; s.x.imageSmoothingQuality = 'high';
    if (prev) s.x.drawImage(prev, 0, 0, s.c.width, s.c.height); else s.x.drawImage(im, cx, cy, cw, chh, 0, 0, s.c.width, s.c.height);
    prev = s.c
  }
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(prev, 0, 0, W, H);
  ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, H)
}
// the photo as a print: whole, never trimmed, a thin white frame that hugs it
function drawPrint(T, im, w, h) {
  const c = T.c, pctx = T.x, W = c.width, H = c.height, k = W / (c.clientWidth || innerWidth);
  softBack(pctx, W, H, im, 0, 0, im.naturalWidth, im.naturalHeight);
  const m = Math.round(Math.min(W, H) * (T.mini ? .07 : .045)), side = Math.max(Math.round((T.mini ? 1.5 : 3) * k), Math.round(Math.min(W, H) * (T.mini ? .02 : .012)));
  const top = m + (!T.mini && W < H ? 56 * k : 0), bot = m;
  const aw = W - 2 * m - 2 * side, ah = H - top - bot - 2 * side, s = Math.min(aw / w, ah / h), dw = Math.round(w * s), dh = Math.round(h * s);
  const x = Math.round((W - dw) / 2), y = Math.round(top + side + (ah - dh) / 2);
  pctx.fillStyle = '#f6f4ee'; pctx.fillRect(x - side, y - side, dw + 2 * side, dh + 2 * side);
  pctx.drawImage(im, x, y, dw, dh)
}
// which photo plays now: at 1/4 and slower straight from BeatLife's edit; faster cuts add photos of the same beat in between
function phPick(G, pos, rate) {
  const q = G.ph.q, N = q.length, M = G.ph.ids.length, qi = clampI(Math.floor(pos), N);
  if (rate >= 1) { const k = Math.floor((qi - G.q0) / rate) * rate + G.q0; return { key: 'p' + k, ix: q[clampI(k, N)] } }
  const per = Math.round(1 / rate), sub = Math.max(0, Math.min(per - 1, Math.floor((pos - Math.floor(pos)) * per)));
  if (!sub || M < 3) return { key: 'p' + qi + ':0', ix: q[qi] };
  let ix = (q[qi] + sub * Math.max(1, Math.floor(M / per)) + qi * 3) % M; if (ix === q[qi]) ix = (ix + 1) % M;
  return { key: 'p' + qi + ':' + sub, ix }
}
function xyPhotos(G, pos, rate, T = TP) {
  const pk = phPick(G, pos, rate), id = G.ph.ids[pk.ix], fast = rate < 1;
  if (pk.key !== XY.phKey) {     // a cut: get the next ones ready
    XY.phKey = pk.key;
    for (let k = 1; k <= (fast ? 4 : 3); k++) { const nx = G.ph.ids[phPick(G, pos + k * rate, rate).ix]; pic(pThumb(nx[0]), 't'); if (!fast && !saver && !T.mini && k < 3) pic(pFull(nx[0]), 'p') }
  }
  const full = fast || saver || T.mini ? null : pic(pFull(id[0]), 'p'), th = pic(pThumb(id[0]), 't');   // the small window only ever needs the small copies
  const im = ok(full) ? full : ok(th) ? th : null, tag = im ? (T.mini ? 'm' : '') + id[0] + (im === full ? 'f' : 't') : '';
  if (im && tag !== XY.phShown) { XY.phShown = tag; drawPrint(T, im, id[1], id[2]) }
}
// anime: one frame of one clip. It fills the screen when most of it stays visible, else it sits whole on its own soft dark copy
const CELL = 240, COLS = 4;
function drawClip(T, sheet, cw, f) {
  const actx = T.x, W = T.c.width, H = T.c.height, sx = (f % COLS) * cw + .5, sy = Math.floor(f / COLS) * CELL + .5, sw = cw - 1, sh = CELL - 1, ar = sw / sh, tr = W / H;
  actx.imageSmoothingEnabled = true; actx.imageSmoothingQuality = 'high';
  if (Math.min(ar / tr, tr / ar) >= .62) {
    if (ar > tr) { const w2 = sh * tr; actx.drawImage(sheet, sx + (sw - w2) / 2, sy, w2, sh, 0, 0, W, H) } else { const h2 = sw / tr; actx.drawImage(sheet, sx, sy + (sh - h2) / 2, sw, h2, 0, 0, W, H) }
  } else {
    softBack(actx, W, H, sheet, sx, sy, sw, sh);
    const s = Math.min(W / sw, H / sh), dw = sw * s, dh = sh * s; actx.drawImage(sheet, sx, sy, sw, sh, (W - dw) / 2, (H - dh) / 2, dw, dh)
  }
}
const hash = n => { let x = (n | 0) * 2654435761 >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; return (x ^ x >>> 13) >>> 0 };
function xyAnime(G, pos, rate, bpm, T = TA) {
  const V = G.an.v && G.an.v[rate];
  if (V && V[0].length) {      // BeatLife's cut for this rate: V[0] = the second each cut starts, V[1] = which clip. No deck, so nothing repeats that BeatLife did not repeat.
    const C = G.an.clips, ts = V[0], tm = cur >= 0 && !audio.paused ? audio.currentTime + LEAD : pos * 60 / bpm;
    let lo = 0, hi = ts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (ts[m] <= tm) lo = m; else hi = m - 1 }
    const key = 'v' + rate + ':' + lo;
    if (key !== XY.anKey) {
      const want = C[V[1][lo]], sh = pic(aSheet(want[0]), 'a');
      if (ok(sh) || !XY.an) { XY.anKey = key; XY.an = { clip: want, t0: ts[lo] }; XY.anF = -1; for (let k = 1; k <= 6 && lo + k < ts.length; k++) pic(aSheet(C[V[1][lo + k]][0]), 'a') }
    }
    const A = XY.an; if (!A) return; const sheet = pic(aSheet(A.clip[0]), 'a'); if (!ok(sheet)) return;
    const n = A.clip[1]; let f = Math.max(0, Math.floor((tm - (A.t0 == null ? tm : A.t0)) * 10));
    if (n > 1) { const per = 2 * (n - 1), k = f % per; f = k < n ? k : per - k } else f = 0;
    const tag = (T.mini ? 'm' : '') + A.clip[0] + ':' + f; if (tag !== XY.anF) { XY.anF = tag; drawClip(T, sheet, A.clip[2], calm ? 0 : f) }
    return
  }
  // in order through the deck; at 1/16 random, but inside a small window that moves along the deck, so the pictures are already loaded
  const C = G.an.clips, L = C.length, c = Math.floor((pos - G.q0) / rate), mod = k => ((k % L) + L) % L;
  const at = k => C[rate <= .25 ? mod(Math.floor(k / 32) * 4 + hash(k) % Math.min(10, L)) : mod(k)];
  const key = rate + ':' + c;
  if (key !== XY.anKey) {
    const want = at(c), sh = pic(aSheet(want[0]), 'a');
    if (ok(sh) || !XY.an) { XY.anKey = key; XY.an = { clip: want, start: c * rate + G.q0 }; XY.anF = -1; for (let k = 1; k <= 6; k++) pic(aSheet(at(c + k)[0]), 'a') }
  }
  const A = XY.an; if (!A) return; const sheet = pic(aSheet(A.clip[0]), 'a'); if (!ok(sheet)) return;
  const n = A.clip[1]; let f = Math.max(0, Math.floor((pos - A.start) * 60 / bpm * 10));
  if (n > 1) { const per = 2 * (n - 1), k = f % per; f = k < n ? k : per - k } else f = 0;   // a short clip plays forward, then back
  const tag = (T.mini ? 'm' : '') + A.clip[0] + ':' + f; if (tag !== XY.anF) { XY.anF = tag; drawClip(T, sheet, A.clip[2], calm ? 0 : f) }
}
/* ---------- the dial: pick a beat like tuning a radio, and see where the beat is ----------
   Names slide sideways above a row of ticks (one per beat, in the player's shuffled order).
   The tick of the beat in the middle opens into its loudness wave; the wave fills as the beat plays.
   Drag the names or the ticks to tune, let go to play. Drag on the open wave to move inside the beat. */
const dial = $('#dial'), dnames = $('#dialNames'), dcv = $('#dialCv'), dctx = dcv.getContext('2d');
const DL = { pos: ORD.length >> 1, drag: null, wheel: 0, c: [], sp: 160, slots: [], hot: new Set(), w: 0, h: 0, k: 1 };
dnames.innerHTML = ORD.map((b, k) => `<button class="dn-i" data-k="${k}" tabindex="-1" dir="auto">${esc(B[b].t)}</button>`).join('');
const dItems = $$('.dn-i', dnames);
dial.setAttribute('aria-valuemax', ORD.length);
function dialSize() {
  DL.k = Math.min(devicePixelRatio || 1, 2); DL.w = dcv.clientWidth; DL.h = dcv.clientHeight; dcv.width = Math.round(DL.w * DL.k); dcv.height = Math.round(DL.h * DL.k);
  // every name gets the width it has at its heaviest, so it can swell without pushing its neighbours
  for (const el of dItems) { el.style.width = ''; el.style.fontWeight = 760 }
  const ws = dItems.map(el => el.offsetWidth); dItems.forEach((el, i) => { el.style.width = (ws[i] + 2) + 'px'; el.style.fontWeight = '' });
  DL.c = dItems.map(el => el.offsetLeft + el.offsetWidth / 2); DL.sp = DL.c.length > 1 ? (DL.c[DL.c.length - 1] - DL.c[0]) / (DL.c.length - 1) : 160; DL.hot.clear()
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (XY.on) dialSize() });
const dTarget = () => cur >= 0 ? POS[cur] : ORD.length >> 1;
const TS = 9;                                   // a closed tick's room, in px
function dialFrame() {
  const n = ORD.length, W = DL.w, H = DL.h; if (!W) return;
  if (!DL.drag || DL.drag.seek) { if (performance.now() - DL.wheel > 260) { const d = dTarget() - DL.pos; DL.pos = Math.abs(d) < .002 ? dTarget() : DL.pos + d * (calm ? 1 : .2) } }
  const pos = Math.max(0, Math.min(n - 1, DL.pos)), a = Math.floor(pos), f = pos - a, bI = Math.min(n - 1, a + 1);
  // names
  const cx = DL.c[a] + (DL.c[bI] - DL.c[a]) * f; dnames.style.transform = `translateX(${(W / 2 - cx).toFixed(1)}px)`;
  const hot = new Set(); for (let k = Math.max(0, a - 1); k <= Math.min(n - 1, a + 2); k++) hot.add(k);
  for (const k of DL.hot) if (!hot.has(k)) { dItems[k].style.fontWeight = ''; dItems[k].style.opacity = '' }
  for (const k of hot) { const e = Math.max(0, 1 - Math.abs(k - pos)), on = ORD[k] === cur; dItems[k].style.fontWeight = Math.round(260 + 420 * e + (on && e > .9 ? beatPulse * 80 : 0)); dItems[k].style.opacity = (.34 + .66 * e * (on && audio.paused ? .6 : 1)).toFixed(2) }
  DL.hot = hot;
  // ticks and the open wave
  const PAD = 44, WW = Math.min(380, W * .62) + PAD * 2, wa = TS + (WW - TS) * (1 - f), wb = TS + (WW - TS) * f, xab = W / 2 + wa / 2 - f * (wa / 2 + wb / 2), k = DL.k;
  const slots = [{ k: a, x0: xab - wa, x1: xab }]; if (bI !== a) slots.push({ k: bI, x0: xab, x1: xab + wb });
  for (let i = a - 1, x = xab - wa; i >= 0 && x > -TS; i--, x -= TS) slots.push({ k: i, x0: x - TS, x1: x });
  for (let i = bI + 1, x = xab + (bI !== a ? wb : 0); i < n && x < W + TS; i++, x += TS) slots.push({ k: i, x0: x, x1: x + TS });
  DL.slots = slots;
  dctx.setTransform(k, 0, 0, k, 0, 0); dctx.clearRect(0, 0, W, H); const mid = H * .46;
  for (const s of slots) {
    const w = s.x1 - s.x0, b = B[ORD[s.k]], on = ORD[s.k] === cur;
    if (w < TS * 2.2) { dctx.fillStyle = on ? '#fff' : 'rgba(255,255,255,.36)'; dctx.fillRect((s.x0 + s.x1) / 2 - .75, mid - (on ? 9 : 5), 1.5, on ? 18 : 10); continue }
    // the open tick: the beat's loudness wave with room on both sides for the two times
    const open = (w - TS) / (WW - TS), pad = PAD * open, x0 = s.x0 + pad, ww = Math.max(4, w - pad * 2); s.w0 = x0; s.w1 = x0 + ww;
    const pk = b.g && b.g.pk, bars = Math.max(3, Math.floor(ww / 4)), bw = ww / bars, pr = on ? Math.min(1, audio.currentTime / (audio.duration || b.d || 1)) : 0;
    let lo = 1, hi = 0; if (pk) for (const v of pk) { if (v < lo) lo = v; if (v > hi) hi = v }
    for (let i = 0; i < bars; i++) {
      const v = pk ? .12 + .88 * Math.pow((pk[Math.min(pk.length - 1, Math.floor(i / bars * pk.length))] - lo) / Math.max(.05, hi - lo), 1.4) : .2;   // stretched between the beat's quietest and loudest moment
      const hh = (3 + v * (H * .6)) * (.25 + .75 * open), done = on && (i + .5) / bars <= pr;
      dctx.fillStyle = done ? '#fff' : `rgba(255,255,255,${on ? .34 : .22})`; dctx.fillRect(x0 + i * bw + .5, mid - hh / 2, Math.max(1, bw - 1.6), hh)
    }
    if (on && open > .8) {
      dctx.globalAlpha = (open - .8) * 5 * .62; dctx.fillStyle = '#fff'; dctx.font = '500 11px "Bricolage Grotesque",system-ui,sans-serif'; dctx.textBaseline = 'middle';
      dctx.textAlign = 'right'; dctx.fillText(fmt(audio.currentTime), x0 - 9, mid); dctx.textAlign = 'left'; dctx.fillText(fmt(audio.duration || b.d || 0), x0 + ww + 9, mid); dctx.globalAlpha = 1
    }
  }
  const tk = ORD[Math.round(pos)]; if (DL.said !== tk) { DL.said = tk; dial.setAttribute('aria-valuenow', Math.round(pos) + 1); dial.setAttribute('aria-valuetext', B[tk].t) }
}
const dSlot = x => DL.slots.find(s => x >= s.x0 && x < s.x1);
function dSeek(x, s) { const b = B[cur], d = audio.duration || b.d, a = s.w0 != null ? s.w0 : s.x0, z = s.w1 != null ? s.w1 : s.x1; if (d) audio.currentTime = Math.max(0, Math.min(d - .05, (x - a) / (z - a) * d)) }
function dTune() { const k = Math.max(0, Math.min(ORD.length - 1, Math.round(DL.pos))); if (ORD[k] !== cur) play(ORD[k]) }
dial.addEventListener('pointerdown', e => {
  if (e.button) return; const r = dcv.getBoundingClientRect(), x = e.clientX - r.left, onWave = e.target === dcv, s = onWave ? dSlot(x) : null;
  const seek = !!(s && ORD[s.k] === cur && s.x1 - s.x0 > TS * 4);
  DL.drag = { x0: e.clientX, p0: DL.pos, moved: 0, seek, s, el: e.target }; if (seek) dSeek(x, s);
  try { dial.setPointerCapture(e.pointerId) } catch (_) { }
});
dial.addEventListener('pointermove', e => {
  const d = DL.drag; if (!d) return; const dx = e.clientX - d.x0; d.moved = Math.max(d.moved, Math.abs(dx));
  if (d.seek) { dSeek(e.clientX - dcv.getBoundingClientRect().left, d.s); return }
  if (d.moved > 5) DL.pos = Math.max(0, Math.min(ORD.length - 1, d.p0 - dx / (d.el === dcv ? 30 : DL.sp)))
});
const dEnd = e => {
  const d = DL.drag; if (!d) return; DL.drag = null;
  if (d.seek) return;
  if (d.moved > 5) return dTune();
  const nm = d.el.closest && d.el.closest('.dn-i');       // a plain tap
  if (nm) { const k = +nm.dataset.k; if (ORD[k] === cur) toggle(); else play(ORD[k]); return }
  const s = d.el === dcv ? dSlot(e.clientX - dcv.getBoundingClientRect().left) : null; if (s && ORD[s.k] !== cur) play(ORD[s.k])
};
dial.addEventListener('pointerup', dEnd); dial.addEventListener('pointercancel', () => { DL.drag = null });
dial.addEventListener('wheel', e => {
  e.preventDefault(); const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  DL.pos = Math.max(0, Math.min(ORD.length - 1, DL.pos + d / 120)); DL.wheel = performance.now();
  clearTimeout(DL.wt); DL.wt = setTimeout(dTune, 240)
}, { passive: false });
dial.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse' || !trail.length) return; const now = performance.now(); let old = trail[0]; for (const p of trail) if (now - p[0] >= 320) old = p; XY.x = old[1]; XY.y = old[2] });
function xyOpen() {
  if (XY.on) return; XY.on = true; shuffle = true; xy.hidden = false; home.inert = true; document.body.classList.add('xyon'); peekOff(); reveal(xy); xySize(); XY.t0 = performance.now(); XY.phKey = XY.anKey = null;
  const want = decodeURIComponent(location.hash.slice(1)), wi = want ? B.findIndex(b => b.id === want) : -1;
  if (wi >= 0) play(wi); else if (audio.paused) play(cur < 0 ? nextI() : cur);
  setTimeout(() => { if (XY.on && audio.paused) $('#xyGo').hidden = false }, 600);
  focusOn($('#xyBack'));
}
function xyClose() { if (!XY.on) return; XY.on = false; shuffle = false; home.inert = false; document.body.classList.remove('xyon'); XY.phShown = ''; XY.anF = -1; act(); conceal(xy, 'player', () => { if (!XY.on) { xy.hidden = true; xy.style.clipPath = '' } }) }
$('#xyBack').onclick = () => up('');
// the pointer sets the spot, but only over the picture. Reaching down for the dial must not drag the spot along:
// when the pointer enters the dial the spot goes back to where it was a moment before the reach.
const trail = [];
const xyPt = e => {
  if (e.target.closest('.dial')) return;
  XY.x = e.clientX / innerWidth; XY.y = Math.min(.999, e.clientY / XY.h);
  const now = performance.now(); trail.push([now, XY.x, XY.y]); while (trail.length > 2 && now - trail[1][0] > 450) trail.shift()   // always keeps one point from before the last half second
};
xy.addEventListener('pointermove', xyPt); xy.addEventListener('pointerdown', xyPt);
addEventListener('keydown', e => {
  if (!XY.on || vw || lb) return; const k = e.key;
  if (k === 'ArrowLeft') play(nextI(-1)); else if (k === 'ArrowRight' || k === 'n' || k === 'N' || k === 'מ') play(nextI());
  else if (k === '1') XY.x = .25; else if (k === '2') XY.x = .75;
  else if (k === 'ArrowUp') XY.y = Math.max(.1, (XY.band - 1) * .2 + .1); else if (k === 'ArrowDown') XY.y = Math.min(.9, (XY.band + 1) * .2 + .1);
  else return; e.preventDefault()
});
function xyFrame(t) {
  const band = Math.min(4, Math.max(0, Math.floor(XY.y * 5))), rate = RATES[band]; XY.band = band;
  const b = cur >= 0 ? B[cur] : null, G = b && b.g, playing = b && !audio.paused;
  const bpm = G ? G.bpm : 100, pos = playing && G ? beatPos(audio.currentTime + LEAD, G.g) : (t - XY.t0) / 1000 * bpm / 60;
  const ph = sstep(.44, .56, XY.x), an = 1 - ph, hasAn = !!(G && G.an), hasPh = !!(G && G.ph);
  xan.style.opacity = hasAn && XY.an ? (hasPh ? an : 1).toFixed(3) : 0; xph.style.opacity = hasPh && XY.phShown ? (hasAn ? ph : 1).toFixed(3) : 0;
  if (hasAn && (an > 0 || !hasPh)) xyAnime(G, pos, rate, bpm);
  if (hasPh && (ph > 0 || !hasAn)) xyPhotos(G, pos, rate);
  dialFrame();
  const X_ = XY.x * innerWidth, Y_ = XY.y * XY.h, hr = $('#hr');
  $('#hx').style.transform = `translateY(${Y_.toFixed(0)}px)`; $('#hy').style.transform = `translateX(${X_.toFixed(0)}px)`;
  if (hr.textContent !== RLBL[band]) hr.textContent = RLBL[band];
  hr.style.transform = `translate(${Math.min(X_, innerWidth - 70).toFixed(0)}px,${Math.max(0, Y_ - 36).toFixed(0)}px)`;
}

/* ---------- the floating player: on every page, small, out of the way ----------
   A little window with the picture (the same GIFs / photos, cut on the beat), play, the name and next.
   Drag it anywhere: it snaps to the nearest corner. Push it over a side edge and it tucks away, leaving a sliver; tap the sliver to bring it back.
   Tap the picture to open the full player. Before anything was played it is only a small round play button. */
const MP = { corner: null, tuck: null, x: 0, y: 0, drag: null, moved: false };
try { const sv = JSON.parse(localStorage.getItem('mini') || 'null'); if (sv) { MP.corner = sv.c || null; MP.tuck = sv.t || null } } catch (e) { }
const safe = (() => { const p = document.createElement('i'); p.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.appendChild(p); return () => { const c = getComputedStyle(p); return [parseFloat(c.paddingTop) || 0, parseFloat(c.paddingRight) || 0, parseFloat(c.paddingBottom) || 0, parseFloat(c.paddingLeft) || 0] } })();
function miniPlace(anim) {
  const W = innerWidth, H = innerHeight, w = player.offsetWidth, h = player.offsetHeight, m = 14, [st, sr, sb, sl] = safe();
  const c = MP.corner || (lang === 'he' ? 'bl' : 'br');
  let x = c[1] === 'l' ? m + sl : W - w - m - sr; const y = c[0] === 't' ? m + st : H - h - m - sb;
  if (MP.tuck && player.classList.contains('show')) x = MP.tuck === 'l' ? 26 - w : W - 26; else if (MP.tuck) MP.tuck = null;
  MP.x = x; MP.y = y; player.classList.toggle('snap', !!anim && !calm); player.classList.toggle('tuck', !!MP.tuck);
  player.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
  const d = Math.min(devicePixelRatio || 1, 2), cw = Math.round(mcv.clientWidth * d), ch = Math.round(mcv.clientHeight * d);
  if (cw && (mcv.width !== cw || mcv.height !== ch)) { mcv.width = cw; mcv.height = ch; XY.phShown = ''; XY.anF = -1 }
}
addEventListener('resize', () => miniPlace(false));
player.addEventListener('pointerdown', e => { if (e.button) return; MP.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, px: MP.x, py: MP.y, on: false } });
// move and release are followed on the window, so a quick flick that leaves the little window is still a drag
addEventListener('pointermove', e => {
  const d = MP.drag; if (!d || d.id !== e.pointerId) return; const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
  if (!d.on) { if (Math.hypot(dx, dy) < 7) return; d.on = true; MP.tuck = null; player.classList.remove('snap', 'tuck') }
  MP.x = d.px + dx; MP.y = Math.max(4, Math.min(innerHeight - player.offsetHeight - 4, d.py + dy)); player.style.transform = `translate(${MP.x.toFixed(0)}px,${MP.y.toFixed(0)}px)`
});
const miniDrop = e => {
  const d = MP.drag; MP.drag = null; if (!d || !d.on) return;
  const W = innerWidth, w = player.offsetWidth, cx = MP.x + w / 2, cy = MP.y + player.offsetHeight / 2;
  MP.tuck = player.classList.contains('show') ? (cx < w * .28 ? 'l' : cx > W - w * .28 ? 'r' : null) : null;
  MP.corner = (cy < innerHeight / 2 ? 't' : 'b') + (cx < W / 2 ? 'l' : 'r');
  try { localStorage.setItem('mini', JSON.stringify({ c: MP.corner, t: MP.tuck })) } catch (_) { }
  MP.moved = true; setTimeout(() => { MP.moved = false }, 80); miniPlace(true)
};
addEventListener('pointerup', miniDrop); addEventListener('pointercancel', miniDrop);
addEventListener('click', e => { if (MP.moved) { e.stopPropagation(); e.preventDefault() } }, true);      // the click that ends a drag does nothing, wherever it lands
player.addEventListener('click', e => {       // a drag is not a click; a tap on the tucked sliver only brings the window back
  if (MP.moved) { e.stopPropagation(); e.preventDefault(); return }
  if (MP.tuck) { e.stopPropagation(); e.preventDefault(); MP.tuck = null; try { localStorage.setItem('mini', JSON.stringify({ c: MP.corner, t: null })) } catch (_) { } miniPlace(true) }
}, true);
$('#plOpen').onclick = () => go('player');
function miniFrame() {
  if (cur < 0 || MP.tuck || vw) return; const b = B[cur], G = b.g; if (!G) return;
  if (audio.paused && (XY.phShown[0] === 'm' || (typeof XY.anF === 'string' && XY.anF[0] === 'm'))) return;     // paused: the last picture stays
  const rate = RATES[XY.band], pos = beatPos(audio.currentTime + LEAD, G.g);
  if (G.ph && (XY.x >= .5 || !G.an)) xyPhotos(G, pos, rate, TM); else if (G.an) xyAnime(G, pos, rate, G.bpm, TM)
}

/* ---------- lightbox ---------- */
let lb = null, li = 0, lbFrom = null, lbL = [];
function lbShow(at) { const n = lbL.length; li = ((at % n) + n) % n; $('img', lb).src = pim(P[lbL[li]], 0) }   // walks the wall as it is filtered now
function lbOpen(i, from) {
  lbFrom = from; lb = h(`<div class="lb" role="dialog" aria-modal="true"><img alt=""><button class="x glass" aria-label="Close">${I.x}</button><button class="pv glass" aria-label="Previous">${I.l}</button><button class="nx glass" aria-label="Next">${I.r}</button></div>`);
  document.body.appendChild(lb); lbL = openId === 'photos' && PV.includes(i) ? PV.slice() : P.map((_, k) => k); lbShow(lbL.indexOf(i)); requestAnimationFrame(() => lb && lb.classList.add('show')); $('.x', lb).focus();
  lb.onclick = e => { if (e.target.closest('.pv')) lbShow(li - 1); else if (e.target.closest('.nx')) lbShow(li + 1); else if (e.target.tagName !== 'IMG') lbClose() };
}
function lbClose() { if (!lb) return; const el = lb; lb = null; el.classList.remove('show'); setTimeout(() => el.remove(), 250); if (lbFrom && lbFrom.isConnected) lbFrom.focus() }
addEventListener('keydown', e => { if (!lb) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); lbClose() } if (e.key === 'ArrowLeft') lbShow(li - 1); if (e.key === 'ArrowRight') lbShow(li + 1) }, true);
async function copyMail(e) { const b = e.currentTarget; try { await navigator.clipboard.writeText(D.about.mail); b.innerHTML = I.ok; setTimeout(() => b.innerHTML = I.copy, 1400) } catch (_) { const r = document.createRange(); r.selectNodeContents(b.previousElementSibling); const s = getSelection(); s.removeAllRanges(); s.addRange(r) } }

applyLang(); fromRoute(); requestAnimationFrame(frame);
window.__chocho = { XY, B, audio, play, go, DL, ORD };   // for the QA scripts
})();
