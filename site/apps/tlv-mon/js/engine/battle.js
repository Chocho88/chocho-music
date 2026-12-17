// ENGINE — battle: a turn-based state machine with two modes.
//   classic: intro → menu → moves/crew/item → resolve → enemy turn → ... → win/lose
//   banter:  intro → 3 rounds of comeback-line choices, tracked by a CRED meter
// classic battles use your CREW: a party of up to 4 fighters you can switch
// between (switching costs a turn). beaten trainers may ask to join the crew.
// all on-screen text goes through the language layer (E.t / E.cf / E.mvf).
(function () {
  const E = TLV.engine;
  const B = E.battle = {};

  function aliveIdx() {
    const p = E.save.party;
    for (let i = 0; i < p.length; i++) if (p[i].hp > 0) return i;
    return -1;
  }

  function disp(f) { return f.disp || E.fname(f); }

  // hebrew verbs are gendered — pick the feminine string for female fighters
  function gkey(base, f) {
    const c = f && f.id && TLV.data.characters[f.id];
    return (c && c.gender === "f") ? base + "_f" : base;
  }

  B.start = function (opts) {
    const data = TLV.data.characters[opts.charId];
    B.onEnd = opts.onEnd || null; // story scenes listen for the result
    B.lastWon = false;
    E.dex.registerChar(opts.charId);
    E.sfx.play("encounter");
    E.fx.fade = 0.9;
    if (data.battleMode === "banter") { startBanter(opts); return; }
    const lvl = opts.level || 6;
    const enemy = {
      id: opts.charId, disp: E.cf(opts.charId, "name"), emoji: data.emoji, type: data.type, level: lvl,
      maxHP: data.hp + lvl * 2, hp: data.hp + lvl * 2,
      atk: data.atk + lvl, def: data.def + lvl,
      moves: data.moves
    };
    const active = aliveIdx();
    B.st = {
      kind: "classic", enemy: enemy, wild: !!opts.wild, npc: opts.npc || null,
      phase: "intro", mi: 0, mv: 0, ci: 0, forced: false,
      active: active, pl: E.save.party[active],
      ehp: enemy.hp, php: E.save.party[active].hp // displayed (animated) HP values
    };
    E.mode = "battle";
    E.textbox.show(
      [E.t(B.st.wild ? "msg_wild" : "msg_trainer", { n: enemy.disp.toUpperCase() })],
      function () { B.st.phase = "menu"; }
    );
  };

  B.update = function (dt) {
    const st = B.st;
    if (!st) return;
    if (st.kind === "classic") {
      st.ehp += (st.enemy.hp - st.ehp) * Math.min(1, dt * 6);
      st.php += (st.pl.hp - st.php) * Math.min(1, dt * 6);
    }
    if (E.textbox.active) return;
    if (st.phase === "menu") {
      if (E.hit("left") || E.hit("right")) { st.mi ^= 1; E.sfx.play("move"); }
      if (E.hit("up") || E.hit("down")) { st.mi ^= 2; E.sfx.play("move"); }
      if (E.hit("a")) { E.sfx.play("confirm"); menuPick(st.mi); }
    } else if (st.phase === "moves") {
      const n = st.pl.moves.length;
      if (E.hit("up")) { st.mv = (st.mv + n - 1) % n; E.sfx.play("move"); }
      if (E.hit("down")) { st.mv = (st.mv + 1) % n; E.sfx.play("move"); }
      if (E.hit("b")) { st.phase = "menu"; E.sfx.play("back"); }
      else if (E.hit("a")) playerMove(st.mv);
    } else if (st.phase === "crew") {
      const n = E.save.party.length;
      if (E.hit("up")) { st.ci = (st.ci + n - 1) % n; E.sfx.play("move"); }
      if (E.hit("down")) { st.ci = (st.ci + 1) % n; E.sfx.play("move"); }
      if (E.hit("b") && !st.forced) { st.phase = "menu"; E.sfx.play("back"); }
      else if (E.hit("a")) pickCrew(st.ci);
    }
  };

  function menuPick(i) {
    const st = B.st;
    if (i === 0) { st.phase = "moves"; return; }
    if (i === 1) { st.phase = "crew"; st.ci = st.active; st.forced = false; return; }
    if (i === 2) { // HAFUCH (heal item)
      if (E.save.bag.hafuch > 0) {
        E.save.bag.hafuch--;
        const amt = Math.ceil(st.pl.maxHP / 2);
        st.pl.hp = Math.min(st.pl.maxHP, st.pl.hp + amt);
        st.phase = "resolve";
        E.sfx.play("heal");
        E.textbox.show([E.t("msg_hafuch", { a: disp(st.pl) })], enemyTurn);
      } else {
        E.textbox.show([E.t("msg_no_hafuch")]);
      }
      return;
    }
    // RUN
    if (!st.wild) { st.phase = "resolve"; E.textbox.show([E.t("msg_no_run")], enemyTurn); return; }
    st.phase = "resolve";
    if (Math.random() < 0.9) E.textbox.show([E.t("msg_run_ok")], endToOverworld);
    else E.textbox.show([E.t("msg_run_fail")], enemyTurn);
  }

  function pickCrew(i) {
    const st = B.st, f = E.save.party[i];
    if (f.hp <= 0) { E.textbox.show([E.t("msg_needs_nap", { n: disp(f) })]); return; }
    if (i === st.active && !st.forced) { E.textbox.show([E.t("msg_already_out", { n: disp(f) })]); return; }
    const wasForced = st.forced;
    st.active = i; st.pl = f; st.php = f.hp; st.forced = false; st.mv = 0;
    st.phase = "resolve";
    E.sfx.play("confirm");
    E.textbox.show([E.t("msg_go", { n: disp(f).toUpperCase() })], wasForced
      ? function () { B.st.phase = "menu"; }
      : enemyTurn); // switching voluntarily costs a turn
  }

  function doMove(att, def, mvId, msgs) {
    const base = TLV.data.moves[mvId];
    const aName = disp(att);
    msgs.push(E.t(gkey("msg_used", att), { a: aName, m: E.mvf(mvId, "name").toUpperCase() }));
    if (base.effect === "heal") {
      const amt = Math.ceil(att.maxHP * 0.45);
      att.hp = Math.min(att.maxHP, att.hp + amt);
      msgs.push(E.t("msg_heal", { a: aName, t: E.mvf(mvId, "text") }));
      E.sfx.play("heal");
      return;
    }
    if (Math.random() * 100 > base.acc) { msgs.push(E.t("msg_missed")); return; }
    msgs.push(aName + " " + E.mvf(mvId, "text"));
    const mult = E.typeMult(base.type, def.type);
    let dmg = Math.floor(((att.level * 0.4 + 2) * base.power * att.atk / def.def) / 22) + 2;
    dmg = Math.max(1, Math.floor(dmg * mult * (0.85 + Math.random() * 0.3)));
    // chill-romp tuning: your crew takes a bit less damage than it dishes out
    const st = B.st;
    if (st && st.enemy && att === st.enemy) dmg = Math.max(1, Math.floor(dmg * 0.85));
    // crits are player-only — pure fun, no frustration
    let crit = false;
    if (st && st.enemy && def === st.enemy && Math.random() < 0.12) {
      crit = true;
      dmg = Math.floor(dmg * 1.5);
    }
    def.hp = Math.max(0, def.hp - dmg);
    E.fx.shakeT = crit ? 0.35 : 0.22;
    E.sfx.play(crit || mult > 1 ? "superhit" : "hit");
    if (crit) msgs.push(E.t("msg_crit"));
    if (mult > 1) msgs.push(E.t("msg_super"));
    if (mult < 1) msgs.push(E.t("msg_notvery"));
  }

  function playerMove(mi) {
    const st = B.st;
    st.phase = "resolve";
    const msgs = [];
    doMove(st.pl, st.enemy, st.pl.moves[mi], msgs);
    E.textbox.show(msgs, function () {
      if (st.enemy.hp <= 0) win();
      else enemyTurn();
    });
  }

  function enemyTurn() {
    const st = B.st, e = st.enemy;
    // don't heal when barely scratched — keeps fights moving
    let pool = e.moves;
    if (e.hp > e.maxHP * 0.55) {
      const attacking = pool.filter(function (m) { return !TLV.data.moves[m].effect; });
      if (attacking.length) pool = attacking;
    }
    const mvId = pool[Math.floor(Math.random() * pool.length)];
    const msgs = [];
    doMove(e, st.pl, mvId, msgs);
    E.textbox.show(msgs, function () {
      if (st.pl.hp > 0) { st.phase = "menu"; return; }
      if (aliveIdx() >= 0) {
        E.textbox.show([E.t("msg_fainted", { n: disp(st.pl) })], function () {
          st.phase = "crew"; st.forced = true; st.ci = aliveIdx();
        });
      } else {
        lose();
      }
    });
  }

  function win() {
    const st = B.st, e = st.enemy, p = st.pl;
    B.lastWon = true;
    E.save.stats.wins++;
    E.sfx.play("win");
    const msgs = [E.t(gkey(st.wild ? "msg_fled" : "msg_defeated", e), { n: e.disp })];
    // protexia perk: the freed shuk vendor slips you a hafuch after every win
    if (E.flags.get("carmel_freed")) {
      E.save.bag.hafuch++;
      msgs.push(E.t("perk_hafuch"));
    }
    const gain = e.level * (st.wild ? 18 : 25);
    p.xp += gain;
    msgs.push(E.t("msg_xp", { a: disp(p), x: gain }));
    let leveled = false;
    while (p.xp >= p.level * 40) {
      p.xp -= p.level * 40;
      p.level++; p.maxHP += 4; p.atk++; p.def++;
      p.hp = Math.min(p.maxHP, p.hp + 6);
      leveled = true;
      msgs.push(E.t("msg_level", { a: disp(p), l: p.level }));
    }
    if (leveled) E.sfx.play("levelup");
    E.textbox.show(msgs, function () {
      if (st.npc) {
        E.flags.set("beat_" + st.npc.char);
        E.save.rematch = E.save.rematch || {};
        E.save.rematch[st.npc.char] = E.clock.day(); // next rematch: tomorrow
      }
      offerRecruit();
    });
  }

  // beaten trainers (not wild encounters) may join your crew
  function offerRecruit() {
    const st = B.st, party = E.save.party;
    const eligible = st.npc && !st.wild && st.enemy.id !== "landlord" &&
      party.length < 4 && !party.some(function (f) { return f.id === st.enemy.id; });
    if (!eligible) { endToOverworld(); return; }
    E.textbox.ask(
      E.t("recruit_ask", { n: st.enemy.disp.toUpperCase() }),
      [E.t("recruit_yes"), E.t("recruit_no")],
      function (i) {
        if (i === 0) {
          const f = E.makeFighter(st.enemy.id, st.enemy.level);
          party.push(f);
          E.sfx.play("recruit");
          E.textbox.show([E.t("recruit_joined", { n: disp(f).toUpperCase(), c: party.length })], endToOverworld);
        } else {
          E.textbox.show([E.t("recruit_decl", { n: st.enemy.disp })], endToOverworld);
        }
      }
    );
  }

  function lose() {
    E.sfx.play("lose");
    E.textbox.show([E.t("lose_1"), E.t("lose_2")], function () {
      E.save.party.forEach(function (f) { f.hp = f.maxHP; });
      E.save.bag.hafuch = Math.max(E.save.bag.hafuch, 1);
      B.st = null;
      const cb = B.onEnd; B.onEnd = null;
      E.overworld.enter("rothschild", 10, 7);
      if (cb) cb(false);
    });
  }

  function endToOverworld() {
    B.st = null;
    E.mode = "overworld";
    E.saveGame();
    const cb = B.onEnd; B.onEnd = null;
    if (cb) cb(B.lastWon);
  }

  // ---------- banter battles ----------

  function startBanter(opts) {
    const data = TLV.data.characters[opts.charId];
    const bant = E.cf(opts.charId, "banter"); // localized rounds/intro/outcomes
    B.st = { kind: "banter", id: opts.charId, emoji: data.emoji, bant: bant, npc: opts.npc || null, round: 0, cred: 0 };
    E.mode = "battle";
    E.textbox.show([bant.intro], askRound);
  }

  function askRound() {
    const st = B.st, r = st.bant.rounds[st.round];
    const reps = r.replies.slice().sort(function () { return Math.random() - 0.5; });
    E.textbox.ask(r.line, reps.map(function (x) { return x.text; }), function (i) {
      const sc = reps[i].score;
      st.cred += sc;
      E.sfx.play(sc > 0 ? "confirm" : sc === 0 ? "move" : "back");
      E.textbox.show([E.t(sc > 0 ? "cred_up" : sc === 0 ? "cred_mid" : "cred_down")], function () {
        st.round++;
        if (st.round < st.bant.rounds.length) askRound();
        else finishBanter();
      });
    });
  }

  function finishBanter() {
    const st = B.st, b = st.bant;
    if (st.cred >= 2) {
      E.save.stats.wins++;
      E.sfx.play("win");
      const isLandlord = st.id === "landlord";
      E.textbox.show(b.winText, function () {
        if (st.npc) E.flags.set("beat_" + st.npc.char);
        B.st = null;
        if (isLandlord) { E.flags.set("apartment_secured"); E.saveGame(); E.mode = "win"; }
        else { E.mode = "overworld"; E.saveGame(); }
      });
    } else {
      E.sfx.play("lose");
      E.textbox.show(b.loseText, function () { B.st = null; E.mode = "overworld"; });
    }
  }

  // ---------- rendering ----------

  B.draw = function (ctx) {
    const st = B.st;
    if (!st) return;
    ctx.save();
    if (E.fx.shakeT > 0) {
      ctx.translate(Math.round((Math.random() - 0.5) * 4), Math.round((Math.random() - 0.5) * 4));
    }
    const g = ctx.createLinearGradient(0, 0, 0, 116);
    g.addColorStop(0, "#cfe8f5"); g.addColorStop(1, "#eef3da");
    ctx.fillStyle = g; ctx.fillRect(-4, -4, 248, 168);
    if (st.kind === "banter") { drawBanter(ctx, st); ctx.restore(); return; }

    ctx.fillStyle = "#d9e6b8";
    ell(ctx, 178, 72, 38, 10);
    ell(ctx, 58, 108, 40, 10);

    // enemy: real sprite if the asset pack is in, emoji otherwise
    if (!E.sprites.front(ctx, st.enemy.id, 146, 14)) {
      ctx.font = "34px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(st.enemy.emoji, 178, 52);
    }

    // your fighter, from behind — hero or crew member, each with real back art
    const backId = st.pl.id === "player" ? null : st.pl.id;
    if (!E.sprites.back(ctx, 32, 60, backId)) {
      if (st.pl.id === "player") {
        ctx.fillStyle = "#2f6fed"; ctx.fillRect(40, 86, 36, 20);
        ctx.fillStyle = "#f1c27d"; ctx.fillRect(46, 70, 24, 18);
        ctx.fillStyle = "#e74c3c"; ctx.fillRect(43, 66, 30, 8);
      } else {
        ctx.font = "30px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.save();
        ctx.translate(116, 0); ctx.scale(-1, 1); // mirror so the emoji faces the enemy
        ctx.fillText(st.pl.emoji, 58, 88);
        ctx.restore();
      }
    }

    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    ctx.font = E.F(10);

    // enemy info
    E.box(ctx, 6, 8, 112, 30);
    ctx.fillStyle = "#222";
    ctx.fillText(st.enemy.disp.toUpperCase().substring(0, 17), 12, 18);
    ctx.fillText("Lv" + st.enemy.level, 96, 18);
    E.drawHPBar(ctx, 12, 22, 96, st.ehp / st.enemy.maxHP);
    ctx.fillStyle = TLV.data.types[st.enemy.type].color;
    ctx.fillText(E.tyf(st.enemy.type, "name").toUpperCase(), 12, 34);

    // your fighter's info
    const p = st.pl;
    E.box(ctx, 124, 82, 110, 32);
    ctx.fillStyle = "#222";
    ctx.fillText(disp(p).toUpperCase().substring(0, 12) + " Lv" + p.level, 131, 92);
    E.drawHPBar(ctx, 131, 96, 96, Math.max(0, st.php) / p.maxHP);
    ctx.fillText(Math.max(0, Math.round(st.php)) + "/" + p.maxHP, 131, 109);
    ctx.fillStyle = "#999"; ctx.fillRect(182, 104, 46, 3);
    ctx.fillStyle = "#3aa0ff"; ctx.fillRect(182, 104, 46 * Math.min(1, p.xp / (p.level * 40)), 3);

    if (!E.textbox.active) {
      if (st.phase === "menu") {
        E.box(ctx, 2, 116, 236, 42);
        const opts = [E.t("b_fight"), E.t("b_crew"), E.t("b_hafuch", { n: E.save.bag.hafuch }), E.t("b_run")];
        ctx.font = E.F(11);
        for (let i = 0; i < 4; i++) {
          const x = 20 + (i % 2) * 120, y = 132 + Math.floor(i / 2) * 16;
          ctx.fillStyle = "#222"; ctx.fillText(opts[i], x + 10, y);
          if (st.mi === i) { ctx.fillStyle = "#c0392b"; ctx.fillText("▶", x, y); }
        }
      } else if (st.phase === "moves") {
        E.box(ctx, 2, 116, 236, 42);
        ctx.font = E.F(10);
        for (let i = 0; i < p.moves.length; i++) {
          const x = 14 + (i % 2) * 116, y = 129 + Math.floor(i / 2) * 13;
          ctx.fillStyle = "#222"; ctx.fillText(E.mvf(p.moves[i], "name"), x + 8, y);
          if (st.mv === i) { ctx.fillStyle = "#c0392b"; ctx.fillText("▶", x, y); }
        }
        const selId = p.moves[st.mv];
        const selBase = TLV.data.moves[selId];
        ctx.fillStyle = "#777";
        ctx.fillText(E.t("pwr_label", { t: E.tyf(selBase.type, "name").toUpperCase(), p: selBase.power || "—" }), 14, 153);
      } else if (st.phase === "crew") {
        const party = E.save.party;
        const h = party.length * 12 + 14;
        E.box(ctx, 2, 158 - h, 236, h);
        ctx.font = E.F(10);
        for (let i = 0; i < party.length; i++) {
          const f = party[i], y = 158 - h + 12 + i * 12;
          ctx.fillStyle = f.hp > 0 ? "#222" : "#aaa";
          ctx.fillText(f.emoji + " " + disp(f).substring(0, 16) + "  Lv" + f.level, 22, y);
          E.drawHPBar(ctx, 168, y - 5, 50, f.hp / f.maxHP);
          if (i === st.active) { ctx.fillStyle = "#777"; ctx.fillText("•", 224, y); }
          if (st.ci === i) { ctx.fillStyle = "#c0392b"; ctx.fillText("▶", 12, y); }
        }
      }
    }
    ctx.restore();
  };

  function drawBanter(ctx, st) {
    if (!E.sprites.front(ctx, st.id, 88, 8)) {
      ctx.font = "40px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(st.emoji, 120, 42);
    }
    ctx.font = E.F(11); ctx.fillStyle = "#222";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(E.cf(st.id, "name").toUpperCase(), 120, 74);
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    E.box(ctx, 50, 80, 140, 28);
    ctx.fillStyle = "#222"; ctx.fillText(E.t("b_cred"), 58, 92);
    ctx.fillStyle = "#ddd"; ctx.fillRect(58, 96, 124, 6);
    const ratio = Math.max(0, Math.min(1, (st.cred + 3) / 9));
    ctx.fillStyle = st.cred >= 2 ? "#48c850" : "#f0c030";
    ctx.fillRect(58, 96, 124 * ratio, 6);
    ctx.fillStyle = "#c0392b"; ctx.fillRect(58 + 124 * (5 / 9), 94, 1, 10); // win threshold mark
  }

  function ell(ctx, x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, 7);
    ctx.fill();
  }
})();
