// MAIN — boots the game and runs the loop: update whichever screen is active,
// draw it, then draw the textbox, banner, and screen-fade on top. ~60 fps.
// the canvas is 720x480 but the game thinks in 240x160 — everything is drawn
// at 3x scale internally, which is what keeps text and tiles razor sharp.
(function () {
  window.addEventListener("load", function () {
    const E = TLV.engine;
    E.init();
    E.sprites.init(); // quietly checks for the real asset pack in /assets
    E.mode = "title";

    // warm up the pixel font so the first frames already use it
    if (document.fonts && document.fonts.load) {
      document.fonts.load("16px basis33").catch(function () { });
    }

    let last = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      E.updateBanner(dt);
      if (E.fx.shakeT > 0) E.fx.shakeT -= dt;
      if (E.fx.fade > 0) E.fx.fade -= dt * 2;

      if (E.hit("mute")) {
        E.sfx.muted = !E.sfx.muted;
        E.showBanner(E.t(E.sfx.muted ? "sound_off" : "sound_on"));
      }

      E.music.sync(); // pick the zone/battle theme that matches what's on screen
      if (E.mode === "overworld") E.clock.tick(dt); // city time flows while you walk
      E.scenes.update();                            // advances any active cutscene

      if (E.textbox.active) {
        E.textbox.update(dt);
        if (E.mode === "battle") E.battle.update(dt); // keeps HP bars animating during messages
      } else {
        switch (E.mode) {
          case "overworld": E.overworld.update(dt); break;
          case "battle": E.battle.update(dt); break;
          case "matkot": E.minigames.matkot.update(dt); break;
          case "hummus": E.minigames.hummus.update(dt); break;
          default: E.ui.update(dt);
        }
      }

      draw();
      E.endFrame();
      requestAnimationFrame(frame);
    }

    function draw() {
      const ctx = E.ctx;
      ctx.setTransform(3, 0, 0, 3, 0, 0); // 3x internal scale — the crispness fix
      ctx.imageSmoothingEnabled = false;
      // base text direction follows the language (fixes word order in mixed hebrew/latin lines)
      ctx.direction = E.lang === "he" ? "rtl" : "ltr";
      ctx.clearRect(0, 0, 240, 160);
      switch (E.mode) {
        case "overworld": E.overworld.draw(ctx); break;
        case "battle": E.battle.draw(ctx); break;
        case "matkot": E.minigames.matkot.draw(ctx); break;
        case "hummus": E.minigames.hummus.draw(ctx); break;
        default: E.ui.draw(ctx);
      }
      // full-screen story splash (cutscene art) sits above the scene
      if (E.scenes.splashName && E.sprites.splash(ctx, E.scenes.splashName)) {
        ctx.fillStyle = "rgba(12,12,18,0.75)"; ctx.fillRect(206, 146, 26, 10);
        ctx.fillStyle = "#fbbf24"; ctx.font = E.F(9);
        ctx.textAlign = "center"; ctx.fillText("A ▼", 219, 153); ctx.textAlign = "left";
      }
      E.textbox.draw(ctx);
      E.drawBanner(ctx);
      if (E.fx.fade > 0) {
        ctx.fillStyle = "rgba(0,0,0," + Math.min(1, E.fx.fade) + ")";
        ctx.fillRect(0, 0, 240, 160);
      }
    }

    requestAnimationFrame(frame);
  });
})();
