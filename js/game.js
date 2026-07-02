/* ============================================================
   VESPERTINE — The Lamplighter of Hollow Sound
   game.js — vanilla JS, canvas-first. No dependencies.
   Built by Claude Fable 5.
   ============================================================ */
(() => {
"use strict";

/* ---------------- constants & content ---------------- */

const TAU = Math.PI * 2;
const SAVE_KEY = "vespertine.keeper.v1";

const NIGHTS = [
  {
    num: "I", name: "The Shallow Drift",
    text: "The Sound is calm tonight, the way a held breath is calm.\nThe first wisps rise where the ferry went down in your grandmother's time.\nThey are not ghosts. They are what ghosts leave behind when they forget themselves.",
    brief: "GATHER 15 WISPS BEFORE DAWN\nTHE UNDERTOW IS SLOW, BUT IT DOES NOT SLEEP",
    quota: 15, duration: 75, undertows: 1, utSpeed: 42, wispRate: 1.35,
    result: "The beacon takes the light the way dry wood takes flame.\nSomewhere under the water, something exhales.",
    wallpaper: "assets/wallpapers/night-1-the-shallow-drift.png",
    wallCap: "NIGHT I — THE SHALLOW DRIFT"
  },
  {
    num: "II", name: "The Glass Meadows",
    text: "East of the breakwater the sea goes flat and mirror-still,\nand the drowned town's streetlamps flicker on beneath your hull.\nThe wisps here move in schools, like they remember being neighbors.",
    brief: "GATHER 22 WISPS BEFORE DAWN\nWISPS DRIFT IN SCHOOLS — CHAIN THEM FOR COMBO LIGHT\nTWO UNDERTOWS PROWL THE MEADOWS",
    quota: 22, duration: 85, undertows: 2, utSpeed: 48, wispRate: 1.15, schools: true,
    result: "Twenty-two small lights, each one a window in a town that no longer has windows.\nYou row home past your own reflection and it waves first.",
    wallpaper: "assets/wallpapers/night-2-the-glass-meadows.png",
    wallCap: "NIGHT II — THE GLASS MEADOWS"
  },
  {
    num: "III", name: "The Bell Graveyard",
    text: "Every buoy the coast has ever lost washes up here, still ringing.\nThe wisps hide among the bells and the Undertow has learned to hunt by sound.\nTonight it is faster than you. Tonight you will need the flare.",
    brief: "GATHER 28 WISPS BEFORE DAWN\nTHE UNDERTOW HUNTS FASTER — FLARE TO DRIVE IT BACK\nFLARE ALSO DRAWS DISTANT WISPS TO YOUR LANTERN",
    quota: 28, duration: 95, undertows: 2, utSpeed: 62, wispRate: 1.05,
    result: "The bells go quiet, one by one, as each wisp finds your lamp.\nQuiet is the sea's way of saying thank you. Or so you choose to believe.",
    wallpaper: "assets/wallpapers/night-3-the-bell-graveyard.png",
    wallCap: "NIGHT III — THE BELL GRAVEYARD"
  },
  {
    num: "IV", name: "The Long Dark",
    text: "No moon tonight. The Sound is a throat.\nYour lantern's circle is all the world there is,\nand the Undertow — there are three now — swims just outside the telling of it.",
    brief: "GATHER 34 WISPS BEFORE DAWN\nYOUR LANTERN'S REACH IS SHORTER — THE DARK EATS SIGHT\nTHREE UNDERTOWS. KEEP MOVING.",
    quota: 34, duration: 105, undertows: 3, utSpeed: 66, wispRate: 1.0, dark: true,
    result: "You lit a beacon in a night that did not want one.\nThe dark forgives you. It has forgiven lamplighters before.",
    wallpaper: "assets/wallpapers/night-4-the-long-dark.png",
    wallCap: "NIGHT IV — THE LONG DARK"
  },
  {
    num: "V", name: "The Mouth of the Sound",
    text: "The last wisps gather where the Sound opens to the ocean,\nwhere the water stops pretending to be tame.\nThe Undertow is waiting there — all of it, the whole hunger —\nbecause it knows what you know: whoever holds the last light holds the story.",
    brief: "GATHER 40 WISPS BEFORE DAWN\nTHE UNDERTOW COMES IN NUMBERS AND IN ANGER\nLIGHT THE FINAL BEACON. FINISH THE ARGUMENT.",
    quota: 40, duration: 120, undertows: 4, utSpeed: 72, wispRate: 0.95, finale: true,
    result: "Five beacons burn along the coast of Hollow Sound.\nThe tide still comes — it will always come — but now it comes to a lit shore.\nYou ship the oars. You are the Lamplighter. The argument is won,\nat least until the lights need lighting again.",
    wallpaper: "assets/wallpapers/night-5-the-mouth-of-the-sound.png",
    wallCap: "NIGHT V — THE MOUTH OF THE SOUND"
  }
];

const FAIL_TEXTS = [
  "Dawn found you short of lights. The Sound keeps what you could not carry.\nRow out again. The wisps are patient. The Undertow is not.",
  "The Undertow took the boat's luck and most of its lamp-oil.\nYou wade ashore. You dry off. You go back. That is the whole job."
];

const DAILY_EPOCH = Date.UTC(2026, 5, 1); // Tide No. 1 = 2026-06-01 UTC

/* ---------------- save state ---------------- */

function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && typeof s === "object") return Object.assign({ unlocked: [], bestNight: 0, daily: {}, sound: true }, s);
  } catch (e) {}
  return { unlocked: [], bestNight: 0, daily: {}, sound: true };
}
function commitSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
let save = loadSave();

/* ---------------- seeded RNG (daily tide) ---------------- */

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function tideNumber() {
  return Math.floor((Date.now() - DAILY_EPOCH) / 86400000) + 1;
}

/* ---------------- audio (tiny synth, no assets) ---------------- */

const AudioSys = {
  ctx: null,
  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  },
  tone(freq, dur, type, gain, glide) {
    if (!save.sound) return;
    this.ensure();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain || 0.08, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t); o.stop(t + dur + 0.05);
  },
  collect(combo) {
    const base = 523.25 * Math.pow(1.05946, Math.min(combo, 12));
    this.tone(base, 0.35, "sine", 0.06);
    this.tone(base * 2, 0.22, "sine", 0.02);
  },
  flare() { this.tone(180, 0.6, "sawtooth", 0.05, 90); this.tone(720, 0.4, "sine", 0.04, 1400); },
  hurt() { this.tone(140, 0.5, "square", 0.06, 60); },
  bell() { this.tone(392, 1.4, "sine", 0.05); this.tone(587, 1.2, "sine", 0.025); },
  dawnWin() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.9, "sine", 0.05), i * 180)); }
};

/* ---------------- DOM helpers ---------------- */

const $ = (id) => document.getElementById(id);
const screens = ["screen-title", "screen-intro", "screen-result", "screen-gallery", "screen-daily"];
function showScreen(id) {
  screens.forEach((s) => $(s).classList.toggle("hidden", s !== id));
  $("hud").classList.add("hidden");
  if (!id) { screens.forEach((s) => $(s).classList.add("hidden")); }
}
let toastTimer = null;
function toast(msg, ms) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.remove("hidden", "fade");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add("fade"), ms || 1800);
}
function roman(n) { return ["I", "II", "III", "IV", "V"][n] || String(n + 1); }

/* ---------------- canvas setup ---------------- */

const cv = $("sea");
const cx = cv.getContext("2d");
let W = 0, H = 0, DPR = 1;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = W * DPR; cv.height = H * DPR;
  cv.style.width = W + "px"; cv.style.height = H + "px";
  cx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
window.addEventListener("resize", resize);
resize();

/* ---------------- world state ---------------- */

const G = {
  mode: "idle",          // idle | play
  kind: "night",         // night | daily
  nightIdx: 0,
  rng: Math.random,
  t: 0, dawn: 0, duration: 75,
  quota: 0, count: 0, hearts: 3,
  combo: 0, comboT: 0, bestCombo: 0,
  flare: 0,              // 0..1 charge
  flareBurst: 0,         // active burst timer
  lanternR: 150,
  keeper: { x: 0, y: 0, vx: 0, vy: 0, bob: 0 },
  target: { x: 0, y: 0 },
  wisps: [], undertows: [], particles: [], stars: [], buoys: [],
  spawnT: 0, hurtT: 0, shake: 0,
  score: 0, taken: 0,    // wisps eaten by undertow
  over: false, won: false, endT: 0
};

function initStars() {
  G.stars = [];
  const n = 90;
  for (let i = 0; i < n; i++) {
    G.stars.push({ x: Math.random() * W, y: Math.random() * H * 0.45, r: Math.random() * 1.3 + 0.3, tw: Math.random() * TAU });
  }
}
initStars();

/* ---------------- entities ---------------- */

function spawnWisp(rng, x, y) {
  const m = 30;
  return {
    x: x !== undefined ? x : m + rng() * (W - m * 2),
    y: y !== undefined ? y : H * 0.3 + rng() * H * 0.6,
    vx: (rng() - 0.5) * 20, vy: (rng() - 0.5) * 12,
    r: 5 + rng() * 3, ph: rng() * TAU,
    hue: rng() < 0.82 ? "teal" : "amber",
    life: 24 + rng() * 14, pulled: 0
  };
}
function spawnSchool(rng) {
  const cxp = 60 + rng() * (W - 120), cyp = H * 0.35 + rng() * H * 0.5;
  const n = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    G.wisps.push(spawnWisp(rng, cxp + (rng() - 0.5) * 90, cyp + (rng() - 0.5) * 70));
  }
}
function spawnUndertow(rng, speed) {
  const side = Math.floor(rng() * 4);
  let x, y;
  if (side === 0) { x = -80; y = rng() * H; }
  else if (side === 1) { x = W + 80; y = rng() * H; }
  else if (side === 2) { x = rng() * W; y = -80; }
  else { x = rng() * W; y = H + 80; }
  return {
    x, y, vx: 0, vy: 0, speed,
    r: 34 + rng() * 14, ph: rng() * TAU,
    state: "prowl", repelT: 0, eatGlow: 0,
    tendrils: 5 + Math.floor(rng() * 3)
  };
}
function burst(x, y, color, n, spd) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, s = (0.3 + Math.random()) * (spd || 60);
    G.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.7, max: 1.2, r: 1 + Math.random() * 2.2, color });
  }
}

/* ---------------- game flow ---------------- */

function startNight(idx) {
  G.kind = "night"; G.nightIdx = idx;
  const N = NIGHTS[idx];
  beginRun(N, Math.random, N.duration, N.quota);
}
function startDaily() {
  G.kind = "daily";
  const tn = tideNumber();
  const rng = mulberry32(tn * 2654435761 >>> 0);
  const cfg = {
    quota: 0, duration: 90,
    undertows: 2 + Math.floor(rng() * 2),
    utSpeed: 52 + rng() * 22,
    wispRate: 0.85 + rng() * 0.4,
    schools: rng() < 0.5,
    dark: rng() < 0.3
  };
  beginRun(cfg, rng, cfg.duration, 0);
}
function beginRun(cfg, rng, duration, quota) {
  G.mode = "play"; G.over = false; G.won = false; G.endT = 0; G.quotaAt = 0;
  G.cfg = cfg; G.rng = rng;
  G.t = 0; G.dawn = 0; G.duration = duration;
  G.quota = quota; G.count = 0; G.hearts = 3;
  G.combo = 0; G.comboT = 0; G.bestCombo = 0;
  G.flare = 0.35; G.flareBurst = 0;
  G.lanternR = cfg.dark ? 115 : 165;
  G.keeper.x = W / 2; G.keeper.y = H * 0.62;
  G.target.x = W / 2; G.target.y = H * 0.62;
  G.wisps = []; G.undertows = []; G.particles = [];
  G.spawnT = 0; G.hurtT = 0; G.shake = 0; G.score = 0; G.taken = 0;
  for (let i = 0; i < 6; i++) G.wisps.push(spawnWisp(rng));
  for (let i = 0; i < cfg.undertows; i++) G.undertows.push(spawnUndertow(rng, cfg.utSpeed));
  showScreen(null);
  $("hud").classList.remove("hidden");
  $("hud-night").textContent = G.kind === "daily" ? "TIDE No. " + tideNumber() : "NIGHT " + NIGHTS[G.nightIdx].num;
  $("hud-quota").textContent = quota > 0 ? String(quota) : "∞";
  updateHUD();
  AudioSys.bell();
  toast(G.kind === "daily" ? "gather what you can" : "row out — gather the drowned lights", 2200);
}

function updateHUD() {
  $("hud-count").textContent = G.count;
  $("hearts").textContent = "♥".repeat(Math.max(0, G.hearts)) + "♡".repeat(Math.max(0, 3 - G.hearts));
  $("flare-fill").style.width = (G.flare * 100).toFixed(0) + "%";
  $("dawn-fill").style.transform = "scaleX(" + (1 - G.dawn / G.duration).toFixed(4) + ")";
  $("hud-combo").textContent = G.combo >= 3 ? "×" + G.combo + " chain" : "";
}

/* ---------------- flare ---------------- */

function tryFlare() {
  if (G.mode !== "play" || G.over) return;
  if (G.flare < 0.34) { toast("the flare needs more light", 900); return; }
  G.flare = Math.max(0, G.flare - 0.34);
  G.flareBurst = 0.9;
  G.shake = Math.max(G.shake, 6);
  AudioSys.flare();
  burst(G.keeper.x, G.keeper.y, "amber", 46, 190);
  // repel undertows, pull wisps
  for (const u of G.undertows) {
    const dx = u.x - G.keeper.x, dy = u.y - G.keeper.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 420) {
      u.repelT = 1.6 + (1 - d / 420);
      u.vx += (dx / d) * 520 * (1 - d / 460);
      u.vy += (dy / d) * 520 * (1 - d / 460);
    }
  }
  for (const w of G.wisps) w.pulled = 2.4;
}

/* ---------------- end conditions ---------------- */

function endRun(won) {
  G.over = true; G.won = won; G.endT = 0;
  if (won) AudioSys.dawnWin(); else AudioSys.hurt();
}

function finishToResult() {
  G.mode = "idle";
  if (G.kind === "daily") return showDailyResult();
  const N = NIGHTS[G.nightIdx];
  const won = G.won;
  $("result-head").textContent = won ? "THE BEACON IS LIT" : "THE TIDE KEPT THEM";
  $("result-name").textContent = "Night " + N.num + " — " + N.name;
  $("result-text").textContent = won ? N.result : FAIL_TEXTS[G.hearts <= 0 ? 1 : 0];
  $("result-stats").innerHTML =
    '<span class="big">' + G.count + "</span> wisps gathered · " +
    '<span class="teal">×' + G.bestCombo + "</span> best chain · " +
    G.taken + " lost to the undertow";
  const wpEl = $("result-wallpaper");
  if (won) {
    const firstTime = !save.unlocked.includes(G.nightIdx);
    if (firstTime) { save.unlocked.push(G.nightIdx); }
    if (G.nightIdx + 1 > save.bestNight) save.bestNight = G.nightIdx + 1;
    commitSave();
    wpEl.classList.remove("hidden");
    $("unlock-img").src = N.wallpaper;
    $("unlock-link").href = N.wallpaper;
    $("unlock-link").setAttribute("download", N.wallpaper.split("/").pop());
    $("unlock-cap").textContent = N.wallCap + (firstTime ? " · NEW" : "");
  } else {
    wpEl.classList.add("hidden");
  }
  $("btn-next").classList.toggle("hidden", !(won && G.nightIdx < NIGHTS.length - 1));
  $("btn-retry").textContent = won ? "ROW OUT AGAIN" : "TRY THE NIGHT AGAIN";
  showScreen("screen-result");
}

function showDailyResult() {
  const tn = tideNumber();
  const prev = save.daily[tn] || 0;
  const isBest = G.count > prev;
  if (isBest) { save.daily[tn] = G.count; commitSave(); }
  $("result-head").textContent = "THE TIDE RECEDES";
  $("result-name").textContent = "Tide No. " + tn;
  $("result-text").textContent = isBest
    ? "A new mark on the lantern-room wall. Every keeper on the coast rowed this same water tonight."
    : "The wall remembers a better haul. The tide deals again at midnight.";
  $("result-stats").innerHTML =
    '<span class="big">' + G.count + "</span> wisps gathered · " +
    '<span class="teal">×' + G.bestCombo + "</span> best chain · best tonight: " +
    Math.max(prev, G.count);
  $("result-wallpaper").classList.add("hidden");
  $("btn-next").classList.add("hidden");
  $("btn-retry").textContent = "ROW OUT AGAIN";
  showScreen("screen-result");
}

/* ---------------- update ---------------- */

function update(dt) {
  const k = G.keeper;
  // keeper eases toward pointer
  const ease = 1 - Math.pow(0.0018, dt);
  k.vx = (G.target.x - k.x) * ease / dt * dt * 6;
  k.vy = (G.target.y - k.y) * ease / dt * dt * 6;
  k.x += (G.target.x - k.x) * Math.min(1, dt * 5.2);
  k.y += (G.target.y - k.y) * Math.min(1, dt * 5.2);
  k.bob += dt * 2.1;

  if (G.mode !== "play") return;

  if (G.over) {
    G.endT += dt;
    if (G.endT > (G.won ? 2.2 : 1.6)) finishToResult();
    return;
  }

  G.t += dt; G.dawn += dt;
  if (G.hurtT > 0) G.hurtT -= dt;
  if (G.flareBurst > 0) G.flareBurst -= dt;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 14);
  if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; }

  // dawn check
  if (G.dawn >= G.duration) {
    if (G.kind === "daily") return endRun(true);
    return endRun(G.count >= G.quota);
  }
  // early win for story nights once quota met? No — dawn is the ritual, but reward continuing: quota met + grace
  if (G.kind === "night" && G.count >= G.quota && G.dawn < G.duration - 0.1) {
    // beacon can be lit early once quota reached and 8s grace passed
    if (!G.quotaAt) G.quotaAt = G.t;
    if (G.t - G.quotaAt > 6) return endRun(true);
  } else if (G.count < (G.quota || Infinity)) {
    G.quotaAt = 0;
  }

  // spawn wisps
  G.spawnT -= dt;
  if (G.spawnT <= 0 && G.wisps.length < 26) {
    if (G.cfg.schools && G.rng() < 0.35) spawnSchool(G.rng);
    else G.wisps.push(spawnWisp(G.rng));
    G.spawnT = G.cfg.wispRate * (0.6 + G.rng() * 0.8);
  }

  // wisps
  for (let i = G.wisps.length - 1; i >= 0; i--) {
    const w = G.wisps[i];
    w.ph += dt * 2;
    w.life -= dt;
    if (w.pulled > 0) {
      w.pulled -= dt;
      const dx = k.x - w.x, dy = k.y - w.y, d = Math.hypot(dx, dy) || 1;
      w.vx += (dx / d) * 340 * dt; w.vy += (dy / d) * 340 * dt;
    } else {
      // gentle drift + slight lantern attraction when close
      const dx = k.x - w.x, dy = k.y - w.y, d = Math.hypot(dx, dy);
      if (d < G.lanternR * 1.15) { w.vx += (dx / d) * 46 * dt; w.vy += (dy / d) * 46 * dt; }
      w.vx += Math.sin(w.ph * 0.7) * 8 * dt; w.vy += Math.cos(w.ph * 0.9) * 8 * dt;
    }
    w.vx *= Math.pow(0.5, dt * 1.1); w.vy *= Math.pow(0.5, dt * 1.1);
    w.x += w.vx * dt; w.y += w.vy * dt;
    if (w.x < 10) w.vx += 30 * dt; if (w.x > W - 10) w.vx -= 30 * dt;
    if (w.y < H * 0.22) w.vy += 30 * dt; if (w.y > H - 10) w.vy -= 30 * dt;

    // collect
    const dd = Math.hypot(k.x - w.x, k.y - w.y);
    if (dd < 26) {
      G.wisps.splice(i, 1);
      G.count++;
      G.combo++; G.comboT = 2.6;
      if (G.combo > G.bestCombo) G.bestCombo = G.combo;
      G.flare = Math.min(1, G.flare + 0.06 + Math.min(G.combo, 8) * 0.004);
      AudioSys.collect(G.combo);
      burst(w.x, w.y, w.hue, 10, 70);
      if (G.quota && G.count === G.quota) toast("the quota is met — hold until the beacon takes", 2400);
      updateHUD();
      continue;
    }
    if (w.life <= 0) { G.wisps.splice(i, 1); burst(w.x, w.y, "fade", 5, 30); }
  }

  // undertows
  for (const u of G.undertows) {
    u.ph += dt * 1.4;
    if (u.eatGlow > 0) u.eatGlow -= dt;
    let sp = u.speed * (G.cfg.finale ? 1 + G.dawn / G.duration * 0.35 : 1);
    if (u.repelT > 0) {
      u.repelT -= dt;
    } else {
      // hunt: nearest wisp cluster, or the keeper if close & bold
      let tx = null, ty = null, best = 1e9;
      for (const w of G.wisps) {
        const d = (w.x - u.x) ** 2 + (w.y - u.y) ** 2;
        if (d < best) { best = d; tx = w.x; ty = w.y; }
      }
      const dk = Math.hypot(k.x - u.x, k.y - u.y);
      if (dk < 240 && (G.cfg.finale || G.rng() < 0.6)) { tx = k.x; ty = k.y; }
      if (tx === null) { tx = W / 2 + Math.sin(u.ph) * W * 0.3; ty = H * 0.6 + Math.cos(u.ph * 0.7) * H * 0.25; }
      const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy) || 1;
      u.vx += (dx / d) * sp * dt * 2.4;
      u.vy += (dy / d) * sp * dt * 2.4;
    }
    const vmax = sp * (u.repelT > 0 ? 3.4 : 1.15);
    const v = Math.hypot(u.vx, u.vy);
    if (v > vmax) { u.vx = u.vx / v * vmax; u.vy = u.vy / v * vmax; }
    u.x += u.vx * dt; u.y += u.vy * dt;
    // soft bounds
    if (u.x < -140) u.x = -140; if (u.x > W + 140) u.x = W + 140;
    if (u.y < -140) u.y = -140; if (u.y > H + 140) u.y = H + 140;

    // eat wisps
    for (let i = G.wisps.length - 1; i >= 0; i--) {
      const w = G.wisps[i];
      if (Math.hypot(w.x - u.x, w.y - u.y) < u.r * 0.85) {
        G.wisps.splice(i, 1);
        G.taken++;
        u.eatGlow = 0.6;
        burst(w.x, w.y, "rose", 8, 55);
      }
    }
    // hurt keeper
    if (G.hurtT <= 0 && Math.hypot(k.x - u.x, k.y - u.y) < u.r * 0.8 + 14) {
      G.hearts--;
      G.hurtT = 1.8;
      G.combo = 0; G.comboT = 0;
      G.shake = 12;
      AudioSys.hurt();
      burst(k.x, k.y, "rose", 26, 130);
      u.repelT = 1.2;
      const dx = u.x - k.x, dy = u.y - k.y, d = Math.hypot(dx, dy) || 1;
      u.vx = dx / d * 300; u.vy = dy / d * 300;
      toast(G.hearts > 0 ? "the undertow tastes the hull" : "the boat gives way", 1400);
      updateHUD();
      if (G.hearts <= 0) return endRun(false);
    }
  }

  // particles
  for (let i = G.particles.length - 1; i >= 0; i--) {
    const p = G.particles[i];
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= Math.pow(0.5, dt * 2); p.vy *= Math.pow(0.5, dt * 2);
    if (p.life <= 0) G.particles.splice(i, 1);
  }

  updateHUD();
}

/* ---------------- render ---------------- */

const COLORS = {
  teal: "127,212,193", amber: "242,184,102", rose: "226,109,109",
  fade: "154,150,140"
};

function render(now) {
  const t = now / 1000;
  cx.save();
  if (G.shake > 0) cx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);

  // sky → sea gradient; dawn slowly warms the horizon
  const dawnP = G.mode === "play" ? Math.min(1, G.dawn / G.duration) : 0.12;
  const grad = cx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#070b16");
  grad.addColorStop(0.42, mixHex("#0a0e1a", "#2b2030", dawnP * 0.7));
  grad.addColorStop(0.55, mixHex("#0d1526", "#3a2a33", dawnP * 0.55));
  grad.addColorStop(1, "#060a13");
  cx.fillStyle = grad;
  cx.fillRect(-20, -20, W + 40, H + 40);

  // stars
  for (const s of G.stars) {
    const a = 0.25 + 0.5 * Math.abs(Math.sin(t * 0.6 + s.tw));
    cx.fillStyle = "rgba(232,226,212," + (a * (1 - dawnP * 0.8)).toFixed(3) + ")";
    cx.fillRect(s.x, s.y, s.r, s.r);
  }

  // horizon line + far shore beacons (lit per progress)
  const hy = H * 0.44;
  cx.strokeStyle = "rgba(127,212,193,0.10)";
  cx.beginPath(); cx.moveTo(0, hy); cx.lineTo(W, hy); cx.stroke();
  const lit = save.bestNight;
  for (let i = 0; i < 5; i++) {
    const bx = W * (0.12 + i * 0.19), by = hy - 6;
    cx.fillStyle = i < lit ? "rgba(242,184,102,0.9)" : "rgba(232,226,212,0.14)";
    cx.beginPath(); cx.arc(bx, by, i < lit ? 2.4 : 1.5, 0, TAU); cx.fill();
    if (i < lit) {
      const gl = cx.createRadialGradient(bx, by, 0, bx, by, 26);
      gl.addColorStop(0, "rgba(242,184,102,0.35)"); gl.addColorStop(1, "rgba(242,184,102,0)");
      cx.fillStyle = gl; cx.beginPath(); cx.arc(bx, by, 26, 0, TAU); cx.fill();
    }
  }

  // rolling waves (three parallax bands)
  for (let b = 0; b < 3; b++) {
    const yBase = hy + 30 + b * (H - hy) * 0.26;
    const amp = 5 + b * 4, sp = 0.5 + b * 0.3;
    cx.beginPath();
    cx.moveTo(-20, yBase);
    for (let x = -20; x <= W + 20; x += 14) {
      cx.lineTo(x, yBase + Math.sin(x * 0.012 + t * sp + b * 2.2) * amp + Math.sin(x * 0.031 - t * sp * 0.7) * amp * 0.4);
    }
    cx.strokeStyle = "rgba(127,212,193," + (0.10 - b * 0.025).toFixed(3) + ")";
    cx.lineWidth = 1;
    cx.stroke();
  }

  const dark = G.mode === "play" && G.cfg && G.cfg.dark;

  // undertows (under the light)
  for (const u of G.undertows) drawUndertow(u, t);

  // wisps
  for (const w of G.wisps) {
    const a = 0.55 + 0.45 * Math.sin(w.ph * 1.7);
    let vis = 1;
    if (dark) {
      const d = Math.hypot(w.x - G.keeper.x, w.y - G.keeper.y);
      vis = Math.max(0.06, Math.min(1, 1.25 - d / (G.lanternR * 1.6)));
    }
    const c = COLORS[w.hue];
    const gl = cx.createRadialGradient(w.x, w.y, 0, w.x, w.y, w.r * 3.4);
    gl.addColorStop(0, "rgba(" + c + "," + (0.85 * a * vis).toFixed(3) + ")");
    gl.addColorStop(1, "rgba(" + c + ",0)");
    cx.fillStyle = gl;
    cx.beginPath(); cx.arc(w.x, w.y, w.r * 3.4, 0, TAU); cx.fill();
    cx.fillStyle = "rgba(255,255,255," + (0.9 * vis).toFixed(3) + ")";
    cx.beginPath(); cx.arc(w.x, w.y, w.r * 0.45 * (0.8 + 0.3 * a), 0, TAU); cx.fill();
  }

  // particles
  for (const p of G.particles) {
    const a = Math.max(0, p.life / p.max);
    cx.fillStyle = "rgba(" + COLORS[p.color] + "," + (a * 0.8).toFixed(3) + ")";
    cx.beginPath(); cx.arc(p.x, p.y, p.r * a + 0.4, 0, TAU); cx.fill();
  }

  drawKeeper(t, dark);

  // the dark itself (night IV): mask beyond lantern
  if (dark) {
    const k = G.keeper;
    const m = cx.createRadialGradient(k.x, k.y, G.lanternR * 0.55, k.x, k.y, G.lanternR * 2.4);
    m.addColorStop(0, "rgba(4,6,12,0)");
    m.addColorStop(1, "rgba(4,6,12,0.86)");
    cx.fillStyle = m;
    cx.fillRect(-20, -20, W + 40, H + 40);
  }

  // flare burst ring
  if (G.flareBurst > 0) {
    const p = 1 - G.flareBurst / 0.9;
    cx.strokeStyle = "rgba(242,184,102," + ((1 - p) * 0.7).toFixed(3) + ")";
    cx.lineWidth = 2 + (1 - p) * 3;
    cx.beginPath(); cx.arc(G.keeper.x, G.keeper.y, 30 + p * 430, 0, TAU); cx.stroke();
  }

  // hurt flash
  if (G.hurtT > 1.4) {
    cx.fillStyle = "rgba(226,109,109," + ((G.hurtT - 1.4) * 0.5).toFixed(3) + ")";
    cx.fillRect(-20, -20, W + 40, H + 40);
  }

  // end-of-run overlays
  if (G.over) {
    const p = Math.min(1, G.endT / 1.8);
    if (G.won) {
      cx.fillStyle = "rgba(242,220,180," + (p * 0.35).toFixed(3) + ")";
    } else {
      cx.fillStyle = "rgba(4,6,12," + (p * 0.7).toFixed(3) + ")";
    }
    cx.fillRect(-20, -20, W + 40, H + 40);
  }

  cx.restore();
}

function drawKeeper(t, dark) {
  const k = G.keeper;
  const bob = Math.sin(k.bob) * 3;
  const y = k.y + bob;

  // lantern glow
  const R = G.mode === "play" ? G.lanternR : 190;
  const gl = cx.createRadialGradient(k.x, y - 16, 0, k.x, y - 16, R);
  gl.addColorStop(0, "rgba(242,184,102,0.30)");
  gl.addColorStop(0.4, "rgba(242,184,102,0.10)");
  gl.addColorStop(1, "rgba(242,184,102,0)");
  cx.fillStyle = gl;
  cx.beginPath(); cx.arc(k.x, y - 16, R, 0, TAU); cx.fill();

  // hull
  cx.strokeStyle = "rgba(232,226,212,0.85)";
  cx.lineWidth = 1.6;
  cx.beginPath();
  cx.moveTo(k.x - 26, y);
  cx.quadraticCurveTo(k.x, y + 13, k.x + 26, y);
  cx.lineTo(k.x + 19, y + 2);
  cx.quadraticCurveTo(k.x, y + 10, k.x - 19, y + 2);
  cx.closePath();
  cx.stroke();

  // keeper figure
  cx.beginPath(); cx.moveTo(k.x - 3, y); cx.lineTo(k.x - 3, y - 14); cx.stroke();
  cx.beginPath(); cx.arc(k.x - 3, y - 17, 2.6, 0, TAU); cx.stroke();
  // arm + lantern pole
  cx.beginPath(); cx.moveTo(k.x - 3, y - 11); cx.lineTo(k.x + 9, y - 20); cx.stroke();

  // lantern
  const flick = 0.8 + 0.2 * Math.sin(t * 9 + Math.sin(t * 4));
  cx.strokeStyle = "rgba(232,226,212,0.9)";
  cx.strokeRect(k.x + 6.5, y - 27, 6, 7);
  cx.fillStyle = "rgba(255,217,160," + (0.95 * flick).toFixed(3) + ")";
  cx.fillRect(k.x + 7.8, y - 25.6, 3.4, 4.2);

  // wake ripples
  cx.strokeStyle = "rgba(127,212,193,0.18)";
  cx.lineWidth = 1;
  for (let i = 1; i <= 2; i++) {
    const rr = 16 + i * 13 + Math.sin(t * 2 + i) * 2;
    cx.beginPath(); cx.ellipse(k.x, y + 4, rr, rr * 0.32, 0, 0, TAU); cx.stroke();
  }
}

function drawUndertow(u, t) {
  const pulse = 0.85 + 0.15 * Math.sin(u.ph * 2);
  const r = u.r * pulse;
  // dark mass
  const g = cx.createRadialGradient(u.x, u.y, 0, u.x, u.y, r * 1.9);
  const coreA = u.eatGlow > 0 ? 0.92 : 0.8;
  g.addColorStop(0, "rgba(3,5,10," + coreA + ")");
  g.addColorStop(0.55, "rgba(8,10,20,0.55)");
  g.addColorStop(1, "rgba(8,10,20,0)");
  cx.fillStyle = g;
  cx.beginPath(); cx.arc(u.x, u.y, r * 1.9, 0, TAU); cx.fill();
  // rose rim — the only way you see it coming
  cx.strokeStyle = "rgba(226,109,109," + (u.eatGlow > 0 ? 0.75 : 0.4 + 0.18 * Math.sin(u.ph * 3)).toFixed(3) + ")";
  cx.lineWidth = 1.4;
  cx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * TAU;
    const wob = Math.sin(a * u.tendrils + u.ph * 2.4) * r * 0.16;
    const rr = r + wob;
    const x = u.x + Math.cos(a) * rr, y = u.y + Math.sin(a) * rr;
    i === 0 ? cx.moveTo(x, y) : cx.lineTo(x, y);
  }
  cx.closePath(); cx.stroke();
  // eyes? no. the undertow has no face. that's the point.
}

function mixHex(a, b, p) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - p) + ((pb >> 16) & 255) * p);
  const g = Math.round(((pa >> 8) & 255) * (1 - p) + ((pb >> 8) & 255) * p);
  const bl = Math.round((pa & 255) * (1 - p) + (pb & 255) * p);
  return "rgb(" + r + "," + g + "," + bl + ")";
}

/* ---------------- main loop ---------------- */

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ---------------- input ---------------- */

function pointTo(e) {
  const x = e.touches ? e.touches[0].clientX : e.clientX;
  const y = e.touches ? e.touches[0].clientY : e.clientY;
  G.target.x = Math.max(20, Math.min(W - 20, x));
  G.target.y = Math.max(H * 0.24, Math.min(H - 24, y));
}
window.addEventListener("pointermove", pointTo);
window.addEventListener("touchmove", (e) => { pointTo(e); if (G.mode === "play") e.preventDefault(); }, { passive: false });
window.addEventListener("pointerdown", (e) => {
  AudioSys.ensure();
  if (G.mode === "play" && !e.target.closest("button")) { pointTo(e); tryFlare(); }
});
window.addEventListener("keydown", (e) => {
  if (e.code === "Space") { e.preventDefault(); tryFlare(); }
  if (e.code === "Escape" && G.mode === "play" && !G.over) {
    G.mode = "idle"; showScreen("screen-title"); refreshTitle();
    toast("rowed back to shore", 1200);
  }
});

/* ---------------- UI wiring ---------------- */

function refreshTitle() {
  const next = Math.min(save.bestNight, NIGHTS.length - 1);
  $("btn-nights").textContent = save.bestNight === 0 ? "BEGIN THE NIGHTS"
    : save.bestNight >= NIGHTS.length ? "THE NIGHTS (COMPLETE — REPLAY)"
    : "CONTINUE — NIGHT " + NIGHTS[next].num;
  const tn = tideNumber();
  $("daily-note").textContent = save.daily[tn] !== undefined ? "· best " + save.daily[tn] : "";
  $("btn-sound").textContent = "SOUND: " + (save.sound ? "ON" : "OFF");
}

function openIntro(idx) {
  G.nightIdx = idx;
  const N = NIGHTS[idx];
  $("intro-night").textContent = "NIGHT " + N.num;
  $("intro-name").textContent = N.name;
  $("intro-text").textContent = N.text;
  $("intro-brief").textContent = N.brief;
  showScreen("screen-intro");
}

function openGallery() {
  const grid = $("gallery-grid");
  grid.innerHTML = "";
  NIGHTS.forEach((N, i) => {
    const unlocked = save.unlocked.includes(i);
    const el = document.createElement(unlocked ? "a" : "div");
    el.className = "g-card " + (unlocked ? "unlocked" : "locked");
    const thumb = document.createElement("div");
    thumb.className = "g-thumb";
    if (unlocked) {
      thumb.style.backgroundImage = "url('" + N.wallpaper + "')";
      el.href = N.wallpaper;
      el.setAttribute("download", N.wallpaper.split("/").pop());
    }
    const cap = document.createElement("div");
    cap.className = "g-cap";
    cap.innerHTML = '<span class="g-title">Night ' + N.num + " — " + N.name + "</span>" +
      (unlocked ? '<span class="g-dl">download wallpaper ↓</span>' : "light the beacon to unlock");
    el.appendChild(thumb); el.appendChild(cap);
    grid.appendChild(el);
  });
  showScreen("screen-gallery");
}

function openDaily() {
  const tn = tideNumber();
  $("daily-tide-no").textContent = "Tide No. " + tn;
  const best = save.daily[tn];
  $("daily-stats").innerHTML = best !== undefined
    ? 'your best this tide: <span class="big">' + best + "</span> wisps"
    : "you have not rowed this tide yet";
  showScreen("screen-daily");
}

$("btn-nights").addEventListener("click", () => {
  AudioSys.ensure();
  openIntro(Math.min(save.bestNight, NIGHTS.length - 1));
});
$("btn-daily").addEventListener("click", () => { AudioSys.ensure(); openDaily(); });
$("btn-gallery").addEventListener("click", openGallery);
$("btn-sound").addEventListener("click", () => {
  save.sound = !save.sound; commitSave(); refreshTitle();
  if (save.sound) AudioSys.bell();
});
$("btn-row").addEventListener("click", () => startNight(G.nightIdx));
$("btn-intro-back").addEventListener("click", () => { showScreen("screen-title"); refreshTitle(); });
$("btn-daily-go").addEventListener("click", () => startDaily());
$("btn-daily-back").addEventListener("click", () => { showScreen("screen-title"); refreshTitle(); });
$("btn-gallery-back").addEventListener("click", () => { showScreen("screen-title"); refreshTitle(); });
$("btn-retry").addEventListener("click", () => {
  if (G.kind === "daily") startDaily(); else startNight(G.nightIdx);
});
$("btn-next").addEventListener("click", () => {
  if (G.nightIdx < NIGHTS.length - 1) openIntro(G.nightIdx + 1);
  else { showScreen("screen-title"); refreshTitle(); }
});
$("btn-result-home").addEventListener("click", () => { showScreen("screen-title"); refreshTitle(); });

/* ---------------- boot ---------------- */

refreshTitle();
showScreen("screen-title");

})();
