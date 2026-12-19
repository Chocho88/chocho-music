// reno — app shell: state, panels, product sheet, budget, rules, renovation plan.
import { Stage, ThumbStudio } from './scene.js';
import { ALL, INSTANCES, SURFACES, byId, ROOM_LABEL, zoneOf } from './placements.js';
import { evaluate, summarize, wouldBreak } from './rules.js';
import { VIEWS, ROOMS } from './apartment.js';
import { CONCEPTS, BRIEF, STORES_NOTE, TOUR } from './concepts.js';
import { runIntro } from './intro.js';
import { initRender } from './render.js';
import { icon } from './icons.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = n => '₪' + Math.round(n).toLocaleString('en-US');
const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + money(Math.abs(n));
const KEY = 'reno73.v1', OLD_KEY = 'heder73.v2';
const NOSAVE = /[?&]nosave\b/.test(location.search);   // a clean studio session that leaves the saved design alone
const ZONES = ['living', 'kitchen', 'dining', 'balcony'];
const STATUS = ['לבחור', 'אושר', 'הוזמן', 'הגיע'];

const state = {
  tab: 'tour', sel: {}, concept: 'retro', budget: 62000, stores: null, status: {}, labor: {},
  feed: [], selected: null, zone: 'all', sheetFilter: 'all', touring: false,
};
let catalog = [], bySlot = {}, byPid = {}, stage, thumbs, rules = [], renders = null;

// ── data ─────────────────────────────────────────────────────────────────────
async function loadCatalog() {
  const res = await fetch('data/catalog.json'); const data = await res.json();
  catalog = data.products; state.seen = data.seen;
  for (const p of catalog) { (bySlot[p.slot] ||= []).push(p); byPid[p.id] = p; }
  for (const k in bySlot) bySlot[k].sort((a, b) => (a.price ?? 9e9) - (b.price ?? 9e9));
  state.allStores = [...new Set(catalog.filter(p => p.store && p.price != null).map(p => p.store))].sort();
  state.stores ||= new Set(state.allStores);
}
const prodOf = id => byPid[state.sel[id]] || null;
const selProducts = () => Object.fromEntries(ALL.map(d => [d.id, prodOf(d.id)]));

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
function show(def, p, opt = {}) {
  if (!p) return;
  if (def.kind === 'paint') stage.setPaint(def.id, p.color_hex, opt.animate !== false);
  else if (def.kind === 'finish') stage.setFinish(def.id, p, opt.animate !== false);
  else stage.setProduct(def.id, p, opt);
}
function choose(id, pid, { log = true, animate = true } = {}) {
  const def = byId[id], p = byPid[pid], prev = prodOf(id); if (!def || !p || prev?.id === pid) return;
  const before = cost(def, prev);
  state.sel[id] = pid; show(def, p, { animate });
  const delta = cost(def, p) - before;
  if (log) pushFeed({ kind: 'swap', id, from: prev?.id, to: pid, delta });
  if (state.status[id] && state.status[id] > 0) state.status[id] = 0;
  refresh(); save();
}
function applyConcept(cid, { animate = true, log = true } = {}) {
  const c = CONCEPTS.find(x => x.id === cid); if (!c) return;
  const before = total(); state.concept = cid;
  const order = [...ALL].sort((a, b) => (a.kind ? 0 : 1) - (b.kind ? 0 : 1));
  order.forEach((def, i) => {
    const p = def.fixed ? (bySlot[def.slot] || [])[0] : pickFor(def, c); if (!p) return;
    state.sel[def.id] = p.id; show(def, p, { animate, delay: animate ? 120 + i * 55 : 0 });
  });
  state.status = {};
  stage.setFloorWord(c.name);
  if (log) pushFeed({ kind: 'concept', concept: cid, delta: total() - before });
  if (animate) setTimeout(refresh, 120 + order.length * 55 + 700);
  refresh(); save();
}
function pushFeed(e) { state.feed.unshift({ ...e, t: Date.now() }); state.feed = state.feed.slice(0, 40); }
function undo() {
  const e = state.feed.find(x => x.kind === 'swap' && !x.undone); if (!e || !e.from) return;
  e.undone = true; choose(e.id, e.from, { log: false }); toast('בוטל. הפריט הקודם חזר למקומו.');
}

function fitBudget() {
  const start = total(); let n = 0; const done = [];
  for (let guard = 0; guard < 40 && total() > state.budget; guard++) {
    let best = null; const sel = selProducts();
    for (const def of ALL) {
      if (def.fixed) continue; const cur = prodOf(def.id); if (!cur) continue;
      for (const alt of bySlot[def.slot] || []) {
        if (alt.price == null || !state.stores.has(alt.store)) continue;
        const save = cost(def, cur) - cost(def, alt); if (save <= 40) continue;
        if (wouldBreak(sel, def.id, alt).length) continue;
        const score = save * (alt.style === cur.style ? 1 : 0.55) / (1 + done.filter(d => d === def.id).length);
        if (!best || score > best.score) best = { def, alt, score };
      }
    }
    if (!best) break;
    state.sel[best.def.id] = best.alt.id; show(best.def, best.alt, { delay: n * 140 }); done.push(best.def.id); n++;
  }
  const saved = start - total();
  if (n) { pushFeed({ kind: 'fit', n, delta: -saved }); toast(`${n} החלפות, ${money(saved)} פחות. כל חוקי העיצוב נשמרו.`); }
  else toast(total() <= state.budget ? 'אתם כבר בתוך התקציב.' : 'לא מצאתי חלופה זולה יותר שעומדת בחוקים ובחנויות שבחרתם.');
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
let refreshT = 0;
function refresh() { cancelAnimationFrame(refreshT); refreshT = requestAnimationFrame(() => { rules = evaluate(selProducts()); renderTotals(); renderRulesChip(); renderPanel(); if (state.selected) renderSheet(); }); }

let shownTotal = 0, totalAnim = 0;
function renderTotals() {
  const t = total(), from = shownTotal, t0 = performance.now(); cancelAnimationFrame(totalAnim);
  const step = now => { const k = Math.min(1, (now - t0) / 520), e = 1 - Math.pow(1 - k, 3); shownTotal = from + (t - from) * e; $('#totalNum').textContent = money(shownTotal); if (k < 1) totalAnim = requestAnimationFrame(step); };
  totalAnim = requestAnimationFrame(step);
  const over = t - state.budget;
  $('#totalOf').textContent = over > 0 ? `${money(over)} מעל התקציב` : `נשארו ${money(-over)} מתוך ${money(state.budget)}`;
  $('#totalFab').classList.toggle('over', over > 0);
  $('#totalBar').style.width = Math.min(100, (t / state.budget) * 100) + '%';
}
function renderRulesChip() {
  const s = summarize(rules), chip = $('#rulesChip');
  chip.dataset.level = s.fail ? 'fail' : s.warn ? 'warn' : 'ok';
  chip.querySelector('span').textContent = s.fail ? `${s.fail} חוקים נשברו` : s.warn ? `${s.ok}/${s.total} חוקים · ${s.warn === 1 ? 'הערה אחת' : s.warn + ' הערות'}` : `${s.total}/${s.total} חוקי עיצוב`;
}

function conceptTotal(c) { return ALL.reduce((s, d) => s + cost(d, d.fixed ? null : pickFor(d, c)), 0); }

const panels = {
  tour() {
    return `
      <h2 class="ptitle">מה הבית הזה<br>יכול להיות</h2>
      <p class="lead">כל כיוון מורכב ממוצרים שנמכרים היום בארץ. בחרו כיוון, ואז לחצו על כל דבר בחלל כדי להחליף אותו.</p>
      <div class="concepts">${CONCEPTS.map(c => `
        <button class="concept ${state.concept === c.id ? 'on' : ''}" data-concept="${c.id}">
          <span class="pal">${c.palette.map(h => `<i style="background:${h}"></i>`).join('')}</span>
          <span class="c-body"><b>${esc(c.name)}</b><small>${esc(c.tagline)}</small></span>
          <span class="c-price">${money(conceptTotal(c))}</span>
        </button>`).join('')}
      </div>
      <button class="cta" data-act="tour">${icon('play', 16)}${state.touring ? 'עצרו את הסיור' : 'סיור מודרך בדירה'}</button>
      <div class="rule"></div>
      <h3 class="sec"><span>השראה</span><span>הלוח שהעליתם</span></h3>
      <div class="refs">${['living', 'kitchen', 'dining'].map(k => `<button data-ref="${k}"><img src="img/ref-${k}.jpg" alt="רפרנס ${esc(VIEWS[k].name)}"><span>${esc(VIEWS[k].name)}</span></button>`).join('')}</div>
      <p class="fine">הכיוון ״בורדו רטרו״ נבנה מהתמונות האלה: הפלטה, החומרים והצורות תורגמו למוצרים אמיתיים.</p>
      <div class="rule"></div>
      <dl class="keys"><dt>הליכה</dt><dd>לחיצה על הרצפה, או W A S D</dd><dt>מבט</dt><dd>גרירה · Q / E לסיבוב</dd><dt>החלפה</dt><dd>לחיצה על רהיט, קיר או אריח</dd></dl>`;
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
      <div class="chips">${[['all', 'הכל'], ...ZONES.map(z => [z, ROOM_LABEL[z]])].map(([k, l]) => `<button class="fchip ${state.zone === k ? 'on' : ''}" data-zone="${k}">${l}</button>`).join('')}</div>
      <div class="list">${groups}</div>`;
  },
  budget() {
    const t = total(), byZone = ZONES.map(z => [z, ALL.filter(d => zoneOf(d) === z).reduce((s, d) => s + cost(d, prodOf(d.id)), 0)]);
    const byStore = {}; for (const d of ALL) { const p = prodOf(d.id); if (p && !d.fixed) byStore[p.store] = (byStore[p.store] || 0) + cost(d, p); }
    const over = t - state.budget, lab = laborTotal();
    return `
      <h2 class="balance ${over > 0 ? 'over' : ''}">
        <b>${money(t)}</b>
        <span>${over > 0 ? `${money(over)} מעל התקציב` : `${money(-over)} מתחת לתקציב`}${lab ? ` · עם עבודה ${money(t + lab)}` : ''}</span>
        <small>סה״כ מוצרים וחומרים. מחירים נקראו מאתרי החנויות ב־${esc(state.seenLabel)}.</small>
      </h2>
      <label class="slider"><span>התקציב שלכם <b id="budgetOut">${money(state.budget)}</b></span>
        <input type="range" id="budget" min="20000" max="140000" step="1000" value="${state.budget}"></label>
      <button class="cta ${over > 0 ? '' : 'ghost'}" data-act="fit">התאימו לתקציב בלי לשבור חוקים</button>
      <div class="rule"></div>
      <h3 class="sec"><span>לפי חלל</span></h3>
      <div class="bars">${byZone.map(([z, v]) => `<button class="barrow" data-goto-zone="${z}"><span>${ROOM_LABEL[z]}</span><i><em style="width:${t ? (v / t) * 100 : 0}%"></em></i><b>${money(v)}</b></button>`).join('')}</div>
      <h3 class="sec"><span>לפי חנות</span><span>סמנו איפה אתם קונים</span></h3>
      <div class="stores">${state.allStores.map(s => `<label class="store ${state.stores.has(s) ? 'on' : ''}"><input type="checkbox" data-store="${esc(s)}" ${state.stores.has(s) ? 'checked' : ''}><span>${esc(s)}</span><b>${money(byStore[s] || 0)}</b></label>`).join('')}</div>
      <p class="fine">${esc(STORES_NOTE)}</p>
      <div class="rule"></div>
      <div class="sec"><h3>פעילות</h3>${state.feed.some(e => e.kind === 'swap' && !e.undone && e.from) ? '<button class="link" data-act="undo">בטלו את האחרונה</button>' : ''}</div>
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
        <li class="${s.fail ? 'bad' : 'good'}"><h4>1 · נעילת התכנון</h4><p>${s.fail ? `${s.fail} חוקי עיצוב נשברו — כדאי לפתור לפני שמזמינים.` : `${s.ok} מתוך ${s.total} חוקי עיצוב תקינים${s.warn ? `, ${s.warn} הערות לשיקולכם` : ''}.`}</p><button class="link" data-act="rules">לרשימת החוקים</button></li>
        <li><h4>2 · צבע</h4>
          ${paints.map(({ d, p, q }) => p ? `<button class="mrow" data-pick="${d.id}">${thumb(d, p, 'sm')}<span><b>${esc(d.label)}</b><small>${esc(p.name)}${p.code ? ' · ' + esc(p.code) : ''} · ${q.area.toFixed(0)} מ״ר, שתי שכבות</small></span><em>${q.n} ${q.unit}<br>${money(cost(d, p))}</em></button>` : '').join('')}
        </li>
        <li><h4>3 · חיפוי מטבח ודלפק</h4>
          ${tile ? `<button class="mrow" data-pick="backsplash">${thumb(byId.backsplash, tile, 'sm')}<span><b>${esc(tile.name)}</b><small>${tq.area.toFixed(1)} מ״ר כולל 10% פחת</small></span><em>${tile.price == null ? 'מחיר בטלפון' : money(cost(byId.backsplash, tile))}</em></button>` : ''}
          ${['kitchen_upper', 'kitchen_lower', 'handle'].map(id => { const d = byId[id], p = prodOf(id); return p ? `<button class="mrow" data-pick="${id}">${thumb(d, p, 'sm')}<span><b>${esc(d.label)}</b><small>${esc(p.name)} · ${d.count} יח׳</small></span><em>${money(cost(d, p))}</em></button>` : ''; }).join('')}
        </li>
        <li><h4>4 · חשמל ותאורה</h4><p>${lights.reduce((n, d) => n + (d.count || 1), 0)} גופי תאורה, מתוכם ${lights.filter(d => d.hang).reduce((n, d) => n + (d.count || 1), 0)} נקודות תקרה. מעל שולחן האוכל: 80 ס״מ מהמשטח.</p></li>
        <li><h4>5 · הזמנות <span>${moving}/${orders.length} בתנועה · ${done} הגיעו</span></h4>
          ${Object.entries(groups).map(([store, defs]) => `
            <h5 class="sec ord-h"><span>${esc(store)}</span><span>${defs.length} פריטים · ${money(defs.reduce((a, d) => a + cost(d, prodOf(d.id)), 0))}</span></h5>
            ${defs.map(d => { const p = prodOf(d.id); return `<div class="ord"><button class="ord-name" data-pick="${d.id}">${esc(d.label)}<small dir="${dirOf(p.name)}">${esc(p.name)}</small></button><a href="${esc(p.url)}" target="_blank" rel="noopener" title="פתיחת עמוד המוצר בחנות">לחנות</a><button class="st s${stat(d.id)}" data-status="${d.id}">${STATUS[stat(d.id)]}</button></div>`; }).join('')}`).join('')}
        </li>
        <li><h4>6 · עבודה</h4><p>לא כלולה במחירים. הוסיפו הצעות מחיר כדי לראות תמונה מלאה:</p>
          <div class="labor">${[['paint', 'צבעי'], ['tile', 'רצף'], ['elec', 'חשמלאי'], ['carp', 'נגר / הרכבות']].map(([k, l]) => `<label for="lab-${k}"><span>${l}</span><input id="lab-${k}" inputmode="numeric" data-labor="${k}" placeholder="₪" value="${esc(state.labor[k] ?? '')}"></label>`).join('')}</div>
          <p class="sum"><span>מוצרים, חומרים ועבודה</span><b id="grand">${money(total() + laborTotal())}</b></p>
        </li>
      </ol>
      <button class="cta" data-act="copy">העתיקו רשימת קניות</button>
      <button class="cta ghost" data-act="custom">צריכים פריט בהתאמה אישית?</button>`;
  },
};

// a name with no Hebrew in it is laid out left to right, so a long one loses its end, not its beginning
const dirOf = s => (/[\u0590-\u05FF]/.test(s || '') ? 'rtl' : 'ltr');
function itemRow(d) {
  const p = prodOf(d.id); if (!p) return '';
  const q = qty(d, p), bad = rules.filter(r => r.level !== 'ok' && r.involves.includes(d.id));
  const off = !d.fixed && p.store && !state.stores.has(p.store);
  return `<button class="row ${state.selected === d.id ? 'on' : ''}" data-pick="${d.id}">
    ${thumb(d, p)}
    <span class="r-main"><b>${esc(d.label)}${q.n > 1 && q.unit === 'יח׳' ? ` <i>×${q.n}</i>` : ''}</b><small dir="${dirOf(p.name)}">${esc(p.name)}</small><small class="st-line">${d.fixed ? 'קיים · נשאר בבית' : esc(p.store)}${bad.length ? ` · <u class="${bad.some(b => b.level === 'fail') ? 'fail' : 'warn'}">${esc(bad[0].title)}</u>` : ''}${off ? ' · <u class="warn">חנות לא מסומנת</u>' : ''}</small></span>
    <span class="r-price">${d.fixed ? '—' : p.price == null ? '<small>מחיר בטלפון</small>' : money(cost(d, p))}</span></button>`;
}
function ago(t) { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'עכשיו' : m < 60 ? `לפני ${m} דק׳` : m < 1440 ? `לפני ${Math.round(m / 60)} שע׳` : `לפני ${Math.round(m / 1440)} ימים`; }
function feedRow(e) {
  let who = '', what = '', av = '';
  if (e.kind === 'swap') { const d = byId[e.id], a = byPid[e.from], b = byPid[e.to]; if (!d || !b) return ''; av = thumb(d, b, 'sm'); who = `החלפתם ${esc(d.label)}`; what = `${a ? esc(short(a.name)) + ' ' + icon('to', 12) + ' ' : ''}${esc(short(b.name))}`; }
  if (e.kind === 'concept') { const c = CONCEPTS.find(x => x.id === e.concept); av = `<span class="th sm pal2">${(c?.palette || []).slice(0, 3).map(h => `<i style="background:${h}"></i>`).join('')}</span>`; who = `עברתם לכיוון ״${esc(c?.name)}״`; what = `${ALL.filter(d => !d.fixed).length} פריטים הוחלפו יחד`; }
  if (e.kind === 'fit') { av = `<span class="th sm glyph">${icon('fit')}</span>`; who = 'reno התאים לתקציב'; what = `${e.n === 1 ? 'החלפה אחת' : e.n + ' החלפות'}, בלי לשבור חוקי עיצוב`; }
  if (e.kind === 'request') { const d = byId[e.id]; av = `<span class="th sm glyph">${icon('ask')}</span>`; who = `ביקשתם אישור על ${esc(d?.label)}`; what = 'הקישור הועתק — ממתין לתשובה'; }
  const cls = e.delta > 0 ? 'up' : e.delta < 0 ? 'down' : '';
  return `<div class="fd ${e.undone ? 'undone' : ''}">${av}<span class="fd-main"><b>${who}</b><small>${what}</small><small class="when">${ago(e.t)}${e.undone ? ' · בוטל' : ''}</small></span><span class="amt ${cls}">${e.delta ? signed(e.delta) : ''}</span></div>`;
}
const codeOf = def => `${zoneOf(def).slice(0, 2).toUpperCase()}-${String(ALL.indexOf(def) + 1).padStart(2, '0')}`;
const short = n => { const s = String(n).split(/[,،]| - /)[0].trim(); return s.length > 34 ? s.slice(0, 32) + '…' : s; };

function renderPanel() {
  const el = $('#panel'), y = el.scrollTop;
  el.innerHTML = `<div class="panel-in">${panels[state.tab]()}</div>`; el.dataset.tab = state.tab; el.scrollTop = y;
  fillThumbs(el);
}
function setTab(tab) {
  state.tab = tab; $('#panel').scrollTop = 0;
  const btns = $$('#nav button'); btns.forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  movePill(); renderPanel();
}
function movePill() {
  const on = $('#nav button.on'), bg = $('#nav .pill-bg'); if (!on) return;
  bg.style.width = on.offsetWidth + 'px'; bg.style.transform = `translateX(${on.offsetLeft - $('#nav').clientWidth + on.offsetWidth + ($('#nav').clientWidth - on.offsetLeft - on.offsetWidth) * 0}px)`;
  bg.style.left = '0'; bg.style.transform = `translateX(${on.offsetLeft}px)`;
}

// ── product sheet ────────────────────────────────────────────────────────────
function dims(p) {
  const d = p.dims_cm; if (!d) return null;
  const parts = [d.w, d.d, d.h].filter(v => v != null); if (!parts.length) return null;
  return parts.map(v => Math.round(v)).join(' × ') + ' ס״מ';
}
function renderSheet() {
  const el = $('#sheet'), def = byId[state.selected]; if (!def) { el.hidden = true; return; }
  const cur = prodOf(def.id), sel = selProducts(), q = qty(def, cur);
  const all = (bySlot[def.slot] || []);
  const filt = { all: () => true, cheaper: p => cost(def, p) < cost(def, cur), style: p => p.style === cur.style, stores: p => state.stores.has(p.store) }[state.sheetFilter];
  const alts = def.fixed ? [] : all.filter(p => p.id !== cur.id && filt(p));
  const myRules = rules.filter(r => r.involves.includes(def.id));
  const code = `HD-73 / ${codeOf(def)}`;
  const spec = [
    ['מידות', dims(cur)], ['צבע', cur.color_name], ['חומר', (cur.material || '').split(/[;(]/)[0].trim().slice(0, 64)], ['קוד', cur.code],
    ['כמות', def.kind === 'paint' ? `${q.n} ${q.unit} · ${q.area.toFixed(0)} מ״ר` : def.id === 'backsplash' ? `${q.area.toFixed(1)} מ״ר` : q.n > 1 ? `${q.n} ${q.unit}` : null],
    ['חנות', def.fixed ? 'קיים בבית' : cur.store], ['הערה', cur.notes_he],
  ].filter(([, v]) => v);
  el.hidden = false;
  el.innerHTML = `
    <div class="sheet-in">
      <div class="sh-top"><b>${esc(def.label)}</b><span>${code}</span><button class="x" data-act="close" aria-label="סגירה">${icon('close', 14)}</button></div>
      <div class="sh-hero">${thumb(def, cur, 'xl')}
        <div class="sh-title"><h3>${esc(cur.name)}</h3>
          <div class="sh-price">${def.fixed ? '<b>נשאר</b>' : cur.price == null ? '<b class="tel">מחיר בטלפון</b><small>לא נכלל בסכום</small>' : `<b>${money(cost(def, cur))}</b>${q.n !== 1 ? `<small>${money(cur.price)} ל${def.id === 'backsplash' ? 'מ״ר' : def.kind === 'paint' ? 'פח' : 'יח׳'}</small>` : ''}`}</div></div>
      </div>
      <table class="spec">${spec.map(([k, v]) => `<tr><th>${k}</th><td>${esc(v)}</td></tr>`).join('')}</table>
      ${myRules.length ? `<div class="sh-rules">${myRules.map(r => `<div class="rl ${r.level}"><i></i><span><b>${esc(r.title)}</b>${esc(r.text)}</span></div>`).join('')}</div>` : ''}
      ${def.fixed ? '<p class="fine">הפריט הזה כבר אצלכם. הוא נכנס להדמיה כדי שהפרופורציות יהיו נכונות, ולא נספר בתקציב.</p>' : `
      <div class="sh-actions">
        <a class="btn" href="${esc(cur.url)}" target="_blank" rel="noopener">${cur.slot === 'paint' ? 'לעמוד הגוון באתר טמבור' : 'לעמוד המוצר ב־' + esc(cur.store)}${icon('out', 14)}</a>
        <button class="btn ghost" data-act="request">בקשו אישור</button>
      </div>
      <p class="fine verified">${cur.verified ? `המחיר נקרא מעמוד המוצר ב־${esc(state.seenLabel)}.` : 'המחיר לא אומת מול עמוד המוצר.'} ${cur.color_estimated ? 'הגוון בהדמיה מוערך לפי שם הצבע.' : ''}</p>
      <div class="sec sh-alt-h"><h4>חלופות אמיתיות (${alts.length})</h4>
        <span class="chips mini">${[['all', 'הכל'], ['cheaper', 'זול יותר'], ['style', 'אותו סגנון'], ['stores', 'החנויות שלי']].map(([k, l]) => `<button class="fchip ${state.sheetFilter === k ? 'on' : ''}" data-sfilter="${k}">${l}</button>`).join('')}</span></div>
      <div class="alts">${alts.length ? alts.map(p => {
        const delta = cost(def, p) - cost(def, cur), br = wouldBreak(sel, def.id, p);
        return `<button class="alt" data-choose="${esc(p.id)}">${thumb(def, p)}
          <span class="r-main"><b>${esc(short(p.name))}</b><small>${esc(p.store)}${dims(p) ? ' · ' + dims(p) : ''}</small>${br.length ? `<small class="brk">${esc(br[0].title)}: ייפגע</small>` : ''}</span>
          <span class="r-price"><b>${p.price == null ? '—' : money(cost(def, p))}</b><small class="${delta > 0 ? 'up' : delta < 0 ? 'down' : ''}">${p.price == null ? '' : delta ? signed(delta) : 'אותו מחיר'}</small></span></button>`;
      }).join('') : '<p class="empty">אין חלופות בסינון הזה. נסו ״הכל״.</p>'}</div>`}
    </div>`;
  fillThumbs(el);
}
// tell the stage which part of the screen is covered, so the room stays centred in what is left
function applyInsets(sheetOpen, animate = true) {
  const wide = innerWidth > 900;
  // on a phone the room sits a little low in the space above the panel, leaving its head-room for the floor lettering
  const bottom = wide ? 0 : Math.max(0, innerHeight - $('#panel').getBoundingClientRect().top - innerHeight * 0.12);
  stage.setInsets(sheetOpen && wide ? $('#sheet').offsetWidth + 16 : 0, wide ? $('#panel').offsetWidth + 16 : 0, animate, bottom);
}
function select(id, { focus = true } = {}) {
  state.selected = id; stage.select(id); state.sheetFilter = 'all';
  if (id && focus) stage.focus(id);
  renderSheet(); $$('#panel .row').forEach(r => r.classList.toggle('on', r.dataset.pick === id));
  document.body.classList.toggle('has-sheet', !!id);
  applyInsets(!!id);
}

// ── modals, toasts ───────────────────────────────────────────────────────────
let modalFrom = null;
function modal(html, cls = '') {
  const m = $('#modal'), card = $('#modalCard');
  if (m.hidden) modalFrom = document.activeElement;
  card.className = 'modal-card ' + cls; card.innerHTML = `<button class="x" data-close aria-label="סגירה">${icon('close', 14)}</button>${html}`;
  m.hidden = false; fillThumbs(m); card.querySelector('.x').focus({ preventScroll: true });
  card.setAttribute('aria-label', card.querySelector('h2')?.innerText.replace(/\s+/g, ' ').trim() || '');
}
function closeModal() { $('#modal').hidden = true; if (modalFrom?.isConnected) modalFrom.focus({ preventScroll: true }); modalFrom = null; }
function toast(text, ms = 3400) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = text; $('#toasts').append(t); requestAnimationFrame(() => t.classList.add('in')); setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 300); }, ms); }

function rulesModal() {
  const s = summarize(rules);
  modal(`<h2 class="ptitle">${s.fail ? 'יש מה לתקן' : s.warn ? (s.warn === 1 ? 'עובד, עם הערה אחת' : `עובד, עם ${s.warn} הערות`) : 'הכל במקום'}</h2>
    <p class="lead">הדמיה יפה שאי אפשר לחיות בה לא שווה כלום. כל פריט נמדד מול המידות האמיתיות של הדירה: מעברים, מרחקים ופרופורציות.</p>
    <div class="rules-list">${rules.map(r => `<button class="rl ${r.level}" data-pick="${r.involves[0]}" data-close><i></i><span><b>${esc(r.title)}</b>${esc(r.text)}</span></button>`).join('')}</div>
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
  modal(`<h2 class="sec"><span>${esc(v.name)}</span><span>לפני · השראה · עכשיו${r ? ' · רינדור' : ''}</span></h2>
    <div class="cmp ${r ? 'four' : ''}"><figure><img src="${v.before}" alt="לפני"><figcaption>לפני: הצילום שלכם</figcaption></figure>
    <figure><img src="${v.ref}" alt="השראה"><figcaption>ההשראה שהעליתם</figcaption></figure>
    <figure><img src="${live}" alt="הדמיה חיה"><figcaption>ההדמיה שלכם כרגע. כל פריט בה נמכר בחנות</figcaption></figure>
    ${r ? `<figure><img src="${esc(r.src)}" alt="רינדור פוטוריאליסטי"><figcaption>אותה זווית, ברינדור פוטוריאליסטי</figcaption></figure>` : ''}</div>`, 'full');
}
function shoppingText() {
  const lines = [`reno · דירה 73 · רשימת קניות (${state.seenLabel})`, ''];
  for (const z of ZONES) {
    lines.push(`— ${ROOM_LABEL[z]} —`);
    for (const d of ALL.filter(x => zoneOf(x) === z && !x.fixed)) { const p = prodOf(d.id); if (!p) continue; const q = qty(d, p); lines.push(`${d.label}: ${p.name} | ${p.store} | ${q.unit === 'יח׳' ? '×' + q.n : q.n.toFixed ? (Number.isInteger(q.n) ? q.n : q.n.toFixed(1)) + ' ' + q.unit : ''} | ${money(cost(d, p))} | ${p.url}`); }
    lines.push('');
  }
  lines.push(`סה״כ: ${money(total())}`); return lines.join('\n');
}
async function copy(text, okMsg) { try { await navigator.clipboard.writeText(text); toast(okMsg); } catch { modal(`<h2 class="ptitle">העתיקו מכאן</h2><textarea class="copybox" readonly>${esc(text)}</textarea>`, 'wide'); } }

// ── guided tour ──────────────────────────────────────────────────────────────
let tourT = 0;
function startTour() {
  state.touring = true; let i = 0; select(null);
  const step = () => {
    if (!state.touring) return; const s = TOUR[i % TOUR.length];
    if (s.time) setTime(s.time); stage.flyTo(s.view); caption(s.text);
    i++; if (i >= TOUR.length) { tourT = setTimeout(stopTour, 6200); return; }
    tourT = setTimeout(step, 6200);
  };
  step(); renderPanel();
}
function stopTour() { if (!state.touring) return; state.touring = false; clearTimeout(tourT); caption(null); renderPanel(); }
function caption(text) { const h = $('#hint'); if (!text) { h.hidden = true; return; } h.textContent = text; h.hidden = false; h.classList.remove('pop'); void h.offsetWidth; h.classList.add('pop'); }

// ── dock ─────────────────────────────────────────────────────────────────────
function renderDock() { $('#rooms').innerHTML = Object.entries(VIEWS).map(([k, v]) => `<button class="rchip" data-view="${k}">${esc(v.name)}</button>`).join(''); }
function setTime(t) { stage.setTime(t); $$('#timeSeg button').forEach(b => b.classList.toggle('on', b.dataset.time === t)); document.body.dataset.time = t; }
function markMode(mode, view) {
  $$('#modeSeg button').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
  $$('#rooms .rchip').forEach(b => b.classList.toggle('on', mode === 'walk' && b.dataset.view === view));
  document.body.dataset.mode = mode;
  const v = mode === 'walk' ? VIEWS[view] : null, card = $('#beforeCard');
  if (v?.before) { $('#beforeImg').src = v.before; card.dataset.view = view; card.hidden = false; } else card.hidden = true;
  const name = mode === 'walk' ? view : mode === 'plan' ? 'plan' : 'dollhouse';
  if (name && location.hash.slice(1) !== name) { try { history.replaceState(null, '', '#' + name); } catch {} }
  document.title = `reno — דירה 73 · ${mode === 'walk' ? (VIEWS[view]?.name || 'הליכה') : mode === 'plan' ? 'תכנית' : 'מבט־על'}`;
}

// ── events ───────────────────────────────────────────────────────────────────
function bind() {
  $('#nav').addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (b) setTab(b.dataset.tab); });
  addEventListener('resize', movePill);
  $('#homeBtn').addEventListener('click', () => { stopTour(); stage.setMode('orbit'); });
  $('#rulesChip').addEventListener('click', rulesModal);
  $('#briefBtn').addEventListener('click', briefModal);
  $('#introBtn').addEventListener('click', () => openIntro(true));
  $('#totalFab').addEventListener('click', () => setTab('budget'));
  $('#modeSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; stopTour(); stage.setMode(b.dataset.mode); });
  $('#rooms').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; stopTour(); stage.flyTo(b.dataset.view); });
  $('#timeSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setTime(b.dataset.time); });
  $('#beforeCard').addEventListener('click', e => compareModal(e.currentTarget.dataset.view));
  $('#modal').addEventListener('click', e => {
    const pick = e.target.closest('[data-pick]'), br = e.target.closest('[data-brief]');
    if (e.target.id === 'modal' || e.target.closest('[data-close]')) closeModal();
    if (pick) { setTab('items'); select(pick.dataset.pick); }
    if (br) briefAct(br.dataset.brief);
  });

  $('#panel').addEventListener('click', e => {
    const t = e.target.closest('[data-concept],[data-act],[data-pick],[data-zone],[data-ref],[data-goto-zone],[data-status]'); if (!t) return;
    if (t.dataset.concept) { stopTour(); applyConcept(t.dataset.concept); toast(`״${CONCEPTS.find(c => c.id === t.dataset.concept).name}״ — כל הדירה התחלפה. לחצו על כל פריט כדי לשנות.`); }
    else if (t.dataset.pick) select(t.dataset.pick);
    else if (t.dataset.zone) { state.zone = t.dataset.zone; renderPanel(); }
    else if (t.dataset.gotoZone) { state.zone = t.dataset.gotoZone; setTab('items'); }
    else if (t.dataset.ref) { stopTour(); stage.flyTo(t.dataset.ref); }
    else if (t.dataset.status) { const id = t.dataset.status; state.status[id] = ((state.status[id] || 0) + 1) % 4; save(); renderPanel(); }
    else if (t.dataset.act === 'tour') (state.touring ? stopTour() : startTour());
    else if (t.dataset.act === 'fit') fitBudget();
    else if (t.dataset.act === 'undo') undo();
    else if (t.dataset.act === 'rules') rulesModal();
    else if (t.dataset.act === 'copy') copy(shoppingText(), 'רשימת הקניות הועתקה, עם קישור לכל מוצר.');
    else if (t.dataset.act === 'custom') modal(`<h2 class="ptitle">פריט שאין בחנות</h2><p class="lead">נגרות בהתאמה, ריפוד מחדש או ליווי של מעצבת: מכאן נעביר את המידות, הצבעים וההדמיה לבעל מקצוע. החיבור הזה עדיין לא פעיל בדמו.</p>`);
  });
  $('#panel').addEventListener('input', e => {
    if (e.target.id === 'budget') { state.budget = +e.target.value; $('#budgetOut').textContent = money(state.budget); renderTotals(); }
    if (e.target.dataset.labor) { state.labor[e.target.dataset.labor] = e.target.value.replace(/[^\d]/g, ''); const g = $('#grand'); if (g) g.textContent = money(total() + laborTotal()); save(); }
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
    else if (t.dataset.act === 'request') { const d = byId[state.selected], p = prodOf(d.id); copy(`מה דעתך? ${d.label} לדירה: ${p.name}, ${money(cost(d, p))} — ${p.url}`, 'הודעה עם קישור למוצר הועתקה. הדביקו אותה למי שצריך לאשר.'); pushFeed({ kind: 'request', id: d.id, delta: 0 }); save(); if (state.tab === 'budget') renderPanel(); }
  });

  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!$('#modal').hidden) closeModal(); else if (state.selected) select(null); else stopTour(); }
    if (e.key === 'Tab' && !$('#modal').hidden) {      // keep the keyboard inside an open dialog
      const f = $$('#modalCard button, #modalCard a[href], #modalCard input, #modalCard textarea'), first = f[0], last = f[f.length - 1];
      if (!$('#modalCard').contains(document.activeElement)) { e.preventDefault(); first?.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    if (e.isComposing || /INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
    if (e.code === 'Digit1') stage.setMode('orbit'); if (e.code === 'Digit2') stage.setMode('walk'); if (e.code === 'Digit3') stage.setMode('plan');
    if ((e.metaKey || e.ctrlKey) && e.code === 'KeyZ') { e.preventDefault(); undo(); }
  });
  addEventListener('hashchange', () => routeHash());

  // stage → UI
  const tag = $('#hoverTag');
  stage.on('hover', (id, x, y) => {
    if (!id || !byId[id]) { tag.hidden = true; $('#gl').style.cursor = stage.mode === 'walk' ? 'crosshair' : 'grab'; return; }
    const d = byId[id], p = prodOf(id);
    tag.innerHTML = `<b>${esc(d.label)}</b><span>${esc(short(p?.name || ''))}</span><em>${d.fixed ? 'קיים' : p?.price == null ? 'מחיר בטלפון' : money(cost(d, p))}</em>`;
    tag.hidden = false; tag.style.transform = `translate(${Math.min(innerWidth - 260, x + 16)}px, ${y + 18}px)`; $('#gl').style.cursor = 'default';
  });
  stage.on('pick', id => { stopTour(); if (id && byId[id]) { if (state.tab === 'tour') setTab('items'); select(id, { focus: false }); const row = $(`#panel .row[data-pick="${id}"]`); row?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } else if (state.selected) select(null); });
  // dimension labels and the price tag ride on points in the room
  const dimsEl = $('#dims'); let dimList = [];
  stage.on('dims', list => {
    dimList = list;
    const sizes = list.filter(l => l.kind !== 'tag').map(l => l.text.replace(' ס״מ', ''));
    dimsEl.innerHTML = list.map(l => { if (l.kind !== 'tag') return `<span class="dim" dir="rtl">${esc(l.text)}</span>`; const d = byId[l.id], p = prodOf(l.id); return `<span class="dim-tag"><i>${codeOf(d)}</i><b>${p?.price == null ? 'מחיר בטלפון' : money(cost(d, p))}</b>${sizes.length > 1 ? `<u>${esc(sizes.join(' × '))} ס״מ</u>` : ''}</span>`; }).join('');
  });
  // the wordmark and the project line sit straight on the room, so they follow it: light type over a dark picture, ink over a light one.
  // The two thresholds are either side of the point where both colours contrast equally, so it does not flicker at the edge.
  const brandEl = $('.brand'); let lumAt = 0, onDark = false;
  stage.on('frame', () => {
    const now = performance.now(); if (now - lumAt < 280) return; lumAt = now;
    const l = stage.luminance(brandEl.getBoundingClientRect()); if (l == null) return;
    const dark = onDark ? l < 0.24 : l < 0.16;
    if (dark !== onDark) document.body.classList.toggle('on-dark', onDark = dark);
  });
  let dimsFolded = false;
  stage.on('frame', () => {
    if (!dimList.length) return; const els = dimsEl.children, pts = [];
    for (let i = 0; i < els.length; i++) { const q = pts[i] = stage.project(dimList[i].pos); els[i].style.visibility = q.behind ? 'hidden' : 'visible'; els[i].style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px) translate(-50%, ${dimList[i].kind === 'tag' ? '-100%' : '-50%'})`; }
    // an item that is small on screen would get its labels on top of each other: fold the sizes into the tag instead
    const k = dimsFolded ? 1.25 : 1; let hit = false;
    for (let i = 0; i < pts.length && !hit; i++) for (let j = i + 1; j < pts.length; j++) {
      if (dimList[i].kind === 'tag' || dimList[j].kind === 'tag') continue;
      if (Math.abs(pts[i].x - pts[j].x) < 66 * k && Math.abs(pts[i].y - pts[j].y) < 26 * k) { hit = true; break; }
    }
    if (hit !== dimsFolded) dimsEl.classList.toggle('folded', dimsFolded = hit);
  });
  stage.on('mode', mode => markMode(mode, stage.lastView));
  stage.on('view', key => markMode('walk', key));
  stage.on('walkto', () => { stopTour(); $$('#rooms .rchip').forEach(b => b.classList.remove('on')); $('#beforeCard').hidden = true; renders?.paint(); });
  stage.on('settled', () => renders?.paint());
  let roomT = 0;
  stage.on('room', r => {
    const el = $('#roomTag'); if (!r || stage.mode !== 'walk') { el.hidden = true; return; }
    const inKitchen = r.id === 'living' && stage.camera.position.x > 4.6;
    el.innerHTML = `<b>${esc(inKitchen ? 'מטבח' : r.name)}</b><span>${inKitchen ? 'פתוח לסלון' : r.area.toFixed(1) + ' מ״ר'}${r.designed ? '' : ' · טרם עוצב, בשלב הבא'}</span>`;
    el.hidden = false; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); clearTimeout(roomT); roomT = setTimeout(() => (el.hidden = true), 2600);
  });
}
function briefAct(a) {
  if (a === 'rules') rulesModal(); else if (a === 'intro') openIntro(true); else if (a === 'sofa') { setTab('items'); stage.flyTo('living'); setTimeout(() => select('sofa', { focus: false }), 900); }
  else if (a === 'paint') { setTab('items'); select('paint_tv'); } else if (a === 'custom') setTab('reno');
}
function routeHash() {
  const h = location.hash.slice(1); if (!h) return false;
  if (VIEWS[h]) { if (stage.lastView !== h || stage.mode !== 'walk') stage.flyTo(h); return true; }
  if (h === 'plan' && stage.mode !== 'plan') { stage.setMode('plan'); return true; }
  if (h === 'dollhouse' && stage.mode !== 'orbit') { stage.setMode('orbit'); return true; }
  return h === 'plan' || h === 'dollhouse';
}
function openIntro(force) {
  runIntro({ force, state, money, onBudget: v => { state.budget = v; renderTotals(); save(); }, onStores: set => { state.stores = set; save(); refresh(); },
    onDone: () => { document.body.classList.add('ready'); stage.setMode('orbit'); setTimeout(() => toast('לחצו על כל רהיט, קיר או אריח כדי להחליף אותו במוצר אמיתי אחר.', 5200), 1500); } });
}

// ── boot ─────────────────────────────────────────────────────────────────────
async function boot() {
  await loadCatalog();
  const [y, m, d] = (state.seen || '2026-12-18').split('-'); state.seenLabel = `${+d}.${+m}.${y}`;
  stage = new Stage($('#gl')).init(); thumbs = new ThumbStudio();
  window.reno = { stage, state, choose, applyConcept, select };
  stage.define(INSTANCES);
  const had = restore();
  if (had) { for (const d of [...ALL].sort((a, b) => (a.kind ? 0 : 1) - (b.kind ? 0 : 1))) show(d, prodOf(d.id) || pickFor(d, CONCEPTS[0]), { animate: false }); for (const d of ALL) if (!state.sel[d.id]) { const p = d.fixed ? (bySlot[d.slot] || [])[0] : pickFor(d, CONCEPTS[0]); if (p) { state.sel[d.id] = p.id; show(d, p, { animate: false }); } } }
  else applyConcept(state.concept, { animate: false, log: false });
  stage.setFloorWord(CONCEPTS.find(c => c.id === state.concept)?.name || CONCEPTS[0].name);
  if (!state.feed.length) pushFeed({ kind: 'concept', concept: state.concept, delta: 0 });
  window.claude?.hot?.snapshot?.(() => save());
  bind(); renderDock();
  renders = initRender({ stage, state, prodOf, modal, toast }); setTime('sunset'); refresh();
  requestAnimationFrame(movePill); document.fonts?.ready.then(movePill);
  applyInsets(false, false); addEventListener('resize', () => applyInsets(!!state.selected, false));
  const routed = routeHash(); if (!routed || stage.mode === 'orbit') markMode('orbit');
  let seen = NOSAVE; try { seen = seen || sessionStorage.getItem('reno.intro') === '1'; } catch {}
  if (routed || seen) { $('#intro').remove(); document.body.classList.add('ready'); } else openIntro(false);
}
boot().catch(err => { console.error(err); document.body.insertAdjacentHTML('beforeend', `<pre class="fatal">${esc(err.stack || err)}</pre>`); });
