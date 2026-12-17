// TLV-MON content file — the TELAVIVIANS (the characters you meet and battle).
// battleMode options:
//   "classic" = pokemon-style HP fight
//   "banter"  = a comeback-line duel (you pick replies, build CRED)
//   "none"    = talk-only story character
// "dex" is the encyclopedia blurb shown in the TLV-DEX after you've met them.
// to add a character: copy one, change the id + fields, then place them on a map in maps.js.
window.TLV = window.TLV || { data: {} };

TLV.data.player = {
  name: "OLEH", type: "balagan", level: 5,
  hp: 30, atk: 12, def: 11,
  moves: ["yalla", "tachles", "oat_milk_splash", "hafuch_break"],
  bag: { hafuch: 4 }
};

TLV.data.characters = {

  hipster: {
    name: "Roy the Hipster", emoji: "🧔", type: "vibes", battleMode: "classic",
    hp: 20, atk: 10, def: 9,
    moves: ["oat_milk_splash", "vinyl_lecture", "fixie_charge", "yalla"],
    dex: "The film camera is his grandfather's Leica from Lodz. Film is 60 shekels a roll, so he is saving it for the perfect shot. Eleven years now.",
    lines: ["'Digital? Sure. If you hate texture, honesty... and yourself. This is a LEICA, achi.'"],
    afterLine: "'...that was decisive. Maybe YOU are the shot. Hold still— no. Never mind. Not yet.'"
  },

  tech_bro: {
    name: "Tom the Tech-Bro", emoji: "🤳", type: "hustle", battleMode: "classic",
    hp: 24, atk: 12, def: 9,
    moves: ["exit_flex", "standup_meeting", "crypto_pitch", "ltv_cac"],
    dex: "Found between Rothschild and Sarona at 9:58am holding a cold brew. Says 'bandwidth' instead of 'time'.",
    lines: ["'Oh — you're ALSO after Shimon's apartment? Cute. I already sent him a pitch deck about myself.'"],
    afterLine: "'Fine, I'll pivot. There's a penthouse in Ramat Gan with better unit economics anyway.'"
  },

  finance_man: {
    name: "Guy the Finance Man", emoji: "💼", type: "hustle", battleMode: "classic",
    hp: 26, atk: 12, def: 11,
    moves: ["exit_flex", "ltv_cac", "standup_meeting", "guilt_trip"],
    dex: "Shirt one size too tight, watch two sizes too big. Migrates daily between the towers and Dizengoff.",
    lines: ["'Quick one — renting or buying? Either way you're losing money. Let me show you.'"],
    afterLine: "'Strong performance. I'd allocate to you.'"
  },

  extroverted_gays: {
    name: "Ido & Yuval", emoji: "🌈", type: "vibes", battleMode: "banter",
    hp: 24, atk: 12, def: 10,
    moves: ["pride_hype", "oat_milk_splash", "yalla", "vinyl_lecture"],
    dex: "The street's unofficial welfare department: first at every housewarming, meal train and heartbreak. They fill your calendar so nobody spends a holiday alone.",
    lines: ["'Honey. NEW FACE! Sit, eat something. Shabbat is at ours — no, that was not a question.'"],
    afterLine: "'You are in the group chat now. There is no leaving the group chat. Kisses!'",
    banter: {
      intro: "They circle you with overwhelming warmth. It's a VIBE CHECK!",
      rounds: [
        { line: "'OMG the whole look. Who ARE you? Tell us everything.'",
          replies: [
            { text: "'Just moved here. Already in love with this city.'", score: 2 },
            { text: "'Mostly looking for an apartment, honestly.'", score: 0 },
            { text: "'Please don't perceive me.'", score: -1 }
          ] },
        { line: "'We're doing aperol at Gordon Beach at sunset. You're coming. Right?'",
          replies: [
            { text: "'Obviously. I'll bring watermelon and bad gossip.'", score: 2 },
            { text: "'Maybe, if I finish my errands.'", score: 0 },
            { text: "'I don't really do beaches.'", score: -1 }
          ] },
        { line: "'Rate our outfits. Be honest. We can take it.'",
          replies: [
            { text: "'Eleven out of ten. The city should pay YOU rent.'", score: 2 },
            { text: "'Very nice. Very... coordinated.'", score: 0 },
            { text: "'You look cold.'", score: -1 }
          ] }
      ],
      winText: ["'ADOPTED. You're adopted now. You have plans every night this week.'", "You gained CRED and two new best friends!"],
      loseText: ["'Hmm. Low energy. We'll circle back, motek.' They glide away toward someone more fun."]
    }
  },

  florentin_skater: {
    name: "Ben the Skater", emoji: "🛹", type: "street", battleMode: "classic",
    hp: 22, atk: 12, def: 8,
    moves: ["kickflip", "spray_tag", "scooter_swerve", "yalla"],
    dex: "Turned down a sponsorship at nineteen — leaving the four blocks felt like betrayal. Guards fresh graffiti from the grey-paint crews. The board was his brother's.",
    lines: ["'See that wall? Three stories in one wall. The city painted it grey twice. We brought it back twice. Anyway — race you to the curb.'"],
    afterLine: "'Respect. You fall like someone who gets up right. That is the whole sport, basically.'"
  },

  market_vendor: {
    name: "Zion the Vendor", emoji: "🍅", type: "street", battleMode: "classic",
    hp: 26, atk: 11, def: 11,
    moves: ["shuk_shout", "haggle", "bus_elbow", "guilt_trip"],
    dex: "Voice measured at 110 decibels. Will insult your tomato-choosing technique, then give you extra for free.",
    lines: ["'TWENTY SHEKEL! For you — twenty-two! Why? Because you hesitated!'"],
    afterLine: "'Okay okay, you win. Take a mango. TAKE THE MANGO.'"
  },

  polania: {
    name: "Pnina the Polania", emoji: "👵", type: "oldschool", battleMode: "classic",
    gender: "f",
    hp: 24, atk: 13, def: 10,
    moves: ["guilt_trip", "cheek_pinch", "back_in_my_day", "bus_elbow"],
    dex: "Apex predator of the number 5 bus. Her sigh can lower your self-esteem from forty meters.",
    lines: ["'You look skinny. Sit. SIT. We battle after you eat something.'"],
    afterLine: "'Beautiful. Now call your mother. She worries.'"
  },

  wolt_rider: {
    name: "Amir the Wolt Rider", emoji: "🛵", type: "street", battleMode: "classic",
    hp: 20, atk: 13, def: 7,
    moves: ["scooter_swerve", "yalla", "kickflip", "shuk_shout"],
    dex: "Nursing student by day, rider by night, admin of the riders' group chat since the pay-per-meter change. Off the clock, he delivers medicine to savtas at midnight. Free.",
    lines: ["'One second achi, the order is getting cold... done. Delivered. You were saying? Quick, I have nine minutes.'"],
    afterLine: "'Take my number. Not for Wolt — for if you ever need something fast. Street rate: free.'"
  },

  tlv_cat: {
    name: "Burekas the Cat", emoji: "🐈", type: "oldschool", battleMode: "classic",
    hp: 18, atk: 12, def: 9,
    moves: ["cat_stare", "bus_elbow", "yalla", "cheek_pinch"],
    dex: "The notched ear means the street clinic caught him once. ONCE. Owns nothing, guards everything — sits with the loneliest person on the block every evening, same hour, like a shift.",
    lines: ["'...' (he looks at you, then at the empty half of the bench, then back at you. it is an instruction.)"],
    afterLine: "'...' (one slow blink. you have been adopted. there is no appeals process.)"
  },

  juice_guy: {
    name: "Shlomo the Juice Guy", emoji: "🥤", type: "street", battleMode: "classic",
    hp: 22, atk: 11, def: 10,
    moves: ["shuk_shout", "haggle", "yalla", "oat_milk_splash"],
    dex: "Forearms from twenty years of pomegranates, memory from twenty years of regulars. People tell the juice guy everything. He squeezes, listens, and never repeats a word.",
    lines: ["'You look tired, neshama. Extra ginger. Do not argue — I have been reading faces since before you had a lease.'"],
    afterLine: "'On the house. And whatever is on your shoulders — leave half of it here. That is what the counter is for.'"
  },

  landlord: {
    name: "Shimon the Landlord", emoji: "🗝️", type: "oldschool", battleMode: "banter",
    hp: 30, atk: 14, def: 14,
    moves: ["guilt_trip", "back_in_my_day", "exit_flex", "bus_elbow"],
    dex: "Inherited the building in the key-money era. Interviews tenants like a suspicious bank — but he is not choosing a payer, he is choosing who joins shabbat dinner.",
    lines: ["'The boiler is new. NEW. 2009. Now sit. Why should I trust you with my late Rivka's floor tiles?'"],
    afterLine: "'You will water the balcony plants. They were Rivka's. That is in the contract too.'",
    banter: {
      intro: "Shimon looks you up and down for a long, long time. The NEGOTIATION begins!",
      rounds: [
        { line: "'I have forty offers. A tech couple offered a year upfront. Why you?'",
          replies: [
            { text: "'Because I'll actually LIVE here. Not flip it on Airbnb.'", score: 2 },
            { text: "'I can do two months upfront. Maybe three.'", score: 0 },
            { text: "'Have you considered accepting crypto?'", score: -1 }
          ] },
        { line: "'The apartment has character. The boiler sings. The floor is original 1936.'",
          replies: [
            { text: "'Original 1936? In a Bauhaus building? That's a treasure.'", score: 2 },
            { text: "'I can live with a musical boiler.'", score: 0 },
            { text: "'I'd renovate everything, obviously.'", score: -1 }
          ] },
        { line: "'Last question. What is in the bag?'",
          replies: [
            { text: "'Hummus from Avi. Extra pickles. Still warm. For you.'", score: 2 },
            { text: "'Groceries.'", score: 0 },
            { text: "'Protein powder.'", score: -1 }
          ] }
      ],
      winText: ["Shimon is quiet. He wipes something from his eye.", "'Tzipora was right about you. The apartment is yours. 1936 building... 1936 price.'", "He hands you THE KEY."],
      loseText: ["'Mmm. No. Come back when you understand this city a little better.'", "(Tip: register more TLV-DEX entries and win more battles, then try him again.)"]
    }
  },

  theater_kid: {
    name: "Elidor the Theater Kid", emoji: "🎭", type: "vibes", battleMode: "classic",
    hp: 22, atk: 11, def: 9,
    moves: ["monologue", "vinyl_lecture", "pride_hype", "yalla"],
    dex: "Third audition season. Keeps every rejection letter in a shoebox and quotes them like reviews. Performs Chekhov to the pigeons at 7am — stage time is stage time.",
    lines: ["'Perfect. PERFECT. A stranger, a square, golden hour. Scene! ...wait, sit down, this is a two-hander now.'"],
    afterLine: "'Note the exit. THAT is how a second act ends. The shoebox feels one letter lighter today.'"
  },

  protest_regular: {
    name: "Ilan the Protest Regular", emoji: "🪧", type: "oldschool", battleMode: "classic",
    hp: 24, atk: 12, def: 10,
    moves: ["megaphone", "guilt_trip", "back_in_my_day", "shuk_shout"],
    dex: "First march in '82, has not missed one since. After November '95 he swore the square would never stand empty again. Brings a drum, snacks, and water for everyone.",
    lines: ["'Bike lanes, trees, the beach, quiet, LOUD — does not matter what tonight is about. Showing up is the thing. Grab a drum, I brought spares.'"],
    afterLine: "'Good arm. Next time bring a friend. An empty square is the only thing I am afraid of.'"
  },

  pakach: {
    name: "Sasson the Pakach", emoji: "📋", type: "hustle", battleMode: "classic",
    hp: 24, atk: 12, def: 11,
    moves: ["clipboard_fine", "standup_meeting", "bus_elbow", "ltv_cac"],
    dex: "Never fixed a ticket in his life — especially not for his mother. Off shift he reports broken streetlights, pushes stuck cars, and feeds a certain street cat.",
    lines: ["'Red-and-white curb. RED. AND. WHITE. This is not cruelty, neshama — it is 730 shekels of civilization.'"],
    afterLine: "'The fine stands. Obviously. But I will wait with you for the tow truck. Take my thermos, it is cold out.'"
  },

  dj: {
    name: "Nadav the Teder DJ", emoji: "🎧", type: "vibes", battleMode: "classic",
    hp: 24, atk: 12, def: 10,
    moves: ["vinyl_lecture", "pride_hype", "spray_tag", "yalla"],
    dex: "A digger. Hunts flea-market crates for forgotten Israeli grooves, then finds the original artists and plays them their own songs at Teder — some have not heard themselves in 40 years.",
    lines: [],
    afterLine: "'Side B, track four, 1974, pressed in Jaffa, forgotten by everyone except tonight. Listen. THIS is why we dig.'"
  },

  lifeguard: {
    name: "Rami the Lifeguard", emoji: "🛟", type: "oldschool", battleMode: "classic",
    hp: 26, atk: 12, def: 11,
    moves: ["megaphone", "guilt_trip", "shuk_shout", "yalla"],
    dex: "Has yelled 'OUT OF THE WATER' through the speaker since 1987. Nobody has ever been sure exactly why.",
    lines: ["'You! Past the buoys! Yes, YOU — wait, you're not even swimming. Doesn't matter. OUT!'"],
    afterLine: "'Fine. You can stay. The sea approves of you.'"
  },

  matkot_pro: {
    name: "Dana the Matkot Pro", emoji: "🏓", type: "street", battleMode: "none",
    gender: "f",
    hp: 1, atk: 1, def: 1, moves: [],
    dex: "The metronome of the beach. The 'tock' of her paddle sets the rhythm of the entire coastline.",
    lines: [],
    afterLine: "'No shame. The sea humbles everyone eventually.'"
  },

  arsen: {
    name: "Arsen the Matkot King", emoji: "👑", type: "street", battleMode: "classic",
    hp: 34, atk: 16, def: 14,
    moves: ["matkot_smash", "haggle", "shuk_shout", "scooter_swerve"],
    dex: "King of the only sport with no winners — matkot has no score, you keep the rally alive TOGETHER. 350 paddles at home. The beach crew is his family.",
    lines: ["'You came to beat matkot? Achi. Nobody beats matkot. The rally is not against you — it is WITH you. Show me your wrist.'"],
    afterLine: "'The rally never ends. It just changes partners. Tomorrow, six a.m. Bring nothing.'"
  },

  savta: {
    name: "Savta Tzipora", emoji: "👵", type: "oldschool", battleMode: "none",
    hp: 1, atk: 1, def: 1, moves: [],
    dex: "Knows everyone, sees everything, runs the real estate market of the entire street from one bench.",
    lines: []
  },

  avi: {
    name: "Avi", emoji: "🧆", type: "oldschool", battleMode: "none",
    hp: 1, atk: 1, def: 1, moves: [],
    dex: "Started from his father's cart. One dish, cash only, opens at eight, closes when the pot is empty. A chain once offered to franchise him. He raised the ladle.",
    lines: []
  },

  // ---- THE KARAOKE EMPIRE ----
  // a very specific crew with a very specific dream: to fix this uptight city
  // with ballads, loyalty and vodka-redbull. they think they're the good guys.
  // WRITING RULE (see CHARACTER_BIBLE.md): every one of them has a private
  // layer that contradicts the shell — that's what keeps them characters, not
  // punching bags. affectionate roast, always.

  empire_grunt: {
    name: "Nehorai", emoji: "😎", type: "street", battleMode: "classic",
    hp: 26, atk: 12, def: 10,
    moves: ["wallah_check", "sneaker_flex", "chain_flex", "redbull_rush"],
    dex: "Foot soldier of the Karaoke Empire. Gym arms, grandpa tank top, sneakers whiter than snow. Calls his savta every single night, no exceptions.",
    lines: ["'Achi! ACHI! You smell that? 400-shekel cologne. Now listen — this city forgot how to sing.'"],
    afterLine: "'Walla, you fight from the heart. That's an ars heart, achi. Biggest compliment I own.'"
  },

  empire_captain: {
    name: "Kobi Premium", emoji: "🕶️", type: "balagan", battleMode: "classic",
    hp: 30, atk: 14, def: 12,
    moves: ["karaoke_scream", "cologne_cloud", "gum_snap", "redbull_rush"],
    dex: "Middle management, self-declared legend. Owns 400 karaoke discs and exactly one volume setting. The 'Premium' is self-appointed.",
    lines: ["'Shhh. You hear that? That's me singing. I'm recording a cover. Take 47.'"],
    afterLine: "'You won, sababa. But nobody wins against the FEELING. Chaval al hazman.'"
  },

  stella: {
    name: "Ortal", emoji: "💅", type: "hustle", battleMode: "classic",
    gender: "f",
    hp: 30, atk: 15, def: 12,
    moves: ["chain_flex", "cologne_cloud", "karaoke_scream", "haggle"],
    dex: "Jacky's chief of security — and the Empire's actual brain, which everyone knows and nobody says. Her nails are longer than your lease and twice as sharp.",
    lines: ["'Kapara, you're cute, but nobody sees Jacky without going through me. NOBODY.'"],
    afterLine: "'Okay. OKAY. You pass. Tell Jacky that Ortal said you're real. He listens to me. Obviously.'"
  },

  // ---- the wellness district + the extremely online ----

  pilates_girl: {
    name: "Neta the Pilates Girl", emoji: "🤸", type: "vibes", battleMode: "classic",
    gender: "f",
    hp: 27, atk: 13, def: 12,
    moves: ["pilates_hold", "green_shake", "oat_milk_splash"],
    dex: "Her week is built around the 6:45 class — the one hour nobody can reach her. The routine looks like image. It is actually armor, rebuilt rep by rep.",
    lines: ["'I have four minutes between classes. That is enough to win. Core engaged?'"],
    afterLine: "'Respectable form. Friday, 13:00, hummus at Avi's — the cheat meal is sacred. Do NOT tell my nutritionist.'"
  },

  yoga_teacher: {
    name: "Ella the Yoga Teacher", emoji: "🧘", type: "vibes", battleMode: "classic",
    gender: "f",
    hp: 30, atk: 12, def: 13,
    moves: ["third_eye", "breathwork", "pilates_hold"],
    dex: "Everyone comes to her for calm. Her own mind races like Ayalon traffic — she teaches because saying 'breathe' out loud is how she remembers to. A worry list lives in the mat bag.",
    lines: ["'Before we begin — exhale. Whatever you are carrying, it can wait one breath. ...Now we begin.'"],
    afterLine: "'You hold tension in the shoulders. Sunset class on the beach, no charge. My savta taught me the sea trick — it works.'"
  },

  gen_z: {
    name: "Noam the Gen Z", emoji: "📱", type: "balagan", battleMode: "classic",
    hp: 25, atk: 13, def: 10,
    moves: ["doomscroll", "scooter_swerve", "spray_tag"],
    dex: "The irony is a shield. Behind it: organized a meme fundraiser that saved a classmate's dog, and calls their savta every single day. Posts 'no thoughts' — has forty essay drafts.",
    lines: ["'ok boomer energy but make it quest NPC. wait. am I the NPC? this is literally not real. ok fight I guess.'"],
    afterLine: "'that was lowkey iconic of you. posting it. no cap. ...deleting it. no wait, posting it.'"
  },

  hitechist: {
    name: "Alon the Hi-Techist", emoji: "💻", type: "hustle", battleMode: "classic",
    hp: 28, atk: 13, def: 11,
    moves: ["slack_ping", "standup_meeting", "green_shake"],
    dex: "Company hoodie, golden handcuffs. Keeps a folder called 'the bakery plan' and opens it every friday. Over-tips every courier — his first job was deliveries, and he has not forgotten.",
    lines: ["'One sec, I am in a meeting. And at the gym. And ordering Wolt. Work-life balance, achi — I do all three badly at once.'"],
    afterLine: "'You know what, good reminder that I am replaceable. ...I am going to open the bakery folder tonight.'"
  },

  jacky_bass: {
    name: "Jacky Bass", emoji: "🎤", type: "balagan", battleMode: "classic",
    hp: 40, atk: 17, def: 15,
    moves: ["karaoke_scream", "wallah_check", "achi_hug", "chain_flex"],
    dex: "King of the Karaoke Empire. Youngest of nine from a development town. Built it all from nothing — some of it, maybe, from less than nothing.",
    lines: ["'They wouldn't let me in, achi. DRESS CODE, they said. So I brought my own party. City-sized.'"],
    afterLine: "'One night a week. Legal. With a permit. ...Savta really invited me for shabbat dinner?'"
  }
};
