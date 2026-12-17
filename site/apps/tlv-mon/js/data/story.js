// TLV-MON content file — THE STORY (acts, events, clauses, protexia).
// EVENTS are cutscenes that fire when you enter a map (or a flag flips) and
// their "when" condition is true. the runner lives in js/engine/story.js.
// dialogue text lives in js/data/lang.js under i18n.story (both languages).
window.TLV = window.TLV || { data: {} };

TLV.data.events = [

  // ═══ OPENING — a proper pokemon-style cold open ═══
  {
    id: "opening", map: "rothschild",
    when: function (E) { return !E.flags.get("met_savta"); },
    steps: [
      { story: "sc_opening" }
    ]
  },

  // ═══ ACT 1 — the first bass drop ═══
  // right after you meet savta, the empire tests the boulevard's sound system.
  {
    id: "intro_bass", map: "rothschild",
    when: function (E) { return E.flags.get("met_savta") && !E.flags.get("act1_done"); },
    steps: [
      { story: "sc_rumble", skipIf: "seen_intro" },
      { splash: "act1", skipIf: "seen_intro" },
      { story: "sc_grunt_intro", who: "empire_grunt", skipIf: "seen_intro" },
      { flag: "seen_intro" },
      { battle: { charId: "empire_grunt", level: 5 } },
      { story: "sc_grunt_beaten", who: "empire_grunt" },
      { flag: "act1_done" },
      { story: "sc_savta_warn", who: "savta" }
    ]
  },

  // avi shows you the empire's "notice" — the stakes get personal
  {
    id: "avi_notice", map: "hummus_avi",
    when: function (E) { return E.flags.get("act1_done"); },
    steps: [{ story: "sc_avi_notice", who: "avi" }]
  },

  // ═══ ACT 2 — free the zones ═══
  {
    id: "carmel_occupied", map: "carmel",
    when: function (E) { return E.flags.get("act1_done") && !E.flags.get("carmel_freed"); },
    steps: [
      { story: "sc_carmel_occ", who: "empire_captain", skipIf: "seen_carmel" },
      { flag: "seen_carmel" },
      { battle: { charId: "empire_captain", level: 7 } },
      { flag: "carmel_freed" },
      { story: "sc_carmel_free", who: "market_vendor" },
      { banner: "perk_unlocked" }
    ]
  },
  {
    id: "beach_occupied", map: "gordon_beach",
    when: function (E) { return E.flags.get("act1_done") && !E.flags.get("beach_freed"); },
    steps: [
      { story: "sc_beach_occ", who: "stella", skipIf: "seen_beach" },
      { flag: "seen_beach" },
      { battle: { charId: "stella", level: 8 } },
      { flag: "beach_freed" },
      { story: "sc_beach_free", who: "matkot_pro" },
      { banner: "perk_unlocked" }
    ]
  },
  {
    id: "teder_occupied", map: "teder",
    when: function (E) { return E.flags.get("act1_done") && !E.flags.get("teder_freed"); },
    steps: [
      { story: "sc_teder_occ", who: "empire_captain", skipIf: "seen_teder" },
      { flag: "seen_teder" },
      { battle: { charId: "empire_captain", level: 9 } },
      { flag: "teder_freed" },
      { story: "sc_teder_free", who: "dj" },
      { banner: "perk_unlocked" }
    ]
  },

  // ═══ ACT 3 — the final concert at kikar rabin ═══
  // not enough backing yet → the door stays shut (repeats every visit)
  {
    id: "finale_locked", map: "kikar_rabin", repeat: true,
    when: function (E) {
      return E.flags.get("carmel_freed") && E.flags.get("beach_freed") &&
        E.flags.get("teder_freed") && !E.flags.get("city_saved") &&
        E.clauses.count() < 6;
    },
    steps: [{ story: "sc_gate_locked", who: "empire_grunt" }]
  },
  {
    id: "finale", map: "kikar_rabin",
    when: function (E) {
      return E.flags.get("carmel_freed") && E.flags.get("beach_freed") &&
        E.flags.get("teder_freed") && !E.flags.get("city_saved") &&
        E.clauses.count() >= 6;
    },
    steps: [
      { story: "sc_finale_arrive", skipIf: "seen_finale" },
      { splash: "concert", skipIf: "seen_finale" },
      { story: "sc_stella_guard", who: "stella", skipIf: "seen_finale" },
      { flag: "seen_finale" },
      { battle: { charId: "stella", level: 10 }, skipIf: "finale_stella_down" },
      { flag: "finale_stella_down" },
      { story: "sc_jacky_intro", who: "jacky_bass", skipIf: "seen_jacky" },
      { flag: "seen_jacky" },
      { battle: { charId: "jacky_bass", level: 12 } },
      { story: "sc_jacky_beaten", who: "jacky_bass" },
      { story: "sc_savta_invite", who: "savta" },
      { splash: "shabbat" },
      { flag: "city_saved" },
      { banner: "city_saved_banner" },
      { music: "dayenu" },
      { hafuch: 3 }
    ]
  },

  // ═══ EPILOGUE — when the city is saved AND the lease is signed ═══
  {
    id: "epilogue", map: "rothschild",
    when: function (E) { return E.flags.get("city_saved") && E.flags.get("apartment_secured"); },
    steps: [
      { splash: "party" },
      { story: "sc_epilogue" },
      { story: "sc_epilogue2", who: "jacky_bass" },
      { flag: "true_end" }
    ]
  }
];

// ---- LEASE CLAUSES — the game's badges. collect 6 to enter the final concert ----
TLV.data.clauses = [
  { id: "c_savta",    icon: "👵", check: function (E) { return E.flags.get("met_savta"); } },
  { id: "c_bass",     icon: "🔊", check: function (E) { return E.flags.get("act1_done"); } },
  { id: "c_carmel",   icon: "🍅", check: function (E) { return E.flags.get("carmel_freed"); } },
  { id: "c_beach",    icon: "🏖️", check: function (E) { return E.flags.get("beach_freed"); } },
  { id: "c_teder",    icon: "🎧", check: function (E) { return E.flags.get("teder_freed"); } },
  { id: "c_culture",  icon: "🏛️", check: function (E) { return E.flags.get("culture_check"); } },
  { id: "c_delivery", icon: "🛵", check: function (E) { return E.flags.get("side_delivery_done"); } },
  { id: "c_games",    icon: "🏓", check: function (E) { return (E.save.stats.matkotBest || 0) >= 8 || (E.save.stats.hummusBest || 0) >= 5; } }
];

// ---- PROTEXIA — allies who vouch for you, each with a real perk ----
TLV.data.perks = [
  { id: "p_savta",  who: "savta",         check: function (E) { return E.flags.get("met_savta"); } },
  { id: "p_avi",    who: "avi",           check: function (E) { return E.flags.get("got_hummus"); } },
  { id: "p_vendor", who: "market_vendor", check: function (E) { return E.flags.get("carmel_freed"); } },
  { id: "p_matkot", who: "matkot_pro",    check: function (E) { return E.flags.get("beach_freed"); } },
  { id: "p_dj",     who: "dj",            check: function (E) { return E.flags.get("teder_freed"); } }
];
