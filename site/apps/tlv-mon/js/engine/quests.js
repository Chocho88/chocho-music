// ENGINE — quest flags, TLV-DEX registration, and story NPC logic.
// flags are the game's memory: simple on/off switches. quests in data/quests.js
// read them; battles and conversations set them. the dialogue text itself lives
// in data/lang.js (both languages) — this file is just the story logic.
(function () {
  const E = TLV.engine;

  E.flags = {
    get: function (k) { return !!(E.save && E.save.flags[k]); },
    set: function (k) {
      if (E.flags.get(k)) return;
      E.save.flags[k] = true;
      E.quests.onFlag(k);
      if (E.scenes) E.scenes.dirty = true; // a story event may be waiting on this
      E.saveGame();
    }
  };

  E.quests = {
    // main quest steps (used for savta's hints + the landlord gate)
    steps: function () { return TLV.data.quests.main_lease.steps; },
    done: function (s) { return E.flags.get(s.flag); },
    current: function () {
      for (const s of this.steps()) if (!this.done(s)) return s;
      return null;
    },
    // quest ids the log should display right now
    visible: function () {
      const out = [];
      for (const qid in TLV.data.quests) {
        const q = TLV.data.quests[qid];
        if (q.main || E.flags.get(q.steps[0].flag)) out.push(qid);
      }
      return out;
    },
    onFlag: function (k) {
      if (k === "apartment_secured") return; // win screen handles the fanfare
      for (const qid in TLV.data.quests) {
        const q = TLV.data.quests[qid];
        for (let i = 0; i < q.steps.length; i++) {
          if (q.steps[i].flag !== k) continue;
          const all = q.steps.every(function (s) { return E.flags.get(s.flag); });
          E.showBanner(all ? E.t("quest_complete")
            : i === 0 ? E.t("quest_started", { q: E.qloc(qid).name })
            : E.t("quest_updated"));
          E.sfx.play("quest");
          return;
        }
      }
    }
  };

  E.dex = {
    isL: function (id) { return E.save.dexL.indexOf(id) >= 0; },
    isC: function (id) { return E.save.dexC.indexOf(id) >= 0; },
    registerChar: function (id) { if (!this.isC(id)) E.save.dexC.push(id); },
    registerLandmark: function (id, after) {
      if (!TLV.data.dex[id]) { if (after) after(); return; }
      const TB = E.textbox;
      const title = E.dxf(id, "title"), fact = E.dxf(id, "fact");
      if (this.isL(id)) { TB.show([title + ": " + fact], after); return; }
      E.save.dexL.push(id);
      const msgs = [
        title + " — " + fact,
        E.t("dex_reg", { t: title, n: E.save.dexL.length })
      ];
      if (E.save.dexL.length === 3 && !E.flags.get("culture_check")) {
        msgs.push(E.t("dex_culture"));
      }
      TB.show(msgs, function () {
        if (E.save.dexL.length >= 3) E.flags.set("culture_check");
        E.saveGame();
        if (after) after();
      });
    }
  };

  E.npcs = {
    talk: function (n) {
      const TB = E.textbox, F = E.flags;
      const c = TLV.data.characters[n.char];

      if (n.char === "savta") {
        if (!F.get("met_savta")) {
          TB.show(E.story("savta_intro"), function () { F.set("met_savta"); });
          return;
        }
        // protexia: savta feeds the crew once per game-day
        const today = E.clock.day();
        if (E.save.stats.savtaHealDay !== today && E.save.party.some(function (f) { return f.hp < f.maxHP; })) {
          E.save.stats.savtaHealDay = today;
          E.save.party.forEach(function (f) { f.hp = f.maxHP; });
          E.sfx.play("heal");
          TB.show([E.t("savta_heal")]);
          return;
        }
        const steps = E.quests.steps();
        let idx = -1;
        for (let i = 0; i < steps.length; i++) if (!F.get(steps[i].flag)) { idx = i; break; }
        if (idx < 0) { TB.show(E.story("savta_done")); return; }
        TB.show([E.t("savta_hint", { step: E.qloc("main_lease").steps[idx].desc })]);
        return;
      }

      if (n.char === "avi") {
        if (F.get("got_hummus")) {
          // protexia: a plate at avi's restores the whole crew
          if (E.save.party.some(function (f) { return f.hp < f.maxHP; })) {
            E.save.party.forEach(function (f) { f.hp = f.maxHP; });
            E.sfx.play("heal");
            E.showBanner(E.t("avi_heal"));
          }
          // post-quest activity: work the counter (hummus rush mini-game)
          TB.ask(E.t("hummus_ask"), [E.t("mg_yes"), E.t("mg_no")], function (i) {
            if (i === 0) E.minigames.hummus.start();
            else E.textbox.show(E.story("avi_after"));
          });
          return;
        }
        if (F.get("met_savta")) {
          TB.show(E.story("avi_give"), function () { F.set("got_hummus"); });
          return;
        }
        TB.show(E.story("avi_wait"));
        return;
      }

      // gordon beach: the matkot pro runs the rally mini-game
      if (n.char === "matkot_pro") {
        TB.ask(E.t("matkot_ask"), [E.t("mg_yes"), E.t("mg_no")], function (i) {
          if (i === 0) E.minigames.matkot.start();
          else E.textbox.show([E.cf("matkot_pro", "afterLine")]);
        });
        return;
      }

      if (n.char === "landlord") {
        if (F.get("apartment_secured")) { TB.show([E.cf("landlord", "afterLine")]); return; }
        const ready = F.get("met_savta") && F.get("beat_tech_bro") && F.get("got_hummus") && F.get("culture_check");
        if (!ready) { TB.show(E.story("landlord_brush")); return; }
        TB.show([E.cf("landlord", "lines")[0]], function () { E.battle.start({ charId: "landlord", npc: n }); });
        return;
      }

      // SIDE QUEST: lost in delivery — the beaten wolt rider has one last order
      if (n.char === "wolt_rider" && F.get("beat_wolt_rider")) {
        if (!F.get("side_delivery_started")) {
          TB.show(E.story("wolt_offer"), function () { F.set("side_delivery_started"); });
          return;
        }
        if (!F.get("side_delivery_done")) { TB.show(E.story("wolt_remind")); return; }
        TB.show(E.story("wolt_after"));
        return;
      }

      // SIDE QUEST: delivery handoff happens before the drama student will battle
      if (n.char === "theater_kid" && F.get("side_delivery_started") && !F.get("side_delivery_done")) {
        TB.show(E.story("deliver_done"), function () {
          E.save.bag.hafuch += 2;
          F.set("side_delivery_done");
        });
        return;
      }

      // SIDE QUEST: the perfect set — the DJ never battles, only judges
      if (n.char === "dj") {
        if (F.get("side_set_done")) { TB.show([E.cf("dj", "afterLine")]); return; }
        if (!F.get("side_set_started")) {
          TB.show(E.story("dj_intro"), function () { F.set("side_set_started"); });
          return;
        }
        if (E.save.dexL.length >= 6) {
          TB.show(E.story("dj_done"), function () {
            F.set("side_set_done");
            if (E.save.party.length < 4 && !E.save.party.some(function (f) { return f.id === "dj"; })) {
              E.save.party.push(E.makeFighter("dj", n.level || 8));
              E.sfx.play("recruit");
              E.textbox.show([E.t("dj_joined")]);
              E.saveGame();
            }
          });
          return;
        }
        TB.show([E.t("dj_count", { n: E.save.dexL.length })]);
        return;
      }

      // the cat teaches you about cats before fighting you. naturally.
      if (n.char === "tlv_cat" && !F.get("beat_tlv_cat") && !E.dex.isL("tlv_cats")) {
        E.dex.registerLandmark("tlv_cats", function () {
          E.textbox.show([E.cf("tlv_cat", "lines")[0]], function () {
            E.battle.start({ charId: n.char, level: n.level || 5, npc: n });
          });
        });
        return;
      }

      // default: battleable characters
      if (c.battleMode === "none") { TB.show(E.story("npc_silent")); return; }
      if (F.get("beat_" + n.char)) {
        // beaten trainers train too — they rebattle once per game-day, a bit stronger
        E.save.rematch = E.save.rematch || {};
        const today = E.clock.day();
        if (E.save.rematch[n.char] === today) {
          TB.show([E.cf(n.char, "afterLine") || "'...'"]);
          return;
        }
        TB.ask(E.t("rematch_ask", { n: E.cf(n.char, "name") }),
          [E.t("mg_yes"), E.t("mg_no")], function (i) {
            if (i === 0) E.battle.start({ charId: n.char, level: (n.level || 6) + 2, npc: n });
            else E.textbox.show([E.cf(n.char, "afterLine") || "'...'"]);
          });
        return;
      }
      TB.show(E.cf(n.char, "lines"), function () {
        E.battle.start({ charId: n.char, level: n.level || 6, npc: n });
      });
    }
  };
})();
