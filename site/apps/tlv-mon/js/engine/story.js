// ENGINE — story: the cutscene runner + event triggers. this is what turns the
// game from "walk and battle" into a STORY: scenes play automatically when you
// enter a map (or right after a flag flips) if their conditions match.
//
// an EVENT (data/story.js → TLV.data.events) looks like:
//   { id, map, when(E)→bool, repeat?, steps:[...] }
// once a non-repeat event finishes, flag "ev_<id>" is set so it never re-runs.
// STEPS the runner understands:
//   { story:"key", who:"char_id"? }  → textbox with that character's portrait
//   { battle:{ charId, level } }     → a battle. losing ABORTS the scene
//   { splash:"name" }                → full-screen cutscene art until A is pressed
//   { flag:"name" }                  → set a story flag
//   { banner:"ui_key" }              → golden banner
//   { music:"theme" }                → switch the soundtrack
//   { hafuch:n }                     → hand the player hafuchs
(function () {
  const E = TLV.engine;
  const SC = E.scenes = { active: null, dirty: false };

  function evDone(ev) { return E.flags.get("ev_" + ev.id); }

  // find + start the first matching event for the current map
  SC.check = function (reason) {
    if (SC.active || E.mode !== "overworld" || E.textbox.active || !E.save) return;
    const mapId = E.overworld.mapId;
    for (const ev of (TLV.data.events || [])) {
      if (ev.map !== mapId) continue;
      if (ev.repeat && reason !== "enter") continue;   // gate lines only on entry
      if (!ev.repeat && evDone(ev)) continue;
      let ok = false;
      try { ok = ev.when(E); } catch (e) { ok = false; }
      if (!ok) continue;
      SC.active = { ev: ev, i: 0, waiting: null, won: false };
      return;
    }
  };

  function abort() { SC.active = null; }

  function runStep() {
    const sc = SC.active;
    const steps = sc.ev.steps;
    if (sc.i >= steps.length) {
      if (!sc.ev.repeat) E.flags.set("ev_" + sc.ev.id);
      SC.active = null;
      return;
    }
    const s = steps[sc.i++];
    if (s.skipIf && E.flags.get(s.skipIf)) return; // already seen/beaten — skip on retry
    if (s.story) {
      sc.waiting = "text";
      E.textbox.show(E.story(s.story), null, { who: s.who });
    } else if (s.battle) {
      sc.waiting = "battle";
      E.battle.start({
        charId: s.battle.charId, level: s.battle.level,
        onEnd: function (won) { sc.won = won; }
      });
    } else if (s.splash) {
      // only wait on it if the art actually exists — otherwise skip silently
      if (E.sprites.ready["splash_" + s.splash]) {
        SC.splashName = s.splash;
        sc.waiting = "splash";
      }
    } else if (s.flag) {
      E.flags.set(s.flag);
    } else if (s.banner) {
      E.showBanner(E.t(s.banner)); E.sfx.play("quest");
    } else if (s.music) {
      E.music.play(s.music);
    } else if (s.hafuch) {
      E.save.bag.hafuch += s.hafuch;
    }
  }

  // called every frame from the main loop
  SC.update = function () {
    const sc = SC.active;
    if (!sc) {
      // a flag flipped since last check → see if a scene should start now
      if (SC.dirty) { SC.dirty = false; SC.check("flag"); }
      return;
    }
    if (sc.waiting === "text") {
      if (E.textbox.active) return;
      sc.waiting = null;
    } else if (sc.waiting === "splash") {
      if (!E.hit("a") && !E.hit("b") && !E.hit("start")) return;
      SC.splashName = null;
      sc.waiting = null;
      E.sfx.play("confirm");
    } else if (sc.waiting === "battle") {
      if (E.mode !== "overworld" || E.textbox.active) return;
      sc.waiting = null;
      if (!sc.won) { abort(); return; } // lost → scene retries next visit
    }
    if (E.mode !== "overworld" || E.textbox.active) return;
    runStep();
  };

  // ---- lease clauses (the game's "badges") ----
  E.clauses = {
    list: function () { return TLV.data.clauses || []; },
    has: function (c) { try { return !!c.check(E); } catch (e) { return false; } },
    count: function () {
      let n = 0;
      for (const c of this.list()) if (this.has(c)) n++;
      return n;
    }
  };
})();
