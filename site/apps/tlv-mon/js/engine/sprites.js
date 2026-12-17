// ENGINE — sprites: pre-wired loader for the real pixel-art asset pack.
// it quietly tries to load PNGs from /assets (the antigravity deliverables).
// any sheet that exists gets used automatically; anything missing falls back
// to the built-in code-drawn art. drop the assets folder in and it just works.
//
// expected layouts (must match ANTIGRAVITY_PROMPT.md):
//   assets/tileset.png  — 16x16 cells, 8 per row, in TILE_ORDER below
//   assets/player.png   — 16x20 frames, 3 cols (stand/stepL/stepR) x 4 rows (down/up/left/right)
//   assets/npcs.png     — 16x20 sprites in one row, in NPC_ORDER below
//   assets/battle/front/<id>.png — 64x64 per character
//   assets/battle/back/player.png — 64x64
(function () {
  const E = TLV.engine;
  const S = E.sprites = { ready: {}, img: {} };

  const TILE_ORDER = ["grass", "path", "road", "crowd_a", "crowd_b", "tree", "building", "bauhaus",
    "artwall", "stall", "water_a", "water_b", "fence", "sign", "door", "floor", "wall", "counter",
    "sand", "umbrella", "tower"];
  const NPC_ORDER = ["hipster", "tech_bro", "finance_man", "extroverted_gays", "florentin_skater",
    "market_vendor", "polania", "wolt_rider", "tlv_cat", "juice_guy", "landlord", "savta", "avi",
    "theater_kid", "protest_regular", "pakach", "dj", "lifeguard", "matkot_pro", "arsen",
    "empire_grunt", "empire_captain", "stella", "jacky_bass",
    "pilates_girl", "yoga_teacher", "gen_z", "hitechist"];

  function load(name, src) {
    const img = new Image();
    img.onload = function () { S.img[name] = img; S.ready[name] = true; };
    img.onerror = function () { /* asset not there yet — fallback art is used */ };
    img.src = src;
  }

  S.init = function () {
    load("tileset", "assets/tileset.png");
    load("player", "assets/player.png");
    load("npcs", "assets/npcs.png");
    load("back_player", "assets/battle/back/player.png");
    load("logo", "assets/ui/logo.png");
    load("mg_matkot", "assets/minigames/matkot_bg.png");
    load("mg_hummus", "assets/minigames/hummus_bg.png");
    load("badges", "assets/ui/badges.png");
    load("mk_pieces", "assets/minigames/matkot.png");
    load("hu_items", "assets/minigames/hummus_items.png");
    ["act1", "concert", "party", "shabbat"].forEach(function (n) {
      load("splash_" + n, "assets/splash/" + n + ".png");
    });
    NPC_ORDER.forEach(function (id) {
      load("front_" + id, "assets/battle/front/" + id + ".png");
      load("back_" + id, "assets/battle/back/" + id + ".png");
    });
  };

  // the battle portraits / backdrops / logo are detailed high-res illustrations,
  // not 16x16 tiles — so we smooth-resample them down to display size (crisp +
  // detailed). the overworld tileset/characters stay pixel-snapped below.
  function drawSmooth(ctx, img, x, y, w, h, flip) {
    const prev = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = true;
    if (flip) {
      ctx.save();
      ctx.translate(x + w, y); ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0, w, h);
      ctx.restore();
    } else {
      ctx.drawImage(img, x, y, w, h);
    }
    ctx.imageSmoothingEnabled = prev;
  }

  // battle enemies sit on the RIGHT and must face LEFT (toward the player). the
  // generated art faces mixed directions, so mirror the ones drawn facing right.
  const FRONT_FACES_RIGHT = {
    market_vendor: 1, avi: 1, lifeguard: 1, savta: 1,
    landlord: 1, florentin_skater: 1, yoga_teacher: 1,
    empire_grunt: 1, empire_captain: 1
  };

  // full-screen backdrop (mini-game scenes); true if a real one was drawn
  S.bg = function (ctx, name) {
    if (!S.ready[name]) return false;
    drawSmooth(ctx, S.img[name], 0, 0, 240, 160);
    return true;
  };

  // title wordmark; true if drawn. drawn smooth (it's a detailed wordmark, and
  // pixel-snapping a shrink shreds it into noise).
  S.logo = function (ctx, x, y, w, h) {
    if (!S.ready.logo) return false;
    drawSmooth(ctx, S.img.logo, x, y, w, h);
    return true;
  };

  // each returns true if it drew a real sprite, false = caller draws fallback art

  S.tile = function (ctx, kind, frame, sx, sy) {
    if (!S.ready.tileset) return false;
    let key = kind;
    if (kind === "crowd") key = frame ? "crowd_b" : "crowd_a";
    if (kind === "water") key = frame ? "water_b" : "water_a";
    const i = TILE_ORDER.indexOf(key);
    if (i < 0) return false;
    ctx.drawImage(S.img.tileset, (i % 8) * 16, Math.floor(i / 8) * 16, 16, 16, sx, sy, 16, 16);
    return true;
  };

  S.npc = function (ctx, id, sx, sy) {
    if (!S.ready.npcs) return false;
    const i = NPC_ORDER.indexOf(id);
    if (i < 0) return false;
    ctx.drawImage(S.img.npcs, i * 16, 0, 16, 20, sx, sy - 4, 16, 20);
    return true;
  };

  S.player = function (ctx, fx, fy, frame, sx, sy) {
    if (!S.ready.player) return false;
    const row = fy === 1 ? 0 : fy === -1 ? 1 : fx === -1 ? 2 : 3;
    ctx.drawImage(S.img.player, frame * 16, row * 20, 16, 20, sx, sy - 4, 16, 20);
    return true;
  };

  // 16x16 lease-clause badge icon by index; false → caller draws the emoji mock
  S.badge = function (ctx, i, sx, sy) {
    if (!S.ready.badges) return false;
    ctx.drawImage(S.img.badges, i * 16, 0, 16, 16, sx, sy, 16, 16);
    return true;
  };

  // mini-game piece from a horizontal 16x16 strip ("mk_pieces" / "hu_items")
  S.piece = function (ctx, sheet, i, sx, sy, scale) {
    if (!S.ready[sheet]) return false;
    const d = 16 * (scale || 1);
    ctx.drawImage(S.img[sheet], i * 16, 0, 16, 16, sx, sy, d, d);
    return true;
  };

  // full-screen cutscene splash (drawn smooth — it's illustration art)
  S.splash = function (ctx, name) {
    if (!S.ready["splash_" + name]) return false;
    drawSmooth(ctx, S.img["splash_" + name], 0, 0, 240, 160);
    return true;
  };

  S.front = function (ctx, id, sx, sy, size) {
    if (!S.ready["front_" + id]) return false;
    const s = size || 64;
    drawSmooth(ctx, S.img["front_" + id], sx, sy, s, s, FRONT_FACES_RIGHT[id]);
    return true;
  };

  // back view for whoever is fighting on YOUR side: the hero, or any crew member
  S.back = function (ctx, sx, sy, id) {
    const key = "back_" + (id || "player");
    if (!S.ready[key]) return false;
    // hero art faces left → mirrored; generated crew backs already face the enemy
    drawSmooth(ctx, S.img[key], sx, sy, 64, 64, !id);
    return true;
  };
})();
