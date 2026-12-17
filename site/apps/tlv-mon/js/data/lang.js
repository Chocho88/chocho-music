// TLV-MON content file — LANGUAGES (engine text + story dialogue, English & Hebrew).
// every system message and story conversation lives here in both languages.
// {curly} parts get filled in by the game (names, numbers).
// to fix a translation: find the key, edit the "he" (hebrew) or "en" (english) text.
window.TLV = window.TLV || { data: {} };

TLV.data.i18n = {

  ui: {
    player_name:    { en: "OLEH",                he: "עולה" },

    // title screen
    title_sub:      { en: "pocket telavivians · the hunt for rent control", he: "תל אביבים בכיס · המרדף אחר דירה בשכר מפוקח" },
    press_enter:    { en: "PRESS ENTER",         he: "לחצו ENTER" },
    continue_game:  { en: "CONTINUE",            he: "המשך" },
    new_game:       { en: "NEW GAME",            he: "משחק חדש" },
    title_ver:      { en: "v0.7 · chocho edition · M = sound on/off", he: "v0.7 · מהדורת צ'וצ'ו · M = סאונד" },

    // pause menu
    menu_quests:    { en: "QUESTS",              he: "משימות" },
    menu_crew:      { en: "CREW",                he: "החבורה" },
    menu_lang:      { en: "עברית",               he: "ENGLISH" }, // shows the language you'd switch TO
    menu_music_on:  { en: "MUSIC: ON",           he: "מוזיקה: הפעלה" },  // shown while muted — tap to turn ON
    menu_music_off: { en: "MUSIC: OFF",          he: "מוזיקה: כיבוי" },  // shown while playing — tap to turn OFF
    menu_close:     { en: "CLOSE",               he: "סגור" },

    // screens
    quests_title:   { en: "QUESTS",              he: "משימות" },
    back_hint:      { en: "B: back",             he: "B: חזרה" },
    dex_hint:       { en: "A: read entry   B: back", he: "A: לקרוא   B: חזרה" },
    crew_hint:      { en: "A: make leader   B: back", he: "A: למנות מוביל   B: חזרה" },
    crew_title:     { en: "CREW {c}/4",          he: "החבורה {c}/4" },
    crew_bag:       { en: "bag: hafuch x{n}",    he: "תיק: הפוך x{n}" },
    crew_moves:     { en: "MOVES — {n}",         he: "מהלכים — {n}" },
    lead_suffix:    { en: "  ★lead",             he: "  ★מוביל" },
    lead_banner:    { en: "{n} NOW LEADS THE CREW", he: "{n} מוביל עכשיו את החבורה" },
    cat_telavivian: { en: "Telavivian",          he: "תל אביבי" },

    // win screen
    win_title:      { en: "RENT-CONTROLLED.",    he: "שכר דירה מפוקח." },
    win_l1:         { en: "A 1936 Bauhaus walk-up. Original floors.", he: "דירת באוהאוס מ-1936. רצפות מקוריות." },
    win_l2:         { en: "Singing boiler included. 1936 prices.",    he: "דוד שר כלול. מחירים של 1936." },
    win_stats:      { en: "battles won: {w}   crew: {c}/4   tlv-dex: {d}/{t}", he: "ניצחונות: {w}   החבורה: {c}/4   TLV-DEX: {d}/{t}" },
    win_continue:   { en: "ENTER — keep wandering the city", he: "ENTER — להמשיך לשוטט בעיר" },

    // battle
    b_fight:        { en: "FIGHT",               he: "קרב" },
    b_crew:         { en: "CREW",                he: "חבורה" },
    b_hafuch:       { en: "HAFUCH x{n}",         he: "הפוך x{n}" },
    b_run:          { en: "RUN",                 he: "בריחה" },
    b_cred:         { en: "CRED",                he: "קרד" },
    pwr_label:      { en: "TYPE {t}   PWR {p}",  he: "סוג {t}   עוצמה {p}" },
    msg_wild:       { en: "A wild {n} appeared!",    he: "{n} פראי הופיע!" },
    msg_trainer:    { en: "{n} wants to battle!",    he: "{n} רוצה להילחם!" },
    rematch_ask:    { en: "{n} trains every day. Rematch?", he: "{n} מתאמן כל יום. קרב חוזר?" },
    msg_used:       { en: "{a} used {m}!",           he: "{a} השתמש ב-{m}!" },
    msg_used_f:     { en: "{a} used {m}!",           he: "{a} השתמשה ב-{m}!" },
    msg_missed:     { en: "...but it missed!",       he: "...אבל זה פספס!" },
    msg_super:      { en: "It's SUPER effective!",   he: "זה סופר אפקטיבי!" },
    msg_notvery:    { en: "Not very effective...",   he: "לא ממש אפקטיבי..." },
    msg_heal:       { en: "{a} {t} (recovered HP!)", he: "{a} {t} (נקודות חיים הוחזרו!)" },
    msg_hafuch:     { en: "{a} chugs a cafe hafuch! Warmth. Foam. Hope. HP restored!", he: "{a} מוריד הפוך בשלוק! חום. קצף. תקווה. נקודות חיים הוחזרו!" },
    msg_no_hafuch:  { en: "No hafuch left! The kiosk is too far.", he: "נגמר ההפוך! הקיוסק רחוק מדי." },
    msg_no_run:     { en: "You can't run from a Telavivian mid-opinion!", he: "אי אפשר לברוח מתל אביבי באמצע דעה!" },
    msg_run_ok:     { en: "You slipped away into the crowd!", he: "נעלמת בתוך הקהל!" },
    msg_run_fail:   { en: "Couldn't escape!",        he: "אי אפשר לברוח!" },
    msg_go:         { en: "Go, {n}!",                he: "קדימה, {n}!" },
    msg_already_out:{ en: "{n} is already out there!", he: "{n} כבר בחוץ!" },
    msg_needs_nap:  { en: "{n} needs a long shower and a nap. Pick someone else.", he: "{n} צריך מקלחת ארוכה ותנומה. תבחר מישהו אחר." },
    msg_fainted:    { en: "{n} is wiped out! Send in the crew!", he: "{n} נמחק! תשלח מישהו מהחבורה!" },
    msg_defeated:   { en: "{n} was defeated!",       he: "{n} הובס!" },
    msg_defeated_f: { en: "{n} was defeated!",       he: "{n} הובסה!" },
    msg_fled_f:     { en: "The {n} fled to a different brunch spot!", he: "{n} ברחה למקום ברנץ' אחר!" },
    msg_fled:       { en: "The {n} fled to a different brunch spot!", he: "{n} ברח למקום ברנץ' אחר!" },
    msg_xp:         { en: "{a} gained {x} XP!",      he: "{a} קיבל {x} נק' ניסיון!" },
    msg_level:      { en: "{a} grew to level {l}!",  he: "{a} עלה לרמה {l}!" },
    recruit_ask:    { en: "{n} respects the hustle. Recruit them to your crew?", he: "{n} מעריך את ההאסל. לצרף לחבורה?" },
    recruit_yes:    { en: "Welcome to the crew",     he: "ברוך הבא לחבורה" },
    recruit_no:     { en: "Not right now",           he: "לא עכשיו" },
    recruit_joined: { en: "★ {n} joined your crew! ({c}/4)", he: "★ {n} הצטרף לחבורה! ({c}/4)" },
    recruit_decl:   { en: "{n} nods. 'Your loss. I'm a catch.'", he: "{n} מהנהן. 'הפסד שלך. אני מציאה.'" },
    lose_1:         { en: "Your whole crew whited out!", he: "כל החבורה שלך קרסה!" },
    lose_2:         { en: "You wake up on a Rothschild bench. A stranger left you a free hafuch. This city contains multitudes.", he: "אתה מתעורר על ספסל ברוטשילד. מישהו זר השאיר לך הפוך חינם. העיר הזאת מכילה המון." },
    cred_up:        { en: "Direct hit! Your CRED rises!", he: "פגיעה ישירה! הקרד שלך עולה!" },
    cred_mid:       { en: "A polite nod. The CRED needle barely moves.", he: "הנהון מנומס. מחוג הקרד בקושי זז." },
    cred_down:      { en: "Oof. You can feel the CRED leaving your body.", he: "אוף. אתה מרגיש את הקרד עוזב לך את הגוף." },

    // overworld flavor
    flavor_stall:   { en: "A fortress of produce. The vendor names three prices before you say a word.", he: "מבצר של ירקות. המוכר זורק שלושה מחירים לפני שאמרת מילה." },
    flavor_counter: { en: "The counter gleams. Forty years of hummus history live here.", he: "הדלפק מבריק. ארבעים שנות היסטוריה של חומוס גרות כאן." },
    flavor_water:   { en: "Still water. The pigeons run this stretch.", he: "מים שקטים. היונים מנהלות את הקטע הזה." },

    // tlv-dex + quests
    dex_reg:        { en: "★ {t} was registered to the TLV-DEX! ({n} landmarks)", he: "★ {t} נרשם ב-TLV-DEX! ({n} אתרים)" },
    dex_culture:    { en: "You're starting to actually KNOW this city. (Culture check complete!)", he: "אתה מתחיל באמת להכיר את העיר הזאת. (מבחן התרבות הושלם!)" },
    quest_started:  { en: "QUEST STARTED: {q}",  he: "משימה חדשה: {q}" },
    quest_updated:  { en: "QUEST UPDATED!",      he: "המשימה עודכנה!" },
    quest_complete: { en: "QUEST COMPLETE!",     he: "המשימה הושלמה!" },
    savta_hint:     { en: "SAVTA TZIPORA: 'Nu? {step}. Yalla!'", he: "סבתא ציפורה: 'נו? {step}. יאללה!'" },
    dj_count:       { en: "TEDER DJ: '{n}/6 landmarks. Keep looking. The city is right there.'", he: "די-ג'יי תדר: '{n}/6 אתרים. תמשיך לחפש. העיר ממש שם.'" },
    dj_joined:      { en: "★ TEDER DJ joined your crew!", he: "★ די-ג'יי תדר הצטרף לחבורה!" },

    // mini-games
    matkot_ask:     { en: "MATKOT PRO: 'Paddle's free. Think you can keep a rally going?'", he: "מקצוענית מטקות: 'יש מטקה פנויה. חושב שתחזיק ראלי?'" },
    hummus_ask:     { en: "AVI: 'Want to work the counter? I call the order, you build it. Fast.'", he: "אבי: 'רוצה לעבוד בדלפק? אני צועק הזמנה, אתה מרכיב. מהר.'" },
    mg_yes:         { en: "Let's go",            he: "יאללה" },
    mg_no:          { en: "Maybe later",         he: "אולי אחר כך" },
    mg_continue:    { en: "A — back to the beach", he: "A — חזרה לחיים" },
    mg_best:        { en: "personal best: {n}",  he: "שיא אישי: {n}" },
    mg_reward:      { en: "You earned {n} hafuch!", he: "הרווחת {n} הפוך!" },
    matkot_rally:   { en: "RALLY",               he: "ראלי" },
    matkot_hint:    { en: "press A when the ball reaches the green zone", he: "לחצו A כשהכדור מגיע לאזור הירוק" },
    matkot_end:     { en: "rally of {n}!",       he: "ראלי של {n}!" },
    hummus_round:   { en: "ORDER {n}",           he: "הזמנה {n}" },
    hummus_watch:   { en: "watch avi's order...", he: "תסתכלו על ההזמנה של אבי..." },
    hummus_repeat:  { en: "now repeat it with the arrows!", he: "עכשיו תחזרו עליה עם החצים!" },
    hummus_end:     { en: "{n} orders served!",  he: "{n} הזמנות יצאו!" },
    flavor_umbrella:{ en: "A beach umbrella older than most startups. It has seen everything.", he: "שמשייה ותיקה מרוב הסטארטאפים בעיר. היא ראתה הכל." },

    // misc
    sound_on:       { en: "SOUND ON",            he: "סאונד פועל" },
    sound_off:      { en: "SOUND OFF",           he: "סאונד כבוי" },
    music_on_banner:  { en: "MUSIC ON",          he: "מוזיקה הופעלה" },
    music_off_banner: { en: "MUSIC OFF",         he: "מוזיקה כובתה" },

    // the city clock + shabbat
    day_0: { en: "Sunday", he: "יום ראשון" },
    day_1: { en: "Monday", he: "יום שני" },
    day_2: { en: "Tuesday", he: "יום שלישי" },
    day_3: { en: "Wednesday", he: "יום רביעי" },
    day_4: { en: "Thursday", he: "יום חמישי" },
    day_5: { en: "Friday", he: "יום שישי" },
    day_6: { en: "Saturday", he: "שבת" },
    msg_crit:       { en: "CRITICAL HIT! chaval al hazman!", he: "מכה קריטית! חבל על הזמן!" },
    shabbat_in:  { en: "SHABBAT SHALOM — the city exhales", he: "שבת שלום — העיר נושמת" },
    shabbat_out: { en: "SHAVUA TOV — the city wakes up",    he: "שבוע טוב — העיר מתעוררת" },

    // protexia + clauses
    menu_clauses:   { en: "LEASE CLAUSES",       he: "סעיפי חוזה" },
    menu_perks:     { en: "PROTEXIA",            he: "פרוטקציה" },
    clauses_title:  { en: "THE LEASE — {n}/8 CLAUSES", he: "החוזה — {n}/8 סעיפים" },
    clauses_need:   { en: "6 clauses open the Final Concert backstage", he: "6 סעיפים פותחים את הבמה של הקונצרט הסופי" },
    perks_title:    { en: "PROTEXIA — who vouches for you", he: "פרוטקציה — מי מסדר אותך" },
    perk_unlocked:  { en: "NEW PROTEXIA UNLOCKED!", he: "פרוטקציה חדשה נפתחה!" },
    perk_hafuch:    { en: "the shuk vendor slips you a hafuch. protexia!", he: "מוכר השוק דוחף לך הפוך. פרוטקציה!" },
    city_saved_banner: { en: "THE CITY IS SAVED!", he: "העיר ניצלה!" },
    avi_heal:       { en: "Avi loads a plate. The whole crew is restored!", he: "אבי מעמיס צלחת. כל החבורה התאוששה!" },
    savta_heal:     { en: "Savta feeds everyone. No one refuses Savta.", he: "סבתא מאכילה את כולם. לסבתא לא מסרבים." },

    clause_c_savta:    { en: "Savta's Blessing",        he: "ברכת סבתא" },
    clause_c_bass:     { en: "First Bass Survivor",     he: "שרדת את הבאס הראשון" },
    clause_c_carmel:   { en: "Hero of the Shuk",        he: "גיבור השוק" },
    clause_c_beach:    { en: "Guardian of the Sand",    he: "שומר החול" },
    clause_c_teder:    { en: "Keeper of the Frequency", he: "שומר התדר" },
    clause_c_culture:  { en: "Certified Cultured",      he: "תרבותי מוסמך" },
    clause_c_delivery: { en: "Last Mile Legend",        he: "אגדת המשלוח האחרון" },
    clause_c_games:    { en: "Beach Games Champion",    he: "אלוף משחקי החוף" },

    perk_p_savta_d:  { en: "a free home-cooked heal, once a day",      he: "ארוחה מרפאת חינם, פעם ביום" },
    perk_p_avi_d:    { en: "talking to Avi restores the whole crew",   he: "שיחה עם אבי מרפאת את כל החבורה" },
    perk_p_vendor_d: { en: "+1 hafuch after every battle you win",     he: "הפוך אחרי כל ניצחון" },
    perk_p_matkot_d: { en: "matkot rally rewards are doubled",         he: "פרסי מטקות כפולים" },
    perk_p_dj_d:     { en: "hummus rush rewards are doubled",          he: "פרסי המומחיות בחומוס כפולים" },
    perk_locked:     { en: "????",                                     he: "????" },
    lang_banner:    { en: "ENGLISH",             he: "עברית" },

    // page legend (under the game screen)
    key_move:       { en: "move",                he: "תנועה" },
    key_a:          { en: "A / confirm",         he: "A / אישור" },
    key_b:          { en: "B / back",            he: "B / חזרה" },
    key_menu:       { en: "menu",                he: "תפריט" },
    key_sound:      { en: "sound",               he: "סאונד" },
    btn_menu:       { en: "MENU",                he: "תפריט" }
  },

  story: {
    savta_intro: {
      en: [
        "SAVTA TZIPORA: 'Motek! A new face. You look lost. And hungry. Mostly hungry.'",
        "'Looking for an apartment? Ha! Everyone is. But... my neighbor Shimon has one. Rent-controlled. A 1936 building. Original floors.'",
        "'Shimon is particular. First — that TECH-BRO up the boulevard wants the flat too. Deal with him.'",
        "'Then bring Shimon hummus from AVI'S — the door is in that building up there. And learn something about this city. He can smell a tourist.'",
        "'Go, go! And take a sweater.'"
      ],
      he: [
        "סבתא ציפורה: 'מוטק! פרצוף חדש. אתה נראה אבוד. ורעב. בעיקר רעב.'",
        "'מחפש דירה? חה! כולם מחפשים. אבל... לשכן שלי שמעון יש אחת. שכר דירה מפוקח. בניין מ-1936. רצפות מקוריות.'",
        "'שמעון בררן. קודם כל — הטק-ברו הזה שמסתובב בשדרה רוצה את הדירה גם. תסדר אותו.'",
        "'אחר כך תביא לשמעון חומוס מאבי — הדלת בבניין שם למעלה. ותלמד משהו על העיר הזאת. הוא מריח תייר מקילומטר.'",
        "'יאללה, רוץ! וקח סוודר.'"
      ]
    },
    savta_done: {
      en: ["SAVTA TZIPORA: 'A homeowner! Practically. I always believed in you, motek.'"],
      he: ["סבתא ציפורה: 'בעל דירה! כמעט. תמיד האמנתי בך, מוטק.'"]
    },
    avi_wait: {
      en: ["AVI: 'Hummus? Sit. Eat. Life is short and the chickpeas are ready.'"],
      he: ["אבי: 'חומוס? שב. תאכל. החיים קצרים והגרגרים מוכנים.'"]
    },
    avi_give: {
      en: [
        "AVI: 'Ahh. Tzipora called. For Shimon? The usual.'",
        "He moves like a surgeon. Hummus, lemon, cumin, extra pickles, warm pita.",
        "You received SHIMON'S HUMMUS!"
      ],
      he: [
        "אבי: 'אהה. ציפורה התקשרה. בשביל שמעון? הרגיל.'",
        "הוא עובד כמו מנתח. חומוס, לימון, כמון, תוספת חמוצים, פיתה חמה.",
        "קיבלת את החומוס של שמעון!"
      ]
    },
    avi_after: {
      en: ["AVI: 'Tell Shimon the extra pickles are a gift. From me. Tell him.'"],
      he: ["אבי: 'תגיד לשמעון שהחמוצים הנוספים זה מתנה. ממני. תגיד לו.'"]
    },
    landlord_brush: {
      en: [
        "SHIMON: 'Do I know you? No. Exactly.'",
        "He returns to his folding chair. (Finish the other quest steps first — press ENTER to check your QUESTS.)"
      ],
      he: [
        "שמעון: 'אני מכיר אותך? לא. בדיוק.'",
        "הוא חוזר לכיסא המתקפל שלו. (קודם תסיים את שאר שלבי המשימה — לחצו ENTER לבדוק את המשימות.)"
      ]
    },
    wolt_offer: {
      en: [
        "WOLT RIDER: 'Okay. You're fast. Respect. The app deactivated me for 'aggressive battling', so...'",
        "'One last order: falafel for the DRAMA STUDENT at Habima Square. North end of Rothschild. Don't shake the bag.'",
        "You received A WARM MYSTERY BAG!"
      ],
      he: [
        "שליח וולט: 'אוקיי. אתה מהיר. כבוד. האפליקציה חסמה אותי על 'קרבות אגרסיביים', אז...'",
        "'הזמנה אחרונה: פלאפל לסטודנט למשחק בכיכר הבימה. בקצה הצפוני של רוטשילד. לא לנער את השקית.'",
        "קיבלת שקית מסתורית חמה!"
      ]
    },
    wolt_remind: {
      en: ["WOLT RIDER: 'Habima. Drama Student. Warm bag. Yalla!'"],
      he: ["שליח וולט: 'הבימה. סטודנט למשחק. שקית חמה. יאללה!'"]
    },
    wolt_after: {
      en: ["WOLT RIDER: 'Five stars. You're one of us now. Ride free.'"],
      he: ["שליח וולט: 'חמישה כוכבים. אתה אחד מאיתנו עכשיו. סע חופשי.'"]
    },
    deliver_done: {
      en: [
        "DRAMA STUDENT: 'My falafel! You absolute HERO. This is the most dramatic thing to happen here since the Chekhov incident.'",
        "They tip you two cafe hafuchs!"
      ],
      he: [
        "סטודנט למשחק: 'הפלאפל שלי! גיבור אמיתי! זה הדבר הכי דרמטי שקרה פה מאז תקרית צ'כוב.'",
        "הם נותנים לך טיפ — שני הפוך!"
      ]
    },
    dj_intro: {
      en: [
        "TEDER DJ: 'I need inspiration. Proof this city still has a soul.'",
        "'Register 6 landmarks in your TLV-DEX. The real stuff — Bauhaus, street art, the square. Then we talk.'"
      ],
      he: [
        "די-ג'יי תדר: 'אני צריך השראה. הוכחה שלעיר הזאת עוד יש נשמה.'",
        "'תרשום 6 אתרים ב-TLV-DEX. הדברים האמיתיים — באוהאוס, אמנות רחוב, הכיכר. אחר כך נדבר.'"
      ]
    },
    dj_done: {
      en: [
        "TEDER DJ: 'You actually LOOKED at this city.'",
        "'Alright. I'm in. Wherever you're going, you'll need a soundtrack.'"
      ],
      he: [
        "די-ג'יי תדר: 'באמת הסתכלת על העיר הזאת.'",
        "'טוב. אני בפנים. לאן שלא תלך, תצטרך פסקול.'"
      ]
    },
    sc_opening: {
      en: ["TEL AVIV. 32 degrees. 94% humidity. You just landed with one backpack and one dream:",
           "a RENT-CONTROLLED APARTMENT. in the center. yes, really.",
           "The guy at the falafel stand laughed for two minutes straight. Then he wiped his eyes and said:",
           "'You want the impossible? Find SAVTA TZIPORA. The bench on Rothschild. She runs this street.'"],
      he: ["תל אביב. 32 מעלות. 94% לחות. הרגע נחתת עם תיק אחד וחלום אחד:",
           "דירה בשכר דירה מפוקח. במרכז. כן, ברצינות.",
           "הבחור בעמדת הפלאפל צחק שתי דקות רצוף. אחר כך ניגב את העיניים ואמר:",
           "'אתה רוצה את הבלתי אפשרי? תמצא את סבתא ציפורה. הספסל ברוטשילד. היא מנהלת את הרחוב הזה.'"]
    },

    // ═══ THE KARAOKE EMPIRE — acts 1-3 ═══
    sc_rumble: {
      en: ["...boom. boom. BOOM. The Bauhaus windows are rattling.",
           "Something with a LOT of subwoofer just parked on the boulevard."],
      he: ["...בום. בום. בום. חלונות הבאוהאוס רועדים.",
           "משהו עם המון סאבוופר בדיוק חנה על השדרה."]
    },
    sc_grunt_intro: {
      en: ["NEHORAI: 'Achi! ACHI! Come here! You smell that? That's 400-shekel cologne. Breathe it in, it's free.'",
           "'We're the KARAOKE EMPIRE. This city forgot how to sing, achi. Forgot how to LIVE. Chaval al hazman.'",
           "'Jacky said we start with the fancy boulevard. Nothing personal, neshama. It's for your own good.'"],
      he: ["נהוראי: 'אחי! אחי בוא הנה! אתה מריח את זה? זה בושם של 400 שקל. תנשום, זה בחינם.'",
           "'אנחנו אימפריית הקריוקי. העיר הזאת שכחה לשיר, אחי. שכחה לחיות. חבל על הזמן.'",
           "'ג'קי אמר שמתחילים מהשדרה המפונפנת. שום דבר אישי, נשמה. זה לטובתכם.'"]
    },
    sc_grunt_beaten: {
      en: ["NEHORAI: 'Walla... you took me down. Hold on, one second—' *texts his mom that he's fine*",
           "'Listen achi, honestly? You've got an ars heart. That's a compliment. The biggest one I own.'",
           "'But it changes nothing. The FINAL CONCERT is coming to Kikar Rabin. Jacky promised. And Jacky never breaks a promise.'"],
      he: ["נהוראי: 'וואלה... הורדת אותי. רגע, שנייה—' *מסמס לאמא שלו שהוא בסדר*",
           "'תקשיב אחי, בכנות? יש לך לב של ערס. זאת מחמאה. הכי גדולה שיש לי.'",
           "'אבל זה לא משנה כלום. הקונצרט הסופי מגיע לכיכר רבין. ג'קי הבטיח. וג'קי אף פעם לא מפר הבטחה.'"]
    },
    sc_savta_warn: {
      en: ["SAVTA TZIPORA: 'Oy. The Karaoke Empire. I remember their leader Jacky when he was this tall.'",
           "'A good boy with a loud dream and a louder speaker. Somebody in Florentin broke his heart once.'",
           "'Listen, motek. Free the neighborhoods. Gather the shchuna behind you. I'll handle the rest.'"],
      he: ["סבתא ציפורה: 'אוי. אימפריית הקריוקי. אני זוכרת את המנהיג שלהם ג'קי כשהיה בגובה הזה.'",
           "'ילד טוב עם חלום רועש ורמקול רועש עוד יותר. מישהו בפלורנטין שבר לו את הלב פעם.'",
           "'תקשיב, מותק. שחרר את השכונות. תאסוף את השכונה מאחוריך. אני אטפל בשאר.'"]
    },
    sc_avi_notice: {
      en: ["AVI: 'Look what they taped to my window. LOOK.'",
           "'NOTICE: as of Thursday this establishment becomes KARAOKE STATION #4. By order of Jacky Bass.'",
           "'Forty years of hummus, motek. FORTY. You free this city, your chickpeas are on me for life.'"],
      he: ["אבי: 'תראה מה הם הדביקו לי על החלון. תראה.'",
           "'הודעה: החל מיום חמישי המקום הזה הופך לעמדת קריוקי מס' 4. בפקודת ג'קי באס.'",
           "'ארבעים שנה של חומוס, מותק. ארבעים. תשחרר את העיר — גרגרים אצלי חינם לכל החיים.'"]
    },
    sc_carmel_occ: {
      en: ["KOBI PREMIUM: 'Shhh. SHHH. You hear that? That's me. I'm recording a cover. Take 47.'",
           "'From today the shuk sings WITH me. I own 400 karaoke discs, achi. Four. Hundred. Chaval al hazman.'",
           "'You want the old shouting back? Go through me. Just watch the sneakers. They're new.'"],
      he: ["קובי פרימיום: 'שששש. שששש. שומע? זה אני. אני מקליט קאבר. טייק 47.'",
           "'מהיום השוק שר איתי. יש לי 400 דיסקים של קריוקי, אחי. ארבע. מאות. חבל על הזמן.'",
           "'רוצה את הצעקות הישנות בחזרה? עבור דרכי. רק תיזהר על הסניקרס. הן חדשות.'"]
    },
    sc_carmel_free: {
      en: ["MARKET VENDOR: 'HA! The speakers are DOWN! Shout however you want, people! OFF KEY! FREE!'",
           "'You, tzadik — from today, after every battle you win, there's a hafuch waiting for you here.'"],
      he: ["מוכר בשוק: 'הא! הרמקולים למטה! תצעקו איך שבא לכם! פאלש! חופשי!'",
           "'ואתה, צדיק — מהיום אחרי כל קרב שאתה מנצח, מחכה לך פה הפוך.'"]
    },
    sc_beach_occ: {
      en: ["ORTAL: 'Kapara. The beach is closed. Private event: KARAOKE BOOTCAMP, sunrise to sunset.'",
           "'The matkot tock-tock interferes with Jacky's ballads. So matkot is cancelled. Forever.'",
           "'You have a problem with that? I have nails and I have time.'"],
      he: ["אורטל: 'כפרה. החוף סגור. אירוע פרטי: מחנה קריוקי, מזריחה עד שקיעה.'",
           "'הטוק-טוק של המטקות מפריע לבלדות של ג'קי. אז המטקות מבוטלות. לתמיד.'",
           "'יש לך בעיה עם זה? יש לי ציפורניים ויש לי זמן.'"]
    },
    sc_beach_free: {
      en: ["MATKOT PRO: 'The tock-tock is BACK, baby! You hear it? The city's real anthem!'",
           "'From now on you rally with me, rewards are DOUBLE. Champion rates.'"],
      he: ["מקצוען מטקות: 'הטוק-טוק חזר, בייבי! אתה שומע? ההמנון האמיתי של העיר!'",
           "'מעכשיו כשאתה משחק איתי — הפרסים כפולים. תעריף של אלופים.'"]
    },
    sc_teder_occ: {
      en: ["KOBI PREMIUM: 'YOU again?! Achi, are you following me? I get it. I'm charismatic.'",
           "'This courtyard has the best sound system in the city and it plays... VINYL. Vinyl, achi! Jacky almost cried.'",
           "'This time I'm not backing down. I swear on my grandfather's chain.'"],
      he: ["קובי פרימיום: 'שוב אתה?! אחי, אתה עוקב אחריי? אני מבין. אני כריזמטי.'",
           "'לחצר הזאת יש את הסאונד הכי טוב בעיר והיא מנגנת... ויניל. ויניל, אחי! ג'קי כמעט בכה.'",
           "'הפעם אני לא מוותר. נשבע לך בשרשרת של סבא שלי.'"]
    },
    sc_teder_free: {
      en: ["TEDER DJ: 'You... you saved the frequency. The actual frequency.'",
           "'Tell you what — you work the hummus counter, I'll spin your soundtrack. DOUBLE rewards.'"],
      he: ["די-ג'יי תדר: 'אתה... הצלת את התדר. את התדר עצמו.'",
           "'עשינו עסק — אתה עובד בדלפק החומוס, אני מסובב לך את הפסקול. פרסים כפולים.'"]
    },
    sc_gate_locked: {
      en: ["NEHORAI: 'Achi, I wish. Walla, I wish. But backstage is only for people with BACKING.'",
           "'Bring 6 signed lease clauses — the whole city saying you're real — and I'll open the rope myself.'"],
      he: ["נהוראי: 'אחי, הלוואי. וואלה הלוואי. אבל לבקסטייג' נכנסים רק עם גב.'",
           "'תביא 6 סעיפי חוזה חתומים — שכל העיר תגיד שאתה אמיתי — ואני פותח לך את החבל בעצמי.'"]
    },
    sc_finale_arrive: {
      en: ["KIKAR RABIN. The stage is up. The speakers are the size of buses.",
           "Tonight: THE FINAL CONCERT. The whole city sings — whether it wants to or not."],
      he: ["כיכר רבין. הבמה בנויה. הרמקולים בגודל של אוטובוסים.",
           "הערב: הקונצרט הסופי. כל העיר שרה — אם בא לה ואם לא."]
    },
    sc_stella_guard: {
      en: ["ORTAL: 'YOU?! No. No-no-no. Jacky is doing vocal warmups and NOBODY interrupts the warmups.'",
           "'And between us? I built this whole operation. He just sings. Come on, let's get this over with.'"],
      he: ["אורטל: 'אתה?! לא. לא-לא-לא. ג'קי בחימום קול ואף אחד לא מפריע לחימום.'",
           "'ובינינו? אני בניתי את כל המבצע הזה. הוא רק שר. יאללה, בוא נגמור עם זה.'"]
    },
    sc_jacky_intro: {
      en: ["JACKY BASS: 'Stop. Don't talk. First... come. Breathe. Cologne. Five hundred shekels. I'm inviting you to breathe it.'",
           "'You know where I'm from? Youngest of nine. Development town. Father disappeared. Mother raised KINGS.'",
           "'Fifteen years ago I came to Florentin in my best cap. They wouldn't let me in. Dress code. They laughed. I HEARD them laughing, achi.'",
           "'I built all this from nothing. No bank, no protexia, no lawyer father. Just me and my voice.'",
           "'So yes — tonight the whole city sings with me. Because nobody. Laughs. At Jacky. Ever again. Come, achi. Beat the feeling.'"],
      he: ["ג'קי באס: 'עצור. אל תדבר. קודם... בוא. תנשום. בושם. חמש מאות שקל. אני מזמין אותך לנשום אותו.'",
           "'אתה יודע מאיפה אני? הכי קטן מתשעה. עיירת פיתוח. אבא נעלם. אמא גידלה מלכים.'",
           "'לפני חמש-עשרה שנה באתי לפלורנטין עם הכובע הכי יפה שלי. לא נתנו לי להיכנס. דרס קוד. צחקו. שמעתי אותם צוחקים, אחי.'",
           "'בניתי את כל זה מכלום. בלי בנק, בלי פרוטקציה, בלי אבא עורך דין. רק אני והקול שלי.'",
           "'אז כן — הערב כל העיר שרה איתי. כי אף אחד. לא צוחק. על ג'קי. יותר. בוא, אחי. תנצח את הרגש.'"]
    },
    sc_jacky_beaten: {
      en: ["JACKY BASS: '...walla. No playback. No nothing. You beat me for real.'",
           "'Can you keep a secret, achi? This whole empire... the speakers are on loan. The stage is postponed checks. All of it was riding on the dream.'",
           "'I just wanted the city to sing with me because it WANTED to. Not because I forced it. You understand the difference, right?'"],
      he: ["ג'קי באס: '...וואלה. בלי פלייבק. בלי כלום. ניצחת אותי אמיתי.'",
           "'אתה יודע לשמור סוד, אחי? כל האימפריה הזאת... הרמקולים בהשאלה. הבמה בצ'קים דחויים. הכל רץ על החלום.'",
           "'רק רציתי שהעיר תשיר איתי כי בא לה. לא בכוח. אתה מבין את ההבדל, נכון?'"]
    },
    sc_savta_invite: {
      en: ["SAVTA TZIPORA: 'Jacky, motek. Enough. Come here.'",
           "'You'll come to shabbat dinner. You'll eat. And Teder will give you one karaoke night a week. LEGAL. With a permit.'",
           "'And you — the whole shchuna saw what you did today. The whole shchuna. Remember that when you talk to Shimon.'"],
      he: ["סבתא ציפורה: 'ג'קי, מותק. די. בוא הנה.'",
           "'תבוא לארוחת שבת. תאכל. ותדר ייתן לך ערב קריוקי אחד בשבוע. חוקי. עם אישור.'",
           "'ואתה — כל השכונה ראתה מה עשית היום. כל השכונה. תזכור את זה כשתדבר עם שמעון.'"]
    },
    sc_epilogue: {
      en: ["ROTHSCHILD BLVD. Golden hour. Someone is grilling. Someone brought speakers — at a REASONABLE volume.",
           "The whole shchuna is here. The block party of the year."],
      he: ["שדרות רוטשילד. שעת זהב. מישהו על המנגל. מישהו הביא רמקולים — בווליום סביר.",
           "כל השכונה פה. מסיבת הרחוב של השנה."]
    },
    sc_epilogue2: {
      en: ["JACKY BASS: 'Achi! You made it! Listen — Thursday, Teder, my first LEGAL karaoke night. I paid a deposit. With a NORMAL check!'",
           "'The first song is yours. You earned it honestly. The whole city... sings with you now.'",
           "— TLV-MON · THE TRUE ENDING — todah, and see you at the shuk. —"],
      he: ["ג'קי באס: 'אחי! באת! תקשיב — חמישי, תדר, ערב הקריוקי החוקי הראשון שלי. שילמתי מקדמה. בצ'ק רגיל!'",
           "'השיר הראשון שלך. הרווחת אותו ביושר. כל העיר... שרה איתך עכשיו.'",
           "— TLV-MON · הסוף האמיתי — תודה, ונתראה בשוק. —"]
    },

    npc_silent: {
      en: ["'...'"],
      he: ["'...'"]
    }
  }
};
