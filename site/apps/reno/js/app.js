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
const signed = n => `${LRI}${n > 0 ? '+\u2060' : n < 0 ? '−\u2060' : ''}₪${Math.round(Math.abs(n)).toLocaleString('en-US')}${PDI}`;
const plain = s => String(s).replace(/[⁦⁩]/g, '');
const count = (n, one, many) => (n === 1 ? one : `${n} ${many}`);
const KEY = 'reno73.v1', OLD_KEY = 'heder73.v2';
const ZONES = ['living', 'kitchen', 'dining', 'balcony'];
const STATUS = ['טרם הוזמן', 'אושר', 'הוזמן', 'הגיע'];
const TIMES = { morning: 'בוקר', noon: 'צהריים', sunset: 'שקיעה', night: 'לילה' };
const TABS = { tour: 'סיור', items: 'מוצרים', budget: 'תקציב', reno: 'שיפוץ' };
const phone = () => innerWidth <= 900;

// a link someone sent for approval carries the design and the item in its address
const b64 = {
  en: o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  de: s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))),
};
const SHARED = (() => { const m = /[#&]s=([\w-]+)/.exec(location.hash); if (!m) return null; try { const o = b64.de(m[1]); return o && typeof o === 'object' ? o : null; } catch { return null; } })();
const FRESH = /[?&]fresh\b/.test(location.search);                    // a first visit, replayed: the opening flow shows and nothing is saved
const APPROVAL = (() => { const m = /[#&]ok=([\w-]+)/.exec(location.hash); if (!m) return null; try { return b64.de(m[1]); } catch { return null; } })();
// a link that carries a design or an approval but cannot be read: said out loud, not opened as if nothing came
const OFFER = (() => { const m = /[#&]take=([\w-]+)/.exec(location.hash); if (!m) return null; try { return b64.de(m[1]); } catch { return null; } })();   // someone answered with another product
const SAY = (() => { const m = /[#&]say=([\w-]+)/.exec(location.hash); if (!m) return null; try { return b64.de(m[1]); } catch { return null; } })();   // someone answered with a note
const BAD_LINK = /[#&](s|ok|take|say)=/.test(location.hash) && !SHARED && !APPROVAL && !OFFER && !SAY;
const NOSAVE = FRESH || /[?&]nosave\b/.test(location.search) || !!SHARED;   // a clean session, or someone else's design: the saved one is left alone

const state = {
  tab: 'tour', sel: {}, concept: 'retro', budget: 62000, stores: null, status: {}, labor: {},
  feed: [], selected: null, zone: 'all', sheetFilter: 'all', touring: false, tour: { i: 0, paused: false },
  accepted: {}, locked: {}, asked: {}, approved: {}, openStores: new Set(), q: '', saved: {}, notes: {}, edits: {}, orders: {}, heard: {}, offer: null, spot: null, replying: false, replied: null,
};
let catalog = [], bySlot = {}, byPid = {}, stage, thumbs, rules = [], renders = null;
const history = [], future = [];   // what the design was before each change (newest last), and what an undo took back; both live for the session

// ── data ─────────────────────────────────────────────────────────────────────
async function loadCatalog() {
  const [data, he] = await Promise.all([
    fetch('data/catalog.json').then(r => { if (!r.ok) throw new Error('catalog ' + r.status); return r.json(); }),
    fetch('data/he.json').then(r => (r.ok ? r.json() : {})).catch(() => ({})),
  ]);
  catalog = data.products; state.seen = data.seen;
  const words = {}; for (const d of ALL) (words[d.slot] ||= []).push(d.label);
  for (const p of catalog) {
    const h = he[p.id]; if (h) { p.title = h.t || null; p.color_he = h.c || null; p.material_he = h.m || null; }
    // what a search reads: the short name, the store's own name, brand, store, colour, material, and what kind of thing it is
    p.hay = [p.title, p.name, p.brand, p.store, p.color_he, p.color_name, p.material_he, ...(words[p.slot] || [])].filter(Boolean).join(' ').toLowerCase();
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
    const n = Math.max(1, Math.ceil(litres / can));
    return { n, unit: `פחי ${can} ל׳`, text: n === 1 ? `פח אחד של ${can} ל׳` : `${n} פחים של ${can} ל׳`, area, litres };
  }
  if (def.id === 'backsplash') { const area = stage.apt.kitchen.tileArea * 1.1; return { n: area, unit: 'מ״ר', text: `${area.toFixed(1)} מ״ר`, area }; }
  const n = def.id === 'curtain' ? p.per_window || 2 : def.count || 1;
  return { n, unit: 'יח׳', text: `${n} יח׳` };
}
// what the total leaves out because the store gives the price only by phone
const unpriced = () => ALL.filter(d => !d.fixed && prodOf(d.id) && prodOf(d.id).price == null);
const unpricedNote = () => { const n = unpriced().length; return n ? count(n, 'פריט אחד שמחירו בטלפון', 'פריטים שמחירם בטלפון') : ''; };
// a note the owners have read and decided to live with counts as settled, and stays marked as theirs
const judge = () => evaluate(selProducts()).map(r => (r.level === 'warn' && state.accepted[r.id] ? { ...r, level: 'ok', accepted: true } : r));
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

let saveFailed = false;
function save() {
  const o = { sel: state.sel, concept: state.concept, budget: state.budget, stores: [...state.stores], status: state.status, labor: state.labor, feed: state.feed.slice(0, 30),
    accepted: state.accepted, locked: state.locked, asked: state.asked, approved: state.approved, saved: state.saved, notes: state.notes, edits: state.edits, orders: state.orders, heard: state.heard,
    hist: history.slice(-10).map(h => ({ ...h, feed: null })) };
  if (!NOSAVE) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { if (!saveFailed) { saveFailed = true; setTimeout(() => toast('העיצוב לא נשמר בדפדפן הזה. הוא נשאר כל עוד הלשונית פתוחה.', { stay: true }), 0); } } }
  return o;
}
function restore() {
  if (NOSAVE) return false;
  let o = null; try { o = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(OLD_KEY) || 'null'); } catch {}
  o = window.claude?.hot?.data?.sel ? window.claude.hot.data : o;
  if (!o) return false;
  Object.assign(state, { concept: o.concept || state.concept, budget: o.budget || state.budget, status: o.status || {}, labor: o.labor || {}, feed: o.feed || [],
    accepted: o.accepted || {}, locked: o.locked || {}, asked: o.asked || {}, approved: o.approved || {}, saved: o.saved || {}, notes: o.notes || {}, edits: o.edits || {}, orders: o.orders || {}, heard: o.heard || {} });
  if (Array.isArray(o.hist)) history.push(...o.hist.filter(h => h && h.label && h.sel));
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

// one history for every kind of change: a swap, a fit to the budget, a new direction, an order status. Undo and redo walk it both ways.
const snapshot = label => ({ label, sel: { ...state.sel }, status: { ...state.status }, concept: state.concept, accepted: { ...state.accepted }, edits: JSON.parse(JSON.stringify(state.edits)) });
function snap(label, feed = null) {
  history.push({ ...snapshot(label), feed }); if (history.length > 40) history.shift();
  future.length = 0; renderUndo();
}
function putBack(h) {
  const back = ALL.filter(d => h.sel[d.id] !== state.sel[d.id]).sort(surfacesFirst), newDirection = h.concept !== state.concept;
  state.sel = { ...h.sel }; state.status = { ...h.status }; state.concept = h.concept; state.accepted = { ...h.accepted }; if (h.edits) state.edits = JSON.parse(JSON.stringify(h.edits));
  back.forEach((d, i) => show(d, byPid[h.sel[d.id]], { delay: i * 40 }));
  if (newDirection) stage.setFloorWord(CONCEPTS.find(c => c.id === h.concept)?.name || '');
  refresh(); save(); renderUndo();
}
function undo() {
  const h = history.pop(); if (!h) return;
  future.push({ ...snapshot(h.label), feed: h.feed }); if (h.feed) h.feed.undone = true;
  putBack(h); $('#toasts').replaceChildren(); toast(`בוטל: ${h.label}`, { redo: true });
}
function redo() {
  const f = future.pop(); if (!f) return;
  history.push({ ...snapshot(f.label), feed: f.feed }); if (f.feed) f.feed.undone = false;
  putBack(f); $('#toasts').replaceChildren(); toast(`הוחזר: ${f.label}`, { undo: true });
}
function renderUndo() {
  const b = $('#undoBtn'), h = history[history.length - 1];
  if (!h && document.activeElement === b) $('#rulesChip').focus({ preventScroll: true });   // the chip is about to go; the keyboard moves to its neighbour
  b.hidden = !h; if (h) { b.setAttribute('aria-label', `בטלו: ${h.label}`); b.title = `בטלו: ${h.label}`; $('.what', b).textContent = h.label; }
}
// which of the current choices are the owners' own, not the direction's
const mineList = () => { const c = CONCEPTS.find(x => x.id === state.concept); return c ? ALL.filter(d => !d.fixed && state.sel[d.id] && state.sel[d.id] !== conceptPick(d, c)?.id) : []; };
const mine = () => mineList().length;
const mineSel = () => Object.fromEntries(mineList().map(d => [d.id, state.sel[d.id]]));
// what an item's state is, in a word or two: shown on its row, on its sheet and on its tag in the room
const stateWords = (d, p) => { const st = state.status[d.id] || 0; return [state.locked[d.id] ? 'נעול' : '', st >= 2 ? STATUS[st] : st === 1 || state.approved[d.id] === p?.id ? 'אושר' : state.asked[d.id] === p?.id ? 'נשלח לאישור' : ''].filter(Boolean); };

function choose(id, pid, { log = true, animate = true } = {}) {
  const def = byId[id], p = byPid[pid], prev = prodOf(id); if (!def || !p || prev?.id === pid) return;
  const before = cost(def, prev), was = state.status[id] || 0, waited = !!prev && state.asked[id] === prev.id && state.approved[id] !== prev.id;
  if (log) snap(`${def.label}: ${title(p)}`, null);
  const open0 = rules.filter(r => r.level !== 'ok' && r.involves.includes(id));
  state.sel[id] = pid; show(def, p, { animate }); state.spot = null; state.replied = null;
  const now = log && open0.length ? judge() : [], solved = open0.filter(r => now.find(x => x.id === r.id)?.level === 'ok').length;
  const delta = cost(def, p) - before;
  if (log) {
    history[history.length - 1].feed = pushFeed({ kind: 'swap', id, from: prev?.id, to: pid, delta });
    toast(`${def.label}: ${title(p)}${delta ? ' · ' + signed(delta) : ''}${solved ? (solved === 1 ? '. ההערה נפתרה' : '. ההערות נפתרו') : ''}${was ? `. הפריט הקודם סומן ״${STATUS[was]}״, והסטטוס אופס` : waited ? '. הפריט הקודם חיכה לאישור' : ''}${state.locked[id] ? '. הנעילה נשארת על הפריט' : ''}`, { undo: true, ms: was || waited ? 9000 : 0 });
  }
  if (was) state.status[id] = 0;
  refresh(); save();
}
function applyConcept(cid, { animate = true, log = true } = {}) {
  const c = CONCEPTS.find(x => x.id === cid); if (!c) return;
  const before = total(), own = log ? mine() : 0, from = CONCEPTS.find(x => x.id === state.concept), was = { ...state.sel };
  if (log) snap(`מעבר לכיוון ״${c.name}״`, null);
  // each direction remembers what the owners changed in it, so looking at another one costs nothing
  if (log && from) { const kept = mineSel(); Object.keys(kept).length ? (state.edits[from.id] = kept) : delete state.edits[from.id]; }
  state.concept = cid;
  const order = [...ALL].sort(surfacesFirst), back = (log && state.edits[cid]) || {};
  order.forEach((def, i) => { const p = (!def.fixed && byPid[back[def.id]]) || conceptPick(def, c); if (!p) return; state.sel[def.id] = p.id; show(def, p, { animate, delay: animate ? 120 + i * 55 : 0 }); });
  delete state.edits[cid];
  // an order follows its product: what stayed keeps its status, what was replaced loses it
  let gone = 0; for (const id of Object.keys(state.status)) if (state.sel[id] !== was[id]) { if (state.status[id] >= 2) gone++; (state.orders[was[id]] = state.status[id]); delete state.status[id]; }
  for (const d of ALL) { const kept = state.orders[state.sel[d.id]]; if (kept && !state.status[d.id]) { state.status[d.id] = kept; delete state.orders[state.sel[d.id]]; } }
  stage.setFloorWord(c.name);
  if (log) {
    const mineNow = mine();
    history[history.length - 1].feed = pushFeed({ kind: 'concept', concept: cid, delta: total() - before });
    toast(`״${c.name}״${mineNow ? `, עם ${count(mineNow, 'השינוי שלכם', 'השינויים שלכם')}` : ''}: כל הדירה התחלפה.${own ? ` ${own === 1 ? 'השינוי שלכם' : own + ' השינויים שלכם'} ב״${from.name}״ ${own === 1 ? 'נשמר' : 'נשמרו'}.` : ''}${gone ? ` ${count(gone, 'פריט אחד שכבר הוזמן אינו בכיוון הזה', 'פריטים שכבר הוזמנו אינם בכיוון הזה')}, והסטטוס נשמר לחזרה.` : ''}`, { undo: true, ms: gone ? 9000 : 0 });
  }
  if (animate) setTimeout(refresh, 120 + order.length * 55 + 700);
  refresh(); save();
}

// swaps the costliest savings first until the design fits, staying inside the direction's own style for as long as that is enough.
// Walls, kitchen fronts and tiles are the direction itself and are left alone, and so is anything the owners locked,
// approved, ordered or already received.
function fitBudget() {
  const start = total(), before = snapshot('התאמה לתקציב'), changes = [], done = [];
  const held = ALL.filter(d => !d.fixed && !d.kind && (state.status[d.id] || 0) > 0).length;
  const heldNote = held ? ` ${count(held, 'פריט אחד שכבר אושר או הוזמן נשאר במקומו', 'פריטים שכבר אושרו או הוזמנו נשארו במקומם')}.` : '';
  for (let guard = 0; guard < 40 && total() > state.budget; guard++) {
    const sel = selProducts(); let best = null, bestOther = null;
    for (const def of ALL) {
      if (def.fixed || def.kind || state.locked[def.id] || (state.status[def.id] || 0) > 0) continue; const cur = prodOf(def.id); if (!cur) continue;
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
    history.push({ ...before, feed: pushFeed({ kind: 'fit', n, delta: -saved, changes }) }); future.length = 0; renderUndo();
    const other = changes.filter(c => c.other).length;
    toast(`${count(n, 'החלפה אחת', 'החלפות')}, ${money(saved)} פחות. חוקי העיצוב נשמרו${other === 1 ? ', אחת מהן בסגנון אחר' : other ? `, ${other} מהן בסגנון אחר` : ''}.${heldNote}`, { undo: true, ms: held ? 9000 : 0 });
  } else toast(total() <= state.budget ? 'אתם כבר בתוך התקציב.' : 'אין חלופה זולה יותר שעומדת בחוקים ובחנויות שסימנתם. סמנו חנויות נוספות, שחררו פריט נעול או העלו את התקציב.' + heldNote, total() <= state.budget ? 4000 : { stay: true });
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
const FOCUS_KEYS = ['pick', 'choose', 'swap', 'act', 'status', 'store', 'zone', 'sfilter', 'concept', 'ref', 'gotoZone', 'labor', 'bulk', 'render', 'tour'];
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
// the measured gaps of the rules that have a note on an item, for the room to draw beside it
const keptRule = r => !!r.accepted || (r.level === 'warn' && !!state.accepted[r.id]);
const ruleLines = (id, list) => (id ? list.filter(r => r.line && r.involves.includes(id) && (r.level !== 'ok' || r.accepted)).map(r => ({ ...r.line, level: keptRule(r) ? 'kept' : r.level })) : []);
function refresh() { cancelAnimationFrame(refreshT); refreshT = requestAnimationFrame(() => { rules = judge(); stage.setRuleLines(ruleLines(state.selected, rules)); renderTotals(); renderRulesChip(); renderPanel(); if (state.selected) renderSheet(); }); }

let shownTotal = 0, totalAnim = 0;
function renderTotals() {
  const t = total(), from = shownTotal, t0 = performance.now(); cancelAnimationFrame(totalAnim);
  const step = now => { const k = stage.reduceMotion ? 1 : Math.min(1, (now - t0) / 520), e = 1 - Math.pow(1 - k, 3); shownTotal = from + (t - from) * e; $('#totalNum').textContent = money(shownTotal); if (k < 1) totalAnim = requestAnimationFrame(step); };
  totalAnim = requestAnimationFrame(step);
  const over = t - state.budget, miss = unpriced().length;
  $('#totalOf').textContent = over > 0 ? `${money(over)} מעל התקציב` : `נשארו ${money(-over)} מתוך ${money(state.budget)}`;
  $('#totalFab .lbl').textContent = miss ? `סה״כ · בלי ${unpricedNote()}` : 'סה״כ הדמיה';
  const strip = $('#sheet .sh-budget'); if (strip) strip.outerHTML = budgetStrip();
  $('#totalFab').classList.toggle('over', over > 0);
  $('#totalFab').setAttribute('aria-label', `סה״כ ${plain(money(t))}, ${over > 0 ? plain(money(over)) + ' מעל התקציב' : 'בתוך התקציב'}${miss ? ', לא כולל ' + unpricedNote() : ''}. לתקציב`);
  $('#totalBar').style.setProperty('--v', Math.min(1, t / state.budget).toFixed(3));
}
// the running total, said in one line; on a phone it rides at the top of the product sheet, which covers the total itself
function budgetStrip() {
  const t = total(), over = t - state.budget;
  return `<p class="sh-budget ${over > 0 ? 'over' : ''}"><span>סה״כ ${money(t)}</span><b>${over > 0 ? `${money(over)} מעל התקציב` : `נשארו ${money(-over)}`}</b></p>`;
}
function renderRulesChip() {
  const s = summarize(rules), chip = $('#rulesChip'), level = s.fail ? 'fail' : s.warn ? 'warn' : 'ok', kept = rules.filter(r => r.accepted).length;
  const long = s.fail ? ` · ${count(s.fail, 'אחד נשבר', 'נשברו')}` : s.warn ? ` · ${count(s.warn, 'הערה אחת', 'הערות')}` : kept ? ` · ${count(kept, 'הערה אחת שקיבלתם', 'הערות שקיבלתם')}` : '';
  chip.dataset.level = level;
  $('.lvl', chip).innerHTML = icon(level, 14);
  $('.t', chip).innerHTML = `${s.ok - kept}/${s.total} חוקים<span class="long">${long}</span>`;
  chip.setAttribute('aria-label', `חוקי עיצוב: ${s.ok - kept} מתוך ${s.total} תקינים${kept ? ', ' + count(kept, 'הערה אחת שקיבלתם', 'הערות שקיבלתם') : ''}${s.warn ? ', ' + count(s.warn, 'הערה אחת', 'הערות') : ''}${s.fail ? ', ' + count(s.fail, 'אחד נשבר', 'נשברו') : ''}`);
}

function conceptTotal(c) { if (c.id === state.concept) return total(); const e = state.edits[c.id] || {}; return ALL.reduce((s, d) => s + cost(d, d.fixed ? null : byPid[e[d.id]] || pickFor(d, c)), 0); }
const conceptEdits = c => (c.id === state.concept ? mine() : Object.keys(state.edits[c.id] || {}).length);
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
          <span class="c-body"><b>${esc(c.name)}</b><small>${esc(c.tagline)}${conceptEdits(c) ? ` · ${count(conceptEdits(c), 'שינוי אחד שלכם', 'שינויים שלכם')}` : ''}</small></span>
          <span class="c-price">${money(conceptTotal(c))}</span>
        </button>`).join('')}
      </div>
      <button class="cta" data-act="tour">${icon(state.touring ? 'stop' : 'play')}${state.touring ? 'עצרו את הסיור' : 'סיור מודרך בדירה'}</button>
      ${shots.length ? `<div class="rule"></div>
      <h3 class="sec"><span>רינדור פוטוריאליסטי</span></h3>
      <div class="refs wide">${shots.map(s => `<button data-render="${s.i}"><img loading="lazy" decoding="async" src="${esc(s.r.thumb || s.r.src)}" alt="רינדור, ${esc(VIEWS[s.r.view]?.name || '')}"><span>${esc(VIEWS[s.r.view]?.name || '')}</span></button>`).join('')}</div>` : ''}
      <div class="rule"></div>
      <h3 class="sec"><span>השראה</span><span>הלוח שהעליתם</span></h3>
      <div class="refs">${['living', 'kitchen', 'dining'].map(k => `<button data-ref="${k}"><img loading="lazy" decoding="async" src="img/s/ref-${k}.jpg" alt="תמונת השראה, ${esc(VIEWS[k].name)}"><span>${esc(VIEWS[k].name)}</span></button>`).join('')}</div>
      <p class="fine">הכיוון ״בורדו רטרו״ נבנה מהתמונות האלה: הפלטה, החומרים והצורות תורגמו למוצרים אמיתיים.</p>`;
  },
  items() {
    return `
      <h2 class="ptitle">מה יש בחלל</h2>
      <p class="lead">${ALL.filter(d => !d.fixed).length} פריטים, כולם ניתנים להחלפה.</p>
      <div class="search">${icon('search', 18)}<label class="vh" for="catQ">חיפוש בכל הקטלוג</label><input id="catQ" type="search" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="חיפוש בכל הקטלוג" value="${esc(state.q)}"><kbd aria-hidden="true">/</kbd><button class="x" data-act="clear-q" aria-label="ניקוי החיפוש">${icon('close', 14)}</button></div>
      <p class="vh" id="catCount" role="status"></p>
      <div id="itemsBody">${itemsBody()}</div>`;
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
        <small>סה״כ מוצרים וחומרים${unpricedNote() ? ', בלי ' + unpricedNote() : ''}. מחירים נקראו מאתרי החנויות ב־${esc(state.seenLabel)}.</small>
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
    const orders = ALL.filter(d => !d.fixed && prodOf(d.id));
    const stat = id => state.status[id] || 0;
    const done = orders.filter(d => stat(d.id) === 3).length, moving = orders.filter(d => stat(d.id) > 0).length;
    const groups = {}; for (const d of orders) { const p = prodOf(d.id); if (p) (groups[p.store] ||= []).push(d); }
    const s = summarize(rules), keptN = rules.filter(r => r.accepted).length;
    return `
      <h2 class="ptitle">תכנית השיפוץ</h2>
      <p class="lead">נגזרת מהבחירות שלכם ומתעדכנת בכל החלפה. כמויות מחושבות משטחי הקירות בתשריט.</p>
      <ol class="phases">
        <li class="${s.fail ? 'bad' : ''}"><h3>1 · בדיקת התכנון</h3><p>${s.fail ? `${count(s.fail, 'חוק עיצוב אחד נשבר', 'חוקי עיצוב נשברו')}. כדאי לפתור לפני שמזמינים.` : `${s.ok - keptN} מתוך ${s.total} חוקי עיצוב תקינים${s.warn ? `, ${count(s.warn, 'הערה אחת', 'הערות')} לשיקולכם` : ''}${keptN ? `, ${count(keptN, 'הערה אחת שקיבלתם', 'הערות שקיבלתם')}` : ''}.`}</p><button class="link" data-act="rules">לרשימת החוקים</button></li>
        <li><h3>2 · צבע</h3>
          ${paints.map(({ d, p, q }) => p ? `<button class="mrow" data-pick="${d.id}">${thumb(d, p, 'sm')}<span><b>${esc(d.label)}</b><small>${bdi(title(p))} · ${q.area.toFixed(0)} מ״ר, שתי שכבות</small></span><em>${q.text}<br>${money(cost(d, p))}</em></button>` : '').join('')}
        </li>
        <li><h3>3 · חיפוי מטבח ודלפק</h3>
          ${tile ? `<button class="mrow" data-pick="backsplash">${thumb(byId.backsplash, tile, 'sm')}<span><b>${bdi(title(tile))}</b><small>${tq.area.toFixed(1)} מ״ר כולל 10% פחת</small></span><em>${priceText(byId.backsplash, tile)}</em></button>` : ''}
          ${['kitchen_upper', 'kitchen_lower', 'handle'].map(id => { const d = byId[id], p = prodOf(id); return p ? `<button class="mrow" data-pick="${id}">${thumb(d, p, 'sm')}<span><b>${esc(d.label)}</b><small>${bdi(title(p))} · ${d.count} יח׳</small></span><em>${money(cost(d, p))}</em></button>` : ''; }).join('')}
        </li>
        <li><h3>4 · חשמל ותאורה</h3><p>${lights.reduce((n, d) => n + (d.count || 1), 0)} גופי תאורה, מתוכם ${lights.filter(d => d.hang).reduce((n, d) => n + (d.count || 1), 0)} נקודות תקרה. מעל שולחן האוכל: 80 ס״מ מהמשטח.</p></li>
        <li><h3>5 · הזמנות <span>${moving}/${orders.length} בתנועה · ${done} הגיעו</span></h3>
          ${Object.entries(groups).map(([store, defs]) => `
            <details class="ord-g" data-store-g="${esc(store)}" ${state.openStores.has(store) ? 'open' : ''}>
              <summary><span>${bdi(store)}</span><span>${count(defs.length, 'פריט אחד', 'פריטים')} · ${money(defs.reduce((a, d) => a + cost(d, prodOf(d.id)), 0))}</span>${icon('next', 14)}</summary>
              ${defs.some(d => stat(d.id) < 2) ? `<button class="link" data-bulk="${esc(store)}" aria-label="${esc(store)}: סמנו הכל כהוזמן">סמנו הכל כהוזמן</button>` : ''}
              ${defs.map(d => { const p = prodOf(d.id); return `<div class="ord"><button class="ord-name" data-pick="${d.id}">${esc(d.label)}<small><bdi dir="ltr">${codeOf(d)}</bdi> · ${bdi(title(p))}</small></button>${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener" aria-label="${esc(d.label)}: לעמוד המוצר ב־${esc(store)}">לחנות</a>` : '<span></span>'}<select class="st s${stat(d.id)}" data-status="${d.id}" aria-label="${esc(d.label)}: סטטוס ההזמנה">${STATUS.map((t, i) => `<option value="${i}" ${i === stat(d.id) ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`; }).join('')}
            </details>`).join('')}
        </li>
        <li><h3>6 · עבודה</h3><p>לא כלולה במחירים. הוסיפו הצעות מחיר כדי לראות תמונה מלאה:</p>
          <div class="labor">${[['paint', 'צבעי'], ['tile', 'רצף'], ['elec', 'חשמלאי'], ['carp', 'נגר / הרכבות']].map(([k, l]) => `<label for="lab-${k}"><span>${l}</span><input id="lab-${k}" inputmode="numeric" autocomplete="off" data-labor="${k}" placeholder="₪" value="${esc(state.labor[k] ?? '')}"></label>`).join('')}</div>
          <p class="sum"><span>מוצרים, חומרים ועבודה</span><b id="grand">${money(total() + laborTotal())}</b></p>
        </li>
      </ol>
      <button class="cta" data-act="copy">העתיקו רשימת קניות</button>
      <button class="cta ghost" data-act="print">הדפיסו דף מפרט</button>
      <details class="more"><summary class="cta ghost">צריכים פריט בהתאמה אישית?</summary>
        <p class="fine">נגרות בהתאמה, ריפוד מחדש או ליווי של מעצבת: מכאן נעביר את המידות, הצבעים וההדמיה לבעל מקצוע. החיבור הזה עדיין לא פעיל בדמו.</p></details>`;
  },
};

// the body of the products tab: the room's own list, or what a search found in the room and in the rest of the catalogue
const targetOf = p => ALL.find(d => d.slot === p.slot && !d.fixed);
function itemsBody() {
  const words = state.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) {
    const waiting = ALL.filter(d => { const p = prodOf(d.id); return p && state.asked[d.id] === p.id && state.approved[d.id] !== p.id; }), changed = mineList();
    const special = { asked: ['ממתינים לאישור', waiting], mine: ['שיניתם מהכיוון', changed] };
    if (special[state.zone] && !special[state.zone][1].length) state.zone = 'all';
    const groups = special[state.zone] ? `<h3 class="sec grp-h"><span>${special[state.zone][0]}</span><span>${special[state.zone][1].length}</span></h3>${state.zone === 'mine' ? '<button class="link back-all" data-act="reset-dir">החזירו הכל לבחירת הכיוון</button>' : ''}` + special[state.zone][1].map(d => itemRow(d)).join('')
      : ZONES.filter(z => state.zone === 'all' || state.zone === z).map(z => {
        const defs = ALL.filter(d => zoneOf(d) === z);
        const sum = defs.reduce((s, d) => s + cost(d, prodOf(d.id)), 0);
        return `<h3 class="sec grp-h"><span>${ROOM_LABEL[z]}</span><span>${money(sum)}</span></h3>` + defs.map(d => itemRow(d)).join('');
      }).join('');
    return `<div class="chips" role="group" aria-label="סינון הרשימה">${[['all', 'הכל'], ...ZONES.map(z => [z, ROOM_LABEL[z]]), ...(waiting.length ? [['asked', `ממתינים (${waiting.length})`]] : []), ...(changed.length ? [['mine', `שיניתם (${changed.length})`]] : [])].map(([k, l]) => `<button class="fchip ${state.zone === k ? 'on' : ''}" data-zone="${k}" ${pressed(state.zone === k)}>${l}</button>`).join('')}</div>
      <div class="list">${groups}</div>`;
  }
  const hit = t => words.every(w => t.includes(w)), placed = new Set(ALL.map(d => state.sel[d.id]));
  const here = ALL.filter(d => { const p = prodOf(d.id); return p && hit(d.label.toLowerCase() + ' ' + p.hay); });
  const found = catalog.filter(p => !placed.has(p.id) && hit(p.hay) && targetOf(p));
  if (!here.length && !found.length) return `<p class="empty">אין בקטלוג ״${esc(state.q.trim())}״. נסו סוג רהיט, חנות, צבע או חומר. <button class="link" data-act="clear-q">נקו את החיפוש</button></p>`;
  const sel = selProducts();
  itemsBody.count = here.length + found.length;
  return `<div class="list">
    ${here.length ? `<h3 class="sec grp-h"><span>בחלל עכשיו</span><span>${here.length}</span></h3>${here.map(d => itemRow(d)).join('')}` : ''}
    ${found.length ? `<h3 class="sec grp-h"><span>בקטלוג</span><span>${found.length}</span></h3>${found.slice(0, 40).map(p => catRow(p, sel)).join('')}` : ''}</div>`;
}
// a product that is not in the room: its row opens the item it would replace, with this product first among the alternatives and standing in the room
function catRow(p, sel) {
  const d = targetOf(p), cur = prodOf(d.id), delta = cost(d, p) - cost(d, cur), br = wouldBreak(sel, d.id, p);
  return `<button class="row cat" data-swap="${esc(p.id)}">${thumb(d, p)}
    <span class="r-main"><b>${bdi(title(p))}</b><small>${bdi(p.store)}</small><small class="st-line">במקום: ${esc(d.label)}${br.length ? ` · <u class="warn">${esc(br[0].title)}: ייפגע</u>` : ''}</small></span>
    <span class="r-price"><b>${p.price == null ? '<span class="vh">מחיר בטלפון</span>' : money(cost(d, p))}</b><small class="${delta > 0 ? 'up' : delta < 0 ? 'down' : ''}">${p.price == null ? 'מחיר בטלפון' : delta ? signed(delta) : 'אותו מחיר'}</small></span></button>`;
}
function openSearch() {
  if (phone() && state.selected) return;
  if (state.tab !== 'items') setTab('items');
  if (phone() && document.body.dataset.sheet === 'peek') setDetent('half');
  requestAnimationFrame(() => { const q = $('#catQ'); if (q) { q.focus(); q.select(); } });
}
function itemRow(d) {
  const p = prodOf(d.id); if (!p) return '';
  const q = qty(d, p), bad = rules.filter(r => r.level !== 'ok' && r.involves.includes(d.id));
  const off = !d.fixed && p.store && !state.stores.has(p.store);
  const marks = [state.heard[d.id] ? 'הערה שחזרה' : '', ...stateWords(d, p).map(w => (w === 'אושר' || w === 'הגיע' ? `<u class="ok">${w}</u>` : w)), state.notes[d.id] ? 'הערה: ' + esc(state.notes[d.id]) : ''].filter(Boolean);
  return `<button class="row ${state.selected === d.id ? 'on' : ''}" data-pick="${d.id}" ${state.selected === d.id ? 'aria-current="true"' : ''}>
    ${thumb(d, p)}
    <span class="r-main"><b>${esc(d.label)}${q.n > 1 && q.unit === 'יח׳' ? ` <i>×${q.n}</i>` : ''}</b><small>${bdi(title(p))}</small><small class="st-line">${d.fixed ? 'קיים · נשאר בבית' : bdi(p.store)}${bad.length ? ` · <u class="${bad.some(b => b.level === 'fail') ? 'fail' : 'warn'}">${esc(bad[0].title)}</u>` : ''}${off ? ' · <u class="warn">חנות לא מסומנת</u>' : ''}${marks.length ? ' · ' + marks.join(' · ') : ''}</small></span>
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
    const rows = (e.changes || []).map(c => { const d = byId[c.id], a = byPid[c.from], b = byPid[c.to]; return d && b ? `<li><span>${esc(d.label)}: ${pair(a, b)}</span>${!e.undone && state.sel[c.id] === c.to && a ? `<button class="link" data-revert="${c.id}" data-to="${esc(c.from)}" aria-label="${esc(d.label)}: החזירו את ${esc(title(a))}">החזירו</button>` : ''}</li>` : ''; }).join('');
    what = rows ? `<details ${!e.undone && Date.now() - e.t < 90000 ? 'open' : ''}><summary>${count(e.n, 'החלפה אחת', 'החלפות')}, בלי לשבור חוקי עיצוב</summary><ul>${rows}</ul></details>` : `<small>${count(e.n, 'החלפה אחת', 'החלפות')}, בלי לשבור חוקי עיצוב</small>`;
  }
  if (e.kind === 'request') { const d = byId[e.id]; av = `<span class="th sm glyph">${icon('send')}</span>`; who = `שלחתם את ${esc(d?.label)} לאישור`; what = `<small>${state.approved[e.id] ? 'אושר' : 'קישור לפריט בתוך הדירה'}</small>`; }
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
  $$('#nav [data-tab]').forEach(b => { const on = b.dataset.tab === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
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
// while a dialog or the opening flow is up, everything behind it is out of reach; a closed bottom sheet is out of the tab order
function syncInert() {
  const blocked = !$('#modal').hidden || !!$('#intro');
  for (const s of ['.skip', '.top', '#sheet', '#floaters', '#stage', '#hint']) $(s).inert = blocked;
  const under = phone() && !!state.selected;          // on a phone an open product sheet lies over the deck and the dock
  $('#deck').inert = blocked || under || (state.touring && !phone()); $('#dock').inert = blocked || under;
  $('#panel').inert = phone() && document.body.dataset.sheet === 'peek';
}

// ── product sheet ────────────────────────────────────────────────────────────
function dims(p) {
  const d = p.dims_cm; if (!d) return null;
  const parts = [d.w, d.d, d.h].filter(v => v != null); if (!parts.length) return null;
  return parts.map(v => Math.round(v)).join(' × ') + ' ס״מ';
}
const LEVEL_WORD = { ok: 'תקין', warn: 'הערה', fail: 'נשבר' };
// in a sheet a note can be accepted ("we know, and we are fine with it") and un-accepted; in the dialog each row leads to its item
const note = (r, tag = 'div', attrs = '') => `<${tag} class="note ${r.level}${r.accepted ? ' kept' : ''}" ${attrs}><i class="lvl">${icon(r.accepted ? 'warn' : r.level, 14)}</i><span><b><span class="vh">${r.accepted ? '' : LEVEL_WORD[r.level] + ': '}</span>${esc(r.title)}${r.accepted ? ' · הערה שקיבלתם' : ''}</b>${esc(r.text)}${r.why ? `<small class="why"><i>למה</i>${esc(r.why)}</small>` : ''}${tag === 'div' && r.level === 'warn' ? `<button class="link" data-accept="${r.id}">קיבלנו את ההערה</button>` : tag === 'div' && r.accepted ? `<button class="link" data-accept="${r.id}">בטלו את הקבלה</button>` : ''}</span>${tag === 'button' ? `<span class="go">${icon('next', 14)}</span>` : ''}</${tag}>`;

function renderSheet() {
  const el = $('#sheet'), def = byId[state.selected]; if (!def) { el.hidden = true; return; }
  const cur = prodOf(def.id), sel = selProducts(), q = qty(def, cur);
  const all = bySlot[def.slot] || [];
  const mine = rules.filter(r => r.involves.includes(def.id)), bad = mine.filter(r => r.level !== 'ok'), keptNotes = mine.filter(r => r.accepted), fine = mine.filter(r => r.level === 'ok' && !r.accepted);
  // an alternative fixes a note when, with it in the room, that rule comes out right
  const fixes = new Map();
  if (bad.length && !def.fixed) for (const p of all) { if (p.id === cur.id) continue; const after = evaluate({ ...sel, [def.id]: p }); const f = bad.filter(r => after.find(x => x.id === r.id)?.level === 'ok'); if (f.length) fixes.set(p.id, f); }
  const noFix = bad.length && !def.fixed && !fixes.size;
  const kept = def.fixed ? [] : all.filter(p => state.saved[p.id] && p.id !== cur.id);
  if ((state.sheetFilter === 'fixes' && !fixes.size) || (state.sheetFilter === 'saved' && !kept.length)) state.sheetFilter = 'all';
  const filt = { all: () => true, fixes: p => fixes.has(p.id), saved: p => !!state.saved[p.id], cheaper: p => cost(def, p) < cost(def, cur), style: p => p.style === cur.style, stores: p => state.stores.has(p.store) }[state.sheetFilter];
  const alts = def.fixed ? [] : all.filter(p => p.id !== cur.id && filt(p));
  if (state.spot) alts.sort((a, b) => (b.id === state.spot) - (a.id === state.spot));
  const filters = [['all', 'הכל'], ...(fixes.size ? [['fixes', 'פותר את ההערה']] : []), ...(kept.length ? [['saved', `שמורים (${kept.length})`]] : []), ['cheaper', 'זול יותר'], ['style', 'אותו סגנון'], ['stores', 'החנויות שלי']];
  const spec = [
    ['מידות', dims(cur)], ['צבע', cur.color_he || cur.color_name], ['חומר', cur.material_he || (cur.material || '').split(/[;(]/)[0].trim().slice(0, 64)], ['קוד', cur.code && cur.code !== 'None' ? cur.code : null],
    ['כמות', def.kind === 'paint' ? `${q.text} · ${q.area.toFixed(0)} מ״ר` : def.id === 'backsplash' ? q.text : q.n > 1 ? q.text : null],
    ['חנות', def.fixed ? 'קיים בבית' : cur.store], ['הערה', cur.notes_he],
  ].filter(([, v]) => v);
  const asked = SHARED && SHARED.i === def.id, sent = state.approved[def.id] === cur.id ? 'ok' : state.asked[def.id] === cur.id ? 'sent' : '';
  // a redraw while a previewed alternative stands in the room puts the real product back first
  if (preview.pid && preview.pid !== cur.id && !def.kind) { stage.setRuleLines(ruleLines(def.id, rules), true); show(def, cur, { animate: false }); }
  preview.pid = null;
  const words = stateWords(def, cur), base = CONCEPTS.find(c => c.id === state.concept), basePick = base && !def.fixed ? conceptPick(def, base)?.id : null;
  const offer = state.offer?.i === def.id && state.offer.p !== cur.id ? byPid[state.offer.p] : null;
  const moved = SHARED && SHARED.i === def.id && SHARED.p0 && SHARED.p0 !== cur.id;   // whoever received the item chose another product for it
  el.hidden = false; el.setAttribute('aria-label', `${def.label}: ${title(cur)}`);
  redraw(el, () => { el.innerHTML = `
    <div class="sheet-in">
      <button class="grab" data-act="detent" aria-label="${document.body.dataset.psheet === 'full' ? 'הקטינו את דף הפריט' : 'הגדילו את דף הפריט'}"><i></i></button>
      <div class="sh-top"><p>${esc(def.label)}${words.length ? `<small>${words.join(' · ')}</small>` : ''}</p><span>${codeOf(def)}</span><div class="sh-nav"><button class="x" data-act="prev-item" aria-label="הפריט הקודם">${icon('prev', 14)}</button><button class="x" data-act="next-item" aria-label="הפריט הבא">${icon('next', 14)}</button><button class="x" data-act="close" aria-label="סגירה">${icon('close', 14)}</button></div></div>
      ${budgetStrip()}
      ${asked ? `<div class="sh-ask"><p>${state.replied || (moved ? 'בחרתם מוצר אחר. אפשר להציע אותו בחזרה' : 'נשלח אליכם לאישור')}</p>${SHARED.n ? `<p class="fine">הערה מהשולח: ${esc(String(SHARED.n).slice(0, 200))}</p>` : ''}${state.replying ? `<label class="field" for="replyNote"><span>ההערה שלכם</span><input id="replyNote" maxlength="200" autocomplete="off" enterkeyhint="send"></label><div><button class="btn primary" data-act="reply-send">שלחו את ההערה</button><button class="link" data-act="reply-cancel">ביטול</button></div>`
        : `<div>${moved ? '<button class="btn primary" data-act="reply-offer">הציעו את זה במקום</button>' : '<button class="btn primary" data-act="reply-yes">נראה לי</button>'}<button class="btn ghost" data-act="reply-note">יש לי הערה</button><button class="link" data-act="leave-shared">לעיצוב שלי</button></div>${moved || def.fixed ? '' : '<p class="fine">אפשר גם לבחור מוצר אחר מהחלופות ולהציע אותו בחזרה.</p>'}`}</div>` : ''}
      ${state.heard[def.id] ? `<div class="sh-ask"><p>הערה שחזרה אליכם</p><p class="fine">${esc(state.heard[def.id])}</p><div><button class="link" data-act="heard-ok">קראנו, אפשר להסיר</button></div></div>` : ''}
      ${offer ? `<div class="sh-ask"><p>הוצע לכם במקום</p><div class="offer" data-pid="${offer ? esc(offer.id) : ''}">${thumb(def, offer, 'sm')}<span><b>${bdi(title(offer))}</b><small>${bdi(offer.store)} · ${offer.price == null ? 'מחיר בטלפון' : money(cost(def, offer)) + ' · ' + (cost(def, offer) - cost(def, cur) ? signed(cost(def, offer) - cost(def, cur)) : 'אותו מחיר')}</small></span></div><div><button class="btn primary" data-act="take">אמצו</button><button class="btn ghost" data-act="decline">השאירו את שלי</button></div></div>` : ''}
      <div class="sh-hero">${thumb(def, cur, 'xl')}
        <div class="sh-title"><h2>${bdi(title(cur))}</h2>
          <div class="sh-price">${def.fixed ? '<b>נשאר</b>' : cur.price == null ? '<b class="tel">מחיר בטלפון</b><small>לא נכלל בסכום</small>' : `<b>${money(cost(def, cur))}</b>${q.n !== 1 ? `<small>${money(cur.price)} ל${def.id === 'backsplash' ? 'מ״ר' : def.kind === 'paint' ? 'פח' : 'יח׳'}</small>` : ''}`}
</div></div>
      </div>
      ${def.fixed ? '' : `<div class="sh-links">${cur.url ? `<a class="link" href="${esc(cur.url)}" target="_blank" rel="noopener">${cur.slot === 'paint' ? 'לעמוד הגוון באתר טמבור' : 'לעמוד המוצר ב־' + bdi(cur.store)}${icon('out', 12)}</a>` : ''}<button class="link" data-act="save" ${pressed(!!state.saved[cur.id])}>${state.saved[cur.id] ? 'שמור להשוואה · הסירו' : 'שמרו להשוואה'}</button>${kept.length ? `<button class="link" data-act="compare" aria-haspopup="dialog">השוו זה לצד זה (${kept.length + 1})</button>` : ''}</div>`}
      ${bad.length || keptNotes.length ? `<div class="notes">${[...bad, ...keptNotes].map(r => note(r)).join('')}</div>${noFix ? '<p class="fine">אף חלופה בקטלוג לא פותרת את ההערה הזו. אפשר לקבל אותה, או לפנות לפריט בהתאמה אישית מתכנית השיפוץ.</p>' : ''}` : ''}
      ${def.fixed ? '<p class="fine">הפריט הזה כבר אצלכם. הוא נכנס להדמיה כדי שהפרופורציות יהיו נכונות, ולא נספר בתקציב.</p>' : `
      <div class="sec sh-alt-h"><h3 tabindex="-1" data-fallback>חלופות אמיתיות (${alts.length})</h3>
        <span class="chips mini" role="group" aria-label="סינון חלופות">${filters.map(([k, l]) => `<button class="fchip ${state.sheetFilter === k ? 'on' : ''}" data-sfilter="${k}" ${pressed(state.sheetFilter === k)}>${l}</button>`).join('')}</span></div>
      <div class="alts">${alts.length ? alts.map(p => {
        const delta = cost(def, p) - cost(def, cur), br = wouldBreak(sel, def.id, p), fx = fixes.get(p.id);
        return `<button class="alt ${p.id === state.spot ? 'spot' : ''}" data-choose="${esc(p.id)}">${thumb(def, p)}
          <span class="r-main"><b>${bdi(title(p))}</b><small>${bdi(p.store)}${dims(p) ? ' · ' + bdi(dims(p)) : ''}${state.saved[p.id] ? ' · שמור' : ''}${p.id === basePick ? ' · בחירת הכיוון' : ''}${p.id === state.spot ? ' · מהחיפוש' : ''}</small>${br.length ? `<small class="brk">${esc(br[0].title)}: ייפגע</small>` : fx ? `<small class="fixes">פותר: ${esc(fx[0].title)}</small>` : ''}</span>
          <span class="r-price"><b>${p.price == null ? '<span class="vh">מחיר בטלפון</span>' : money(cost(def, p))}</b><small class="${delta > 0 ? 'up' : delta < 0 ? 'down' : ''}">${p.price == null ? 'מחיר בטלפון' : delta ? signed(delta) : 'אותו מחיר'}</small></span></button>`;
      }).join('') : '<p class="empty">אין חלופות בסינון הזה. <button class="link" data-sfilter="all">הציגו הכל</button></p>'}</div>`}
      <div class="sh-rest">
        <table class="spec">${spec.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${bdi(v)}</td></tr>`).join('')}</table>
        ${fine.length ? `<details class="ok-rules"><summary><i class="lvl">${icon('ok', 14)}</i>${count(fine.length, 'חוק עיצוב אחד תקין', 'חוקי עיצוב תקינים')}<u>פירוט</u></summary><div class="notes">${fine.map(r => note(r)).join('')}</div></details>` : ''}
        ${def.fixed ? '' : `<label class="field" for="itemNote"><span>הערה לפריט</span><input id="itemNote" maxlength="200" autocomplete="off" enterkeyhint="done" value="${esc(state.notes[def.id] || '')}"></label>`}
      </div>
      ${def.fixed || SHARED ? '' : `<div class="sh-actions"><button class="btn ghost" data-act="request">${icon('send')}${sent === 'ok' ? 'אושר · שלחו שוב' : sent ? 'נשלח · שלחו שוב' : 'שלחו לאישור'}</button>
          ${def.kind ? '' : `<button class="btn ghost" data-act="lock" ${pressed(!!state.locked[def.id])}>${state.locked[def.id] ? 'נעול · שחררו' : 'נעלו את הפריט'}</button>`}</div>
      <div class="sh-tail">
        <p class="fine">הקישור פותח את הפריט בתוך הדירה אצל מי שמקבל אותו.${def.kind ? '' : ' פריט נעול לא יוחלף בהתאמה לתקציב.'}</p>
        <p class="fine verified">${cur.verified ? `המחיר נקרא מעמוד המוצר ב־${esc(state.seenLabel)}.` : 'המחיר לא אומת מול עמוד המוצר.'} ${cur.color_estimated ? 'הגוון בהדמיה מוערך לפי שם הצבע.' : ''} הצורה בהדמיה היא ייצוג של המוצר במידות שלו.</p>
      </div>`}
    </div>`; });
  // on a phone the sheet first shows only as far as the alternatives
  measurePeek(); fillThumbs(el);
}
// how much of the sheet a phone shows first: as far as the alternatives. Measured while the sheet is in that state, where they are a strip
function measurePeek() {
  for (const lower of $$('#sheet .sh-rest, #sheet .sh-actions, #sheet .sh-tail')) lower.inert = phone() && document.body.dataset.psheet !== 'full';
  if (document.body.dataset.psheet === 'full') { const strip = $('#sheet .alts'); if (strip) strip.inert = false; }
  if (document.body.dataset.psheet === 'full') return;
  const el = $('#sheet'), rest = $('.sh-rest', el), px = Math.min(Math.round(innerHeight * 0.66), (rest?.offsetTop || 330) + 4), peek = px + 'px';
  el.style.setProperty('--peek-h', peek); document.documentElement.style.setProperty('--psheet', peek);
  const strip = $('.alts', el); if (strip) strip.inert = phone() && strip.offsetTop > px - 60;
}

// tell the stage which part of the screen is covered, so the room stays centred in what is left
function applyInsets(animate = true) {
  const open = !!state.selected;
  if (!phone()) return stage.setInsets(open && stage.mode !== 'walk' ? $('#sheet').offsetWidth + 16 : 0, state.touring ? 0 : $('#panel').offsetWidth + 16, animate, 0);
  let covered;
  if (open) { const sh = $('#sheet'); covered = (document.body.dataset.psheet === 'full' ? sh.offsetHeight : parseFloat(sh.style.getPropertyValue('--peek-h')) || 330) + 10; }
  else {
    const d = document.body.dataset.sheet || 'half', dockH = innerHeight - $('#dock').getBoundingClientRect().top, navH = $('#nav').offsetHeight;
    covered = dockH + navH + (d === 'peek' ? 0 : d === 'full' ? innerHeight : innerHeight * 0.38);
  }
  // the room sits a little low in the free space on a phone, which leaves head-room for the floor lettering
  stage.setInsets(0, 0, animate, Math.max(0, Math.min(covered, innerHeight * (open ? 0.7 : 0.62)) - (open ? 0 : innerHeight * 0.1)));
}

let byKeyboard = false, deckWas = null;
function select(id, { focus = true } = {}) {
  const had = state.selected, wasInSheet = $('#sheet').contains(document.activeElement);
  if (id !== had) state.spot = null;
  stage.setRuleLines(ruleLines(id, rules), true);
  state.selected = id; stage.select(id); state.sheetFilter = 'all'; $('#hoverTag').hidden = true;
  if (phone() && id && !had) { deckWas = document.body.dataset.sheet; if (deckWas !== 'peek') setDetent('peek'); }
  if (phone() && !id && had && deckWas) { setDetent(deckWas); deckWas = null; }
  if (id !== had) { document.body.dataset.psheet = 'peek'; $('#sheet').scrollTop = 0; }
  endPreview();
  if (id && focus) stage.focus(id); else if (!id && had) stage.unfocus();
  renderSheet(); $$('#panel .row').forEach(r => r.classList.toggle('on', r.dataset.pick === id));
  document.body.classList.toggle('has-sheet', !!id);
  syncInert(); applyInsets();
  if (id && byKeyboard) $('#sheet').focus({ preventScroll: true });
  if (!id && had && wasInSheet) ($(`#panel [data-pick="${had}"]`) || $('#panel')).focus({ preventScroll: true });
}

const itemOrder = () => ZONES.flatMap(z => ALL.filter(d => zoneOf(d) === z));
function stepItem(by) { const o = itemOrder(), i = o.findIndex(d => d.id === state.selected); if (i < 0) return; select(o[(i + by + o.length) % o.length].id); }
// saved products of one item side by side: picture, size, price and what each does to the design rules
function shortlistModal() {
  const def = byId[state.selected], cur = prodOf(def.id), sel = selProducts(), list = [cur, ...(bySlot[def.slot] || []).filter(p => state.saved[p.id] && p.id !== cur.id)], open = rules.filter(r => r.level !== 'ok' && r.involves.includes(def.id));
  modal(`<h2 class="ptitle">${esc(def.label)}, זה לצד זה</h2>
    <div class="side">${list.map(p => { const here = p.id === cur.id, delta = cost(def, p) - cost(def, cur), br = here ? [] : wouldBreak(sel, def.id, p), after = here || !open.length ? [] : evaluate({ ...sel, [def.id]: p }), fx = open.filter(r => after.find(x => x.id === r.id)?.level === 'ok');
      return `<div>${thumb(def, p, 'xl')}<h3>${bdi(title(p))}</h3><p>${bdi(p.store)}${dims(p) ? '<br>' + bdi(dims(p)) : ''}</p>
        <p class="side-price"><b>${p.price == null ? 'מחיר בטלפון' : money(cost(def, p))}</b>${here ? '' : `<small class="${delta > 0 ? 'up' : delta < 0 ? 'down' : ''}">${delta ? signed(delta) : 'אותו מחיר'}</small>`}</p>
        <p class="${br.length || (here && open.length) ? 'brk' : fx.length ? 'fixes' : ''}">${br.length ? esc(br[0].title) + ': ייפגע' : here ? 'בחלל עכשיו' + (open.length ? ` · ${LEVEL_WORD[open[0].level]}: ${esc(open[0].title)}` : '') : fx.length ? 'פותר: ' + esc(fx[0].title) : 'חוקי העיצוב נשמרים'}</p>
        ${here ? '' : `<button class="btn" data-take-saved="${esc(p.id)}" data-close>בחרו</button>`}</div>`; }).join('')}</div>`, list.length > 2 ? 'full' : 'wide');
}

// ── modals, toasts ───────────────────────────────────────────────────────────
let modalFrom = null;
function modal(html, cls = '') {
  const m = $('#modal'), card = $('#modalCard');
  if (m.hidden) modalFrom = document.activeElement;
  card.className = 'modal-card ' + cls; card.innerHTML = `<button class="x" data-close aria-label="סגירה">${icon('close', 14)}</button>${html}`;
  m.hidden = false; syncInert(); fillThumbs(m); (card.querySelector('[data-autofocus]') || card.querySelector('.x')).focus({ preventScroll: true });
  card.setAttribute('aria-label', card.querySelector('h2')?.innerText.replace(/\s+/g, ' ').trim() || '');
}
function trapTab(e) {
  if (e.key !== 'Tab') return; const f = $$('button, a[href], input, select, textarea, summary', $('#modalCard')).filter(x => !x.disabled && x.offsetParent !== null); if (!f.length) return;
  const first = f[0], last = f[f.length - 1], a = document.activeElement;
  if (e.shiftKey && (a === first || !$('#modalCard').contains(a))) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && (a === last || !$('#modalCard').contains(a))) { e.preventDefault(); first.focus(); }
}
function closeModal() { $('#modal').hidden = true; syncInert(); if (modalFrom?.isConnected) modalFrom.focus({ preventScroll: true }); modalFrom = null; }
function toast(text, opt = {}) {
  if (typeof opt === 'number') opt = { ms: opt };
  const box = $('#toasts'), t = document.createElement('div'), s = document.createElement('span'); t.className = 'toast'; s.textContent = text; t.append(s);
  let ms = opt.ms || 3600;
  // a message about something that went wrong stays until it is closed
  if (opt.stay) { const x = document.createElement('button'); x.className = 'tx'; x.setAttribute('aria-label', 'סגירת ההודעה'); x.innerHTML = icon('close', 14); x.addEventListener('click', () => t.remove()); t.append(x); }
  if (opt.undo || opt.redo) { const b = document.createElement('button'); b.textContent = opt.undo ? 'בטלו' : 'החזירו'; b.addEventListener('click', () => { t.remove(); (opt.undo ? undo : redo)(); }); t.append(b); ms = Math.max(ms, 6500); }
  while (box.children.length > 1) box.firstElementChild.remove();
  box.append(t); requestAnimationFrame(() => t.classList.add('in')); if (!opt.stay) setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 300); }, ms);
}

function rulesModal() {
  const s = summarize(rules), order = { fail: 0, warn: 1, ok: 2 };
  const keptN = rules.filter(r => r.accepted).length;
  modal(`<h2 class="ptitle">${s.fail ? 'יש מה לתקן' : s.warn ? (s.warn === 1 ? 'עובד, עם הערה אחת' : `עובד, עם ${s.warn} הערות`) : keptN ? (keptN === 1 ? 'עובד, עם הערה אחת שקיבלתם' : `עובד, עם ${keptN} הערות שקיבלתם`) : 'הכל במקום'}</h2>
    <p class="lead">הדמיה יפה שאי אפשר לחיות בה לא שווה כלום. כל פריט נמדד מול המידות האמיתיות של הדירה: מעברים, מרחקים ופרופורציות.</p>
    <div class="notes">${[...rules].sort((a, b) => order[a.level] - (a.accepted ? 0.5 : 0) - order[b.level] + (b.accepted ? 0.5 : 0)).map(r => note(r, 'button', `data-pick="${r.involves[0]}" data-close`)).join('')}</div>
    <p class="fine">החוקים נבדקים מחדש בכל החלפה. הספים הם כללי אצבע מקובלים בעיצוב פנים. בגרסה המלאה הם יוחלפו במאגר ידע שנבנה יחד עם מעצבת.</p>`, 'wide');
}
// help, by task: what people come to do, in the order they meet it
const HELP = [
  ['להחליף פריט', 'לחצו על רהיט, קיר או אריח בחלל, או על שורה ברשימת המוצרים. דף הפריט נפתח עם חלופות אמיתיות: מעבר מעל חלופה מציג אותה בחלל, ולחיצה בוחרת בה.', 'sofa'],
  ['למצוא מוצר מסוים', 'בלשונית ״מוצרים״ החיפוש עובר על כל הקטלוג לפי סוג רהיט, חנות, צבע או חומר. תוצאה מהקטלוג פותחת את הפריט שהיא מחליפה ומוצגת בחלל; בוחרים בה מדף הפריט.', 'search'],
  ['להשוות בין כמה אפשרויות', '״שמרו להשוואה״ בדף הפריט מסמן את המוצר. ״השוו זה לצד זה״ מציג את המסומנים יחד: תמונה, מידות, מחיר והשפעה על חוקי העיצוב.', 'sofa'],
  ['להישאר בתקציב', 'בלשונית ״תקציב״ קובעים סכום. ״התאימו לתקציב״ מחליף רהיטים ותאורה בזולים יותר בלי לשבור חוק עיצוב, ומדלג על פריט שנעלתם, אישרתם או הזמנתם.', 'budget'],
  ['להבין חוק עיצוב', 'כל בחירה נמדדת מול מידות הדירה ומסומנת תקין, הערה או נשבר, עם המידה שנמדדה והסיבה לסף. הערה פותרים בחלופה, או מקבלים כמו שהיא.', 'rules'],
  ['הדמיה ורינדור', 'ההדמיה היא המודל התלת־ממדי במידות אמיתיות. רינדור הוא צילום של ההדמיה שעבר במודל תמונה כדי להיראות כמו תצלום: המיקומים והצבעים נשמרים, פרטים קטנים עשויים להשתנות.', 'render'],
  ['להחליט יחד', '״שלחו לאישור״ יוצר קישור שפותח את הפריט בתוך הדירה אצל מי שמקבל אותו, עם ההערה שכתבתם. ״נראה לי״ חוזר אליכם כקישור שמסמן את הפריט כמאושר, ומי שקיבל יכול גם להציע מוצר אחר, שתאמצו בלחיצה.', 'sofa'],
  ['לבטל שינוי', 'כל שינוי ניתן לביטול: מהכפתור שמופיע למעלה, מההודעה שאחרי השינוי, או במקלדת.'],
];
const PHONE_HELP = ['הפאנל בטלפון', 'גררו את הפס השחור למעלה או למטה כדי לשנות את גובה הפאנל; נגיעה בלשונית הפתוחה מקפלת אותו. דף הפריט נפתח בחצי גובה, וגרירה של הכותרת שלו פותחת את כולו.'];
const KEYS = [['חיפוש', '/ · Ctrl / ⌘ + K'], ['עזרה', '?'], ['פריט קודם / הבא', '[ · ]'], ['תצוגה', '1 · 2 · 3'], ['ביטול', 'Ctrl / ⌘ + Z'], ['החזרה', 'Ctrl / ⌘ + Shift + Z'], ['הליכה', 'W A S D'], ['סיבוב המבט', 'Q / E'], ['סגירה', 'Esc']];
function helpModal() {
  modal(`<h2 class="ptitle">איך עושים מה</h2>
    <div class="faq">${[...(phone() ? [PHONE_HELP] : []), ...HELP].map(([q, a, act], i) => `<details ${i ? '' : 'open'}><summary>${q}${icon('next', 14)}</summary><p>${a}${act ? ` <button class="link" data-help="${act}" data-close aria-label="הראו לי: ${q}">הראו לי</button>` : ''}</p></details>`).join('')}</div>
    ${phone() ? '' : `<h3 class="sec keys-h"><span>קיצורי מקלדת</span></h3>
    <dl class="keys">${KEYS.map(([k, v]) => `<dt>${k}</dt><dd><bdi dir="ltr">${v}</bdi></dd>`).join('')}</dl>`}`, 'wide');
}
function helpAct(a) {
  if (a === 'sofa') briefAct('sofa'); else if (a === 'search') openSearch(); else if (a === 'budget') { setTab('budget'); if (phone()) setDetent('half'); }
  else if (a === 'rules') rulesModal(); else if (a === 'render') renders?.open();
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
    ${r ? `<figure><img src="${esc(r.src)}" alt="רינדור פוטוריאליסטי מאותה זווית"><figcaption>${renders.changed(r) ? `רינדור מלפני ${count(renders.changed(r), 'שינוי אחד', 'שינויים')} בהדמיה` : 'אותה זווית, ברינדור פוטוריאליסטי'}</figcaption></figure>` : ''}</div>`, 'full');
}
function shoppingText() {
  const lines = [`reno · דירה 73 · רשימת קניות (${state.seenLabel})`, ''];
  for (const z of ZONES) {
    lines.push(`— ${ROOM_LABEL[z]} —`);
    for (const d of ALL.filter(x => zoneOf(x) === z && !x.fixed)) { const p = prodOf(d.id); if (!p) continue; const q = qty(d, p); lines.push(`${codeOf(d)} · ${d.label}: ${p.name} | ${p.store} | ${q.unit === 'יח׳' ? '×' + q.n : (Number.isInteger(q.n) ? q.n : q.n.toFixed(1)) + ' ' + q.unit} | ${p.price == null ? 'מחיר בטלפון' : money(cost(d, p))} | ${p.url}${state.notes[d.id] ? ' | הערה: ' + state.notes[d.id] : ''}`); }
    lines.push('');
  }
  lines.push(`סה״כ: ${money(total())}`); return plain(lines.join('\n'));
}
function copyBox(text) {
  modal(`<h2 class="ptitle">העתיקו מכאן</h2><p class="lead">הדפדפן לא אפשר להעתיק אוטומטית. הטקסט מסומן: העתיקו אותו ידנית.</p><label class="vh" for="copyBox">הטקסט להעתקה</label><textarea class="copybox" id="copyBox" readonly data-autofocus>${esc(text)}</textarea>`, 'wide');
  $('#copyBox').select();
}
async function copy(text, okMsg) { try { await navigator.clipboard.writeText(text); toast(okMsg); return true; } catch { copyBox(text); return true; } }
// hands a message to the phone's own share sheet where there is one, otherwise to the clipboard; true only if it really went out
async function sendOut(text, url, okMsg) {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share(url ? { text, url } : { text }); return true; } catch (err) { if (err?.name === 'AbortError') return false; }
  }
  return copy(url ? `${text}\n${url}` : text, okMsg);
}
function shareLink(id) {
  const c = CONCEPTS.find(x => x.id === state.concept) || CONCEPTS[0];
  // the design, the item, its note, and the budget and stores it is judged against, so both sides see the same numbers
  return `${location.origin}${location.pathname}#s=${b64.en({ c: c.id, i: id, s: mineSel(), b: state.budget, ...(state.stores.size < state.allStores.length ? { st: [...state.stores] } : {}), ...(state.notes[id] ? { n: state.notes[id] } : {}) })}`;
}
async function requestApproval() {
  const d = byId[state.selected], p = prodOf(d.id);
  const ok = await sendOut(`מה דעתך? ${d.label}: ${title(p)}, ${plain(priceText(d, p))}`, shareLink(d.id), 'הקישור הועתק. מי שיפתח אותו יראה את הפריט בתוך הדירה.');
  if (ok) { state.asked[d.id] = p.id; delete state.approved[d.id]; pushFeed({ kind: 'request', id: d.id, delta: 0 }); save(); refresh(); }
}
function replyShared(yes) {
  const d = byId[state.selected], p = prodOf(d.id);
  // a yes travels back as a link too: opened by whoever asked, it marks the item approved in their own design
  sendOut(yes ? `נראה לי: ${d.label}, ${title(p)}.` : `יש לי הערה על ${d.label} (${title(p)}): `, yes ? `${location.origin}${location.pathname}#ok=${b64.en({ i: d.id, p: p.id })}` : null, 'התשובה הועתקה. הדביקו אותה בהודעה חוזרת.').then(ok => { if (ok && yes) { state.replied = 'עניתם: נראה לי'; renderSheet(); } });
}
// another product, sent back: opened by whoever asked, it waits on the item's sheet to be adopted or declined
function replyNote() {
  const d = byId[state.selected], p = prodOf(d.id), f = $('#replyNote'), text = (f?.value || '').trim(); if (!text) return f?.focus();
  sendOut(`הערה על ${d.label} (${title(p)}): ${text}`, `${location.origin}${location.pathname}#say=${b64.en({ i: d.id, p: p.id, n: text })}`, 'ההערה הועתקה. הדביקו אותה בהודעה חוזרת.').then(ok => { if (ok) { state.replied = 'עניתם בהערה'; renderSheet(); } });
  state.replying = false; renderSheet();
}
function replyOffer() {
  const d = byId[state.selected], p = prodOf(d.id);
  sendOut(`מה דעתך על זה במקום? ${d.label}: ${title(p)}, ${plain(priceText(d, p))}`, `${location.origin}${location.pathname}#take=${b64.en({ i: d.id, p: p.id })}`, 'ההצעה הועתקה. הדביקו אותה בהודעה חוזרת.').then(ok => { if (ok) { state.replied = 'הצעתם מוצר אחר'; renderSheet(); } });
}

// ── guided tour ──────────────────────────────────────────────────────────────
let tourT = 0, hintT = 0;
function startTour() {
  state.touring = true; state.tour = { i: 0, paused: false }; select(null); document.body.classList.add('touring');
  if (phone()) setDetent('peek');
  tourStep(); renderPanel(); syncInert(); applyInsets();
  if (!phone()) $('#hint [data-tour="pause"]')?.focus({ preventScroll: true });
}
function tourStep() {
  clearTimeout(tourT); if (!state.touring) return;
  const { i, paused } = state.tour, s = TOUR[i];
  if (s.time) setTime(s.time); stage.flyTo(s.view); tourHint();
  if (!paused) tourT = setTimeout(() => { if (i + 1 >= TOUR.length) return stopTour(); state.tour.i++; tourStep(); }, 6200);
}
function tourHint() {
  const { i, paused } = state.tour, h = $('#hint'); clearTimeout(hintT);
  redraw(h, () => { h.innerHTML = `<span class="h-text">${esc(TOUR[i].text)}</span>
    <span class="h-ctl"><button data-tour="prev" aria-label="התחנה הקודמת" ${i ? '' : 'disabled'}>${icon('prev')}</button><button data-tour="pause" aria-label="${paused ? 'המשיכו בסיור' : 'עצרו כאן'}">${icon(paused ? 'play' : 'pause')}</button><button data-tour="next" aria-label="${i + 1 < TOUR.length ? 'התחנה הבאה' : 'סיום הסיור'}">${icon('next')}</button><i>${i + 1}/${TOUR.length}</i><button data-tour="stop" aria-label="סיום הסיור">${icon('close')}</button></span>`; });
  h.className = 'hint pop'; h.hidden = false;
}
function stopTour() {
  if (!state.touring) return; const inHint = $('#hint').contains(document.activeElement);
  state.touring = false; clearTimeout(tourT); document.body.classList.remove('touring'); $('#hint').hidden = true; if (phone()) setDetent('half'); renderPanel(); syncInert(); applyInsets();
  if (inHint) $('#panel [data-act="tour"]')?.focus({ preventScroll: true });
}
// a passing line of guidance, such as how to move when walking starts
function hint(text, ms = 5200) { if (state.touring) return; const h = $('#hint'); h.textContent = text; h.className = 'hint plain pop'; h.hidden = false; clearTimeout(hintT); hintT = setTimeout(() => { if (!state.touring) h.hidden = true; }, ms); }

// ── dock ─────────────────────────────────────────────────────────────────────
function renderDock() { $('#rooms').innerHTML = Object.entries(VIEWS).map(([k, v]) => `<button class="rchip" data-view="${k}" aria-pressed="false">${esc(v.name)}</button>`).join(''); }
function setTime(t) {
  stage.setTime(t); document.body.dataset.time = t;
  const b = $('#timeBtn'); b.innerHTML = `${icon(t, 18)}<span>${TIMES[t]}</span>`; b.dataset.time = t; b.setAttribute('aria-label', `שעה ביום: ${TIMES[t]}. לחצו לשעה הבאה`);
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
  if (changed) applyInsets();
  if (mode === 'walk' && !walkedOnce && !state.touring) { walkedOnce = true; hint(matchMedia('(pointer: coarse)').matches ? 'געו ברצפה כדי ללכת לשם · גררו כדי להביט סביב' : 'לחצו על הרצפה כדי ללכת לשם · גררו כדי להביט סביב'); }
}

// ── events ───────────────────────────────────────────────────────────────────
let countT = 0;
function bind() {
  addEventListener('keydown', e => { if (e.key === 'Tab' || e.key === 'Enter' || e.key === ' ') byKeyboard = true; }, true);
  addEventListener('pointerdown', () => { byKeyboard = false; }, true);

  $('#nav').addEventListener('click', e => {
    if (navDragged) { navDragged = false; return; }
    if (e.target.closest('#deckGrab')) return setDetent(document.body.dataset.sheet === 'half' ? 'full' : 'half');
    const b = e.target.closest('button[data-tab]'); if (!b) return;
    if (!phone()) return setTab(b.dataset.tab);
    const open = document.body.dataset.sheet !== 'peek';
    if (open && b.dataset.tab === state.tab) return setDetent('peek');   // the open tab, tapped again, folds the sheet away
    setTab(b.dataset.tab); if (!open) setDetent('half');
  });
  // on a phone the bar can be dragged from anywhere on it: up for more of the sheet, down for less
  let navY = null, navDragged = false;
  $('#nav').addEventListener('pointerdown', e => { navY = phone() ? e.clientY : null; });
  addEventListener('pointerup', e => { if (navY == null) return; const dy = e.clientY - navY; navY = null; if (Math.abs(dy) > 24) { navDragged = true; setTimeout(() => { navDragged = false; }, 350); stepDetent(dy < 0); } });
  addEventListener('resize', () => { movePill(); syncInert(); applyInsets(false); });
  // on a phone the dock grows a second row when walking; everything above it is placed from its real height
  new ResizeObserver(() => { const s = document.documentElement.style; if (phone()) s.setProperty('--dock', $('#dock').offsetHeight + 10 + 'px'); else s.removeProperty('--dock'); if (stage) applyInsets(false); }).observe($('#dock'));
  $('#homeBtn').addEventListener('click', () => { stopTour(); stage.setMode('orbit'); });
  $('#rulesChip').addEventListener('click', rulesModal);
  $('#undoBtn').addEventListener('click', undo);
  $('#helpBtn').addEventListener('click', helpModal);
  // arrow keys step through a row of tabs or chips; in a right-to-left row the left arrow is "next"
  document.addEventListener('keydown', e => {
    if (!/^Arrow(Left|Right|Up|Down)$/.test(e.key)) return;
    const group = e.target.closest?.('.tabs, .seg, .rooms, .chips, .alts'); if (!group || !e.target.matches('button')) return;
    const vertical = group.classList.contains('alts') && !phone();
    if (vertical !== /Up|Down/.test(e.key)) return;
    const items = $$('button:not([disabled])', group), i = items.indexOf(e.target), fwd = e.key === 'ArrowLeft' || e.key === 'ArrowDown';
    const next = items[(i + (fwd ? 1 : -1) + items.length) % items.length]; if (!next) return;
    e.preventDefault(); next.focus(); if (group.classList.contains('tabs')) next.click();
  });
  $('#menu').addEventListener('click', e => { const b = e.target.closest('[data-menu]'); if (!b) return; $('#menu').hidePopover?.(); if (b.dataset.menu === 'brief') briefModal(); else if (b.dataset.menu === 'help') helpModal(); else openIntro(true); });
  $('#totalFab').addEventListener('click', () => { setTab('budget'); if (phone() && document.body.dataset.sheet === 'peek') setDetent('half'); });
  // on a phone a view control used under a fully open sheet folds the sheet, so what it changed can be seen
  const showRoom = () => { if (phone() && document.body.dataset.sheet === 'full') setDetent('half'); };
  $('#modeSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; stopTour(); if (phone() && b.dataset.mode === 'walk') setDetent('peek'); else showRoom(); stage.setMode(b.dataset.mode); });
  $('#rooms').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; stopTour(); showRoom(); stage.flyTo(b.dataset.view); });
  $('#timeBtn').addEventListener('click', e => { const k = Object.keys(TIMES); showRoom(); setTime(k[(k.indexOf(e.currentTarget.dataset.time) + 1) % k.length]); });
  $('#beforeCard').addEventListener('click', e => compareModal(e.currentTarget.dataset.view));
  $('#hint').addEventListener('click', e => {
    const b = e.target.closest('[data-tour]'); if (!b || !state.touring) return; const t = state.tour;
    if (b.dataset.tour === 'stop') return stopTour();
    if (b.dataset.tour === 'pause') { t.paused = !t.paused; return tourStep(); }
    if (b.dataset.tour === 'prev') t.i = Math.max(0, t.i - 1); else if (t.i + 1 >= TOUR.length) return stopTour(); else t.i++;
    tourStep();
  });
  $('#modal').addEventListener('keydown', trapTab);
  $('#modal').addEventListener('click', e => {
    const pick = e.target.closest('[data-pick]'), br = e.target.closest('[data-brief]'), hp = e.target.closest('[data-help]'), tk = e.target.closest('[data-take-saved]');
    if (e.target.id === 'modal' || e.target.closest('[data-close]')) closeModal();
    if (pick) { setTab('items'); select(pick.dataset.pick); }
    if (br) briefAct(br.dataset.brief);
    if (hp) helpAct(hp.dataset.help);
    if (tk && state.selected) choose(state.selected, tk.dataset.takeSaved);
  });

  $('#panel').addEventListener('click', e => {
    const t = e.target.closest('[data-concept],[data-act],[data-pick],[data-swap],[data-zone],[data-ref],[data-goto-zone],[data-bulk],[data-render],[data-revert]'); if (!t) return;
    if (t.dataset.concept) { stopTour(); if (t.dataset.concept !== state.concept) applyConcept(t.dataset.concept); }
    else if (t.dataset.pick) select(t.dataset.pick);
    else if (t.dataset.swap) {
      const p = byPid[t.dataset.swap], d = p && targetOf(p); if (!d) return;
      select(d.id); state.spot = p.id; renderSheet(); startPreview(p.id);
      requestAnimationFrame(() => { const a = $(`#sheet [data-choose="${CSS.escape(p.id)}"]`); a?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); if (byKeyboard) a?.focus({ preventScroll: true }); });
    }
    else if (t.dataset.zone) { state.zone = t.dataset.zone; renderPanel(); }
    else if (t.dataset.gotoZone) { state.zone = t.dataset.gotoZone; setTab('items'); }
    else if (t.dataset.ref) { stopTour(); stage.flyTo(t.dataset.ref); }
    else if (t.dataset.render != null) renders.openIndex(+t.dataset.render);
    else if (t.dataset.revert) choose(t.dataset.revert, t.dataset.to);
    else if (t.dataset.bulk) {
      const ids = ALL.filter(d => !d.fixed && prodOf(d.id)?.store === t.dataset.bulk && (state.status[d.id] || 0) < 2).map(d => d.id); if (!ids.length) return;
      snap(`הזמנות ${t.dataset.bulk}`); ids.forEach(id => (state.status[id] = 2)); save(); renderPanel();
      toast(`${count(ids.length, 'פריט אחד סומן', 'פריטים סומנו')} כהוזמן.${summarize(rules).fail ? ' שימו לב: חוק עיצוב נשבר, כדאי לפתור לפני שמשלמים.' : ''}`, { undo: true });
    }
    else if (t.dataset.act === 'reset-dir') {
      const c = CONCEPTS.find(x => x.id === state.concept), list = mineList(); if (!c || !list.length) return;
      snap('חזרה לבחירת הכיוון'); list.forEach((d, i) => { const p = conceptPick(d, c); state.sel[d.id] = p.id; show(d, p, { delay: i * 60 }); delete state.status[d.id]; });
      state.zone = 'all'; refresh(); save(); toast(`${count(list.length, 'פריט אחד חזר', 'פריטים חזרו')} לבחירת הכיוון.`, { undo: true });
    }
    else if (t.dataset.act === 'clear-q') { state.q = ''; renderPanel(); $('#catQ')?.focus({ preventScroll: true }); }
    else if (t.dataset.act === 'tour') (state.touring ? stopTour() : startTour());
    else if (t.dataset.act === 'fit') fitBudget();
    else if (t.dataset.act === 'rules') rulesModal();
    else if (t.dataset.act === 'copy') copy(shoppingText(), 'רשימת הקניות הועתקה, עם קישור לכל מוצר.');
    else if (t.dataset.act === 'print') printSpec();
  });
  // Escape in the search clears it first; only an empty search lets Escape go on to close things
  $('#panel').addEventListener('keydown', e => { if (e.key === 'Escape' && e.target.id === 'catQ' && state.q) { e.stopPropagation(); e.preventDefault(); state.q = ''; renderPanel(); } });
  // on a phone the keyboard takes the lower half of the screen, so a search opens the sheet all the way
  $('#panel').addEventListener('focusin', e => { if (e.target.id === 'catQ' && phone() && document.body.dataset.sheet !== 'full') setDetent('full'); });
  // a store's orders stay open across redraws once opened
  $('#panel').addEventListener('toggle', e => { const s = e.target.dataset?.storeG; if (s == null) return; e.target.open ? state.openStores.add(s) : state.openStores.delete(s); }, true);
  $('#panel').addEventListener('input', e => {
    if (e.target.id === 'catQ') { state.q = e.target.value; itemsBody.count = 0; const b = $('#itemsBody'); b.innerHTML = itemsBody(); fillThumbs(b); clearTimeout(countT); countT = setTimeout(() => { const c = $('#catCount'); if (c) c.textContent = state.q.trim() ? (itemsBody.count ? count(itemsBody.count, 'תוצאה אחת', 'תוצאות') : 'אין תוצאות') : ''; }, 500); }
    if (e.target.id === 'budget') { state.budget = +e.target.value; $('#budgetOut').textContent = money(state.budget); e.target.setAttribute('aria-valuetext', plain(money(state.budget))); renderTotals(); }
    if (e.target.dataset.labor) { const v = e.target.value.replace(/[^\d]/g, ''); if (v !== e.target.value) e.target.value = v; state.labor[e.target.dataset.labor] = v; const g = $('#grand'); if (g) g.textContent = money(total() + laborTotal()); save(); }
  });
  $('#panel').addEventListener('change', e => {
    if (e.target.id === 'budget') { save(); renderPanel(); }
    if (e.target.dataset.store) { const s = e.target.dataset.store; e.target.checked ? state.stores.add(s) : state.stores.delete(s); save(); refresh(); }
    if (e.target.dataset.status) { const id = e.target.dataset.status; snap(`סטטוס ${byId[id].label}`); state.status[id] = +e.target.value; save(); refresh(); toast(`${byId[id].label}: ${STATUS[state.status[id]]}`, { undo: true }); }
  });
  $('#sheet').addEventListener('click', e => {
    const t = e.target.closest('[data-choose],[data-act],[data-sfilter],[data-accept]'); if (!t) return;
    if (t.dataset.choose) {
      if (performance.now() - chosenAt < 500) return; chosenAt = performance.now(); preview.pid = null; previewHold = true; clearTimeout(preview.t);
      choose(state.selected, t.dataset.choose);
      if (phone() && document.body.dataset.psheet === 'full') togglePeek(false);   // the choice is made to be seen: the sheet steps down to its peek
    }   // the list shifts after a swap: a second click right away is not a choice
    else if (t.dataset.accept) { const id = t.dataset.accept; snap(state.accepted[id] ? 'ביטול קבלת הערה' : 'קבלת הערה'); state.accepted[id] ? delete state.accepted[id] : (state.accepted[id] = true); refresh(); save(); }
    else if (t.dataset.act === 'save') { const pid = prodOf(state.selected)?.id; if (!pid) return; state.saved[pid] ? delete state.saved[pid] : (state.saved[pid] = true); save(); renderSheet(); }
    else if (t.dataset.act === 'lock') { const id = state.selected; state.locked[id] ? delete state.locked[id] : (state.locked[id] = true); save(); refresh(); }
    else if (t.dataset.sfilter) { state.sheetFilter = t.dataset.sfilter; renderSheet(); }
    else if (t.dataset.act === 'close') select(null);
    else if (t.dataset.act === 'prev-item') stepItem(-1);
    else if (t.dataset.act === 'next-item') stepItem(1);
    else if (t.dataset.act === 'compare') shortlistModal();
    else if (t.dataset.act === 'reply-offer') replyOffer();
    else if (t.dataset.act === 'take') { const o = state.offer; state.offer = null; if (o) choose(o.i, o.p); }
    else if (t.dataset.act === 'decline') { state.offer = null; renderSheet(); }
    else if (t.dataset.act === 'detent') { if (t.dataset.dragged) return void delete t.dataset.dragged; togglePeek(); }
    else if (t.dataset.act === 'request') requestApproval();
    else if (t.dataset.act === 'reply-yes') replyShared(true);
    else if (t.dataset.act === 'reply-note') { state.replying = true; renderSheet(); $('#replyNote')?.focus({ preventScroll: true }); }
    else if (t.dataset.act === 'reply-cancel') { state.replying = false; renderSheet(); }
    else if (t.dataset.act === 'reply-send') replyNote();
    else if (t.dataset.act === 'heard-ok') { delete state.heard[state.selected]; save(); refresh(); }
    else if (t.dataset.act === 'leave-shared') location.href = location.pathname + location.search;
  });
  // a note on an item is kept as it is typed; the list shows it once the field is left
  $('#sheet').addEventListener('input', e => { if (e.target.id !== 'itemNote' || !state.selected) return; const v = e.target.value; v.trim() ? (state.notes[state.selected] = v) : delete state.notes[state.selected]; save(); });
  $('#sheet').addEventListener('change', e => { if (e.target.id === 'itemNote') renderPanel(); });
  // an alternative under the pointer, or under the keyboard, stands in the room until you move on; a click keeps it
  $('#sheet').addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const a = e.target.closest('.alt, .offer'); if (a) startPreview(a.dataset.choose || a.dataset.pid); });
  $('#sheet').addEventListener('pointerout', e => { if (e.pointerType !== 'mouse') return; const a = e.target.closest('.alt, .offer'); if (a && !a.contains(e.relatedTarget)) endPreview(); });
  // after a choice the list shifts under a resting pointer; nothing is previewed until the pointer really moves
  $('#sheet').addEventListener('pointermove', e => { if (previewHold && (e.movementX || e.movementY)) previewHold = false; });
  $('#sheet').addEventListener('focusin', e => { const a = e.target.closest('.alt'); if (a && byKeyboard) startPreview(a.dataset.choose); });
  $('#sheet').addEventListener('focusout', e => { if (e.target.closest('.alt')) endPreview(); });
  // the sheet's handle is redrawn with the sheet, so its drag is read on the sheet itself
  let gy = null;
  $('#sheet').addEventListener('pointerdown', e => { gy = phone() && e.target.closest('.grab, .sh-top') && !e.target.closest('.x') ? e.clientY : null; });
  $('#sheet').addEventListener('pointerup', e => { if (gy == null) return; const dy = e.clientY - gy; gy = null; if (Math.abs(dy) > 24) { const g = $('#sheet .grab'); if (g) g.dataset.dragged = '1'; togglePeek(dy < 0); } });

  addEventListener('keydown', e => {
    if ($('#intro')) return;
    if (e.key === 'Escape') { if (!$('#modal').hidden) closeModal(); else if (state.selected) select(null); else stopTour(); }
    if (!$('#modal').hidden || e.isComposing || /INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
    if ((e.metaKey || e.ctrlKey) && e.code === 'KeyZ') { e.preventDefault(); return e.shiftKey ? redo() : undo(); }
    if ((e.metaKey || e.ctrlKey) && e.code === 'KeyK') { e.preventDefault(); return openSearch(); }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Slash') { e.preventDefault(); return e.shiftKey ? helpModal() : openSearch(); }
    if (state.selected && (e.code === 'BracketRight' || e.code === 'BracketLeft')) return stepItem(e.code === 'BracketRight' ? 1 : -1);
    if (e.code === 'Digit1') stage.setMode('orbit'); if (e.code === 'Digit2') stage.setMode('walk'); if (e.code === 'Digit3') stage.setMode('plan');
  });
  addEventListener('hashchange', () => { if (/[#&](s|ok|take|say)=/.test(location.hash)) return location.reload(); routeHash(); });

  // stage → UI
  const tag = $('#hoverTag');
  stage.on('hover', (id, x, y) => {
    if (!id || !byId[id]) { tag.hidden = true; $('#gl').style.cursor = stage.mode === 'walk' ? 'crosshair' : 'grab'; return; }
    if (id === state.selected) { tag.hidden = true; $('#gl').style.cursor = 'default'; return; }   // the selected item already carries its own tag
    const d = byId[id], p = prodOf(id);
    tag.innerHTML = `<b>${esc(d.label)}</b><span>${bdi(title(p))}</span><em>${priceText(d, p)}</em>`;
    tag.hidden = false; tag.style.transform = `translate(${Math.min(innerWidth - 260, x + 16)}px, ${y + 18}px)`; $('#gl').style.cursor = 'default';
  });
  stage.on('pick', id => { stopTour(); if (id && byId[id]) { if (state.tab === 'tour' && !phone()) setTab('items'); select(id, { focus: stage.mode !== 'walk' }); clearOfSheet(id); const row = $(`#panel .row[data-pick="${id}"]`); row?.scrollIntoView({ block: 'nearest', behavior: stage.reduceMotion ? 'auto' : 'smooth' }); } else if (state.selected) select(null); });
  // dimension labels and the price tag ride on points in the room
  const dimsEl = $('#dims'); let dimList = [];
  stage.on('dims', list => {
    dimList = list;
    const sizes = list.filter(l => l.kind !== 'tag' && l.kind !== 'rule').map(l => l.text.replace(' ס״מ', ''));
    dimsEl.innerHTML = list.map(l => { if (l.kind === 'rule') return `<span class="dim gap ${l.level}" dir="rtl">${esc(l.text)}</span>`; if (l.kind !== 'tag') return `<span class="dim" dir="rtl">${esc(l.text)}</span>`; const d = byId[l.id], cur = prodOf(l.id), pv = l.id === state.selected && preview.pid && preview.pid !== cur?.id ? byPid[preview.pid] : null, p = pv || cur, w = pv ? [] : stateWords(d, cur); return `<span class="dim-tag"><i>${codeOf(d)}</i><b>${priceText(d, p)}</b>${pv ? `<em>תצוגה מקדימה${pv.price == null || d.fixed ? '' : ' · ' + (cost(d, pv) - cost(d, cur) ? signed(cost(d, pv) - cost(d, cur)) : 'אותו מחיר')}</em>` : w.length ? `<em>${w.join(' · ')}</em>` : ''}${sizes.length > 1 ? `<u>${esc(sizes.join(' × '))} ס״מ</u>` : ''}</span>`; }).join('');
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
  // type that sits straight on the room follows it: whichever of ink and warm white is readable over more of what is behind it,
  // with a margin either way so it does not flicker at the edge.
  const onRoom = [{ el: $('#brand'), dark: false }, { el: $('#roomTag'), dark: false }]; let lumAt = 0;
  const readRoom = () => { for (const w of onRoom) { if (w.el.hidden) continue; const r = w.el.getBoundingClientRect(); if (!r.width) continue; const l = stage.luminance(r); if (l == null) continue; const dark = l.inkFails > l.lightFails + (w.dark ? -0.08 : 0.08); if (dark !== w.dark) w.el.classList.toggle('on-dark', (w.dark = dark)); } };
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
let chosenAt = 0, previewHold = false;
const preview = { pid: null, t: 0 };
function startPreview(pid) {
  clearTimeout(preview.t); const def = byId[state.selected], p = byPid[pid]; if (!def || !p || def.kind || previewHold || p.id === prodOf(def.id)?.id) return;
  // the previewed product brings its own rule lines: a gap that closes or opens is seen, not only read
  preview.t = setTimeout(() => { if (preview.pid === pid) return; preview.pid = pid; stage.setRuleLines(ruleLines(def.id, evaluate({ ...selProducts(), [def.id]: p })), true); show(def, p, { animate: false }); }, 160);
}
function endPreview() {
  clearTimeout(preview.t); if (!preview.pid) return;
  preview.t = setTimeout(() => { const def = byId[state.selected]; preview.pid = null; if (def) { stage.setRuleLines(ruleLines(def.id, rules), true); show(def, prodOf(def.id), { animate: false }); } }, 80);
}
// when you pick something in the room while walking, the sheet opens beside it; if the item would sit under the sheet, the view turns to it
function clearOfSheet(id) {
  if (phone() || stage.mode !== 'walk') return; const b = stage.box(id); if (!b) return;
  const q = stage.project(b.getCenter(b.min.clone())), edge = $('#sheet').offsetWidth + 40;
  if (q.x < edge || q.x > innerWidth - $('#panel').offsetWidth - 40) stage.focus(id);
}
// a spec sheet on paper: every item with its code, as a studio would hand it over
function printSpec() {
  let el = $('#print'); if (!el) { el = document.createElement('div'); el.id = 'print'; el.className = 'print'; document.body.append(el); }
  const row = d => { const p = prodOf(d.id), q = qty(d, p); return p ? `<tr><td><bdi dir="ltr">${codeOf(d)}</bdi></td><td>${esc(d.label)}</td><td>${bdi(title(p))}<small>${bdi(p.store || '')}${p.code && p.code !== 'None' ? ' · ' + bdi(p.code) : ''}</small>${state.notes[d.id] ? `<small>הערה: ${esc(state.notes[d.id])}</small>` : ''}</td><td>${dims(p) ? bdi(dims(p)) : ''}</td><td>${d.fixed ? 'קיים' : q.text}</td><td>${d.fixed ? '' : priceText(d, p)}</td></tr>` : ''; };
  el.innerHTML = `<header><b>reno</b><span>דירה 73 · דף מפרט · ${esc(state.seenLabel)}</span></header>
    ${ZONES.map(z => `<h2>${ROOM_LABEL[z]}</h2><table><thead><tr><th>קוד</th><th>פריט</th><th>מוצר</th><th>מידות</th><th>כמות</th><th>מחיר</th></tr></thead><tbody>${ALL.filter(d => zoneOf(d) === z).map(row).join('')}</tbody></table>`).join('')}
    <footer><span>סה״כ מוצרים וחומרים${unpricedNote() ? ', בלי ' + unpricedNote() : ''}</span><b>${money(total())}</b></footer>`;
  window.print();
}
function togglePeek(up) {
  const full = document.body.dataset.psheet === 'full', next = up == null ? !full : up;
  document.body.dataset.psheet = next ? 'full' : 'peek';
  $('#sheet .grab')?.setAttribute('aria-label', next ? 'הקטינו את דף הפריט' : 'הגדילו את דף הפריט');
  if (!next) $('#sheet').scrollTop = 0;
  measurePeek(); applyInsets();
}
function briefAct(a) {
  if (a === 'rules') rulesModal(); else if (a === 'intro') openIntro(true); else if (a === 'sofa') { setTab('items'); stage.flyTo('living'); setTimeout(() => { select('sofa', { focus: false }); clearOfSheet('sofa'); }, 1900); }
  else if (a === 'paint') { setTab('items'); select('paint_tv'); } else if (a === 'custom') setTab('reno');
}
function routeHash() {
  const h = location.hash.slice(1); if (!h || SHARED) return false;
  if (VIEWS[h]) { if (stage.lastView !== h || stage.mode !== 'walk') stage.flyTo(h); return true; }
  if (h === 'plan' && stage.mode !== 'plan') { stage.setMode('plan'); return true; }
  if (h === 'dollhouse' && stage.mode !== 'orbit') { stage.setMode('orbit'); return true; }
  return h === 'plan' || h === 'dollhouse';
}
function openIntro() {
  document.body.classList.add('has-intro');
  runIntro({ state, money, onBudget: v => { state.budget = v; renderTotals(); save(); }, onStores: set => { state.stores = set; save(); refresh(); },
    onOpen: syncInert,
    onDone: () => { document.body.classList.remove('has-intro'); document.body.classList.add('ready'); setTimeout(() => { syncInert(); if (document.activeElement === document.body) $('#panel').focus({ preventScroll: true }); }, 950); stage.setMode('orbit'); setTimeout(() => hint(matchMedia('(pointer: coarse)').matches ? 'גררו כדי לסובב את הדירה · צבטו כדי להתקרב · געו ברהיט כדי להחליף אותו' : 'גררו כדי לסובב את הדירה · גלגלו כדי להתקרב · לחצו על רהיט כדי להחליף אותו', phone() ? 6500 : 10000), 1500); } });
  syncInert();
}

// ── boot ─────────────────────────────────────────────────────────────────────
async function boot() {
  drawIcons();
  await loadCatalog();
  const [y, m, d] = (state.seen || '2026-12-18').split('-'); state.seenLabel = `${+d}.${+m}.${y}`;
  stage = new Stage($('#gl')).init(); thumbs = new ThumbStudio();
  window.reno = { stage, state, choose, applyConcept, select, undo, redo };
  stage.define(INSTANCES);
  const had = restore();
  if (SHARED && CONCEPTS.some(c => c.id === SHARED.c)) {
    applyConcept(SHARED.c, { animate: false, log: false });
    for (const [id, pid] of Object.entries(SHARED.s || {})) if (byId[id] && byPid[pid] && !byId[id].fixed) { state.sel[id] = pid; show(byId[id], byPid[pid], { animate: false }); }
    if (SHARED.n && byId[SHARED.i]) state.notes[SHARED.i] = String(SHARED.n).slice(0, 200);
    if (SHARED.b >= 20000 && SHARED.b <= 140000) state.budget = +SHARED.b;
    if (Array.isArray(SHARED.st)) state.stores = new Set(SHARED.st.filter(x => state.allStores.includes(x)));
    SHARED.p0 = state.sel[SHARED.i] || null;
    // the view says whose it is: a design someone sent, where nothing is kept
    document.body.classList.add('shared'); $('.proj').innerHTML = '<b>עיצוב שנשלח אליכם</b><span>שינויים כאן לא נשמרים</span>';
  } else if (had) {
    for (const d of [...ALL].sort(surfacesFirst)) show(d, prodOf(d.id) || pickFor(d, CONCEPTS[0]), { animate: false });
    for (const d of ALL) if (!state.sel[d.id]) { const p = conceptPick(d, CONCEPTS[0]); if (p) { state.sel[d.id] = p.id; show(d, p, { animate: false }); } }
  } else applyConcept(state.concept, { animate: false, log: false });
  stage.setFloorWord(CONCEPTS.find(c => c.id === state.concept)?.name || CONCEPTS[0].name);
  window.claude?.hot?.snapshot?.(() => save());
  document.body.dataset.tab = state.tab; document.body.dataset.sheet = 'half'; document.body.dataset.psheet = 'peek';
  $$('#nav [data-tab]').forEach(b => { b.tabIndex = b.dataset.tab === state.tab ? 0 : -1; });
  rules = judge();   // known before the first click, not only after the first frame
  bind(); renderDock(); renderUndo(); renderRulesChip();
  renders = initRender({ stage, state, prodOf, modal, toast, onLoad: () => { if (state.tab === 'tour') renderPanel(); } }); setTime('sunset'); refresh();
  requestAnimationFrame(movePill); document.fonts?.ready.then(movePill);
  syncInert(); applyInsets(false);
  const routed = routeHash(); if (!routed || stage.mode === 'orbit') markMode('orbit');
  let seen = NOSAVE && !FRESH; try { seen = seen || (!FRESH && sessionStorage.getItem('reno.intro') === '1'); } catch {}
  // someone who already has a design here, or who opens an answer that came back, is not a first visit
  if (!FRESH && (had || APPROVAL || OFFER || SAY || BAD_LINK)) seen = true;
  const deep = routed && !/^#?(dollhouse)?$/.test(location.hash);
  if (deep || seen) { $('#intro').remove(); document.body.classList.add('ready'); syncInert(); } else openIntro(false);
  if (SHARED?.i && byId[SHARED.i]) setTimeout(() => { setTab('items'); select(SHARED.i); }, 600);
  if (APPROVAL && byId[APPROVAL.i] && state.sel[APPROVAL.i] === APPROVAL.p) {
    state.approved[APPROVAL.i] = APPROVAL.p; if ((state.status[APPROVAL.i] || 0) < 1) state.status[APPROVAL.i] = 1; save(); refresh();
    setTimeout(() => { setTab('items'); select(APPROVAL.i); toast(`${byId[APPROVAL.i].label}: אושר.`, { stay: true }); }, 600);
  } else if (APPROVAL && byId[APPROVAL.i]) setTimeout(() => { setTab('items'); select(APPROVAL.i); toast(`האישור שקיבלתם הוא על ${byId[APPROVAL.i].label} שכבר הוחלף, ולכן לא סומן. שלחו את הפריט הנוכחי לאישור.`, { stay: true }); }, 600);
  else if (BAD_LINK || APPROVAL || (SAY && !(byId[SAY.i] && typeof SAY.n === 'string')) || (OFFER && !(byId[OFFER.i] && byPid[OFFER.p]?.slot === byId[OFFER.i].slot))) setTimeout(() => toast('הקישור לא נפתח: חלק ממנו חסר. בקשו שישלחו אותו שוב.', { stay: true }), 1200);
  if (SAY && byId[SAY.i] && typeof SAY.n === 'string' && !SHARED) { const on = byPid[SAY.p]; state.heard[SAY.i] = (on && state.sel[SAY.i] !== on.id ? `על ${plain(title(on))}, שכבר הוחלף: ` : '') + SAY.n.slice(0, 200); save(); setTimeout(() => { setTab('items'); select(SAY.i); }, 600); }
  if (OFFER && byId[OFFER.i] && byPid[OFFER.p]?.slot === byId[OFFER.i].slot && !SHARED) { state.offer = { i: OFFER.i, p: OFFER.p }; setTimeout(() => { setTab('items'); select(OFFER.i); }, 600); }
  if ((APPROVAL || OFFER || SAY) && !SHARED) try { window.history.replaceState(null, '', location.pathname + location.search); } catch {}
}
boot().catch(err => { console.error(err); window.__bootFail?.(); });
