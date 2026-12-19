// reno — app shell: state, panels, product sheet, budget, rules, renovation plan.
import { Stage, ThumbStudio } from './scene.js';
import { ALL, INSTANCES, SURFACES, byId, ROOM_LABEL, zoneOf } from './placements.js';
import { evaluate, summarize, wouldBreak } from './rules.js';
import { VIEWS } from './apartment.js';
import { CONCEPTS, BRIEF, STORES_NOTE, TOUR } from './concepts.js';
import { runIntro } from './intro.js';
import { initRender } from './render.js';
import { icon, drawIcons } from './icons.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// a value that may be Latin, a number or Hebrew keeps its own direction inside a Hebrew line
const bdi = s => `<bdi dir="${/[\u0590-\u05FF]/.test(s) ? 'rtl' : 'ltr'}">${esc(s)}</bdi>`;
// every amount is set left to right, wherever it lands: the isolates travel with the string into text and HTML alike
const LRI = '⁦', PDI = '⁩';
const money = n => `${LRI}₪${Math.round(n).toLocaleString('en-US')}${PDI}`;
const signed = n => `${LRI}${n > 0 ? '+' : n < 0 ? '−' : ''}₪${Math.round(Math.abs(n)).toLocaleString('en-US')}${PDI}`;
const plain = s => String(s).replace(/[⁦⁩]/g, '');
const count = (n, one, many) => (n === 1 ? one : `${n} ${many}`);
const KEY = 'reno73.v1', OLD_KEY = 'heder73.v2';
const ZONES = ['living', 'kitchen', 'dining', 'balcony'];
const STATUS = ['טרם הוזמן', 'אושר', 'הוזמן', 'הגיע'];
const TIMES = { morning: 'בוקר', noon: 'צהריים', sunset: 'שקיעה', night: 'לילה' };
const TABS = { tour: 'סיור', items: 'מוצרים', budget: 'תקציב', reno: 'שיפוץ' };
const phone = () => innerWidth <= 900;

// a link someone sent for approval carries the design and the item in its address
const b64 = { en: o => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), de: s => JSON.parse(atob(s.replace(/-/g, '+').replace(/_/g, '/'))) };
const SHARED = (() => { const m = /[#&]s=([\w-]+)/.exec(location.hash); if (!m) return null; try { const o = b64.de(m[1]); return o && typeof o === 'object' ? o : null; } catch { return null; } })();
const FRESH = /[?&]fresh\b/.test(location.search);                    // a first visit, replayed: the opening flow shows and nothing is saved
const NOSAVE = FRESH || /[?&]nosave\b/.test(location.search) || !!SHARED;   // a clean session, or someone else's design: the saved one is left alone

const state = {
  tab: 'tour', sel: {}, concept: 'retro', budget: 62000, stores: null, status: {}, labor: {},
  feed: [], selected: null, zone: 'all', sheetFilter: 'all', touring: false, tour: { i: 0, paused: false },
};
let catalog = [], bySlot = {}, byPid = {}, stage, thumbs, rules = [], renders = null;
const history = [];   // what the design was before each change, newest last; lives for the session

// ── data ─────────────────────────────────────────────────────────────────────
async function loadCatalog() {
  const [data, he] = await Promise.all([
    fetch('data/catalog.json').then(r => { if (!r.ok) throw new Error('catalog ' + r.status); return r.json(); }),
    fetch('data/he.json').then(r => (r.ok ? r.json() : {})).catch(() => ({})),
  ]);
  catalog = data.products; state.seen = data.seen;
  for (const p of catalog) {
    const h = he[p.id]; if (h) { p.title = h.t || null; p.color_he = h.c || null; p.material_he = h.m || null; }
    (bySlot[p.slot] ||= []).push(p); byPid[p.id] = p;
  }
  for (const k in bySlot) bySlot[k].sort((a, b) => (a.price ?? 9e9) - (b.price ?? 9e9));
  state.allStores = [...new Set(catalog.filter(p => p.store && p.price != null).map(p => p.store))].sort();
  state.stores ||= new Set(state.allStores);
}
const prodOf = id => byPid[state.sel[id]] || null;
const selProducts = () => Object.fromEntries(ALL.map(d => [d.id, prodOf(d.id)]));
const short = n => { const s = String(n).split(/[,،]| - /)[0].trim(); return s.length > 34 ? s.slice(0, 32) + '…' : s; };
const title = p => (p ? p.title || short(p.name) : '');
const codeOf = def => `${zoneOf(def).slice(0, 2).toUpperCase()}-${String(ALL.indexOf(def) + 1).padStart(2, '0')}`;

function qty(def, p) {
  if (!p) return { n: 0, unit: '' };
  if (def.kind === 'paint') {
    const area = stage.apt.paintAreas[def.id.replace('paint_', '')] || 0, litres = (area * 2) / 11, can = p.can_l || 5;
    return { n: Math.max(1, Math.ceil(litres / can)), unit: `פחי ${can} ל׳`, area, litres };
  }
  if (def.id === 'backsplash') { const area = stage.apt.kitchen.tileArea * 1.1; return { n: area, unit: 'מ״ר', area }; }
  if (def.id === 'curtain') return { n: p.per_window || 2, unit: 'יח׳' };
  return { n: def.count || 1, unit: 'יח׳' };
}
const cost = (def, p) => (!p || p.price == null || def.fixed ? 0 : p.price * qty(def, p).n);
const total = () => ALL.reduce((s, d) => s + cost(d, prodOf(d.id)), 0);
const laborTotal = () => Object.values(state.labor).reduce((s, v) => s + (Number(v) || 0), 0);
const priceText = (d, p) => (d.fixed ? 'קיים' : p?.price == null ? 'מחיר בטלפון' : money(cost(d, p)));

function pickFor(def, concept) {
  const explicit = byPid[concept.picks?.[def.id]]; if (explicit) return explicit;
  const all = bySlot[def.slot] || []; if (!all.length) return null;
  if (def.kind === 'paint') {
    const lum = p => { const h = p.color_hex || '#fff'; return parseInt(h.slice(1, 3), 16) * 0.3 + parseInt(h.slice(3, 5), 16) * 0.59 + parseInt(h.slice(5, 7), 16) * 0.11; };
    const sorted = [...all].sort((a, b) => lum(b) - lum(a));
    return def.id === 'paint_main' ? sorted[0] : (all.find(p => p.style === concept.style && lum(p) < 150) || sorted[sorted.length - 1]);
  }
  const styled = all.filter(p => p.style === concept.style && p.price != null);
  const pool = styled.length ? styled : all.filter(p => p.price != null);
  return pool[Math.floor((pool.length - 1) / 2)] || all[0];
}
const conceptPick = (def, c) => (def.fixed ? (bySlot[def.slot] || [])[0] : pickFor(def, c));

function save() {
  const o = { sel: state.sel, concept: state.concept, budget: state.budget, stores: [...state.stores], status: state.status, labor: state.labor, feed: state.feed.slice(0, 30) };
  if (!NOSAVE) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} }
  return o;
}
function restore() {
  if (NOSAVE) return false;
  let o = null; try { o = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(OLD_KEY) || 'null'); } catch {}
  o = window.claude?.hot?.data?.sel ? window.claude.hot.data : o;
  if (!o) return false;
  Object.assign(state, { concept: o.concept || state.concept, budget: o.budget || state.budget, status: o.status || {}, labor: o.labor || {}, feed: o.feed || [] });
  if (o.stores) state.stores = new Set(o.stores.filter(s => state.allStores.includes(s)));
  state.sel = {}; for (const d of ALL) if (byPid[o.sel?.[d.id]]) state.sel[d.id] = o.sel[d.id];
  return Object.keys(state.sel).length > 5;
}

// ── applying choices ─────────────────────────────────────────────────────────
const surfacesFirst = (a, b) => (a.kind ? 0 : 1) - (b.kind ? 0 : 1);
function show(def, p, opt = {}) {
  if (!p) return;
  if (def.kind === 'paint') stage.setPaint(def.id, p.color_hex, opt.animate !== false);
  else if (def.kind === 'finish') stage.setFinish(def.id, p, opt.animate !== false);
  else stage.setProduct(def.id, p, opt);
}
function pushFeed(e) { const entry = { ...e, t: Date.now() }; state.feed.unshift(entry); state.feed = state.feed.slice(0, 40); return entry; }

// one history for every kind of change: a swap, a fit to the budget, a new direction, a batch of orders
function snap(label, feed) {
  history.push({ label, feed, sel: { ...state.sel }, status: { ...state.status }, concept: state.concept });
  if (history.length > 40) history.shift();
  renderUndo();
}
function undo() {
  const h = history.pop(); if (!h) return;
  const back = ALL.filter(d => h.sel[d.id] !== state.sel[d.id]).sort(surfacesFirst);
  const newDirection = h.concept !== state.concept;
  state.sel = h.sel; state.status = h.status; state.concept = h.concept;
  back.forEach((d, i) => show(d, byPid[h.sel[d.id]], { delay: i * 40 }));
  if (newDirection) stage.setFloorWord(CONCEPTS.find(c => c.id === h.concept)?.name || '');
  if (h.feed) h.feed.undone = true;
  toast(`בוטל: ${h.label}`);
  refresh(); save(); renderUndo();
}
function renderUndo() {
  const b = $('#undoBtn'), h = history[history.length - 1];
  b.hidden = !h; if (h) { b.setAttribute('aria-label', `בטלו: ${h.label}`); b.title = `בטלו: ${h.label}`; }
}

function choose(id, pid, { log = true, animate = true } = {}) {
  const def = byId[id], p = byPid[pid], prev = prodOf(id); if (!def || !p || prev?.id === pid) return;
  const before = cost(def, prev);
  if (log) snap(`${def.label}: ${title(p)}`, null);
  state.sel[id] = pid; show(def, p, { animate });
  const delta = cost(def, p) - before;
  if (log) {
    history[history.length - 1].feed = pushFeed({ kind: 'swap', id, from: prev?.id, to: pid, delta });
    toast(`${def.label}: ${title(p)}${delta ? ' · ' + signed(delta) : ''}`, { undo: true });
  }
  if (state.status[id] > 0) state.status[id] = 0;
  refresh(); save();
}
function applyConcept(cid, { animate = true, log = true } = {}) {
  const c = CONCEPTS.find(x => x.id === cid); if (!c) return;
  const before = total();
  if (log) snap(`מעבר לכיוון ״${c.name}״`, null);
  state.concept = cid;
  const order = [...ALL].sort(surfacesFirst);
  order.forEach((def, i) => { const p = conceptPick(def, c); if (!p) return; state.sel[def.id] = p.id; show(def, p, { animate, delay: animate ? 120 + i * 55 : 0 }); });
  state.status = {};
  stage.setFloorWord(c.name);
  if (log) {
    history[history.length - 1].feed = pushFeed({ kind: 'concept', concept: cid, delta: total() - before });
    toast(`״${c.name}״: כל הדירה התחלפה.`, { undo: true });
  }
  if (animate) setTimeout(refresh, 120 + order.length * 55 + 700);
  refresh(); save();
}

// swaps the costliest savings first until the design fits, staying inside the direction's own style for as long as that is enough
function fitBudget() {
  const start = total(), before = { sel: { ...state.sel }, status: { ...state.status }, concept: state.concept }, changes = [], done = [];
  for (let guard = 0; guard < 40 && total() > state.budget; guard++) {
    const sel = selProducts(); let best = null, bestOther = null;
    for (const def of ALL) {
      if (def.fixed) continue; const cur = prodOf(def.id); if (!cur) continue;
      for (const alt of bySlot[def.slot] || []) {
        if (alt.price == null || !state.stores.has(alt.store)) continue;
        const saving = cost(def, cur) - cost(def, alt); if (saving <= 40) continue;
        if (wouldBreak(sel, def.id, alt).length) continue;
        const score = saving / (1 + done.filter(d => d === def.id).length), cand = { def, alt, cur, score, saving };
        if (alt.style === cur.style) { if (!best || score > best.score) best = cand; } else if (!bestOther || score > bestOther.score) bestOther = cand;
      }
    }
    const pickd = best || bestOther; if (!pickd) break;
    state.sel[pickd.def.id] = pickd.alt.id; show(pickd.def, pickd.alt, { delay: changes.length * 140 }); done.push(pickd.def.id);
    const first = changes.find(c => c.id === pickd.def.id);
    if (first) first.to = pickd.alt.id; else changes.push({ id: pickd.def.id, from: pickd.cur.id, to: pickd.alt.id, other: !best });
    if (first && !best) first.other = true;
  }
  const saved = start - total(), n = changes.length;
  if (n) {
    history.push({ label: 'התאמה לתקציב', ...before, feed: pushFeed({ kind: 'fit', n, delta: -saved, changes }) }); renderUndo();
    const other = changes.filter(c => c.other).length;
    toast(`${count(n, 'החלפה אחת', 'החלפות')}, ${money(saved)} פחות. חוקי העיצוב נשמרו${other === 1 ? ', אחת מהן בסגנון אחר' : other ? `, ${other} מהן בסגנון אחר` : ''}.`, { undo: true });
  } else toast(total() <= state.budget ? 'אתם כבר בתוך התקציב.' : 'לא מצאתי חלופה זולה יותר שעומדת בחוקים ובחנויות שבחרתם.');
  setTimeout(refresh, n * 140 + 500); refresh(); save();
}

// ── thumbnails ───────────────────────────────────────────────────────────────
const thumbQueue = []; let thumbBusy = false;
function thumb(def, p, cls = '') {
  if (!p) return `<span class="th ${cls}"></span>`;
  if (def.kind === 'paint' || p.slot === 'kitchen_front' || p.slot === 'handle')
    return `<span class="th sw ${cls}" style="--c:${esc(p.color_hex)}"></span>`;
  if (p.slot === 'backsplash_tile') return `<span class="th sw tile ${cls}" style="--c:${esc(p.color_hex)}"></span>`;
  const cached = thumbs.cache.get(p.id);
  return `<span class="th ${cls}"><img alt="" ${cached ? `src="${cached}"` : `data-thumb="${esc(p.id)}" data-def="${esc(def.id)}"`}></span>`;
}
function fillThumbs(root) {
  const imgs = $$('img[data-thumb]', root);
  if (root.id === 'sheet' || root.id === 'modal') thumbQueue.unshift(...imgs); else thumbQueue.push(...imgs);
  if (!thumbBusy) pumpThumbs();
}
function pumpThumbs() {
  const img = thumbQueue.shift(); if (!img) { thumbBusy = false; return; }
  thumbBusy = true;
  if (img.isConnected) {
    const p = byPid[img.dataset.thumb], def = byId[img.dataset.def];
    const url = thumbs.shoot(p, { ...(def?.opts || {}), ...(def?.id === 'curtain' ? { width: 2.2, height: 2.3 } : {}) });
    if (url) { img.src = url; img.removeAttribute('data-thumb'); }
  }
  setTimeout(pumpThumbs, 12);
}

// ── rendering ────────────────────────────────────────────────────────────────
// a panel is redrawn whole; the keyboard stays on the control it was on, or on the panel if that control is gone
const FOCUS_KEYS = ['pick', 'choose', 'act', 'status', 'store', 'zone', 'sfilter', 'concept', 'ref', 'gotoZone', 'labor', 'bulk', 'render', 'tour'];
const kebab = k => k.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
function focusKey(el) {
  if (el.id) return '#' + CSS.escape(el.id);
  const parts = FOCUS_KEYS.filter(k => el.dataset[k] != null).map(k => `[data-${kebab(k)}="${CSS.escape(el.dataset[k])}"]`);
  return parts.length ? parts.join('') : null;
}
function redraw(root, draw) {
  const a = document.activeElement, inside = a && a !== root && root.contains(a), key = inside ? focusKey(a) : null;
  draw();
  if (!inside) return;
  const next = (key && root.querySelector(key)) || root.querySelector('[data-fallback]') || root;
  next.focus({ preventScroll: true });
}

let refreshT = 0;
function refresh() { cancelAnimationFrame(refreshT); refreshT = requestAnimationFrame(() => { rules = evaluate(selProducts()); renderTotals(); renderRulesChip(); renderPanel(); if (state.selected) renderSheet(); }); }

let shownTotal = 0, totalAnim = 0;
function renderTotals() {
  const t = total(), from = shownTotal, t0 = performance.now(); cancelAnimationFrame(totalAnim);
  const step = now => { const k = stage.reduceMotion ? 1 : Math.min(1, (now - t0) / 520), e = 1 - Math.pow(1 - k, 3); shownTotal = from + (t - from) * e; $('#totalNum').textContent = money(shownTotal); if (k < 1) totalAnim = requestAnimationFrame(step); };
  totalAnim = requestAnimationFrame(step);
  const over = t - state.budget;
  $('#totalOf').textContent = over > 0 ? `${money(over)} מעל התקציב` : `נשארו ${money(-over)} מתוך ${money(state.budget)}`;
  $('#totalFab').classList.toggle('over', over > 0);
  $('#totalFab').setAttribute('aria-label', `סה״כ ${plain(money(t))}, ${over > 0 ? plain(money(over)) + ' מעל התקציב' : 'בתוך התקציב'}. לתקציב`);
  $('#totalBar').style.setProperty('--v', Math.min(1, t / state.budget).toFixed(3));
}
function renderRulesChip() {
  const s = summarize(rules), chip = $('#rulesChip'), level = s.fail ? 'fail' : s.warn ? 'warn' : 'ok';
  const long = s.fail ? count(s.fail, 'חוק אחד נשבר', 'חוקים נשברו') : s.warn ? `חוקים · ${count(s.warn, 'הערה אחת', 'הערות')}` : 'חוקי עיצוב';
  chip.dataset.level = level;
  $('.lvl', chip).innerHTML = icon(level, 14);
  $('.t', chip).innerHTML = `${s.ok}/${s.total}<span class="long"> ${long}</span>`;
  chip.setAttribute('aria-label', `חוקי עיצוב: ${s.ok} מתוך ${s.total} תקינים${s.warn ? ', ' + count(s.warn, 'הערה אחת', 'הערות') : ''}${s.fail ? ', ' + count(s.fail, 'אחד נשבר', 'נשברו') : ''}`);
}

function conceptTotal(c) { return ALL.reduce((s, d) => s + cost(d, d.fixed ? null : pickFor(d, c)), 0); }
const pressed = on => `aria-pressed="${on ? 'true' : 'false'}"`;

const panels = {
  tour() {
    const shots = renders?.forConcept(state.concept) || [];
    return `
      <h2 class="ptitle">מה הבית הזה<br>יכול להיות</h2>
      <p class="lead">כל כיוון מורכב ממוצרים שנמכרים היום בארץ. בחרו כיוון, ואז לחצו על כל דבר בחלל כדי להחליף אותו.</p>
      <div class="concepts">${CONCEPTS.map(c => `
        <button class="concept ${state.concept === c.id ? 'on' : ''}" data-concept="${c.id}" ${pressed(state.concept === c.id)}>
          <span class="pal">${c.palette.map(h => `<i style="background:${h}"></i>`).join('')}</span>
          <span class="c-body"><b>${esc(c.name)}</b><small>${esc(c.tagline)}</small></span>
          <span class="c-price">${money(conceptTotal(c))}</span>
        </button>`).join('')}
      </div>
      <button class="cta" data-act="tour">${icon(state.touring ? 'stop' : 'play')}${state.touring ? 'עצרו את הסיור' : 'סיור מודרך בדירה'}</button>
      ${shots.length ? `<div class="rule"></div>
      <h3 class="sec"><span>רינדור פוטוריאליסטי</span></h3>
      <div class="refs wide">${shots.map(s => `<button data-render="${s.i}"><img loading="lazy" decoding="async" src="${esc(s.r.thumb || s.r.src)}" alt="רינדור, ${esc(VIEWS[s.r.view]?.name || '')}"><span>${esc(VIEWS[s.r.view]?.name || '')}</span></button>`).join('')}</div>` : ''}
      <div class="rule"></div>
      <h3 class="sec"><span>השראה</span><span>הלוח שהעליתם</span></h3>
      <div class="refs">${['living', 'kitchen', 'dining'].map(k => `<button data-ref="${k}"><img loading="lazy" decoding="async" src="img/ref-${k}.jpg" alt="תמונת השראה, ${esc(VIEWS[k].name)}"><span>${esc(VIEWS[k].name)}</span></button>`).join('')}</div>
      <p class="fine">הכיוון ״בורדו רטרו״ נבנה מהתמונות האלה: הפלטה, החומרים והצורות תורגמו למוצרים אמיתיים.</p>`;
  },
  items() {
    const groups = ZONES.filter(z => state.zone === 'all' || state.zone === z).map(z => {
      const defs = ALL.filter(d => zoneOf(d) === z);
      const sum = defs.reduce((s, d) => s + cost(d, prodOf(d.id)), 0);
      return `<h3 class="sec grp-h"><span>${ROOM_LABEL[z]}</span><span>${money(sum)}</span></h3>` + defs.map(d => itemRow(d)).join('');
    }).join('');
    return `
      <h2 class="ptitle">מה יש בחלל</h2>
      <p class="lead">${ALL.filter(d => !d.fixed).length} פריטים, כולם ניתנים להחלפה.</p>
      <div class="chips" role="group" aria-label="סינון לפי חלל">${[['all', 'הכל'], ...ZONES.map(z => [z, ROOM_LABEL[z]])].map(([k, l]) => `<button class="fchip ${state.zone === k ? 'on' : ''}" data-zone="${k}" ${pressed(state.zone === k)}>${l}</button>`).join('')}</div>
      <div class="list">${groups}</div>`;
  },
  budget() {
    const t = total(), byZone = ZONES.map(z => [z, ALL.filter(d => zoneOf(d) === z).reduce((s, d) => s + cost(d, prodOf(d.id)), 0)]);
    const byStore = {}; for (const d of ALL) { const p = prodOf(d.id); if (p && !d.fixed) byStore[p.store] = (byStore[p.store] || 0) + cost(d, p); }
    const over = t - state.budget, lab = laborTotal();
    return `
      <h2 class="vh">תקציב</h2>
      <div class="balance ${over > 0 ? 'over' : ''}">
        <b>${money(t)}</b>
        <span>${over > 0 ? `${money(over)} מעל התקציב` : `${money(-over)} מתחת לתקציב`}${lab ? ` · עם עבודה ${money(t + lab)}` : ''}</span>
        <small>סה״כ מוצרים וחומרים. מחירים נקראו מאתרי החנויות ב־${esc(state.seenLabel)}.</small>
      </div>
      <label class="slider"><span>התקציב שלכם <b id="budgetOut">${money(state.budget)}</b></span>
        <input type="range" id="budget" min="20000" max="140000" step="1000" value="${state.budget}" aria-valuetext="${esc(plain(money(state.budget)))}"></label>
      <button class="cta ${over > 0 ? '' : 'ghost'}" data-act="fit">התאימו לתקציב בלי לשבור חוקים</button>
      <div class="rule"></div>
      <h3 class="sec"><span>לפי חלל</span></h3>
      <div class="bars">${byZone.map(([z, v]) => `<button class="barrow" data-goto-zone="${z}"><span>${ROOM_LABEL[z]}</span><i><em style="--v:${t ? (v / t).toFixed(3) : 0}"></em></i><b>${money(v)}</b>${icon('next', 14)}</button>`).join('')}</div>
      <h3 class="sec"><span>לפי חנות</span><span>סמנו איפה אתם קונים</span></h3>
      <div class="stores">${state.allStores.map(s => `<label class="store ${state.stores.has(s) ? 'on' : ''}"><input type="checkbox" data-store="${esc(s)}" ${state.stores.has(s) ? 'checked' : ''}>${bdi(s)}<b>${money(byStore[s] || 0)}</b></label>`).join('')}</div>
      <p class="fine">${esc(STORES_NOTE)}</p>
      <div class="rule"></div>
      <h3 class="sec"><span>פעילות</span></h3>
      <div class="feed">${state.feed.length ? state.feed.slice(0, 14).map(feedRow).join('') : '<p class="empty">כל החלפה שתעשו תופיע כאן, עם ההשפעה שלה על התקציב.</p>'}</div>`;
  },
  reno() {
    const paints = SURFACES.filter(d => d.kind === 'paint').map(d => ({ d, p: prodOf(d.id), q: qty(d, prodOf(d.id)) }));
    const tile = prodOf('backsplash'), tq = qty(byId.backsplash, tile);
    const lights = INSTANCES.filter(d => /pendant|lamp/.test(d.slot));
    const orders = INSTANCES.filter(d => !d.fixed);
    const stat = id => state.status[id] || 0;
    const done = orders.filter(d => stat(d.id) === 3).length, moving = orders.filter(d => stat(d.id) > 0).length;
    const groups = {}; for (const d of orders) { const p = prodOf(d.id); if (p) (groups[p.store] ||= []).push(d); }
    const s = summarize(rules);
    return `
      <h2 class="ptitle">תכנית השיפוץ</h2>
      <p class="lead">נגזרת מהבחירות שלכם ומתעדכנת בכל החלפה. כמויות מחושבות משטחי הקירות בתשריט.</p>
      <ol class="phases">
        <li class="${s.fail ? 'bad' : ''}"><h3>1 · נעילת התכנון</h3><p>${s.fail ? `${count(s.fail, 'חוק עיצוב אחד נשבר', 'חוקי עיצוב נשברו')}. כדאי לפתור לפני שמזמינים.` : `${s.ok} מתוך ${s.total} חוקי עיצוב תקינים${s.warn ? `, ${count(s.warn, 'הערה אחת', 'הערות')} לשיקולכם` : ''}.`}</p><button class="link" data-act="rules">לרשימת החוקים</button></li>
        <li><h3>2 · צבע</h3>
          ${paints.map(({ d, p, q }) => p ? `<button class="mrow" data-pick="${d.id}">${thumb(d, p, 'sm')}<span><b>${esc(d.label)}</b><small>${bdi(title(p))} · ${q.area.toFixed(0)} מ״ר, שתי שכבות</small></span><em>${q.n} ${q.unit}<br>${money(cost(d, p))}</em></button>` : '').join('')}
        </li>
        <li><h3>3 · חיפוי מטבח ודלפק</h3>
          ${tile ? `<button class="mrow" data-pick="backsplash">${thumb(byId.backsplash, tile, 'sm')}<span><b>${bdi(title(tile))}</b><small>${tq.area.toFixed(1)} מ״ר כולל 10% פחת</small></span><em>${priceText(byId.backsplash, tile)}</em></button>` : ''}
          ${['kitchen_upper', 'kitchen_lower', 'handle'].map(id => { const d = byId[id], p = prodOf(id); return p ? `<button class="mrow" data-pick="${id}">${thumb(d, p, 'sm')}<span><b>${esc(d.label)}</b><small>${bdi(title(p))} · ${d.count} יח׳</small></span><em>${money(cost(d, p))}</em></button>` : ''; }).join('')}
        </li>
        <li><h3>4 · חשמל ותאורה</h3><p>${lights.reduce((n, d) => n + (d.count || 1), 0)} גופי תאורה, מתוכם ${lights.filter(d => d.hang).reduce((n, d) => n + (d.count || 1), 0)} נקודות תקרה. מעל שולחן האוכל: 80 ס״מ מהמשטח.</p></li>
        <li><h3>5 · הזמנות <span>${moving}/${orders.length} בתנועה · ${done} הגיעו</span></h3>
          ${Object.entries(groups).map(([store, defs]) => `
            <div class="sec ord-h"><h4>${bdi(store)} · ${count(defs.length, 'פריט אחד', 'פריטים')} · ${money(defs.reduce((a, d) => a + cost(d, prodOf(d.id)), 0))}</h4>${defs.some(d => stat(d.id) < 2) ? `<button class="link" data-bulk="${esc(store)}">סמנו הכל כהוזמן</button>` : ''}</div>
            ${defs.map(d => { const p = prodOf(d.id); return `<div class="ord"><button class="ord-name" data-pick="${d.id}">${esc(d.label)}<small>${bdi(title(p))} · <bdi dir="ltr">${codeOf(d)}</bdi></small></button><a href="${esc(p.url)}" target="_blank" rel="noopener" aria-label="${esc(d.label)}: לעמוד המוצר ב־${esc(store)}">לחנות</a><button class="st s${stat(d.id)}" data-status="${d.id}" aria-label="${esc(d.label)}: ${STATUS[stat(d.id)]}. לחצו לעדכון">${STATUS[stat(d.id)]}</button></div>`; }).join('')}`).join('')}
        </li>
        <li><h3>6 · עבודה</h3><p>לא כלולה במחירים. הוסיפו הצעות מחיר כדי לראות תמונה מלאה:</p>
          <div class="labor">${[['paint', 'צבעי'], ['tile', 'רצף'], ['elec', 'חשמלאי'], ['carp', 'נגר / הרכבות']].map(([k, l]) => `<label for="lab-${k}"><span>${l}</span><input id="lab-${k}" inputmode="numeric" autocomplete="off" data-labor="${k}" placeholder="₪" value="${esc(state.labor[k] ?? '')}"></label>`).join('')}</div>
          <p class="sum"><span>מוצרים, חומרים ועבודה</span><b id="grand">${money(total() + laborTotal())}</b></p>
        </li>
      </ol>
      <button class="cta" data-act="copy">העתיקו רשימת קניות</button>
      <details class="more"><summary class="cta ghost">צריכים פריט בהתאמה אישית?</summary>
        <p class="fine">נגרות בהתאמה, ריפוד מחדש או ליווי של מעצבת: מכאן נעביר את המידות, הצבעים וההדמיה לבעל מקצוע. החיבור הזה עדיין לא פעיל בדמו.</p></details>`;
  },
};

function itemRow(d) {
  const p = prodOf(d.id); if (!p) return '';
  const q = qty(d, p), bad = rules.filter(r => r.level !== 'ok' && r.involves.includes(d.id));
  const off = !d.fixed && p.store && !state.stores.has(p.store);
  return `<button class="row ${state.selected === d.id ? 'on' : ''}" data-pick="${d.id}">
    ${thumb(d, p)}
    <span class="r-main"><b>${esc(d.label)}${q.n > 1 && q.unit === 'יח׳' ? ` <i>×${q.n}</i>` : ''}</b><small>${bdi(title(p))}</small><small class="st-line">${d.fixed ? 'קיים · נשאר בבית' : bdi(p.store)}${bad.length ? ` · <u class="${bad.some(b => b.level === 'fail') ? 'fail' : 'warn'}">${esc(bad[0].title)}</u>` : ''}${off ? ' · <u class="warn">חנות לא מסומנת</u>' : ''}</small></span>
    <span class="r-price">${d.fixed ? '<span class="vh">לא נספר בתקציב</span>' : p.price == null ? '<small>מחיר בטלפון</small>' : money(cost(d, p))}</span></button>`;
}
function ago(t) { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'עכשיו' : m < 60 ? `לפני ${m} דק׳` : m < 1440 ? `לפני ${Math.round(m / 60)} שע׳` : `לפני ${Math.round(m / 1440)} ימים`; }
function feedRow(e) {
  let who = '', what = '', av = '';
  const pair = (a, b) => `${a ? bdi(title(a)) + ' ' + icon('to', 12) + ' ' : ''}${bdi(title(b))}`;
  if (e.kind === 'swap') { const d = byId[e.id], a = byPid[e.from], b = byPid[e.to]; if (!d || !b) return ''; av = thumb(d, b, 'sm'); who = `החלפתם ${esc(d.label)}`; what = `<small>${pair(a, b)}</small>`; }
  if (e.kind === 'concept') { const c = CONCEPTS.find(x => x.id === e.concept); av = `<span class="th sm pal2">${(c?.palette || []).slice(0, 3).map(h => `<i style="background:${h}"></i>`).join('')}</span>`; who = `עברתם לכיוון ״${esc(c?.name)}״`; what = `<small>${ALL.filter(d => !d.fixed).length} פריטים הוחלפו יחד</small>`; }
  if (e.kind === 'fit') {
    av = `<span class="th sm glyph">${icon('fit')}</span>`; who = 'reno התאים לתקציב';
    const rows = (e.changes || []).map(c => { const d = byId[c.id], a = byPid[c.from], b = byPid[c.to]; return d && b ? `<li>${esc(d.label)}: ${pair(a, b)}</li>` : ''; }).join('');
    what = rows ? `<details><summary>${count(e.n, 'החלפה אחת', 'החלפות')}, בלי לשבור חוקי עיצוב</summary><ul>${rows}</ul></details>` : `<small>${count(e.n, 'החלפה אחת', 'החלפות')}, בלי לשבור חוקי עיצוב</small>`;
  }
  if (e.kind === 'request') { const d = byId[e.id]; av = `<span class="th sm glyph">${icon('send')}</span>`; who = `שלחתם את ${esc(d?.label)} לאישור`; what = '<small>קישור לפריט בתוך הדירה</small>'; }
  const cls = e.delta > 0 ? 'up' : e.delta < 0 ? 'down' : '';
  return `<div class="fd ${e.undone ? 'undone' : ''}">${av}<span class="fd-main"><b>${who}</b>${what}<small class="when">${ago(e.t)}${e.undone ? ' · בוטל' : ''}</small></span><span class="amt ${cls}">${e.delta ? signed(e.delta) : ''}</span></div>`;
}

function renderPanel() {
  const el = $('#panel'), y = el.scrollTop;
  redraw(el, () => { el.innerHTML = `<div class="panel-in">${panels[state.tab]()}</div>`; });
  el.dataset.tab = state.tab; el.setAttribute('aria-label', TABS[state.tab]); el.scrollTop = y;
  fillThumbs(el);
}
function setTab(tab) {
  state.tab = tab; $('#panel').scrollTop = 0; document.body.dataset.tab = tab;
  $$('#nav [data-tab]').forEach(b => { const on = b.dataset.tab === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  movePill(); renderPanel();
}
function movePill() {
  const on = $('#nav button.on'), bg = $('#nav .pill-bg'); if (!on) return;
  bg.style.width = on.offsetWidth + 'px'; bg.style.height = on.offsetHeight + 'px';
  bg.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`;
}

// the bottom sheet on a phone rests at three heights: only its tabs, about a third of the screen, or nearly all of it
const DETENTS = ['peek', 'half', 'full'];
function setDetent(d, animate = true) {
  document.body.dataset.sheet = d;
  $('#deckGrab').setAttribute('aria-label', d === 'full' ? 'הקטינו את הפאנל' : 'הגדילו את הפאנל');
  syncInert(); applyInsets(animate);
}
function stepDetent(up) { const i = DETENTS.indexOf(document.body.dataset.sheet || 'half'); setDetent(DETENTS[Math.max(0, Math.min(2, i + (up ? 1 : -1)))]); }
// a handle answers a tap and a short drag: up for more, down for less
function grabber(el, onTap, onDrag) {
  let y0 = null;
  el.addEventListener('pointerdown', e => { y0 = e.clientY; el.setPointerCapture?.(e.pointerId); });
  el.addEventListener('pointerup', e => { if (y0 == null) return; const dy = e.clientY - y0; y0 = null; if (Math.abs(dy) > 24) { el.dataset.dragged = '1'; onDrag(dy < 0); } });
  el.addEventListener('click', () => { if (el.dataset.dragged) { delete el.dataset.dragged; return; } onTap(); });
}
// while a dialog or the opening flow is up, everything behind it is out of reach; a closed bottom sheet is out of the tab order
function syncInert() {
  const blocked = !$('#modal').hidden || !!$('#intro');
  for (const s of ['.top', '#deck', '#sheet', '#dock', '#floaters', '#stage', '#hint']) $(s).inert = blocked;
  $('#panel').inert = phone() && document.body.dataset.sheet === 'peek';
}

// ── product sheet ────────────────────────────────────────────────────────────
function dims(p) {
  const d = p.dims_cm; if (!d) return null;
  const parts = [d.w, d.d, d.h].filter(v => v != null); if (!parts.length) return null;
  return parts.map(v => Math.round(v)).join(' × ') + ' ס״מ';
}
const LEVEL_WORD = { ok: 'תקין', warn: 'הערה', fail: 'נשבר' };
const note = (r, tag = 'div', attrs = '') => `<${tag} class="note ${r.level}" ${attrs}><i class="lvl">${icon(r.level, 14)}</i><span><b><span class="vh">${LEVEL_WORD[r.level]}: </span>${esc(r.title)}</b>${esc(r.text)}</span>${tag === 'button' ? `<span class="go">${icon('next', 14)}</span>` : ''}</${tag}>`;

function renderSheet() {
  const el = $('#sheet'), def = byId[state.selected]; if (!def) { el.hidden = true; return; }
  const cur = prodOf(def.id), sel = selProducts(), q = qty(def, cur);
  const all = bySlot[def.slot] || [];
  const mine = rules.filter(r => r.involves.includes(def.id)), bad = mine.filter(r => r.level !== 'ok'), fine = mine.filter(r => r.level === 'ok');
  // an alternative fixes a note when, with it in the room, that rule comes out right
  const fixes = new Map();
  if (bad.length && !def.fixed) for (const p of all) { if (p.id === cur.id) continue; const after = evaluate({ ...sel, [def.id]: p }); const f = bad.filter(r => after.find(x => x.id === r.id)?.level === 'ok'); if (f.length) fixes.set(p.id, f); }
  if (state.sheetFilter === 'fixes' && !fixes.size) state.sheetFilter = 'all';
  const filt = { all: () => true, fixes: p => fixes.has(p.id), cheaper: p => cost(def, p) < cost(def, cur), style: p => p.style === cur.style, stores: p => state.stores.has(p.store) }[state.sheetFilter];
  const alts = def.fixed ? [] : all.filter(p => p.id !== cur.id && filt(p));
  const filters = [['all', 'הכל'], ...(fixes.size ? [['fixes', 'פותר את ההערה']] : []), ['cheaper', 'זול יותר'], ['style', 'אותו סגנון'], ['stores', 'החנויות שלי']];
  const spec = [
    ['מידות', dims(cur)], ['צבע', cur.color_he || cur.color_name], ['חומר', cur.material_he || (cur.material || '').split(/[;(]/)[0].trim().slice(0, 64)], ['קוד', cur.code && cur.code !== 'None' ? cur.code : null],
    ['כמות', def.kind === 'paint' ? `${q.n} ${q.unit} · ${q.area.toFixed(0)} מ״ר` : def.id === 'backsplash' ? `${q.area.toFixed(1)} מ״ר` : q.n > 1 ? `${q.n} ${q.unit}` : null],
    ['חנות', def.fixed ? 'קיים בבית' : cur.store], ['הערה', cur.notes_he],
  ].filter(([, v]) => v);
  const asked = SHARED && SHARED.i === def.id;
  el.hidden = false; el.setAttribute('aria-label', `${def.label}: ${title(cur)}`);
  redraw(el, () => { el.innerHTML = `
    <div class="sheet-in">
      <button class="grab" data-act="detent" aria-label="${document.body.dataset.psheet === 'full' ? 'הקטינו את דף הפריט' : 'הגדילו את דף הפריט'}"><i></i></button>
      <div class="sh-top"><h2>${esc(def.label)}</h2><span>${codeOf(def)}</span><button class="x" data-act="close" aria-label="סגירה">${icon('close', 14)}</button></div>
      ${asked ? `<div class="sh-ask"><p>נשלח אליכם לאישור</p><div><button class="btn primary" data-act="reply-yes">נראה לי</button><button class="btn ghost" data-act="reply-note">יש לי הערה</button><button class="link" data-act="leave-shared">לעיצוב שלי</button></div></div>` : ''}
      <div class="sh-hero">${thumb(def, cur, 'xl')}
        <div class="sh-title"><h3>${bdi(title(cur))}</h3>
          <div class="sh-price">${def.fixed ? '<b>נשאר</b>' : cur.price == null ? '<b class="tel">מחיר בטלפון</b><small>לא נכלל בסכום</small>' : `<b>${money(cost(def, cur))}</b>${q.n !== 1 ? `<small>${money(cur.price)} ל${def.id === 'backsplash' ? 'מ״ר' : def.kind === 'paint' ? 'פח' : 'יח׳'}</small>` : ''}`}
            ${def.fixed || !cur.url ? '' : `<a class="link" href="${esc(cur.url)}" target="_blank" rel="noopener">${cur.slot === 'paint' ? 'לעמוד הגוון באתר טמבור' : 'לעמוד המוצר ב־' + bdi(cur.store)}${icon('out', 12)}</a>`}</div></div>
      </div>
      ${bad.length ? `<div class="notes">${bad.map(r => note(r)).join('')}</div>` : ''}
      ${def.fixed ? '<p class="fine">הפריט הזה כבר אצלכם. הוא נכנס להדמיה כדי שהפרופורציות יהיו נכונות, ולא נספר בתקציב.</p>' : `
      <div class="sec sh-alt-h"><h3 tabindex="-1" data-fallback>חלופות אמיתיות (${alts.length})</h3>
        <span class="chips mini" role="group" aria-label="סינון חלופות">${filters.map(([k, l]) => `<button class="fchip ${state.sheetFilter === k ? 'on' : ''}" data-sfilter="${k}" ${pressed(state.sheetFilter === k)}>${l}</button>`).join('')}</span></div>
      <div class="alts">${alts.length ? alts.map(p => {
        const delta = cost(def, p) - cost(def, cur), br = wouldBreak(sel, def.id, p), fx = fixes.get(p.id);
        return `<button class="alt" data-choose="${esc(p.id)}">${thumb(def, p)}
          <span class="r-main"><b>${bdi(title(p))}</b><small>${bdi(p.store)}${dims(p) ? ' · ' + bdi(dims(p)) : ''}</small>${br.length ? `<small class="brk">${esc(br[0].title)}: ייפגע</small>` : fx ? `<small class="fixes">פותר: ${esc(fx[0].title)}</small>` : ''}</span>
          <span class="r-price"><b>${p.price == null ? '<span class="vh">מחיר בטלפון</span>' : money(cost(def, p))}</b><small class="${delta > 0 ? 'up' : delta < 0 ? 'down' : ''}">${p.price == null ? 'מחיר בטלפון' : delta ? signed(delta) : 'אותו מחיר'}</small></span></button>`;
      }).join('') : '<p class="empty">אין חלופות בסינון הזה. נסו ״הכל״.</p>'}</div>`}
      <div class="sh-rest">
        <table class="spec">${spec.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${bdi(v)}</td></tr>`).join('')}</table>
        ${fine.length ? `<details class="ok-rules"><summary><i class="lvl">${icon('ok', 14)}</i>${count(fine.length, 'חוק עיצוב אחד תקין', 'חוקי עיצוב תקינים')}<u>פירוט</u></summary><div class="notes">${fine.map(r => note(r)).join('')}</div></details>` : ''}
        ${def.fixed ? '' : `<div class="sh-actions"><button class="btn ghost" data-act="request">${icon('send')}שלחו לאישור</button></div>
        <p class="fine verified">${cur.verified ? `המחיר נקרא מעמוד המוצר ב־${esc(state.seenLabel)}.` : 'המחיר לא אומת מול עמוד המוצר.'} ${cur.color_estimated ? 'הגוון בהדמיה מוערך לפי שם הצבע.' : ''} הצורה בהדמיה היא ייצוג של המוצר במידות שלו.</p>`}
      </div>
    </div>`; });
  // on a phone the sheet first shows only as far as the alternatives
  const rest = $('.sh-rest', el); el.style.setProperty('--peek-h', Math.min(Math.round(innerHeight * 0.62), (rest?.offsetTop || 330) + 4) + 'px');
  fillThumbs(el);
}

// tell the stage which part of the screen is covered, so the room stays centred in what is left
function applyInsets(animate = true) {
  const open = !!state.selected;
  if (!phone()) return stage.setInsets(open ? $('#sheet').offsetWidth + 16 : 0, $('#panel').offsetWidth + 16, animate, 0);
  let covered;
  if (open) { const sh = $('#sheet'); covered = (document.body.dataset.psheet === 'full' ? sh.offsetHeight : parseFloat(sh.style.getPropertyValue('--peek-h')) || 330) + 10; }
  else {
    const d = document.body.dataset.sheet || 'half', dockH = innerHeight - $('#dock').getBoundingClientRect().top, navH = 60;
    covered = dockH + navH + (d === 'peek' ? 0 : d === 'full' ? innerHeight : innerHeight * 0.38);
  }
  // the room sits a little low in the free space on a phone, which leaves head-room for the floor lettering
  stage.setInsets(0, 0, animate, Math.max(0, Math.min(covered, innerHeight * 0.62) - (open ? 0 : innerHeight * 0.1)));
}

let byKeyboard = false;
function select(id, { focus = true } = {}) {
  const had = state.selected, wasInSheet = $('#sheet').contains(document.activeElement);
  state.selected = id; stage.select(id); state.sheetFilter = 'all';
  if (id && id !== had) document.body.dataset.psheet = 'peek';
  if (id && focus) stage.focus(id);
  renderSheet(); $$('#panel .row').forEach(r => r.classList.toggle('on', r.dataset.pick === id));
  document.body.classList.toggle('has-sheet', !!id);
  applyInsets();
  if (id && byKeyboard) $('#sheet').focus({ preventScroll: true });
  if (!id && had && wasInSheet) ($(`#panel [data-pick="${had}"]`) || $('#panel')).focus({ preventScroll: true });
}

// ── modals, toasts ───────────────────────────────────────────────────────────
let modalFrom = null;
function modal(html, cls = '') {
  const m = $('#modal'), card = $('#modalCard');
  if (m.hidden) modalFrom = document.activeElement;
  card.className = 'modal-card ' + cls; card.innerHTML = `<button class="x" data-close aria-label="סגירה">${icon('close', 14)}</button>${html}`;
  m.hidden = false; syncInert(); fillThumbs(m); card.querySelector('.x').focus({ preventScroll: true });
  card.setAttribute('aria-label', card.querySelector('h2')?.innerText.replace(/\s+/g, ' ').trim() || '');
}
function closeModal() { $('#modal').hidden = true; syncInert(); if (modalFrom?.isConnected) modalFrom.focus({ preventScroll: true }); modalFrom = null; }
function toast(text, opt = {}) {
  if (typeof opt === 'number') opt = { ms: opt };
  const box = $('#toasts'), t = document.createElement('div'), s = document.createElement('span'); t.className = 'toast'; s.textContent = text; t.append(s);
  let ms = opt.ms || 3600;
  if (opt.undo) { const b = document.createElement('button'); b.textContent = 'בטלו'; b.addEventListener('click', () => { t.remove(); undo(); }); t.append(b); ms = Math.max(ms, 6500); }
  while (box.children.length > 1) box.firstElementChild.remove();
  box.append(t); requestAnimationFrame(() => t.classList.add('in')); setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 300); }, ms);
}

function rulesModal() {
  const s = summarize(rules), order = { fail: 0, warn: 1, ok: 2 };
  modal(`<h2 class="ptitle">${s.fail ? 'יש מה לתקן' : s.warn ? (s.warn === 1 ? 'עובד, עם הערה אחת' : `עובד, עם ${s.warn} הערות`) : 'הכל במקום'}</h2>
    <p class="lead">הדמיה יפה שאי אפשר לחיות בה לא שווה כלום. כל פריט נמדד מול המידות האמיתיות של הדירה: מעברים, מרחקים ופרופורציות.</p>
    <div class="notes">${[...rules].sort((a, b) => order[a.level] - order[b.level]).map(r => note(r, 'button', `data-pick="${r.involves[0]}" data-close`)).join('')}</div>
    <p class="fine">החוקים נבדקים מחדש בכל החלפה. הספים הם כללי אצבע מקובלים בעיצוב פנים. בגרסה המלאה הם יוחלפו במאגר ידע שנבנה יחד עם מעצבת.</p>`, 'wide');
}
function briefModal() {
  modal(`<h2 class="ptitle">מה ביקשתם,<br>ואיפה זה כאן</h2>
    <p class="lead">מתוך ההקלטה, 1:39 דק׳</p>
    <div class="brief">${BRIEF.map(b => `<div class="bq"><blockquote>״${esc(b.quote)}״</blockquote><p>${esc(b.answer)}</p>${b.act ? `<button class="link" data-brief="${b.act}" data-close>${esc(b.cta)}</button>` : ''}</div>`).join('')}</div>`, 'wide');
}
function compareModal(key) {
  const v = VIEWS[key]; if (!v?.before) return;
  let live = ''; try { live = $('#gl').toDataURL('image/jpeg', 0.9); } catch {}
  const r = renders?.forView(key);
  modal(`<h2 class="ptitle">${esc(v.name)}</h2>
    <div class="cmp ${r ? 'four' : ''}"><figure><img src="${v.before}" alt="החלל כפי שצולם"><figcaption>לפני: הצילום שלכם</figcaption></figure>
    <figure><img src="${v.ref}" alt="תמונת ההשראה"><figcaption>ההשראה שהעליתם</figcaption></figure>
    <figure><img src="${live}" alt="ההדמיה מאותה זווית"><figcaption>ההדמיה שלכם כרגע. כל פריט בה נמכר בחנות</figcaption></figure>
    ${r ? `<figure><img src="${esc(r.src)}" alt="רינדור פוטוריאליסטי מאותה זווית"><figcaption>אותה זווית, ברינדור פוטוריאליסטי</figcaption></figure>` : ''}</div>`, 'full');
}
function shoppingText() {
  const lines = [`reno · דירה 73 · רשימת קניות (${state.seenLabel})`, ''];
  for (const z of ZONES) {
    lines.push(`— ${ROOM_LABEL[z]} —`);
    for (const d of ALL.filter(x => zoneOf(x) === z && !x.fixed)) { const p = prodOf(d.id); if (!p) continue; const q = qty(d, p); lines.push(`${codeOf(d)} · ${d.label}: ${p.name} | ${p.store} | ${q.unit === 'יח׳' ? '×' + q.n : (Number.isInteger(q.n) ? q.n : q.n.toFixed(1)) + ' ' + q.unit} | ${p.price == null ? 'מחיר בטלפון' : money(cost(d, p))} | ${p.url}`); }
    lines.push('');
  }
  lines.push(`סה״כ: ${money(total())}`); return plain(lines.join('\n'));
}
const copyBox = text => modal(`<h2 class="ptitle">העתיקו מכאן</h2><label class="vh" for="copyBox">הטקסט להעתקה</label><textarea class="copybox" id="copyBox" readonly>${esc(text)}</textarea>`, 'wide');
async function copy(text, okMsg) { try { await navigator.clipboard.writeText(text); toast(okMsg); return true; } catch { copyBox(text); return false; } }
// hands a message to the phone's own share sheet where there is one, otherwise to the clipboard; true only if it really went out
async function sendOut(text, url, okMsg) {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share(url ? { text, url } : { text }); return true; } catch (err) { if (err?.name === 'AbortError') return false; }
  }
  return copy(url ? `${text}\n${url}` : text, okMsg);
}
function shareLink(id) {
  const c = CONCEPTS.find(x => x.id === state.concept) || CONCEPTS[0], s = {};
  for (const d of ALL) { if (d.fixed) continue; const base = conceptPick(d, c); if (state.sel[d.id] && state.sel[d.id] !== base?.id) s[d.id] = state.sel[d.id]; }
  return `${location.origin}${location.pathname}#s=${b64.en({ c: c.id, i: id, s })}`;
}
async function requestApproval() {
  const d = byId[state.selected], p = prodOf(d.id);
  const ok = await sendOut(`מה דעתך? ${d.label}: ${title(p)}, ${plain(priceText(d, p))}`, shareLink(d.id), 'הקישור הועתק. מי שיפתח אותו יראה את הפריט בתוך הדירה.');
  if (ok) { pushFeed({ kind: 'request', id: d.id, delta: 0 }); save(); if (state.tab === 'budget') renderPanel(); }
}
function replyShared(yes) {
  const d = byId[state.selected], p = prodOf(d.id);
  sendOut(yes ? `נראה לי: ${d.label}, ${title(p)}.` : `יש לי הערה על ${d.label} (${title(p)}): `, null, 'התשובה הועתקה. הדביקו אותה בהודעה חוזרת.');
}

// ── guided tour ──────────────────────────────────────────────────────────────
let tourT = 0, hintT = 0;
function startTour() {
  state.touring = true; state.tour = { i: 0, paused: false }; select(null); document.body.classList.add('touring');
  if (phone()) setDetent('peek');
  tourStep(); renderPanel();
}
function tourStep() {
  clearTimeout(tourT); if (!state.touring) return;
  const { i, paused } = state.tour, s = TOUR[i];
  if (s.time) setTime(s.time); stage.flyTo(s.view); tourHint();
  if (!paused) tourT = setTimeout(() => { if (i + 1 >= TOUR.length) return stopTour(); state.tour.i++; tourStep(); }, 6200);
}
function tourHint() {
  const { i, paused } = state.tour, h = $('#hint'); clearTimeout(hintT);
  redraw(h, () => { h.innerHTML = `<span class="h-text" aria-live="polite">${esc(TOUR[i].text)}</span>
    <span class="h-ctl"><button data-tour="prev" aria-label="התחנה הקודמת" ${i ? '' : 'disabled'}>${icon('prev')}</button><button data-tour="pause" aria-label="${paused ? 'המשיכו בסיור' : 'עצרו כאן'}">${icon(paused ? 'play' : 'pause')}</button><button data-tour="next" aria-label="${i + 1 < TOUR.length ? 'התחנה הבאה' : 'סיום הסיור'}">${icon('next')}</button><i>${i + 1}/${TOUR.length}</i></span>`; });
  h.className = 'hint pop'; h.hidden = false;
}
function stopTour() { if (!state.touring) return; state.touring = false; clearTimeout(tourT); document.body.classList.remove('touring'); $('#hint').hidden = true; if (phone()) setDetent('half'); renderPanel(); }
// a passing line of guidance, such as how to move when walking starts
function hint(text, ms = 5200) { if (state.touring) return; const h = $('#hint'); h.textContent = text; h.className = 'hint plain pop'; h.hidden = false; clearTimeout(hintT); hintT = setTimeout(() => { if (!state.touring) h.hidden = true; }, ms); }

// ── dock ─────────────────────────────────────────────────────────────────────
function renderDock() { $('#rooms').innerHTML = Object.entries(VIEWS).map(([k, v]) => `<button class="rchip" data-view="${k}" aria-pressed="false">${esc(v.name)}</button>`).join(''); }
function setTime(t) {
  stage.setTime(t); document.body.dataset.time = t;
  $$('#timeSeg button').forEach(b => { const on = b.dataset.time === t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  const b = $('#timeBtn'); b.innerHTML = icon(t, 20); b.dataset.time = t; b.setAttribute('aria-label', `שעה ביום: ${TIMES[t]}. לחצו להחלפה`);
}
let walkedOnce = false;
function markMode(mode, view) {
  $$('#modeSeg button').forEach(b => { const on = b.dataset.mode === mode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  $$('#rooms .rchip').forEach(b => { const on = mode === 'walk' && b.dataset.view === view; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'center' }); });
  const changed = document.body.dataset.mode !== mode; document.body.dataset.mode = mode;
  const v = mode === 'walk' ? VIEWS[view] : null, card = $('#beforeCard');
  if (v?.before) { $('#beforeImg').src = v.before.replace('img/', 'img/s/'); card.dataset.view = view; card.setAttribute('aria-label', `${v.name}: לפני ואחרי`); card.hidden = false; } else card.hidden = true;
  const name = mode === 'walk' ? view : mode === 'plan' ? 'plan' : 'dollhouse';
  if (!SHARED && name && location.hash.slice(1) !== name) { try { window.history.replaceState(null, '', '#' + name); } catch {} }
  document.title = `reno — דירה 73 · ${mode === 'walk' ? (VIEWS[view]?.name || 'הליכה') : mode === 'plan' ? 'תכנית' : 'מבט־על'}`;
  if (changed && phone()) applyInsets();
  if (mode === 'walk' && !walkedOnce && !state.touring) { walkedOnce = true; hint(matchMedia('(pointer: coarse)').matches ? 'געו ברצפה כדי ללכת לשם · גררו כדי להביט סביב' : 'לחצו על הרצפה כדי ללכת לשם · גררו כדי להביט סביב'); }
}

// ── events ───────────────────────────────────────────────────────────────────
function bind() {
  addEventListener('keydown', e => { if (e.key === 'Tab' || e.key === 'Enter' || e.key === ' ') byKeyboard = true; }, true);
  addEventListener('pointerdown', () => { byKeyboard = false; }, true);

  $('#nav').addEventListener('click', e => {
    const b = e.target.closest('button[data-tab]'); if (!b) return;
    if (!phone()) return setTab(b.dataset.tab);
    const open = document.body.dataset.sheet !== 'peek';
    if (open && b.dataset.tab === state.tab) return setDetent('peek');   // the open tab, tapped again, folds the sheet away
    setTab(b.dataset.tab); if (!open) setDetent('half');
  });
  grabber($('#deckGrab'), () => setDetent(document.body.dataset.sheet === 'half' ? 'full' : 'half'), stepDetent);
  addEventListener('resize', () => { movePill(); syncInert(); applyInsets(false); });
  // on a phone the dock grows a second row when walking; everything above it is placed from its real height
  new ResizeObserver(() => { const s = document.documentElement.style; if (phone()) s.setProperty('--dock', $('#dock').offsetHeight + 10 + 'px'); else s.removeProperty('--dock'); if (stage) applyInsets(false); }).observe($('#dock'));
  $('#homeBtn').addEventListener('click', () => { stopTour(); stage.setMode('orbit'); });
  $('#rulesChip').addEventListener('click', rulesModal);
  $('#undoBtn').addEventListener('click', undo);
  $('#menu').addEventListener('click', e => { const b = e.target.closest('[data-menu]'); if (!b) return; $('#menu').hidePopover?.(); if (b.dataset.menu === 'brief') briefModal(); else openIntro(true); });
  $('#totalFab').addEventListener('click', () => { setTab('budget'); if (phone() && document.body.dataset.sheet === 'peek') setDetent('half'); });
  $('#modeSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; stopTour(); stage.setMode(b.dataset.mode); });
  $('#rooms').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; stopTour(); stage.flyTo(b.dataset.view); });
  $('#timeSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setTime(b.dataset.time); });
  $('#timeBtn').addEventListener('click', e => { const k = Object.keys(TIMES); setTime(k[(k.indexOf(e.currentTarget.dataset.time) + 1) % k.length]); });
  $('#beforeCard').addEventListener('click', e => compareModal(e.currentTarget.dataset.view));
  $('#hint').addEventListener('click', e => {
    const b = e.target.closest('[data-tour]'); if (!b || !state.touring) return; const t = state.tour;
    if (b.dataset.tour === 'pause') { t.paused = !t.paused; return tourStep(); }
    if (b.dataset.tour === 'prev') t.i = Math.max(0, t.i - 1); else if (t.i + 1 >= TOUR.length) return stopTour(); else t.i++;
    tourStep();
  });
  $('#modal').addEventListener('click', e => {
    const pick = e.target.closest('[data-pick]'), br = e.target.closest('[data-brief]');
    if (e.target.id === 'modal' || e.target.closest('[data-close]')) closeModal();
    if (pick) { setTab('items'); select(pick.dataset.pick); }
    if (br) briefAct(br.dataset.brief);
  });

  $('#panel').addEventListener('click', e => {
    const t = e.target.closest('[data-concept],[data-act],[data-pick],[data-zone],[data-ref],[data-goto-zone],[data-status],[data-bulk],[data-render]'); if (!t) return;
    if (t.dataset.concept) { stopTour(); if (t.dataset.concept !== state.concept) applyConcept(t.dataset.concept); }
    else if (t.dataset.pick) select(t.dataset.pick);
    else if (t.dataset.zone) { state.zone = t.dataset.zone; renderPanel(); }
    else if (t.dataset.gotoZone) { state.zone = t.dataset.gotoZone; setTab('items'); }
    else if (t.dataset.ref) { stopTour(); stage.flyTo(t.dataset.ref); }
    else if (t.dataset.render != null) renders.openIndex(+t.dataset.render);
    else if (t.dataset.status) { const id = t.dataset.status; state.status[id] = ((state.status[id] || 0) + 1) % 4; save(); renderPanel(); }
    else if (t.dataset.bulk) {
      const ids = INSTANCES.filter(d => !d.fixed && prodOf(d.id)?.store === t.dataset.bulk && (state.status[d.id] || 0) < 2).map(d => d.id); if (!ids.length) return;
      snap(`הזמנות ${t.dataset.bulk}`, null); ids.forEach(id => (state.status[id] = 2)); save(); renderPanel();
      toast(`${count(ids.length, 'פריט אחד סומן', 'פריטים סומנו')} כהוזמן.`, { undo: true });
    }
    else if (t.dataset.act === 'tour') (state.touring ? stopTour() : startTour());
    else if (t.dataset.act === 'fit') fitBudget();
    else if (t.dataset.act === 'rules') rulesModal();
    else if (t.dataset.act === 'copy') copy(shoppingText(), 'רשימת הקניות הועתקה, עם קישור לכל מוצר.');
  });
  $('#panel').addEventListener('input', e => {
    if (e.target.id === 'budget') { state.budget = +e.target.value; $('#budgetOut').textContent = money(state.budget); e.target.setAttribute('aria-valuetext', plain(money(state.budget))); renderTotals(); }
    if (e.target.dataset.labor) { const v = e.target.value.replace(/[^\d]/g, ''); if (v !== e.target.value) e.target.value = v; state.labor[e.target.dataset.labor] = v; const g = $('#grand'); if (g) g.textContent = money(total() + laborTotal()); save(); }
  });
  $('#panel').addEventListener('change', e => {
    if (e.target.id === 'budget') { save(); renderPanel(); }
    if (e.target.dataset.store) { const s = e.target.dataset.store; e.target.checked ? state.stores.add(s) : state.stores.delete(s); save(); refresh(); }
  });
  $('#sheet').addEventListener('click', e => {
    const t = e.target.closest('[data-choose],[data-act],[data-sfilter]'); if (!t) return;
    if (t.dataset.choose) choose(state.selected, t.dataset.choose);
    else if (t.dataset.sfilter) { state.sheetFilter = t.dataset.sfilter; renderSheet(); }
    else if (t.dataset.act === 'close') select(null);
    else if (t.dataset.act === 'detent') { if (t.dataset.dragged) return void delete t.dataset.dragged; togglePeek(); }
    else if (t.dataset.act === 'request') requestApproval();
    else if (t.dataset.act === 'reply-yes') replyShared(true);
    else if (t.dataset.act === 'reply-note') replyShared(false);
    else if (t.dataset.act === 'leave-shared') location.href = location.pathname + location.search;
  });
  // the sheet's handle is redrawn with the sheet, so its drag is read on the sheet itself
  let gy = null;
  $('#sheet').addEventListener('pointerdown', e => { gy = e.target.closest('.grab') ? e.clientY : null; });
  $('#sheet').addEventListener('pointerup', e => { if (gy == null) return; const dy = e.clientY - gy; gy = null; if (Math.abs(dy) > 24) { const g = $('#sheet .grab'); if (g) g.dataset.dragged = '1'; togglePeek(dy < 0); } });

  addEventListener('keydown', e => {
    if ($('#intro')) return;
    if (e.key === 'Escape') { if (!$('#modal').hidden) closeModal(); else if (state.selected) select(null); else stopTour(); }
    if (!$('#modal').hidden || e.isComposing || /INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
    if ((e.metaKey || e.ctrlKey) && e.code === 'KeyZ') { e.preventDefault(); return undo(); }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Digit1') stage.setMode('orbit'); if (e.code === 'Digit2') stage.setMode('walk'); if (e.code === 'Digit3') stage.setMode('plan');
  });
  addEventListener('hashchange', () => routeHash());

  // stage → UI
  const tag = $('#hoverTag');
  stage.on('hover', (id, x, y) => {
    if (!id || !byId[id]) { tag.hidden = true; $('#gl').style.cursor = stage.mode === 'walk' ? 'crosshair' : 'grab'; return; }
    const d = byId[id], p = prodOf(id);
    tag.innerHTML = `<b>${esc(d.label)}</b><span>${bdi(title(p))}</span><em>${priceText(d, p)}</em>`;
    tag.hidden = false; tag.style.transform = `translate(${Math.min(innerWidth - 260, x + 16)}px, ${y + 18}px)`; $('#gl').style.cursor = 'default';
  });
  stage.on('pick', id => { stopTour(); if (id && byId[id]) { if (state.tab === 'tour' && !phone()) setTab('items'); select(id, { focus: false }); const row = $(`#panel .row[data-pick="${id}"]`); row?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } else if (state.selected) select(null); });
  // dimension labels and the price tag ride on points in the room
  const dimsEl = $('#dims'); let dimList = [];
  stage.on('dims', list => {
    dimList = list;
    const sizes = list.filter(l => l.kind !== 'tag').map(l => l.text.replace(' ס״מ', ''));
    dimsEl.innerHTML = list.map(l => { if (l.kind !== 'tag') return `<span class="dim" dir="rtl">${esc(l.text)}</span>`; const d = byId[l.id], p = prodOf(l.id); return `<span class="dim-tag"><i>${codeOf(d)}</i><b>${priceText(d, p)}</b>${sizes.length > 1 ? `<u>${esc(sizes.join(' × '))} ס״מ</u>` : ''}</span>`; }).join('');
  });
  let dimsFolded = false;
  stage.on('frame', () => {
    if (!dimList.length) return; const els = dimsEl.children, pts = [];
    for (let i = 0; i < els.length; i++) {
      const q = pts[i] = stage.project(dimList[i].pos), tag = dimList[i].kind === 'tag', half = tag ? els[i].offsetWidth / 2 + 8 : 0;
      const x = tag ? Math.max(half, Math.min(innerWidth - half, q.x)) : q.x, y = tag ? Math.max(72, q.y) : q.y;   // the tag stays whole inside the screen
      els[i].style.visibility = q.behind ? 'hidden' : 'visible'; els[i].style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, ${tag ? '-100%' : '-50%'})`;
    }
    // an item that is small on screen would get its labels on top of each other: fold the sizes into the tag instead
    const k = dimsFolded ? 1.25 : 1; let hit = phone();
    for (let i = 0; i < pts.length && !hit; i++) for (let j = i + 1; j < pts.length; j++) {
      if (dimList[i].kind === 'tag' || dimList[j].kind === 'tag') continue;
      if (Math.abs(pts[i].x - pts[j].x) < 66 * k && Math.abs(pts[i].y - pts[j].y) < 26 * k) { hit = true; break; }
    }
    if (hit !== dimsFolded) dimsEl.classList.toggle('folded', dimsFolded = hit);
  });
  // type that sits straight on the room follows it: light over a dark picture, ink over a light one.
  // The two thresholds are either side of the point where both colours contrast equally, so it does not flicker at the edge.
  const onRoom = [{ el: $('#brand'), dark: false }, { el: $('#roomTag'), dark: false }]; let lumAt = 0;
  const readRoom = () => { for (const w of onRoom) { if (w.el.hidden) continue; const r = w.el.getBoundingClientRect(); if (!r.width) continue; const l = stage.luminance(r); if (l == null) continue; const dark = w.dark ? l < 0.24 : l < 0.16; if (dark !== w.dark) w.el.classList.toggle('on-dark', (w.dark = dark)); } };
  stage.on('frame', () => { const now = performance.now(); if (now - lumAt < 280) return; lumAt = now; readRoom(); });

  stage.on('mode', mode => markMode(mode, stage.lastView));
  stage.on('view', key => markMode('walk', key));
  stage.on('walkto', () => { stopTour(); $$('#rooms .rchip').forEach(b => { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); }); $('#beforeCard').hidden = true; renders?.paint(); });
  stage.on('settled', () => renders?.paint());
  let roomT = 0;
  stage.on('room', r => {
    const el = $('#roomTag'); if (!r || stage.mode !== 'walk') { el.hidden = true; return; }
    const inKitchen = r.id === 'living' && stage.camera.position.x > 4.6;
    el.innerHTML = `<b>${esc(inKitchen ? 'מטבח' : r.name)}</b><span>${inKitchen ? 'פתוח לסלון' : r.area.toFixed(1) + ' מ״ר'}${r.designed ? '' : ' · טרם עוצב, בשלב הבא'}</span>`;
    el.hidden = false; readRoom(); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); clearTimeout(roomT); roomT = setTimeout(() => (el.hidden = true), 2600);
  });
}
function togglePeek(up) {
  const full = document.body.dataset.psheet === 'full', next = up == null ? !full : up;
  document.body.dataset.psheet = next ? 'full' : 'peek';
  $('#sheet .grab')?.setAttribute('aria-label', next ? 'הקטינו את דף הפריט' : 'הגדילו את דף הפריט');
  if (!next) $('#sheet').scrollTop = 0;
  applyInsets();
}
function briefAct(a) {
  if (a === 'rules') rulesModal(); else if (a === 'intro') openIntro(true); else if (a === 'sofa') { setTab('items'); stage.flyTo('living'); setTimeout(() => select('sofa', { focus: false }), 900); }
  else if (a === 'paint') { setTab('items'); select('paint_tv'); } else if (a === 'custom') setTab('reno');
}
function routeHash() {
  const h = location.hash.slice(1); if (!h || SHARED) return false;
  if (VIEWS[h]) { if (stage.lastView !== h || stage.mode !== 'walk') stage.flyTo(h); return true; }
  if (h === 'plan' && stage.mode !== 'plan') { stage.setMode('plan'); return true; }
  if (h === 'dollhouse' && stage.mode !== 'orbit') { stage.setMode('orbit'); return true; }
  return h === 'plan' || h === 'dollhouse';
}
function openIntro(force) {
  document.body.classList.add('has-intro');
  runIntro({ force, state, money, onBudget: v => { state.budget = v; renderTotals(); save(); }, onStores: set => { state.stores = set; save(); refresh(); },
    onOpen: syncInert,
    onDone: () => { document.body.classList.remove('has-intro'); document.body.classList.add('ready'); setTimeout(syncInert, 950); stage.setMode('orbit'); setTimeout(() => toast('לחצו על כל רהיט, קיר או אריח כדי להחליף אותו במוצר אמיתי אחר.', 5200), 1500); } });
  syncInert();
}

// ── boot ─────────────────────────────────────────────────────────────────────
async function boot() {
  drawIcons();
  await loadCatalog();
  const [y, m, d] = (state.seen || '2026-12-18').split('-'); state.seenLabel = `${+d}.${+m}.${y}`;
  stage = new Stage($('#gl')).init(); thumbs = new ThumbStudio();
  window.reno = { stage, state, choose, applyConcept, select, undo };
  stage.define(INSTANCES);
  const had = restore();
  if (SHARED && CONCEPTS.some(c => c.id === SHARED.c)) {
    applyConcept(SHARED.c, { animate: false, log: false });
    for (const [id, pid] of Object.entries(SHARED.s || {})) if (byId[id] && byPid[pid] && !byId[id].fixed) { state.sel[id] = pid; show(byId[id], byPid[pid], { animate: false }); }
  } else if (had) {
    for (const d of [...ALL].sort(surfacesFirst)) show(d, prodOf(d.id) || pickFor(d, CONCEPTS[0]), { animate: false });
    for (const d of ALL) if (!state.sel[d.id]) { const p = conceptPick(d, CONCEPTS[0]); if (p) { state.sel[d.id] = p.id; show(d, p, { animate: false }); } }
  } else applyConcept(state.concept, { animate: false, log: false });
  stage.setFloorWord(CONCEPTS.find(c => c.id === state.concept)?.name || CONCEPTS[0].name);
  window.claude?.hot?.snapshot?.(() => save());
  document.body.dataset.tab = state.tab; document.body.dataset.sheet = 'half'; document.body.dataset.psheet = 'peek';
  rules = evaluate(selProducts());   // known before the first click, not only after the first frame
  bind(); renderDock(); renderUndo(); renderRulesChip();
  renders = initRender({ stage, state, prodOf, modal, toast, onLoad: () => { if (state.tab === 'tour') renderPanel(); } }); setTime('sunset'); refresh();
  requestAnimationFrame(movePill); document.fonts?.ready.then(movePill);
  syncInert(); applyInsets(false);
  const routed = routeHash(); if (!routed || stage.mode === 'orbit') markMode('orbit');
  let seen = NOSAVE && !FRESH; try { seen = seen || (!FRESH && sessionStorage.getItem('reno.intro') === '1'); } catch {}
  if (routed || seen) { $('#intro').remove(); document.body.classList.add('ready'); syncInert(); } else openIntro(false);
  if (SHARED?.i && byId[SHARED.i]) setTimeout(() => { setTab('items'); select(SHARED.i); }, 600);
}
boot().catch(err => { console.error(err); window.__bootFail?.(); });
