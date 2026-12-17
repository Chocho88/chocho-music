// ENGINE — ui: the title screen (with CONTINUE if a save exists), pause menu
// (including the language toggle), TLV-DEX screens, multi-quest log, crew
// management screen, and the win screen. all text goes through the language
// layer (E.t and friends) so the whole game flips between עברית and english.
(function () {
  const E = TLV.engine;
  const UI = E.ui = { menuIdx: 0, dexIdx: 0, crewIdx: 0, titleIdx: 0, detail: null, time: 0 };
  const GOLD = "#fbbf24";

  // menu items rebuilt each frame so they follow the current language
  function menuItems() {
    return ["TLV-DEX", E.t("menu_quests"), E.t("menu_crew"),
      E.t("menu_clauses"), E.t("menu_perks"),
      E.t(E.music.muted ? "menu_music_on" : "menu_music_off"),
      E.t("menu_lang"), E.t("menu_close")];
  }

  UI.openMenu = function () { UI.menuIdx = 0; E.mode = "menu"; };

  UI.dexList = function () {
    const out = [];
    for (const id in TLV.data.dex) {
      out.push({ title: E.dxf(id, "title"), cat: E.dxf(id, "category"), fact: E.dxf(id, "fact"), known: E.dex.isL(id) });
    }
    for (const id in TLV.data.characters) {
      const c = TLV.data.characters[id];
      if (c.battleMode === "none") continue;
      out.push({ title: E.cf(id, "name"), cat: E.t("cat_telavivian"), fact: E.cf(id, "dex"), emoji: c.emoji, known: E.dex.isC(id) });
    }
    return out;
  };

  UI.update = function (dt) {
    UI.time += dt;
    const m = E.mode;
    if (m === "title") {
      if (E.hasSave()) {
        if (E.hit("up") || E.hit("down")) { UI.titleIdx ^= 1; E.sfx.play("move"); }
        if (E.hit("start") || E.hit("a")) {
          E.sfx.play("confirm");
          if (UI.titleIdx === 0) { if (!E.loadGame()) E.newGame(); }
          else E.newGame();
        }
      } else if (E.hit("start") || E.hit("a")) {
        E.sfx.play("confirm");
        E.newGame();
      }
    } else if (m === "menu") {
      const n = menuItems().length;
      if (E.hit("up")) { UI.menuIdx = (UI.menuIdx + n - 1) % n; E.sfx.play("move"); }
      if (E.hit("down")) { UI.menuIdx = (UI.menuIdx + 1) % n; E.sfx.play("move"); }
      if (E.hit("b") || E.hit("start")) { E.mode = "overworld"; E.sfx.play("back"); }
      else if (E.hit("a")) {
        E.sfx.play("confirm");
        if (UI.menuIdx === 0) { UI.dexIdx = 0; E.mode = "dex"; }
        else if (UI.menuIdx === 1) E.mode = "quests";
        else if (UI.menuIdx === 2) { UI.crewIdx = 0; E.mode = "crew"; }
        else if (UI.menuIdx === 3) E.mode = "clauses";
        else if (UI.menuIdx === 4) E.mode = "perks";
        else if (UI.menuIdx === 5) {
          E.music.setMuted(!E.music.muted);
          if (!E.music.muted) E.music.unlock(); // first time on: needs the audio context live
          E.showBanner(E.t(E.music.muted ? "music_off_banner" : "music_on_banner"));
        }
        else if (UI.menuIdx === 6) {
          E.setLang(E.lang === "he" ? "en" : "he");
          E.showBanner(E.t("lang_banner"));
        }
        else E.mode = "overworld";
      }
    } else if (m === "dex") {
      const list = UI.dexList();
      if (E.hit("up")) { UI.dexIdx = (UI.dexIdx + list.length - 1) % list.length; E.sfx.play("move"); }
      if (E.hit("down")) { UI.dexIdx = (UI.dexIdx + 1) % list.length; E.sfx.play("move"); }
      if (E.hit("b")) { E.mode = "menu"; E.sfx.play("back"); }
      else if (E.hit("a")) {
        const it = list[UI.dexIdx];
        if (it.known) { UI.detail = it; E.mode = "dexdetail"; E.sfx.play("confirm"); }
      }
    } else if (m === "dexdetail") {
      if (E.hit("b") || E.hit("a")) { E.mode = "dex"; E.sfx.play("back"); }
    } else if (m === "quests") {
      if (E.hit("b") || E.hit("a") || E.hit("start")) { E.mode = "menu"; E.sfx.play("back"); }
    } else if (m === "clauses" || m === "perks") {
      if (E.hit("b") || E.hit("a") || E.hit("start")) { E.mode = "menu"; E.sfx.play("back"); }
    } else if (m === "crew") {
      const n = E.save.party.length;
      if (E.hit("up")) { UI.crewIdx = (UI.crewIdx + n - 1) % n; E.sfx.play("move"); }
      if (E.hit("down")) { UI.crewIdx = (UI.crewIdx + 1) % n; E.sfx.play("move"); }
      if (E.hit("b") || E.hit("start")) { E.mode = "menu"; E.sfx.play("back"); }
      else if (E.hit("a") && UI.crewIdx > 0) {
        // make the selected member the leader (they start every battle)
        const p = E.save.party;
        const f = p.splice(UI.crewIdx, 1)[0];
        p.unshift(f);
        UI.crewIdx = 0;
        E.sfx.play("confirm");
        E.showBanner(E.t("lead_banner", { n: E.fname(f).toUpperCase() }));
        E.saveGame();
      }
    } else if (m === "win") {
      if (E.hit("start") || E.hit("a")) { E.mode = "overworld"; E.sfx.play("confirm"); }
    }
  };

  UI.draw = function (ctx) {
    const m = E.mode;
    if (m === "title") return drawTitle(ctx);
    if (m === "menu") return drawMenu(ctx);
    if (m === "dex") return drawDex(ctx);
    if (m === "dexdetail") return drawDexDetail(ctx);
    if (m === "quests") return drawQuests(ctx);
    if (m === "clauses") return drawClauses(ctx);
    if (m === "perks") return drawPerks(ctx);
    if (m === "crew") return drawCrew(ctx);
    if (m === "win") return drawWin(ctx);
  };

  function rtl() { return E.lang === "he"; }

  // draws a line that respects the language direction:
  // hebrew lines anchor to the right edge, english to the left
  function line(ctx, text, xLeft, xRight, y, color) {
    ctx.fillStyle = color;
    if (rtl()) { ctx.textAlign = "right"; ctx.fillText(text, xRight, y); ctx.textAlign = "left"; }
    else ctx.fillText(text, xLeft, y);
  }

  function dark(ctx) {
    ctx.fillStyle = "#0a0a0f"; ctx.fillRect(0, 0, 240, 160);
    ctx.strokeStyle = "rgba(255,255,255,0.09)"; ctx.lineWidth = 1;
    ctx.strokeRect(3.5, 3.5, 233, 153);
  }

  function drawTitle(ctx) {
    dark(ctx);
    let g = ctx.createRadialGradient(50, 30, 4, 50, 30, 70);
    g.addColorStop(0, "rgba(124,58,237,0.5)"); g.addColorStop(1, "rgba(124,58,237,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 240, 160);
    g = ctx.createRadialGradient(200, 130, 4, 200, 130, 80);
    g.addColorStop(0, "rgba(245,158,11,0.4)"); g.addColorStop(1, "rgba(245,158,11,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 240, 160);

    ctx.textAlign = "center";
    if (!E.sprites.logo(ctx, 40, 36, 160, 38)) {
      ctx.font = "24px serif";
      ctx.fillText("🗝️", 120, 46);
      ctx.font = E.F(26);
      ctx.fillStyle = "#fff";
      ctx.fillText("TLV-MON", 120, 76);
    }
    ctx.font = E.F(10);
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.fillText(E.t("title_sub"), 120, 90);

    if (E.hasSave()) {
      const opts = [E.t("continue_game"), E.t("new_game")];
      for (let i = 0; i < 2; i++) {
        ctx.fillStyle = UI.titleIdx === i ? GOLD : "rgba(255,255,255,0.45)";
        ctx.fillText((UI.titleIdx === i ? "▶ " : "") + opts[i], 120, 114 + i * 13);
      }
    } else if (Math.floor(UI.time * 2) % 2 === 0) {
      ctx.fillStyle = GOLD;
      ctx.fillText(E.t("press_enter"), 120, 120);
    }
    ctx.fillStyle = "rgba(255,255,255,0.3)";
    ctx.fillText(E.t("title_ver"), 120, 150);
    ctx.textAlign = "left";
  }

  function drawMenu(ctx) {
    E.overworld.draw(ctx);
    const items = menuItems();
    const x = 152, y = 8, w = 82, h = 4 + items.length * 13 + 18;
    ctx.fillStyle = "rgba(10,10,15,0.93)"; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "rgba(255,255,255,0.14)"; ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    // the city clock — day + time, so you can plan around shabbat
    ctx.font = E.F(9);
    ctx.fillStyle = E.clock.isShabbat() ? GOLD : "rgba(255,255,255,0.5)";
    ctx.fillText(E.clock.label(), x + 6, y + 11);
    ctx.font = E.F(11);
    for (let i = 0; i < items.length; i++) {
      ctx.fillStyle = i === UI.menuIdx ? GOLD : "rgba(255,255,255,0.8)";
      ctx.fillText((i === UI.menuIdx ? "▶ " : "  ") + items[i], x + 6, y + 26 + i * 13);
    }
  }

  // the lease — 8 collectible clauses (this game's gym badges)
  function drawClauses(ctx) {
    dark(ctx);
    const list = E.clauses.list();
    const n = E.clauses.count();
    ctx.font = E.F(12);
    line(ctx, E.t("clauses_title", { n: n }), 12, 228, 18, GOLD);
    ctx.font = E.F(10);
    for (let i = 0; i < list.length; i++) {
      const c = list[i], has = E.clauses.has(c), y = 36 + i * 12;
      let label = has ? E.t("clause_" + c.id) : "??????????";
      let drewSprite = false;
      if (has) {
        const bx = rtl() ? 212 : 14;
        drewSprite = E.sprites.badge(ctx, i, bx, y - 10);
        if (!drewSprite) label = c.icon + " " + label;
      } else {
        label = "▫ " + label;
      }
      line(ctx, label, drewSprite ? 34 : 14, drewSprite ? 206 : 226, y,
        has ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.28)");
      if (has) line(ctx, "✓", 220, 18, y, "#34d399");
    }
    line(ctx, E.t("clauses_need"), 12, 228, 140, "rgba(251,191,36,0.7)");
    line(ctx, E.t("back_hint"), 12, 228, 152, "rgba(255,255,255,0.35)");
  }

  // protexia — the allies who vouch for you, and what each one does for you
  function drawPerks(ctx) {
    dark(ctx);
    ctx.font = E.F(12);
    line(ctx, E.t("perks_title"), 12, 228, 18, GOLD);
    ctx.font = E.F(10);
    const list = TLV.data.perks || [];
    let y = 36;
    for (const p of list) {
      let has = false;
      try { has = !!p.check(E); } catch (e) { }
      const who = TLV.data.characters[p.who];
      const nm = has ? E.cf(p.who, "name") : E.t("perk_locked");
      line(ctx, (who ? who.emoji : "•") + " " + nm, 14, 226, y,
        has ? GOLD : "rgba(255,255,255,0.28)");
      y += 10;
      line(ctx, has ? E.t("perk_" + p.id + "_d") : "· · ·", 24, 216, y,
        has ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.2)");
      y += 13;
    }
    line(ctx, E.t("back_hint"), 12, 228, 152, "rgba(255,255,255,0.35)");
  }

  function drawDex(ctx) {
    dark(ctx);
    const list = UI.dexList();
    let known = 0;
    for (const it of list) if (it.known) known++;
    ctx.font = E.F(12);
    ctx.fillStyle = GOLD;
    ctx.fillText("TLV-DEX", 12, 18);
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.fillText(known + "/" + list.length, 200, 18);
    ctx.font = E.F(10);
    const VIS = 11;
    const start = Math.max(0, Math.min(UI.dexIdx - (VIS - 2), list.length - VIS));
    for (let i = 0; i < VIS && start + i < list.length; i++) {
      const it = list[start + i], y = 33 + i * 10;
      const sel = (start + i) === UI.dexIdx;
      ctx.fillStyle = sel ? GOLD : it.known ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.28)";
      ctx.fillText((sel ? "▶ " : "  ") + (it.known ? it.title : "??????????"), 12, y);
      ctx.fillStyle = "rgba(255,255,255,0.3)";
      ctx.fillText(it.known ? it.cat : "", 172, y);
    }
    line(ctx, E.t("dex_hint"), 12, 228, 152, "rgba(255,255,255,0.35)");
  }

  function drawDexDetail(ctx) {
    dark(ctx);
    const it = UI.detail;
    ctx.font = E.F(13);
    line(ctx, (it.emoji ? it.emoji + " " : "") + it.title, 12, 228, 22, GOLD);
    ctx.font = E.F(10);
    line(ctx, it.cat.toUpperCase(), 12, 228, 34, "rgba(255,255,255,0.4)");
    const lines = E.wrapText(ctx, it.fact, 214);
    for (let i = 0; i < lines.length && i < 10; i++) {
      line(ctx, lines[i], 12, 228, 50 + i * 10, "rgba(255,255,255,0.85)");
    }
    line(ctx, E.t("back_hint"), 12, 228, 152, "rgba(255,255,255,0.35)");
  }

  function drawQuests(ctx) {
    dark(ctx);
    ctx.font = E.F(12);
    line(ctx, E.t("quests_title"), 12, 228, 18, GOLD);
    ctx.font = E.F(10);
    let y = 32;
    for (const qid of E.quests.visible()) {
      const q = E.qloc(qid);
      line(ctx, q.name, 12, 228, y, GOLD);
      y += 10;
      for (const s of q.steps) {
        const done = E.flags.get(s.flag);
        line(ctx, (done ? "[✓] " : "[ ] ") + s.desc, 16, 224, y, done ? "#34d399" : "rgba(255,255,255,0.75)");
        y += 9;
      }
      y += 6;
      if (y > 140) break;
    }
    line(ctx, E.t("back_hint"), 12, 228, 152, "rgba(255,255,255,0.35)");
  }

  function drawCrew(ctx) {
    dark(ctx);
    const party = E.save.party;
    ctx.font = E.F(12);
    ctx.fillStyle = GOLD;
    ctx.fillText(E.t("crew_title", { c: party.length }), 12, 18);
    ctx.font = E.F(10);
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.textAlign = "right"; ctx.fillText(E.t("crew_bag", { n: E.save.bag.hafuch }), 228, 18); ctx.textAlign = "left";
    for (let i = 0; i < party.length; i++) {
      const f = party[i], y = 36 + i * 20;
      const sel = i === UI.crewIdx;
      ctx.fillStyle = sel ? GOLD : "rgba(255,255,255,0.85)";
      ctx.fillText((sel ? "▶ " : "  ") + f.emoji + " " + E.fname(f).substring(0, 18) + (i === 0 ? E.t("lead_suffix") : ""), 12, y);
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.fillText("Lv" + f.level + "  " + f.hp + "/" + f.maxHP + " HP   ATK " + f.atk + "  DEF " + f.def, 24, y + 9);
      E.drawHPBar(ctx, 178, y + 4, 50, f.hp / f.maxHP);
    }
    const f = party[UI.crewIdx];
    if (f) {
      let y = 36 + party.length * 20 + 6;
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      ctx.fillText(E.t("crew_moves", { n: E.fname(f).toUpperCase() }), 12, y);
      y += 10;
      for (const mid of f.moves) {
        const base = TLV.data.moves[mid];
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.fillText("· " + E.mvf(mid, "name"), 16, y);
        ctx.fillStyle = TLV.data.types[base.type].color;
        ctx.fillText(E.tyf(base.type, "name").toUpperCase(), 130, y);
        y += 9;
      }
    }
    line(ctx, E.t("crew_hint"), 12, 228, 152, "rgba(255,255,255,0.35)");
  }

  function drawWin(ctx) {
    dark(ctx);
    let g = ctx.createRadialGradient(120, 60, 5, 120, 60, 100);
    g.addColorStop(0, "rgba(251,191,36,0.25)"); g.addColorStop(1, "rgba(251,191,36,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 240, 160);
    ctx.textAlign = "center";
    ctx.font = "30px serif";
    ctx.fillText("🗝️", 120, 44);
    ctx.font = E.F(16);
    ctx.fillStyle = GOLD;
    ctx.fillText(E.t("win_title"), 120, 72);
    ctx.font = E.F(10);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fillText(E.t("win_l1"), 120, 88);
    ctx.fillText(E.t("win_l2"), 120, 99);
    const list = UI.dexList();
    let known = 0;
    for (const it of list) if (it.known) known++;
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.fillText(E.t("win_stats", { w: E.save.stats.wins, c: E.save.party.length, d: known, t: list.length }), 120, 118);
    if (Math.floor(UI.time * 2) % 2 === 0) {
      ctx.fillStyle = GOLD;
      ctx.fillText(E.t("win_continue"), 120, 142);
    }
    ctx.textAlign = "left";
  }
})();
