// ENGINE — textbox: the GBA-style dialog box at the bottom of the screen.
// supports message queues (press A to advance), a typewriter effect, and
// multiple-choice questions (used by banter battles and story moments).
(function () {
  const E = TLV.engine;
  const TB = E.textbox = { active: false, cur: "", shown: 0, queue: [], done: null, choice: null };

  TB.show = function (msgs, done, opts) {
    if (typeof msgs === "string") msgs = [msgs];
    TB.queue = msgs.filter(Boolean);
    TB.done = done || null;
    TB.choice = null;
    TB.who = (opts && opts.who) || null; // speaker's portrait (story scenes)
    TB.active = true;
    TB.advance();
  };

  TB.ask = function (msg, labels, cb) {
    TB.queue = [];
    TB.who = null;
    TB.cur = msg;
    TB.shown = 0;
    TB.done = null;
    TB.active = true;
    TB.choice = { labels: labels, cb: cb, idx: 0 };
  };

  TB.advance = function () {
    if (TB.queue.length) { TB.cur = TB.queue.shift(); TB.shown = 0; }
    else {
      TB.active = false;
      TB.who = null;
      const d = TB.done; TB.done = null;
      if (d) d();
    }
  };

  TB.update = function (dt) {
    TB.shown += dt * 75;
    const full = TB.shown >= TB.cur.length;
    if (TB.choice && full) {
      const n = TB.choice.labels.length;
      if (E.hit("up")) TB.choice.idx = (TB.choice.idx + n - 1) % n;
      if (E.hit("down")) TB.choice.idx = (TB.choice.idx + 1) % n;
      if (E.hit("a")) {
        const c = TB.choice;
        TB.choice = null; TB.active = false;
        c.cb(c.idx);
      }
      return;
    }
    if (E.hit("a") || E.hit("b")) {
      if (!full) TB.shown = TB.cur.length;
      else TB.advance();
    }
  };

  TB.draw = function (ctx) {
    if (!TB.active) return;
    const rtl = E.lang === "he"; // hebrew reads right-to-left, so text anchors right
    // speaker portrait (story scenes) — floats above the box, opposite the text anchor
    let wrapW = 220, tx = rtl ? 231 : 9;
    if (TB.who) {
      const px = rtl ? 6 : 194;      // hebrew text anchors right → portrait sits left
      E.box(ctx, px, 74, 40, 40);
      if (!E.sprites.front(ctx, TB.who, px + 2, 76, 36)) {
        const c = TLV.data.characters[TB.who];
        ctx.font = "22px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(c ? c.emoji : "❓", px + 20, 95);
        ctx.textBaseline = "alphabetic";
      }
    }
    E.box(ctx, 2, 116, 236, 42);
    ctx.font = E.F(10);
    ctx.fillStyle = "#222"; ctx.textBaseline = "alphabetic";
    ctx.textAlign = rtl ? "right" : "left";
    const text = TB.cur.substring(0, Math.floor(TB.shown));
    const lines = E.wrapText(ctx, text, wrapW);
    const start = lines.length > 3 ? lines.length - 3 : 0;
    for (let i = 0; i + start < lines.length && i < 3; i++) {
      ctx.fillText(lines[start + i], tx, 129 + i * 11);
    }
    const full = TB.shown >= TB.cur.length;
    if (full && !TB.choice) {
      ctx.fillStyle = "#c0392b";
      ctx.textAlign = "left";
      ctx.fillText("▼", rtl ? 8 : 226, 153);
    }
    if (full && TB.choice) {
      // each option wraps to up to 2 lines so nothing ever crops off-screen
      const LH = 11, PADX = 26, MAXTEXT = 196;
      const wrapped = TB.choice.labels.map(function (l) {
        return E.wrapText(ctx, l, MAXTEXT).slice(0, 2);
      });
      let w = 0, totalLines = 0;
      for (const grp of wrapped) {
        totalLines += grp.length;
        for (const ln of grp) w = Math.max(w, ctx.measureText(ln).width);
      }
      w = Math.min(w + PADX, 234);
      const h = totalLines * LH + 9;
      const x = 238 - w, y = 114 - h;
      E.box(ctx, x, y, w, h);
      let row = 0;
      for (let i = 0; i < wrapped.length; i++) {
        const firstRowY = y + 12 + row * LH;
        for (let j = 0; j < wrapped[i].length; j++) {
          ctx.fillStyle = "#222";
          if (rtl) { ctx.textAlign = "right"; ctx.fillText(wrapped[i][j], x + w - 16, y + 12 + row * LH); }
          else { ctx.textAlign = "left"; ctx.fillText(wrapped[i][j], x + 16, y + 12 + row * LH); }
          row++;
        }
        if (i === TB.choice.idx) {
          ctx.fillStyle = "#c0392b";
          if (rtl) { ctx.textAlign = "right"; ctx.fillText("◀", x + w - 5, firstRowY); }
          else { ctx.textAlign = "left"; ctx.fillText("▶", x + 5, firstRowY); }
        }
      }
    }
    ctx.textAlign = "left";
  };
})();
