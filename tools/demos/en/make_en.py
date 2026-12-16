# English copies of the three Hebrew demo pages: every label translated, the page turned left to right.
# in: the sample-data copies (demos/<slug>/index.html). out: en/site/<slug>/index.html
import re, sys
S = '/private/tmp/claude-501/s/460360498088/scratchpad/'
def load(n): return open(S + f'demos/{n}/index.html', encoding='utf-8').read()
class T:
    def __init__(s, n): s.n, s.src = n, load(n)
    def sub(s, a, b, must=True):
        if a not in s.src:
            if must: print('  MISSING', s.n, repr(a)[:90])
            return
        s.src = s.src.replace(a, b)
    def many(s, pairs):                       # longest first, so a short word never eats part of a long one
        for a, b in sorted(pairs.items(), key=lambda p: -len(p[0])): s.sub(a, b)
    def save(s):
        open(S + f'en/site/{s.n}/index.html', 'w', encoding='utf-8').write(s.src)
        left = [(i + 1, l) for i, l in enumerate(s.src.split('\n')) if re.search('[א-ת]', l)]
        print(s.n, 'lines still holding hebrew:', len(left))
        for i, l in left: print('   ', i, ' | '.join(m for m in re.findall(r'.{0,12}[א-ת][^"`<>]{0,50}', l)[:3])[:170])

# ---------- feedings
t = T('feedings')
t.sub('<html lang="he" dir="rtl">', '<html lang="en" dir="ltr">')
t.sub('.timer{font-weight:900;font-size:4.2rem;line-height:1;letter-spacing:-.02em;text-align:right}', '.timer{font-weight:900;font-size:4.2rem;line-height:1;letter-spacing:-.02em;text-align:left}')
t.sub('grid-template-columns:3.4em 3.6em minmax(0,1fr)', 'grid-template-columns:3.4em 4.6em minmax(0,1fr)')
t.sub('if (m < 1) return "עכשיו";', 'if (m < 1) return "just now";'); t.sub('r === "עכשיו"', 'r === "just now"')
t.sub('.chip{min-height:48px;min-width:56px;padding:.3em 1em;', '.chip{min-height:48px;min-width:52px;padding:.3em .8em;')
t.sub('String(e.size)', 'String(e.size).toLowerCase()'); t.sub('String(e.color)', 'String(e.color).toLowerCase()')
# the day strip runs left to right: the past on the left, now on the right
t.sub('const pos = at => ((now - at) / DAY * 100) + "%";', 'const pos = at => ((1 - (now - at) / DAY) * 100) + "%";')
t.sub('i.style.left = pos(end);', 'i.style.left = pos(e.at);')
t.sub('[0, 6, 12, 18, 24].forEach(h => {', '[24, 18, 12, 6, 0].forEach(h => {')
t.sub('s.style.left = (h / 24 * 100) + "%";', 's.style.left = ((1 - h / 24) * 100) + "%";')
t.sub('return Math.floor(m / 60) + ":" + pad(m % 60); };', 'return ((m >= 60 ? Math.floor(m / 60) + "h " : "") + (m % 60 || m < 60 ? m % 60 + "m" : "")).trim(); };')
t.sub('return "לפני " + m + " דק׳";', 'return m + "m ago";')
t.sub('return "לפני " + dur(now - ms) + " שע׳";', 'return dur(now - ms) + " ago";')
t.sub('r.replace("לפני ", "")', 'r.replace(" ago", "")')
t.sub('"יום " + ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "שבת"][d.getDay()] + " " + d.getDate() + "." + (d.getMonth() + 1)', 'd.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })')
t.sub('["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "שבת"][d.getDay()] + " " + d.getDate() + "." + (d.getMonth() + 1)', 'd.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })')
t.sub('p.push("שמאל " + e.lm + "׳")', 'p.push("left " + e.lm + "m")'); t.sub('p.push("ימין " + e.rm + "׳")', 'p.push("right " + e.rm + "m")')
t.sub('p.push(e.dur + " דק׳")', 'p.push(e.dur + "m")')
t.sub('"אוכל עכשיו · " + SIDE[cur]', '"Feeding now · " + SIDE[cur]')
t.sub('{ L: "שמאל", R: "ימין", both: "שני הצדדים" }', '{ L: "left", R: "right", both: "both sides" }')
t.sub('parts.push("שמאל " + mmss(ms.L))', 'parts.push("left " + mmss(ms.L))'); t.sub('parts.push("ימין " + mmss(ms.R))', 'parts.push("right " + mmss(ms.R))')
t.sub('left >= 0 ? "בעוד " + dur(left) : "עברו " + dur(-left)', 'left >= 0 ? "in " + dur(left) : dur(-left) + " late"')
t.sub('"בין האכלות: בממוצע " + dur(st.gapAvg) + " שע׳ · הכי ארוך " + dur(st.gapMax) + " שע׳"', '"Between feedings: " + dur(st.gapAvg) + " on average · longest " + dur(st.gapMax)')
t.sub('"נרשם: " + types.map(t => NAME[t]).join(" ו") + " " + hhmm(at)', '"Logged: " + types.map(t => NAME[t].toLowerCase()).join(" and ") + " at " + hhmm(at)')
t.sub('"נרשם: אוכל " + (lm + rm) + " דק׳"', '"Logged: feeding, " + (lm + rm) + "m"')
t.sub('live ? "אוכל עכשיו · הילד שלנו" : f ? "אוכל " + rel(f.at, now) + " · הילד שלנו" : "הילד שלנו"', 'live ? "Feeding now · Our boy" : f ? "Fed " + rel(f.at, now) + " · Our boy" : "Our boy"')
t.sub('<span class="k">אוכל</span>', '<span class="k">Fed</span>')
t.sub('<span>אוכל</span><div class="lane"', '<span>Fed</span><div class="lane"')
t.sub('<th scope="row">אוכל</th>', '<th scope="row">Feedings</th>')
t.sub('{ feed: "אוכל", pee: "פיפי", poop: "קקי", advil: "אדוויל" }', '{ feed: "Feeding", pee: "Pee", poop: "Poop", advil: "Advil" }')
t.sub('c.pee && c.pee + " פיפי", c.poop && c.poop + " קקי"', 'c.pee && c.pee + " pee", c.poop && c.poop + " poop"')
t.many({
 'הילד שלנו': 'Our boy', 'טוען…': 'Loading…', '>טוען<': '>Loading<', 'הגדרות': 'Settings', 'התחל שמאל': 'Start left', 'התחל ימין': 'Start right',
 'רישום בדיעבד או בקבוק': 'Log a past feeding or a bottle', '>סיים<': '>Finish<', '"בטל האכלה"': '"Cancel feeding"', '>בטל האכלה<': '>Cancel feeding<',
 '>פיפי<': '>Pee<', '>קקי<': '>Poop<', '>אדוויל<': '>Advil<', '24 שעות אחרונות <button': 'Last 24 hours <button', 'העתק סיכום': 'Copy summary',
 '>24 שעות<': '>24 hours<', '>ממוצע ליממה<': '>Daily average<', '>אדוויל, כדורים<': '>Advil, pills<', '>יומן <': '>Log <', '"יומן"': '"Log"', '>הצג<': '>Show<',
 '"הסתר" : "הצג"': '"Hide" : "Show"', '"הצג" : "הסתר"': '"Show" : "Hide"', 'מגמת הממוצע <': 'Average over time <', 'שאלות פתוחות <': 'Open questions <', '>הוסף<': '>Add<',
 '>סגור<': '>Close<', '>עכשיו<': '>Now<', '>לפני 15<': '>15m ago<', '>לפני 30<': '>30m ago<', '>לפני שעה<': '>1h ago<', '>צד<': '>Side<', '>שמאל<': '>Left<', '>ימין<': '>Right<', '>שניהם<': '>Both<',
 '>משך הנקה<': '>Nursing time<', '>שאוב<': '>Pumped<', '>כמות<': '>Amount<', 'data-val="קצת">קצת': 'data-val="A little">A little', 'data-val="רגיל">רגיל': 'data-val="Normal">Normal', 'data-val="הרבה">הרבה': 'data-val="A lot">A lot',
 '>צבע<': '>Color<', 'data-val="צהוב">צהוב': 'data-val="Yellow">Yellow', 'data-val="חום">חום': 'data-val="Brown">Brown', 'data-val="ירוק">ירוק': 'data-val="Green">Green', 'data-val="שחור">שחור': 'data-val="Black">Black',
 '>כדורים<': '>Pills<', '>הערה<': '>Note<', '>מחק<': '>Delete<', '>שמור<': '>Save<', '>בטל<': '>Undo<',
 '"רגיל"': '"Normal"', '"הרבה"': '"A lot"', '"קצת"': '"A little"', '"צהוב"': '"Yellow"',
 'לשאול את הרופאה מתי מתחילים ויטמין D': 'Ask the doctor when to start vitamin D', 'כמה זמן בטן ביום בשבועות הראשונים': 'How much tummy time a day in the first weeks',
 '"מעל יממה"': '"over a day ago"', '"עכשיו"': '"now"', '"היום"': '"Today"', '"אתמול"': '"Yesterday"', 'מ״ל"': 'ml"', '" מ״ל שאוב"': '" ml pumped"',
 '"כדור אחד"': '"1 pill"', '" כדורים"': '" pills"', '"התחלה "': '"Started "', '"הבאה עד "': '"Next by "', '"עבור לימין" : "עבור לשמאל"': '"Switch to right" : "Switch to left"',
 '"עוד לא"': '"not yet"', '"האכלה אחת", "האכלות"': '"1 feeding", "feedings"', '"עוד אין אירועים."': '"Nothing logged yet."', '"חיתול"': '"Diaper"', '"מסונכרן"': '"Synced"', '"בלי"': '"none"', '" דק׳"': '" min"', '"שאוב"': '"Pumped"',
 '"שאוב · היום "': '"Pumped · today "', 'aria-label="אוכל"': 'aria-label="Feeding"',
})
t.save()

# ---------- baby name
t = T('baby-name')
t.sub('<header class="bar" dir="rtl">', '<header class="bar" dir="ltr">'); t.sub('<main class="wrap" dir="rtl">', '<main class="wrap" dir="ltr">')
t.sub('direction:ltr;text-align:right}', 'direction:ltr;text-align:left}')
t.sub('.he{font-family:var(--font-head);font-size:clamp(1.7rem,3.4vw,2.3rem)}', '.he{font-family:var(--font-head);font-size:clamp(1.7rem,3.4vw,2.3rem);direction:rtl;text-align:left}')
t.sub('<input id="name" placeholder="מקלידים שם בעברית" aria-label="שם בעברית"', '<input id="name" dir="auto" style="text-align:left" placeholder="Type a name in Hebrew" aria-label="A name in Hebrew"')
t.sub('<h1>שם לתינוק <em>גולן</em></h1>', '<h1>A name for baby <em>Golan</em></h1>')
t.many({
 '<title>שם לתינוק גולן</title>': '<title>A name for baby Golan</title>', '<span class="t">גולן</span>': '<span class="t">Golan</span>', '>הוספה<': '>Add<', '>כל השמות <': '>All names <', '>מועדפים <': '>Favorites <',
 "'ט״ו בשבט, ראש השנה לאילנות'": "'Tu BiShvat, the new year of the trees'", '<dt>משמעות</dt>': '<dt>Meaning</dt>', '<dt>באנגלית</dt>': '<dt>In English</dt>',
 "עץ האלון, עץ חזק שחי שנים רבות.": "The oak, a strong tree that lives for many years.", "ט״ו בשבט הוא ראש השנה לאילנות, ואלון הוא אילן.": "Tu BiShvat is the new year of the trees, and an oak is a tree.", "משנה ראש השנה א א": "Mishnah Rosh Hashanah 1:1",
 "Alon קל להגייה באנגלית. לפעמים יתבלבלו עם Alan.": "Alon is easy to say in English. People may sometimes hear Alan.",
 "עוד אין מועדפים. לוחצים על הלב ליד שם.": "No favorites yet. Tap the heart next to a name.", "מקלידים שם למעלה.": "Type a name above.",
})
t.save()

# ---------- dashboard
t = T('dich-boch')
t.sub('<html lang="he" dir="rtl">', '<html lang="en" dir="ltr">')
t.sub('.track i{display:block;height:100%;background:var(--ok);border-radius:4px;transform-origin:right;', '.track i{display:block;height:100%;background:var(--ok);border-radius:4px;transform-origin:left;')
t.sub('.row .check[data-act=open]>span{flex:1;min-width:0;text-align:right}', '.row .check[data-act=open]>span{flex:1;min-width:0;text-align:left}')
t.sub('"he-IL", { hour: "2-digit"', '"en-US", { hour: "numeric"')
t.sub('Math.min(innerWidth - w - 8, r.right - w)', 'Math.min(innerWidth - w - 8, r.left)')
t.sub('${days}<small>${days === 1 ? "יום" : "ימים"} עד 26.1</small>', '${days}<small>${days === 1 ? "day" : "days"} to Jan 26</small>')
t.sub('${d.getDate()}.${d.getMonth() + 1}${n >= 0', '${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}${n >= 0')
t.sub('n === 0 ? " · היום" : n === 1 ? " · מחר" : ` · עוד ${n} ימים`', 'n === 0 ? " · today" : n === 1 ? " · tomorrow" : ` · in ${n} days`'); t.sub('" · באיחור"', '" · late"')
t.sub('"ממתין לסבב" : ""', '"waiting for a round" : ""'); t.sub('"ממתין לסבב · "', '"waiting for a round · "')
t.sub('"עודכן " + (today ? "היום " : d.getDate() + "." + (d.getMonth() + 1) + " ") + t', '"updated " + (today ? "today at " : d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + " at ") + t')
t.sub('toast("נוסף ל" + tn + ": " + doc.n, "הצגה"', 'toast("Added to " + tn + ": " + doc.n, "View"')
t.many({
 'אמבטיה והחתלה': 'Bath & changing', '"שינה"': '"Sleep"', '"האכלה"': '"Feeding"', '"בדרכים"': '"On the go"', '"חדר לידה"': '"Delivery room"', '"מחלקת יולדות"': '"Maternity ward"', '"בריאות"': '"Health"', '"ביורוקרטיה"': '"Paperwork"', '"בית"': '"Home"',
 'עריסה צמודה למיטה': 'Bedside crib', 'מזרן לעריסה': 'Crib mattress', 'קשיח ונושם': 'firm, breathable', 'שקי שינה 0-3': 'Sleep sacks 0-3M', 'שניים, כותנה': 'two, cotton', '"מוניטור"': '"Monitor"', 'עם מצלמה': 'with a camera',
 '"בקבוקים"': '"Bottles"', '4 יחידות, 150 מ״ל': '4 of them, 150 ml', 'מעקר בקבוקים': 'Bottle sterilizer', 'אמבטיה לתינוק': 'Baby bathtub', 'קרם החתלה': 'Diaper cream', 'מדחום דיגיטלי': 'Digital thermometer', 'חיתולים מידה 1': 'Diapers size 1', 'שתי חבילות': 'two packs',
 '"סלקל"': '"Car seat"', 'מגיל לידה': 'from birth', '"מנשא"': '"Baby carrier"', 'דובי ראשון': 'First teddy bear', 'תעודות זהות וכרטיס ביטוח': 'IDs and insurance card', 'מטען ארוך לטלפון': 'Long phone charger', '"חטיפים"': '"Snacks"', 'משהו מתוק ומשהו מלוח': 'something sweet, something salty',
 'גרביים חמות': 'Warm socks', 'מברשת שיניים ומשחה': 'Toothbrush and toothpaste', 'בגדים ליציאה הביתה': 'Going home outfit', 'לתינוק, מידה 0-3': 'for the baby, 0-3M', 'לקבוע ביקור ראשון אצל רופא ילדים': 'Book the first pediatrician visit',
 'להירשם לקופת חולים': 'Sign up for health insurance', 'לצלם את תעודת הלידה ולהעלות לאתר': 'take a photo of the birth certificate and upload it', 'להתקין את הסלקל ברכב': 'Install the car seat', 'לברר על חופשת לידה': 'Find out about parental leave', 'לכבס את בגדי 0-3': 'Wash the 0-3M clothes',
 'n: "מנורת לילה"': 'n: "Night light"', 'd: "אור חם"': 'd: "warm light"', 'אור חם בשלוש עוצמות, נטענת': 'warm light, three levels, rechargeable', 'מתכבה לבד אחרי שעה': 'turns itself off after an hour', 'סיליקון רך, נדלקת בנגיעה': 'soft silicone, turns on with a tap', 'נתלית על הקיר, עם שלט': 'hangs on the wall, with a remote',
 'מצאתי ארבע מנורות עם אור חם, בין 19 ל-32 דולר.': 'I found four night lights with a warm light, $19 to $32.',
 '"תינוק"': '"Baby"', '"תיקי לידה"': '"Hospital bags"', '"חורף"': '"Winter"', '"סקירה"': '"Overview"', '"משימות"': '"Tasks"', '''"צ'קליסט"''': '"Checklist"', '"השוואה"': '"Compare"',
 '"לקנות"': '"Buy"', '"לארוז"': '"Pack"', '"משימה"': '"Task"', '"תור"': '"Appointment"', '"טופס"': '"Form"', '"בירור"': '"Look into"', '"אירוע"': '"Event"',
 '"צריך"': '"Needed"', '"קלוד מברר"': '"Claude is on it"', '"מחכה לכם"': '"Waiting for you"', '"נקבע"': '"Booked"', '"במחקר"': '"Researching"', '"מתלבטים"': '"Undecided"', '"בעגלה"': '"In cart"', '"הוזמן"': '"Ordered"', '"קנינו"': '"Bought"', '"קיבלנו במתנה"': '"Got as a gift"', '"יש בבית"': '"Have it"',
 'לעדכן עכשיו': 'Update now', 'הסבב התחיל. העדכונים יופיעו כאן כשיסתיים': 'The round has started. Updates show up here when it is done', '+ טאב<': '+ tab<', 'placeholder="פריט חדש"': 'placeholder="New item"', 'placeholder = "פריט חדש"': 'placeholder = "New item"', 'aria-label="פריט חדש"': 'aria-label="New item"', '"מוסיף…"': '"Adding…"',
 '</span>ארוז<': '</span>Packed<', '"אפשרות אחת"': '"1 option"', '" אפשרויות"': '" options"', 'משלים פרטים': 'filling in details', '>בטיפול<': '>on it<', '["all","הכול"],["open","חסר"],["done","יש"]': '["all","All"],["open","Missing"],["done","Have"]',
 'data-act="lv">שורות<': 'data-act="lv">Rows<', '''data-act="wl">צ'קליסט<''': 'data-act="wl">Checklist<', '+ פריט<': '+ item<', 'הושלמו<span>': 'Done<span>', '"הושלם"': '"Done"', '>הושלם<': '>Done<', '"הושלם: " : "חזר לרשימה: "': '"Done: " : "Back on the list: "', '"ביטול"': '"Undo"',
 'לבחור<span>': 'To pick<span>', 'בתהליך<span>': 'In progress<span>', 'מחכה לכם<span>': 'Waiting for you<span>', 'משימות פתוחות<span>': 'Open tasks<span>', 'לעשות: ': 'To do: ',
 '>החלפת תמונה<': '>Change picture<', '"לדף המוצר"': '"Product page"', '"חיפוש ביוניקלו"': '"Search Uniqlo"', '"חיפוש באמזון"': '"Search Amazon"', 'הערות לסבב הבא': 'Notes for the next round', 'מה לחפש, לשנות או לברר בסבב הבא': 'What to look for, change or check next round',
 '>הערות<': '>Notes<', '<summary>פרטים<': '<summary>Details<', '>תיאור<': '>Description<', '>קישור<': '>Link<', '>מחיר בדולרים<': '>Price in dollars<', 'קישור לאירוע ביומן': 'Link to a calendar event', '>מחיקה<': '>Delete<', 'נגמרו האפשרויות. הסבב הבא יביא עוד': 'No more options. The next round brings more',
 '${CAL}ביומן<': '${CAL}Calendar<', '"כללי"': '"General"',
})
t.save()
