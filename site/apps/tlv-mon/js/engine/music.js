// ENGINE — music: looping chiptune background themes, one per zone, synthesized
// live with WebAudio (no audio files needed). themes are real Israeli/Hebrew
// melodies transcribed into the game's synth (e.g. Dayenu, from dayenu.mid),
// plus some written in that Tel Aviv / mizrahi-klezmer flavor — all played
// pokemon-route style. add a tune: drop its notes in THEMES, point a zone at it.
//
// how it works: each theme is a "lead" line + a "bass" line written as little
// note arrays. a look-ahead scheduler queues notes a fraction of a second in
// advance so the loop never drifts or stutters. E.music.sync() (called from the
// main loop) looks at what's happening in the game and switches theme to match.
// music has its OWN mute (defaults to muted — the game opens silent), separate
// from the sfx mute ("M" key). toggle it from the pause menu; persists across
// sessions in localStorage, same pattern as the language setting.
(function () {
  const E = TLV.engine;
  const MU = E.music = {};

  MU.muted = (function () {
    try { const v = localStorage.getItem("tlvmon_music_muted"); return v === null ? true : v === "1"; }
    catch (e) { return true; }
  })();
  MU.setMuted = function (m) {
    MU.muted = m;
    try { localStorage.setItem("tlvmon_music_muted", m ? "1" : "0"); } catch (e) { }
  };

  let ctx = null, masterGain = null, noiseBuf = null;
  let timer = null;
  let cur = null;         // current theme name
  let built = null;       // compiled events for the current theme
  let step = 0, nextTime = 0;
  let active = [];        // live oscillators (so we can hush them on switch)

  // ---------- note helpers ----------

  // turn a note name ("E4", "G#5", "Bb2") into a frequency in Hz
  function freq(name) {
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
    if (!m) return 0;
    const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]];
    const semi = base + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
    const midi = (parseInt(m[3], 10) + 1) * 12 + semi;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // a single chiptune note with a soft attack/decay so it doesn't click
  function note(f, dur, type, vol, t) {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.setValueAtTime(vol, t + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(masterGain);
    o.start(t); o.stop(t + dur + 0.03);
    active.push(o);
    if (active.length > 32) active.shift();
  }

  // percussion (the GBA "noise channel"): k=kick, s=snare, h=hi-hat
  function drum(kind, t) {
    if (!ctx || !noiseBuf) return;
    if (kind === "k") { // kick: a quick downward pitch thump
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      o.connect(g); g.connect(masterGain); o.start(t); o.stop(t + 0.16);
      return;
    }
    // snare / hat = filtered noise burst
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = "highpass";
    const g = ctx.createGain();
    const isS = kind === "s";
    f.frequency.value = isS ? 1400 : 7000;
    const dur = isS ? 0.13 : 0.035, vol = isS ? 0.05 : 0.022;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(masterGain);
    src.start(t); src.stop(t + dur + 0.02);
  }

  // ---------- themes ----------
  // '-' = hold the previous note longer · '.' = rest. bass tiles to fit the lead.

  const THEMES = {
    // DAYENU — the real Passover melody, transcribed from dayenu.mid, with a
    // bubbling arpeggio + walking bass + drums for that full pokemon-route sound.
    // two full sections (A: the "da-da-yenu" refrain, B: the verse that climbs to
    // C6 and resolves), 77 steps. plays on the title screen.
    dayenu: { tempo: 0.18,
      lead: ['E5','G5','G5','G5','A5','G5','F5','G5','G5','G5','G5','G5','F5','E5','G5','D5','E5','G5','D5','F5','E5','D5','.','C5','-','.','E5','G5','G5','G5','A5','G5','F5','G5','G5','G5','A5','G5','F5','E5','D5','F5','E5','G5','F5','E5','-','D5','C5','-','.','.','E5','E5','-','G5','F5','D5','F5','F5','-','A5','G5','E5','G5','.','G5','C6','B5','.','B5','G5','A5','B5','G5','E5','C5'],
      arp:  ['C4','E4','G4','G4','D4','G4','B4','E4','C4','E4','B4','G4','D4','E4','G4','G4','C4','E4','B4','G4','C4','G4','B4','E4','D4','E4','G4','E4','D4','G4','B4','G4','C4','E4','B4','G4','D4','G4','B4','E4','D4','G4','G4','G4','D4','E4','G4','G4','C4','G4','G4','E4','C4','E4','G4','E4','D4','G4','B4','G4','C4','E4','G4','G4','D4','E4','G4','G4','G4','B4','D5','B4','G4','C4','E4','D4','C4'],
      bass: ['C2','.','C2','G1','.','G1','.','C2','C2','.','G1','G1','.','C2','.','G1','C2','.','G1','.','C2','B1','.','C2','G1','C2','C2','.','G1','G1','.','G1','C2','.','G1','.','G1','G1','.','C2','G1','.','C2','G1','.','C2','.','B1','C2','G1','C2','.','C2','.','C2','G1','.','G1','.','C2','C2','.','G1','G1','.','C2','.','G1','G1','.','G1','G1','.','C2','.','G1','C2'],
      drums:['k','h','s','h','k','h','s','h'] },

    // bright, heroic — kept as a spare start-screen theme
    title: { tempo: 0.16,
      lead: ['D5','.','A4','.','D5','E5','F#5','-','E5','D5','.','A4','B4','-','A4','.'],
      bass: ['D2','.','A2','.','B2','.','F#2','.'] },

    // Rothschild: leafy boulevard, relaxed major
    rothschild: { tempo: 0.165,
      lead: ['G4','A4','B4','-','D5','-','B4','A4','G4','-','E4','G4','D4','-','-','.'],
      bass: ['G2','.','D3','.','C3','.','D3','.'] },

    // Carmel market: busy, bouncy, freygish (that mizrahi shuk energy)
    carmel: { tempo: 0.135,
      lead: ['E4','F4','G#4','A4','B4','-','A4','G#4','F4','-','E4','.','B3','C4','D4','E4'],
      bass: ['E2','.','E2','.','A2','.','B2','.'] },

    // Florentin: funky, grungy A-minor
    florentin: { tempo: 0.145,
      lead: ['A4','C5','-','A4','G4','-','E4','G4','A4','-','C5','D5','C5','A4','-','.'],
      bass: ['A2','A2','.','A2','G2','.','E2','.'] },

    // Dizengoff Center: poppy, upbeat C-major
    dizengoff: { tempo: 0.15,
      lead: ['C5','E5','G5','-','E5','C5','D5','-','E5','G5','E5','D5','C5','-','-','.'],
      bass: ['C2','.','G2','.','A2','.','F2','.'] },

    // Habima: stately, cultural E-minor
    habima: { tempo: 0.17,
      lead: ['E5','-','D5','-','B4','-','C5','D5','E5','-','B4','-','A4','-','-','.'],
      bass: ['E2','.','B2','.','C3','.','B2','.'] },

    // Rabin Square: driving, marching D-minor
    kikar_rabin: { tempo: 0.14,
      lead: ['D5','D5','A4','D5','F5','-','E5','D5','C5','-','A4','C5','D5','-','-','.'],
      bass: ['D2','D2','D2','D2','A2','A2','C3','C3'] },

    // Teder: club groove, fast electronic A-minor
    teder: { tempo: 0.125,
      lead: ['A4','.','A4','C5','.','E5','.','A4','.','G4','.','E4','G4','.','A4','.'],
      bass: ['A1','A1','A1','A1','E2','E2','G1','G1'] },

    // Gordon Beach: chill, sunny A-major pentatonic
    beach: { tempo: 0.175,
      lead: ['A4','-','C#5','-','E5','-','C#5','B4','A4','-','F#4','A4','B4','-','-','.'],
      bass: ['A2','.','E2','.','F#2','.','D2','.'] },

    // Old Jaffa: ancient port, slow freygish — oud-like
    jaffa: { tempo: 0.185,
      lead: ['E4','-','F4','-','E4','D4','C4','-','D4','E4','-','F4','E4','-','-','.'],
      bass: ['E2','-','-','-','A2','-','-','-'] },

    // Hummus Avi: cozy little F-major loop
    hummus: { tempo: 0.16,
      lead: ['F4','G4','A4','-','C5','-','A4','G4','F4','-','-','.','C4','F4','-','.'],
      bass: ['F2','.','C3','.','D3','.','C3','.'] },

    // regular battle: tense, fast E-minor
    battle: { tempo: 0.12,
      lead: ['E5','E5','B4','E5','G5','F#5','E5','D5','E5','B4','D5','E5','G5','-','-','.'],
      bass: ['E2','E2','E2','E2','C2','C2','D2','D2'] },

    // Arsen, the secret matkot king: heavy, epic boss D-minor
    boss: { tempo: 0.13,
      lead: ['D5','-','A4','-','D5','F5','E5','D5','C5','-','A4','-','D5','-','-','.'],
      bass: ['D2','D2','A2','A2','Bb1','Bb1','C2','C2'] },

    // KARAOKE EMPIRE — mizrahi-trap: freygish ornaments over booming 808-style
    // bass and rolling hi-hats. loud, proud, chaval al hazman.
    empire: { tempo: 0.105,
      lead: ['E5','F5','E5','.','B4','C5','B4','A4','G#4','A4','B4','C5','B4','A4','-','.'],
      arp:  ['E3','B3','E4','B3','E3','C4','E4','C4','E3','B3','E4','B3','D3','A3','D4','A3'],
      bass: ['E1','E1','E1','E1','F1','F1','E1','E1','E1','E1','E1','E1','D1','D1','E1','E1'],
      drums:['k','h','h','h','s','h','k','h','k','h','h','h','s','h','h','h'] },

    // SHABBAT — the whole city exhales. slow, warm, almost a lullaby
    shabbat: { tempo: 0.30,
      lead: ['A4','-','C5','-','B4','-','G4','-','A4','-','E4','-','-','.','.','.'],
      bass: ['A2','-','-','-','E2','-','-','-'] }
  };

  // which theme each map plays in the overworld
  const ZONE = {
    rothschild: 'rothschild', carmel: 'carmel', florentin: 'florentin',
    dizengoff: 'dizengoff', habima: 'habima', kikar_rabin: 'kikar_rabin',
    teder: 'teder', gordon_beach: 'beach', hummus_avi: 'hummus', jaffa: 'jaffa'
  };

  // stretch a (usually short) pattern to cover the whole loop by repeating it
  function tile(arr, steps) {
    const out = [];
    for (let i = 0; i < steps; i++) out.push(arr[i % arr.length]);
    return out;
  }

  // compile one pitched voice's note array into timed events ('-' extends a
  // note, '.' is a rest)
  function channel(arr, type, vol) {
    const ev = [];
    let i = 0;
    while (i < arr.length) {
      const v = arr[i];
      if (v === '.' || v === '-' || v == null) { i++; continue; }
      let dur = 1, j = i + 1;
      while (j < arr.length && arr[j] === '-') { dur++; j++; }
      ev.push({ step: i, dur: dur, freq: freq(v), type: type, vol: vol });
      i = j;
    }
    return ev;
  }

  function compile(name) {
    const th = THEMES[name];
    const steps = th.lead.length;
    let events = channel(th.lead, 'square', 0.05);
    if (th.arp) events = events.concat(channel(tile(th.arp, steps), 'square', 0.022));
    if (th.bass) events = events.concat(channel(tile(th.bass, steps), 'triangle', 0.055));
    if (th.drums) {
      const d = tile(th.drums, steps);
      for (let i = 0; i < steps; i++) if (d[i] && d[i] !== '.') events.push({ step: i, drum: d[i] });
    }
    return { steps: steps, tempo: th.tempo, events: events };
  }

  // ---------- scheduler ----------

  function scheduleStep(i, t) {
    if (E.sfx.muted || MU.muted || !built) return;
    for (const e of built.events) {
      if (e.step !== i) continue;
      if (e.drum) drum(e.drum, t);
      else note(e.freq, e.dur * built.tempo * 0.95, e.type, e.vol, t);
    }
  }

  function tick() {
    if (!ctx || ctx.state !== "running" || !built) return;
    while (nextTime < ctx.currentTime + 0.13) {
      scheduleStep(step, nextTime);
      nextTime += built.tempo;
      step = (step + 1) % built.steps;
    }
  }

  // ---------- public API ----------

  // create the audio context (browsers only allow this after a user gesture —
  // called alongside E.sfx.unlock from the first key/touch)
  MU.unlock = function () {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.5;            // keep music under the sfx
      masterGain.connect(ctx.destination);
      // a short white-noise buffer reused for every snare/hi-hat hit
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
      const nd = noiseBuf.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      timer = setInterval(tick, 25);
    } catch (e) { ctx = null; }
  };

  // switch to a theme (no-op if it's already playing)
  MU.play = function (name) {
    if (!THEMES[name] || name === cur) return;
    cur = name;
    built = compile(name);
    step = 0;
    if (ctx) nextTime = ctx.currentTime + 0.06;
    active = []; // let old notes ring out & fade on their own
  };

  // look at the game state and pick the right theme automatically
  MU.sync = function () {
    if (!ctx) return;
    const m = E.mode;
    let want;
    const EMPIRE = { empire_grunt: 1, empire_captain: 1, stella: 1 };
    if (m === "overworld") {
      want = E.clock.isShabbat() ? "shabbat"
        : ZONE[E.overworld && E.overworld.mapId] || "rothschild";
    }
    else if (m === "battle") {
      const en = (E.battle.st && E.battle.st.enemy) || (E.battle.st && { id: E.battle.st.id });
      want = (en && (en.id === "arsen" || en.id === "jacky_bass")) ? "boss"
        : (en && EMPIRE[en.id]) ? "empire" : "battle";
    }
    else if (m === "matkot") want = "beach";
    else if (m === "hummus") want = "hummus";
    else if (m === "title") want = "dayenu";
    else return; // menus, dex, quests, win → keep whatever is already playing
    if (want !== cur) MU.play(want);
  };
})();
