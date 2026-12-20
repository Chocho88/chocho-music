// Design rules: plain geometry checks that run on every swap, so a layout that "looks nice" but
// cannot be lived in gets flagged before anyone buys anything. Thresholds are common interior-design
// rules of thumb (clearances, viewing distance, proportions); they are meant to be replaced by a
// knowledge base curated with a designer.
import { SOFA_BACK_X, SOFA_SOUTH_Z, sofaDepth, TABLE } from './placements.js';

const cm = (p, k, fb) => ((p?.dims_cm?.[k] ?? fb) / 100);
const fmt = m => (m >= 1 ? `${m.toFixed(2).replace(/\.?0+$/, '')} מ׳` : `${Math.round(m * 100)} ס״מ`);
const grade = (v, ok, warn) => (v >= ok ? 'ok' : v >= warn ? 'warn' : 'fail');

export function evaluate(sel) {
  const out = [];
  const sofa = sel.sofa, rug = sel.rug, ct = sel.coffee_table, con = sel.tv_console, tbl = sel.dining_table,
    pend = sel.pendant_dining, sb = sel.sideboard, chairs = sel.dining_chairs;

  if (sofa) {
    const isL = (sofa.shape || '').startsWith('L');
    const w = cm(sofa, 'w', 280), d = sofaDepth(sofa), chaise = isL ? cm(sofa, 'chaise_d', 165) : d;
    const west = SOFA_BACK_X - chaise;                 // westernmost point of the chaise, beside the sliding door
    const free = Math.min(1.13, west - 1.43);          // free width of the door leaf that actually opens
    out.push({ id: 'balcony', why: '85 ס״מ הם מעבר נוח לאדם אחד עם מגש או סל כביסה ביד.', title: 'יציאה למרפסת', level: grade(free, 0.85, 0.6), involves: ['sofa'],
      line: { a: [1.43, 4.0], b: [1.43 + Math.max(0, free), 4.0], text: `${fmt(Math.max(0, free))} · צריך 85 ס״מ` },
      text: free >= 0.85 ? `כנף ההזזה נשארת פנויה: ${fmt(free)} מעבר.` : `השזלונג חודר לפתח המרפסת — נשארים ${fmt(Math.max(0, free))}. מומלץ 85 ס״מ לפחות.` });

    const north = SOFA_SOUTH_Z - w;
    const tableD = cm(tbl, 'd', 95), chairBack = TABLE.z + tableD / 2 + 0.5;
    const pass = north - chairBack;
    out.push({ id: 'passage', why: 'ב־90 ס״מ שני אנשים חולפים זה על פני זה בלי להיעצר.', title: 'מעבר ראשי בין הספה לפינת האוכל', level: grade(pass, 0.9, 0.7), involves: ['sofa', 'dining_table'],
      line: { a: [3.3, chairBack], b: [3.3, Math.max(chairBack, north)], text: `${fmt(Math.max(0, pass))} · צריך 90 ס״מ` },
      text: pass >= 0.9 ? `${fmt(pass)} מעבר חופשי מהכניסה לסלון.` : `רק ${fmt(Math.max(0, pass))} בין הספה לכיסאות. מעבר ראשי צריך 90 ס״מ.` });

    const view = SOFA_BACK_X - 0.32 - 0.05, diag = 1.65;
    const ratio = view / diag;
    out.push({ id: 'tv', why: 'קרוב מדי רואים את נקודות המסך, רחוק מדי הפרטים הולכים לאיבוד.', title: 'מרחק צפייה', level: ratio >= 1.5 && ratio <= 2.7 ? 'ok' : 'warn', involves: ['sofa', 'tv_console'],
      text: `${fmt(view)} מהמסך (65״) — פי ${ratio.toFixed(1)} מהאלכסון. הטווח הנוח: פי 1.5 עד 2.7.` });

    if (rug) {
      const rl = Math.max(cm(rug, 'w', 200), cm(rug, 'd', 300));
      const main = w - (isL ? 0.95 : 0);
      const lvl = rl >= main - 0.25 ? 'ok' : rl >= main - 0.7 ? 'warn' : 'fail';
      out.push({ id: 'rug', why: 'שטיח שרגלי הספה הקדמיות עומדות עליו קושר את פינת הישיבה ליחידה אחת.', title: 'גודל השטיח', level: lvl, involves: ['rug', 'sofa'],
        text: lvl === 'ok' ? `שטיח באורך ${fmt(rl)} מחזיק את הרגליים הקדמיות של הספה.` : `שטיח ${fmt(rl)} קצר מול ספה של ${fmt(w)} — הוא ייראה כמו אי קטן. כדאי 200×300.` });
    }
    if (ct) {
      const h = cm(ct, 'h', 42), len = Math.max(cm(ct, 'w', 110), cm(ct, 'd', 60));
      const main = w - (isL ? 0.95 : 0);
      const hOk = Math.abs(h - 0.43) <= 0.09, lOk = len <= main * 0.72 && len >= main * 0.3;
      out.push({ id: 'coffee', why: 'בגובה המושב ובאורך של עד שני שלישים מהספה השולחן בהישג יד, ונשאר מעבר בצדדים.', title: 'שולחן קפה', level: hOk && lOk ? 'ok' : 'warn', involves: ['coffee_table', 'sofa'],
        text: hOk && lOk ? `42 ס״מ מהספה, גובה ${fmt(h)} — בהישג יד.` : !lOk ? (len > main * 0.72 ? `שולחן באורך ${fmt(len)} ארוך מדי למושב של ${fmt(main)} (עד שני שלישים).` : `שולחן של ${fmt(len)} קטן מול הספה — לא כולם יגיעו אליו.`) : `גובה ${fmt(h)} רחוק מגובה המושב (כ־43 ס״מ).` });
    }
  }
  if (con) {
    const w = cm(con, 'w', 180);
    out.push({ id: 'console', why: 'מסך שבולט מעבר לרהיט שמתחתיו נראה כבד ולא יציב.', title: 'מזנון מול מסך', level: grade(w, 1.65, 1.45), involves: ['tv_console'],
      text: w >= 1.65 ? `מזנון ${fmt(w)} רחב מהמסך (1.45 מ׳) — פרופורציה נכונה.` : `מזנון ${fmt(w)} צר ביחס למסך של 1.45 מ׳. כדאי 165 ס״מ ומעלה.` });
  }
  if (tbl) {
    const w = cm(tbl, 'w', 200), d = cm(tbl, 'd', 95);
    const behind = (TABLE.z - d / 2) - (-1.94);
    out.push({ id: 'dining-clear', why: '75 ס״מ מאפשרים לעבור מאחורי מי שיושב. בפחות מזה אפשר רק לקום מהכיסא.', title: 'מרווח מאחורי כיסאות האוכל', level: grade(behind, 0.75, 0.55), involves: ['dining_table'],
      line: { a: [TABLE.x, -1.94], b: [TABLE.x, TABLE.z - d / 2], text: `${fmt(Math.max(0, behind))} · צריך 75 ס״מ` },
      text: behind >= 0.75 ? `${fmt(behind)} עד הקיר — אפשר לשבת ולעבור.` : `${fmt(Math.max(0, behind))} עד הקיר: מספיק לישיבה, לא למעבר מאחור. שולחן בעומק עד ${Math.floor((TABLE.z + 1.94 - 0.75) * 200)} ס״מ, או ספסל בצד הקיר, פותרים את זה.` });
    const east = TABLE.x + w / 2 + 0.45, door = 5.4 - 1.15;
    out.push({ id: 'entry', why: 'דלת שנעצרת על כיסא היא הדבר הראשון שמרגישים כשנכנסים הביתה.', title: 'דלת הכניסה', level: grade(door - east, 0.0, -0.25), involves: ['dining_table', 'accent_chair'],
      text: door - east >= 0 ? 'הדלת נפתחת עד הסוף בלי לפגוש כיסא.' : `ראש השולחן נכנס לרדיוס הדלת ב־${fmt(east - door)}.` });
    if (pend) {
      const pw = cm(pend, 'w', 60), r = pw / w;
      out.push({ id: 'pendant', why: 'ברוחב של שליש עד שני שלישים מהשולחן האור מגיע לכל הצלחות ולא מסנוור בקצוות.', title: 'גוף תאורה מעל השולחן', level: r >= 0.25 && r <= 0.67 ? 'ok' : 'warn', involves: ['pendant_dining', 'dining_table'],
        text: r > 0.67 ? `קוטר ${fmt(pw)} גדול מדי לשולחן של ${fmt(w)}.` : r < 0.25 ? `קוטר ${fmt(pw)} ייראה קטן מעל ${fmt(w)}. שקלו זוג, או גוף רחב יותר.` : `תלוי 80 ס״מ מעל המשטח, קוטר ${fmt(pw)} — שליש עד שני שלישים מהשולחן.` });
    }
    if (chairs) {
      const ch = cm(chairs, 'w', 50), per = (w * 0.9) / 2;
      out.push({ id: 'chairs', why: '60 ס״מ לסועד משאירים מקום למרפקים.', title: 'רוחב לסועד', level: grade(per, 0.6, 0.52), involves: ['dining_chairs', 'dining_table'],
        text: `${fmt(per)} לכל סועד בצד הארוך (כיסא ${fmt(ch)}). הנוח: 60 ס״מ.` });
    }
  }
  if (sb) {
    const w = cm(sb, 'w', 160);
    out.push({ id: 'sideboard', why: 'רהיט שממלא קיר מקצה לקצה נראה תקוע בו.', title: 'מזנון בקיר המראה', level: grade(1.94 - w, 0.1, -0.02), involves: ['sideboard'],
      text: 1.94 - w >= 0.1 ? `מזנון ${fmt(w)} בקיר של 1.94 מ׳ — נשאר אוויר בצדדים.` : `מזנון ${fmt(w)} לא נכנס בקיר של 1.94 מ׳.` });
  }
  return out;
}

export const summarize = rules => ({ ok: rules.filter(r => r.level === 'ok').length, warn: rules.filter(r => r.level === 'warn').length, fail: rules.filter(r => r.level === 'fail').length, total: rules.length });

// Would swapping `product` into `id` make any rule worse than it is now?
export function wouldBreak(sel, id, product) {
  const before = evaluate(sel), after = evaluate({ ...sel, [id]: product });
  const rank = { ok: 0, warn: 1, fail: 2 };
  const worse = after.filter(r => { const b = before.find(x => x.id === r.id); return r.involves.includes(id) && rank[r.level] > rank[b?.level ?? 'ok']; });
  return worse;
}
