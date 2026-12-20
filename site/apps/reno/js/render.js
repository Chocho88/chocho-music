// Photoreal renders: a still of the 3D view is re-rendered by an image model, keeping every product in place.
// renders/manifest.json lists finished renders; each one remembers which products were in the room when it was made,
// so the UI can say when a render no longer matches the current design.
import { VIEWS } from './apartment.js';
import { ALL } from './placements.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const NOUN = {
  sofa: 'corner sofa', armchair: 'lounge chair', coffee_table: 'coffee table', tv_console: 'TV console', rug: 'rug', throw_cushion: 'cushions',
  table_lamp: 'table lamp', floor_lamp: 'floor lamp', pendant_living: 'pendant lamp', pendant_dining: 'pendant lamp over the dining table',
  pendant_kitchen: 'pendant lamps over the counter', wall_art: 'framed print', curtain: 'curtains', dining_table: 'dining table', dining_chair: 'dining chairs',
  accent_chair: 'accent chair', sideboard: 'sideboard', mirror: 'wall mirror', balcony_chair: 'balcony chairs', planter: 'planters with olive trees',
  paint: 'wall paint', kitchen_front: 'kitchen cabinet fronts', backsplash_tile: 'kitchen wall tiles', handle: 'cabinet handles', tv: 'wall-mounted TV',
};

export function initRender({ stage, state, prodOf, modal, toast, onLoad }) {
  let manifest = { renders: [] }, canQueue = false, pollT = 0;
  const btn = document.getElementById('renderBtn');

  const load = async () => {
    try { const r = await fetch('renders/manifest.json', { cache: 'no-store' }); if (r.ok) manifest = await r.json(); } catch {}
    paint(); onLoad?.();
  };
  // only the local studio has a snapshot inbox; a hosted page cannot send images anywhere
  const probe = async () => { try { const r = await fetch('api/ping', { cache: 'no-store' }); canQueue = r.ok; } catch { canQueue = false; } };

  const changed = r => ALL.filter(d => !d.fixed && r.sel && r.sel[d.id] && r.sel[d.id] !== state.sel[d.id]).length;
  const forView = v => manifest.renders.filter(r => r.view === v).sort((a, b) => changed(a) - changed(b) || (b.made || '').localeCompare(a.made || ''))[0];
  const currentView = () => (stage.mode === 'walk' && !stage.walk.free ? stage.lastView : null);

  function paint() {
    if (!btn) return;
    const v = currentView(), r = v && forView(v);
    btn.hidden = !manifest.renders.length && !(canQueue && stage.mode === 'walk');
    btn.classList.toggle('has', !!r);
    btn.querySelector('.t').textContent = r || stage.mode !== 'walk' || !canQueue ? 'רינדור פוטוריאליסטי' : 'רנדרו את הזווית הזו';
  }

  function brief(viewKey) {
    const room = VIEWS[viewKey]?.room;
    const items = ALL.filter(d => !room || d.room === room || (room === 'living' && d.room === 'dining') || (room === 'dining' && d.room === 'living'))
      .map(d => { const p = prodOf(d.id); return p ? `${NOUN[d.slot] || d.slot}: ${p.color_name || ''} ${p.color_hex || ''}${p.material ? ', ' + String(p.material).split(/[;(]/)[0].trim().slice(0, 50) : ''}`.replace(/\s+/g, ' ') : null; }).filter(Boolean);
    return [
      'Turn the attached 3D viewport capture ("scene") into a photorealistic interior photograph of the SAME room.',
      'This is a faithful re-render, not a redesign: keep the exact camera position, lens and framing, the room geometry, and every object exactly where it is, with the same shape, proportions, size and colour. Do not add, remove, move or restyle anything.',
      'Only replace the flat CGI look with real-world materials and light: fabric with soft creases, real wood grain, woven rug texture, glazed tiles, natural curtain folds, matte painted walls, porcelain floor tiles with fine grout lines, realistic soft shadows.',
      `Light: ${{ morning: 'clear morning daylight', noon: 'bright neutral midday light', sunset: 'warm late-afternoon sun through the balcony doors, lamps softly glowing', night: 'evening, all lamps on, dark sky outside' }[stage.time] || 'natural daylight'}.`,
      'What is in the room: ' + items.join('; ') + '.',
      'Editorial interior photography, 24mm lens, natural colour, high detail, no people, no text.',
    ].join(' ');
  }

  async function queue() {
    const v = currentView(), name = `${state.concept}-${v || 'free'}-${Date.now().toString(36)}`;
    const portrait = v === 'kitchen' || v === 'dining';
    const blob = await stage.capture(portrait ? 1200 : 1600, portrait ? 1600 : 1200);
    const job = { name, view: v, concept: state.concept, time: stage.time, sel: { ...state.sel }, aspect: portrait ? '3:4' : '4:3', brief: brief(v || 'living'), asked: new Date().toISOString() };
    try {
      const a = await fetch('api/snapshot?name=' + name, { method: 'POST', body: blob });
      const b = await fetch('api/job?name=' + name, { method: 'POST', body: JSON.stringify(job) });
      if (!a.ok || !b.ok) throw new Error('inbox refused');
      toast('הזווית נשמרה בתור הרינדור. התמונה תופיע כאן כשתהיה מוכנה.', 6000);
      clearInterval(pollT); pollT = setInterval(load, 15000);
    } catch { toast('הזווית לא נשמרה. בדקו את החיבור ונסו שוב.'); }
  }

  function open(r0) {
    const v = currentView();
    const here = manifest.renders.filter(x => x.concept === state.concept);
    const r = r0 || (v ? forView(v) : here[0] || manifest.renders[0]);
    const others = manifest.renders.filter(x => x !== r);
    const stale = r ? changed(r) : 0;
    const ask = !canQueue ? '<p class="fine">רינדור של זווית חדשה מופק כרגע מהסטודיו המקומי. כאן מוצגים הרינדורים שכבר הופקו.</p>' : !v ? '<p class="fine">כדי לרנדר זווית חדשה, עברו למצב הליכה ובחרו נקודת מבט.</p>'
      : `<button class="btn primary" data-render-queue>${r ? 'רינדור מעודכן לזווית הנוכחית' : 'שלחו את הזווית הזו לרינדור'}</button>`;
    modal(`
      ${r ? `
        <h2 class="ptitle">${esc(VIEWS[r.view]?.name || 'זווית חופשית')}</h2>
        <p class="lead">רינדור פוטוריאליסטי${r.conceptName ? ' · ' + esc(r.conceptName) : ''}</p>
        <div class="wipe-cap" style="--ar:${((r.w || 4) / (r.h || 3)).toFixed(4)}"><span>הדמיה תלת־ממדית</span><span>רינדור פוטוריאליסטי</span></div>
        <div class="wipe" style="--x:50;--ar:${((r.w || 4) / (r.h || 3)).toFixed(4)}">
          <img src="${esc(r.base)}" alt="ההדמיה התלת־ממדית">
          <img class="top" src="${esc(r.src)}" alt="הרינדור הפוטוריאליסטי">
          <i class="wipe-line"></i>
          <input type="range" min="0" max="100" value="50" aria-label="השוואה בין ההדמיה לרינדור" aria-valuetext="50% רינדור">
        </div>
        <p class="fine">${stale ? `<u class="warn">${stale === 1 ? 'פריט אחד השתנה' : stale + ' פריטים השתנו'} בהדמיה מאז שהרינדור הזה הופק.</u> ` : 'הרינדור תואם את הבחירות הנוכחיות. '}גררו כדי להשוות. הרינדור הוא פרשנות של מודל תמונה לצילום מההדמיה: המיקומים והצבעים נשמרים, הפרטים הקטנים עשויים להשתנות.</p>`
        : '<h2 class="ptitle">הזווית הזו<br>עוד לא רונדרה</h2><p class="lead">צילום נקי של מה שאתם רואים עכשיו נשלח למודל תמונה, שמחזיר אותו כצילום: אותם רהיטים, אותו מקום, חומרים ואור אמיתיים.</p>'}
      <div class="sh-actions one">${ask}</div>
      ${others.length ? `<h3 class="sec gal-h"><span>כל הרינדורים</span><span>${manifest.renders.length}</span></h3><div class="gal">${manifest.renders.map((x, i) => `<button data-render-open="${i}" class="${x === r ? 'on' : ''}" aria-pressed="${x === r}" ${x === r && r0 ? 'data-autofocus' : ''}><img loading="lazy" decoding="async" src="${esc(x.thumb || x.src)}" alt=""><span>${esc(VIEWS[x.view]?.name || 'זווית חופשית')}${x.conceptName ? ' · ' + esc(x.conceptName) : ''}</span></button>`).join('')}</div>` : ''}`, 'full render');
    const w = document.querySelector('#modalCard .wipe'); if (w) w.querySelector('input').oninput = e => { w.style.setProperty('--x', e.target.value); e.target.setAttribute('aria-valuetext', `${100 - e.target.value}% רינדור`); };
  }

  document.getElementById('modal').addEventListener('click', e => {
    const o = e.target.closest('[data-render-open]'), q = e.target.closest('[data-render-queue]');
    if (o) open(manifest.renders[+o.dataset.renderOpen]);
    if (q) { document.querySelector('#modalCard [data-close]')?.click(); queue(); }
  });
  btn?.addEventListener('click', () => open());
  stage.on('mode', paint); stage.on('view', paint);
  load(); probe();
  const forConcept = c => manifest.renders.map((r, i) => ({ r, i })).filter(x => x.r.concept === c);
  return { open, paint, forView, forConcept, changed, openIndex: i => open(manifest.renders[i]) };
}
