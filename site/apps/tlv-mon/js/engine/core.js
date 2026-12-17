// ENGINE — core: canvas setup, keyboard + touch input, shared helpers (type chart
// math, text wrapping, GBA-style boxes, HP bars, banners), the crew ("party")
// builder, save/load (localStorage), and simple screen effects (shake + fade).
window.TLV = window.TLV || {};
TLV.data = TLV.data || {};
TLV.engine = {};

(function () {
  const E = TLV.engine;
  const SAVE_KEY = "tlvmon_save_v2";
  E.keys = {};
  E.just = {};
  E.banner = null;
  E.mode = "title";
  E.fx = { shakeT: 0, fade: 0 };

  // one entry point for keyboard AND touch buttons
  E.press = function (k, down) {
    if (down) {
      if (!E.keys[k]) E.just[k] = true;
      E.keys[k] = true;
    } else {
      E.keys[k] = false;
    }
  };

  // keeps the phone screen from auto-locking mid-battle (iOS 16.4+ / Android Chrome).
  // silently does nothing on browsers without the API — no feature check needed by callers.
  E.wakeLock = null;
  function requestWakeLock() {
    if (!("wakeLock" in navigator)) return;
    navigator.wakeLock.request("screen").then(function (lock) { E.wakeLock = lock; }).catch(function () { });
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") requestWakeLock(); // iOS releases it when backgrounded
  });
  // iOS Safari can still fire a pinch-zoom gesture even with user-scalable=no
  document.addEventListener("gesturestart", function (ev) { ev.preventDefault(); });

  E.init = function () {
    E.canvas = document.getElementById("screen");
    E.ctx = E.canvas.getContext("2d");
    E.ctx.imageSmoothingEnabled = false;

    window.addEventListener("keydown", function (ev) {
      E.sfx.unlock(); if (E.music) E.music.unlock(); requestWakeLock();
      const k = norm(ev.key);
      if (!k) return;
      E.press(k, true);
      ev.preventDefault();
    });
    window.addEventListener("keyup", function (ev) {
      const k = norm(ev.key);
      if (k) E.press(k, false);
    });
    // keys can get "stuck" down if the tab loses focus mid-press — clear them
    window.addEventListener("blur", function () { E.keys = {}; });

    // on-screen touch buttons (A / B / MENU)
    document.querySelectorAll("[data-key]").forEach(function (btn) {
      const k = btn.getAttribute("data-key");
      function down(ev) { ev.preventDefault(); E.sfx.unlock(); if (E.music) E.music.unlock(); requestWakeLock(); E.press(k, true); }
      function up(ev) { ev.preventDefault(); E.press(k, false); }
      btn.addEventListener("touchstart", down, { passive: false });
      btn.addEventListener("touchend", up, { passive: false });
      btn.addEventListener("touchcancel", up, { passive: false });
      btn.addEventListener("mousedown", down);
      btn.addEventListener("mouseup", up);
      btn.addEventListener("mouseleave", function () { E.press(k, false); });
    });

    // floating d-pad: touch anywhere in the left zone, drag to walk.
    // direction comes from where your thumb moved relative to where it landed.
    const zone = document.getElementById("zoneL");
    if (zone) {
      let pid = null, ox = 0, oy = 0;
      const DIRS = ["up", "down", "left", "right"];
      function clearDirs() { DIRS.forEach(function (k) { E.press(k, false); }); }
      function steer(ev) {
        const dx = ev.clientX - ox, dy = ev.clientY - oy;
        clearDirs();
        if (Math.hypot(dx, dy) > 12) {
          if (Math.abs(dx) > Math.abs(dy)) E.press(dx > 0 ? "right" : "left", true);
          else E.press(dy > 0 ? "down" : "up", true);
        }
      }
      zone.addEventListener("pointerdown", function (ev) {
        pid = ev.pointerId; ox = ev.clientX; oy = ev.clientY;
        zone.setPointerCapture(pid);
        zone.classList.add("live");
        E.sfx.unlock(); if (E.music) E.music.unlock(); requestWakeLock();
        ev.preventDefault();
      });
      zone.addEventListener("pointermove", function (ev) {
        if (ev.pointerId !== pid) return;
        steer(ev);
        ev.preventDefault();
      });
      function release(ev) {
        if (ev.pointerId !== pid) return;
        pid = null; clearDirs();
        zone.classList.remove("live");
      }
      zone.addEventListener("pointerup", release);
      zone.addEventListener("pointercancel", release);
    }

    E.updateLegend();
  };

  // game font: basis33 (pixel font with hebrew glyphs), with fallbacks
  E.F = function (px) { return px + "px basis33, 'Space Mono', monospace"; };

  function norm(key) {
    switch (key) {
      case "ArrowUp": case "w": case "W": return "up";
      case "ArrowDown": case "s": case "S": return "down";
      case "ArrowLeft": case "a": case "A": return "left";
      case "ArrowRight": case "d": case "D": return "right";
      case "z": case "Z": case " ": return "a";
      case "x": case "X": return "b";
      case "Enter": return "start";
      case "m": case "M": return "mute";
    }
    return null;
  }

  E.pressed = function (k) { return !!E.keys[k]; };
  E.hit = function (k) {
    if (E.just[k]) { delete E.just[k]; return true; }
    return false;
  };
  E.endFrame = function () { E.just = {}; };

  // ---------- language (i18n) ----------
  // E.lang is "he" or "en". content lookups check the hebrew overrides first
  // and quietly fall back to english, so nothing ever breaks mid-translation.

  E.lang = (function () {
    try { return localStorage.getItem("tlvmon_lang") || "he"; } catch (e) { return "he"; }
  })();

  E.setLang = function (l) {
    E.lang = l;
    try { localStorage.setItem("tlvmon_lang", l); } catch (e) { }
    E.updateLegend();
  };

  function heData() { return E.lang === "he" ? TLV.data.he : null; }

  // engine/UI string by key, with {var} substitution
  E.t = function (key, vars) {
    const ent = (TLV.data.i18n.ui[key]) || {};
    let s = (E.lang === "he" && ent.he != null) ? ent.he : (ent.en != null ? ent.en : key);
    if (vars) for (const k in vars) s = s.split("{" + k + "}").join(vars[k]);
    return s;
  };

  // story dialogue arrays by key
  E.story = function (key) {
    const ent = (TLV.data.i18n.story[key]) || {};
    const arr = (E.lang === "he" && ent.he) ? ent.he : (ent.en || []);
    return arr.slice();
  };

  // localized content field lookups (character / move / type / dex entry)
  E.cf = function (id, f) {
    const h = heData();
    if (h && h.characters[id] && h.characters[id][f] !== undefined) return h.characters[id][f];
    return TLV.data.characters[id][f];
  };
  E.mvf = function (id, f) {
    const h = heData();
    if (h && h.moves[id] && h.moves[id][f] !== undefined) return h.moves[id][f];
    return TLV.data.moves[id][f];
  };
  E.tyf = function (id, f) {
    const h = heData();
    if (h && h.types[id] && h.types[id][f] !== undefined) return h.types[id][f];
    return TLV.data.types[id][f];
  };
  E.dxf = function (id, f) {
    const h = heData();
    if (h && h.dex[id] && h.dex[id][f] !== undefined) return h.dex[id][f];
    return TLV.data.dex[id][f];
  };
  E.mapName = function (id) {
    const h = heData();
    if (h && h.maps[id]) return h.maps[id];
    return TLV.data.maps[id].name;
  };
  // localized quest view: { name, description, steps:[{flag, desc}] }
  E.qloc = function (qid) {
    const q = TLV.data.quests[qid];
    const h = heData();
    const hq = h && h.quests[qid];
    return {
      name: hq ? hq.name : q.name,
      description: hq ? hq.description : q.description,
      steps: q.steps.map(function (s, i) {
        return { flag: s.flag, desc: (hq && hq.steps[i]) ? hq.steps[i] : s.desc };
      })
    };
  };
  // display name for a crew fighter (the player's name is localized too)
  E.fname = function (f) {
    return f.id === "player" ? E.t("player_name") : E.cf(f.id, "name");
  };

  // updates the key legend + touch MENU button under the game screen
  E.updateLegend = function () {
    const el = document.querySelector(".keys");
    if (el) el.innerHTML =
      "<span><b>&larr;&uarr;&darr;&rarr;</b>" + E.t("key_move") + "</span>" +
      "<span><b>Z</b>" + E.t("key_a") + "</span>" +
      "<span><b>X</b>" + E.t("key_b") + "</span>" +
      "<span><b>Enter</b>" + E.t("key_menu") + "</span>" +
      "<span><b>M</b>" + E.t("key_sound") + "</span>";
    const mb = document.querySelector(".btns .menu");
    if (mb) mb.textContent = E.t("btn_menu");
  };

  // ---------- the city clock (day/night + shabbat) ----------
  // game time: 1 real second = 3 game minutes → a full day ≈ 8 real minutes.
  // day 0 = sunday ... 5 = friday, 6 = saturday.
  // shabbat = friday 18:00 → saturday 19:00 (the whole city goes quiet).

  E.clock = {
    min: 540, // sunday 09:00
    wasShabbat: false,
    tick: function (dt) {
      if (!E.save) return;
      this.min = (this.min + dt * 3) % (7 * 1440);
      E.save.clockMin = this.min;
      const s = this.isShabbat();
      if (s !== this.wasShabbat) {
        this.wasShabbat = s;
        E.showBanner(E.t(s ? "shabbat_in" : "shabbat_out"));
        E.sfx.play("quest");
      }
    },
    day: function () { return Math.floor(this.min / 1440); },
    hour: function () { return Math.floor((this.min % 1440) / 60); },
    isShabbat: function () {
      const d = this.day(), h = this.hour();
      return (d === 5 && h >= 18) || (d === 6 && h < 19);
    },
    phase: function () {
      const h = this.hour();
      if (h >= 6 && h < 11) return "morning";
      if (h >= 11 && h < 17) return "day";
      if (h >= 17 && h < 19) return "golden";
      return "night";
    },
    label: function () {
      const m = Math.floor(this.min % 60), h = this.hour();
      return E.t("day_" + this.day()) + " " + (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
    }
  };

  // type chart: x2 if attacker is strong vs defender, x0.5 if defender is strong vs attacker
  E.typeMult = function (atk, def) {
    const T = TLV.data.types;
    if (T[atk] && T[atk].strongVs.indexOf(def) >= 0) return 2;
    if (T[def] && T[def].strongVs.indexOf(atk) >= 0) return 0.5;
    return 1;
  };

  // builds a battle-ready fighter from a character id (used for crew recruits)
  E.makeFighter = function (charId, lvl) {
    const c = TLV.data.characters[charId];
    return {
      id: charId, name: c.name, emoji: c.emoji, type: c.type, level: lvl, xp: 0,
      maxHP: c.hp + lvl * 2, hp: c.hp + lvl * 2,
      atk: c.atk + lvl, def: c.def + lvl,
      moves: c.moves.slice()
    };
  };

  E.newGame = function () {
    const P = TLV.data.player;
    E.save = {
      party: [{
        id: "player", name: P.name, emoji: "🧢", type: P.type, level: P.level, xp: 0,
        maxHP: P.hp + P.level * 2, hp: P.hp + P.level * 2,
        atk: P.atk + P.level, def: P.def + P.level,
        moves: P.moves.slice()
      }],
      bag: { hafuch: P.bag.hafuch },
      flags: {},
      dexL: [],   // landmark dex entries registered
      dexC: [],   // characters met
      stats: { wins: 0 },
      rematch: {},
      clockMin: 540
    };
    E.clock.min = 540;
    E.clock.wasShabbat = false;
    E.overworld.enter("rothschild", 10, 7);
  };

  // ---------- save / load ----------

  E.saveGame = function () {
    if (!E.save || !E.overworld.mapId) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        v: 2, save: E.save,
        map: E.overworld.mapId, x: E.overworld.p.x, y: E.overworld.p.y
      }));
    } catch (e) { /* private mode etc — game still plays, just no save */ }
  };

  E.hasSave = function () {
    try { const d = JSON.parse(localStorage.getItem(SAVE_KEY)); return !!(d && d.v === 2); }
    catch (e) { return false; }
  };

  E.loadGame = function () {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!d || d.v !== 2) return false;
      E.save = d.save;
      E.clock.min = (typeof d.save.clockMin === "number") ? d.save.clockMin : 540;
      E.clock.wasShabbat = E.clock.isShabbat();
      E.overworld.enter(d.map, d.x, d.y);
      return true;
    } catch (e) { return false; }
  };

  // ---------- shared drawing helpers ----------

  E.showBanner = function (text) { E.banner = { text: text, t: 2.2 }; };
  E.updateBanner = function (dt) {
    if (E.banner) { E.banner.t -= dt; if (E.banner.t <= 0) E.banner = null; }
  };
  E.drawBanner = function (ctx) {
    if (!E.banner) return;
    ctx.font = E.F(11);
    const w = ctx.measureText(E.banner.text).width + 16;
    ctx.fillStyle = "rgba(12,12,18,0.9)";
    ctx.fillRect((240 - w) / 2, 6, w, 14);
    ctx.fillStyle = "#fbbf24";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(E.banner.text, 120, 13);
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  };

  E.wrapText = function (ctx, text, maxW) {
    const words = String(text).split(" ");
    const lines = [];
    let line = "";
    for (const w of words) {
      const t = line ? line + " " + w : w;
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; }
      else line = t;
    }
    if (line) lines.push(line);
    return lines;
  };

  // GBA-style dialog frame
  E.box = function (ctx, x, y, w, h) {
    ctx.fillStyle = "#f8f8f0";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#30445c"; ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    ctx.strokeStyle = "#8aa0b8"; ctx.lineWidth = 1;
    ctx.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
  };

  E.hpColor = function (r) { return r > 0.5 ? "#48c850" : r > 0.2 ? "#f0c030" : "#e84840"; };
  E.drawHPBar = function (ctx, x, y, w, ratio) {
    ratio = Math.max(0, Math.min(1, ratio));
    ctx.fillStyle = "#444"; ctx.fillRect(x, y, w, 4);
    ctx.fillStyle = E.hpColor(ratio);
    ctx.fillRect(x + 1, y + 1, (w - 2) * ratio, 2);
  };
})();
