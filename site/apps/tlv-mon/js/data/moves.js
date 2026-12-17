// TLV-MON content file — MOVES.
// power = how hard it hits • acc = chance to land (out of 100) • type = uses the type chart.
// effect:"heal" makes it restore HP instead of dealing damage.
// to add a move: copy a line, give it a new id (the part before the colon), then add the id
// to someone's "moves" list in characters.js.
window.TLV = window.TLV || { data: {} };

TLV.data.moves = {
  yalla:           { name: "Yalla!",            type: "balagan",   power: 40, acc: 100, text: "rushes in with pure impatience!" },
  tachles:         { name: "Tachles",           type: "balagan",   power: 55, acc: 90,  text: "cuts straight to the point. it hurts." },
  hafuch_break:    { name: "Hafuch Break",      type: "balagan",   power: 0,  acc: 100, effect: "heal", text: "sips a cafe hafuch and feels restored." },

  oat_milk_splash: { name: "Oat Milk Splash",   type: "vibes",     power: 45, acc: 95,  text: "splashes a barista-grade oat flat white!" },
  vinyl_lecture:   { name: "Vinyl Lecture",     type: "vibes",     power: 55, acc: 90,  text: "explains why the analog pressing is superior." },
  fixie_charge:    { name: "Fixie Charge",      type: "vibes",     power: 50, acc: 90,  text: "charges in on a brakeless fixed-gear!" },
  pride_hype:      { name: "Pride Hype",        type: "vibes",     power: 60, acc: 85,  text: "unleashes overwhelming fabulous energy!" },

  exit_flex:       { name: "Exit Flex",         type: "hustle",    power: 60, acc: 85,  text: "mentions the startup that got acquired. twice." },
  crypto_pitch:    { name: "Crypto Pitch",      type: "hustle",    power: 70, acc: 60,  text: "pitches a coin. it might rug." },
  standup_meeting: { name: "Standup Meeting",   type: "hustle",    power: 40, acc: 100, text: "schedules a sync. morale plummets." },
  ltv_cac:         { name: "LTV/CAC Ratio",     type: "hustle",    power: 50, acc: 95,  text: "recites unit economics from memory." },

  guilt_trip:      { name: "Guilt Trip",        type: "oldschool", power: 55, acc: 95,  text: "asks why you never call." },
  bus_elbow:       { name: "Bus Elbow",         type: "oldschool", power: 45, acc: 100, text: "boards the number 5 like it's a contact sport." },
  back_in_my_day:  { name: "Back In My Day",    type: "oldschool", power: 50, acc: 90,  text: "reminds everyone this was all sand dunes!" },
  cheek_pinch:     { name: "Cheek Pinch",       type: "oldschool", power: 40, acc: 100, text: "pinches with terrifying affection." },
  cat_stare:       { name: "Judgmental Stare",  type: "oldschool", power: 45, acc: 100, text: "stares with ancient feline disappointment." },

  monologue:       { name: "Monologue",         type: "vibes",     power: 55, acc: 90,  text: "delivers an unsolicited Chekhov monologue." },
  clipboard_fine:  { name: "Clipboard Fine",    type: "hustle",    power: 60, acc: 85,  text: "issues a fine for vibe violations. 730 shekels." },

  megaphone:       { name: "Megaphone",         type: "street",    power: 55, acc: 90,  text: "amplifies an opinion to 120 decibels." },
  kickflip:        { name: "Kickflip",          type: "street",    power: 55, acc: 90,  text: "lands a kickflip off the curb!" },
  spray_tag:       { name: "Spray Tag",         type: "street",    power: 45, acc: 95,  text: "tags the wall mid-battle. disrespectful." },
  shuk_shout:      { name: "Shuk Shout",        type: "street",    power: 50, acc: 95,  text: "SHEKEL! SHEKEL! AVOCADO! deafening." },
  haggle:          { name: "Haggle",            type: "street",    power: 60, acc: 85,  text: "argues the price of your dignity down to nothing." },
  scooter_swerve:  { name: "Scooter Swerve",    type: "street",    power: 50, acc: 90,  text: "swerves through on an e-scooter. no helmet." },
  matkot_smash:    { name: "Matkot Smash",      type: "street",    power: 65, acc: 90,  text: "smashes a matkot ball in from low orbit!" },

  // karaoke empire arsenal (the full ars experience)
  karaoke_scream:  { name: "Karaoke Scream",    type: "balagan",   power: 65, acc: 85,  text: "belts a power ballad HALF A KEY OFF." },
  redbull_rush:    { name: "Vodka-Redbull",     type: "hustle",    power: 55, acc: 95,  text: "chugs a vodka-redbull and starts vibrating." },
  chain_flex:      { name: "Chain Flex",        type: "vibes",     power: 50, acc: 95,  text: "flexes three gold chains at once. blinding." },
  wallah_check:    { name: "WALLAH?!",          type: "street",    power: 60, acc: 90,  text: "asks 'WALLAH?!' — a question that lands like a verdict." },
  sneaker_flex:    { name: "Sacred Sneakers",   type: "hustle",    power: 55, acc: 95,  text: "points at the spotless white sneakers. never touched dirt. never will." },
  cologne_cloud:   { name: "Cologne Cloud",     type: "vibes",     power: 55, acc: 90,  text: "the cologne hits three seconds before he does." },
  gum_snap:        { name: "Gum Snap",          type: "balagan",   power: 50, acc: 100, text: "snaps gum at a frequency that breaks concentration." },
  achi_hug:        { name: "Achi Hug",          type: "oldschool", power: 0,  acc: 100, text: "crushing bro-hug. restores the soul.", effect: "heal" },

  // wellness district + extremely online arsenal
  pilates_hold:    { name: "Pilates Hold",      type: "vibes",     power: 55, acc: 95,  text: "holds a plank until your confidence gives out." },
  green_shake:     { name: "Spirulina Shake",   type: "hustle",    power: 55, acc: 90,  text: "offers a green shake. it attacks the palate." },
  third_eye:       { name: "Third Eye",         type: "vibes",     power: 60, acc: 90,  text: "sees through every one of your excuses. namaste." },
  breathwork:      { name: "Breathwork",        type: "oldschool", power: 0,  acc: 100, text: "takes one perfect breath. restores the soul.", effect: "heal" },
  doomscroll:      { name: "Doomscroll",        type: "balagan",   power: 60, acc: 90,  text: "shows you the group chat. your worldview takes damage." },
  slack_ping:      { name: "Slack Ping",        type: "hustle",    power: 55, acc: 95,  text: "sends 'quick question?' at 23:47." }
};
