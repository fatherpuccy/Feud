/* =============================================================================
   PANIC PIZZA  —  Feud Game Library
   -----------------------------------------------------------------------------
   Golden-hour scooter delivery race, rendered with a pseudo-3D chase camera
   (curved + hilly road, projected billboard sprites, distance fog).

   Design rules (shared with the rest of the Feud library):
     - the timer starts the moment the page opens, no menu, no tutorial
     - every player races the exact same course (fixed-seed generation)
     - mistakes cost time (spin-out), they never end the run
     - finishing posts { type: "feud_game_complete", game, time_ms } to the host
   ========================================================================== */

(function () {
  "use strict";

  var GAME_SLUG = "panic-pizza";

  /* ------------------------------------------------------------------ tuning */

  var ROAD_W = 360; // playable width in world units; lateral x lives in [0, 360]
  var ROAD_HALF = ROAD_W / 2;

  var SEG_LEN = 22; // road segment length
  var DRAW_DIST = 170; // segments drawn ahead
  var CAM_HEIGHT = 210; // camera elevation above the road surface
  var FOV = 100;
  var CAM_DEPTH = 1 / Math.tan(((FOV / 2) * Math.PI) / 180);
  var PLAYER_Z = CAM_HEIGHT * CAM_DEPTH; // camera sits this far behind the rider
  var CAM_FOLLOW = 0.72; // how much of the rider's drift the camera copies
  var HORIZON_FRAC = 0.42;

  var BASE_SPEED = 320; // world units / second at zero heat
  var MAX_HEAT = 1.5; // speed multiplier ceiling
  var HEAT_GAIN = 0.14; // heat gained per second of clean driving
  var MAX_VX = 268; // lateral speed
  var VX_ACCEL = 1600;
  var CURVE_PULL = 0.1; // centrifugal drift through corners

  var START_SLICES = 6;
  var SPIN_TIME = 0.7; // full spin-out (goose / roomba / cone)
  var SLIP_TIME = 0.45; // water slip (sprinkler)
  var BOOST_TIME = 0.65;
  var BOOST_SPEED = 150;
  var DELIVERED_TIME = 0.95; // interstitial banner between streets

  var PLAYER_R = 17;

  /* Fixed seeds — do not change these once the game is live, they define the
     course every player races on. */
  var LEVELS = [
    {
      name: "Maple Street",
      seed: 90210001,
      len: 4600,
      gap: [330, 450],
      pool: ["goose", "cones", "puddle", "goose", "cones"],
      extras: 0.26,
    },
    {
      name: "Sprinkler Lane",
      seed: 90210002,
      len: 5200,
      gap: [300, 410],
      pool: ["goose", "cones", "sprinkler", "puddle", "goose", "sprinkler"],
      extras: 0.3,
    },
    {
      name: "Roomba Row",
      seed: 90210003,
      len: 5800,
      gap: [278, 378],
      pool: ["goose", "cones", "sprinkler", "roomba", "puddle", "roomba"],
      extras: 0.32,
    },
    {
      name: "Old Town",
      seed: 90210004,
      len: 6400,
      gap: [252, 342],
      pool: ["goose", "cones", "sprinkler", "roomba", "goose", "cones", "puddle"],
      extras: 0.34,
    },
    {
      name: "Downtown Rush",
      seed: 90210005,
      len: 7000,
      gap: [232, 312],
      pool: ["goose", "cones", "sprinkler", "roomba", "goose", "cones", "sprinkler"],
      extras: 0.36,
    },
  ];

  /* ------------------------------------------------------------- palette ---- */

  var SKY = [
    [0.0, "#141d47"],
    [0.34, "#4b3273"],
    [0.62, "#a8477a"],
    [0.82, "#e8734a"],
    [1.0, "#ffc98a"],
  ];
  var FOG_RGB = "255,190,140";
  var GRASS_A = "#2e6340";
  var GRASS_B = "#295a3a";
  var ROAD_A = "#3c3c48";
  var ROAD_B = "#37373f";
  var RUMBLE_A = "#d8492f";
  var RUMBLE_B = "#f0e6d4";
  var LANE = "#f6e8a8";
  var SHOULDER_A = "#6b6152";
  var SHOULDER_B = "#655c4d";

  /* ------------------------------------------------------------------- utils */

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function mulberry32(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Triangle wave — moving hazards are pure functions of level time, so there
     is no accumulated drift between players. */
  function triWave(t, min, max) {
    var span = max - min;
    if (span <= 0) return min;
    var period = span * 2;
    var m = ((t % period) + period) % period;
    return min + (m <= span ? m : period - m);
  }

  function roundRect(c, x, y, w, h, r) {
    var rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.lineTo(x + w - rr, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rr);
    c.lineTo(x + w, y + h - rr);
    c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    c.lineTo(x + rr, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rr);
    c.lineTo(x, y + rr);
    c.quadraticCurveTo(x, y, x + rr, y);
    c.closePath();
  }

  function ellipse(c, x, y, rx, ry) {
    c.beginPath();
    c.ellipse(x, y, Math.abs(rx), Math.abs(ry), 0, 0, Math.PI * 2);
  }

  /* ------------------------------------------------------------------- audio */

  var actx = null;
  var noiseBuf = null;
  var engineOsc = null;
  var engineGain = null;
  var engineFilter = null;
  var audioReady = false;

  function initAudio() {
    if (audioReady) {
      if (actx && actx.state === "suspended") actx.resume();
      return;
    }
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    try {
      actx = new Ctx();
    } catch (e) {
      return;
    }
    audioReady = true;

    var len = Math.floor(actx.sampleRate * 0.6);
    noiseBuf = actx.createBuffer(1, len, actx.sampleRate);
    var data = noiseBuf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    engineOsc = actx.createOscillator();
    engineOsc.type = "sawtooth";
    engineOsc.frequency.value = 62;
    engineFilter = actx.createBiquadFilter();
    engineFilter.type = "lowpass";
    engineFilter.frequency.value = 330;
    engineGain = actx.createGain();
    engineGain.gain.value = 0.028;
    engineOsc.connect(engineFilter).connect(engineGain).connect(actx.destination);
    engineOsc.start();
  }

  ["pointerdown", "keydown", "touchstart", "mousemove"].forEach(function (evt) {
    window.addEventListener(evt, initAudio, { once: true, passive: true });
  });

  function tone(type, f0, f1, dur, vol, delay) {
    if (!actx) return;
    var t = actx.currentTime + (delay || 0);
    var osc = actx.createOscillator();
    var g = actx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(actx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, freq, q) {
    if (!actx || !noiseBuf) return;
    var t = actx.currentTime;
    var src = actx.createBufferSource();
    src.buffer = noiseBuf;
    var bp = actx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = freq;
    bp.Q.value = q || 1;
    var g = actx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp).connect(g).connect(actx.destination);
    src.start(t);
    src.stop(t + dur);
  }

  function sfxHonk() {
    tone("square", 520, 380, 0.13, 0.12);
    tone("square", 400, 300, 0.17, 0.1, 0.11);
  }
  function sfxThud() {
    tone("sine", 150, 42, 0.22, 0.32);
    noise(0.2, 0.16, 900, 0.7);
  }
  function sfxSplash() {
    noise(0.34, 0.2, 2600, 0.9);
    tone("sine", 900, 260, 0.24, 0.07);
  }
  function sfxBlop() {
    tone("triangle", 700, 240, 0.16, 0.14);
  }
  function sfxChomp() {
    tone("square", 300, 900, 0.1, 0.12);
    tone("square", 900, 1500, 0.12, 0.09, 0.08);
  }
  function sfxDing() {
    tone("triangle", 880, 1320, 0.16, 0.16);
    tone("triangle", 1320, 1760, 0.22, 0.12, 0.12);
  }
  function sfxFanfare() {
    [523, 659, 784, 1046].forEach(function (f, i) {
      tone("triangle", f, f * 1.01, 0.3, 0.16, i * 0.11);
    });
  }

  function updateEngine(speedRatio) {
    if (!actx || !engineOsc) return;
    var t = actx.currentTime;
    engineOsc.frequency.setTargetAtTime(52 + speedRatio * 58, t, 0.08);
    engineFilter.frequency.setTargetAtTime(280 + speedRatio * 520, t, 0.1);
  }

  /* ------------------------------------------------------------------ canvas */

  var canvas = document.getElementById("stage");
  var ctx = canvas.getContext("2d");
  var W = 0;
  var H = 0;
  var base = 1; // pixels per unit of projected width
  var horizonY = 0;

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    base = Math.min(W / 2, H * 0.62);
    horizonY = H * HORIZON_FRAC;
    buildSky();
  }

  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", function () {
    setTimeout(resize, 120);
  });

  /* --------------------------------------------------------- track geometry */

  var track = null;

  function makeTrackShape(seed) {
    var r = mulberry32(seed ^ 0x9e37);
    return {
      ax1: 210 + r() * 140,
      w1: 0.0011 + r() * 0.0007,
      ph1: r() * Math.PI * 2,
      ax2: 60 + r() * 45,
      w2: 0.0016 + r() * 0.0009,
      ph2: r() * Math.PI * 2,
      ay1: 30 + r() * 26,
      wy1: 0.0013 + r() * 0.0009,
      py1: r() * Math.PI * 2,
      ay2: 13 + r() * 12,
      wy2: 0.0033 + r() * 0.002,
      py2: r() * Math.PI * 2,
    };
  }

  function trackX(z) {
    return (
      track.ax1 * Math.sin(z * track.w1 + track.ph1) +
      track.ax2 * Math.sin(z * track.w2 + track.ph2)
    );
  }

  function trackXd(z) {
    return (
      track.ax1 * track.w1 * Math.cos(z * track.w1 + track.ph1) +
      track.ax2 * track.w2 * Math.cos(z * track.w2 + track.ph2)
    );
  }

  function trackY(z) {
    return (
      track.ay1 * Math.sin(z * track.wy1 + track.py1) +
      track.ay2 * Math.sin(z * track.wy2 + track.py2)
    );
  }

  /* ---------------------------------------------------------- projection ---- */

  var camX = 0;
  var camY = 0;
  var camZ = 0;

  function updateCamera() {
    var pz = player.y;
    camZ = pz - PLAYER_Z;
    camX = trackX(pz) + (player.x - ROAD_HALF) * CAM_FOLLOW;
    camY = trackY(camZ) + CAM_HEIGHT;
  }

  var _p = { x: 0, y: 0, s: 0, vis: false };

  /* Projects a point given as (lateral offset from road centre, height above
     the road, distance along the road). */
  function project(lateral, height, z) {
    var dz = z - camZ;
    if (dz < 1) {
      _p.vis = false;
      return _p;
    }
    var s = CAM_DEPTH / dz;
    _p.x = W / 2 + s * (trackX(z) + lateral - camX) * base;
    _p.y = horizonY - s * (trackY(z) + height - camY) * base;
    _p.s = s * base;
    _p.vis = true;
    return _p;
  }

  /* ------------------------------------------------------------------- state */

  var player = {
    x: ROAD_HALF,
    y: 0,
    vx: 0,
    lean: 0,
    leanV: 0,
    spin: 0,
    spinAngle: 0,
    boost: 0,
  };

  var levelIndex = 0;
  var level = null;
  var tLevel = 0;
  var heat = 1;
  var slices = START_SLICES;
  var state = "run"; // run | delivered | done
  var deliveredTimer = 0;
  var particles = [];
  var floaters = [];
  var shake = 0;
  var startWall = performance.now();
  var finalMs = 0;
  var completionPosted = false;
  var puddleCooldown = 0;

  /* ------------------------------------------------------------ level design */

  function addConeGate(items, rnd, y) {
    var gapW = 116;
    var gapCenter = 62 + rnd() * (ROAD_W - 124);
    var spacing = 34;
    for (var x = 18; x < ROAD_W - 10; x += spacing) {
      if (Math.abs(x - gapCenter) < gapW / 2) continue;
      items.push({ type: "cone", x: x, y: y + (rnd() - 0.5) * 22, r: 12 });
    }
  }

  function spawnRow(items, rnd, cfg, y) {
    var kind = cfg.pool[Math.floor(rnd() * cfg.pool.length) % cfg.pool.length];

    if (kind === "goose") {
      items.push({
        type: "goose",
        x: ROAD_HALF,
        y: y,
        r: 15,
        speed: 62 + rnd() * 58,
        phase: rnd() * 900,
      });
    } else if (kind === "cones") {
      addConeGate(items, rnd, y);
    } else if (kind === "sprinkler") {
      var left = rnd() < 0.5;
      items.push({
        type: "sprinkler",
        side: left ? -1 : 1,
        x: left ? -26 : ROAD_W + 26,
        y: y,
        reach: 190 + rnd() * 60,
        period: 2.1 + rnd() * 1.1,
        phase: rnd() * Math.PI * 2,
        r: 0,
      });
    } else if (kind === "roomba") {
      var range = 78 + rnd() * 46;
      var home = clamp(40 + rnd() * (ROAD_W - 80), range + 26, ROAD_W - range - 26);
      items.push({
        type: "roomba",
        x: home,
        home: home,
        range: range,
        y: y,
        r: 23,
        speed: 52 + rnd() * 34,
        phase: rnd() * 900,
      });
    } else {
      items.push({
        type: "puddle",
        x: 42 + rnd() * (ROAD_W - 84),
        y: y,
        rx: 30 + rnd() * 18,
        ry: 20 + rnd() * 12,
      });
    }

    if (rnd() < 0.22 && kind !== "puddle") {
      items.push({
        type: "puddle",
        x: 40 + rnd() * (ROAD_W - 80),
        y: y + 96 + rnd() * 70,
        rx: 26 + rnd() * 14,
        ry: 18 + rnd() * 9,
      });
    }
  }

  function buildDecor(cfg, rnd) {
    var decor = [];
    for (var y = -300; y < cfg.len + 500; y += 108) {
      for (var s = 0; s < 2; s++) {
        var side = s === 0 ? -1 : 1;
        var roll = rnd();
        if (roll < 0.2) continue;
        var kind =
          roll < 0.44 ? "tree" : roll < 0.62 ? "bush" : roll < 0.8 ? "house" : roll < 0.92 ? "lamp" : "sign";
        var off =
          kind === "house" ? 360 + rnd() * 200 : kind === "lamp" ? 232 : kind === "sign" ? 300 : 250 + rnd() * 260;
        decor.push({
          kind: kind,
          lateral: side * off,
          y: y + rnd() * 70,
          s: 0.82 + rnd() * 0.5,
          hue: Math.floor(rnd() * 5),
          flip: side,
        });
      }
    }
    decor.sort(function (a, b) {
      return a.y - b.y;
    });
    return decor;
  }

  function buildLevel(cfg) {
    var rnd = mulberry32(cfg.seed);
    var items = [];
    var y = 760;
    var end = cfg.len - 430;
    while (y < end) {
      spawnRow(items, rnd, cfg, y);
      if (rnd() < cfg.extras) {
        items.push({
          type: "pepper",
          x: 40 + rnd() * (ROAD_W - 80),
          y: y + 120 + rnd() * 90,
          r: 15,
          taken: false,
        });
      }
      y += cfg.gap[0] + rnd() * (cfg.gap[1] - cfg.gap[0]);
    }
    items.sort(function (a, b) {
      return a.y - b.y;
    });
    return { cfg: cfg, items: items, decor: buildDecor(cfg, rnd) };
  }

  function startLevel(i) {
    levelIndex = i;
    track = makeTrackShape(LEVELS[i].seed);
    level = buildLevel(LEVELS[i]);
    tLevel = 0;
    heat = 1;
    player.x = ROAD_HALF;
    player.y = 0;
    player.vx = 0;
    player.lean = 0;
    player.leanV = 0;
    player.spin = 0;
    player.spinAngle = 0;
    player.boost = 0;
    puddleCooldown = 0;
    particles.length = 0;
    targetX = null;
    elDelivery.textContent = "Delivery " + (i + 1) + "/" + LEVELS.length;
    updateCamera();
  }

  /* --------------------------------------------------------- hazard geometry */

  function hazardX(it) {
    if (it.type === "goose") {
      return triWave(it.phase + tLevel * it.speed, 22, ROAD_W - 22);
    }
    if (it.type === "roomba") {
      return it.home + Math.sin(it.phase + tLevel * (it.speed / 40)) * it.range;
    }
    return it.x;
  }

  function gooseDir(it) {
    var a = triWave(it.phase + tLevel * it.speed, 22, ROAD_W - 22);
    var b = triWave(it.phase + (tLevel + 0.05) * it.speed, 22, ROAD_W - 22);
    return b >= a ? 1 : -1;
  }

  function sprinklerAngle(it) {
    return Math.sin(tLevel * ((Math.PI * 2) / it.period) + it.phase) * 0.72;
  }

  /* -------------------------------------------------------------- collisions */

  function spinOut(text) {
    if (player.spin > 0) return;
    player.spin = SPIN_TIME;
    player.spinAngle = 0;
    heat = 1;
    shake = Math.max(shake, 14);
    if (slices > 1) {
      slices--;
      elSliceCount.textContent = String(slices);
      throwSlice();
      sfxBlop();
    }
    sfxThud();
    addFloater(text, "#ffe27a");
    if (navigator.vibrate) navigator.vibrate(35);
  }

  function slip(text) {
    if (player.spin > 0) return;
    player.spin = SLIP_TIME;
    player.spinAngle = 0;
    heat = 1;
    shake = Math.max(shake, 8);
    sfxSplash();
    addFloater(text, "#a8e6ff");
    for (var i = 0; i < 16; i++) {
      particles.push({
        kind: "drop",
        x: player.x,
        h: 14 + Math.random() * 20,
        y: player.y,
        vx: (Math.random() - 0.5) * 220,
        vh: 60 + Math.random() * 90,
        vy: (Math.random() - 0.5) * 160,
        life: 0.55,
        max: 0.55,
        size: 2 + Math.random() * 3,
      });
    }
    if (navigator.vibrate) navigator.vibrate(18);
  }

  function throwSlice() {
    particles.push({
      kind: "slice",
      x: player.x,
      h: 44,
      y: player.y + 6,
      vx: (Math.random() < 0.5 ? -1 : 1) * (150 + Math.random() * 140),
      vh: 120 + Math.random() * 60,
      vy: 60 + Math.random() * 120,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 16,
      life: 1.5,
      max: 1.5,
    });
    for (var i = 0; i < 10; i++) {
      particles.push({
        kind: "cheese",
        x: player.x,
        h: 40,
        y: player.y + 6,
        vx: (Math.random() - 0.5) * 200,
        vh: 40 + Math.random() * 120,
        vy: (Math.random() - 0.5) * 160,
        life: 0.7,
        max: 0.7,
        size: 2 + Math.random() * 3,
      });
    }
  }

  function addFloater(text, color) {
    floaters.push({ text: text, life: 1, max: 1, color: color || "#fff", off: 0 });
  }

  function checkCollisions(dt) {
    if (puddleCooldown > 0) puddleCooldown -= dt;
    var items = level.items;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var dy = it.y - player.y;
      if (dy > 220) break;
      if (dy < -160) continue;

      if (it.type === "sprinkler") {
        var nx = it.side < 0 ? player.x - it.x : it.x - player.x;
        if (nx <= 0) continue;
        var d = Math.sqrt(nx * nx + dy * dy);
        if (d > it.reach || d < 6) continue;
        if (Math.abs(Math.atan2(dy, nx) - sprinklerAngle(it)) < 0.24) slip("SPLASH!");
        continue;
      }

      if (it.type === "puddle") {
        if (
          puddleCooldown <= 0 &&
          Math.abs(player.x - it.x) < it.rx + 8 &&
          Math.abs(dy) < it.ry + 8
        ) {
          puddleCooldown = 0.7;
          heat = Math.max(1, heat - 0.28);
          shake = Math.max(shake, 4);
          addFloater("SOGGY!", "#bfe9ff");
          sfxSplash();
          for (var p = 0; p < 10; p++) {
            particles.push({
              kind: "drop",
              x: player.x,
              h: 6,
              y: player.y,
              vx: (Math.random() - 0.5) * 160,
              vh: 70 + Math.random() * 80,
              vy: (Math.random() - 0.5) * 90,
              life: 0.45,
              max: 0.45,
              size: 2 + Math.random() * 2,
            });
          }
        }
        continue;
      }

      if (it.type === "pepper") {
        if (it.taken) continue;
        if (Math.abs(player.x - it.x) < it.r + PLAYER_R && Math.abs(dy) < it.r + PLAYER_R) {
          it.taken = true;
          heat = MAX_HEAT;
          player.boost = BOOST_TIME;
          addFloater("SPICY!", "#ff8a5c");
          sfxChomp();
        }
        continue;
      }

      var hx = hazardX(it);
      var rr = it.r + PLAYER_R * 0.82;
      var ddx = player.x - hx;
      if (ddx * ddx + dy * dy < rr * rr) {
        if (it.type === "goose") {
          sfxHonk();
          spinOut("HONK!");
          it.phase += 40;
        } else if (it.type === "roomba") {
          spinOut("BZZT!");
        } else {
          spinOut("OOPS!");
        }
      }
    }
  }

  /* ------------------------------------------------------------------- input */

  var keyLeft = false;
  var keyRight = false;
  var targetX = null;
  var pointerActive = false;

  window.addEventListener("keydown", function (e) {
    var k = e.key;
    if (k === "ArrowLeft" || k === "a" || k === "A") {
      keyLeft = true;
      targetX = null;
      e.preventDefault();
    } else if (k === "ArrowRight" || k === "d" || k === "D") {
      keyRight = true;
      targetX = null;
      e.preventDefault();
    }
  });

  window.addEventListener("keyup", function (e) {
    var k = e.key;
    if (k === "ArrowLeft" || k === "a" || k === "A") keyLeft = false;
    else if (k === "ArrowRight" || k === "d" || k === "D") keyRight = false;
  });

  function pointerToLane(e) {
    var rect = canvas.getBoundingClientRect();
    var frac = (e.clientX - rect.left) / Math.max(1, rect.width);
    return clamp(frac, 0, 1) * ROAD_W;
  }

  canvas.addEventListener("pointerdown", function (e) {
    pointerActive = true;
    targetX = pointerToLane(e);
    if (canvas.setPointerCapture) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (err) {}
    }
    e.preventDefault();
  });

  canvas.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch" && !pointerActive) return;
    targetX = pointerToLane(e);
  });

  window.addEventListener("pointerup", function () {
    pointerActive = false;
  });
  window.addEventListener("pointercancel", function () {
    pointerActive = false;
  });

  /* ------------------------------------------------------------------ update */

  function update(dt) {
    if (shake > 0) shake = Math.max(0, shake - dt * 30);

    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.h += (p.vh || 0) * dt;
      p.vh = (p.vh || 0) - 320 * dt;
      if (p.h < 2) {
        p.h = 2;
        p.vh = -(p.vh || 0) * 0.32;
        p.vx *= 0.6;
        p.vy *= 0.6;
      }
      p.vx *= 1 - 1.4 * dt;
      p.vy *= 1 - 1.4 * dt;
      if (p.kind === "slice") p.rot += p.vr * dt;
    }

    for (var f = floaters.length - 1; f >= 0; f--) {
      floaters[f].life -= dt;
      floaters[f].off += 46 * dt;
      if (floaters[f].life <= 0) floaters.splice(f, 1);
    }

    if (state === "delivered") {
      deliveredTimer -= dt;
      if (deliveredTimer <= 0) {
        if (levelIndex + 1 >= LEVELS.length) {
          finish();
        } else {
          startLevel(levelIndex + 1);
          state = "run";
          showFlash(LEVELS[levelIndex].name + "!");
        }
      }
      return;
    }

    if (state !== "run") return;

    tLevel += dt;

    // --- steering -----------------------------------------------------------
    var desiredVx = 0;
    if (player.spin <= 0) {
      if (keyLeft && !keyRight) desiredVx = -MAX_VX;
      else if (keyRight && !keyLeft) desiredVx = MAX_VX;
      else if (targetX !== null) desiredVx = clamp((targetX - player.x) * 7, -MAX_VX, MAX_VX);
    }
    var dv = desiredVx - player.vx;
    var maxDv = VX_ACCEL * dt;
    player.vx += clamp(dv, -maxDv, maxDv);

    // --- heat & forward motion ----------------------------------------------
    if (player.spin > 0) {
      player.spin -= dt;
      player.spinAngle += 15 * dt;
      player.vx *= 1 - 4 * dt;
    } else {
      heat = Math.min(MAX_HEAT, heat + HEAT_GAIN * dt);
      player.spinAngle *= 1 - 9 * dt;
    }

    if (player.boost > 0) player.boost -= dt;

    var speed = player.spin > 0 ? 42 : BASE_SPEED * heat + (player.boost > 0 ? BOOST_SPEED : 0);
    var curvature = trackXd(player.y);
    player.x += player.vx * dt - curvature * speed * CURVE_PULL * dt;
    player.y += speed * dt;
    updateEngine(clamp((speed - 120) / 420, 0, 1));

    if (player.x < 16) {
      player.x = 16;
      player.vx = Math.max(0, player.vx);
      heat = Math.max(1, heat - 0.8 * dt);
    } else if (player.x > ROAD_W - 16) {
      player.x = ROAD_W - 16;
      player.vx = Math.min(0, player.vx);
      heat = Math.max(1, heat - 0.8 * dt);
    }

    // --- wobbling pizza stack -----------------------------------------------
    var targetLean =
      clamp(-player.vx / MAX_VX, -1, 1) * 0.55 + clamp(curvature * 0.7, -0.5, 0.5) + player.spinAngle * 0.1;
    player.leanV += (targetLean - player.lean) * 46 * dt;
    player.leanV *= 1 - 7.5 * dt;
    player.lean += player.leanV * dt;

    // --- exhaust / heat trail ------------------------------------------------
    if (heat > 1.28 && Math.random() < dt * 30) {
      particles.push({
        kind: "spark",
        x: player.x + (Math.random() - 0.5) * 16,
        h: 12,
        y: player.y - 24,
        vx: (Math.random() - 0.5) * 40,
        vh: 30 + Math.random() * 50,
        vy: -70 - Math.random() * 60,
        life: 0.45,
        max: 0.45,
        size: 2 + Math.random() * 3,
      });
    }

    checkCollisions(dt);
    updateCamera();

    if (player.y >= level.cfg.len) {
      state = "delivered";
      deliveredTimer = DELIVERED_TIME;
      heat = 1;
      showFlash(levelIndex + 1 >= LEVELS.length ? "LAST ONE DELIVERED!" : "DELIVERED!");
      sfxDing();
    }
  }

  /* ------------------------------------------------------- background layers */

  var skyGrad = null;
  var clouds = [];
  var skyline = [];

  function buildSky() {
    skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + H * 0.06);
    for (var i = 0; i < SKY.length; i++) skyGrad.addColorStop(SKY[i][0], SKY[i][1]);

    var r = mulberry32(4242);
    clouds = [];
    for (var c = 0; c < 9; c++) {
      var puffs = [];
      var n = 3 + Math.floor(r() * 3);
      for (var p = 0; p < n; p++) {
        puffs.push({
          dx: (n === 1 ? 0 : p / (n - 1) - 0.5) * 1.9 + (r() - 0.5) * 0.35,
          dy: (r() - 0.5) * 0.4,
          rr: 0.5 + r() * 0.6,
        });
      }
      clouds.push({
        x: r(),
        y: 0.08 + r() * 0.3,
        s: 0.045 + r() * 0.05,
        a: 0.1 + r() * 0.16,
        puffs: puffs,
      });
    }
    skyline = [];
    var x = -0.2;
    while (x < 1.4) {
      var w = 0.03 + r() * 0.07;
      skyline.push({ x: x, w: w, h: 0.04 + r() * 0.12, lit: r() < 0.55 });
      x += w + r() * 0.02;
    }
  }

  function drawSky() {
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, horizonY + H * 0.06);

    var par = -camX * 0.045;

    // sun
    var sunX = W * 0.5 + par * 0.5;
    var sunY = horizonY - H * 0.055;
    var glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, H * 0.34);
    glow.addColorStop(0, "rgba(255,225,160,0.95)");
    glow.addColorStop(0.25, "rgba(255,170,90,0.45)");
    glow.addColorStop(1, "rgba(255,120,60,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, horizonY + H * 0.08);
    ctx.fillStyle = "#ffe9b0";
    ellipse(ctx, sunX, sunY, H * 0.052, H * 0.052);
    ctx.fill();

    // clouds — soft, back-lit wisps rather than hard blobs
    for (var i = 0; i < clouds.length; i++) {
      var c = clouds[i];
      var cxp = ((c.x + par * 0.0006) % 1.4) * W - W * 0.2;
      var cyp = c.y * horizonY;
      var R = c.s * W;
      for (var q = 0; q < c.puffs.length; q++) {
        var pf = c.puffs[q];
        var px = cxp + pf.dx * R * 1.5;
        var py = cyp + pf.dy * R;
        var pr = pf.rr * R;
        var pg = ctx.createRadialGradient(px, py - pr * 0.3, pr * 0.08, px, py, pr);
        pg.addColorStop(0, "rgba(255,238,212," + c.a + ")");
        pg.addColorStop(0.5, "rgba(255,205,168," + c.a * 0.5 + ")");
        pg.addColorStop(1, "rgba(255,170,140,0)");
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // distant skyline
    ctx.fillStyle = "rgba(46,30,58,0.85)";
    for (var b = 0; b < skyline.length; b++) {
      var s = skyline[b];
      var bx = (s.x * W + par * 0.35) % (W * 1.6);
      if (bx < -W * 0.3) bx += W * 1.6;
      var bh = s.h * H;
      ctx.fillRect(bx - W * 0.3, horizonY - bh, s.w * W, bh + 4);
      if (s.lit) {
        ctx.fillStyle = "rgba(255,200,120,0.28)";
        for (var wy = horizonY - bh + 6; wy < horizonY - 6; wy += 9) {
          for (var wx = bx - W * 0.3 + 4; wx < bx - W * 0.3 + s.w * W - 4; wx += 8) {
            if ((wx + wy) % 3 < 1) ctx.fillRect(wx, wy, 3, 4);
          }
        }
        ctx.fillStyle = "rgba(46,30,58,0.85)";
      }
    }

    // haze at the horizon
    var haze = ctx.createLinearGradient(0, horizonY - H * 0.09, 0, horizonY + H * 0.02);
    haze.addColorStop(0, "rgba(" + FOG_RGB + ",0)");
    haze.addColorStop(1, "rgba(" + FOG_RGB + ",0.85)");
    ctx.fillStyle = haze;
    ctx.fillRect(0, horizonY - H * 0.09, W, H * 0.11);
  }

  /* ------------------------------------------------------------- road render */

  var clipOf = {}; // absolute segment index -> clip Y

  function quad(x1, w1, y1, x2, w2, y2, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1 - w1, y1);
    ctx.lineTo(x1 + w1, y1);
    ctx.lineTo(x2 + w2, y2);
    ctx.lineTo(x2 - w2, y2);
    ctx.closePath();
    ctx.fill();
  }

  function drawRoad() {
    clipOf = {};
    var baseSeg = Math.floor(camZ / SEG_LEN);
    var maxY = H;

    var prev = null;
    for (var n = 0; n < DRAW_DIST; n++) {
      var idx = baseSeg + n;
      var z1 = idx * SEG_LEN;
      var z2 = z1 + SEG_LEN;

      // Segments that straddle the near plane project to absurd sizes; skip them.
      if (z2 <= camZ + 14) {
        prev = null;
        continue;
      }

      var a = prev;
      if (!a) {
        var pa = project(0, 0, z1);
        if (!pa.vis) {
          prev = null;
          continue;
        }
        a = { x: pa.x, y: pa.y, s: pa.s };
      }
      var pb = project(0, 0, z2);
      if (!pb.vis) break;
      var b = { x: pb.x, y: pb.y, s: pb.s };
      prev = b;

      clipOf[idx] = maxY;
      if (b.y >= maxY || a.y < horizonY - 4) continue;

      var w1 = a.s * ROAD_HALF;
      var w2 = b.s * ROAD_HALF;
      var band = Math.floor(idx / 3) % 2 === 0;

      // grass
      ctx.fillStyle = band ? GRASS_A : GRASS_B;
      ctx.fillRect(0, b.y, W, a.y - b.y + 1);

      // gravel shoulder
      quad(a.x, w1 * 1.5, a.y, b.x, w2 * 1.5, b.y, band ? SHOULDER_A : SHOULDER_B);
      // rumble strip
      quad(a.x, w1 * 1.16, a.y, b.x, w2 * 1.16, b.y, band ? RUMBLE_A : RUMBLE_B);
      // asphalt
      quad(a.x, w1, a.y, b.x, w2, b.y, band ? ROAD_A : ROAD_B);

      // lane dashes
      if (band) {
        var lw1 = w1 * 0.016;
        var lw2 = w2 * 0.016;
        ctx.fillStyle = LANE;
        [-0.335, 0.335].forEach(function (o) {
          ctx.beginPath();
          ctx.moveTo(a.x + o * w1 * 2 - lw1, a.y);
          ctx.lineTo(a.x + o * w1 * 2 + lw1, a.y);
          ctx.lineTo(b.x + o * w2 * 2 + lw2, b.y);
          ctx.lineTo(b.x + o * w2 * 2 - lw2, b.y);
          ctx.closePath();
          ctx.fill();
        });
      }

      maxY = b.y;
    }
  }

  function clipFor(z) {
    var idx = Math.floor(z / SEG_LEN);
    var c = clipOf[idx];
    return c === undefined ? H : c;
  }

  /* ---------------------------------------------------------- sprite drawing */

  /* Every sprite draws in a local space where (0,0) is the point where it
     touches the road, +x is right and -y is up, measured in world units. */
  function billboard(lateral, z, drawFn, height) {
    var p = project(lateral, height || 0, z);
    if (!p.vis) return;
    if (p.y > H + 200 || p.y < horizonY - 300) return;
    var clip = clipFor(z);
    if (p.y - 2 > clip) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, Math.min(H, clip + 2));
    ctx.clip();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    drawFn();
    ctx.restore();
  }

  function groundShadow(rx, ry) {
    ctx.fillStyle = "rgba(24,12,30,0.32)";
    ellipse(ctx, 0, 0, rx, ry);
    ctx.fill();
  }

  function drawGoose(it) {
    var x = hazardX(it);
    var dir = gooseDir(it);
    var flap = Math.sin(tLevel * 14 + it.phase) * 3;
    var step = Math.sin(tLevel * 16 + it.phase) * 3;
    billboard(x - ROAD_HALF, it.y, function () {
      groundShadow(17, 5);
      ctx.scale(dir, 1);
      // legs
      ctx.strokeStyle = "#f0951c";
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-3, -12);
      ctx.lineTo(-3 + step * 0.3, -1);
      ctx.moveTo(3, -12);
      ctx.lineTo(3 - step * 0.3, -1);
      ctx.stroke();
      // body
      var g = ctx.createLinearGradient(0, -34, 0, -8);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(1, "#d9d9d0");
      ctx.fillStyle = g;
      ellipse(ctx, 0, -20, 16, 12);
      ctx.fill();
      // tail
      ctx.fillStyle = "#cfcfc6";
      ctx.beginPath();
      ctx.moveTo(-13, -22);
      ctx.lineTo(-24, -26);
      ctx.lineTo(-13, -16);
      ctx.closePath();
      ctx.fill();
      // wing
      ctx.fillStyle = "#eaeae1";
      ellipse(ctx, -1, -21 + flap * 0.3, 10, 7);
      ctx.fill();
      ctx.strokeStyle = "#c3c3b8";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // neck
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(9, -24);
      ctx.quadraticCurveTo(17, -32, 16, -42);
      ctx.stroke();
      // head
      ctx.fillStyle = "#ffffff";
      ellipse(ctx, 17, -45, 6, 5.5);
      ctx.fill();
      // beak (open, mid-honk)
      ctx.fillStyle = "#ff9d20";
      ctx.beginPath();
      ctx.moveTo(21, -47);
      ctx.lineTo(32, -46);
      ctx.lineTo(21, -44);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(21, -44.5);
      ctx.lineTo(30, -41);
      ctx.lineTo(21, -42);
      ctx.closePath();
      ctx.fill();
      // furious eye
      ctx.fillStyle = "#fff";
      ellipse(ctx, 18.5, -47, 2.6, 2.6);
      ctx.fill();
      ctx.fillStyle = "#111";
      ellipse(ctx, 19.2, -47.2, 1.4, 1.6);
      ctx.fill();
      ctx.strokeStyle = "#111";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(15.5, -50.5);
      ctx.lineTo(21, -49);
      ctx.stroke();
    });
  }

  function drawRoomba(it) {
    var x = hazardX(it);
    var spin = tLevel * 3 + it.phase;
    var wob = Math.sin(tLevel * 6 + it.phase) * 1.6;
    billboard(x - ROAD_HALF, it.y, function () {
      groundShadow(25, 7);
      // chassis
      var g = ctx.createLinearGradient(0, -20, 0, 0);
      g.addColorStop(0, "#5a5a6b");
      g.addColorStop(1, "#2b2b34");
      ctx.fillStyle = g;
      ellipse(ctx, 0, -8, 24, 11);
      ctx.fill();
      ctx.fillStyle = "#3b3b46";
      ellipse(ctx, 0, -13, 24, 10);
      ctx.fill();
      ctx.fillStyle = "#4c4c5a";
      ellipse(ctx, 0, -14, 17, 7);
      ctx.fill();
      // spinning brush marks
      ctx.strokeStyle = "rgba(160,160,180,0.6)";
      ctx.lineWidth = 1.6;
      for (var i = 0; i < 5; i++) {
        var a = spin + (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 7, -14 + Math.sin(a) * 3);
        ctx.lineTo(Math.cos(a) * 16, -14 + Math.sin(a) * 6.5);
        ctx.stroke();
      }
      // googly eyes
      ctx.fillStyle = "#fff";
      ellipse(ctx, -7, -19, 5.2, 5.2);
      ctx.fill();
      ellipse(ctx, 7, -19, 5.2, 5.2);
      ctx.fill();
      ctx.fillStyle = "#111";
      ellipse(ctx, -7 + wob, -18.4, 2.3, 2.4);
      ctx.fill();
      ellipse(ctx, 7 + wob, -18.4, 2.3, 2.4);
      ctx.fill();
      // status light
      ctx.fillStyle = "#7dff9a";
      ellipse(ctx, 0, -11, 2.2, 1.4);
      ctx.fill();
    });
  }

  function drawCone(it) {
    billboard(it.x - ROAD_HALF, it.y, function () {
      groundShadow(14, 4);
      ctx.fillStyle = "#2e2e36";
      roundRect(ctx, -13, -5, 26, 5, 2);
      ctx.fill();
      var g = ctx.createLinearGradient(-11, 0, 11, 0);
      g.addColorStop(0, "#c0470b");
      g.addColorStop(0.45, "#ff7f22");
      g.addColorStop(1, "#d2530d");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.quadraticCurveTo(3, -20, 11, -3);
      ctx.lineTo(-11, -3);
      ctx.quadraticCurveTo(-3, -20, 0, -34);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.beginPath();
      ctx.moveTo(-6.4, -18);
      ctx.lineTo(6.4, -18);
      ctx.lineTo(7.7, -11);
      ctx.lineTo(-7.7, -11);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.beginPath();
      ctx.moveTo(-1.5, -33);
      ctx.lineTo(-5, -4);
      ctx.lineTo(-8, -4);
      ctx.closePath();
      ctx.fill();
    });
  }

  function drawPepper(it) {
    if (it.taken) return;
    var bob = Math.sin(tLevel * 5 + it.x) * 4;
    billboard(it.x - ROAD_HALF, it.y, function () {
      var glow = ctx.createRadialGradient(0, -26, 2, 0, -26, 24);
      glow.addColorStop(0, "rgba(255,200,90,0.55)");
      glow.addColorStop(1, "rgba(255,140,50,0)");
      ctx.fillStyle = glow;
      ellipse(ctx, 0, -26, 24, 24);
      ctx.fill();
      ctx.fillStyle = "rgba(24,12,30,0.25)";
      ellipse(ctx, 0, 0, 9, 3);
      ctx.fill();
      var g = ctx.createLinearGradient(-6, -34, 6, -16);
      g.addColorStop(0, "#ff5b3d");
      g.addColorStop(1, "#c21f18");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-2, -36);
      ctx.quadraticCurveTo(10, -30, 5, -16);
      ctx.quadraticCurveTo(0, -12, -5, -19);
      ctx.quadraticCurveTo(-9, -29, -2, -36);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      ellipse(ctx, -2, -29, 1.6, 4);
      ctx.fill();
      ctx.strokeStyle = "#3fae55";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-2, -36);
      ctx.lineTo(3, -43);
      ctx.stroke();
    }, bob);
  }

  function drawPuddle(it) {
    var p = project(it.x - ROAD_HALF, 0, it.y);
    if (!p.vis || p.y > H + 80 || p.y < horizonY) return;
    if (p.y > clipFor(it.y) + 2) return;
    ctx.save();
    ctx.translate(p.x, p.y);
    var g = ctx.createRadialGradient(0, 0, 1, 0, 0, it.rx * p.s);
    g.addColorStop(0, "rgba(150,215,245,0.75)");
    g.addColorStop(0.7, "rgba(70,135,190,0.6)");
    g.addColorStop(1, "rgba(50,100,150,0.15)");
    ctx.fillStyle = g;
    ellipse(ctx, 0, 0, it.rx * p.s, it.ry * p.s * 0.42);
    ctx.fill();
    ctx.fillStyle = "rgba(255,220,180,0.35)";
    ellipse(ctx, -it.rx * p.s * 0.25, -it.ry * p.s * 0.1, it.rx * p.s * 0.25, it.ry * p.s * 0.09);
    ctx.fill();
    ctx.restore();
  }

  function drawSprinkler(it) {
    var ang = sprinklerAngle(it);
    var dirX = it.side < 0 ? 1 : -1;

    billboard(it.x - ROAD_HALF, it.y, function () {
      groundShadow(10, 3);
      ctx.fillStyle = "#2c5c36";
      roundRect(ctx, -6, -14, 12, 14, 3);
      ctx.fill();
      ctx.fillStyle = "#43804d";
      roundRect(ctx, -4.5, -20, 9, 8, 3);
      ctx.fill();
    });

    // water arc: each droplet is its own billboard so it reads in 3D
    for (var d = 14; d < it.reach; d += 6) {
      var t = d / it.reach;
      var lx = it.x - ROAD_HALF + dirX * Math.cos(ang) * d;
      var lz = it.y + Math.sin(ang) * d;
      var hgt = 24 + Math.sin(t * Math.PI) * 40;
      var rad = 1.5 + (1 - t) * 1.2;
      var alpha = 0.6 - t * 0.28;
      (function (lx, lz, hgt, rad, alpha) {
        billboard(
          lx,
          lz,
          function () {
            ctx.fillStyle = "rgba(178,226,255," + alpha + ")";
            ellipse(ctx, 0, 0, rad, rad * 1.5);
            ctx.fill();
          },
          hgt
        );
      })(lx, lz, hgt, rad, alpha);
    }
  }

  function drawDecor(d) {
    billboard(d.lateral, d.y, function () {
      ctx.scale(d.s, d.s);
      if (d.kind === "tree") {
        groundShadow(30, 8);
        ctx.fillStyle = "#54381f";
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.lineTo(-3.5, -46);
        ctx.lineTo(3.5, -46);
        ctx.lineTo(6, 0);
        ctx.closePath();
        ctx.fill();
        var greens = ["#1f6b34", "#24793c", "#1b5f2f", "#2a8544", "#215f33"];
        var lit = ["#3e9e57", "#46ac60", "#37904f", "#4fb96b", "#3a8f52"];
        ctx.fillStyle = greens[d.hue];
        ellipse(ctx, 0, -62, 34, 30);
        ctx.fill();
        ellipse(ctx, -22, -48, 20, 17);
        ctx.fill();
        ellipse(ctx, 22, -50, 22, 18);
        ctx.fill();
        ctx.fillStyle = lit[d.hue];
        ellipse(ctx, 10, -74, 20, 15);
        ctx.fill();
        ellipse(ctx, -14, -66, 14, 11);
        ctx.fill();
      } else if (d.kind === "bush") {
        groundShadow(20, 6);
        ctx.fillStyle = "#1e6634";
        ellipse(ctx, -11, -9, 14, 12);
        ctx.fill();
        ellipse(ctx, 11, -8, 15, 13);
        ctx.fill();
        ellipse(ctx, 0, -16, 16, 14);
        ctx.fill();
        ctx.fillStyle = "#2f8a48";
        ellipse(ctx, 3, -21, 10, 8);
        ctx.fill();
      } else if (d.kind === "house") {
        groundShadow(90, 16);
        var walls = ["#e9d3ac", "#dcb79c", "#c9d3e2", "#e9c2c2", "#d6cbe2"];
        var shade = ["#c9b28c", "#bd977e", "#a9b3c2", "#c9a2a2", "#b6abc2"];
        ctx.fillStyle = shade[d.hue];
        ctx.fillRect(-78, -86, 156, 86);
        ctx.fillStyle = walls[d.hue];
        ctx.fillRect(-78, -86, 120, 86);
        // roof
        ctx.fillStyle = "#8f3f33";
        ctx.beginPath();
        ctx.moveTo(-92, -86);
        ctx.lineTo(0, -140);
        ctx.lineTo(92, -86);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#a94c3c";
        ctx.beginPath();
        ctx.moveTo(-92, -86);
        ctx.lineTo(0, -140);
        ctx.lineTo(10, -86);
        ctx.closePath();
        ctx.fill();
        // warm windows
        ctx.fillStyle = "#ffcf7a";
        ctx.fillRect(-58, -66, 30, 26);
        ctx.fillRect(18, -66, 30, 26);
        ctx.fillStyle = "rgba(255,207,122,0.28)";
        ctx.fillRect(-64, -72, 42, 38);
        ctx.fillRect(12, -72, 42, 38);
        ctx.fillStyle = "#5c3a26";
        ctx.fillRect(-16, -40, 32, 40);
      } else if (d.kind === "lamp") {
        groundShadow(10, 4);
        ctx.fillStyle = "#3a3a44";
        ctx.fillRect(-3, -120, 6, 120);
        var arm = d.flip < 0 ? 1 : -1;
        ctx.strokeStyle = "#3a3a44";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(0, -120);
        ctx.quadraticCurveTo(arm * 18, -132, arm * 30, -126);
        ctx.stroke();
        var lg = ctx.createRadialGradient(arm * 30, -124, 1, arm * 30, -124, 44);
        lg.addColorStop(0, "rgba(255,214,140,0.85)");
        lg.addColorStop(1, "rgba(255,180,90,0)");
        ctx.fillStyle = lg;
        ellipse(ctx, arm * 30, -124, 44, 44);
        ctx.fill();
        ctx.fillStyle = "#ffe4ad";
        ellipse(ctx, arm * 30, -124, 7, 4.5);
        ctx.fill();
      } else {
        // roadside pizza sign
        groundShadow(16, 5);
        ctx.fillStyle = "#3a3a44";
        ctx.fillRect(-4, -60, 8, 60);
        ctx.fillStyle = "#1f1a2b";
        roundRect(ctx, -40, -110, 80, 52, 6);
        ctx.fill();
        ctx.fillStyle = "#ffb43c";
        roundRect(ctx, -36, -106, 72, 44, 5);
        ctx.fill();
        ctx.fillStyle = "#c9342a";
        ellipse(ctx, 0, -84, 20, 14);
        ctx.fill();
        ctx.fillStyle = "#ffe08a";
        ellipse(ctx, 0, -84, 15, 10);
        ctx.fill();
        ctx.fillStyle = "#c9342a";
        ellipse(ctx, -5, -86, 2.6, 2);
        ctx.fill();
        ellipse(ctx, 5, -82, 2.4, 1.9);
        ctx.fill();
      }
    });
  }

  function drawFinish() {
    var fy = level.cfg.len;
    if (fy - player.y > DRAW_DIST * SEG_LEN * 0.7) return;

    // checkered strip painted on the road
    for (var i = 0; i < 10; i++) {
      var lat = -ROAD_HALF + (i + 0.5) * (ROAD_W / 10);
      var p1 = project(lat, 0, fy);
      var p2 = project(lat, 0, fy + 26);
      if (!p1.vis || !p2.vis) continue;
      var wq = (ROAD_W / 10) * 0.5;
      ctx.fillStyle = i % 2 === 0 ? "#f2f2ee" : "#20202a";
      ctx.beginPath();
      ctx.moveTo(p1.x - wq * p1.s, p1.y);
      ctx.lineTo(p1.x + wq * p1.s, p1.y);
      ctx.lineTo(p2.x + wq * p2.s, p2.y);
      ctx.lineTo(p2.x - wq * p2.s, p2.y);
      ctx.closePath();
      ctx.fill();
    }

    // banner arch
    var l = project(-ROAD_HALF - 20, 0, fy + 12);
    var r = project(ROAD_HALF + 20, 0, fy + 12);
    var top = project(0, 150, fy + 12);
    if (l.vis && r.vis && top.vis) {
      var lx = l.x;
      var rx = r.x;
      var ty = top.y;
      var by = l.y;
      ctx.fillStyle = "#3a3a48";
      ctx.fillRect(lx - 5 * l.s, ty, 10 * l.s, by - ty);
      ctx.fillRect(rx - 5 * r.s, ty, 10 * r.s, by - ty);
      var bh = 46 * top.s;
      var g = ctx.createLinearGradient(0, ty, 0, ty + bh);
      g.addColorStop(0, "#e8452f");
      g.addColorStop(1, "#b52a1c");
      ctx.fillStyle = g;
      ctx.fillRect(lx, ty, rx - lx, bh);
      ctx.fillStyle = "#ffd76a";
      ctx.font = "bold " + Math.max(8, Math.floor(bh * 0.5)) + "px 'Press Start 2P', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("DELIVERY", (lx + rx) / 2, ty + bh * 0.55);
    }

    // customer's house just past the line
    billboard(0, fy + 210, function () {
      groundShadow(120, 20);
      ctx.fillStyle = "#c9ac83";
      ctx.fillRect(-96, -108, 192, 108);
      ctx.fillStyle = "#e9d3ac";
      ctx.fillRect(-96, -108, 150, 108);
      ctx.fillStyle = "#8f3f33";
      ctx.beginPath();
      ctx.moveTo(-114, -108);
      ctx.lineTo(0, -170);
      ctx.lineTo(114, -108);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffcf7a";
      ctx.fillRect(-70, -86, 36, 30);
      ctx.fillRect(34, -86, 36, 30);
      ctx.fillStyle = "rgba(255,207,122,0.3)";
      ctx.fillRect(-78, -94, 52, 46);
      ctx.fillRect(26, -94, 52, 46);
      ctx.fillStyle = "#4a2f1e";
      ctx.fillRect(-20, -52, 40, 52);
      ctx.fillStyle = "rgba(255,214,140,0.55)";
      ctx.fillRect(-16, -48, 32, 48);
      // hungry customer, arms up
      ctx.fillStyle = "#2f2a44";
      ctx.fillRect(-9, -34, 18, 34);
      ctx.fillStyle = "#f3c9a0";
      ellipse(ctx, 0, -41, 8, 8.5);
      ctx.fill();
      ctx.strokeStyle = "#f3c9a0";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-8, -30);
      ctx.lineTo(-16, -44);
      ctx.moveTo(8, -30);
      ctx.lineTo(16, -44);
      ctx.stroke();
      ctx.fillStyle = "#111";
      ellipse(ctx, -3, -42, 1.4, 1.7);
      ctx.fill();
      ellipse(ctx, 3, -42, 1.4, 1.7);
      ctx.fill();
    });
  }

  function drawParticle(p) {
    billboard(
      p.x - ROAD_HALF,
      p.y,
      function () {
        var a = clamp(p.life / p.max, 0, 1);
        ctx.globalAlpha = a;
        if (p.kind === "slice") {
          ctx.rotate(p.rot);
          ctx.fillStyle = "#e8b06a";
          ctx.beginPath();
          ctx.moveTo(0, -11);
          ctx.lineTo(10, 8);
          ctx.lineTo(-10, 8);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#ffcf5c";
          ctx.beginPath();
          ctx.moveTo(0, -9);
          ctx.lineTo(8, 5);
          ctx.lineTo(-8, 5);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#d94f36";
          ellipse(ctx, 0, -1, 1.9, 1.7);
          ctx.fill();
          ellipse(ctx, 3.5, 2.5, 1.7, 1.5);
          ctx.fill();
        } else if (p.kind === "drop") {
          ctx.fillStyle = "#bfeaff";
          ellipse(ctx, 0, 0, p.size, p.size);
          ctx.fill();
        } else if (p.kind === "cheese") {
          ctx.fillStyle = "#ffd35c";
          ellipse(ctx, 0, 0, p.size, p.size);
          ctx.fill();
        } else {
          ctx.fillStyle = "#ff9a3c";
          ellipse(ctx, 0, 0, p.size, p.size);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      },
      p.h
    );
  }

  /* --------------------------------------------------------------- the rider */

  function drawPlayer() {
    var p = project((player.x - ROAD_HALF) * (1 - CAM_FOLLOW), 0, player.y);
    if (!p.vis) return;
    var s = p.s;
    var lean = player.lean;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(s, s);

    // heat aura
    if (heat > 1.18) {
      var g0 = (heat - 1.18) / (MAX_HEAT - 1.18);
      var ag = ctx.createRadialGradient(0, -30, 4, 0, -30, 74);
      ag.addColorStop(0, "rgba(255,150,60," + 0.4 * g0 + ")");
      ag.addColorStop(1, "rgba(255,110,40,0)");
      ctx.fillStyle = ag;
      ellipse(ctx, 0, -30, 74, 74);
      ctx.fill();
    }

    ctx.fillStyle = "rgba(24,12,30,0.4)";
    ellipse(ctx, 2, 0, 26, 8);
    ctx.fill();

    ctx.rotate(player.spinAngle);
    ctx.translate(lean * 5, 0);
    ctx.rotate(lean * 0.13);

    // ---- rear wheel + swingarm
    ctx.fillStyle = "#141419";
    roundRect(ctx, -10, -26, 20, 26, 7);
    ctx.fill();
    ctx.fillStyle = "#2e2e38";
    roundRect(ctx, -6, -21, 12, 13, 4);
    ctx.fill();
    ctx.fillStyle = "rgba(255,190,140,0.35)";
    roundRect(ctx, -6, -21, 12, 3, 1.5);
    ctx.fill();

    // ---- rear fender hugging the wheel
    ctx.fillStyle = "#b3200f";
    ctx.beginPath();
    ctx.moveTo(-13, -24);
    ctx.quadraticCurveTo(0, -38, 13, -24);
    ctx.quadraticCurveTo(0, -30, -13, -24);
    ctx.closePath();
    ctx.fill();

    // ---- exhaust
    ctx.fillStyle = "#3a3a44";
    roundRect(ctx, 12, -20, 12, 6, 3);
    ctx.fill();
    ctx.fillStyle = "rgba(226,226,238,0.16)";
    ellipse(ctx, 27, -17 + Math.sin(tLevel * 20) * 1.6, 6, 3.6);
    ctx.fill();

    // ---- scooter rear body: a tapered shell, not a slab
    var bg = ctx.createLinearGradient(-22, -54, 22, -18);
    bg.addColorStop(0, "#ff8163");
    bg.addColorStop(0.42, "#ef3b23");
    bg.addColorStop(1, "#8f1409");
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(-22, -20);
    ctx.quadraticCurveTo(-24, -46, -16, -52);
    ctx.lineTo(16, -52);
    ctx.quadraticCurveTo(24, -46, 22, -20);
    ctx.quadraticCurveTo(0, -14, -22, -20);
    ctx.closePath();
    ctx.fill();

    // rim light down the right flank (sun is behind us and low)
    ctx.fillStyle = "rgba(255,214,160,0.5)";
    ctx.beginPath();
    ctx.moveTo(16, -51);
    ctx.quadraticCurveTo(23, -45, 21.5, -21);
    ctx.lineTo(17.5, -22);
    ctx.quadraticCurveTo(19, -44, 13, -50);
    ctx.closePath();
    ctx.fill();

    // seat lip
    ctx.fillStyle = "#25202a";
    roundRect(ctx, -17, -55, 34, 6, 3);
    ctx.fill();

    // ---- tail light
    ctx.fillStyle = "#ff4232";
    roundRect(ctx, -8, -32, 16, 6, 3);
    ctx.fill();
    var tl = ctx.createRadialGradient(0, -29, 1, 0, -29, 17);
    tl.addColorStop(0, "rgba(255,110,80,0.55)");
    tl.addColorStop(1, "rgba(255,60,40,0)");
    ctx.fillStyle = tl;
    ellipse(ctx, 0, -29, 17, 9);
    ctx.fill();

    // ---- rider (seen from behind, slightly hunched)
    var jg = ctx.createLinearGradient(-18, -92, 18, -44);
    jg.addColorStop(0, "#4a8ee6");
    jg.addColorStop(0.45, "#255fb4");
    jg.addColorStop(1, "#123566");
    ctx.fillStyle = jg;
    ctx.beginPath();
    ctx.moveTo(-15, -44);
    ctx.quadraticCurveTo(-20, -76, -16, -86);
    ctx.quadraticCurveTo(0, -93, 16, -86);
    ctx.quadraticCurveTo(20, -76, 15, -44);
    ctx.quadraticCurveTo(0, -40, -15, -44);
    ctx.closePath();
    ctx.fill();
    // reflective strip across the shoulders
    ctx.fillStyle = "rgba(226,255,120,0.75)";
    roundRect(ctx, -15, -74, 30, 4, 2);
    ctx.fill();

    // arms angled out to the bars, with hands
    ctx.strokeStyle = "#255fb4";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-14, -80);
    ctx.quadraticCurveTo(-24, -78, -28, -84);
    ctx.moveTo(14, -80);
    ctx.quadraticCurveTo(24, -78, 28, -84);
    ctx.stroke();
    ctx.fillStyle = "#2b2b33";
    ellipse(ctx, -29, -85, 5, 4);
    ctx.fill();
    ellipse(ctx, 29, -85, 5, 4);
    ctx.fill();

    // handlebars + mirrors
    ctx.strokeStyle = "#20202a";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-31, -87);
    ctx.lineTo(31, -87);
    ctx.moveTo(-32, -87);
    ctx.lineTo(-34, -96);
    ctx.moveTo(32, -87);
    ctx.lineTo(34, -96);
    ctx.stroke();
    ctx.fillStyle = "#20202a";
    ellipse(ctx, -34, -98, 4.5, 5.5);
    ctx.fill();
    ellipse(ctx, 34, -98, 4.5, 5.5);
    ctx.fill();

    // ---- helmet
    var hg = ctx.createLinearGradient(-12, -116, 12, -90);
    hg.addColorStop(0, "#ffd977");
    hg.addColorStop(0.5, "#f5a91f");
    hg.addColorStop(1, "#b96b06");
    ctx.fillStyle = hg;
    ellipse(ctx, 0, -100, 16, 15.5);
    ctx.fill();
    ctx.fillStyle = "#1b1b22";
    ctx.beginPath();
    ctx.moveTo(-15.5, -95);
    ctx.quadraticCurveTo(0, -89, 15.5, -95);
    ctx.lineTo(15, -91);
    ctx.quadraticCurveTo(0, -85, -15, -91);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.4)";
    ellipse(ctx, -5.5, -107, 5.5, 3.6);
    ctx.fill();

    // ---- pizza tower on the rear rack, wobbling for its life
    ctx.save();
    ctx.translate(0, -36);
    ctx.rotate(lean * 0.42);
    // rack
    ctx.fillStyle = "#2a2a33";
    roundRect(ctx, -15, -5, 30, 5, 2);
    ctx.fill();
    for (var i = 0; i < slices; i++) {
      var yy = -5 - i * 7;
      var xx = lean * i * 2.2;
      var rot = lean * 0.05 * i;
      ctx.save();
      ctx.translate(xx, yy);
      ctx.rotate(rot);
      // front face
      ctx.fillStyle = i % 2 === 0 ? "#c9944d" : "#bb8642";
      roundRect(ctx, -13, -6, 26, 6.5, 1.5);
      ctx.fill();
      // lid: lighter, catches the sun
      ctx.fillStyle = i % 2 === 0 ? "#f2cd84" : "#e6bf74";
      ctx.beginPath();
      ctx.moveTo(-13, -6);
      ctx.lineTo(-10.5, -9);
      ctx.lineTo(10.5, -9);
      ctx.lineTo(13, -6);
      ctx.closePath();
      ctx.fill();
      // shadow under the lip
      ctx.fillStyle = "rgba(60,32,10,0.28)";
      ctx.fillRect(-13, -0.4, 26, 1.2);
      ctx.restore();
    }
    // steam off the top box
    ctx.globalAlpha = 0.26;
    ctx.fillStyle = "#fff";
    for (var sIdx = 0; sIdx < 3; sIdx++) {
      var sy = -12 - slices * 7 - ((tLevel * 26 + sIdx * 14) % 34);
      ctx.beginPath();
      ctx.arc(Math.sin(tLevel * 3 + sIdx) * 5, sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    ctx.restore();
  }

  /* --------------------------------------------------------- screen overlays */

  function drawFog() {
    var g = ctx.createLinearGradient(0, horizonY - 10, 0, horizonY + H * 0.3);
    g.addColorStop(0, "rgba(" + FOG_RGB + ",0.9)");
    g.addColorStop(0.35, "rgba(" + FOG_RGB + ",0.4)");
    g.addColorStop(1, "rgba(" + FOG_RGB + ",0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, horizonY - 12, W, H * 0.32);
  }

  function drawSpeedLines() {
    var g0 = (heat - 1.15) / (MAX_HEAT - 1.15);
    if (g0 <= 0) return;
    var n = Math.floor(10 + g0 * 14);
    ctx.save();
    ctx.strokeStyle = "rgba(255,225,190," + 0.16 * g0 + ")";
    ctx.lineWidth = 2;
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2 + tLevel * 2.2;
      var r0 = Math.min(W, H) * (0.42 + ((i * 37) % 17) / 60);
      var r1 = r0 + 60 + g0 * 90;
      ctx.beginPath();
      ctx.moveTo(W / 2 + Math.cos(a) * r0, H * 0.62 + Math.sin(a) * r0 * 0.7);
      ctx.lineTo(W / 2 + Math.cos(a) * r1, H * 0.62 + Math.sin(a) * r1 * 0.7);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawVignette() {
    var g = ctx.createRadialGradient(W / 2, H * 0.5, Math.min(W, H) * 0.32, W / 2, H * 0.5, Math.max(W, H) * 0.78);
    g.addColorStop(0, "rgba(20,10,26,0)");
    g.addColorStop(1, "rgba(20,10,26,0.55)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function drawFloaters() {
    if (!floaters.length) return;
    var p = project((player.x - ROAD_HALF) * (1 - CAM_FOLLOW), 120, player.y);
    if (!p.vis) return;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    var size = Math.max(11, Math.round(Math.min(W, H) * 0.032));
    ctx.font = "bold " + size + "px 'Press Start 2P', monospace";
    for (var i = 0; i < floaters.length; i++) {
      var f = floaters[i];
      var a = clamp(f.life / f.max, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillText(f.text, p.x + 3, p.y - f.off + 3);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, p.x, p.y - f.off);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  /* ------------------------------------------------------------------ render */

  function render() {
    ctx.save();
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }

    drawSky();
    drawRoad();

    var items = level.items;
    var decor = level.decor;
    var far = player.y + DRAW_DIST * SEG_LEN;
    var near = player.y - 120;
    var i;

    // road decals first (they lie flat on the asphalt)
    for (i = 0; i < items.length; i++) {
      if (items[i].y < near) continue;
      if (items[i].y > far) break;
      if (items[i].type === "puddle") drawPuddle(items[i]);
    }

    drawFinish();

    // billboards, painted far to near
    var lastDecor = decor.length - 1;
    for (i = lastDecor; i >= 0; i--) {
      if (decor[i].y > far || decor[i].y < near) continue;
      drawDecor(decor[i]);
    }

    for (i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      if (it.y > far || it.y < near) continue;
      if (it.type === "cone") drawCone(it);
      else if (it.type === "pepper") drawPepper(it);
      else if (it.type === "goose") drawGoose(it);
      else if (it.type === "roomba") drawRoomba(it);
      else if (it.type === "sprinkler") drawSprinkler(it);
    }

    for (i = particles.length - 1; i >= 0; i--) drawParticle(particles[i]);

    drawFog();
    drawPlayer();
    drawSpeedLines();
    drawVignette();
    drawFloaters();

    ctx.restore();
  }

  /* --------------------------------------------------------------- HUD / DOM */

  var elTimer = document.getElementById("timer");
  var elDelivery = document.getElementById("delivery");
  var elSliceCount = document.getElementById("slice-count");
  var elHeat = document.getElementById("heat");
  var elHeatFill = document.getElementById("heat-fill");
  var elHint = document.getElementById("hint");
  var elFlash = document.getElementById("flash");
  var elResult = document.getElementById("result");
  var elResultTime = document.getElementById("result-time");
  var elResultSub = document.getElementById("result-sub");

  var flashTimeout = null;
  function showFlash(text) {
    elFlash.textContent = text;
    elFlash.classList.remove("show");
    void elFlash.offsetWidth;
    elFlash.classList.add("show");
    if (flashTimeout) clearTimeout(flashTimeout);
    flashTimeout = setTimeout(function () {
      elFlash.classList.remove("show");
    }, 1000);
  }

  function formatTime(ms) {
    return (ms / 1000).toFixed(2) + "s";
  }

  function updateHud(elapsedMs) {
    elTimer.textContent = formatTime(elapsedMs);
    var pct = ((heat - 1) / (MAX_HEAT - 1)) * 100;
    elHeatFill.style.width = clamp(pct, 0, 100).toFixed(1) + "%";
    if (heat >= MAX_HEAT - 0.02) elHeat.classList.add("maxed");
    else elHeat.classList.remove("maxed");
  }

  setTimeout(function () {
    elHint.classList.add("gone");
  }, 3200);

  /* -------------------------------------------------------------- completion */

  function postCompletionToParent(timeMs) {
    if (completionPosted) return;
    completionPosted = true;
    if (window.parent && window.parent !== window) {
      try {
        window.parent.postMessage(
          { type: "feud_game_complete", game: GAME_SLUG, time_ms: timeMs, timeMs: timeMs },
          "*"
        );
      } catch (e) {}
    }
  }

  function finish() {
    if (state === "done") return;
    state = "done";
    finalMs = Math.max(1, Math.round(performance.now() - startWall));
    elTimer.textContent = formatTime(finalMs);
    elResultTime.textContent = formatTime(finalMs);
    elResultSub.textContent = slices + (slices === 1 ? " lonely slice survived" : " slices survived");
    elResult.classList.add("show");
    if (engineGain && actx) engineGain.gain.setTargetAtTime(0, actx.currentTime, 0.15);
    sfxFanfare();
    postCompletionToParent(finalMs);
  }

  /* --------------------------------------------------------------- game loop */

  var STEP = 1 / 120;
  var acc = 0;
  var lastTs = 0;

  function frame(ts) {
    if (!lastTs) lastTs = ts;
    var dt = (ts - lastTs) / 1000;
    lastTs = ts;
    if (dt > 0.25) dt = 0.25;

    acc += dt;
    var guard = 0;
    while (acc >= STEP && guard < 40) {
      update(STEP);
      acc -= STEP;
      guard++;
    }
    if (guard >= 40) acc = 0;

    render();
    if (state !== "done") updateHud(performance.now() - startWall);

    requestAnimationFrame(frame);
  }

  /* -------------------------------------------------------------------- boot */

  resize();
  startLevel(0);
  elSliceCount.textContent = String(slices);
  requestAnimationFrame(frame);
})();
