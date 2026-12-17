// ENGINE — overworld: the movement grid, collision detection, camera,
// tile rendering, warps between maps, random encounters, and interactions.
// movement is classic GBA: tile-to-tile with smooth sliding between cells.
(function () {
  const E = TLV.engine;
  const TS = 16; // tile size in pixels

  const OW = E.overworld = {};

  OW.enter = function (mapId, x, y) {
    OW.mapId = mapId;
    OW.map = TLV.data.maps[mapId];
    OW.p = { x: x, y: y, fx: 0, fy: 1, moving: false, tx: x, ty: y, t: 0, step: 0 };
    OW.followers = [];
    OW.fIds = null;
    OW.time = 0;
    E.mode = "overworld";
    E.fx.fade = 0.8;
    E.showBanner(E.mapName(mapId));
    E.saveGame();
    if (E.scenes) E.scenes.check("enter"); // story events fire on arrival
  };

  // ---------- crew followers (your party trails behind you, HG/SS style) ----------

  // keeps the follower list in sync with the crew; new recruits appear at your feet
  function syncFollowers() {
    const crew = (E.save && E.save.party) ? E.save.party.slice(1) : [];
    const ids = crew.map(function (c) { return c.id; }).join(",");
    if (OW.fIds !== ids) {
      OW.fIds = ids;
      const p = OW.p;
      OW.followers = crew.map(function (c) {
        return { id: c.id, x: p.x, y: p.y, fromX: p.x, fromY: p.y, toX: p.x, toY: p.y };
      });
    }
    return crew;
  }

  // when the player steps off a tile, each follower moves into the tile ahead of it
  function stepFollowers(vacatedX, vacatedY) {
    for (const f of OW.followers) {
      f.fromX = f.x; f.fromY = f.y;
      f.toX = vacatedX; f.toY = vacatedY;
      vacatedX = f.fromX; vacatedY = f.fromY;
    }
  }

  OW.tileAt = function (x, y) {
    // story overlays first: tiles that appear/disappear as flags flip
    // (e.g. the karaoke empire's speaker towers vanish when a zone is freed)
    for (const ov of (OW.map.overlays || [])) {
      if (E.flags.get(ov.flag) !== !!ov.value) continue;
      for (const t of ov.tiles) {
        if (t[0] === x && t[1] === y) return t[2];
      }
    }
    const r = OW.map.tiles[y];
    if (!r || x < 0 || x >= r.length) return "T"; // off the map counts as solid
    return r.charAt(x);
  };

  // npc visibility: "requires" shows one only after a flag is set (post-game
  // boss); "hideWhen" removes one once a flag is set (empire occupiers go home
  // when their zone is freed)
  OW.npcVisible = function (n) {
    if (n.requires && !E.flags.get(n.requires)) return false;
    if (n.hideWhen && E.flags.get(n.hideWhen)) return false;
    return true;
  };

  OW.npcAt = function (x, y) {
    for (const n of (OW.map.npcs || [])) {
      if (n.x === x && n.y === y && OW.npcVisible(n)) return n;
    }
    return null;
  };

  OW.solid = function (x, y) {
    const td = TLV.data.tiles[OW.tileAt(x, y)];
    return !td || td.solid || !!OW.npcAt(x, y);
  };

  OW.update = function (dt) {
    OW.time += dt;
    const p = OW.p;
    if (p.moving) {
      p.t += dt / 0.16;
      if (p.t >= 1) {
        p.x = p.tx; p.y = p.ty; p.t = 0; p.moving = false; p.step = 1 - p.step;
        for (const f of OW.followers) { f.x = f.toX; f.y = f.toY; }
        OW.onArrive();
      }
      return;
    }
    let dx = 0, dy = 0;
    if (E.pressed("up")) dy = -1;
    else if (E.pressed("down")) dy = 1;
    else if (E.pressed("left")) dx = -1;
    else if (E.pressed("right")) dx = 1;
    if (dx || dy) {
      p.fx = dx; p.fy = dy;
      if (!OW.solid(p.x + dx, p.y + dy)) {
        syncFollowers();
        stepFollowers(p.x, p.y);
        p.tx = p.x + dx; p.ty = p.y + dy; p.moving = true; p.t = 0;
      }
    }
    if (E.hit("a")) OW.interact();
    if (E.hit("start")) E.ui.openMenu();
  };

  OW.onArrive = function () {
    const p = OW.p;
    for (const w of (OW.map.warps || [])) {
      if (w.x === p.x && w.y === p.y) { OW.enter(w.to, w.tx, w.ty); return; }
    }
    const td = TLV.data.tiles[OW.tileAt(p.x, p.y)];
    if (E.clock.isShabbat()) return; // shabbat: the crowds are home, no encounters
    if (td && td.encounter && OW.map.encounters && Math.random() < 0.09) {
      const list = OW.map.encounters;
      const id = list[Math.floor(Math.random() * list.length)];
      const lvl = 3 + Math.floor(Math.random() * 4);
      E.battle.start({ charId: id, level: lvl, wild: true });
    }
  };

  OW.interact = function () {
    const p = OW.p, x = p.x + p.fx, y = p.y + p.fy;
    const n = OW.npcAt(x, y);
    if (n) { E.npcs.talk(n); return; }
    const ch = OW.tileAt(x, y);
    const dexId = (OW.map.dexByTile || {})[ch];
    if (dexId) { E.dex.registerLandmark(dexId); return; }
    const td = TLV.data.tiles[ch];
    if (!td) return;
    if (td.kind === "stall") E.textbox.show(E.t("flavor_stall"));
    else if (td.kind === "counter") E.textbox.show(E.t("flavor_counter"));
    else if (td.kind === "water") E.textbox.show(E.t("flavor_water"));
    else if (td.kind === "umbrella") E.textbox.show(E.t("flavor_umbrella"));
  };

  // ---------- rendering ----------

  OW.offset = function () {
    const mw = OW.map.tiles[0].length * TS, mh = OW.map.tiles.length * TS;
    const p = OW.p;
    let px = p.x * TS, py = p.y * TS;
    if (p.moving) { px += (p.tx - p.x) * TS * p.t; py += (p.ty - p.y) * TS * p.t; }
    let ox, oy;
    if (mw <= 240) ox = (240 - mw) / 2;
    else ox = -Math.max(0, Math.min(mw - 240, px + 8 - 120));
    if (mh <= 160) oy = (160 - mh) / 2;
    else oy = -Math.max(0, Math.min(mh - 160, py + 8 - 80));
    return { ox: ox, oy: oy, px: px, py: py };
  };

  OW.draw = function (ctx) {
    ctx.fillStyle = "#0c0c12";
    ctx.fillRect(0, 0, 240, 160);
    const o = OW.offset();
    const rows = OW.map.tiles;
    const shab = E.clock.isShabbat();
    for (let y = 0; y < rows.length; y++) {
      for (let x = 0; x < rows[y].length; x++) {
        const sx = Math.round(x * TS + o.ox), sy = Math.round(y * TS + o.oy);
        if (sx < -TS || sy < -TS || sx > 240 || sy > 160) continue;
        let ch = OW.tileAt(x, y); // includes story overlays (speaker towers etc)
        // shabbat: the crowds go home — bustling tiles turn into quiet path
        if (shab && TLV.data.tiles[ch] && TLV.data.tiles[ch].kind === "crowd") ch = ".";
        drawTile(ctx, ch, sx, sy, x, y);
      }
    }
    for (const n of (OW.map.npcs || [])) {
      if (!OW.npcVisible(n)) continue;
      const c = TLV.data.characters[n.char];
      const sx = Math.round(n.x * TS + o.ox), sy = Math.round(n.y * TS + o.oy);
      shadow(ctx, sx, sy);
      if (!E.sprites.npc(ctx, n.char, sx, sy)) {
        ctx.font = "11px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(c.emoji, sx + 8, sy + 7);
      }
      // quest "!" markers
      const bounce = Math.floor(OW.time * 2) % 2;
      if ((n.char === "savta" && !E.flags.get("met_savta")) ||
          (n.char === "landlord" && !E.flags.get("apartment_secured") &&
           E.flags.get("met_savta") && E.flags.get("beat_tech_bro") &&
           E.flags.get("got_hummus") && E.flags.get("culture_check"))) {
        ctx.font = E.F(11);
        ctx.fillStyle = "#e74c3c";
        ctx.fillText("!", sx + 8, sy - 4 - bounce);
      }
    }
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";

    // crew followers walking in your footsteps
    const crew = syncFollowers();
    for (let i = OW.followers.length - 1; i >= 0; i--) {
      const f = OW.followers[i], c = crew[i];
      let fx = f.x, fy = f.y;
      if (OW.p.moving) {
        fx = f.fromX + (f.toX - f.fromX) * OW.p.t;
        fy = f.fromY + (f.toY - f.fromY) * OW.p.t;
      }
      const sx = Math.round(fx * TS + o.ox), sy = Math.round(fy * TS + o.oy);
      shadow(ctx, sx, sy);
      if (!E.sprites.npc(ctx, f.id, sx, sy)) {
        ctx.font = "11px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(c ? c.emoji : "❓", sx + 8, sy + 7);
      }
    }
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";

    drawPlayer(ctx, Math.round(o.px + o.ox), Math.round(o.py + o.oy));

    // time-of-day tint — the city breathes: warm mornings, golden sunsets,
    // deep blue nights, and a soft hush over everything on shabbat.
    // interiors keep their own light (no sky in avi's shop).
    if (OW.map.indoor) return;
    const ph = E.clock.phase();
    let tint = null;
    if (ph === "morning") tint = "rgba(255,214,170,0.10)";
    else if (ph === "golden") tint = "rgba(255,150,70,0.20)";
    else if (ph === "night") tint = "rgba(18,26,80,0.38)";
    if (tint) { ctx.fillStyle = tint; ctx.fillRect(0, 0, 240, 160); }
    if (shab && ph !== "night") { ctx.fillStyle = "rgba(255,240,214,0.12)"; ctx.fillRect(0, 0, 240, 160); }
  };

  function shadow(ctx, sx, sy) {
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(sx + 8, sy + 14, 5, 2, 0, 0, 7);
    ctx.fill();
  }

  function drawPlayer(ctx, sx, sy) {
    shadow(ctx, sx, sy);
    const p = OW.p;
    const walkFrame = p.moving ? (p.t < 0.5 ? (p.step ? 1 : 2) : 0) : 0;
    if (E.sprites.player(ctx, p.fx, p.fy, walkFrame, sx, sy)) return;
    const bob = p.moving && Math.floor(p.t * 2) % 2 === 0 ? 1 : 0;
    ctx.fillStyle = "#2c3e50"; // legs
    ctx.fillRect(sx + 4, sy + 13 - bob, 3, 3);
    ctx.fillRect(sx + 9, sy + 13 - bob + (bob ? -1 : 0), 3, 3);
    ctx.fillStyle = "#2f6fed"; // hoodie
    ctx.fillRect(sx + 4, sy + 6 - bob, 8, 7);
    ctx.fillStyle = "#f1c27d"; // head
    ctx.fillRect(sx + 4, sy + 1 - bob, 8, 6);
    ctx.fillStyle = "#e74c3c"; // cap
    ctx.fillRect(sx + 3, sy - bob, 10, 3);
    ctx.fillStyle = "#222"; // eyes show which way you face
    if (p.fy === 1) { ctx.fillRect(sx + 6, sy + 4 - bob, 1, 2); ctx.fillRect(sx + 9, sy + 4 - bob, 1, 2); }
    else if (p.fx === -1) ctx.fillRect(sx + 5, sy + 4 - bob, 1, 2);
    else if (p.fx === 1) ctx.fillRect(sx + 10, sy + 4 - bob, 1, 2);
  }

  function drawTile(ctx, ch, sx, sy, x, y) {
    const t = TLV.data.tiles[ch] || {};
    const r = (x * 7 + y * 13) % 5;
    const animFrame = Math.floor(OW.time * 3 + r) % 2;
    if (E.sprites.tile(ctx, t.kind, animFrame, sx, sy)) return;
    switch (t.kind) {
      case "grass":
        ctx.fillStyle = "#86c95c"; ctx.fillRect(sx, sy, 16, 16);
        ctx.fillStyle = "#74b54c";
        if (r < 3) { ctx.fillRect(sx + 3 + r * 3, sy + 4, 2, 2); ctx.fillRect(sx + 9, sy + 10 + r, 2, 2); }
        break;
      case "path":
        ctx.fillStyle = "#e6d6a8"; ctx.fillRect(sx, sy, 16, 16);
        ctx.fillStyle = "#d8c694"; ctx.fillRect(sx + (r * 3) % 12 + 2, sy + (r * 5) % 12 + 2, 2, 2);
        break;
      case "road":
        ctx.fillStyle = "#9aa0a6"; ctx.fillRect(sx, sy, 16, 16);
        ctx.fillStyle = "#888e94"; ctx.fillRect(sx, sy + 14, 16, 2);
        ctx.fillStyle = "#c8cdd2"; if (y % 2 === 0 && x % 2 === 0) ctx.fillRect(sx + 6, sy + 7, 6, 2);
        break;
      case "crowd": {
        ctx.fillStyle = "#e6d6a8"; ctx.fillRect(sx, sy, 16, 16);
        const cols = ["#e74c3c", "#3498db", "#f1c40f", "#9b59b6", "#1abc9c"];
        const bob = Math.floor(OW.time * 3 + r) % 2;
        ctx.fillStyle = cols[r]; ctx.fillRect(sx + 3, sy + 5 + bob, 3, 5);
        ctx.fillStyle = cols[(r + 2) % 5]; ctx.fillRect(sx + 10, sy + 7 - bob, 3, 5);
        ctx.fillStyle = "#5d4037"; ctx.fillRect(sx + 3, sy + 3 + bob, 3, 2); ctx.fillRect(sx + 10, sy + 5 - bob, 3, 2);
        break;
      }
      case "tree":
        ctx.fillStyle = "#86c95c"; ctx.fillRect(sx, sy, 16, 16);
        ctx.fillStyle = "#6d4c2f"; ctx.fillRect(sx + 6, sy + 9, 4, 6);
        ctx.fillStyle = "#3e8e41"; ctx.beginPath(); ctx.arc(sx + 8, sy + 6, 6, 0, 7); ctx.fill();
        ctx.fillStyle = "#5aa85e"; ctx.beginPath(); ctx.arc(sx + 5, sy + 5, 3, 0, 7); ctx.fill();
        break;
      case "building":
        ctx.fillStyle = "#d4b896"; ctx.fillRect(sx, sy, 16, 16);
        ctx.fillStyle = "#b89a76"; ctx.fillRect(sx, sy, 16, 3);
        ctx.fillStyle = "#7fb3d3"; ctx.fillRect(sx + 2, sy + 6, 4, 4); ctx.fillRect(sx + 10, sy + 6, 4, 4);
        break;
      case "bauhaus":
        ctx.fillStyle = "#f2efe6"; ctx.fillRect(sx, sy, 16, 16);
        ctx.fillStyle = "#dcd8cc"; ctx.fillRect(sx, sy + 3, 16, 2); ctx.fillRect(sx, sy + 8, 16, 2); ctx.fillRect(sx, sy + 13, 16, 2);
        ctx.fillStyle = "#9fb8c8"; ctx.fillRect(sx + 3, sy + 5, 3, 3); ctx.fillRect(sx + 10, sy + 10, 3, 3);
        break;
      case "artwall": {
        ctx.fillStyle = "#8d8d93"; ctx.fillRect(sx, sy, 16, 16);
        const ac = ["#e74c3c", "#f1c40f", "#3498db", "#2ecc71", "#e67e22"];
        ctx.fillStyle = ac[r]; ctx.fillRect(sx + 2, sy + 3, 6, 5);
        ctx.fillStyle = ac[(r + 1) % 5]; ctx.fillRect(sx + 9, sy + 7, 5, 6);
        ctx.fillStyle = ac[(r + 3) % 5]; ctx.fillRect(sx + 4, sy + 10, 4, 3);
        break;
      }
      case "stall":
        ctx.fillStyle = "#8d6e4f"; ctx.fillRect(sx + 1, sy + 5, 14, 11);
        ctx.fillStyle = ["#e74c3c", "#f39c12", "#27ae60", "#f1c40f", "#d35400"][r];
        ctx.fillRect(sx + 3, sy + 7, 4, 3); ctx.fillRect(sx + 9, sy + 8, 4, 3);
        ctx.fillStyle = "#c0392b"; ctx.fillRect(sx, sy, 16, 5);
        ctx.fillStyle = "#ecf0f1"; ctx.fillRect(sx + 4, sy, 4, 5); ctx.fillRect(sx + 12, sy, 4, 5);
        break;
      case "water": {
        ctx.fillStyle = "#4aa3df"; ctx.fillRect(sx, sy, 16, 16);
        ctx.fillStyle = "#7cc0ea";
        const ph = Math.floor(OW.time * 2 + x + y) % 3;
        ctx.fillRect(sx + 2 + ph * 3, sy + 4, 5, 1);
        ctx.fillRect(sx + 6 - ph, sy + 11, 5, 1);
        break;
      }
      case "fence":
        ctx.fillStyle = "#e6d6a8"; ctx.fillRect(sx, sy, 16, 16);
        ctx.fillStyle = "#9e9e9e"; ctx.fillRect(sx, sy + 6, 16, 2);
        ctx.fillRect(sx + 2, sy + 4, 2, 8); ctx.fillRect(sx + 12, sy + 4, 2, 8);
        break;
      case "sign":
        ctx.fillStyle = "#e6d6a8"; ctx.fillRect(sx, sy, 16, 16);
        ctx.fillStyle = "#6d4c2f"; ctx.fillRect(sx + 7, sy + 8, 2, 6);
        ctx.fillStyle = "#a87c4f"; ctx.fillRect(sx + 3, sy + 3, 10, 6);
        ctx.fillStyle = "#5d4037"; ctx.fillRect(sx + 5, sy + 5, 6, 1);
        break;
      case "door":
        ctx.fillStyle = "#e6d6a8"; ctx.fillRect(sx, sy, 16, 16);
        ctx.fillStyle = "#5d4037"; ctx.fillRect(sx + 3, sy + 2, 10, 12);
        ctx.fillStyle = "#8d6e4f"; ctx.fillRect(sx + 5, sy + 4, 6, 10);
        break;
      case "floor":
        ctx.fillStyle = (x + y) % 2 ? "#dccfae" : "#e8dcc0";
        ctx.fillRect(sx, sy, 16, 16);
        break;
      case "wall":
        ctx.fillStyle = "#5a5a66"; ctx.fillRect(sx, sy, 16, 16);
        ctx.fillStyle = "#4a4a55"; ctx.fillRect(sx, sy + 14, 16, 2); ctx.fillRect(sx, sy, 1, 16);
        break;
      case "counter":
        ctx.fillStyle = "#a9745b"; ctx.fillRect(sx, sy, 16, 16);
        ctx.fillStyle = "#8d5b44"; ctx.fillRect(sx, sy + 12, 16, 4);
        ctx.fillStyle = "#c08a6c"; ctx.fillRect(sx, sy, 16, 3);
        break;
      case "sand":
        ctx.fillStyle = "#f0e3b8"; ctx.fillRect(sx, sy, 16, 16);
        ctx.fillStyle = "#e3d3a0";
        if (r < 3) { ctx.fillRect(sx + 3 + r * 3, sy + 5, 2, 1); ctx.fillRect(sx + 10, sy + 11 + (r % 2), 2, 1); }
        break;
      case "umbrella": {
        ctx.fillStyle = "#f0e3b8"; ctx.fillRect(sx, sy, 16, 16);
        ctx.fillStyle = "#6d4c2f"; ctx.fillRect(sx + 7, sy + 6, 2, 9);
        const uc = r % 2 ? "#e74c3c" : "#3498db";
        ctx.fillStyle = uc;
        ctx.beginPath(); ctx.arc(sx + 8, sy + 7, 7, Math.PI, 0); ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.fillRect(sx + 4, sy + 3, 2, 4); ctx.fillRect(sx + 10, sy + 3, 2, 4);
        break;
      }
      case "tower":
        ctx.fillStyle = "#f0e3b8"; ctx.fillRect(sx, sy, 16, 16);
        ctx.fillStyle = "#8d6e4f"; ctx.fillRect(sx + 3, sy + 8, 2, 8); ctx.fillRect(sx + 11, sy + 8, 2, 8);
        ctx.fillStyle = "#e74c3c"; ctx.fillRect(sx + 2, sy + 2, 12, 7);
        ctx.fillStyle = "#fff"; ctx.fillRect(sx + 2, sy + 5, 12, 2);
        break;
      case "speaker": { // karaoke empire speaker tower — pulses to its own beat
        ctx.fillStyle = "#e6d6a8"; ctx.fillRect(sx, sy, 16, 16);
        ctx.fillStyle = "#1c1c24"; ctx.fillRect(sx + 3, sy + 1, 10, 14);
        ctx.fillStyle = "#2c2c38"; ctx.fillRect(sx + 3, sy + 1, 10, 2);
        const boom = Math.floor(OW.time * 4) % 2;
        ctx.fillStyle = "#1abc9c";
        ctx.beginPath(); ctx.arc(sx + 8, sy + 6, 2 + boom, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(sx + 8, sy + 11, 3 - boom, 0, 7); ctx.fill();
        ctx.fillStyle = "#fbbf24";
        if (boom) { ctx.fillRect(sx + 1, sy + 5, 1, 2); ctx.fillRect(sx + 14, sy + 5, 1, 2); }
        break;
      }
      case "stage": // a small legal karaoke stage (the peace treaty in wood form)
        ctx.fillStyle = "#e6d6a8"; ctx.fillRect(sx, sy, 16, 16);
        ctx.fillStyle = "#8d6e4f"; ctx.fillRect(sx + 1, sy + 6, 14, 9);
        ctx.fillStyle = "#a8825f"; ctx.fillRect(sx + 1, sy + 6, 14, 2);
        ctx.fillStyle = "#fbbf24"; ctx.fillRect(sx + 7, sy + 2, 2, 5);
        ctx.fillStyle = "#333"; ctx.fillRect(sx + 6, sy + 1, 4, 2);
        break;
      default:
        ctx.fillStyle = "#222"; ctx.fillRect(sx, sy, 16, 16);
    }
  }
})();
