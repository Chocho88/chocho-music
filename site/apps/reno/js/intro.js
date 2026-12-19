// Onboarding: photos + plan → inspiration → preferences → build. Pre-filled with apartment 73.
import { ROOMS } from './apartment.js';
import { CONCEPTS } from './concepts.js';
import { icon } from './icons.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function runIntro({ state, money, onBudget, onStores, onDone, onOpen }) {
  let root = document.getElementById('intro');
  if (!root) {
    root = document.createElement('div'); root.id = 'intro'; root.className = 'intro';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'פתיחת פרויקט');
    root.innerHTML = '<div class="intro-inner" id="introInner"></div>';
    document.body.append(root);
  }
  root.classList.remove('out'); document.body.classList.remove('ready');
  const inner = root.querySelector('#introInner');
  let step = 0; const extra = [];
  const stores = new Set(state.stores);

  const steps = [
    {
      k: 'הדירה', t: 'קודם כל, הדירה כמו שהיא', s: 'תשריט אחד וכמה צילומים מהטלפון. מזה נבנה מודל במידות אמיתיות.',
      body: () => `
        <div class="in-grid two">
          <figure class="in-plan"><img src="img/plan.jpg" alt="תשריט דירה 73"><figcaption><b>תשריט דירה 73</b><span>PDF · קנ״מ 1:50 · זוהו ${ROOMS.length} חללים</span></figcaption></figure>
          <div>
            <div class="in-photos">
              ${[['living', 'הסלון'], ['living2', 'הסלון, מהצד השני'], ['kitchen', 'המטבח'], ['dining', 'פינת האוכל']].map(([k, a]) => `<img src="img/s/before-${k}.jpg" alt="צילום קיים: ${a}" width="300" height="400" loading="lazy" decoding="async">`).join('')}
              ${extra.map(u => `<img src="${u}" alt="צילום שהוספתם">`).join('')}
              <label class="in-add" for="inFile">${icon('plus', 22)}עוד צילום<input id="inFile" type="file" accept="image/*" multiple></label>
            </div>
            <p class="fine">הקבצים נשארים בדפדפן שלכם. בדמו המודל כבר בנוי מהתשריט הזה, וצילום נוסף לא משנה אותו.</p>
            <ul class="in-found">${ROOMS.map(r => `<li><span>${esc(r.name)}</span><b>${r.area.toFixed(1)} מ״ר</b></li>`).join('')}</ul>
          </div>
        </div>`,
    },
    {
      k: 'השראה', t: 'מה גורם לכם לעצור בגלילה', s: 'לוח Pinterest או תמונות ששמרתם. מהן נגזרים הצבעים, החומרים והצורות.',
      body: () => `
        <div class="in-refs">${[['living', 'סלון'], ['kitchen', 'מטבח'], ['dining', 'פינת אוכל']].map(([k, a]) => `<img src="img/ref-${k}.jpg" alt="תמונת השראה: ${a}" loading="lazy" decoding="async">`).join('')}</div>
        <div class="in-row">
          <button class="btn ghost" id="pinBtn">חברו לוח Pinterest</button>
          <span class="fine" id="pinNote" aria-live="polite">שלוש תמונות ההשראה שצירפתם כבר כאן.</span>
        </div>
        <div class="in-pal"><span>הפלטה שחולצה</span>${CONCEPTS[0].palette.map(h => `<i style="background:${h}" title="${h}"></i>`).join('')}</div>
        <div class="in-tags">${['בד בוקלה', 'אגוז', 'אריח מבריק', 'צורות עגולות', 'מנורת פטרייה', 'קיר צבוע אחד'].map(t => `<span>${t}</span>`).join('')}</div>`,
    },
    {
      k: 'העדפות', t: 'כמה, ואיפה אתם קונים', s: 'כל הצעה תהיה מוצר שאפשר לקנות היום, בחנויות שתסמנו.',
      body: () => `
        <label class="slider big"><span>תקציב לריהוט, תאורה וחומרים <b id="inBudgetOut">${money(state.budget)}</b></span>
          <input type="range" id="inBudget" min="20000" max="140000" step="1000" value="${state.budget}" aria-valuetext="${state.budget.toLocaleString('en-US')} שקלים"></label>
        <div class="in-stores">${state.allStores.map(s => `<label class="store ${stores.has(s) ? 'on' : ''}"><input type="checkbox" data-st="${esc(s)}" ${stores.has(s) ? 'checked' : ''}><span>${esc(s)}</span></label>`).join('')}</div>
        <div class="in-keep"><span>נשאר בבית</span><i>טלוויזיה 65״</i><i>מקרר</i><i>תנור</i><i>ריצוף קיים</i></div>`,
    },
  ];

  const render = () => {
    const s = steps[step];
    inner.innerHTML = `
      <div class="in-head">
        <div class="in-steps">${steps.map((x, i) => `<button class="${i === step ? 'on' : ''}" data-step="${i}" ${i === step ? 'aria-current="step"' : ''}><i>${String(i + 1).padStart(2, '0')}</i>${x.k}</button>`).join('')}</div>
        <button class="link" data-skip>דלגו ישר לדירה</button>
      </div>
      <h2 tabindex="-1">${s.t}</h2><p class="lead">${s.s}</p>
      <div class="in-body">${s.body()}</div>
      <div class="in-foot">
        ${step ? '<button class="btn ghost" data-back>חזרה</button>' : '<span></span>'}
        <button class="btn primary" data-next>${step === steps.length - 1 ? 'היכנסו לדירה' : 'המשך'}</button>
      </div>`;
  };

  const finish = () => {
    try { sessionStorage.setItem('reno.intro', '1'); } catch {}
    removeEventListener('keydown', onKey);
    onBudget(state.budget); onStores(stores);
    root.classList.add('out'); setTimeout(() => root.remove(), 900); onDone();
  };

  inner.onclick = e => {
    const t = e.target.closest('[data-next],[data-back],[data-skip],[data-step],#pinBtn'); if (!t) return;
    if (t.id === 'pinBtn') { inner.querySelector('#pinNote').textContent = 'החיבור ל־Pinterest דורש מפתח API של החשבון ועדיין לא פעיל בדמו. שלוש התמונות שצירפתם משמשות כלוח.'; return; }
    if (t.dataset.skip !== undefined) return finish();
    const go = () => { render(); root.scrollTop = 0; inner.querySelector('h2')?.focus({ preventScroll: true }); };
    if (t.dataset.step !== undefined) { step = +t.dataset.step; return go(); }
    if (t.dataset.back !== undefined) { step = Math.max(0, step - 1); return go(); }
    if (step === steps.length - 1) return finish();
    step++; go();
  };
  inner.oninput = e => { if (e.target.id === 'inBudget') { state.budget = +e.target.value; inner.querySelector('#inBudgetOut').textContent = money(state.budget); e.target.setAttribute('aria-valuetext', `${state.budget.toLocaleString('en-US')} שקלים`); } };
  // Escape leaves the flow, as it leaves any dialog
  const onKey = e => { if (e.key === 'Escape' && document.body.contains(root)) finish(); };
  addEventListener('keydown', onKey);
  inner.onchange = e => {
    if (e.target.dataset.st) { const s = e.target.dataset.st; e.target.checked ? stores.add(s) : stores.delete(s); e.target.closest('.store').classList.toggle('on', e.target.checked); }
    if (e.target.id === 'inFile') { for (const f of e.target.files) extra.push(URL.createObjectURL(f)); render(); }
  };
  render(); onOpen?.();
  requestAnimationFrame(() => inner.querySelector('h2')?.focus({ preventScroll: true }));
}
