// TLV-MON content file — QUESTS.
// the quest system runs on "flags" — little on/off switches the story flips as you
// play (winning a battle against someone sets the flag "beat_<their id>" automatically;
// story moments are wired in js/engine/quests.js).
// a quest step is done when its flag is set. the main quest's last flag is the WIN STATE.
// "main: true" quests always show in the quest log; side quests appear once started.
window.TLV = window.TLV || { data: {} };

TLV.data.quests = {
  main_lease: {
    name: "OPERATION: KEY MONEY",
    main: true,
    description: "Secure the impossible — a rent-controlled apartment in central Tel Aviv.",
    steps: [
      { id: "meet_savta",   flag: "met_savta",          desc: "Talk to Savta Tzipora on Rothschild" },
      { id: "beat_techbro", flag: "beat_tech_bro",      desc: "Out-hustle the Tech-Bro after the same flat" },
      { id: "get_hummus",   flag: "got_hummus",         desc: "Pick up Shimon's usual order at Hummus Avi" },
      { id: "culture",      flag: "culture_check",      desc: "Register 3 landmarks in the TLV-DEX" },
      { id: "landlord",     flag: "apartment_secured",  desc: "Convince Shimon the Landlord at Dizengoff Center" }
    ]
  },

  save_the_city: {
    name: "OPERATION: TURN IT DOWN",
    main: true,
    description: "The Karaoke Empire is claiming the city, zone by zone. Someone has to unplug it.",
    steps: [
      { id: "first_bass",  flag: "act1_done",    desc: "Face the Bass Soldier on Rothschild" },
      { id: "free_carmel", flag: "carmel_freed", desc: "Free the Carmel Market from the Empire" },
      { id: "free_beach",  flag: "beach_freed",  desc: "Free Gordon Beach from the Empire" },
      { id: "free_teder",  flag: "teder_freed",  desc: "Free Teder from the Empire" },
      { id: "finale",      flag: "city_saved",   desc: "Gather 6 lease clauses and crash the Final Concert at Kikar Rabin" }
    ]
  },

  side_delivery: {
    name: "SIDE QUEST: LOST IN DELIVERY",
    description: "The Wolt Rider trusted you with one final order.",
    steps: [
      { id: "accept",  flag: "side_delivery_started", desc: "Accept the Wolt Rider's last delivery (Florentin)" },
      { id: "deliver", flag: "side_delivery_done",    desc: "Bring the warm bag to the Drama Student at Habima" }
    ],
    reward: "2x hafuch"
  },

  side_set: {
    name: "SIDE QUEST: THE PERFECT SET",
    description: "The Teder DJ wants proof this city still has a soul.",
    steps: [
      { id: "meet_dj", flag: "side_set_started", desc: "Talk to the DJ at Teder (through Florentin)" },
      { id: "soul",    flag: "side_set_done",    desc: "Register 6 TLV-DEX landmarks, then come back" }
    ],
    reward: "the DJ joins your crew"
  }
};
