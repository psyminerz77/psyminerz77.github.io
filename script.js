// psyminerz77 — small interactions + hidden cat runner
(function () {
  "use strict";

  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  // Mobile menu
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open menu");
      }
    });
  }

  // Scroll reveal
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach(function (el, i) {
      el.style.transitionDelay = (i % 3) * 80 + "ms";
      observer.observe(el);
    });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  }

  // ---- Hidden cat runner easter egg ----
  var overlay = document.getElementById("game-overlay");
  var closeBtn = document.getElementById("game-close");
  var canvas = document.getElementById("game-canvas");
  var scoreEl = document.getElementById("game-score");
  var bestEl = document.getElementById("game-best");
  var overEl = document.getElementById("game-over");
  var ctx = canvas ? canvas.getContext("2d") : null;
  if (ctx) ctx.imageSmoothingEnabled = false;

  // CC0 Kenney.nl pixel sprites for the runner
  var sprites = { red: new Image(), blue: new Image(), cloud: new Image() };
  sprites.red.src = "assets/game/block-red.png";
  sprites.blue.src = "assets/game/block-blue.png";
  sprites.cloud.src = "assets/game/cloud-sprite.png";

  var W = 480, H = 160, GROUND = 126;
  var CAT_X = 40, CAT_W = 18, CAT_H = 18;
  var state = {
    open: false, running: false, over: false,
    y: GROUND - CAT_H, vy: 0, onGround: true,
    obstacles: [], clouds: [], score: 0, best: 0,
    tick: 0, speed: 3.2, last: 0, raf: 0
  };

  try { state.best = Number(localStorage.getItem("psyminerz77-cat-best")) || 0; } catch (e) { state.best = 0; }

  function updateHud() {
    if (scoreEl) scoreEl.textContent = String(state.score);
    if (bestEl) bestEl.textContent = String(state.best);
  }

  function reset() {
    state.y = GROUND - CAT_H;
    state.vy = 0;
    state.onGround = true;
    state.obstacles = [];
    state.clouds = [{ x: 70, y: 24 }, { x: 270, y: 38 }];
    state.score = 0;
    state.tick = 0;
    state.speed = 3.2;
    state.over = false;
    if (overEl) overEl.hidden = true;
    updateHud();
  }

  function gameOver() {
    state.over = true;
    state.running = false;
    if (state.score > state.best) {
      state.best = state.score;
      try { localStorage.setItem("psyminerz77-cat-best", String(state.best)); } catch (e) {}
    }
    if (overEl) overEl.hidden = false;
    updateHud();
  }

  function openGame() {
    if (!overlay || !ctx) return;
    overlay.hidden = false;
    overlay.setAttribute("aria-hidden", "false");
    reset();
    state.open = true;
    state.running = true;
    state.last = performance.now();
    state.raf = requestAnimationFrame(loop);
  }

  function closeGame() {
    state.open = false;
    state.running = false;
    if (state.raf) cancelAnimationFrame(state.raf);
    if (overlay) {
      overlay.hidden = true;
      overlay.setAttribute("aria-hidden", "true");
    }
  }

  function jump() {
    if (!state.open) return;
    if (state.over) { reset(); state.running = true; return; }
    if (state.onGround) {
      state.vy = -8.6;
      state.onGround = false;
    }
  }

  function update(dt) {
    state.tick += dt;
    state.score = Math.floor(state.tick / 6);
    state.speed = 3.2 + Math.min(2.4, state.score / 120);
    updateHud();

    // Gravity and jump
    state.vy += 0.55 * dt;
    state.y += state.vy * dt;
    if (state.y >= GROUND - CAT_H) {
      state.y = GROUND - CAT_H;
      state.vy = 0;
      state.onGround = true;
    }

    // Obstacles
    if (Math.random() < 0.013 * dt) {
      var h = 12 + Math.floor(Math.random() * 10);
      state.obstacles.push({
        x: W + 10, y: GROUND - h, w: 12 + Math.floor(Math.random() * 10), h: h,
        type: Math.random() < 0.5 ? "red" : "blue"
      });
    }
    state.obstacles.forEach(function (o) { o.x -= state.speed * dt; });
    state.obstacles = state.obstacles.filter(function (o) { return o.x + o.w > -10; });

    // Parallax clouds
    state.clouds.forEach(function (c) {
      c.x -= 0.45 * dt;
      if (c.x < -40) c.x = W + 30;
    });

    // Collision
    var cat = { x: CAT_X + 3, y: state.y + 3, w: CAT_W - 6, h: CAT_H - 4 };
    for (var i = 0; i < state.obstacles.length; i++) {
      var o = state.obstacles[i];
      if (cat.x < o.x + o.w && cat.x + cat.w > o.x && cat.y < o.y + o.h && cat.y + cat.h > o.y) {
        gameOver();
        break;
      }
    }
  }

  function drawCat() {
    var x = CAT_X;
    var y = Math.round(state.y);
    var step = state.onGround ? (Math.floor(state.tick / 8) % 2) : 0;
    ctx.fillStyle = "#1060b0";
    ctx.fillRect(x - 6, y + 8 - step, 7, 4);
    ctx.fillRect(x, y + 3, CAT_W, 12);
    ctx.fillRect(x + 2, y - 1, 4, 5);
    ctx.fillRect(x + 12, y - 1, 4, 5);
    ctx.fillStyle = "#f0e0d8";
    ctx.fillRect(x + 1, y + 4, CAT_W - 2, 10);
    ctx.fillRect(x + 3, y, 2, 3);
    ctx.fillRect(x + 13, y, 2, 3);
    ctx.fillRect(x - 4, y + 9 - step, 5, 2);
    ctx.fillStyle = "#d01020";
    ctx.fillRect(x + 5, y + 7, 2, 2);
    ctx.fillRect(x + 11, y + 7, 2, 2);
    ctx.fillStyle = "#887870";
    ctx.fillRect(x + 8, y + 10, 2, 2);
    ctx.fillStyle = "#1060b0";
    ctx.fillRect(x + 3 + step, y + 14, 4, 4);
    ctx.fillRect(x + 11 - step, y + 14, 4, 4);
    ctx.fillStyle = "#f0e0d8";
    ctx.fillRect(x + 4 + step, y + 14, 2, 2);
    ctx.fillRect(x + 12 - step, y + 14, 2, 2);
  }

  function draw() {
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#1060b0");
    sky.addColorStop(1, "#0b3c70");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    state.clouds.forEach(function (c) {
      if (sprites.cloud.complete && sprites.cloud.naturalWidth) {
        ctx.drawImage(sprites.cloud, Math.round(c.x), c.y, 42, 42);
      } else {
        ctx.fillStyle = "rgba(240, 224, 216, 0.25)";
        ctx.fillRect(c.x, c.y, 26, 6);
        ctx.fillRect(c.x + 6, c.y - 4, 14, 6);
      }
    });

    // Ground
    ctx.fillStyle = "#d8c0b0";
    ctx.fillRect(0, GROUND, W, 4);
    ctx.fillStyle = "#1060b0";
    var offset = -(Math.floor(state.tick * state.speed) % 24);
    for (var gx = offset; gx < W; gx += 24) ctx.fillRect(gx, GROUND + 6, 12, 2);

    // Obstacles — Kenney.nl CC0 pixel blocks
    state.obstacles.forEach(function (o) {
      var sprite = o.type === "red" ? sprites.red : sprites.blue;
      if (sprite.complete && sprite.naturalWidth) {
        ctx.drawImage(sprite, Math.round(o.x), o.y, o.w, o.h);
      } else {
        ctx.fillStyle = o.type === "red" ? "#d01020" : "#1060b0";
        ctx.fillRect(o.x, o.y, o.w, o.h);
      }
    });

    drawCat();
  }

  function loop(now) {
    if (!state.open) return;
    var dt = Math.min(32, now - state.last) / 16.667;
    state.last = now;
    if (state.running) update(dt);
    draw();
    state.raf = requestAnimationFrame(loop);
  }

  // Trigger: click the profile picture three times, or press C
  var profile = document.getElementById("profile-pic");
  var clickTimes = [];
  if (profile) {
    profile.addEventListener("click", function (event) {
      var now = Date.now();
      clickTimes.push(now);
      clickTimes = clickTimes.filter(function (t) { return now - t < 1600; });
      if (clickTimes.length >= 3) {
        event.preventDefault();
        clickTimes = [];
        openGame();
      }
    });
  }

  if (closeBtn) closeBtn.addEventListener("click", closeGame);
  if (canvas) canvas.addEventListener("pointerdown", function (e) { e.preventDefault(); jump(); });
  if (overlay) overlay.addEventListener("pointerdown", function (e) { if (e.target === overlay) closeGame(); });

  window.addEventListener("keydown", function (e) {
    var key = e.key.toLowerCase();
    if (state.open) {
      if (key === "escape") { closeGame(); return; }
      if (key === " " || key === "arrowup" || key === "w") { e.preventDefault(); jump(); }
    } else if (key === "c") {
      var tag = document.activeElement && document.activeElement.tagName;
      if (tag !== "INPUT" && tag !== "TEXTAREA") openGame();
    }
  });
})();
