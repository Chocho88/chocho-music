// chocho.lol - static build (2026 redesign: "quiet with magic")
// Reads /content, writes /_site. One page shell (site/template.html) is written at every route,
// so /music/, /clips/, /photos/ ... all open directly and the app moves between them without a reload.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { marked } from 'marked';
import matter from 'gray-matter';

const PREFIX = (process.env.PATH_PREFIX || '/').replace(/\/?$/, '/');
const u = (p) => PREFIX + String(p).replace(/^\//, '');
const OUT = '_site';
// A trial copy under another path (for example chocho.lol/new/):  PATH_PREFIX=/new/ AUDIO_BASE=/ NOINDEX=1 node build.js
// AUDIO_BASE: the beats are loaded from there and not copied again (the live site already serves them). NOINDEX: search engines are told to stay out.
const AUDIO = process.env.AUDIO_BASE ? process.env.AUDIO_BASE.replace(/\/?$/, '/') : '';
const NOINDEX = !!process.env.NOINDEX;
const read = (f) => fs.readFileSync(f, 'utf8');
const exists = (f) => fs.existsSync(f);
const json = (f, d) => (exists(f) ? JSON.parse(read(f)) : d);
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const write = (rel, html) => {
  const f = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html);
};

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

/* ---------- content ---------- */
function loadMd(dir) {
  if (!exists(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => {
    const { data, content } = matter(read(path.join(dir, f)));
    const [en, he] = content.split(/<!--\s*he\s*-->/);
    return {
      slug: data.slug || path.basename(f, '.md'), title: data.title || path.basename(f, '.md'), titleHe: data.title_he || null,
      date: data.date ? new Date(data.date) : null, order: data.order ?? 999, publish: data.publish !== false, short: data.short || '', shortHe: data.short_he || '',
      body: (en || '').trim(), bodyHe: he ? he.trim() : null,
    };
  }).filter((n) => n.publish);
}
const projectsMd = loadMd('content/projects');
const pagesMd = loadMd('content/pages');
const beats = json('content/beats/beats.json', { tracks: [] });
const photosIn = json('content/photos/photos.json', []);
const ai = json('content/ai/ai.json', []);
const registry = json('content/pages.json', []);
const clipsIndex = json('clips/index.json', {});
// The pictures of the player and the photos page (clips/p, clips/t, clips/a) can live on another host.
// Set "media_base" in content/site.json to its address (for example "https://media.chocho.lol/"); empty = served from the site itself.
const MEDIA = String(process.env.MEDIA_BASE || json('content/site.json', {}).media_base || '').trim().replace(/\/?$/, '/').replace(/^\/$/, '');

// width and height of a JPEG or PNG, read from its header
function imageSize(file) {
  const b = fs.readFileSync(file);
  if (b[0] === 0x89 && b[1] === 0x50) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
    i += 2 + b.readUInt16BE(i + 2);
  }
  return { w: 3, h: 2 };
}

// the light copy of a picture (same name, .webp, made by tools/media/light.py), when there is one. Link previews keep the JPEG.
const light = (file, url) => (exists(file.replace(/\.\w+$/, '.webp')) ? url.replace(/\.\w+$/, '.webp') : url);

/* beats: covered ones first, then newest year first */
// a = the beat's drawing (content/beats/drawings.json, files in site/dd/), white on transparent, shown beside its name in the player
const DRAW = json('content/beats/drawings.json', { map: {} }).map || {};
const drawOf = (id) => (DRAW[id] && exists(`site/dd/${DRAW[id]}.webp`) ? u(`dd/${DRAW[id]}.webp`) : null);
const tracks = beats.tracks.map((t, i) => ({
  t: t.title, f: t.file, id: t.file.replace(/\.[^.]+$/, ''), d: t.dur || 0, y: t.year || null, c: t.cover || null, i,
  v: clipsIndex[t.file.replace(/\.[^.]+$/, '')] ? 1 : 0, a: drawOf(t.file.replace(/\.[^.]+$/, '')),
})).sort((a, b) => (b.c ? 1 : 0) - (a.c ? 1 : 0) || (b.y || 0) - (a.y || 0) || a.i - b.i)
  .map(({ i, ...t }) => t);

// photos: the ones he published through the publish app, then the selected photos that BeatLife hands over (clips/gallery.json).
// u = full picture, t = small picture, g = tags (subject), p = place [en, he], c = camera, y = year
const cap = (s) => String(s).trim().replace(/^./, (c) => c.toUpperCase());
// content/photos/places.json: the place word shown for each automatic place name ([English, Hebrew]), or null for no word. A name that is not listed is shown as it arrives.
const PLACES = json('content/photos/places.json', {}).places || {};
const placeOf = (en, he) => { if (!en) return null; if (en in PLACES) return PLACES[en] ? [PLACES[en][0], PLACES[en][1] || PLACES[en][0]] : null; return [en, he || en]; };
const THEME_HE = { street: 'רחוב', nature: 'טבע', architecture: 'ארכיטקטורה', sea: 'ים', sky: 'שמיים', night: 'לילה', people: 'אנשים', dog: 'כלבים', animal: 'חיות', water: 'מים', sunset: 'שקיעה', food: 'אוכל', skate: 'סקייט', music: 'מוזיקה', art: 'אמנות', graffiti: 'גרפיטי', indoors: 'בפנים', vehicle: 'כלי רכב', sport: 'ספורט', autumn: 'סתיו' };
const THEME_AS = { home: 'indoors', stage: 'music' };      // BeatLife themes that are not subjects here (only for a photo that is not in tags.json yet)
// a tag he typed on his phone that is one of the wall's own subjects (Street, sea...) joins it, instead of standing beside it
const tagOf = (t) => { const k = String(t).trim().toLowerCase(); return THEME_HE[k] ? [k, THEME_HE[k]] : [String(t), String(t)]; };
// content/photos/tags.json: what each photo really shows, looked at one by one (2026-12-27). Key: the gallery id, or the file name of a photo he published.
// g = subjects, instead of BeatLife's one theme per photo (that one was made for cutting videos); p = [place word, exact place] where the photo had none; y: 0 = the date is the day it was imported, so no year.
const RETAG = json('content/photos/tags.json', {}).photos || {};
const PLACE_HE = {}; for (const p of json('clips/gallery.json', [])) if (p.place && p.place.en) PLACE_HE[p.place.en] = p.place.he || p.place.en;
const PLACE_WORD = {}; for (const v of Object.values(PLACES)) if (v) PLACE_WORD[v[0]] = v[1] || v[0];
const retag = (key, o) => { const t = RETAG[key]; if (!t) return o; if (t.g) o.g = t.g.map(tagOf); if (!o.p && t.p) { o.p = [t.p[0], PLACE_WORD[t.p[0]] || t.p[0]]; o.l = t.p[1] ? [t.p[1], PLACE_HE[t.p[1]] || t.p[1]] : o.p; } if (t.y === 0) o.y = o.d = null; return o; };
const wallIds = new Set(json('clips/gallery.json', []).map((p) => p.id)); const sameAs = (file) => wallIds.has((RETAG[file] || {}).same);      // the very same picture is on the wall too: only the wall's one is shown (it has the real date)
const photos = [
  ...photosIn.filter((p) => exists(`content/photos/img/${p.file}`) && !sameAs(p.file)).map((p) => {
    const th = exists(`content/photos/img/thumb-${p.file}`) ? `thumb-${p.file}` : p.file;
    const place = p.loc ? cap(p.loc.split(',').pop()) : null;
    return retag(p.file, { u: `photos/img/${p.file}`, t: `photos/img/${th}`, ...imageSize(`content/photos/img/${th}`),
      ...(p.alt ? { a: p.alt } : {}), g: (p.tags || []).map(tagOf), p: placeOf(place), c: null, y: p.date ? +String(p.date).slice(0, 4) : null, r: typeof p.rating === 'number' ? p.rating : null,
      d: p.date ? String(p.date).slice(0, 16) : null, l: p.loc ? (() => { const s = p.loc.split(',').map((x) => cap(x.trim())).reverse().join(', '); return [s, s]; })() : null });
  }),
  ...json('clips/gallery.json', []).filter((p) => MEDIA || exists(`clips/p/${p.id}.jpg`)).map((p) => retag(p.id, {   // with another picture host the files are not in the repo
    u: `clips/p/${p.id}.jpg`, t: `clips/t/${p.id}.jpg`, w: p.w, h: p.h,
    g: [...(p.theme ? [tagOf(THEME_AS[p.theme] || p.theme)] : []), ...(p.tags || []).map((t) => [String(t), String(t)])],
    p: p.place ? placeOf(p.place.en, p.place.he) : null, r: typeof p.rating === 'number' ? p.rating : null,
    c: p.camera ? (/^dazz/i.test(p.camera) ? 'Dazz' : p.camera) : null, y: p.date ? +String(p.date).slice(0, 4) : null,
    d: p.taken ? String(p.taken).replace(' ', 'T').slice(0, 16) : p.date ? String(p.date).slice(0, 10) : null, l: p.place && p.place.en ? [p.place.en, p.place.he || p.place.en] : null,      // the box beside an opened photo: the exact place, the day, the time where the export has it
  })),
];

/* pages registry: his own pages served under chocho.lol/<slug>/ */
const ACCESS = ['public', 'link', 'password', 'claude'];
const pages = registry.map((p) => ({ access: 'link', ...p })).filter((p) => p.slug && ACCESS.includes(p.access));
const listed = (p) => (p.access === 'public' || p.listed === true);
/* what opens inside the site, in the viewer (vwOpen in app.js): VIEW[id] = { t: [en, he], src: the address in the frame, out: its own address outside, at: what the bar shows }.
   His pages, the apps (content/ai/ai.json "view", and a demo's "url") and the videos of the projects. An app with a copy in site/apps/<id>/ is served from here. */
const VIEW = {};
const viewOf = (id, t, url) => { const own = exists(`site/apps/${id}/index.html`); VIEW[id] = { t, ...(own ? { app: 1 } : {}), src: own ? u(id + '/') : url, out: own ? u(id + '/') : url, at: own ? 'chocho.lol/' + id : url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') }; return id; };
for (const p of pages) if (p.access !== 'claude' && !p.secret) VIEW[p.slug] = { t: [p.title_en || p.slug, p.title_he || p.title_en || p.slug], src: u(p.slug + '/'), at: 'chocho.lol/' + p.slug };
const pageRow = (p) => ({
  img: p.img ? light(`content/${p.img}`, u(p.img)) : null, ar: p.img ? ratio(`content/${p.img}`) : null,
  en: p.title_en || p.slug, he: p.title_he || p.title_en || p.slug, den: p.desc_en || '', dhe: p.desc_he || p.desc_en || '',
  ...(p.access === 'claude' ? { url: p.url, ext: 1 } : { x: p.slug }),
});

const ratio = (f) => { if (!exists(f)) return null; const s = imageSize(f); return +(s.h / s.w).toFixed(3); };   // height / width of a row's picture: the home page lays the pictures out before they load
const moreImgs = (img) => { if (!img) return []; const base = img.replace(/\.[^.]+$/, ''); const out = []; for (let i = 1; i <= 9; i++) if (exists(`content/ai/img/${base}-${i}.jpg`)) out.push(light(`content/ai/img/${base}-${i}.jpg`, u(`ai/img/${base}-${i}.jpg`))); return out; };
const built = [
  ...ai.map((a) => ({
    imgs: moreImgs(a.img),
    en: a.title, he: a.title_he || a.title, den: a.desc || '', dhe: a.desc_he || a.desc || '',
    ...(a.group ? { g: a.group } : {}),      // "group": the rows of a group stand together after the others, under its own heading (content/ai/groups.json)
    img: a.img ? light(`content/ai/img/${a.img}`, u(`ai/img/${a.img}`)) : null, ar: a.img ? ratio(`content/ai/img/${a.img}`) : null,
    ...(a.view ? { x: viewOf(a.view, [a.title, a.title_he || a.title], a.url) } : { url: a.internal ? u(a.url) : a.url, ext: a.internal ? 0 : 1 }),
  })),
  ...pages.filter((p) => p.section === 'built' && listed(p)).map(pageRow),
];
const adam = pages.filter((p) => p.section === 'adam' && listed(p)).map(pageRow);

/* demos: private things shown as a short video made with sample data (content/demos/<slug>/demo.json + demo.mp4 + poster.jpg)
   the same files with .en before the ending (demo.en.mp4, poster.en.jpg, peek-1.en.jpg) are the take with an English screen: English visitors get it, "t_en" = the moment of a step in it */
const EN = (f) => f.replace(/(\.\w+)$/, '.en$1');
const demos = (exists('content/demos') ? fs.readdirSync('content/demos') : [])
  .filter((d) => exists(`content/demos/${d}/demo.json`) && exists(`content/demos/${d}/demo.mp4`))
  .map((d) => ({ dir: d, ...json(`content/demos/${d}/demo.json`, {}) })).map((d) => ({ ...d, slug: d.slug || d.dir }))
  .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
for (const d of demos) {
  const row = { en: d.title_en, he: d.title_he || d.title_en, den: d.line_en || '', dhe: d.line_he || d.line_en || '',
    img: exists(`content/demos/${d.dir}/poster.jpg`) ? light(`content/demos/${d.dir}/poster.jpg`, u(`demos/${d.slug}/poster.jpg`)) : null, url: u(`${d.slug}/`), ext: 0, art: d.slug,
    ar: ratio(`content/demos/${d.dir}/poster.jpg`), imgs: [1, 2, 3, 4].filter((i) => exists(`content/demos/${d.dir}/peek-${i}.jpg`)).map((i) => light(`content/demos/${d.dir}/peek-${i}.jpg`, u(`demos/${d.slug}/peek-${i}.jpg`))) };
  if (exists(`content/demos/${d.dir}/demo.en.mp4`)) { row.img_en = EN(row.img); row.imgs_en = row.imgs.map(EN); }
  const at = d.replaces ? built.findIndex((r) => r.en === d.replaces) : -1;      // "replaces": the title of a row in ai.json that this demo takes over
  if (at >= 0) { if (!row.den) { row.den = built[at].den; row.dhe = built[at].dhe; } built[at] = row; } else built.push(row);
}

for (const d of demos.filter((d) => d.place)) { const at = built.findIndex((r) => r.art === d.slug); built.splice(d.place - 1, 0, ...built.splice(at, 1)); }      // "place": 2 = second in Things
built.push(...built.splice(0).sort((a, b) => (a.g ? 1 : 0) - (b.g ? 1 : 0)));      // a group's rows go last, in their own order (the sort keeps the order inside)
const groups = json('content/ai/groups.json', null);

const ytOf = (md) => (md.match(/\{\{yt\s+([\w-]+)\}\}/) || [])[1];
const artlistMd = pagesMd.find((p) => p.slug === 'artlist');
const projects = [
  ...projectsMd.map((p) => ({ ar: ratio(`content/projects/img/${p.slug}.jpg`), img: exists(`content/projects/img/${p.slug}.jpg`) ? light(`content/projects/img/${p.slug}.jpg`, u(`projects/img/${p.slug}.jpg`)) : null,   // the hover peek: a frame of the project's video
    en: p.title, he: p.titleHe || p.title, den: p.short, dhe: p.shortHe || p.short, date: p.date, url: ytOf(p.body) ? `https://www.youtube.com/watch?v=${ytOf(p.body)}` : null, yt: ytOf(p.body) })),
  ...(artlistMd ? [{ ar: ratio('content/projects/img/artlist.jpg'), img: exists('content/projects/img/artlist.jpg') ? light('content/projects/img/artlist.jpg', u('projects/img/artlist.jpg')) : null, en: artlistMd.title, he: artlistMd.titleHe || artlistMd.title, den: artlistMd.short, dhe: artlistMd.shortHe || artlistMd.short, date: artlistMd.date, url: u('artlist/'), ext: 0, art: 'artlist' }] : []),
].filter((p) => p.url).sort((a, b) => (b.date || 0) - (a.date || 0))
  .map(({ date, yt, ...p }) => {
    const row = { ...p, y: date ? date.getUTCFullYear() : null }; if (!yt) return row;
    VIEW['yt-' + yt] = { t: [p.en, p.he], src: `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&playsinline=1&rel=0`, out: p.url, film: 1 }; return { ...row, x: 'yt-' + yt };
  });

/* about: plain paragraphs are the text, the mailto is the mail, the row of links is the links */
function parseAbout(md) {
  const out = { text: [], mail: null, links: [] };
  for (const raw of (md || '').split(/\n\s*\n/)) {
    const p = raw.replace(/<div[^>]*>\s*<\/div>/g, '').trim();
    if (!p) continue;
    const links = [...p.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)];
    const mail = links.find((l) => l[2].startsWith('mailto:'));
    if (mail) { out.mail = mail[2].slice(7); continue; }
    if (links.length > 1) { out.links = links.map((l) => [l[1], l[2]]); continue; }
    out.text.push(p.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' '));
  }
  return out;
}
const aboutMd = pagesMd.find((p) => p.slug === 'about');
const aEn = parseAbout(aboutMd?.body), aHe = parseAbout(aboutMd?.bodyHe || aboutMd?.body);
const about = {
  en: aEn.text, he: aHe.text.length ? aHe.text : aEn.text, mail: aEn.mail || aHe.mail,
  links: aEn.links.map((l, i) => [l[0], (aHe.links[i] || l)[0], l[1]]),
};

/* articles (long text pages that open as a sheet): the Artlist page */
const yt = (md) => md.replace(/\{\{yt\s+([\w-]+)\}\}/g,
  (_, id) => `<div class="yt"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="video" loading="lazy" allowfullscreen></iframe></div>`);
const articles = {};
if (artlistMd) {
  articles.artlist = {
    en: artlistMd.title, he: artlistMd.titleHe || artlistMd.title, back: 'projects',
    html: marked.parse(yt(artlistMd.body)), htmlHe: artlistMd.bodyHe ? marked.parse(yt(artlistMd.bodyHe)) : null,
  };
}

for (const d of demos) {
  articles[d.slug] = { en: d.title_en, he: d.title_he || d.title_en, back: 'built',
    demo: { src: u(`demos/${d.slug}/demo.mp4`), ...(exists(`content/demos/${d.dir}/demo.en.mp4`) ? { src_en: u(`demos/${d.slug}/demo.en.mp4`), poster_en: u(`demos/${d.slug}/poster.en.jpg`) } : {}), poster: exists(`content/demos/${d.dir}/poster.jpg`) ? u(`demos/${d.slug}/poster.jpg`) : '', w: d.w || 1280, h: d.h || 800, steps: d.steps || [],
      en: d.line_en || '', he: d.line_he || d.line_en || '', url: d.url || '', x: d.url ? viewOf(d.slug, [d.title_en, d.title_he || d.title_en], d.url) : '', cta: d.cta || '', icon: d.cta_icon === 'kook' ? u('brand/kook-chef.webp') : '' } };
}

const DATA = {
  prefix: PREFIX, audio: AUDIO || PREFIX, media: MEDIA || PREFIX, hd: json('content/site.json', {}).clips_hd ? 1 : 0, mid: json('content/site.json', {}).photos_mid ? 1 : 0, produced: json('content/beats/produced.json', null), beats: tracks, ph: shortPhotos(photos), built, groups, adam, projects, about, articles, me: exists('site/me/me.jpg') ? { photo: u('me/me.jpg'), home: u('me/home.webp'), city: u('me/city.jpg') } : null, anime: json('content/home.json', {}).anime || [], opening: json('content/site.json', {}).opening || [],
  x: VIEW,
};
const LINE = json('site/logo/chocho-line.json', { w: 100, h: 50, sw: 3, p: [[0, 25], [100, 25]] });
// the CHO block sits inside the logo button: it must not be a second keyboard stop or a second label
const CHO = exists('site/logo/cho-block-animated.svg') ? read('site/logo/cho-block-animated.svg').replace(/<svg([^>]*?)\s+role="img"\s+aria-label="[^"]*"\s+tabindex="0"/, '<svg$1 aria-hidden="true" focusable="false"') : '';

/* ---------- the data: one file (data.js) that all the pages share, so it is fetched once. The photos of the wall are written short: ph.list holds
   [id, width, height, subject, place, camera, year, rating], where subject / place / camera are numbers into ph.g / ph.p / ph.c. app.js opens them again. ---------- */
function shortPhotos(list) {
  const g = [], p = [], c = [], key = (arr, v) => { if (v == null) return -1; const s = JSON.stringify(v); let i = arr.findIndex((x) => JSON.stringify(x) === s); if (i < 0) i = arr.push(v) - 1; return i; };
  const own = list.filter((x) => !x.u.startsWith('clips/')), wall = list.filter((x) => x.u.startsWith('clips/'));
  return { own, g, p, c, list: wall.map((x) => [x.u.slice(8, -4), x.w, x.h, x.g.map((v) => key(g, v)), key(p, x.p), key(c, x.c), x.y, x.r, x.d || 0, key(p, x.l)]) };
}

/* ---------- the shell, written at every route ---------- */
const ROUTES = ['', 'player', 'music', 'built', 'adam', 'photos', 'projects', 'about', ...Object.keys(articles)];
const TITLES = { player: 'Player', music: 'Beats', built: 'Things', adam: 'Adam', photos: 'Photos', projects: 'Music & sound', about: 'About' };
const template = read('site/template.html');
const inline = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
// what a shared link shows: title, line, picture. The address is absolute, on the site's own domain (CNAME) and under the path prefix.
const HOST = 'https://' + (exists('CNAME') ? read('CNAME').trim() : 'chocho.lol');
const abs = (p) => (/^https?:/.test(p) ? p : HOST + p);
const og = ({ title, desc, img, route }) => [['og:type', 'website'], ['og:site_name', 'Chocho'], ['og:title', title], ['og:description', desc], ['og:url', HOST + u(route ? route + '/' : '')], ['og:image', abs(img)], ...(img.includes('/share/') || img.startsWith('share/') ? [['og:image:width', '1200'], ['og:image:height', '630']] : [])].filter((x) => x[1]).map(([k, v]) => `<meta property="${k}" content="${esc(v)}">`).concat('<meta name="twitter:card" content="summary_large_image">').join('\n');
const SITE_DESC = json('content/site.json', {}).description || '', ME_IMG = exists('site/me/me.jpg') ? u('me/me.jpg') : '';
const demoOf = Object.fromEntries(demos.map((d) => [d.slug, d]));
const rowImg = (list, f) => ((list.find(f) || {}).img || '').replace(/\.webp$/, '.jpg');
// the cards a link shows (site/share, 1200 x 630): one for every beat, by its id, and one for every page, _<page>.jpg
const card = (name) => (exists(`site/share/${name}.jpg`) ? u(`share/${encodeURIComponent(name)}.jpg`) : '');
function share(r) { const s = shareOf(r), own = card('_' + (r || 'home')); return own ? { ...s, img: own } : s; }
function shareOf(r) {
  if (demoOf[r]) return { desc: demoOf[r].line_en || SITE_DESC, img: articles[r].demo.poster_en || articles[r].demo.poster || ME_IMG };
  if (r === 'about' || r === '') return { desc: about.en[0] || SITE_DESC, img: ME_IMG };
  if (r === 'photos') { const b = photos.filter((p) => MEDIA && /^clips/.test(p.u) && p.w > p.h).sort((a, z) => (z.r || 0) - (a.r || 0))[0]; return { desc: SITE_DESC, img: b ? MEDIA + b.u : ME_IMG }; }
  if (r === 'artlist') return { desc: artlistMd?.short || SITE_DESC, img: rowImg(projects, (p) => p.art === 'artlist') || ME_IMG };
  if (r === 'projects') return { desc: SITE_DESC, img: rowImg(projects, (p) => p.img) || ME_IMG };
  if (r === 'built') return { desc: SITE_DESC, img: rowImg(built, (p) => p.art === 'beatlife') || ME_IMG };
  return { desc: SITE_DESC, img: ME_IMG };
}
const DATA_JS = `window.D=${inline(DATA)};window.LINE=${inline(LINE)};`;
const stamp = crypto.createHash('sha1').update(read('site/app.js') + read('site/style.css') + DATA_JS).digest('hex').slice(0, 8);
write('data.js', DATA_JS);
const D_ME_PRELOAD = exists('site/me/home.webp') ? `<link rel="preload" as="image" href="${u('me/home.webp')}" fetchpriority="high">` : '';
const page = (r, title, s, at = r) => write(at ? `${at}/index.html` : 'index.html', template
    .replaceAll('{{PREFIX}}', PREFIX).replaceAll('{{V}}', stamp).replace('{{ROBOTS}}', NOINDEX ? '<meta name="robots" content="noindex, nofollow">' : '')
    .replace('{{OG}}', () => (r === '' && D_ME_PRELOAD ? D_ME_PRELOAD + '\n' : '') + og({ title, route: at.split('/').map(encodeURIComponent).join('/'), ...s }))
    .replace('{{TITLE}}', esc(title)).replace('{{ROUTE}}', r)
    .replace('{{DESC}}', () => esc(s.desc))
    .replace('/*CHO*/', () => CHO));
for (const r of ROUTES) page(r, r ? `${articles[r]?.en || TITLES[r]} - Chocho` : 'Chocho', share(r));
// every beat has its own address, /player/<id>/: the same player, with the name and the card of that beat for whoever gets the link
for (const t of tracks) page('player', `${t.t} - Chocho`, { ...share('player'), img: card(t.id) || share('player').img }, `player/${t.id}`);
write('404.html', template
  .replaceAll('{{PREFIX}}', PREFIX).replaceAll('{{V}}', stamp).replace('{{ROBOTS}}', NOINDEX ? '<meta name="robots" content="noindex, nofollow">' : '').replace('{{OG}}', '').replace('{{TITLE}}', 'Chocho').replace('{{ROUTE}}', '').replace('{{DESC}}', '')
  .replace('/*CHO*/', () => CHO));

/* ---------- old addresses keep working ---------- */
const redirect = (to) => `<!doctype html><meta charset="utf-8"><title>Chocho</title><meta name="robots" content="noindex"><link rel="canonical" href="${to}"><meta http-equiv="refresh" content="0;url=${to}"><script>location.replace(${JSON.stringify(to)}+location.hash)</script>`;
write('ai/index.html', redirect(u('built/')));
write('clips/index.html', redirect(u('player/')));
write('garden/index.html', redirect(u('')));
write('notes/index.html', redirect(u('')));
for (const t of new Set(photosIn.flatMap((p) => p.tags || []))) write(`photos/tag/${String(t).toLowerCase()}/index.html`, redirect(u('photos/')));
if (exists('content/ai/img')) fs.cpSync('content/ai/img', path.join(OUT, 'ai/img'), { recursive: true });
if (exists('site/tools/nyc-calculator.html')) write('ai/nyc-calculator/index.html', read('site/tools/nyc-calculator.html'));
if (exists('site/publish.html')) write('publish/index.html', read('site/publish.html').replaceAll('{{PREFIX}}', PREFIX));

/* ---------- his pages under chocho.lol/<slug>/ ---------- */
// password pages: the page is encrypted here and opened in the browser with the password.
// Passwords never live in the repo: give them at build time as PAGE_PASSWORDS='{"slug":"password"}'.
const PASSWORDS = (() => { try { return JSON.parse(process.env.PAGE_PASSWORDS || '{}'); } catch { return {}; } })();
function locked(html, password, title) {
  const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12);
  const key = crypto.pbkdf2Sync(password, salt, 200000, 32, 'sha256');
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([c.update(html, 'utf8'), c.final(), c.getAuthTag()]);
  const b = (x) => x.toString('base64');
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title>
<style>html{color-scheme:light dark}body{margin:0;min-height:100vh;display:grid;place-items:center;background:Canvas;font:17px system-ui}form{display:flex;gap:8px}input{font:inherit;padding:10px 14px;border-radius:10px;border:1px solid GrayText;background:none;color:inherit;width:min(260px,70vw)}input.no{border-color:#d33}</style></head>
<body><form><input type="password" autofocus autocomplete="current-password" aria-label="Password"></form>
<script>const S="${b(salt)}",I="${b(iv)}",D="${b(data)}",d=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
document.forms[0].onsubmit=async e=>{e.preventDefault();const i=document.querySelector('input');try{
const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(i.value),'PBKDF2',false,['deriveKey']);
const a=await crypto.subtle.deriveKey({name:'PBKDF2',salt:d(S),iterations:200000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['decrypt']);
const p=await crypto.subtle.decrypt({name:'AES-GCM',iv:d(I)},a,d(D));document.open();document.write(new TextDecoder().decode(p));document.close()}catch(_){i.classList.add('no');i.select()}}</script></body></html>`;
}
const noindex = (html) => html.replace(/<head([^>]*)>/i, '<head$1><meta name="robots" content="noindex">');
for (const p of pages) {
  if (ROUTES.includes(p.slug) || ['ai', 'clips', 'covers', 'fonts', 'publish', 'photos', 'artlist', 'garden', 'notes'].includes(p.slug)) { console.warn('page slug is taken, skipped:', p.slug); continue; }
  if (p.access === 'claude') { if (p.url) write(`${p.slug}/index.html`, redirect(p.url)); continue; }
  if (!p.file || !exists(p.file)) { console.warn('page file missing, skipped:', p.slug); continue; }
  const html = read(p.file).replaceAll('{{MEDIA}}', process.env.X_MEDIA || MEDIA || PREFIX).replace(/(["'(])\/fonts\//g, `$1${PREFIX}fonts/`).replace('<!--SITE-->', () => `<a class="tosite" href="${PREFIX}" aria-label="chocho.lol" hidden><svg viewBox="-16 -16 ${LINE.w + 32} ${LINE.h + 32}" aria-hidden="true"><path d="M${LINE.p.map((q) => q.map((n) => Math.round(n)).join(' ')).join('L')}" fill="none" stroke="currentColor" stroke-width="${LINE.sw * 1.15}" stroke-linecap="round" stroke-linejoin="round"/></svg></a><script>if(self===top)document.querySelector('.tosite').hidden=false</script>`)
    .replace('</head>', () => (p.access === 'public' ? og({ title: p.title_en || p.slug, desc: p.desc_en || '', img: p.img ? u(p.img) : ME_IMG, route: p.slug }) + '\n' : '') + '</head>');   // his pages load the site's fonts from /fonts/: follow the path prefix
  if (p.access === 'password') {
    if (!PASSWORDS[p.slug]) { console.warn('no password given for', p.slug, '- not built'); continue; }
    write(`${p.slug}/index.html`, locked(html, PASSWORDS[p.slug], p.title_en || p.slug));
  } else write(`${p.slug}/index.html`, p.access === 'public' ? html : noindex(html));
}

/* ---------- static assets + media ---------- */
fs.cpSync('site/fonts', path.join(OUT, 'fonts'), { recursive: true });
if (exists('site/brand')) fs.cpSync('site/brand', path.join(OUT, 'brand'), { recursive: true });
if (exists('site/apps')) fs.cpSync('site/apps', OUT, { recursive: true, filter: (src) => !/\.DS_Store$/.test(src) });
if (exists('site/share')) fs.cpSync('site/share', path.join(OUT, 'share'), { recursive: true });
if (exists('site/me')) fs.cpSync('site/me', path.join(OUT, 'me'), { recursive: true });
if (exists('site/dd')) fs.cpSync('site/dd', path.join(OUT, 'dd'), { recursive: true });   // the beats' drawings
for (const f of ['style.css', 'app.js', 'publish.css', 'favicon.svg']) if (exists(`site/${f}`)) fs.copyFileSync(`site/${f}`, path.join(OUT, f));
if (exists('covers')) fs.cpSync('covers', path.join(OUT, 'covers'), { recursive: true });
if (exists('content/photos/img')) fs.cpSync('content/photos/img', path.join(OUT, 'photos/img'), { recursive: true });
if (exists('content/projects/img')) fs.cpSync('content/projects/img', path.join(OUT, 'projects/img'), { recursive: true });
for (const d of demos) for (const f of ['demo.mp4', 'poster.jpg', 'peek-1.jpg', 'peek-2.jpg', 'peek-3.jpg', 'peek-4.jpg'].flatMap((f) => [f, f.replace('.jpg', '.webp')]).flatMap((f) => [f, EN(f)])) if (exists(`content/demos/${d.dir}/${f}`)) { fs.mkdirSync(path.join(OUT, 'demos', d.slug), { recursive: true }); fs.copyFileSync(`content/demos/${d.dir}/${f}`, path.join(OUT, 'demos', d.slug, f)); }
if (exists('clips')) fs.cpSync('clips', path.join(OUT, 'clips'), { recursive: true, filter: (src) => !(MEDIA && /clips\/(p|t|m|a|h|x)(\/|$)/.test(src.replace(/\\/g, '/'))) });
for (const f of fs.readdirSync('.')) {
  if (/\.(mp3|m4a|png|jpe?g|webp)$/i.test(f) && !(AUDIO && /\.(mp3|m4a)$/i.test(f))) fs.copyFileSync(f, path.join(OUT, f));
}
if (exists('CNAME')) fs.copyFileSync('CNAME', path.join(OUT, 'CNAME'));

console.log(`built ok: ${demos.length} demos, ${tracks.length} beats (${tracks.filter((t) => t.v).length} with clips), ${photos.length} photos, ${built.length} built, ${adam.length} adam, ${projects.length} projects, ${pages.length} pages`);
