// ENGINE — sfx: tiny chiptune sound effects, synthesized live with WebAudio
// (the browser's built-in synthesizer) — no audio files needed.
// press M in-game to mute/unmute.
(function () {
  const E = TLV.engine;
  let ctx = null;

  const SFX = E.sfx = { muted: false };

  // browsers only allow sound after the user touches a key/button —
  // this gets called on the first input and quietly turns audio on
  SFX.unlock = function () {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch (e) { ctx = null; }
  };

  // one little beep: frequency, duration, wave shape, volume, start delay, pitch slide
  function tone(freq, dur, type, vol, delay, slide) {
    if (!ctx || SFX.muted) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "square";
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.linearRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.05, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  const lib = {
    move:      function () { tone(880, 0.04, "square", 0.03); },
    confirm:   function () { tone(660, 0.05, "square", 0.04); tone(990, 0.07, "square", 0.04, 0.05); },
    back:      function () { tone(440, 0.06, "square", 0.03); },
    hit:       function () { tone(190, 0.1, "sawtooth", 0.06, 0, -70); },
    superhit:  function () { tone(170, 0.12, "sawtooth", 0.08, 0, -90); tone(120, 0.12, "sawtooth", 0.06, 0.06, -60); },
    heal:      function () { tone(523, 0.07, "triangle", 0.05); tone(659, 0.07, "triangle", 0.05, 0.07); tone(784, 0.1, "triangle", 0.05, 0.14); },
    encounter: function () { tone(700, 0.08, "square", 0.05); tone(500, 0.08, "square", 0.05, 0.08); tone(350, 0.14, "square", 0.05, 0.16); },
    win:       function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.12, "square", 0.05, i * 0.1); }); },
    lose:      function () { [400, 320, 250, 180].forEach(function (f, i) { tone(f, 0.14, "triangle", 0.05, i * 0.12); }); },
    levelup:   function () { [660, 880, 1100].forEach(function (f, i) { tone(f, 0.08, "square", 0.05, i * 0.07); }); },
    recruit:   function () { [523, 659, 880, 659, 1046].forEach(function (f, i) { tone(f, 0.09, "triangle", 0.05, i * 0.08); }); },
    quest:     function () { tone(784, 0.08, "square", 0.05); tone(1046, 0.12, "square", 0.05, 0.09); }
  };

  SFX.play = function (name) {
    if (lib[name]) lib[name]();
  };
})();
