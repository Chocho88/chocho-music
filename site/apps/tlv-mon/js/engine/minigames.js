// ENGINE — minigames: little activities beyond the main quest.
//   MATKOT (gordon beach): timing game. press A when the ball reaches your
//     paddle's green zone. each hit speeds things up. long rallies pay hafuchs.
//   HUMMUS RUSH (avi's counter): memory game. avi shows an order — pita,
//     pickles, hummus, onion (the four arrows) — repeat it. orders get longer.
(function () {
  const E = TLV.engine;
  const MG = E.minigames = {};

  // ---------- MATKOT ----------

  const MK = MG.matkot = {};

  MK.start = function () {
    MK.st = { rally: 0, t: 0, over: false, flash: 0 };
    E.mode = "matkot";
    E.fx.fade = 0.8;
  };

  MK.update = function (dt) {
    const s = MK.st;
    if (s.over) {
      if (E.hit("a") || E.hit("start") || E.hit("b")) finishMatkot();
      return;
    }
    const speed = 0.55 + s.rally * 0.035;
    s.t += dt * speed;
    if (s.flash > 0) s.flash -= dt;
    if (E.hit("a")) {
      if (s.t > 0.78 && s.t <= 1.05) {
        s.rally++; s.t = 0; s.flash = 0.15;
        E.sfx.play("hit");
      } else {
        E.sfx.play("back"); // swung at air
      }
    }
    if (s.t > 1.05) { s.over = true; E.sfx.play("lose"); }
  };

  function finishMatkot() {
    const s = MK.st;
    const best = Math.max(E.save.stats.matkotBest || 0, s.rally);
    E.save.stats.matkotBest = best;
    const msgs = [E.t("matkot_end", { n: s.rally }), E.t("mg_best", { n: best })];
    let reward = s.rally >= 12 ? 3 : s.rally >= 8 ? 2 : s.rally >= 4 ? 1 : 0;
    if (E.flags.get("beach_freed")) reward *= 2; // protexia: the matkot pro doubles your winnings
    if (reward > 0) {
      E.save.bag.hafuch += reward;
      msgs.push(E.t("mg_reward", { n: reward }));
      E.sfx.play("recruit");
    }
    E.mode = "overworld";
    E.saveGame();
    E.textbox.show(msgs);
  }

  MK.draw = function (ctx) {
    const s = MK.st;
    // real backdrop if the asset pack delivered one, painted scene otherwise
    if (!E.sprites.bg(ctx, "mg_matkot")) {
      const g = ctx.createLinearGradient(0, 0, 0, 90);
      g.addColorStop(0, "#ffd9a0"); g.addColorStop(1, "#ffb87a");
      ctx.fillStyle = g; ctx.fillRect(0, 0, 240, 90);
      ctx.fillStyle = "#ffef9e"; ctx.beginPath(); ctx.arc(200, 26, 12, 0, 7); ctx.fill();
      ctx.fillStyle = "#4aa3df"; ctx.fillRect(0, 90, 240, 26);
      ctx.fillStyle = "#7cc0ea"; ctx.fillRect(0, 90, 240, 2);
      ctx.fillStyle = "#f0e3b8"; ctx.fillRect(0, 116, 240, 44);
    }
    // players (real paddle sprites when the pack is in, emoji otherwise)
    if (!E.sprites.piece(ctx, "mk_pieces", 0, 24, 98, 2)) {
      ctx.font = "20px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("🏓", 36, 110);
    }
    if (!E.sprites.piece(ctx, "mk_pieces", 1, 196, 98, 2)) {
      ctx.font = "20px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("🧢", 208, 110);
    }
    // ball arc
    const t = Math.min(s.t, 1.05);
    const bx = 44 + t * 156;
    const by = 102 - Math.sin(Math.PI * Math.min(t, 1)) * 52;
    if (!E.sprites.piece(ctx, "mk_pieces", 2, bx - 8, by - 8)) {
      ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(bx, by, 3, 0, 7); ctx.fill();
    }
    // hit zone under your feet — green when the ball is hittable
    ctx.fillStyle = (s.t > 0.78 && s.t <= 1.05) ? "rgba(72,200,80,0.9)" : "rgba(0,0,0,0.22)";
    ctx.fillRect(190, 122, 34, 3);
    if (s.flash > 0) { ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.fillRect(184, 78, 52, 48); }
    // rally counter
    ctx.fillStyle = "#5a3a1a";
    ctx.font = E.F(24);
    ctx.fillText(String(s.rally), 120, 30);
    ctx.font = E.F(10);
    ctx.fillText(E.t("matkot_rally"), 120, 44);
    if (s.over) {
      ctx.fillStyle = "rgba(10,10,15,0.78)"; ctx.fillRect(0, 58, 240, 42);
      ctx.fillStyle = "#fbbf24"; ctx.font = E.F(12);
      ctx.fillText(E.t("matkot_end", { n: s.rally }), 120, 76);
      ctx.fillStyle = "#fff"; ctx.font = E.F(10);
      ctx.fillText(E.t("mg_continue"), 120, 92);
    } else {
      ctx.fillStyle = "#5a4632"; ctx.font = E.F(10);
      ctx.fillText(E.t("matkot_hint"), 120, 152);
    }
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  };

  // ---------- HUMMUS RUSH ----------

  const HR = MG.hummus = {};
  const ITEMS = [
    { key: "up",    emoji: "🫓", x: 120, y: 50 },
    { key: "left",  emoji: "🥒", x: 76,  y: 84 },
    { key: "down",  emoji: "🥣", x: 120, y: 118 },
    { key: "right", emoji: "🧅", x: 164, y: 84 }
  ];
  function rnd() { return Math.floor(Math.random() * 4); }

  HR.start = function () {
    HR.st = { seq: [rnd()], idx: 0, phase: "show", t: 0, round: 1, over: false, lit: -1, litPrev: -1, flashT: 0 };
    E.mode = "hummus";
    E.fx.fade = 0.8;
  };

  HR.update = function (dt) {
    const s = HR.st;
    if (s.over) {
      if (E.hit("a") || E.hit("start") || E.hit("b")) finishHummus();
      return;
    }
    if (s.phase === "show") {
      s.t += dt;
      const step = 0.55;
      const i = Math.floor(s.t / step);
      s.lit = (s.t % step) < 0.34 && i < s.seq.length ? s.seq[i] : -1;
      if (s.lit >= 0 && s.litPrev !== s.lit) E.sfx.play("move");
      s.litPrev = s.lit;
      if (i >= s.seq.length) { s.phase = "input"; s.idx = 0; s.lit = -1; }
      return;
    }
    // input phase: repeat the order with the arrows
    for (let d = 0; d < 4; d++) {
      if (E.hit(ITEMS[d].key)) {
        if (d === s.seq[s.idx]) {
          s.lit = d; s.flashT = 0.14; E.sfx.play("confirm");
          s.idx++;
          if (s.idx >= s.seq.length) {
            s.round++; s.seq.push(rnd());
            s.phase = "show"; s.t = 0; s.litPrev = -1;
            E.sfx.play("quest");
          }
        } else {
          s.over = true; E.sfx.play("lose");
        }
        break;
      }
    }
    if (s.flashT > 0) { s.flashT -= dt; if (s.flashT <= 0) s.lit = -1; }
  };

  function finishHummus() {
    const s = HR.st;
    const done = s.round - 1; // orders completed
    const best = Math.max(E.save.stats.hummusBest || 0, done);
    E.save.stats.hummusBest = best;
    const msgs = [E.t("hummus_end", { n: done }), E.t("mg_best", { n: best })];
    let reward = done >= 7 ? 3 : done >= 5 ? 2 : done >= 3 ? 1 : 0;
    if (E.flags.get("teder_freed")) reward *= 2; // protexia: the DJ spins, the tips double
    if (reward > 0) {
      E.save.bag.hafuch += reward;
      msgs.push(E.t("mg_reward", { n: reward }));
      E.sfx.play("recruit");
    }
    E.mode = "overworld";
    E.saveGame();
    E.textbox.show(msgs);
  }

  HR.draw = function (ctx) {
    const s = HR.st;
    if (!E.sprites.bg(ctx, "mg_hummus")) {
      ctx.fillStyle = "#e8dcc0"; ctx.fillRect(0, 0, 240, 160);
      ctx.fillStyle = "#a9745b"; ctx.fillRect(0, 140, 240, 20);
      ctx.fillStyle = "#c08a6c"; ctx.fillRect(0, 140, 240, 3);
    }
    ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.font = E.F(12); ctx.fillStyle = "#5a4632";
    ctx.fillText(E.t("hummus_round", { n: s.round }), 120, 20);
    for (let i = 0; i < 4; i++) {
      const it = ITEMS[i];
      if (s.lit === i) {
        ctx.fillStyle = "rgba(251,191,36,0.55)";
        ctx.beginPath(); ctx.arc(it.x, it.y, 18, 0, 7); ctx.fill();
      }
      ctx.strokeStyle = "rgba(90,70,50,0.4)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(it.x, it.y, 16, 0, 7); ctx.stroke();
      if (!E.sprites.piece(ctx, "hu_items", i, it.x - 12, it.y - 12, 1.5)) {
        ctx.font = "15px serif"; ctx.textBaseline = "middle";
        ctx.fillText(it.emoji, it.x, it.y);
        ctx.textBaseline = "alphabetic";
      }
    }
    ctx.font = E.F(10); ctx.fillStyle = "#5a4632";
    ctx.fillText(E.t(s.phase === "show" ? "hummus_watch" : "hummus_repeat"), 120, 154);
    if (s.over) {
      ctx.fillStyle = "rgba(10,10,15,0.78)"; ctx.fillRect(0, 58, 240, 42);
      ctx.fillStyle = "#fbbf24"; ctx.font = E.F(12);
      ctx.fillText(E.t("hummus_end", { n: s.round - 1 }), 120, 76);
      ctx.fillStyle = "#fff"; ctx.font = E.F(10);
      ctx.fillText(E.t("mg_continue"), 120, 92);
    }
    ctx.textAlign = "left";
  };
})();
