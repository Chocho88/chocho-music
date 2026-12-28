/* chocho.lol - one page: living letters, reveal on hover, sheets, the player, the XY clips page.
   Data comes from build.js (window.D), the line logo from site/logo/chocho-line.json (window.LINE).
   Per-beat files (clips/b/<beat>.json) come from BeatLife via tools/beatlife/export.py. */
(() => {
'use strict';
const D = window.D, LINE = window.LINE, B = D.beats, PRE = D.prefix;
// the photos: the ones he published himself, then the wall (written short in data.js, see shortPhotos in build.js)
const P = D.ph.own.concat(D.ph.list.map(([id, w, h, g, p, c, y, r, d, l]) => ({ u: 'clips/p/' + id + '.jpg', t: 'clips/t/' + id + '.jpg', w, h, g: g.map(i => D.ph.g[i]), p: p < 0 ? null : D.ph.p[p], c: c < 0 ? null : D.ph.c[c], y, r, d: d || null, l: l == null || l < 0 ? null : D.ph.p[l] })));
const u = p => PRE + p;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild };
const I = {
  out: '<svg width="18" height="18" viewBox="0 0 15 15" aria-hidden="true"><path d="M4 11 11 4M5.2 4H11v5.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  play: '<svg width="18" height="18" viewBox="0 0 18 18"><path d="M5 2.8v12.4L15.2 9z" fill="currentColor"/></svg>',
  // the big play on the picture: one round line drawn by hand, like his logo and the beats' drawings
  go: '<svg width="46" height="46" viewBox="0 0 44 44" aria-hidden="true"><path pathLength="1" d="M14.4 32.4C13.6 25 13.7 17 14.8 10.8c.3-1.8 1.8-2.3 3.3-1.4 6 3.4 11.2 6.8 16 10.7 1.5 1.2 1.4 2.7-.1 3.8-5 3.7-10.4 6.9-16.3 9.8-1.8.9-3.1.4-3.3-1.3"/></svg>',
  pause: '<svg width="18" height="18" viewBox="0 0 18 18"><path d="M4.5 3h3v12h-3zM10.5 3h3v12h-3z" fill="currentColor"/></svg>',
  next: '<svg width="18" height="18" viewBox="0 0 18 18"><path d="M3 3.2v11.6L11 9zM12.5 3h2.2v12h-2.2z" fill="currentColor"/></svg>',
  x: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 4l10 10M14 4 4 14"/></svg>',
  l: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4 6 9l5 5"/></svg>',
  r: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m7 4 5 5-5 5"/></svg>',
  back: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 10H4M9 5l-5 5 5 5"/></svg>',
  link: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7.6 10.4a3 3 0 0 0 4.3 0l2.4-2.4a3 3 0 0 0-4.3-4.3l-.9.9M10.4 7.6a3 3 0 0 0-4.3 0L3.7 10a3 3 0 0 0 4.3 4.3l.9-.9"/></svg>',
  copy: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 3.5v-1h-8v8h1"/></svg>',
  ok: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3.5 8.5 3 3 6-7"/></svg>'
};
const AL = { Play: 'ניגון', Pause: 'עצירה', Next: 'הבא', Previous: 'הקודם', Close: 'סגירה', Back: 'חזרה', Player: 'נגן', Photo: 'תמונה', 'Copy email': 'העתקת המייל', 'Copy a link to this beat': 'העתקת קישור לביט הזה', Copied: 'הועתק', 'All beats': 'כל הביטים', 'All photos again': 'חזרה לכל התמונות', 'Open in a new tab': 'פתיחה בלשונית חדשה' };
const al = k => lang === 'he' ? AL[k] || k : k, name = (el, k) => { el.dataset.al = k; el.setAttribute('aria-label', al(k)) };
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
const pageOf = id => SEC[id] && id !== 'player' ? SEC[id] : ART[id] || (id === 'music' ? { en: 'Beats', he: 'ביטים', id: 'music' } : null);
// a demo with an English take: its pictures follow the language too
const inEn = r => lang === 'en' && r.img_en ? { ...r, img: r.img_en, imgs: r.imgs_en } : r;
const pageRows = list => list.map(inEn).map(r => ({ en: r.en, he: r.he, den: r.den, dhe: r.dhe, m: r.y, href: r.x ? D.x[r.x].out || D.x[r.x].src : r.url, ext: r.ext, x: r.x, art: r.art, ar: r.ar, g: r.g, img: r.img, imgs: r.imgs, peek: r.imgs && r.imgs.length ? r.imgs[0] : r.img, peeks: r.imgs && r.imgs.length > 1 ? r.imgs : null }));
// the list of the beats stands first under Music & sound; its pictures are the covers he has
const covers = B.filter(b => b.c).map(b => u(b.c)), beatsRow = { en: 'Beats', he: 'ביטים', href: u('music/'), art: 'music', beats: covers.length > 3, ar: 1, img: covers[0], imgs: covers, peek: covers[0], peeks: covers };
const ROWS = {
  music: full => (full ? B : B.slice(0, 10)).map((b, i) => ({ t: b.t, m: [b.y, fmt(b.d)].filter(Boolean).join(' · '), beat: i, peek: b.c ? u(b.c) : null })),
  built: () => pageRows(D.built), adam: () => pageRows(D.adam),
  projects: full => [beatsRow].concat(pageRows(D.projects), !full && D.produced ? [{ en: 'Productions', he: 'הפקות', href: u('projects/'), art: 'projects' }] : [])
};
// Things in groups (content/ai/groups.json): each group is its own wall under its own heading, the others first
const groupsOf = list => { const keys = []; for (const r of list) if (!keys.includes(r.g || '')) keys.push(r.g || ''); return D.groups && keys.length > 1 ? keys.map(k => ({ k, h: D.groups[k || 'built'] || null, list: list.filter(r => (r.g || '') === k) })) : null };
function rows(id, full) {
  const all = ROWS[id](full), gs = full && id === 'built' ? groupsOf(all) : null; if (!gs) return rowsOf(id, full, all, 0);
  let n0 = 0; return gs.map((g, j) => { const h = g.h ? `<div class="prod grp${j ? '' : ' grp0'}"><h2 class="lv" ${bi(g.h.en, g.h.he || g.h.en)} data-b="560" data-a="200" data-st="30" data-d0="${120 + n0 * 38}"></h2></div>` : ''; const out = h + rowsOf(id, full, g.list, n0); n0 += g.list.length; return out }).join('')
}
function rowsOf(id, full, list, n0) {
  const cards = full && id !== 'music';
  return `<div class="rows${cards ? ' cards' : ''}">` + list.map((r, i) => { i += n0;
    const tag = r.href ? 'a' : 'button';
    const at = r.href ? `href="${esc(r.href)}"${r.ext ? ' target="_blank" rel="noopener"' : ''}${r.x ? ` data-x="${esc(r.x)}"` : ''}${r.art ? ` data-go="${esc(r.art)}"` : ''}` : `data-beat="${r.beat}"`;
    const tx = r.t != null ? `data-t="${esc(r.t)}"` : bi(r.en, r.he);
    return `<${tag} class="li${full && r.img ? ' pic' : ''}${cards && r.ar > 1.3 ? ' tall' : ''}" ${at} ${r.peek ? `data-peek="${esc(r.peek)}"` : ''}${r.peeks ? ` data-peeks="${esc(r.peeks.join('|'))}"` : ''} style="--n:${Math.min(i, 14)}">${full && r.img ? (cards && r.beats ? `<span class="li-q" aria-hidden="true">${r.imgs.slice(0, 4).map(x => `<img src="${esc(x)}" alt="" loading="lazy" decoding="async">`).join('')}</span>` : '') + `<img class="li-p" src="${esc(r.img)}"${r.ar ? ` style="--ar:${(1 / r.ar).toFixed(4)}"` : ''} alt="" loading="lazy" decoding="async">` : ''}<span class="lt lv" ${tx} data-d0="${60 + Math.min(i, 16) * 38}"></span>${r.m ? `<span class="lm">${r.m}</span>` : ''}${full && r.den ? `<span class="ld" ${bi(r.den, r.dhe)}></span>` : ''}</${tag}>`
  }).join('') + '</div>'
}
// a wide window: the rows of Things and of Music & sound become a wall of their pictures. Every card goes to the column that is shortest so far, so the order still reads from the top
function mason() {
  $$('.rows.cards', sbody).forEach(masonOne) }
function masonOne(r) {
  const L = $$('.li', r); L.forEach(x => { x.style.gridColumn = x.style.gridRow = '' });
  const cs = getComputedStyle(r), n = cs.display === 'grid' ? cs.gridTemplateColumns.split(' ').length : 0; if (!n || !r.offsetWidth) return; const hs = Array.from({ length: n }, (_, i) => [0, 64, 24][i] || 0), H = L.map(x => Math.ceil(x.getBoundingClientRect().height));
  L.forEach((x, i) => { let c = 0; for (let k = 1; k < n; k++) if (hs[k] < hs[c] - 1 && (i >= n || k <= i)) c = k; if (i < n) c = i; x.style.gridColumn = c + 1; x.style.gridRow = `${hs[c] + 1} / span ${H[i]}`; hs[c] += H[i] })
}
const pim = (p, th) => { const f = th ? p.t : p.u; return (/^clips\/[pta]\//.test(f) ? D.media : PRE) + f.split('/').map(encodeURIComponent).join('/') };
const order = [7, 19, 31, 44, 3, 58, 12, 26, 39, 51, 9, 22, 35, 47, 60, 16].map(i => i % Math.max(1, P.length));
// photos page: quiet rows of words filter the wall, in English on both sides of the site (his word, 2026-12-17). One choice per row (subject, place, camera, year); they add up.
const PF = { g: null, p: null, c: null, y: null }; let PV = P.map((_, i) => i);
const pMatch = p => (!PF.g || p.g.some(t => t[0] === PF.g)) && (!PF.p || (p.p && p.p[0] === PF.p)) && (!PF.c || p.c === PF.c) && (!PF.y || p.y === PF.y);
const tagCount = (get) => { const m = new Map(); for (const p of P) for (const v of get(p)) { const e = m.get(v[0]) || [v, 0]; e[1]++; m.set(v[0], e) } return [...m.values()].sort((a, b) => b[1] - a[1]) };
const TAGMAX = 40;      // every subject, place and year is in the rows and in the index: a photo can be found by each of its tags
function tagRows() {
  const count = (get) => { const m = new Map(); for (const p of P) for (const v of get(p)) { const e = m.get(v[0]) || [v, 0]; e[1]++; m.set(v[0], e) } return [...m.values()].sort((a, b) => b[1] - a[1]) };
  const row = (k, list, max) => list.length > 1 ? `<div class="tgs">${list.slice(0, max).map(([v]) => `<button class="tg${PF[k] === v[0] ? ' on' : ''}" data-k="${k}" data-v="${esc(v[0])}" aria-pressed="${PF[k] === v[0]}" dir="ltr" ${bi(...Array(2).fill(k === 'g' ? v[0].toLowerCase() : k === 'y' ? v[1] : v[0]))}></button>`).join('')}</div>` : '';
  return row('g', count(p => p.g), TAGMAX) + row('p', count(p => p.p ? [p.p] : []), TAGMAX) + row('c', count(p => p.c ? [[p.c, p.c]] : []), 6)
    + row('y', count(p => p.y ? [[p.y, String(p.y)]] : []).sort((a, b) => b[0][0] - a[0][0]), TAGMAX)
}
const PORD = P.map((p, i) => [i, (p.r == null ? .5 : p.r) + Math.random() * .35]).sort((a, b) => b[1] - a[1]).map(x => x[0]);   // rating (0..1) plus luck
const photoName = (i, k) => { const p = P[i]; return lang === 'en' && p.a ? p.a : al('Photo') + ' ' + (k + 1) + (p.p ? ', ' + p.p[lang === 'he' ? 1 : 0] : '') };
function grid() {
  PV = PORD.filter(i => pMatch(P[i]));
  const W = Math.min(innerWidth, 1720) - 16, n = Math.max(2, Math.min(8, Math.round(W / (innerWidth < 700 ? 124 : 214)))), cols = Array.from({ length: n }, () => ({ h: 0, html: '' })), cw = (W + 4) / n - 8;
  PV.forEach((i, k) => {       // each photo goes to the column that is shortest so far
    let c = cols[0]; for (const x of cols) if (x.h < c.h - 1e-6) c = x; c.h += P[i].h / P[i].w;
    c.html += `<button data-photo="${i}" aria-label="${esc(photoName(i, k))}" style="--n:${Math.min(k, 20)};--ih:${Math.round(cw * P[i].h / P[i].w)}px"><img src="${pim(P[i], 1)}" width="${P[i].w}" height="${P[i].h}" alt="" loading="lazy" decoding="async"></button>`
  });
  return cols.map(c => `<div class="mcol">${c.html}</div>`).join('')
}
let gridW = innerWidth; addEventListener('resize', () => { const g = $('#pgrid'); if (g && Math.abs(innerWidth - gridW) > 60) { gridW = innerWidth; g.innerHTML = grid() } });
function tagSet(k, v, from) {
  PF[k] = PF[k] === v ? null : v; const tg = $('#ptags'), g = $('#pgrid'); if (!tg || !g) return;
  tg.innerHTML = tagRows(); fill(tg); g.innerHTML = grid(); psetShow(); sheet.scrollTop = Math.min(sheet.scrollTop, tg.offsetTop); const again = tg.querySelector(`.tg[data-k="${k}"][data-v="${CSS.escape(String(v))}"]`); if (again && keys) again.focus()
}
document.addEventListener('click', e => {
  const b = e.target.closest('.tg'); if (!b) return;
  if (!fine && b.dataset.k !== 'c' && !TIX.on && b.closest('#ptags')) { e.preventDefault(); tixOpen(); return }
  if (b.closest('#tix')) { TIX.hold = true; tixClose(true) }      // on a phone the first tap on the rows opens the big index (the camera row has no list there, so it works at once)
  tagSet(b.dataset.k, b.dataset.k === 'y' ? +b.dataset.v : b.dataset.v)
});
/* the big index (his word, 2026-12-27, after insouts2027.com): hovering the quiet rows turns them into three big lists, subject / place / year,
   each name followed by a strip of its photos; the strip's length grows with the number of photos. It lies over the top of the wall, so nothing jumps.
   Built only when it opens. On a phone a tap opens it and a tap on a name or outside closes it. */
const TIX = { on: false, t: 0, hold: false };      // hold: closed by a choice or Escape, it waits for the hand to leave the rows before it opens again
function tixHTML() {
  const ph = innerWidth < 700, cap = ph ? 6 : 10, H = ph ? 22 : 27;
  const lists = [['g', tagCount(p => p.g).slice(0, TAGMAX)], ['p', tagCount(p => p.p ? [p.p] : []).slice(0, TAGMAX)], ['y', tagCount(p => p.y ? [[p.y, String(p.y)]] : []).sort((a, b) => b[0][0] - a[0][0]).slice(0, TAGMAX)]].filter(l => l[1].length > 1);
  const maxN = Math.max(...lists.flatMap(l => l[1].map(x => x[1])));
  const firsts = (k, v, n) => { const out = []; for (const i of PORD) { const p = P[i]; if (k === 'g' ? p.g.some(t => t[0] === v) : k === 'p' ? p.p && p.p[0] === v : p.y === v) { out.push(i); if (out.length >= n) break } } return out };
  const top = Math.max(0, $('#ptags').getBoundingClientRect().top), big = ph ? 14 : Math.max(9, Math.min(16, Math.floor((innerHeight - top - 150) / 41)));      // the big names fit the screen; the rest of a list stands under them, small
  const small = (k, L) => L.length ? `<div class="tgs tix-m">${L.map(([v]) => `<button class="tg${PF[k] === v[0] ? ' on' : ''}" data-k="${k}" data-v="${esc(v[0])}" aria-pressed="${PF[k] === v[0]}" dir="ltr">${esc(k === 'g' ? v[0].toLowerCase() : k === 'y' ? v[1] : v[0])}</button>`).join('')}</div>` : '';
  return lists.map(([k, L]) => `<div class="tix-l">${L.slice(0, big).map(([v, n]) => {
    const want = Math.min(cap, Math.max(1, Math.round(10 * Math.log(n + 1) / Math.log(Math.max(2, maxN))))), val = v[0], on = PF[k] === val, name = k === 'y' ? v[1] : val;
    return `<button class="tix-r${on ? ' on' : ''}" data-k="${k}" data-v="${esc(val)}" aria-pressed="${on}"><span class="tix-n" dir="ltr">${esc(name)}</span><sup>${n}</sup><span class="tix-s" aria-hidden="true">${firsts(k, val, want).map(i => `<img src="${pim(P[i], 1)}" width="${Math.round(H * P[i].w / P[i].h)}" height="${H}" alt="" decoding="async">`).join('')}</span></button>`
  }).join('')}${small(k, L.slice(big))}</div>`).join('') + tixCam()
}
// the camera row has no big list: it stays the small row, at the foot of the index, so a mouse can still reach it
const tixCam = () => { const L = tagCount(p => p.c ? [[p.c, p.c]] : []).slice(0, 6); return L.length > 1 ? `<div class="tgs tix-c">${L.map(([v]) => `<button class="tg${PF.c === v[0] ? ' on' : ''}" data-k="c" data-v="${esc(v[0])}" aria-pressed="${PF.c === v[0]}" dir="ltr">${esc(v[0])}</button>`).join('')}</div>` : '' };
function tixOpen() {
  const x = $('#tix'); clearTimeout(TIX.t); if (!x || (TIX.on && !x.hidden)) return; TIX.on = true;      // (a new page leaves no index behind: the flag alone does not count)
  x.innerHTML = tixHTML(); x.hidden = false; void x.offsetWidth; x.classList.add('on'); peekOff();
}
function tixClose(now) {
  const x = $('#tix'); clearTimeout(TIX.t); if (!x || !TIX.on) return; TIX.on = false; x.classList.remove('on');
  const end = () => { if (!TIX.on) { x.hidden = true; x.innerHTML = '' } }; if (now || calm) end(); else setTimeout(end, 220)
}
document.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse' || !e.target.closest) return;
  if (e.target.closest('#tix')) { clearTimeout(TIX.t); return }
  if (e.target.closest('#ptags')) { if (!TIX.on && !TIX.hold) { clearTimeout(TIX.t); TIX.t = setTimeout(tixOpen, 140) } return }      // a short wait: passing over the rows on the way to the wall does not open it
  TIX.hold = false; if (!TIX.on) clearTimeout(TIX.t); else { clearTimeout(TIX.t); TIX.t = setTimeout(() => tixClose(), 180) }
});
document.addEventListener('pointerdown', e => { if (TIX.on && e.pointerType !== 'mouse' && !e.target.closest('#tix')) tixClose() }, true);
document.addEventListener('click', e => {
  const r = e.target.closest('.tix-r'); if (!r) return; e.preventDefault(); const k = r.dataset.k;
  TIX.hold = true; tixClose(true); tagSet(k, k === 'y' ? +r.dataset.v : r.dataset.v)
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && TIX.on) { e.stopImmediatePropagation(); TIX.hold = true; tixClose(); const f = $('#ptags .tg'); if (f && e.target.closest && e.target.closest('#tix')) f.focus() } }, true);
// a demo: a short silent video of the thing running on sample data; the lines beside it follow the video, and a line jumps the video to its moment
const stepLink = st => { const t = lang === 'he' ? st.he || st.en : st.en, w = lang === 'he' ? st.word_he : st.word_en, i = w ? t.indexOf(w) : -1; return i < 0 ? esc(t) : esc(t.slice(0, i)) + `<span class="kw">${esc(w)}</span>` + esc(t.slice(i + w.length)) };   // a line that opens a page of the site
const stepT = st => +(lang === 'en' && st.t_en != null ? st.t_en : st.t) || 0;
function demoView(d) {
  if (lang === 'en' && d.src_en) d = { ...d, src: d.src_en, poster: d.poster_en };
  return `${d.en ? `<p class="dl" ${bi(d.en, d.he || d.en)}></p>` : ''}${d.url && d.cta ? `<a class="try" href="${esc(d.url)}" data-x="${esc(d.x)}" aria-label="${esc(d.cta + ' - ' + d.url.replace(/^https?:\/\//, ''))}">${d.icon ? `<span class="try-i"><img src="${esc(d.icon)}" width="207" height="260" alt=""><i></i></span>` : ''}<b>${esc(d.cta)}</b></a>` : d.url ? `<a class="dlink" href="${esc(d.url)}" data-x="${esc(d.x)}"><span>${esc(d.url.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</span><svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true"><path d="M4 11 11 4M5.2 4H11v5.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></a>` : ''}<div class="demo${d.h > d.w ? ' tall' : ''}"><button class="dv" id="demoV" data-al="Play" aria-label="${al('Play')}" style="aspect-ratio:${d.w}/${d.h}"><video src="${esc(d.src)}" ${d.poster ? `poster="${esc(d.poster)}"` : ''} muted playsinline loop autoplay preload="metadata"></video></button>
  <ol class="steps" id="demoS">${d.steps.map((st, i) => st.go ? `<li><a class="st" href="${u(st.go + '/')}" data-go="${esc(st.go)}" data-t="${stepT(st)}" style="--n:${i}">${stepLink(st)}</a></li>` : `<li><button class="st" data-t="${stepT(st)}" ${bi(st.en, st.he || st.en)} style="--n:${i}"></button></li>`).join('')}</ol></div>`
}
function demoInit() {
  const b = $('#demoV'), v = b && $('video', b), list = $('#demoS'); if (!v) return; const st = $$('.st', list);
  const mark = () => { let on = -1; st.forEach((el, i) => { if (v.currentTime + .05 >= +el.dataset.t) on = i }); st.forEach((el, i) => el.classList.toggle('on', i === on)) };
  v.addEventListener('timeupdate', mark); mark(); const say = () => name(b, v.paused ? 'Play' : 'Pause'); v.addEventListener('play', say); v.addEventListener('pause', say); say();
  b.onclick = () => { v.paused ? v.play().catch(() => { }) : v.pause() };
  list.onclick = e => { const el = e.target.closest('.st'); if (!el || el.dataset.go) return; v.currentTime = +el.dataset.t; v.play().catch(() => { }) };
  if (calm) { v.removeAttribute('autoplay'); v.pause() }
}
// the songs he produced for other artists, under the projects: the words are his, from the old site
function productions() {
  const R = D.produced, dark = matchMedia('(prefers-color-scheme:dark)').matches;
  return `<div class="prod"><h2 class="lv" ${bi('Productions', 'הפקות')} data-b="560" data-a="200" data-st="30" data-d0="200"></h2>
  <p class="ld"><span ${bi('Songs I produced for other artists', 'שירים שהפקתי לאמנים אחרים')}></span>${R.playlist ? ` · <a href="${esc(R.playlist)}" target="_blank" rel="noopener" ${bi('full playlist on Spotify', 'הפלייליסט המלא בספוטיפיי')}></a>` : ''}</p>
  <div class="pas">${R.artists.map(a => `<div class="pa"><h3 dir="auto">${esc(a.name)}</h3><div class="sps">${a.tracks.map(t => `<iframe class="sp" src="https://open.spotify.com/embed/track/${encodeURIComponent(t.id)}?theme=${dark ? 0 : 1}" title="${esc(t.title)}" height="80" loading="lazy" allow="encrypted-media; clipboard-write"></iframe>`).join('')}</div></div>`).join('')}</div></div>`
}
function content(id, full) {
  if (id === 'player') return rows('music', false);
  if (id === 'projects' && full && D.produced) return rows(id, full) + productions();
  if (ROWS[id]) return rows(id, full);
  if (id === 'photos') return full ? `<div class="tagw"><div class="tags" id="ptags">${tagRows()}</div><div class="tix" id="tix" hidden></div></div><button class="pset" id="pset" hidden>${I.play}<span ${bi('play these photos', 'לנגן את התמונות האלה')}></span></button><div class="masonry" id="pgrid">${grid()}</div>`
    : `<div class="thumbs">${[...new Set(order)].slice(0, 9).map((i, n) => `<button data-photo="${i}" aria-label="Photo ${i + 1}" style="--n:${n}"><img src="${pim(P[i], 1)}" alt=""></button>`).join('')}</div>`;
  if (id === 'about') {
    const A = D.about;
    return full ? `<div class="about">${D.me ? `<img class="me" src="${esc(D.me.photo)}" width="1200" height="900" alt="Chocho" decoding="async">` : ''}${A.en.map((_, i) => `<p class="ap lv" ${bi(A.en[i], A.he[i] || A.en[i])} data-b="320" data-a="380" data-st="3" data-d0="${120 + i * 120}" style="--n:${i + 1}"></p>`).join('')}
    ${A.mail ? `<div class="mail" style="--n:4"><span>${esc(A.mail)}</span><button class="copy" id="copy" data-al="Copy email" aria-label="${al('Copy email')}">${I.copy}</button></div>` : ''}
    <div class="links" style="--n:5">${A.links.map(l => `<a href="${esc(l[2])}" target="_blank" rel="noopener" ${bi(l[0], l[1])}></a>`).join('')}</div></div>`
      : `<p class="ap lv" ${bi(A.en[0], A.he[0] || A.en[0])} data-b="320" data-a="380" data-st="5" data-d0="60"></p>`;
  }
  if (ART[id] && ART[id].demo) return demoView(ART[id].demo);
  if (ART[id]) return `<div class="art" dir="${lang === 'he' && ART[id].htmlHe ? 'rtl' : 'ltr'}">${lang === 'he' && ART[id].htmlHe ? ART[id].htmlHe : ART[id].html}</div>`;
  return '';
}

/* ---------- living letters ---------- */
let lang = 'en'; try { lang = localStorage.getItem('lang') || 'en' } catch (e) { }      // English first, for everyone; Hebrew only after the switch is pressed (it is remembered)
const LV = { home: [], rev: [], sheet: [] }; let ACT = [], dirty = true, awake = 0;
const wake = () => { awake = performance.now() };
const HEB = /[֐-׿]/, LAT = /[A-Za-zÀ-ɏ0-9]/;
// words in the About text that open a place on the site (each one once, at its first appearance). `to` is the page, `pf` a photo filter.
const KW = [
  { id: 'beats', en: 'beats', he: 'ביטים', to: 'player' },
  { id: 'artlist', en: 'artlist.io', he: 'ארטליסט', to: 'artlist' },
  { id: 'tools', en: 'tools', he: 'כלים', to: 'built' },
  { id: 'tlv', en: 'tel aviv', he: 'תל אביב', to: 'photos', pf: { p: 'Tel Aviv' } },
  { id: 'ny', en: 'new york', he: 'ניו יורק', to: 'photos', pf: { p: 'New York' } },
  { id: 'skate', en: 'skateboarding', he: 'סקייטבורד', to: 'photos', pf: { g: 'skate' } }
];
let kwSeen = new Set(), ddSeen = new Set();
function kwFind(tokens) {
  const out = {}, low = tokens.map(t => t.toLowerCase());
  for (const k of KW) {
    if (kwSeen.has(k.id)) continue; const parts = k[lang].split(' ');
    for (let i = 0; i + parts.length <= low.length; i++) {
      const at = parts.map((pt, j) => { const x = low[i + j].indexOf(pt), end = x + pt.length; return x >= 0 && x <= (lang === 'he' ? 1 : 0) && !/[a-z\u0590-\u05ff]/.test(low[i + j].slice(end)) && !out[i + j] ? [x, end] : null });
      if (at.every(Boolean)) { at.forEach((r, j) => { out[i + j] = { k, s: r[0], e: r[1], first: !j } }); kwSeen.add(k.id); break }
    }
  }
  return out
}
document.addEventListener('click', e => {
  const a = e.target.closest('a.kw'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; const k = KW.find(x => x.id === a.dataset.kw); if (!k) return;
  e.preventDefault(); if (k.pf) { PF.g = PF.p = PF.c = PF.y = null; Object.assign(PF, k.pf) } go(k.to)
});
// Artlist: a small card in Artlist's own look says what it is at a glance. Hover / focus shows it; on touch the first tap shows it, the card's link opens his page.
const ALP = { el: null, a: null, t: 0, touch: 0 };
function alpCard() {
  if (ALP.el) return ALP.el;
  ALP.el = h(`<div class="alp" role="tooltip" id="alp" hidden><div class="alp-h"><img src="${u('brand/artlist-mark.webp')}" alt="" width="18" height="19"><b>artlist</b></div>
    <p data-en="Royalty-free music, sound effects and footage for video creators." data-he="מוזיקה, אפקטים וסרטונים ללא תמלוגים, ליוצרי וידאו."></p>
    <div class="alp-f"><a class="alp-me" href="${u('artlist/')}" data-en="my years there →" data-he="השנים שלי שם ←"></a><a class="alp-x" href="https://artlist.io" target="_blank" rel="noopener">artlist.io ↗</a></div></div>`);
  document.body.appendChild(ALP.el);
  ALP.el.addEventListener('pointerenter', () => clearTimeout(ALP.t)); ALP.el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') alpHide(160) });
  ALP.el.querySelector('.alp-me').addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); alpHide(0); go('artlist') });
  return ALP.el
}
function alpShow(a) {
  clearTimeout(ALP.t); const c = alpCard(); fill(c); ALP.a = a; a.setAttribute('aria-describedby', 'alp'); c.hidden = false;
  const r = a.getBoundingClientRect(), w = c.offsetWidth, hh = c.offsetHeight, m = 10;
  let x = (document.documentElement.dir === 'rtl' ? r.right - w : r.left); x = Math.max(m, Math.min(x, innerWidth - w - m));
  const below = r.bottom + 10 + hh < innerHeight - m; c.style.left = x + 'px'; c.style.top = (below ? r.bottom + 10 : r.top - 10 - hh) + 'px';
  c.classList.toggle('up', !below); requestAnimationFrame(() => c.classList.add('on'))
}
function alpHide(ms) { clearTimeout(ALP.t); ALP.t = setTimeout(() => { if (!ALP.el) return; ALP.el.classList.remove('on'); ALP.el.hidden = true; if (ALP.a) ALP.a.removeAttribute('aria-describedby'); ALP.a = null }, ms) }
const alpOf = e => e.target.closest && e.target.closest('a.kw[data-kw="artlist"]');
document.addEventListener('pointerdown', e => { ALP.touch = e.pointerType !== 'mouse'; if (ALP.el && !ALP.el.hidden && !ALP.el.contains(e.target) && !alpOf(e)) alpHide(0) }, true);
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const a = alpOf(e); if (a) { clearTimeout(ALP.t); ALP.t = setTimeout(() => alpShow(a), 120) } });
document.addEventListener('pointerout', e => { if (e.pointerType === 'mouse' && alpOf(e) && !(ALP.el && ALP.el.contains(e.relatedTarget))) alpHide(160) });
document.addEventListener('click', e => { const a = alpOf(e); if (a && ALP.touch && ALP.a !== a) { e.preventDefault(); e.stopImmediatePropagation(); alpShow(a) } else if (a) alpHide(0) }, true);   // first tap on touch: the card, not the page
document.addEventListener('focusin', e => { const a = alpOf(e); if (a && keys) alpShow(a); else if (ALP.el && !ALP.el.hidden && !ALP.el.contains(e.target)) alpHide(0) });
addEventListener('keydown', e => { if (e.key === 'Escape' && ALP.el && !ALP.el.hidden) { e.stopImmediatePropagation(); alpHide(0); if (ALP.a) ALP.a.focus() } }, true);
addEventListener('scroll', () => { if (ALP.el && !ALP.el.hidden) alpHide(0) }, true);
// a word of two parts ("new york") lights up as one
document.addEventListener('pointerover', e => { const a = e.target.closest && e.target.closest('a.kw'); for (const x of $$('a.kw.hot')) x.classList.toggle('hot', false); if (a) for (const x of $$('a.kw')) if (x.dataset.kw === a.dataset.kw) x.classList.add('hot') });
function fill(root) { $$('[data-en]', root).forEach(el => { if (!el.classList.contains('lv')) el.textContent = el.dataset[lang] }) }
function liven(root, key) {
  root.classList.remove('still');
  $$('.lv', root).forEach(el => {
    const text = el.dataset.t != null ? el.dataset.t : el.dataset[lang]; if (text == null) return;
    const b = +el.dataset.b || 300, a = +el.dataset.a || 440, ix = el.dataset.ix != null ? +el.dataset.ix : -1, st = +el.dataset.st || 9, d0 = +el.dataset.d0 || 100; let n = 0;
    // a title in the other script keeps its own reading direction, but stays on the page's side
    const strong = (text.match(/[֐-׿A-Za-z]/) || [''])[0], ed = strong ? (HEB.test(strong) ? 'rtl' : 'ltr') : null;
    if (ed && ed !== document.documentElement.dir) { el.dir = ed; el.style.textAlign = document.documentElement.dir === 'rtl' ? 'right' : 'left' } else { el.removeAttribute('dir'); el.style.textAlign = '' }
    el.textContent = ''; el.appendChild(h(`<span class="sr">${esc(text)}</span>`)); const dw = key === 'sheet' && openId === 'about' && el.classList.contains('ap') ? DW.filter(x => !ddSeen.has(x[0])) : [];
    const kws = el.classList.contains('ap') && (key === 'sheet' || 'kws' in el.dataset) ? kwFind(text.split(' ')) : null;
    text.split(' ').forEach((wd, wi, arr) => {
      const w = document.createElement('span'); w.className = 'wd'; w.setAttribute('aria-hidden', 'true');
      const wdir = HEB.test(wd) ? 'rtl' : LAT.test(wd) ? 'ltr' : null; if (wdir) w.dir = wdir;   // letters are separate boxes: each word needs its own direction
      const kw = kws && kws[wi]; let box = w, ci = 0, run = null;
      const mix = wdir === 'rtl' && LAT.test(wd);      // "ה-AI": the Latin letters inside a Hebrew word keep their own order (else each box flips: "IA")
      const put = (tg, s, c) => { if (mix && LAT.test(c)) { if (!run || run.parentNode !== tg) { run = document.createElement('span'); run.dir = 'ltr'; tg.appendChild(run) } run.appendChild(s) } else { run = null; tg.appendChild(s) } };
      if (kw) w.removeAttribute('aria-hidden');
      for (const c of wd) {
        const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; s.style.setProperty('--d', d0 + (n++) * st);
        if (kw) {   // only the letters of the word itself are the link; a Hebrew prefix or a comma stays outside it
          s.setAttribute('aria-hidden', 'true');
          if (ci === kw.s) { box = document.createElement('a'); box.className = 'kw'; box.href = u(kw.k.to + '/'); box.dataset.kw = kw.k.id; if (kw.first) box.setAttribute('aria-label', kw.k[lang]); else { box.tabIndex = -1; box.setAttribute('aria-hidden', 'true') } box.style.setProperty('--d', d0 + n * st); w.appendChild(box) }
          put(ci >= kw.s && ci < kw.e ? box : w, s, c); ci++
        } else put(w, s, c);
        LV[key].push({ el: s, b, a, ix, w: 100, cx: 0, cy: 0, last: 0 })
      }
      const dq = dw.find(x => !ddSeen.has(x[0]) && x[lang === 'he' ? 2 : 1].split(' ').reverse().every((q, j) => wi - j >= 0 && bare(arr[wi - j]) === q)); if (dq) { ddSeen.add(dq[0]); w.appendChild(ddNew(dq[0])); DD[DD.length - 1].box = el }
      el.appendChild(w); if (wi < arr.length - 1) el.appendChild(document.createTextNode(' '))
    })
  });
  if (key === 'sheet') steady(root); act()
}
// The letters grow on the beat and under the finger, so a line could suddenly be too long and send its last word down. The lines are therefore decided once,
// with the letters at the weight they have on a strong beat, and then kept: from here on a line can grow a little, but no word changes lines.
function steady(root) {
  const els = $$('.lv', root).filter(el => el.offsetWidth); if (!els.length) return;
  for (const el of els) { for (const l of $$('.row1', el)) l.replaceWith(...l.childNodes, ' '); el.style.setProperty('--mw', Math.min(800, (+el.dataset.b || 300) + 220)) }
  root.classList.add('meas'); const tops = els.map(el => $$('.wd', el).map(w => w.offsetTop)); root.classList.remove('meas');
  els.forEach((el, k) => {
    const ws = $$('.wd', el); for (const n of [...el.childNodes]) if (n.nodeType === 3) n.remove();
    let line = null, top = null; ws.forEach((w, i) => { if (top === null || Math.abs(tops[k][i] - top) > 3) { line = document.createElement('span'); line.className = 'row1'; el.appendChild(line); top = tops[k][i] } else line.append(' '); line.appendChild(w) })
  })
}
// the width changed, or the real letters arrived: decide again, without playing the entrance a second time
let steadyT = 0; const steadyAgain = () => { clearTimeout(steadyT); steadyT = setTimeout(() => { if (!openId) return; sbody.classList.add('still'); steady(sbody); mason(); dirty = true; wake() }, 120) };
addEventListener('resize', steadyAgain);
function act() { ACT = openId ? LV.sheet : LV.home.concat(LV.rev); dirty = true; wake() }
function measure() { dirty = false; for (const l of ACT) { const r = l.el.getBoundingClientRect(); l.cx = r.left + r.width / 2; l.cy = r.top + r.height / 2 } }
addEventListener('resize', () => { dirty = true; wake() }); addEventListener('scroll', () => { dirty = true; wake() }, { passive: true });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { dirty = true; wake(); steadyAgain() });

/* ---------- home: index and reveal ---------- */
const index = $('#index'), rev = $('#rev'), sheet = $('#sheet'), sbody = $('#sheetBody'), home = $('#home'), glow = $('#glow');
SECTIONS.forEach((s, i) => index.appendChild(h(`<a class="ix lv" href="${u(s.id + '/')}" data-id="${s.id}" data-ix="${i}" data-b="280" data-a="520" data-st="17" data-d0="${140 + i * 75}" ${bi(s.en, s.he)}></a>`)));
const ixs = $$('.ix', index); let tapWas = null, focusId = null, focusIx = -1, lastPT = 'mouse', keys = false;
addEventListener('keydown', e => { if (e.key === 'Tab' || e.key.startsWith('Arrow') || e.key === 'Escape') { keys = true; document.documentElement.classList.remove('quiet') } }, true);
addEventListener('pointerdown', () => { keys = false; document.documentElement.classList.add('quiet') }, true);
const focusOn = el => { if (el) el.focus({ preventScroll: true }) };
function setFocus(id) {
  if (focusId === id) return; focusId = id; focusIx = SECTIONS.findIndex(s => s.id === id);
  ixs.forEach(a => a.classList.toggle('foc', a.dataset.id === id));
  rev.innerHTML = id ? stageHtml(id) : ''; kwSeen = new Set(); fill(rev); LV.rev = []; liven(rev, 'rev'); stageSet(id);
  if (id) { glow.style.setProperty('--t', SEC[id].tint); glow.classList.add('on') } else glow.classList.remove('on');
}
ixs.forEach(el => {
  el.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') setFocus(el.dataset.id) });
  el.addEventListener('pointerdown', () => { tapWas = focusId });
  el.addEventListener('focus', () => { if (lastPT !== 'touch') setFocus(el.dataset.id) });
  el.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault();
    if (lastPT === 'touch' && tapWas !== el.dataset.id) { setFocus(el.dataset.id); return }   // a first tap shows what is inside, the second goes in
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
  if (lb && !(history.state && history.state.lb)) lbClose(true);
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
  const a = e.target.closest('a[data-go],a[data-x]'); if (!a || (a.dataset.x && (e.metaKey || e.ctrlKey || e.shiftKey))) return; e.preventDefault();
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
  const t = $('#sheetTitle'), s = pageOf(openId); t.dataset.en = s.en; t.dataset.he = s.he; sbody.innerHTML = content(openId, true); fill(sbody); LV.sheet = []; kwSeen = new Set(); ddSeen = new Set(); ddOff(); liven(sheet, 'sheet'); if (openId === 'artlist') { ddText(sbody); DD.forEach(d => { d.box = d.el.closest('p') || d.el }) } mason(); markBeat();
  const c = $('#copy'); if (c) c.onclick = copyMail; demoInit(); psetShow()
}
function openSheet(id) {
  if (openId === id) return; const first = !openId; openId = id; sheet.dataset.id = id; sheet.hidden = false; renderSheet(); sheet.scrollTop = 0;      // shown first: the lines and the wall are measured home.inert = true; peekOff(); if (first) reveal(sheet);
  focusOn($('#back'));
}
function closeSheet(now) {
  if (!openId) return; setTimeout(warm, 900); const id = ART[openId] ? ART[openId].back : openId === 'music' ? 'player' : openId; openId = null; home.inert = false; act();
  const end = () => { if (!openId) { sheet.hidden = true; sheet.style.clipPath = ''; sbody.innerHTML = ''; LV.sheet = []; ddOff() } };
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
  const v = D.x[id], t = v.t[lang === 'he' ? 1 : 0];
  if (id === TOY) return toyOpen(v, t);
  vw = h(`<div class="vw${v.film ? ' film' : ''}" role="dialog" aria-modal="true" aria-label="${esc(t)}" data-id="${esc(id)}"><div class="vw-bar"><button aria-label="${al('Close')}">${I.x}</button><span class="vw-url" dir="auto">${v.film ? `<b>${esc(t)}</b>` : esc(v.at).replace(/^(chocho\.lol\/)(.+)/, '$1<b>$2</b>')}</span>${v.out ? `<a class="vw-out" href="${esc(v.out)}" target="_blank" rel="noopener" aria-label="${al('Open in a new tab')}">${I.out}</a>` : '<i></i>'}</div><iframe src="${esc(v.src)}" title="${esc(t)}" allow="autoplay; fullscreen; gamepad; microphone; clipboard-write; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`);
  const f = $('iframe', vw); f.addEventListener('load', () => { if (vw && v.app) f.focus() });      // a game listens to the keys at once
  document.body.appendChild(vw); requestAnimationFrame(() => vw && vw.classList.add('show'));
  $('button', vw).onclick = () => { if (history.state && history.state.x) history.back(); else { try { history.replaceState(history.state, '', location.pathname + location.search) } catch (e) { } vwClose() } };
  $('button', vw).focus();
}
function vwClose() { if (!vw) return; const el = vw; vw = null; el.classList.remove('show'); if (el.classList.contains('toy')) { const f = $('iframe', el); if (f) f.remove() }      // the toy's sound stops at once, not after the fade (a new src would add a step to the history)
  setTimeout(() => el.remove(), 300); if (fine) document.documentElement.classList.add('hascur') }
/* the line toy (site/apps/line/, opened from the logo): the whole screen is the toy, so no bar. A dock at the bottom, where a thumb reaches:
   the x goes back to the same page, the words go straight on to a section */
const TOY = 'line';
function toyOpen(v, t) {
  const here = routeOf(), secs = SECTIONS.map(s => `<a href="${u(s.id + '/')}" data-sec="${s.id}"${s.id === here ? ' aria-current="page"' : ''}>${esc(s[lang])}</a>`).join('');
  vw = h(`<div class="vw toy" role="dialog" aria-modal="true" aria-label="${esc(t)}" data-id="${TOY}"><iframe src="${esc(v.src)}" title="${esc(t)}" allow="autoplay; fullscreen; clipboard-write"></iframe><nav class="dock" dir="${lang === 'he' ? 'rtl' : 'ltr'}"><button class="dock-x" aria-label="${al('Close')}">${I.x}</button><span class="dock-s">${secs}</span></nav></div>`);
  const f = $('iframe', vw), x = $('.dock-x', vw), el = vw;
  const close = () => { if (vw !== el) return; if (history.state && history.state.x) history.back(); else { try { history.replaceState(history.state, '', location.pathname + location.search) } catch (e) { } vwClose() } };
  x.onclick = close;
  $$('[data-sec]', vw).forEach(a => a.onclick = e => {
    e.preventDefault(); e.stopPropagation(); const id = a.dataset.sec;
    if (id === here) return close();
    try { history.replaceState({ n: history.state && history.state.n || 0 }, '', u(id + '/')) } catch (_) { location.href = u(id + '/'); return }      // the toy's step in the history becomes the section: back then goes to where he was before the toy
    vwClose(); fromRoute()
  });
  f.addEventListener('load', () => {
    if (vw !== el) return; f.focus();
    try { f.contentWindow.addEventListener('keydown', e => { if (e.key === 'Escape') close() }, true) } catch (_) { }      // the toy keeps the keys while it has focus: Escape still closes
  });
  document.body.appendChild(vw); requestAnimationFrame(() => vw && vw.classList.add('show'));
}
addEventListener('keydown', e => { if (e.key !== 'Escape' || lb) return; if (vw) $('button', vw).click(); else if (XY.on) $('#xyBack').click(); else if (openId) $('#back').click(); else if (focusId) setFocus(null) });

/* ---------- language ---------- */
function applyLang() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
  fill(document); $$('[data-al]').forEach(el => el.setAttribute('aria-label', al(el.dataset.al))); $$('.lang').forEach(b => { b.textContent = lang === 'he' ? 'EN' : 'עב'; b.setAttribute('aria-label', lang === 'he' ? 'English' : 'עברית') });
  LV.home = []; liven(index, 'home'); const f = focusId; focusId = null; setFocus(f); stageSize(); if (openId) renderSheet(); setTitle(); miniPlace(false)
}
$$('.lang').forEach(b => b.onclick = () => { lang = lang === 'he' ? 'en' : 'he'; try { localStorage.setItem('lang', lang) } catch (e) { } applyLang() });

/* ---------- audio ---------- */
const audio = new Audio(); audio.preload = 'none'; let cur = -1, beatPulse = 0;
const player = $('#player'), plPlay = $('#plPlay'), xyPp = $('#xyPp');
plPlay.innerHTML = xyPp.innerHTML = I.play; $('#xyGo').innerHTML = I.go; $('#plNext').innerHTML = I.next;
function markBeat() { $$('.li[data-beat]').forEach(r => { const on = +r.dataset.beat === cur; r.classList.toggle('on', on); if (!on) r.style.removeProperty('--pr') }) }
// the beat's own file from BeatLife: the grid on its real drum hits, loudness, the photo order and the anime deck
function gridOf(i) {
  const b = B[i]; if (!b || !b.v || b.g || b.gp) return;
  b.gp = fetch(u('clips/b/' + encodeURIComponent(b.id) + '.json')).then(r => r.ok ? r.json() : null).then(d => { if (d && d.g && d.g.length > 8) { b.g = d; if (i === cur) takeOf(b) } }).catch(() => { })
}
// BeatLife cut the anime (and the photos) of every beat more than once. Every play takes one of the cuts at random, never the one that ran last
// a beat BeatLife has not cut yet (he just published it from his phone): his best photos, one every second and a half. Nothing pulses, since the real hits are not known.
function plainCut(b) {
  const n = Math.max(16, Math.ceil((b.d || 180) / .375)), ids = BEST.concat(LIST).filter(i => /^clips\/p\//.test(P[i].u)).slice(0, 160).map(i => [P[i].u.slice(8, -4), P[i].w, P[i].h]);
  return { free: 1, bpm: 40, d: b.d || 180, q0: 0, g: Array.from({ length: n }, (_, k) => k * .375), pk: Array(64).fill(.5), ph: { ids, q: Array.from({ length: Math.ceil(n / 4) }, (_, k) => k % ids.length) } }
}
function takeOf(b) {
  const A = b.g && b.g.an; if (!A || !A.takes) return; A.main = A.main || { clips: A.clips, v: A.v, ph: b.g.ph }; const L = [0, ...A.takes].filter(n => n !== A.now), n = L[Math.floor(Math.random() * L.length)];
  const set = d => { A.clips = d.clips; A.v = d.v; A.now = n; if (d.ph || A.main.ph) b.g.ph = d.ph || A.main.ph; XY.anKey = XY.an = XY.phKey = null; XY.anF = -1 }; if (!n) return set(A.main);
  fetch(u('clips/b/' + encodeURIComponent(b.id) + '.v' + n + '.json')).then(r => r.ok ? r.json() : null).then(d => { if (d && d.v && b.g.an === A) set(d) }).catch(() => { })
}
function load(i) { cur = i; audio.src = D.audio + encodeURIComponent(B[i].f); $('#plTitle').textContent = B[i].t; if (!player.classList.contains('show')) { player.classList.add('show'); miniPlace(true) } markBeat(); if (!B[i].v && !B[i].g) B[i].g = plainCut(B[i]); if (B[i].g) takeOf(B[i]); else gridOf(i); XY.phKey = XY.anKey = null; XY.phShown = ''; XY.anF = -1 }
function play(i) { if (i !== cur) load(i); return audio.play().catch(() => { }) }
// the player's own order of the beats: shuffled anew on every visit. The dial shows this order and "next" follows it.
const ORD = B.map((_, i) => i); for (let i = ORD.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[ORD[i], ORD[j]] = [ORD[j], ORD[i]] }
// the beats he chose to open with (content/site.json, "opening"): the first one is always the first, the others follow it in a new order every time
const OPEN = (D.opening || []).map(id => B.findIndex(b => b.id === id)).filter(i => i >= 0);
if (OPEN.length) { const rest = ORD.filter(i => !OPEN.includes(i)), first = OPEN[0], more = ORD.filter(i => OPEN.includes(i) && i !== first), m = ORD.length >> 1; ORD.splice(0, ORD.length, ...rest.slice(0, m), first, ...more, ...rest.slice(m)) }
const POS = []; ORD.forEach((b, k) => POS[b] = k);
function nextI(step = 1) { const n = B.length; return ORD[((cur < 0 ? n >> 1 : POS[cur] + step) + n * 2) % n] }   // a visit starts in the middle of the dial, so there are beats on both sides
function toggle() { if (cur < 0) return play(nextI()); audio.paused ? audio.play().catch(() => { }) : audio.pause() }
function sync() {
  const p = !audio.paused, l = p ? 'Pause' : 'Play';
  [plPlay, xyPp].forEach(b => { b.innerHTML = p ? I.pause : I.play; name(b, l) }); clearTimeout(XY.goT); if (!p && XY.on) XY.goT = setTimeout(() => { if (XY.on && audio.paused) $('#xyGo').hidden = false }, 260); if (p) { $('#xyGo').hidden = true; loop() } else beatPulse = 0
}
let heard = false; audio.addEventListener('playing', () => { heard = true; if (XY.on) hintOn() });      // the four words of the first visit wait for the first sound
audio.addEventListener('play', sync); audio.addEventListener('pause', sync);
audio.addEventListener('ended', () => play(nextI()));
audio.addEventListener('error', () => { if (cur >= 0 && !audio.paused) play(nextI()) });
plPlay.onclick = xyPp.onclick = $('#xyGo').onclick = toggle; $('#plNext').onclick = () => play(nextI());
{ const g = $('#xyGo'), st = $('#xy');      // the glass play: its shine leans toward the mouse, like the mouse is the light
  st.addEventListener('pointermove', e => { if (g.hidden || e.pointerType !== 'mouse') return; const r = g.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 360) * 30; g.style.setProperty('--gx', (50 + dx / d * k).toFixed(1) + '%'); g.style.setProperty('--gy', (50 + dy / d * k).toFixed(1) + '%') });
  st.addEventListener('pointerleave', () => { g.style.removeProperty('--gx'); g.style.removeProperty('--gy') }) }
$('#plTitle').onclick = () => { if (routeOf() === 'music') up('player'); else go('music') };
document.addEventListener('click', e => {
  const r = e.target.closest('[data-beat]'); if (r) { const i = +r.dataset.beat; if (i === cur) toggle(); else play(i); return }
  const p = e.target.closest('[data-photo]'); if (p) lbOpen(+p.dataset.photo, p);
});
// another sound starts (a song on YouTube or Spotify, here or in a new tab): the beat makes room for it
document.addEventListener('click', e => { const a = e.target.closest('a[href]'); if (a && /youtu\.?be|spotify\.com/.test(a.href)) audio.pause() });
addEventListener('blur', () => setTimeout(() => { const a = document.activeElement; if (a && a.tagName === 'IFRAME' && !a.closest('.vw')) audio.pause() }, 0));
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
      beatPulse = audio.paused || calm || G.free ? 0 : Math.exp(-5 * fr) * (.45 + .55 * lvl);
      if (!calm && !audio.paused && cho) { const bar = Math.floor((pos - G.q0) / 4); if (bar !== lastBar) { if (lastBar !== null) cho.classList.toggle('play'); lastBar = bar } }
    } else beatPulse = 0;
    const pr = Math.min(1, t / (audio.duration || b.d || 1));
    const on = $('.li.on'); if (on) on.style.setProperty('--pr', pr.toFixed(4));
    if (!audio.paused) raf = requestAnimationFrame(tick);
  }; raf = requestAnimationFrame(tick);
}

/* ---------- logo: his line, drawn as one stroke, moving like a sound wave around its own shape; click opens the line toy ---------- */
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
mark.addEventListener('click', () => { if (!D.x[TOY]) return; try { history.pushState({ n: ++depth, x: 1 }, '', location.pathname + '#' + TOY) } catch (_) { } vwOpen(TOY) });      // his word (2026-12-27): the logo opens the line to play with

/* ---------- drawings inside the texts: one round line each, like his logo, moving like a sound wave. They draw themselves when they come into sight, and the beat moves them ----------
   A shape gets the time in seconds, the beat (0..1) and how close the hand is (0..1) and gives back its lines, 40 units high. */
const seg = (...p) => { const o = [p[0]]; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, d] = p[i], n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / 2)); for (let k = 1; k <= n; k++) o.push([a + (c - a) * k / n, b + (d - b) * k / n]) } return o };
const arc = (x, y, rx, ry, a, b, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const q = a + (b - a) * i / n; return [x + rx * Math.cos(q), y + ry * Math.sin(q)] });
const turn = (L, x, y, a, dx = 0, dy = 0) => { const c = Math.cos(a), s = Math.sin(a); return L.map(l => l.map(([p, q]) => [x + (p - x) * c - (q - y) * s + dx, y + (p - x) * s + (q - y) * c + dy])) };
const every = (t, gap, len) => { const p = t % gap / len; return p < 1 ? p : 0 };      // 0..1 for `len` seconds, once every `gap` seconds
const PI = Math.PI;
const SHAPES = {
  // his logo, small
  line: { w: 80, own: 1, up: 1, at: (t, b, e) => { const k = 80 / LINE.w; return [LP.map(([x, y]) => { const f = sstep(wx0 - 40, wx0 + 140, x); return [x * k, (wyb + (y - wyb) * (1 + f * (.2 * Math.sin(t * 2.6 - x * .016) + .6 * b + .5 * e)) + f * 5 * Math.sin(t * 4 - x * .03)) * k] })] } },
  // the sea of tel aviv runs into the buildings of new york, which jump like the bars of an equalizer
  city: { w: 76, at: (t, b, e) => {
    const L = []; for (let x = 0; x <= 26; x += 1.5) L.push([x, 34 + 2.8 * Math.sin(x * .62 - t * 3.2) * Math.min(1, (26 - x) / 7)]);
    [12, 21, 15, 25, 9].forEach((h, i) => { const q = h * (.88 + .12 * Math.sin(t * 1.9 + i * 2.1)) + (4 * b + 3 * e) * (i % 2 ? 1 : .5), x = 28 + i * 9, y = 34 - q; L.push(...seg(i ? [x, 34 - L.h] : [x, 34], [x, y]), ...(i === 3 ? seg([x, y], [x + 3, y], [x + 4.5, y - 6], [x + 6, y], [x + 9, y]) : seg([x, y], [x + 9, y]))); L.h = q });
    L.push(...seg([73, 34 - L.h], [73, 34], [76, 34])); return [L]
  } },
  // a button that gets pressed. It is a real one: it plays the music
  button: { w: 60, press: 1, at: (t, b, e, d) => {
    const s = every(t, 2.8, .5), p = Math.max(d.down ? 1 : 0, b, Math.sin(PI * s) * (b ? 0 : 1)), y = 12 + 8 * p, r = 4, L = arc(10, 27, 4, 4, PI, PI * 1.5, 5).concat(seg([10, 23], [17, 23], [17, y + r]), arc(17 + r, y + r, r, r, PI, PI * 1.5, 5), seg([17 + r, y], [43 - r, y]), arc(43 - r, y + r, r, r, -PI / 2, 0, 5), seg([43, y + r], [43, 23], [50, 23]), arc(50, 27, 4, 4, -PI / 2, 0, 5), arc(50, 33, 4, 4, 0, PI / 2, 5), seg([50, 37], [10, 37]), arc(10, 33, 4, 4, PI / 2, PI, 5), seg([6, 33], [6, 27]));
    const q = Math.max(0, p - .25) * 8, o = y - 6; return q > .6 ? [L, seg([17, 23], [43, 23]), seg([30, o], [30, o - q]), seg([18, o + 1], [18 - q * .6, o + 1 - q * .7]), seg([42, o + 1], [42 + q * .6, o + 1 - q * .7])] : [L, seg([17, 23], [43, 23])]
  } },
  // rolls back and forth, and now and then does a flip
  skate: { w: 74, at: (t, b, e, d) => {
    const x = 5 + 4 * Math.sin(t * 1.4), kf = d.flip ? Math.min(1, (t - d.flip) / .9) : 0, j = kf || (d.jump ? Math.min(1, (t - d.jump) / .75) : every(t + 1.2, 4.6, .75)), q = kf ? 0 : j * j * (3 - 2 * j), g = t * 7 + x * .3, up = -(kf ? 22 : 15) * 4 * j * (1 - j) - 2 * b;
    if (kf >= 1) d.flip = 0;
    const roll = kf ? Math.cos(2 * PI * (kf * kf * (3 - 2 * kf))) : 1, rl = L => L.map(l => l.map(([p, q2]) => [p, 22 + (q2 - 22) * roll]));      // a kickflip: seen from the side, the board turns over its long axis
    return turn(rl([arc(11, 10, 11, 12, PI * .86, PI * .5, 8).concat(seg([11, 22], [55, 22]), arc(55, 10, 11, 12, PI * .5, PI * .14, 8)), arc(17, 28.6, 3.8, 3.8, g, g + 5.5, 14), arc(49, 28.6, 3.8, 3.8, g, g + 5.5, 14)]), 33, 22, 2 * PI * q + .03 * Math.sin(t * 2.8), x, up + 3)
  } },
  // headphones, the cups kick on the beat
  phones: { w: 46, at: (t, b, e) => {
    const o = 2.6 * b + 1.4 * e + .7 * Math.sin(t * 3), cup = (x, s) => seg([x, 21], [x + 6 * s, 21]).concat(arc(x + 6 * s, 24, 2.5, 3, -PI / 2, s > 0 ? 0 : -PI, 5), arc(x + 6 * s, 32, 2.5, 3, s > 0 ? 0 : PI, PI / 2, 5), seg([x + 6 * s, 35], [x, 35], [x, 21]));
    return [arc(23, 22, 16 + o * .5, 17 + o * .4, PI, 2 * PI), cup(7 - o, 1), cup(39 + o, -1)]
  } },
  // music turns into tech: a round wave that becomes a square one
  morph: { w: 88, own: 1, at: (t, b, e) => [Array.from({ length: 89 }, (_, x) => { const s = Math.sin(x * .4 - t * 3.4), k = sstep(.34, .62, x / 88); return [x, 20 + (8 + 4 * b + 3 * e) * Math.min(1, x / 6, (88 - x) / 4) * (s * (1 - k) + Math.max(-1, Math.min(1, s * 7)) * k)] })] },
  // two gears, one step on every beat
  gears: { w: 58, at: (t, b, e) => {
    const g = (x, y, r, n, h, a) => Array.from({ length: n * 10 + 1 }, (_, i) => { const q = i / (n * 10) * 2 * PI, z = r + h * (.5 + .5 * Math.max(-1, Math.min(1, Math.cos(n * q) * 3))); return [x + z * Math.cos(q + a), y + z * Math.sin(q + a)] }), a = t * (.55 + e) + .16 * b;
    return [g(20, 22, 11, 8, 4, a), arc(20, 22, 4, 4, 0, 2 * PI, 14), g(45, 13, 6, 5, 3.6, -a * 1.6 + .3)]
  } },
  // two notes that hop in turn
  note: { w: 44, up: 1, at: (t, b, e) => {
    const h = k => (3.4 + 3 * e) * Math.max(0, Math.sin(t * 3.4 + k)) + 4 * b, p = h(0), q = h(2.4);
    return [arc(9.5, 32 - p, 5.5, 4, 0, 2 * PI, 18).concat(seg([15, 32 - p], [15, 10 - p], [36, 6 - q], [36, 29 - q]), arc(30.5, 29 - q, 5.5, 4, 0, 2 * PI, 18))]
  } },
  heli: { w: 78, at: (t, b, e) => {
    const c = 22 * (.25 + .75 * Math.abs(Math.cos(t * 8))), r = t * 11;
    return turn([arc(25, 24, 14, 9, -.25, 2 * PI - .25).concat(seg([38.6, 21.8], [66, 18], [69, 11])), seg([25, 15], [25, 9]), seg([25 - c, 9], [25 + c, 9]), seg([17, 32.4], [16, 37]), seg([33, 32], [34, 37]), seg([11, 37], [40, 37]), seg([69 - 4 * Math.cos(r), 11 - 4 * Math.sin(r)], [69 + 4 * Math.cos(r), 11 + 4 * Math.sin(r)])], 35, 22, .05 * Math.sin(t * 1.7), 1.5 * Math.sin(t * 1.1), 1.8 * Math.sin(t * 2.1) - 2 * b - 2 * e)
  } }
};
const pathOf = (s, t, b, e, d) => s.at(t, b, e, d).map(l => l.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + (s.own ? y : y + (.3 + .9 * b + .4 * e) * Math.sin(t * 5 - x * .34)).toFixed(1)).join('')).join('');
// the word each one stands after: [shape, English, Hebrew]. About first, then the Artlist page
// his word (2026-12-20): "a bit much". These three stay; the others are drawn when the hand is on their paragraph, or on a phone when it reaches the middle of the screen
const STAY = new Set(['line', 'button', 'skate', 'heli']);
const DW = [['line', 'chocho', "צ'וצ'ו"], ['city', 'york', 'בניו יורק'], ['button', 'button', 'כפתור'], ['skate', 'skateboarding', 'סקייטבורד'], ['phones', 'studios', 'באולפנים'], ['morph', 'tech', 'הטכנולוגיה'], ['gears', 'tools', 'פנימיים'], ['note', 'fun', 'להנאתי']];
const DA = [['heli', 'helicopters', 'מסוקים'], ['skate', 'sessions', 'סקייטרים'], ['city', 'nights', 'בעיר']];
const bare = w => w.toLowerCase().replace(/[.,:;!?]+$/, '');
let DD = [];
const ddSee = 'IntersectionObserver' in window ? new IntersectionObserver(es => { for (const x of es) { const d = DD.find(q => q.el === x.target); if (d) { d.on = x.isIntersecting; if (d.on && !d.t0) { d.t0 = performance.now(); d.el.classList.add('in') } } } }, { root: sheet, rootMargin: '0px 0px -6% 0px' }) : null;
function ddNew(kind) {
  const s = SHAPES[kind], el = h(`<${s.press ? 'button' : 'span'} class="dd${s.up ? ' up' : ''}${STAY.has(kind) ? '' : ' hov'}${s.press ? '' : ' toy'}" style="width:${(s.w / 40 * 1.5).toFixed(2)}em"${s.press ? ` data-al="Play" aria-label="${al('Play')}"` : ' aria-hidden="true"'}><svg viewBox="0 0 ${s.w} 40" aria-hidden="true"><path pathLength="1"/></svg></${s.press ? 'button' : 'span'}>`);
  const d = { el, s, p: $('path', el), on: !ddSee, t0: 0, e: 0, st: {}, box: null }; d.p.setAttribute('d', pathOf(s, .1, 0, 0, d.st)); DD.push(d);
  if (s.press) { el.addEventListener('pointerdown', () => { d.st.down = 1 }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) el.addEventListener(n, () => { setTimeout(() => { d.st.down = 0 }, 110) }); el.addEventListener('click', toggle) }
  else el.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (s === SHAPES.skate) { if (!d.st.flip) d.st.flip = performance.now() / 1000 } else if (s === SHAPES.line && D.x[TOY]) { try { history.pushState({ n: ++depth, x: 1 }, '', location.pathname + '#' + TOY) } catch (_) { } vwOpen(TOY) } else ddFly(d) });     // the board does a kickflip; his logo opens the line toy, like the logo at the top; the others leave the text and float
  if (ddSee) ddSee.observe(el); else el.classList.add('in'); if (ddMid && !STAY.has(kind)) ddMid.observe(el); return el
}
const ddMid = 'IntersectionObserver' in window && matchMedia('(hover:none)').matches ? new IntersectionObserver(es => { for (const x of es) x.target.classList.toggle('mid', x.isIntersecting) }, { root: sheet, rootMargin: '-36% 0px -36% 0px' }) : null;
const ddOff = () => { for (const d of DD) if (d.fly) d.fly.el.remove(); DD = []; if (ddSee) ddSee.disconnect(); if (ddMid) ddMid.disconnect() };
// a drawing that was clicked lifts out of its word, grows, and drifts around the page on the beat. A touch on it sends it home
function ddFly(d) {
  if (d.fly || calm) return; const r = $('svg', d.el).getBoundingClientRect(), s = d.s, rtl = !d.s.up && document.documentElement.dir === 'rtl';
  const el = h(`<span class="dd-fly" aria-hidden="true"><svg viewBox="0 0 ${s.w} 40"${rtl ? ' style="transform:scaleX(-1)"' : ''}><path/></svg></span>`); document.body.appendChild(el);
  const a0 = Math.random() * 2 * PI;
  d.fly = { el, p: $('path', el), x: r.left, y: r.top, w: r.width, h: r.height, k: 1, vx: Math.cos(a0) * 1.6, vy: -1.8 - Math.random(), rot: 0, seed: Math.random() * 99, back: 0 };
  d.el.classList.add('gone'); el.addEventListener('click', () => { if (d.fly && !d.fly.back) d.fly.back = performance.now() });
}
function flyStep(d, t) {
  const f = d.fly, W = innerWidth, H = innerHeight;
  if (f.back) {      // home: back into the word, wherever the page has scrolled it
    const r = $('svg', d.el).getBoundingClientRect(), e = Math.min(1, (t - f.back) / 650), m = e * e * (3 - 2 * e);
    f.x += (r.left - f.x) * (.12 + .5 * m); f.y += (r.top - f.y) * (.12 + .5 * m); f.k += (1 - f.k) * .2; f.rot *= .8;
    if (e >= 1) { f.el.remove(); d.fly = null; d.el.classList.remove('gone'); return }
  } else {
    const w = t / 1000 + f.seed;
    f.vx += Math.cos(w * .7) * .045 + Math.sin(w * 1.9) * .02; f.vy += Math.sin(w * .55) * .045 - beatPulse * .08;
    const sp = Math.hypot(f.vx, f.vy), mx2 = 2.2 + beatPulse * 2; if (sp > mx2) { f.vx *= mx2 / sp; f.vy *= mx2 / sp }
    f.x += f.vx; f.y += f.vy; f.k += (2.3 - f.k) * .03; f.rot = Math.max(-14, Math.min(14, f.vx * 4));
    const bw = f.w * f.k, bh = f.h * f.k;
    if (f.x < 8) { f.x = 8; f.vx = Math.abs(f.vx) } if (f.x > W - bw - 8) { f.x = W - bw - 8; f.vx = -Math.abs(f.vx) }
    if (f.y < 8) { f.y = 8; f.vy = Math.abs(f.vy) } if (f.y > H - bh - 8) { f.y = H - bh - 8; f.vy = -Math.abs(f.vy) }
  }
  f.el.style.width = (f.w * f.k).toFixed(1) + 'px'; f.el.style.height = (f.h * f.k).toFixed(1) + 'px';
  f.el.style.transform = `translate(${f.x.toFixed(1)}px,${f.y.toFixed(1)}px) rotate(${f.rot.toFixed(1)}deg)`
}
// the Artlist page is plain text: the word and its drawing are tied together so they never part at the end of a line
function ddText(root) {
  const left = DA.slice(), walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), T = []; while (walk.nextNode()) T.push(walk.currentNode);
  for (let n of T) for (const w of left.slice()) {
    const m = n.data.match(new RegExp('(^|\\s)(' + w[lang === 'he' ? 2 : 1] + '[.,]?)(?=\\s|$)')); if (!m) continue; left.splice(left.indexOf(w), 1);
    const a = n.splitText(m.index + m[1].length), rest = a.splitText(m[2].length), b = h('<span class="dw"></span>'); a.replaceWith(b); b.append(a, ddNew(w[0])); n = rest
  }
}
function ddFrame(t) {
  for (const d of DD) {
    if (!d.on && !d.fly) continue; const hot = d.box && d.box.matches(':hover'); if (hot && !d.hot && d.s === SHAPES.skate) d.st.jump = t / 1000; d.hot = hot; if (d.st.jump && t / 1000 - d.st.jump > .75) d.st.jump = 0;
    d.e += ((hot ? 1 : 0) - d.e) * .12; const path = pathOf(d.s, t / 1000, beatPulse, d.e, d.st); d.p.setAttribute('d', path);
    if (d.fly) { d.fly.p.setAttribute('d', path); flyStep(d, t) }
    if (d.s.press) { const k = audio.paused ? 'Play' : 'Pause'; if (d.el.dataset.al !== k) name(d.el, k); d.el.classList.toggle('on', !audio.paused) }
  }
}

/* ---------- peek image for rows that have one ---------- */
const peek = $('#peek'), peekImg = $('img', peek); let peekOn = false, px = 0, py = 0, pr = 0;
let peekLi = null, peekT = 0;
// on the wall of cards the picture itself turns the pages
let cardLi = null, cardT = 0; const cardWide = () => matchMedia('(min-width:981px)').matches;
function cardOn(li) {
  clearInterval(cardT); if (cardLi) { const im = $('.li-p', cardLi); if (im && im.dataset.src0) im.src = im.dataset.src0 } cardLi = li; if (!li || !li.dataset.peeks || $('.li-q', li)) return;
  const im = $('.li-p', li), list = li.dataset.peeks.split('|'); let k = 0; im.dataset.src0 = im.dataset.src0 || im.getAttribute('src'); const L = list.map(s => { const x = new Image(); x.src = s; return x });
  cardT = setInterval(() => { if (!li.isConnected) return cardOn(null); for (let q = 0; q < L.length; q++) { k = (k + 1) % L.length; if (L[k].complete && L[k].naturalWidth) break } im.src = list[k] }, calm ? 2600 : 1000)
}
function peekOff() { peekOn = false; peekLi = null; clearInterval(peekT); peek.classList.remove('on') }
if (fine) {
  document.addEventListener('pointerover', e => {
    const li = e.target.closest && e.target.closest('[data-peek]');
    if (li && li.closest('.cards') && cardWide()) { if (peekOn) peekOff(); if (li !== cardLi) cardOn(li); return } if (cardLi) cardOn(null);
    if (li) { if (li !== peekLi) { peekLi = li; clearInterval(peekT); const list = li.dataset.peeks ? li.dataset.peeks.split('|') : [li.dataset.peek]; let k = 0; peekImg.src = list[0]; if (list.length > 1) { list.forEach(u2 => { new Image().src = u2 }); peekT = setInterval(() => { k = (k + 1) % list.length; peekImg.src = list[k] }, calm ? 2600 : 1300) } } if (!peekOn) { px = mx; py = my } peekOn = true; peek.classList.add('on') } else if (peekOn) peekOff()
  })
}

/* ---------- pointer, cursor and the frame loop ---------- */
const curEl = $('#cur'), curPath = $('path', curEl); let cxp = 0, cyp = 0, camp = 0, hot = false, gx = innerWidth / 2, gy = innerHeight / 2, fc = 0, started = performance.now();
const buf = new Array(48).fill(0);
if (fine) document.documentElement.classList.add('hascur');
addEventListener('pointermove', e => {
  lastPT = e.pointerType; mx = e.clientX; my = e.clientY; pact = true; wake();
  if (fine) { hot = !!(e.target.closest && e.target.closest('a,button')) || (!openId && !XY.on && !vw && stageHot(e)); curEl.classList.add('show') }
}, { passive: true });
const rest = e => { if (e.pointerType !== 'mouse') { pact = false; wake() } };
addEventListener('pointerup', rest); addEventListener('pointercancel', rest);
document.documentElement.addEventListener('mouseleave', () => { pact = false; curEl.classList.remove('show'); wake() });
// night only: a silver light passes over everything that is chosen or playing. With music: once a bar, starting on its first beat. In silence: every few seconds.
const night = matchMedia('(prefers-color-scheme:dark)'), GL = { el: [], ch: [], row: null, n: 0, p: -1 };
function glintAt(t) {
  const G = cur >= 0 && !audio.paused && B[cur].g;
  if (G) { const b = beatPos(audio.currentTime, G.g) - G.q0, k = ((b % 4) + 4) % 4 / 1.7; return k < 1 ? k : 1 }
  const k = t % 5600 / 1300; return k < 1 ? k : 1
}
const glDrop = e => { e.classList.remove('gl-t', 'gl-l'); e.style.removeProperty('--gx') };
function glintOff() { GL.el.forEach(glDrop); for (const c of GL.ch) c.style.color = ''; GL.el = []; GL.ch = []; GL.row = null; GL.p = -1 }
function glint(t) {
  if (calm) return; if (!night.matches) { if (GL.el.length) glintOff(); return }
  const row = $('.li.on');
  if (row !== GL.row || GL.n++ % 20 === 0) {      // who wears it now
    const txt = $$('.tg.on,.pset:not([hidden]) span'), ln = $$('a.kw'); if (row) ln.push(row); const all = txt.concat(ln);
    for (const e of GL.el) if (!all.includes(e)) glDrop(e);
    for (const e of txt) e.classList.add('gl-t'); for (const e of ln) e.classList.add('gl-l'); GL.el = all; GL.p = -1;
    if (row !== GL.row || (row && GL.ch[0] && !GL.ch[0].isConnected)) { for (const c of GL.ch) c.style.color = ''; GL.ch = row ? $$('.ch', row) : []; GL.row = row }
  }
  if (!GL.el.length) return; const k = glintAt(t); if (k === GL.p) return; GL.p = k;
  const e = k * k * (3 - 2 * k), x = (lang === 'he' ? 100 * e : 100 - 100 * e).toFixed(1) + '%', at = -.3 + 1.6 * e, n = Math.max(1, GL.ch.length - 1);
  for (const q of GL.el) q.style.setProperty('--gx', x);
  GL.ch.forEach((c, i) => { const d = (i / n - at) / .16, m = k === 1 ? 0 : Math.exp(-d * d); c.style.color = m < .02 ? '' : `rgb(${31 + 207 * m | 0},${138 + 107 * m | 0},${87 + 154 * m | 0})` })
}
function frame(t) {
  requestAnimationFrame(frame); if (document.hidden) return;
  const now = t / 1000, rtl = lang === 'he', W = innerWidth, H = innerHeight;
  if (fine && !vw) {
    const dx = mx - cxp, dy = my - cyp; cxp += dx * .5; cyp += dy * .5; camp += ((Math.min(8, Math.hypot(dx, dy) * .4) + beatPulse * 6 + (calm ? 0 : 1)) - camp) * .2;
    let d = ''; for (let i = 0; i <= 16; i++) { d += (i ? 'L' : 'M') + (i * 2.5) + ' ' + (10 + camp * Math.sin(i * .85 - t * .012) * Math.sin(Math.PI * i / 16)).toFixed(2) }
    curPath.setAttribute('d', d); curEl.style.transform = `translate(${(cxp - 20).toFixed(1)}px,${(cyp - 10).toFixed(1)}px)`; curEl.classList.toggle('hot', hot && !XY.on)
  }
  if (XY.on) { xyFrame(t); return }
  miniFrame(t); if (!openId && !vw) stageFrame(t);
  if (vw) return; glint(t);
  if (!openId && !mark.classList.contains('cho') && (!calm || fc < 2)) drawLine(t);
  if (DD.length && !calm) ddFrame(t);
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

/* ---------- the stage: what the home page shows beside the words ----------
   One canvas and one set of picture tiles that never goes away. Every word is a formation of the same tiles:
     nothing pointed at - he stands there, the tiles wait behind him
     photos   - his best photos, a wall of columns that drift past each other
     player   - a round doorway. Inside it anime flies by on the left and his photos on the right, out of a small screen that cuts on the beat
     things   - the pictures of the things, each with its name          music & sound - the same, riding a sound wave
     about    - the city opens behind him
   Moving between words never starts over: each tile leaves from where it is right now, on a small curve, a moment after its neighbour. */
const ST = { cv: $('#stage'), W: 0, H: 0, k: 1, F: null, one: false, mode: '', t0: 0, T: [], ready: false, cards: [], grp: [], por: 0, px: 0, py: 0, R: 0, hover: -1, sc: 0, st: 0, sv: 0, max: 0, col: 0, top0: 0, top1: 0, fl: [], me: { x: 0, y: 0, h: 0, a: 0 }, city: 0, out: 0, tz: 0, vx: 0, vy: 0, beat: 0, vt: 0, lt: 0 };
const sx = ST.cv.getContext('2d'), SI = new Map();
const simg = src => { let im = SI.get(src); if (im) { if (SI.size > 190) { SI.delete(src); SI.set(src, im) } return im } im = new Image(); im.decoding = 'async'; im.src = src; SI.set(src, im); if (SI.size > 220) SI.delete(SI.keys().next().value); return im };   // pictures nobody looked at for a while are let go
const eio = x => x < 0 ? 0 : x > 1 ? 1 : x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, mix = (a, b, e) => a + (b - a) * e;
const frac = x => x - Math.floor(x), rnd = i => frac(Math.sin(i * 127.1 + 11.7) * 43758.5453);
// the best rated photos, in a new order on every visit
const BEST = P.map((p, i) => [i, p.r == null ? 0 : p.r]).sort((a, b) => b[1] - a[1]).slice(0, saver0() ? 40 : 96).map(x => [x[0], Math.random()]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
const LIST = BEST.concat(PORD.filter(i => !BEST.includes(i)));
function saver0() { return !!(navigator.connection && navigator.connection.saveData) }
const AN = D.anime || [];
const srcP = (n, L = LIST) => { const i = L[((n % L.length) + L.length) % L.length], p = P[i]; return { key: 'p' + i, url: pim(p, 1), ar: p.h / p.w, photo: i } };
const srcA = n => { const c = AN[((n % AN.length) + AN.length) % AN.length]; return { key: 'a' + c[0], url: D.media + 'clips/a/' + c[0] + '.webp', ar: 240 / c[2], clip: c } };
const stageRows = id => ROWS[id] ? ROWS[id](id === 'projects').filter(r => r.img) : [];
// his own line, under (on a phone: over) the doorway
const DOOR = { en: "for years i've been taking pictures of every beautiful thing i see, and making beats on the side. turns out i was working on a music video.", he: 'שנים אני מצלם כל דבר יפה שאני רואה, ובמקביל עושה ביטים. מסתבר שעבדתי על קליפ.' };
function stageHtml(id) {
  if (id === 'player') return `<p class="cap lv" ${bi(DOOR.en, DOOR.he)} data-b="320" data-a="380" data-st="9" data-d0="420"></p>`;
  if (id === 'about') return `<p class="cap lv" ${bi(D.about.en[0], D.about.he[0] || D.about.en[0])} data-b="320" data-a="380" data-st="5" data-d0="260"></p><div class="more">${D.about.en.slice(1).map((t, i) => `<p class="ap lv" data-kws ${bi(t, D.about.he[i + 1] || t)} data-b="320" data-a="380" data-st="2" data-d0="${500 + i * 90}"></p>`).join('')}${D.about.mail ? `<p><a href="mailto:${esc(D.about.mail)}">${esc(D.about.mail)}</a></p>` : ''}<p class="ln">${D.about.links.map(l => `<a href="${esc(l[2])}" target="_blank" rel="noopener" ${bi(l[0], l[1])}></a>`).join('')}</p></div>`;
  if (id === 'built' || id === 'adam' || id === 'projects') { const L = stageRows(id), gs = id === 'built' ? groupsOf(L) : null; return L.map((r, i) => `<a class="sc" href="${esc(r.href)}"${r.ext ? ' target="_blank" rel="noopener"' : ''}${r.x ? ` data-x="${esc(r.x)}"` : ''}${r.art ? ` data-go="${esc(r.art)}"` : ''} data-n="${i}"><span class="lt lv" ${bi(r.en, r.he)} data-d0="${380 + i * 60}" data-st="12"></span></a>`).join('') + (gs ? gs.map((g, j) => g.h ? `<p class="sg lv" ${bi(g.h.en, g.h.he || g.h.en)} data-b="560" data-a="200" data-st="20" data-d0="${300 + j * 500}"></p>` : '<p class="sg"></p>').join('') : '') }
  return ''
}
// the free area: beside the words on a wide window, under them on a phone
const tall = document.createElement('i'); tall.style.cssText = 'position:absolute;top:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none'; document.body.appendChild(tall);
function stageSize() {
  const d = Math.min(devicePixelRatio || 1, 2), W = innerWidth; ST.one = W <= 980 && innerHeight > W * .9; home.classList.toggle('one', ST.one); ST.cv.classList.toggle('one', ST.one);
  // ST.H is the whole glass; ST.B is the part of it behind the browser's bottom bar (Safari), where only pictures may stand, no words
  const H = ST.one ? Math.max(innerHeight, Math.min(innerHeight + 160, tall.offsetHeight)) : innerHeight; ST.W = W; ST.H = H; ST.B = H - innerHeight; ST.k = d;
  if (ST.cv.width !== Math.round(W * d) || ST.cv.height !== Math.round(H * d)) { ST.cv.width = Math.round(W * d); ST.cv.height = Math.round(H * d) }
  for (const a of ixs) a.style.cssText = ''; ST.col = 0; ST.colD = -1;
  let l = 1e9, r = 0, b = 0, b0 = 0; for (const a of ixs) { const q = a.getBoundingClientRect(); let w0 = 1e9, w1 = 0; for (const s of $$('.wd', a)) { const z = s.getBoundingClientRect(); w0 = Math.min(w0, z.left); w1 = Math.max(w1, z.right) } if (w1) { l = Math.min(l, w0); r = Math.max(r, w1) } b = Math.max(b, q.bottom); if (!b0) b0 = q.bottom } ST.rowY = ixs.map(a => a.offsetTop);
  const rtl = lang === 'he', gap = Math.max(28, W * .035);
  ST.F = ST.one ? { x: 0, y: Math.round(b + 18), w: W, h: H - ST.B - Math.round(b + 18) } : rtl ? { x: 0, y: 0, w: Math.max(200, l - gap), h: H } : { x: Math.min(r + gap, W - 200), y: 0, w: Math.max(200, W - r - gap), h: H };
  ST.rtl = rtl; const F = ST.F; ST.top0 = F.y; ST.top1 = ST.one ? Math.round(b0 + 14) : F.y; ST.capF = Math.max(16, Math.min(20, W * .015)); ST.capW = ST.one ? Math.min(F.w - 44, 520) : Math.max(260, Math.min(F.w - 380, 480)); ST.capH = lines(DOOR[lang], ST.capW, ST.capF) * ST.capF * 1.45;      // a wide window: narrow enough to stay clear of the floating player
  if (ST.one) { ST.R = Math.min(F.w * .46, (F.h - ST.capH - 34) / 2); ST.py = F.y + ST.capH + 16 + ST.R + (F.h - ST.capH - 34 - ST.R * 2) * .3 } else { ST.R = Math.min(F.w * .44, F.h * .39, (F.h - ST.capH - 108) / 2); ST.py = 40 + ST.R + (F.h - ST.capH - 108 - ST.R * 2) * .4 }
  ST.px = F.x + F.w * .5;
  const tw = W <= 600 ? 96 : 124, nc = Math.max(3, Math.round(F.w / tw)), n = Math.max(36, Math.min(99, nc * Math.ceil((H - ST.top1) / (tw * 1.12) + 1.9))); ST.nc = nc; while (ST.T.length < n) { const i = ST.T.length; ST.T.push({ i, x: ST.px, y: H, w: 10, h: 10, a: 0, r: 0, z: 0, fx: 0, fy: 0, fw: 0, fh: 0, fa: 0, fr: 0, vx: 0, vy: 0, d: 0, c: 0, s: null, s2: null, m: 1, up: 0 }) } ST.T.length = n;
  stageWall(); stageCards(); stageLabels(); ST.ready = true; ST.dirty = true
}
addEventListener('resize', stageSize); if (document.fonts && document.fonts.ready) document.fonts.ready.then(stageSize);
// where he stands. The cutout is 831 x 882; y is his bottom edge
function stageMe(mode) {
  const F = ST.F, H = ST.H, W = ST.W, sgn = ST.rtl ? -1 : 1;
  if (mode === 'about') { const top = ST.one ? 96 : 190, h = Math.min((H - ST.B - ST.top0 - top) * (ST.one ? .9 : .8), F.w * .74); return { x: F.x + F.w / 2, y: ST.one ? H - ST.B - 22 : Math.min(H - 54, F.y + top + h + 70), h, a: 1 } }
  if (mode === 'player') return { x: ST.px, y: ST.py, h: 0, a: 0 };
  const h = ST.one ? Math.min(F.h * .96 + ST.B, W * .92) : Math.min(H * .8, F.w * .98), x = ST.one ? (ST.rtl ? h * .42 : W - h * .42) : F.x + F.w / 2 - sgn * F.w * .02;
  return mode ? { x, y: H + h * .55, h: h * .9, a: 0 } : { x, y: H, h, a: 1 }
}
function stageWall() {
  const F = ST.F, gap = ST.one ? 5 : 7, n = ST.nc, cw = (F.w - gap * (n - (ST.one ? 1 : 0))) / (n - (ST.one ? 0 : .35));      // the last column runs off the edge of the window
  ST.wall = { n, gap, cw, cols: [] }; for (let c = 0; c < n; c++) ST.wall.cols.push({ list: [], L: 0 });
  ST.T.forEach((t, i) => { const c = i % n, col = ST.wall.cols[c], h = cw * srcP(i).ar; t.wc = c; t.wy = col.L; t.wh = h; col.L += h + gap; col.list.push(t) });
  // every column is at least as long as the area and its own tallest picture, so it never shows a hole when it wraps around
  for (let k = 0; k < 5; k++) ST.wall.cols.forEach(c => { c.lead = Math.max(...c.list.map(t => t.wh)) + gap; const need = ST.H - ST.top1 + c.lead + 2; if (c.L < need) { const f = need / c.L, add = (need - c.L) / c.list.length; let y = 0; c.list.forEach(t => { t.wh += add; t.wy = y; y += t.wh + gap }); c.L = y } })
}
// the pictures of a page: columns of different heights, centred, each with room for its name
function lines(tx, w, fs) { sx.font = `330 ${fs}px "Bricolage Grotesque","Noto Sans Hebrew",sans-serif`; const sp = sx.measureText(' ').width; let n = 1, x = 0; for (const wd of tx.split(' ')) { const q = sx.measureText(wd).width * 1.04; if (x && x + sp + q > w) { n++; x = q } else x += (x ? sp : 0) + q } return n }
function stageCards() {
  ST.cards = []; ST.grp = []; ST.max = 0; const id = ST.mode; if (id !== 'built' && id !== 'projects' && id !== 'adam') return; const list = stageRows(id), F = ST.F; if (!list.length) return;
  const gs = id === 'built' ? groupsOf(list) : null, gOf = i => gs ? gs.findIndex(g => g.list.includes(list[i])) : 0, A = gs ? gs[0].list.length : list.length;      // in groups: the first group fills the area, the next ones follow under their headings (scroll)
  if (ST.one) {      // a phone: two columns of large pictures, as long as they need to be; the page scrolls through them
    const sd = 22, gp = 14, n = F.w > 560 ? 3 : 2, w = (F.w - sd * 2 - gp * (n - 1)) / n, fs = Math.max(14, Math.min(17, ST.W * .036)), hf = Math.max(19, Math.min(24, ST.W * .05)), stag = k => k % 2 ? 26 : 4; let hs = Array(n).fill(0).map((_, k) => stag(k)), gi = -1;
    list.forEach((r, i) => {
      if (gs && gOf(i) !== gi) { gi = gOf(i); const y = i ? Math.max(...hs) + 26 : 0; ST.grp.push({ x: F.x + sd, y: ST.top0 + y, w: F.w - sd * 2 }); hs = hs.map((_, k) => y + (gs[gi].h ? hf * 1.3 + 14 : 0) + stag(k)) }
      let k = 0; for (let q = 1; q < n; q++) if (hs[q] < hs[k] - 1) k = q; const h = w * Math.max(.6, Math.min(1.45, r.ar || .7)), kk = ST.rtl ? n - 1 - k : k; ST.cards[i] = { x: F.x + sd + kk * (w + gp) + w / 2, y: ST.top0 + hs[k] + h / 2, w, h, col: kk, r }; hs[k] += h + 16 + lines(lang === 'he' ? r.he : r.en, w, fs) * fs * 1.25 + 12 });
    ST.max = Math.max(0, ST.top0 + Math.max(...hs) - ST.H + ST.B + 160); return
  }
  const top = gs && gs[0].h ? 118 : 70, bot = gs ? 118 : 46, gap = 26, fs = Math.max(13, Math.min(16, ST.W * .0115)), hf = Math.max(18, Math.min(24, ST.W * .016)), lab = (i, w) => 14 + lines(lang === 'he' ? list[i].he : list[i].en, w, fs) * fs * 1.2, side = Math.max(22, F.w * .05), ars = list.map(r => Math.max(.56, Math.min(1.35, r.ar || .7)));
  let best = null; for (let n = 2; n <= 4; n++) {
    const cols = Array.from({ length: n }, () => ({ h: 0, it: [] })); ars.slice(0, A).forEach((a, i) => { let c = cols[0]; for (const x of cols) if (x.h < c.h - 1e-6) c = x; c.it.push(i); c.h += a });
    const wMax = (F.w - side * 2 - gap * (n - 1)) / n; let w = wMax; for (let k = 0; k < 3; k++) w = Math.min(wMax, ...cols.filter(c => c.it.length).map(c => (F.h - top - bot - c.it.reduce((s, i) => s + lab(i, Math.max(40, w)), 0) - (c.it.length - 1) * gap * .4) / c.h)); if (w > 0 && (!best || w > best.w)) best = { n, w, cols }
  }
  if (!best) return; const { n, w, cols } = best, x0 = F.x + (F.w - (w * n + gap * (n - 1))) / 2, xOf = k => x0 + (ST.rtl ? n - 1 - k : k) * (w + gap) + w / 2;
  cols.forEach((c, k) => { const tot = c.it.reduce((s, i) => s + ars[i] * w + lab(i, w), 0) + (c.it.length - 1) * gap * .4; let y = F.y + top + (F.h - top - bot - tot) / 2; for (const i of c.it) { const h = ars[i] * w; ST.cards[i] = { x: xOf(k), y: y + h / 2, w, h, col: ST.rtl ? n - 1 - k : k, r: list[i] }; y += h + lab(i, w) + gap * .4 } });
  if (!gs) return; const wide = w * n + gap * (n - 1), first = ST.cards.slice(0, A);
  ST.grp.push({ x: x0, y: Math.max(F.y + 26, Math.min(...first.map(c => c.y - c.h / 2)) - hf * 1.3 - 16), w: wide });
  let y0 = Math.max(F.y + F.h - bot + 34, Math.max(...first.map((c, i) => c.y + c.h / 2 + lab(i, w))) + 40);      // the next heading shows at the foot of the area, its pictures come up with a scroll
  for (let g = 1; g < gs.length; g++) {
    ST.grp.push({ x: x0, y: y0, w: wide }); const hs = Array(n).fill(y0 + hf * 1.3 + 18);
    list.forEach((r, i) => { if (gOf(i) !== g) return; let k = 0; for (let q = 1; q < n; q++) if (hs[q] < hs[k] - 1) k = q; const h = ars[i] * w; ST.cards[i] = { x: xOf(k), y: hs[k] + h / 2, w, h, col: ST.rtl ? n - 1 - k : k, r }; hs[k] += h + lab(i, w) + gap * .4 });
    y0 = Math.max(...hs) + 40
  }
  ST.max = Math.max(0, y0 - (F.y + F.h) + 30)
}
function stageLabels() {
  const F = ST.F, cap = $('.cap', rev); $$('.sc', rev).forEach((a, i) => { const c = ST.cards[i]; if (!c) return; a.style.width = c.w + 'px'; a.style.height = c.h + 'px'; a.style.transform = `translate(${c.x - c.w / 2}px,${c.y - c.h / 2}px)` });
  $$('.sg', rev).forEach((el, j) => { const g = ST.grp[j]; el.hidden = !g; if (!g) return; el.style.width = g.w + 'px'; el.style.transform = `translate(${g.x}px,${g.y}px)` });
  if (!cap) { steady(rev); ST.fl = []; return } ST.fl = []; const pl = ST.mode === 'player', w = pl ? ST.capW : Math.min(F.w - 44, 560), x = pl ? ST.px - w / 2 : F.x + (F.w - w) / 2;
  cap.style.width = w + 'px'; cap.style.left = x + 'px'; cap.style.top = (pl ? (ST.one ? F.y : ST.py + ST.R + 30) : F.y + (ST.one ? 2 : 92)) + 'px'; cap.style.textAlign = pl ? 'center' : ''; if (pl) { steady(rev); return }
  const more = $('.more', rev), m = stageMe('about'); more.style.width = w + 'px'; more.style.left = x + 'px'; more.style.top = m.y + 30 + 'px'; steady(rev);
  ST.fl = [cap, ...more.children].map(el => ({ el, y: (el === cap ? cap.offsetTop : more.offsetTop + el.offsetTop), h: el.offsetHeight })); ST.max = Math.max(0, more.offsetTop + more.offsetHeight - ST.H + ST.B + (ST.one ? 196 : 70))
}
function stageSet(id) {
  id = id || ''; if (!ST.ready) { ST.mode = id; return } const now = performance.now(), from = index.querySelector('.foc'), q = from && from.getBoundingClientRect(), ox = q ? (ST.rtl ? q.left : q.right) : ST.px, oy = q ? q.top + q.height / 2 : ST.H;
  for (const t of ST.T) { t.fx = t.x; t.fy = t.y; t.fw = t.w; t.fh = t.h; t.fa = t.a; t.fr = t.r; const dd = Math.hypot(t.x - ox, t.y - oy); t.d = calm ? 0 : Math.min(260, dd * .16) + rnd(t.i) * 120; t.c = (rnd(t.i + 50) - .5) * 260 }
  Object.assign(ST.me, { fx: ST.me.x, fy: ST.me.y, fh: ST.me.h, fa: ST.me.a }); ST.was = ST.mode; ST.mode = id; ST.sc = ST.st = ST.sv = 0; ST.t0 = now; ST.hover = -1; stageCards(); stageLabels(); ST.dirty = true
}
// where tile t wants to be right now in the current formation
const G_ = { x: 0, y: 0, w: 0, h: 0, a: 0, r: 0, z: 0, s: null };
function stageGoal(t, now) {
  const F = ST.F, g = G_, s = now / 1000, i = t.i; g.r = 0; g.z = 0; g.s = null; g.a = 1;
  if (ST.mode === 'photos') {
    const W = ST.wall, c = W.cols[t.wc], dir = t.wc % 2 ? 1 : -1, raw = t.wy + (calm ? 0 : dir * s * (9 + t.wc % 3 * 3)) - ST.sc + c.L * 4000, n = Math.floor(raw / c.L), y = raw - n * c.L, lead = c.lead;
    g.w = W.cw; g.h = t.wh; g.x = (ST.rtl ? F.x + F.w - (t.wc * (W.cw + W.gap) + W.cw / 2) : F.x + t.wc * (W.cw + W.gap) + W.cw / 2) + ST.vx * (4 + t.wc % 3 * 3); g.y = ST.top1 + y - lead + g.h / 2 + ST.vy * (3 + t.wc % 2 * 4);
    g.s = srcP(i + (4000 - n) * ST.T.length); if (ST.hover === i) { g.w *= 1.22; g.h *= 1.22; g.z = 9 } return g
  }
  if (ST.mode === 'player') {
    const pp = i / ST.T.length + (i % 2) * .5 + ST.tz, p = frac(pp), lap = Math.floor(pp), q = .07 * Math.exp(p * 3.5), left = i % 2, an = (left ? Math.PI : 0) + (rnd(i + 9) - .5) * Math.PI * .92, rr = ST.R * (.7 + .5 * rnd(i + 23));
    g.s = left && AN.length ? srcA(i * 5 + lap) : srcP(i * 3 + lap * 7, BEST); g.w = ST.R * .6 * q * (g.s.ar > 1 ? .75 : 1); g.h = g.w * g.s.ar;
    g.x = ST.px + (Math.cos(an) * rr) * q * 1.5 - ST.vx * ST.R * .16 * (1 - q); g.y = ST.py + (Math.sin(an) * rr) * q * 1.5 - ST.vy * ST.R * .16 * (1 - q); g.a = Math.min(1, p * 6); g.z = q; g.r = (rnd(i + 31) - .5) * .16; return g
  }
  const c = ST.cards[i];
  if (c) {
    const wv = ST.mode === 'projects', amp = calm ? 0 : wv ? 9 + ST.beat * 10 : 3.5; g.x = c.x + ST.vx * 5; g.y = c.y - ST.sc + Math.sin(s * (wv ? 1.7 : .8) + (wv ? c.x * .009 : i * 1.7)) * amp; g.w = c.w; g.h = c.h; c.dy = g.y - c.y; c.dx = g.x - c.x;
    const im = c.r.imgs && c.r.imgs.length ? c.r.imgs : [c.r.img], step = im.length > 1 ? Math.floor(s / 1.5 + i * .37) : 0; g.s = { key: 'u' + im[calm ? 0 : step % im.length], url: im[calm ? 0 : step % im.length], ar: c.h / c.w }; g.r = (rnd(i + 70) - .5) * .022;
    if (ST.hover === i) { g.w *= 1.07; g.h *= 1.07; g.z = 9; g.r = 0 } else if (ST.hover >= 0) g.a = .38; return g
  }
  // not needed here: he holds them behind his back (or they wait behind the pictures)
  const m = ST.mode === '' || ST.mode === 'about' ? stageMe(ST.mode) : null; g.x = m ? m.x + (rnd(i) - .5) * m.h * .3 : F.x + F.w * (.2 + .6 * rnd(i)); g.y = m ? m.y - m.h * (.2 + .3 * rnd(i + 4)) : F.y + F.h * (.25 + .5 * rnd(i + 4)); g.w = 34; g.h = 40; g.a = 0; g.z = -1; return g
}
function stageDraw(t, s, a) {
  const im = simg(s.url); if (!(im.complete && im.naturalWidth)) return false; const w = t.w, h = t.h; let ix = 0, iy = 0, iw = im.naturalWidth, ih = im.naturalHeight;
  if (s.clip) { const n = s.clip[1], per = Math.max(1, 2 * (n - 1)), f0 = calm ? 0 : Math.floor(ST.now / 100 + t.i * 5) % per, f = f0 < n ? f0 : per - f0; iw = s.clip[2] - 1; ih = 239; ix = (f % 4) * s.clip[2] + .5; iy = Math.floor(f / 4) * 240 + .5 }
  const ar = h / w, ia = ih / iw; let cw = iw, ch = ih; if (ia > ar) { ch = iw * ar; iy += (ih - ch) * .35 } else { cw = ih / ar; ix += (iw - cw) / 2 }
  sx.globalAlpha = a; sx.drawImage(im, ix, iy, cw, ch, -w / 2, -h / 2, w, h); return true
}
let sFrame = '#fff', sBg = '#fff', sInk = '#000', sRing = '#ddd'; const stageInk = () => { const c = getComputedStyle(document.documentElement); sFrame = c.getPropertyValue('--frame').trim(); sBg = c.getPropertyValue('--bg').trim(); sInk = c.getPropertyValue('--ink').trim(); sRing = c.getPropertyValue('--ring').trim(); ST.dirty = true };
stageInk(); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => setTimeout(stageInk, 30));
// the doorway's edge: a circle that carries a sound wave, the same line as the logo's
function stageRim(R, s, amp) { sx.beginPath(); const n = 120; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, w = calm ? 0 : amp * (Math.sin(a * 7 + s * 2.1) * .5 + Math.sin(a * 13 - s * 3.3) * .3 + Math.sin(a * 23 + s * 5) * .2), r = R + w; i ? sx.lineTo(ST.px + Math.cos(a) * r, ST.py + Math.sin(a) * r) : sx.moveTo(ST.px + r, ST.py) } sx.closePath() }
const ready = s => { const im = simg(s.url); return im.complete && im.naturalWidth > 0 };
// scrolling a page without leaving home: a finger or the wheel moves ST.st, ST.sc follows it. On a phone the words fold up into the one that is open, and unfold at the top
const FREE = { photos: 1, player: 1 };
function stageScroll(dt) {
  const free = FREE[ST.mode], lo = ST.mode === 'photos' && ST.one ? 0 : free ? -Infinity : 0, hi = free ? Infinity : ST.max, was = ST.sc;
  if (!ST.mode) { ST.st = ST.sv = 0 } else if (!ST.finger) { ST.st += ST.sv * dt; ST.sv *= Math.pow(.9965, dt); if (Math.abs(ST.sv) < .004) ST.sv = 0; if (ST.st < lo || ST.st > hi) { ST.sv = 0; const e = ST.st < lo ? lo : hi; ST.st += (e - ST.st) * (1 - Math.pow(.988, dt)) } }
  ST.sc += (ST.st - ST.sc) * (ST.finger ? .65 : calm ? 1 : .3); if (Math.abs(ST.st - ST.sc) < .1) ST.sc = ST.st;
  if (ST.mode === 'player' && ST.por > .5) ST.tz += (ST.sc - was) * .0013;
  const want = ST.one && ST.mode && ST.mode !== 'player' ? sstep(0, Math.max(30, Math.min(150, free ? 150 : ST.max)), ST.sc) : 0; ST.col += (want - ST.col) * (calm ? 1 : .35); if (Math.abs(want - ST.col) < .002) ST.col = want;
  if (ST.one && ST.col !== ST.colD) {
    ST.colD = ST.col; const c = ST.col, f = Math.max(0, focusIx), up = ST.rowY[f] - ST.rowY[0]; ST.F.y = mix(ST.top0, ST.top1, c); ST.F.h = ST.H - ST.F.y; dirty = true;
    ixs.forEach((a, i) => { a.style.transform = c ? `translateY(${(-up * c).toFixed(1)}px)` : ''; a.style.transition = c ? 'none' : ''; if (i !== f) { a.style.opacity = c ? (.34 * Math.max(0, 1 - c * 1.7)).toFixed(3) : ''; a.style.pointerEvents = c > .4 ? 'none' : '' } else a.style.opacity = a.style.pointerEvents = '' })
  }
  if (ST.sc !== was) ST.dirty = true;
  for (const q of ST.fl) { const y = q.y - ST.sc, edge = ST.one ? ST.F.y : 84, o = ST.sc < 1 ? 1 : Math.max(0, Math.min(1, (y - edge + (ST.one ? 8 : 20)) / 26)), vis = o > 0 && y < ST.H + 40; q.el.style.transform = `translateY(${(-ST.sc).toFixed(1)}px)`; q.el.style.opacity = o; q.el.style.visibility = vis ? '' : 'hidden' }
}
function stageFrame(now) {
  if (!ST.ready || home.inert) return; const F = ST.F, dt = Math.min(50, now - (ST.lt || now)); ST.lt = now; ST.now = now; const mode = ST.mode, s = now / 1000;
  // the beat: the real one while music plays, a quiet 92 bpm when it does not
  const playing = cur >= 0 && !audio.paused && B[cur].g; const pos = playing ? beatPos(audio.currentTime, B[cur].g.g) : s * 92 / 60; ST.beat = calm ? 0 : playing ? beatPulse : Math.exp(-5 * frac(pos)) * .5;
  const nx = fine && pact ? Math.max(-1, Math.min(1, (mx - F.x - F.w / 2) / F.w * 2)) : 0, ny = fine && pact ? Math.max(-1, Math.min(1, (my - F.y - F.h / 2) / F.h * 2)) : 0; ST.vx += (nx - ST.vx) * .05; ST.vy += (ny - ST.vy) * .05;
  stageScroll(dt);
  const age = now - ST.t0, por = mode === 'player' ? 1 : 0; ST.por += (por - ST.por) * (calm ? 1 : 1 - Math.pow(por ? .9965 : .993, dt)); if (Math.abs(por - ST.por) < .002) ST.por = por;
  if (!calm && ST.por > .01) ST.tz += dt / 1000 * (.085 + ST.beat * .2);
  const city = mode === 'about' ? 1 : 0; ST.city += (city - ST.city) * (calm ? 1 : 1 - Math.pow(.9955, dt)); if (Math.abs(city - ST.city) < .002) ST.city = city;
  const still = !mode && age > 1600 && Math.abs(nx - ST.vx) < .004 && Math.abs(ny - ST.vy) < .004 && !ST.por && !ST.city; if (still && !ST.dirty) return; ST.dirty = false;
  // the tiles
  sx.setTransform(ST.k, 0, 0, ST.k, 0, 0); sx.globalAlpha = 1; sx.clearRect(0, 0, ST.W, ST.H); sx.imageSmoothingQuality = 'high'; const draw = [];
  const dur = calm ? 1 : mode ? 900 : 760;
  for (const t of ST.T) {
    const g = stageGoal(t, now), tau = age - t.d, e = eio(tau / dur), bend = Math.sin(Math.PI * Math.max(0, Math.min(1, tau / dur))) * t.c, ddx = g.x - t.fx, ddy = g.y - t.fy, L = Math.hypot(ddx, ddy) || 1, bk = Math.min(1, L / 500);
    const hv = mode === 'photos' || ST.cards[t.i] ? .18 : 1;
    if (e >= 1 && hv < 1 && t.in) { t.w += (g.w - t.w) * hv; t.h += (g.h - t.h) * hv; t.a += (g.a - t.a) * hv } else { t.w = mix(t.fw, g.w, e); t.h = mix(t.fh, g.h, e); t.a = mix(t.fa, g.a, g.a ? Math.min(1, e * 7) : Math.max(0, e * 2.5 - 1.5)) } t.in = e >= 1;
    t.x = mix(t.fx, g.x, e) - ddy / L * bend * bk; t.y = mix(t.fy, g.y, e) + ddx / L * bend * bk; t.r = mix(t.fr, g.r, e) + (e < 1 && !calm ? Math.sin(Math.PI * e) * t.c * .0006 : 0); t.z = g.z + (e < 1 && g.a ? .001 : 0);
    if (g.s && (!t.s || g.s.key !== t.s.key) && (e > .12 || t.a < .05) && (!t.s || t.a < .05 || ready(g.s))) { if (t.s && t.a > .05 && mode !== 'player') { t.s2 = t.s; t.m = 0 } else { t.s2 = null; t.m = 1 } t.s = g.s; t.up = ready(g.s) ? 1 : 0 }
    if (t.m < 1) t.m = Math.min(1, t.m + dt / (t.s && t.s.key[0] === 'u' ? 170 : 320));
    if (t.a > .01 && t.w > 1 && t.s) draw.push(t)
  }
  draw.sort((a, b) => a.z - b.z);
  const amp = 4 + ST.beat * 13, RR = ST.R * ST.por;
  // the hole, then everything that is inside it
  if (ST.por > 0) { sx.save(); stageRim(Math.max(0, RR + 3), s, amp * ST.por); sx.fillStyle = sInk; sx.fill(); stageRim(Math.max(0, RR), s, amp * ST.por); sx.fillStyle = '#000'; sx.fill(); sx.restore() }
  if (mode === 'projects' || ST.was === 'projects') stageWave(s, mode === 'projects' ? Math.min(1, age / 900) : Math.max(0, 1 - age / 400));
  const city0 = ST.city; if (city0 > 0) stageCity(s, city0);
  const inside = mode === 'player' && ST.por > .02; let clipped = false;
  if (inside) { const open = 1 - eio(age / 1000), big = Math.hypot(ST.W, ST.H); sx.save(); stageRim(RR + big * open * open, s, amp * (1 - open)); sx.clip(); clipped = true; stageRings(s, amp) }
  const bw = ST.one ? 1.5 : 2; let screen = !inside;
  for (const t of draw) {
    if (!screen && t.z > .24) { screen = true; stageScreen(pos) }
    const sh = inside ? Math.min(1, .25 + t.z * 1.5) : 1; sx.save(); sx.translate(t.x, t.y); if (t.r) sx.rotate(t.r);
    const im = simg(t.s.url), okI = im.complete && im.naturalWidth; t.up = okI ? Math.min(1, t.up + dt / 260) : t.up; const a = t.a * (t.s2 ? 1 : t.up) * (inside ? sh : 1);
    if (a > .004) { const b2 = inside ? Math.max(.6, bw * Math.min(1.6, t.z * 1.6)) : bw; sx.globalAlpha = a; if (!inside) { sx.fillStyle = sRing; sx.fillRect(-t.w / 2 - b2 - 1, -t.h / 2 - b2 - 1, t.w + 2 * b2 + 2, t.h + 2 * b2 + 2) } sx.fillStyle = sFrame; sx.fillRect(-t.w / 2 - b2, -t.h / 2 - b2, t.w + 2 * b2, t.h + 2 * b2); if (t.s2 && t.m < 1) { stageDraw(t, t.s2, a); if (okI) stageDraw(t, t.s, a * t.m); else t.m = 0 } else { t.s2 = null; stageDraw(t, t.s, a) } }
    sx.restore()
  }
  if (!screen) stageScreen(pos); if (clipped) sx.restore();
  // the wall fades out under the language button, so nothing sits on a picture
  if (!ST.one && (mode === 'photos' || ST.was === 'photos' || (mode === 'about' || ST.grp.length) && ST.sc > 1)) { const g = sx.createLinearGradient(0, 14, 0, 104); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); sx.globalCompositeOperation = 'destination-out'; sx.globalAlpha = mode === 'photos' || mode === 'about' || ST.grp.length ? 1 : Math.max(0, 1 - age / 700); sx.fillStyle = g; sx.fillRect(F.x - 20, 0, F.w + 40, 104); sx.globalCompositeOperation = 'source-over' }
  // he
  const m = stageMe(mode), M = ST.me, em = eio((age - (mode ? 0 : 120)) / (calm ? 1 : 820)); if (M.fh == null) Object.assign(M, { fx: m.x, fy: ST.H + m.h * .3, fh: m.h, fa: 0 });
  M.x = mix(M.fx, m.x, em); M.y = mix(M.fy, m.y - (mode === 'about' ? ST.sc : 0), em); M.h = mix(M.fh, m.h, em); M.a = mix(M.fa, m.a, m.a ? Math.min(1, em * 1.6) : em);
  if (D.me && D.me.home && M.a > .005 && M.h > 2) { const im = simg(D.me.home); if (im.complete && im.naturalWidth) { const w = M.h * im.naturalWidth / im.naturalHeight; sx.globalAlpha = M.a; sx.drawImage(im, M.x - w / 2 + ST.vx * 5, M.y - M.h, w, M.h + (mode ? 0 : 1)); sx.globalAlpha = 1 } else ST.dirty = true }
  if (ST.one && mode !== 'player' && (mode === 'photos' || ST.sc > 1 || ST.was === 'photos' && age < 900)) {      // a phone: pictures dissolve under the words
    const len = mode === 'photos' ? 34 : Math.min(34, ST.sc + 1), y = F.y - (mode === 'photos' ? 14 : 4), g = sx.createLinearGradient(0, y, 0, y + len); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    sx.globalCompositeOperation = 'destination-out'; sx.globalAlpha = mode === 'photos' || ST.sc > 1 ? 1 : Math.max(0, 1 - age / 500); sx.fillStyle = g; sx.fillRect(0, 0, ST.W, y + len); sx.globalCompositeOperation = 'source-over'; sx.globalAlpha = 1
  }
  $$('.sg', rev).forEach((el, j) => { const g = ST.grp[j]; if (!g) return; const y = g.y - ST.sc; if (ST.one) { const o = ST.sc < 1 ? 1 : Math.max(0, Math.min(1, (y + 30 - F.y) / 30)); el.style.opacity = o } else el.style.opacity = ST.sc < 1 ? '' : Math.max(0, Math.min(1, (y - 50) / 50)); el.style.transform = `translate(${g.x.toFixed(1)}px,${y.toFixed(1)}px)` });
  $$('.sc', rev).forEach((a, i) => { const c = ST.cards[i]; if (!c) return; if (!ST.one && ST.grp.length) { const o = ST.sc < 1 ? 1 : Math.max(0, Math.min(1, (c.y + c.h / 2 + (c.dy || 0) - 60) / 50)); a.style.opacity = o === 1 ? '' : o; a.style.pointerEvents = o < .3 ? 'none' : '' } if (ST.one) { const o = ST.sc < 1 ? 1 : Math.max(0, Math.min(1, (c.y + c.h / 2 + (c.dy || 0) - F.y) / 30)); a.style.opacity = o; a.style.pointerEvents = o < .3 ? 'none' : '' } a.style.transform = `translate(${(c.x - c.w / 2 + (c.dx || 0)).toFixed(1)}px,${(c.y - c.h / 2 + (c.dy || 0)).toFixed(1)}px)` })
}
// the small screen at the end of the tunnel: the player itself, changing picture on every beat
function stageScreen(pos) {
  const n = Math.floor(pos), an = n % 2 && AN.length, s = an ? srcA(n) : srcP(n * 5, BEST), w0 = ST.R * .4, t = { i: 0, w: s.ar > 1 ? w0 / s.ar : w0, h: s.ar > 1 ? w0 : w0 * s.ar }, next = (n + 1) % 2 && AN.length ? srcA(n + 1) : srcP((n + 1) * 5, BEST); simg(next.url); const k = 1 + ST.beat * .12;
  sx.save(); sx.translate(ST.px - ST.vx * ST.R * .14, ST.py - ST.vy * ST.R * .14); sx.scale(k, k); sx.globalAlpha = ST.por; sx.fillStyle = '#f6f4ee'; sx.fillRect(-t.w / 2 - 2, -t.h / 2 - 2, t.w + 4, t.h + 4); if (!stageDraw(t, s, ST.por) && ST.last) stageDraw(t, ST.last, ST.por); else ST.last = s; sx.restore(); sx.globalAlpha = 1
}
// rings of the same wave, coming out of the depth: the walls of the tunnel
function stageRings(s, amp) {
  sx.strokeStyle = '#fff'; sx.lineWidth = 1; const n = 9; for (let i = 0; i < n; i++) { const p = frac(i / n + ST.tz), q = .07 * Math.exp(p * 3.5); sx.globalAlpha = Math.min(1, p * 4) * .3 * (1 - p * .6) * ST.por; sx.save(); sx.translate(-ST.vx * ST.R * .16 * (1 - q), -ST.vy * ST.R * .16 * (1 - q)); stageRim(ST.R * q * 1.1, s + i, amp * q * .8); sx.stroke(); sx.restore() } sx.globalAlpha = 1
}
function stageWave(s, a) {
  const F = ST.F; if (a <= 0) return; sx.save(); sx.globalAlpha = a * .5; sx.strokeStyle = sInk; sx.lineWidth = ST.one ? 2 : 3; sx.lineCap = sx.lineJoin = 'round';
  sx.beginPath(); const y0 = F.y + F.h * .5, A = F.h * (.07 + ST.beat * .07); const x0 = ST.rtl || ST.one ? -10 : 34, x1 = F.w + (ST.rtl && !ST.one ? -40 : 10); for (let x = x0; x <= x1; x += 5) { const q = x / F.w, y = y0 + Math.sin(q * 11 - s * 1.7) * A * Math.sin(q * 3.1 + s * .4) + Math.sin(q * 34 + s * 3) * A * .28 * (calm ? 0 : 1); x === x0 ? sx.moveTo(F.x + x, y) : sx.lineTo(F.x + x, y) } sx.stroke(); sx.restore()
}
// about: a framed window of New York opens behind him, black and white like him, and he is taller than the frame. In the page itself the photo is in colour
function stageCity(s, e) {
  const im = D.me && simg(D.me.city); if (!(im && im.complete && im.naturalWidth)) { ST.dirty = true; return } const M = ST.me, w = M.h * 1.28 * (.5 + .5 * e), h = M.h * .84 * e, x = M.x - w / 2, y = M.y - h, b = ST.one ? 3 : 4, o = 0;
  sx.save(); sx.globalAlpha = Math.min(1, e * 1.5); sx.fillStyle = sFrame; sx.fillRect(x - b, y - b, w + 2 * b, h + 2 * b); sx.beginPath(); sx.rect(x, y, w, h); sx.clip(); const W2 = w * 1.1, H2 = W2 * .75; sx.drawImage(im, x - w * .05 + o - ST.vx * 8, y - (H2 - h) * .62, W2, H2); sx.restore()
}
// pointing and pressing on the stage itself
const stageAt = (x, y) => { if (ST.mode === 'photos') { let hit = -1, z = -1; for (const t of ST.T) if (t.a > .5 && Math.abs(x - t.x) < t.w / 2 && Math.abs(y - t.y) < t.h / 2 && t.z > z) { hit = t.i; z = t.z } return hit } return -1 };
function stageHot(e) {
  if (!ST.ready || lb) return false; const el = e.target, x = e.clientX, y = e.clientY, free = !el.closest('a,button,.mini'); const card = el.closest && el.closest('.sc');
  ST.hover = card ? +card.dataset.n : free && ST.mode === 'photos' ? stageAt(x, y) : -1;
  if (!free) return false; if (ST.mode === 'photos') return ST.hover >= 0; if (ST.mode === 'player') return Math.hypot(x - ST.px, y - ST.py) < ST.R; const M = ST.me; return (ST.mode === '' || ST.mode === 'about') && Math.abs(x - M.x) < M.h * .3 && y > M.y - M.h && y < M.y
}
addEventListener('click', e => {
  if (openId || XY.on || vw || lb || !ST.ready || e.defaultPrevented || e.target.closest('a,button,.mini,.lb')) return; const x = e.clientX, y = e.clientY;
  if (ST.mode === 'photos') { const i = stageAt(x, y); if (i >= 0 && ST.T[i].s) { lbOpen(ST.T[i].s.photo, null); return } }
  else if (ST.mode === 'player') { if (Math.hypot(x - ST.px, y - ST.py) < ST.R * 1.05) { go('player'); return } }
  else { const M = ST.me; if (M.a > .5 && Math.abs(x - M.x) < M.h * .36 && y > M.y - M.h && y < M.y) { if (ST.mode === 'about' || lastPT !== 'touch') go('about'); else setFocus('about'); return } }
  if (lastPT === 'touch') setFocus(null)
});
// a finger on the stage scrolls it; the wheel does the same over it
let fing = null;
addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || openId || XY.on || vw || lb || !ST.mode || !ST.ready || e.target.closest('.top,.mini,.lb') || ST.col < .2 && e.target.closest('.ix')) return; fing = { id: e.pointerId, y: e.clientY, y0: e.clientY, t: performance.now(), v: 0, on: false }; ST.sv = 0; ST.finger = true });
addEventListener('pointermove', e => {
  const f = fing; if (!f || f.id !== e.pointerId) return; if (!f.on) { if (Math.abs(e.clientY - f.y0) < 8) return; f.on = true; f.y = e.clientY; f.t = performance.now(); return }
  const now = performance.now(), dy = f.y - e.clientY, dt = Math.max(1, now - f.t), free = FREE[ST.mode], over = ST.st < 0 && !(free && !ST.one) || !free && ST.st > ST.max; ST.st += dy * (over ? .35 : 1); f.v = f.v * .6 + dy / dt * .4; f.y = e.clientY; f.t = now
}, { passive: true });
const fingEnd = e => { const f = fing; if (!f || f.id !== e.pointerId) return; fing = null; ST.finger = false; if (f.on) { ST.sv = performance.now() - f.t < 60 ? Math.max(-4, Math.min(4, f.v)) : 0; ST.flick = performance.now() } };
addEventListener('pointerup', fingEnd); addEventListener('pointercancel', fingEnd);
addEventListener('click', e => { if (ST.flick && performance.now() - ST.flick < 120) { e.stopPropagation(); e.preventDefault() } }, true);
addEventListener('wheel', e => { if (openId || XY.on || vw || lb || !ST.mode || !ST.ready || !ST.F || e.ctrlKey) return; const F = ST.F; if (e.clientX < F.x - 30 || e.clientX > F.x + F.w + 30 || e.target.closest('.mini')) return; ST.sv = 0; ST.st += e.deltaY * (e.deltaMode ? 24 : 1); if (!FREE[ST.mode]) ST.st = Math.max(0, Math.min(ST.max, ST.st)) }, { passive: true });
// back to him: when the pointer rests somewhere that is neither a word nor the stage, or leaves the window
let homeT = 0; const homeSoon = ms => { if (!homeT) homeT = setTimeout(() => { homeT = 0; if (!openId && !XY.on && !lb) setFocus(null) }, ms) }, homeStay = () => { clearTimeout(homeT); homeT = 0 };
addEventListener('pointermove', e => { if (e.pointerType === 'touch' || !focusId || openId || XY.on || !ST.F) return; const F = ST.F, inF = e.clientX > F.x - 30 && e.clientX < F.x + F.w + 30 && e.clientY > F.y && (ST.one || e.clientY > 60); if (inF || e.target.closest('.ix,.sc,.mini')) homeStay(); else homeSoon(650) }, { passive: true });
document.documentElement.addEventListener('mouseleave', () => { if (focusId && !openId && !XY.on) homeSoon(500) });
// a finger that slides over the words passes through all of them
let scrub = null;
index.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || !ST.one || ST.col >= .2) return; scrub = { id: e.pointerId, y: e.clientY, x: e.clientX, on: false }; const a = e.target.closest('.ix'); if (a) setFocus(a.dataset.id) });
addEventListener('pointermove', e => { if (!scrub || scrub.id !== e.pointerId) return; if (!scrub.on && Math.hypot(e.clientX - scrub.x, e.clientY - scrub.y) < 8) return; scrub.on = true; const el = document.elementFromPoint(e.clientX, e.clientY), a = el && el.closest('.ix'); if (a) setFocus(a.dataset.id) }, { passive: true });
const scrubEnd = () => { if (scrub && scrub.on) { scrub.dead = performance.now(); ST.dead = scrub.dead } scrub = null }; addEventListener('pointerup', scrubEnd); addEventListener('pointercancel', scrubEnd);
index.addEventListener('click', e => { if (ST.dead && performance.now() - ST.dead < 120) { e.preventDefault(); e.stopPropagation() } }, true);
// get the pictures ready before they are asked for, four at a time: first what stands on the screen and what the doorway shows when it opens by itself,
// and the pictures of the other pages only after the first touch or movement
const fetchAll = todo => { const next = () => { const x = todo.shift(); if (!x) return; const im = simg(x); if (im.complete) next(); else { im.addEventListener('load', next, { once: true }); im.addEventListener('error', next, { once: true }) } }; for (let i = 0; i < 4; i++) next() };
let warmed = 0;
const warm = () => {
  if (warmed > 1 || openId || XY.on || saver0()) return;
  if (!warmed) { warmed = 1; fetchAll((D.me ? [D.me.home] : []).concat(AN.slice(0, 6).map((_, i) => srcA(i).url), [...ST.T.keys()].slice(0, 24).map(i => srcP(i).url))) }
  if (touched) { warmed = 2; fetchAll([...ST.T.keys()].slice(24).map(i => srcP(i).url).concat(stageRows('built').concat(stageRows('projects')).flatMap(r => r.imgs && r.imgs.length ? r.imgs.slice(0, 1) : [r.img]), D.me ? [D.me.city] : [], AN.slice(6, ST.one ? 6 : 12).map((_, i) => srcA(i + 6).url))) }
};
if (D.me && !routeOf()) simg(D.me.home);
addEventListener('load', () => setTimeout(warm, 500));
// (it stays open long enough to read his line)
// nobody touched anything for two seconds: once in a visit the doorway opens by itself where he stands, and then he comes back
let doorT = 0, doorOn = false, touched = false;
const doorStop = e => { if (touched) return; if (e && e.type === 'pointermove' && Math.hypot(e.movementX || 0, e.movementY || 0) < 2) return; touched = true; setTimeout(warm, 60); clearTimeout(doorT); if (doorOn) { doorOn = false; if (!(e && e.target && e.target.closest && e.target.closest('.ix')) && focusId === 'player') setFocus(null) } };
for (const t of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart']) addEventListener(t, doorStop, { passive: true, capture: true });
const doorSoon = () => { if (touched || calm || openId || XY.on || vw) return; doorT = setTimeout(() => { if (touched || focusId || openId || XY.on || document.hidden) return; doorOn = true; setFocus('player'); doorT = setTimeout(() => { doorOn = false; if (!touched && focusId === 'player') setFocus(null) }, 11000) }, 2400) };
addEventListener('load', () => setTimeout(doorSoon, 400));

/* ---------- the player: the screen is an XY pad, fed by BeatLife ----------
   x: anime clips on the left half, his photos on the right half.   y: a cut every 1/16, 1/8, 1/4, 1/2 or whole bar.
   Photos: the beat's own BeatLife edit - at 1/4 it is that edit photo for photo. Every photo whole, in a thin white frame.
   Anime: the beat's own deck of clips in BeatLife's linked order; random only at 1/16. */
const xy = $('#xy'), XY = { on: false, x: .75, y: .5, band: 2, t0: 0, phKey: null, phShown: '', anKey: null, an: null, anF: -1 };
const RATES = [.25, .5, 1, 2, 4], RLBL = ['1/16', '1/8', '1/4', '1/2', '1'], LEAD = .014;
/* two hidden spots (his ask, 2026-12-20):
   the top right corner of the picture: the photos fly by at 1/32 (his own folder in D.egg once he sends it; until then the beat's own photos, in their order)
   the seam in the middle: a photo, and on the next beat the anime clip that looks most like it (flow.py "tw"), and so on */
const EGG = D.egg || [];
const inCorner = () => !calm && XY.x > .88 && XY.y < .16, onSeam = G => !calm && G && G.ph && G.ph.tw && !XY.set && Math.abs(XY.x - .5) < .025;
function xyEgg(G, pos) {
  const ph = phOf(G), L = EGG.length ? EGG : ph.ids.slice(0, ph.n || ph.ids.length), k = Math.floor(pos * 8), id = L[((k % L.length) + L.length) % L.length];
  for (let j = 1; j <= 8; j++) pic(pThumb(L[(k + j) % L.length][0]), 't');
  const im = pic(pThumb(id[0]), 't'); if (!ok(im)) return; const tag = 'e' + id[0]; if (tag !== XY.phShown) { XY.phShown = tag; drawPrint(TP, im, id[1], id[2]) }
}
function xySeam(G, pos, bpm) {
  const ph = G.ph, q = ph.q, b = Math.floor(pos), qi = clampI(b - (b % 2 ? 1 : 0), q.length), ix = q[qi], tw = ph.tw[ix];
  if (b % 2 === 0) { xyPhotos(G, qi, 1); if (tw) pic(aSheet(tw[0]), 'a'); return 'ph' }
  if (!tw) return 'ph'; const sh = pic(aSheet(tw[0]), 'a'); if (!ok(sh)) return 'ph';
  const n = tw[1]; let f = Math.max(0, Math.floor((pos - b) * 60 / bpm * 10)); if (n > 1) { const per = 2 * (n - 1), k = f % per; f = k < n ? k : per - k } else f = 0;
  const tag = 'tw' + tw[0] + ':' + f; if (tag !== XY.anF) { XY.anF = tag; XY.anKey = null; drawClip(TA, sh, tw[2], f) }
  return 'an'
}
const xan = $('#xan'), xph = $('#xph'), actx = xan.getContext('2d'), pctx = xph.getContext('2d'), mcv = document.createElement('canvas'), mdisc = $('#miniCv'), mdx = mdisc.getContext('2d');   // mcv: the picture of the small player, drawn off screen
const TA = { c: xan, x: actx }, TP = { c: xph, x: pctx }, TM = { c: mcv, x: mcv.getContext('2d'), mini: true };
function xySize() {
  const d2 = Math.min(devicePixelRatio || 1, 2);
  XY.h = Math.max(120, innerHeight - dial.offsetHeight);
  for (const c of [xan, xph]) { c.width = Math.round(innerWidth * d2); c.height = Math.round(XY.h * d2) }
  XY.lite = !!D.mid && innerWidth * d2 <= 880;      // the print is never wider than the window: a phone gets the 800 px copies
  XY.phShown = ''; XY.anF = -1; dialSize()
}
addEventListener('resize', () => { if (XY.on) xySize() });

// small caches of pictures, oldest out first. An anime sheet or a full photo is several MB once opened, so few are kept (fewer on a phone)
const small = matchMedia('(pointer:coarse)').matches, saver = !!(navigator.connection && navigator.connection.saveData);
const CACHE = { a: [new Map(), small ? 14 : 26], p: [new Map(), small ? 6 : 10], t: [new Map(), 48], h: [new Map(), small ? 5 : 12] };
function pic(src, kind) {
  const [m, cap] = CACHE[kind]; let im = m.get(src); if (im) { m.delete(src); m.set(src, im); return im }
  im = new Image(); im.decoding = 'async'; im.src = src; m.set(src, im); { const x = im; x.decode().then(() => { x.ready = true }).catch(() => { }) }   // a large sheet is opened off the frame loop, so the picture never stutters
  while (m.size > cap) { const k = m.keys().next().value, old = m.get(k); m.delete(k); old.src = '' }
  return im
}
const ok = im => im && im.complete && im.naturalWidth > 0;
const pFull = id => D.media + (XY.lite ? 'clips/m/' + id + '.webp' : 'clips/p/' + id + '.jpg'), pThumb = id => D.media + 'clips/t/' + id + '.jpg', aSheet = id => D.media + 'clips/a/' + id + '.webp', hSheet = id => D.media + 'clips/h/' + id + '.webp';   // D.media: the site itself, or the pictures' own host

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
  const c = T.c, pctx = T.x, W = c.width, H = c.height;
  if (T.mini) { const k = Math.max(W / im.naturalWidth, H / im.naturalHeight), dw = im.naturalWidth * k, dh = im.naturalHeight * k; pctx.drawImage(im, (W - dw) / 2, (H - dh) * .4, dw, dh); return }
  const k = W / (c.clientWidth || innerWidth);
  softBack(pctx, W, H, im, 0, 0, im.naturalWidth, im.naturalHeight);
  const m = Math.round(Math.min(W, H) * (T.mini ? .07 : .045)), side = Math.max(Math.round((T.mini ? 1.5 : 3) * k), Math.round(Math.min(W, H) * (T.mini ? .02 : .012)));
  const top = !T.mini && W < H ? m + 56 * k : XY.set ? Math.max(m, 68 * k) : m, bot = m;      // a wide window: room for the words of a chosen set above the print
  const aw = W - 2 * m - 2 * side, ah = H - top - bot - 2 * side, s = Math.min(aw / w, ah / h), dw = Math.round(w * s), dh = Math.round(h * s);
  const x = Math.round((W - dw) / 2), y = Math.round(top + side + (ah - dh) / 2);
  pctx.fillStyle = '#f6f4ee'; pctx.fillRect(x - side, y - side, dw + 2 * side, dh + 2 * side);
  pctx.drawImage(im, x, y, dw, dh)
}
// which photo plays now: at 1/4 and slower straight from BeatLife's edit; faster cuts add photos of the same beat in between
function phPick(G, pos, rate) {
  const ph = phOf(G), q = ph.q, N = q.length, M = ph.ids.length, qi = clampI(Math.floor(pos), N);
  if (rate >= 1) { const k = Math.floor((qi - G.q0) / rate) * rate + G.q0; return { key: 'p' + k, ix: q[clampI(k, N)] } }
  const per = Math.round(1 / rate), sub = Math.max(0, Math.min(per - 1, Math.floor((pos - Math.floor(pos)) * per)));
  if (!sub || M < 3) return { key: 'p' + qi + ':0', ix: q[qi] };
  const S = ph.s && ph.s[q[qi]]; if (S && S.length) return { key: 'p' + qi + ':' + sub, ix: S[(sub - 1) % S.length] };      // the photos nearest to this one (flow.py), so a fast cut is a little burst around one picture
  let ix = (q[qi] + sub * Math.max(1, Math.floor(M / per)) + qi * 3) % M; if (ix === q[qi]) ix = (ix + 1) % M;
  return { key: 'p' + qi + ':' + sub, ix }
}
const PREP = { c: document.createElement('canvas'), x: null, tag: '' }; PREP.x = PREP.c.getContext('2d');
function xyPhotos(G, pos, rate, T = TP) {
  const ids = phOf(G).ids, pk = phPick(G, pos, rate), id = ids[pk.ix], fast = rate < 1;
  if (pk.key !== XY.phKey) {     // a cut: get the next ones ready
    XY.phKey = pk.key;
    const small_ = fast || saver || T.mini; if (!small_ && XY.late) XY.late--;
    for (let k = 1; k <= (fast ? 4 : 3); k++) { const nx = ids[phPick(G, pos + k * rate, rate).ix]; if (small_ || XY.late) pic(pThumb(nx[0]), 't'); if (!small_ && k < 3) pic(pFull(nx[0]), 'p') }
  }
  const full = fast || saver || T.mini ? null : pic(pFull(id[0]), 'p');
  if (full && !ok(full)) XY.late = 8;      // a slow line: for the next cuts the small copies come along too
  const th = ok(full) ? null : pic(pThumb(id[0]), 't');   // the small window only ever needs the small copies
  const im = ok(full) ? full : ok(th) ? th : null, tag = im ? (T.mini ? 'm' : '') + id[0] + (im === full ? 'f' : 't') : '';
  if (im && tag !== XY.phShown) {
    const q = PREP, W = T.c.width, H = T.c.height; XY.phShown = tag; XY.phAt = performance.now();
    if (!T.mini && q.tag === tag && q.c.width === W && q.c.height === H) T.x.drawImage(q.c, 0, 0); else drawPrint(T, im, id[1], id[2])
  } else if (!T.mini && rate >= .5 && performance.now() - XY.phAt > 70) {      // the next print is made ready on the side, so the cut itself only has to show it
    const nx = ids[phPick(G, pos + rate, rate).ix], f = saver || fast ? pic(pThumb(nx[0]), 't') : pic(pFull(nx[0]), 'p'), g = nx[0] + (saver || fast ? 't' : 'f');
    if (PREP.tag !== g && nx[0] !== id[0] && ok(f) && f.ready) { PREP.c.width = T.c.width; PREP.c.height = T.c.height; drawPrint(PREP, f, nx[1], nx[2]); PREP.tag = g }
  }
}
// anime: one frame of one clip, always the whole picture, on its own soft dark copy (only when the shapes differ by less than 6% does it fill the screen).
// k = 2: the large sheet
const CELL = 240, COLS = 4;
function drawClip(T, sheet, cw0, f, k = 1) {
  const cw = cw0 * k, ch = CELL * k, actx = T.x, W = T.c.width, H = T.c.height, sx = (f % COLS) * cw + .5, sy = Math.floor(f / COLS) * ch + .5, sw = cw - 1, sh = ch - 1, ar = sw / sh, tr = W / H;
  actx.imageSmoothingEnabled = true; actx.imageSmoothingQuality = 'high';
  if (T.mini || Math.min(ar / tr, tr / ar) >= .94) {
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
    // the small sheet makes the cut exactly on the beat; the large one takes its place a moment later (its first drawing is slow)
    const big = D.hd && !T.mini && !saver && rate >= .5 ? pic(hSheet(A.clip[0]), 'h') : null, hd = !!(big && big.ready && tm - A.t0 > .07); if (big && rate >= 1) for (let k = 1; k <= 2 && lo + k < ts.length; k++) pic(hSheet(C[V[1][lo + k]][0]), 'h');
    const tag = (T.mini ? 'm' : '') + A.clip[0] + ':' + f + (hd ? 'h' : ''); if (tag !== XY.anF) { XY.anF = tag; drawClip(T, hd ? big : sheet, A.clip[2], calm ? 0 : f, hd ? 2 : 1) }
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
const dItems = $$('.dn-i', dnames), dArt = $('#dnArt');
dial.setAttribute('aria-valuemax', ORD.length);
function dialSize() {
  DL.k = Math.min(devicePixelRatio || 1, 2); DL.w = dcv.clientWidth; DL.h = dcv.clientHeight; dcv.width = Math.round(DL.w * DL.k); dcv.height = Math.round(DL.h * DL.k);
  // every name gets the width it has at its heaviest, so it can swell without pushing its neighbours
  for (const el of dItems) { el.style.width = ''; el.style.fontWeight = 760 }
  const ws = dItems.map(el => el.offsetWidth); dItems.forEach((el, i) => { el.style.width = (ws[i] + 2) + 'px'; el.style.fontWeight = '' }); DL.ws = ws;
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
  // the beat's drawing (his Action pack), white, just before the name in the middle; it fades out while the strip is between two names
  const kc = Math.round(pos), art = B[ORD[kc]].a, ea = Math.max(0, 1 - Math.abs(kc - pos) * 2.4);
  if (art) { if (dArt.dataset.k !== String(kc)) { dArt.src = art; dArt.dataset.k = kc } dArt.style.opacity = (ea * ea).toFixed(2); dArt.style.transform = `translateX(${(W / 2 - (DL.ws ? DL.ws[kc] : 0) / 2 - 56).toFixed(1)}px)` } else dArt.style.opacity = 0;
  const S = art ? Math.round(62 * Math.min(1, ea * 1.6)) : 0;        // the names before it step aside to make its room
  if (DL.sk !== kc || DL.ss !== S) { for (let k = 0; k < n; k++) dItems[k].style.translate = k < kc && S ? `${-S}px` : ''; DL.sk = kc; DL.ss = S }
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
const beatOf = () => { const p = location.pathname.slice(PRE.length).split('/'); return p[0] === 'player' && p[1] ? decodeURIComponent(p[1]) : '' };      // /player/<id>/ is the address of one beat (/player/#<id> from before still works)
function xyOpen() {
  if (XY.on) return; XY.on = true; player.inert = true; if (!XY.keep) setPhotos(null); XY.keep = false; xy.hidden = false; home.inert = true; document.body.classList.add('xyon'); peekOff(); if (focusId === 'player' && ST.ready) origin = [ST.px, ST.py]; reveal(xy); xySize(); XY.t0 = performance.now(); XY.phKey = XY.anKey = null;
  const want = (decodeURIComponent(location.hash.slice(1)) || beatOf()).normalize('NFC'), wi = want ? B.findIndex(b => b.id.normalize('NFC') === want) : -1;
  if (wi >= 0) play(wi); else if (audio.paused) play(cur < 0 ? nextI() : cur);
  setTimeout(() => { if (XY.on && audio.paused) $('#xyGo').hidden = false }, 600); if (heard) hintOn();
  focusOn($('#xyBack'));
}
function xyClose() { if (!XY.on) return; XY.on = false; player.inert = false; home.inert = false; document.body.classList.remove('xyon'); XY.phShown = ''; XY.anF = -1; act(); conceal(xy, 'player', () => { if (!XY.on) { xy.hidden = true; xy.style.clipPath = '' } }) }
$('#xyBack').onclick = () => up('');
xy.addEventListener('click', e => { if (!heard && audio.paused && !e.target.closest('button,.dial')) toggle() });      // until the first sound, a touch anywhere on the picture starts the beat
// the first time in the player the picture steps back, and four words stand around it on the black and say what the edges do. Gone after a few seconds or at the first real move
const hint = $('#xyHint'); let hintT = 0, hintM = 0;
function hintOn() { let seen = 0; try { seen = +localStorage.getItem('hint2') || 0 } catch (e) { } if (seen) return; hint.hidden = false; xy.classList.add('tell'); hintM = 0; clearTimeout(hintT); hintT = setTimeout(() => hintOff(true), 6500); try { localStorage.setItem('hint2', 1) } catch (e) { } }
function hintOff(now) { if (hint.hidden || !now && ++hintM < 14) return; clearTimeout(hintT); hint.classList.add('out'); xy.classList.remove('tell'); setTimeout(() => { hint.hidden = true; hint.classList.remove('out') }, 500) }
// a link to the beat that plays now: the phone's own share sheet, or a copy
$('#xyLink').innerHTML = I.link; $('#xyLink').onclick = async () => {
  if (cur < 0) return; const b = $('#xyLink'), url = location.origin + u('player/') + encodeURIComponent(B[cur].id) + '/';
  if (small && navigator.share) { try { await navigator.share({ title: B[cur].t, url }); return } catch (e) { if (e.name === 'AbortError') return } }
  try { await navigator.clipboard.writeText(url); b.innerHTML = I.ok; b.setAttribute('aria-label', al('Copied')); setTimeout(() => { b.innerHTML = I.link; name(b, 'Copy a link to this beat') }, 1500) } catch (e) { }
};
// "play these photos": the filtered wall takes the place of the beat's own photos, on the beat's own cuts, until the player is opened again
function setPhotos(list, label) {
  XY.set = list; XY.setN = (XY.setN || 0) + 1; XY.phKey = null; XY.phShown = ''; PREP.tag = ''; const c = $('#xySet'); c.hidden = !list; if (list) { c.innerHTML = `<span>${esc(label)}</span>${I.x}`; name(c, 'All photos again'); c.setAttribute('aria-label', label + '. ' + al('All photos again')) }
}
$('#xySet').onclick = () => setPhotos(null);
function phOf(G) {
  if (!XY.set || !G.ph) return G.ph; if (G.phN === XY.setN) return G.phS; G.phN = XY.setN; let k = -1; const q = G.ph.q.map((x, i, a) => { if (!i || x !== a[i - 1]) k++; return k % XY.set.length }); return G.phS = { ids: XY.set, q }
}
const setable = () => PV.filter(i => /^clips\//.test(P[i].u));
function psetShow() { const b = $('#pset'); if (b) b.hidden = !(PF.g || PF.p || PF.c || PF.y) || setable().length < 3 }
document.addEventListener('click', e => {
  if (!e.target.closest('#pset')) return; const list = setable().slice(0, 400).map(i => [i, Math.random()]).sort((a, b) => a[1] - b[1]).map(([i]) => [P[i].u.slice(8, -4), P[i].w, P[i].h]), w = $$('.tg.on').map(x => x.textContent).join(' · ');
  setPhotos(list, w); XY.keep = true; XY.x = .8; go('player')
});
// the pointer sets the spot, but only over the picture. Reaching down for the dial must not drag the spot along:
// when the pointer enters the dial the spot goes back to where it was a moment before the reach.
const trail = [];
const xyPt = e => {
  if (e.target.closest('.dial,button')) return; hintOff();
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
  const bpm = G ? G.bpm : 100, pos = G ? beatPos(audio.currentTime + LEAD, G.g) : (t - XY.t0) / 1000 * bpm / 60 % 8;      // paused: the pictures stop where the music stopped
  if (G && G.ph && (inCorner() || onSeam(G))) {
    const corner = inCorner(), side = corner ? (xyEgg(G, pos), 'ph') : xySeam(G, pos, bpm);
    xan.style.opacity = side === 'an' ? 1 : 0; xph.style.opacity = side === 'ph' ? 1 : 0; dialFrame();
    const X_ = XY.x * innerWidth, Y_ = XY.y * XY.h, hr = $('#hr'), lb = corner ? '1/32' : '♥';
    $('#hx').style.transform = `translateY(${Y_.toFixed(0)}px)`; $('#hy').style.transform = `translateX(${X_.toFixed(0)}px)`; if (hr.textContent !== lb) hr.textContent = lb; hr.style.transform = `translateX(${Math.max(22, Math.min(X_, innerWidth - 22)).toFixed(0)}px)`;
    XY.egg = 1; return
  }
  if (XY.egg) { XY.egg = 0; XY.phShown = ''; XY.phKey = XY.anKey = null; XY.anF = -1 }      // back from a hidden spot: draw what belongs here again
  const ph = sstep(.44, .56, XY.x), an = 1 - ph, hasAn = !!(G && G.an), hasPh = !!(G && G.ph);
  xan.style.opacity = hasAn && XY.an ? (hasPh ? an : 1).toFixed(3) : 0; xph.style.opacity = hasPh && XY.phShown ? (hasAn ? ph : 1).toFixed(3) : 0;
  if (hasAn && (an > 0 || !hasPh)) xyAnime(G, pos, rate, bpm);
  if (hasPh && (ph > 0 || !hasAn)) xyPhotos(G, pos, rate);
  dialFrame();
  const X_ = XY.x * innerWidth, Y_ = XY.y * XY.h, hr = $('#hr');
  $('#hx').style.transform = `translateY(${Y_.toFixed(0)}px)`; $('#hy').style.transform = `translateX(${X_.toFixed(0)}px)`;
  if (hr.textContent !== RLBL[band]) hr.textContent = RLBL[band];
  hr.style.transform = `translateX(${Math.max(22, Math.min(X_, innerWidth - 22)).toFixed(0)}px)`;      // the reading stands at the foot of the line, on the black strip: no words on a picture
  const st = $('#xySet'); if (!st.hidden) { const on = ph > .5 || !hasAn; if (st.classList.contains('off') === on) { st.classList.toggle('off', !on); st.inert = !on } }
}

/* ---------- the floating player: the doorway of the home page, small, on every page ----------
   A round window: the pictures run inside it, the name of the beat turns around it like the print on a record, and its edge is a sound wave.
   The bright part of the edge is how far the beat is. Two small discs sit on the edge: play / pause and next.
   Drag it anywhere: it snaps to the nearest corner. Push it over a side edge and it tucks away, leaving a sliver; tap the sliver to bring it back.
   Tap the picture to go through it into the full player, tap the turning name for the list of beats. Before anything was played the doorway is shut: only a play button. */
const MP = { corner: null, tuck: null, x: 0, y: 0, drag: null, moved: false, o: 0, spin: 0, t: 0, S: 148, r: 48, band: 17, dirty: true };
try { const sv = JSON.parse(localStorage.getItem('mini') || 'null'); if (sv) { MP.corner = sv.c || null; MP.tuck = sv.t || null } } catch (e) { }
const safe = (() => { const p = document.createElement('i'); p.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.appendChild(p); return () => { const c = getComputedStyle(p); return [parseFloat(c.paddingTop) || 0, parseFloat(c.paddingRight) || 0, parseFloat(c.paddingBottom) || 0, parseFloat(c.paddingLeft) || 0] } })();
function miniPlace(anim) {
  const W = innerWidth, H = innerHeight, big = W > 980, shown = player.classList.contains('show'); MP.S = big ? 172 : 144; MP.r = big ? 58 : 46; MP.band = big ? 19 : 17;
  const S = MP.S, [st, sr, sb, sl] = safe(), in_ = shown ? S / 2 + 6 : 38;      // how far its middle is from the two edges of its corner
  const c = MP.corner || (lang === 'he' ? 'bl' : 'br'), left = c[1] === 'l';
  let x = left ? sl + in_ - S / 2 : W - sr - in_ - S / 2; const y = c[0] === 't' ? st + in_ - S / 2 : H - sb - in_ - S / 2;
  if (MP.tuck && shown) x = MP.tuck === 'l' ? 26 - S : W - 26; else if (MP.tuck) MP.tuck = null;
  MP.x = x; MP.y = y; player.style.setProperty('--ms', S + 'px'); player.classList.toggle('snap', !!anim && !calm); player.classList.toggle('tuck', !!MP.tuck);
  player.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
  // the two discs sit on the edge, on the side that faces the page
  const R = MP.r + MP.band, up_ = c[0] === 't' ? -1 : 1, sd = MP.tuck ? (MP.tuck === 'l' ? 1 : -1) : left ? 1 : -1, at = (b, g) => { const a = g * Math.PI / 180; b.style.setProperty('--mx', (shown ? Math.cos(a) * R * sd : 0).toFixed(1) + 'px'); b.style.setProperty('--my', (shown ? -Math.sin(a) * R * up_ : 0).toFixed(1) + 'px') };
  at(plPlay, 62); at($('#plNext'), 16);
  const d = Math.min(devicePixelRatio || 1, 3), pw = Math.round(MP.r * 2 * d), cs = Math.round(S * d); if (mcv.width !== pw) { mcv.width = mcv.height = pw; XY.phShown = ''; XY.anF = -1 } if (mdisc.width !== cs) mdisc.width = mdisc.height = cs; MP.dirty = true
}
addEventListener('resize', () => miniPlace(false));
player.addEventListener('pointerdown', e => { if (e.button) return; player.classList.add('held'); MP.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, px: MP.x, py: MP.y, on: false } });
// move and release are followed on the window, so a quick flick that leaves the little window is still a drag
addEventListener('pointermove', e => {
  const d = MP.drag; if (!d || d.id !== e.pointerId) return; const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
  if (!d.on) { if (Math.hypot(dx, dy) < 7) return; d.on = true; MP.tuck = null; player.classList.remove('snap', 'tuck') }
  MP.x = d.px + dx; MP.y = Math.max(4, Math.min(innerHeight - player.offsetHeight - 4, d.py + dy)); player.style.transform = `translate(${MP.x.toFixed(0)}px,${MP.y.toFixed(0)}px)`
});
const miniDrop = e => {
  player.classList.remove('held');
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
// the name of the beat, letter by letter around the picture
let mRing = { key: '', list: [] };
function miniRing(x, rr, title, d) {
  const fs = MP.S > 150 ? 11.5 : 10.5, key = title + rr + lang; x.font = `620 ${fs}px "Bricolage Grotesque","Noto Sans Hebrew",sans-serif`;
  if (mRing.key !== key) {
    const heb = HEB.test(title), gap = fs * 1.1, one = [...title].map(c => [c, x.measureText(c).width + .5]), w = one.reduce((q, c) => q + c[1], 0) + gap * 2, full = 2 * Math.PI * rr, n = Math.max(1, Math.floor(full / w)), pad = (full / n - (w - gap * 2)) / 2, list = []; let a = 0;
    // Hebrew runs the other way round the ring; a run of Latin letters or digits inside it keeps its own order
    const run = heb ? title.split(/([A-Za-z0-9.'&]+)/).reverse().flatMap(p => /^[A-Za-z0-9.'&]+$/.test(p) ? [...p] : [...p].reverse()) : [...title];
    for (let k = 0; k < n; k++) { a += pad; for (const c of run) { const q = x.measureText(c).width + .5; list.push([c, (a + q / 2) / rr]); a += q } a += pad; list.push(['•', a / rr]) }
    mRing = { key, list }
  }
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const [c, a] of mRing.list) { x.save(); x.rotate(a + MP.spin); x.globalAlpha = c === '•' ? .4 : .92; x.fillText(c, 0, -rr); x.restore() } x.globalAlpha = 1
}
function miniDisc(now) {
  const dt = Math.min(60, now - (MP.t || now)), shown = player.classList.contains('show'), playing = cur >= 0 && !audio.paused; MP.t = now;
  const o0 = MP.o; MP.o += ((shown ? 1 : 0) - MP.o) * (calm ? 1 : 1 - Math.pow(.993, dt)); if (Math.abs((shown ? 1 : 0) - MP.o) < .003) MP.o = shown ? 1 : 0;
  MP.v = (MP.v || 0) + ((playing && !calm ? 1 : 0) - (MP.v || 0)) * .04; MP.spin += dt * .00022 * MP.v;      // it takes a moment to start and to stop turning, like a record
  if (!playing && MP.o === o0 && MP.v < .004 && !MP.dirty) return; MP.dirty = MP.v >= .004;
  const x = mdx, k = mdisc.width / MP.S, S = MP.S, o = eio(MP.o), s = now / 1000, r = MP.r * o, R = 24 + (MP.r + MP.band - 24) * o, amp = calm ? 0 : (1.1 + 4.2 * beatPulse) * (.35 + .65 * MP.v);
  const rim = (q, a0, a1) => { x.beginPath(); const n = 90; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, w = amp * (Math.sin(a * 7 + s * 2.4) * .5 + Math.sin(a * 12 - s * 3.1) * .32 + Math.sin(a * 19 + s * 4.6) * .18), p = q + w; i ? x.lineTo(Math.cos(a) * p, Math.sin(a) * p) : x.moveTo(Math.cos(a) * p, Math.sin(a) * p) } };
  x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, S, S); x.translate(S / 2, S / 2);
  rim(R, 0, Math.PI * 2); x.closePath(); x.fillStyle = '#000'; x.fill();
  if (r > 2) {
    x.save(); x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); x.clip(); const z = 1 + beatPulse * .05; x.drawImage(mcv, -r * z, -r * z, r * 2 * z, r * 2 * z); if (!playing) { x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(-r, -r, r * 2, r * 2) } x.restore();
    if (o > .6 && cur >= 0) { x.save(); x.globalAlpha = (o - .6) * 2.5; miniRing(x, MP.r + MP.band * .5, B[cur].t); x.restore() }
  }
  x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = 1.2; x.strokeStyle = 'rgba(255,255,255,.3)'; rim(R, 0, Math.PI * 2); x.closePath(); x.stroke();
  if (cur >= 0) { const pr = Math.min(1, audio.currentTime / (audio.duration || B[cur].d || 1)); if (pr > .002) { x.lineWidth = 2.4; x.strokeStyle = '#1f8a57'; rim(R, -Math.PI / 2, -Math.PI / 2 + pr * Math.PI * 2); x.stroke();
    const g = playing && !calm ? glintAt(now) : 1; if (g > 0 && g < 1) { const c = -Math.PI / 2 + g * pr * Math.PI * 2, w = Math.min(.34, pr * 2); x.globalAlpha = Math.sin(g * Math.PI); x.strokeStyle = '#eef5f1'; rim(R, Math.max(-Math.PI / 2, c - w), Math.min(-Math.PI / 2 + pr * Math.PI * 2, c + w)); x.stroke(); x.globalAlpha = 1 } } }
}
function miniFrame(now) {
  if (vw) return; if (!MP.tuck || MP.o < 1) miniDisc(now); else if (MP.dirty || !audio.paused) miniDisc(now);
  if (cur < 0 || MP.tuck) return; const b = B[cur], G = b.g; if (!G) return;
  if (audio.paused && (XY.phShown[0] === 'm' || (typeof XY.anF === 'string' && XY.anF[0] === 'm'))) return;     // paused: the last picture stays
  const rate = RATES[XY.band], pos = beatPos(audio.currentTime + LEAD, G.g);
  if (G.ph && (XY.x >= .5 || !G.an)) xyPhotos(G, pos, rate, TM); else if (G.an) xyAnime(G, pos, rate, G.bpm, TM)
}

/* ---------- lightbox ---------- */
let lb = null, li = 0, lbFrom = null, lbL = [], lbOff = [];
// three photos stand side by side (before, now, after). G.x / G.y is how far the finger has carried them; let go, and a spring brings them home.
const LG = { s: [], x: 0, y: 0, vx: 0, vy: 0, id: null, dir: '', raf: 0, t: 0, pts: [] };
const lbAt = k => lbL[((k % lbL.length) + lbL.length) % lbL.length];
function lbFill(im, k) {      // the small copy at once, in the final size, and the full one as soon as it is here
  const i = lbAt(k), p = P[i], full = pim(p, 0), q = getComputedStyle(lb), W = lb.clientWidth - parseFloat(q.paddingLeft) * 2 - 12, H = lb.clientHeight - parseFloat(q.paddingTop) - parseFloat(q.paddingBottom) - 12, f = Math.min(W / p.w, H / p.h);
  im.style.width = Math.round(p.w * f) + 12 + 'px'; im.style.height = Math.round(p.h * f) + 12 + 'px'; if (im.dataset.k === full) return; im.dataset.k = full; im.alt = photoName(i, k);
  const big = new Image(); big.src = full; if (big.complete && big.naturalWidth) { im.src = full; return } im.src = pim(p, 1); big.decode().then(() => { if (im.dataset.k === full) im.src = full }).catch(() => { })
}
function lbPlace() { const w = innerWidth + 14; LG.s.forEach((im, n) => { im.style.transform = `translate3d(${((n - 1) * w + LG.x).toFixed(1)}px,${(n === 1 ? LG.y : 0).toFixed(1)}px,0) scale(${n === 1 ? (1 - Math.min(.12, Math.abs(LG.y) / 2400)).toFixed(3) : 1})` }); lb.style.setProperty('--dim', Math.max(.25, 1 - Math.abs(LG.y) / 420).toFixed(3)) }
function lbTurn(d) {      // one photo further (d = 1) or back (-1): the three change places, only the far one gets a new photo
  const n = lbL.length; li = (((li + d) % n) + n) % n; if (d > 0) LG.s.push(LG.s.shift()); else LG.s.unshift(LG.s.pop()); lbFill(LG.s[d > 0 ? 2 : 0], li + d); lbFill(LG.s[1], li); lbSay()
}
function lbSay() { LG.s.forEach((im, n) => im.setAttribute('aria-hidden', n !== 1)); lb.setAttribute('aria-label', photoName(lbAt(li), li)); lbInfo() }
// the small box beside an opened photo: where, the day and the time it was taken (the time only where the export has it)
function lbInfo() {
  const box = $('.lb-i', lb); if (!box) return; const p = P[lbAt(li)] || {}, pl = p.l || p.p, he = lang === 'he', rows = [];
  if (pl) rows.push(`<span class="lb-pl" dir="auto">${esc(he ? pl[1] : pl[0])}</span>`);
  if (p.d) { const [y, m, dd] = p.d.slice(0, 10).split('-').map(Number), dt = new Date(Date.UTC(y, m - 1, dd || 1)); let s = dt.toLocaleDateString(he ? 'he-IL' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); if (p.d.length > 10) s += ' · ' + p.d.slice(11, 16); rows.push(`<span class="lb-dt">${esc(s)}</span>`) }
  box.innerHTML = rows.join(''); box.hidden = !rows.length
}
function lbStep(d) { lbTurn(d); LG.x = LG.y = LG.vx = LG.vy = 0; lbPlace() }
function lbSpring(t) {
  if (!lb || LG.id !== null) return; const dt = Math.min(.032, (t - LG.t) / 1000 || .016); LG.t = t;
  for (const [p, v] of [['x', 'vx'], ['y', 'vy']]) { LG[v] += (-340 * LG[p] - 37 * LG[v]) * dt; LG[p] += LG[v] * dt }
  if (Math.abs(LG.x) + Math.abs(LG.y) < .4 && Math.abs(LG.vx) + Math.abs(LG.vy) < 12) { LG.x = LG.y = LG.vx = LG.vy = 0; lbPlace(); return } lbPlace(); LG.raf = requestAnimationFrame(lbSpring)
}
function lbDown(e) {
  if (e.pointerType === 'mouse' || e.target.closest('button')) return; if (LG.id !== null) { LG.id = null; LG.dir = 'two'; LG.y = 0; LG.x = 0; lbPlace(); return }      // a second finger: that is a zoom, not a swipe
  cancelAnimationFrame(LG.raf); Object.assign(LG, { id: e.pointerId, dir: LG.x || LG.y ? (LG.x ? 'x' : 'y') : '', x0: e.clientX - LG.x, y0: e.clientY - LG.y, sx: e.clientX, sy: e.clientY, pts: [[e.timeStamp, e.clientX, e.clientY]], moved: false })
}
function lbMove(e) {
  if (e.pointerId !== LG.id) return; const dx = e.clientX - LG.sx, dy = e.clientY - LG.sy; if (!LG.dir) { if (Math.hypot(dx, dy) < 7) return; LG.dir = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y' } LG.moved = true;
  if (LG.dir === 'x') LG.x = lbL.length > 1 ? e.clientX - LG.x0 : (e.clientX - LG.x0) * .3; else LG.y = e.clientY - LG.y0; LG.pts.push([e.timeStamp, e.clientX, e.clientY]); if (LG.pts.length > 6) LG.pts.shift(); lbPlace()
}
function lbUp(e) {
  if (e.pointerId !== LG.id) return; LG.id = null; const a = LG.pts[0], z = LG.pts[LG.pts.length - 1], dt = Math.max(1, z[0] - a[0]), still = e.timeStamp - z[0] > 90, vx = still ? 0 : (z[1] - a[1]) / dt * 1000, vy = still ? 0 : (z[2] - a[2]) / dt * 1000, w = innerWidth;
  if (e.type !== 'pointercancel' && LG.dir === 'y' && (Math.abs(LG.y) > 120 || Math.abs(vy) > 700)) { LG.out = Math.sign(LG.y || vy); lbClose(); return }
  LG.vx = LG.dir === 'x' ? vx : 0; LG.vy = LG.dir === 'y' ? vy : 0;
  if (e.type !== 'pointercancel' && LG.dir === 'x' && lbL.length > 1 && (Math.abs(LG.x) > w * .3 || Math.abs(vx) > 320) && (Math.abs(vx) < 320 || Math.sign(vx) === Math.sign(LG.x))) { const d = LG.x < 0 ? 1 : -1; lbTurn(d); LG.x += d * (w + 14) }
  if (calm) { LG.x = LG.y = LG.vx = LG.vy = 0; lbPlace(); return } LG.t = performance.now(); LG.raf = requestAnimationFrame(lbSpring)
}
function lbOpen(i, from) {
  lbFrom = from; lb = h(`<div class="lb" role="dialog" aria-modal="true"><div class="lb-v"><img alt=""><img alt=""><img alt=""></div><p class="lb-i glass" aria-live="polite"></p><button class="x glass" aria-label="${al('Close')}">${I.x}</button><button class="pv glass" aria-label="${al('Previous')}">${I.l}</button><button class="nx glass" aria-label="${al('Next')}">${I.r}</button></div>`);
  document.body.appendChild(lb); lbL = openId === 'photos' && PV.includes(i) ? PV.slice() : P.map((_, k) => k); li = lbL.indexOf(i); LG.s = $$('img', lb); Object.assign(LG, { x: 0, y: 0, vx: 0, vy: 0, id: null, dir: '', out: 0, moved: false });
  lbFill(LG.s[1], li); lbSay(); lbPlace(); const me = lb; setTimeout(() => { if (lb !== me) return; lbFill(LG.s[0], li - 1); lbFill(LG.s[2], li + 1) }, 180);      // first the one he asked for, then its neighbours
  lbOff = [...document.body.children].filter(el => el !== lb && !el.inert && el !== curEl); for (const el of lbOff) el.inert = true;      // nothing behind the photo can be reached while it is open
  requestAnimationFrame(() => lb && lb.classList.add('show')); $('.x', lb).focus(); try { history.pushState({ n: ++depth, lb: 1 }, '', location.href) } catch (e) { }
  lb.onpointerdown = lbDown; lb.onpointermove = lbMove; lb.onpointerup = lb.onpointercancel = lbUp;
  lb.onclick = e => { if (LG.moved) { LG.moved = false; return } if (e.target.closest('.pv')) lbStep(-1); else if (e.target.closest('.nx')) lbStep(1); else if (e.target.tagName !== 'IMG') lbClose() };
}
addEventListener('resize', () => { if (lb) { LG.s.forEach((im, n) => lbFill(im, li + n - 1)); lbPlace() } });
function lbClose(gone) {
  if (!lb) return; if (!gone && history.state && history.state.lb) { history.back(); return } const el = lb; lb = null; cancelAnimationFrame(LG.raf); for (const x of lbOff) x.inert = false; lbOff = [];
  if (LG.out && !calm) LG.s[1].style.cssText += `;transition:transform .25s ease-out;transform:translate3d(0,${LG.out * innerHeight}px,0)`; el.classList.remove('show'); setTimeout(() => el.remove(), 250); if (lbFrom && lbFrom.isConnected) lbFrom.focus({ preventScroll: true })
}
addEventListener('keydown', e => { if (!lb) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); lbClose() } if (e.key === 'ArrowLeft') lbStep(-1); if (e.key === 'ArrowRight') lbStep(1) }, true);
async function copyMail(e) { const b = e.currentTarget; try { await navigator.clipboard.writeText(D.about.mail); b.innerHTML = I.ok; setTimeout(() => b.innerHTML = I.copy, 1400) } catch (_) { const r = document.createRange(); r.selectNodeContents(b.previousElementSibling); const s = getSelection(); s.removeAllRanges(); s.addRange(r) } }

stageSize(); applyLang(); fromRoute(); requestAnimationFrame(frame);
window.__chocho = { pulse: () => beatPulse, ST, setFocus, XY, B, audio, play, go, DL, ORD };   // for the QA scripts
})();
