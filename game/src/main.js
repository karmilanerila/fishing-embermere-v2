// Embermere main loop: cast aim and power, lure depth, the bite window, and
// a tension fight you read rather than mash. Keyboard and mouse both play;
// ?shot=1..4 seeds a rich deterministic state for screenshots of real play.
import { SPECIES, pickSpecies, rollCatch } from "./species.js";
import { createGame, spotOf, buyGear, addCatch, say, burst, stepParticles, WATER_LINE } from "./world.js";
import { drawScene } from "./render.js";
import * as sfx from "./audio.js";

const canvas = document.getElementById("lake");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
let game = createGame();
game.seed = Number(params.get("seed") || 1);
let randState = (game.seed * 2654435761) >>> 0 || 7;
function rand() {
  randState = (randState * 1664525 + 1013904223) >>> 0;
  return randState / 4294967296;
}
const keys = new Set();
let reelHeld = false;
let lastTime = performance.now();

function resetDay() {
  const keepShot = game.shot;
  game = createGame();
  game.shot = keepShot;
  say(game, "Golden hour. Hold SPACE or mouse — charge the cast", 5);
}

function startCharge() {
  if (game.phase !== "aim") return;
  game.phase = "charging";
  game.power = 0;
  game.powerDir = 1;
}

function releaseCast() {
  if (game.phase !== "charging") return;
  const reach = 300 + game.power * 5.4 * (1 + game.gear.rod * 0.14);
  const landX = Math.min(1210, 570 + reach * 0.72);
  game.lure = { x: 520, y: 150, vx: (landX - 520) / 0.85, vy: -330, depth: 0, flying: true };
  game.phase = "cast";
  game.casts += 1;
  sfx.soundCast();
  say(game, game.power > 82 ? "A hero cast — deep water!" : "Cast away. W/S sets the lure depth", 2.6);
}

function hookFish() {
  const spot = spotOf(game);
  const species = pickSpecies(spot, game.lure.depth, game.gear.lure, rand);
  const caught = rollCatch(species, spot, rand);
  game.fight = {
    species, kg: caught.kg, coins: caught.coins, trophy: caught.trophy,
    dist: 34 + game.lure.depth * 1.6 + rand() * 22,
    tension: 38, stamina: 100, state: "steady", stateTimer: 1.4 + rand(),
    x: game.lure.x, y: Math.min(640, WATER_LINE + game.lure.depth * 13),
    angle: 0.15, flip: -1, slackTimer: 0, redTimer: 0,
  };
  game.phase = "fight";
  game.hooked += 1;
  game.shake = 7; game.flash = 0.7;
  burst(game, game.fight.x, WATER_LINE + 8, "#bde0fe", 30, 170);
  sfx.soundHook();
  say(game, `${species.name} on! Read the surge — do not mash`, 3);
}

function landFish() {
  const f = game.fight;
  const entry = addCatch(game, { species: f.species, kg: f.kg, coins: f.coins, trophy: f.trophy });
  game.lastCatch = entry;
  game.fight = null;
  game.lure = null;
  game.phase = "caught";
  game.flash = 1;
  burst(game, 640, 320, "#ffd166", 42, 220);
  sfx.soundCatch(entry.species.rarity !== "common");
  setTimeout(() => sfx.soundCoin(), 380);
}

function loseFish(reason) {
  game.lost += 1;
  game.fight = null;
  game.lure = null;
  game.phase = "aim";
  game.shake = 10;
  sfx.soundSnap();
  say(game, reason, 3.6);
}

function pressAction() {
  sfx.unlockAudio();
  if (game.phase === "aim") startCharge();
  else if (game.phase === "bite") hookFish();
  else if (game.phase === "caught") { game.phase = "aim"; say(game, "Again. The lanterns are lit", 2.4); }
  else if (game.phase === "fight") reelHeld = true;
}

function releaseAction() {
  if (game.phase === "charging") releaseCast();
  reelHeld = false;
}

function update(dt) {
  game.elapsed += dt;
  game.shake = Math.max(0, game.shake - dt * 26);
  game.flash = Math.max(0, game.flash - dt * 2.4);
  stepParticles(game, dt);
  if (game.paused || game.help) return;
  if (game.phase !== "over" && game.shot === 0) {
    game.dayLeft -= dt;
    if (game.dayLeft <= 0) {
      game.dayLeft = 0;
      game.phase = "over";
      sfx.soundDusk();
      return;
    }
  }
  if (game.phase === "charging") {
    game.power += game.powerDir * dt * 95;
    if (game.power >= 100) { game.power = 100; game.powerDir = -1; }
    if (game.power <= 0) { game.power = 0; game.powerDir = 1; }
  }
  if (game.phase === "cast" && game.lure) {
    const lure = game.lure;
    lure.vy += 720 * dt;
    lure.x += lure.vx * dt;
    lure.y += lure.vy * dt;
    if (lure.y >= WATER_LINE + 10 && lure.vy > 0) {
      lure.y = WATER_LINE + 14;
      lure.flying = false;
      lure.depth = 2;
      game.phase = "sinking";
      game.biteAt = game.elapsed + 2.2 + rand() * 4.5;
      game.nibbles = 0;
      burst(game, lure.x, WATER_LINE + 6, "#dff6ff", 24, 140);
      sfx.soundSplash();
      say(game, "Glowmoth down. Sink to a band — W/S", 2.8);
    }
  }
  if ((game.phase === "sinking" || game.phase === "bite") && game.lure) {
    const spot = spotOf(game);
    if (keys.has("KeyW") || keys.has("ArrowUp")) game.lure.depth -= dt * 7;
    if (keys.has("KeyS") || keys.has("ArrowDown")) game.lure.depth += dt * 7;
    game.lure.depth = Math.max(spot.depth[0], Math.min(spot.depth[1], game.lure.depth));
    game.lure.y += ((WATER_LINE + 16 + game.lure.depth * 12.5) - game.lure.y) * Math.min(1, dt * 4);
    game.lure.x += Math.sin(game.elapsed * 1.7) * dt * 9;
    if (game.phase === "sinking") {
      if (game.elapsed > game.biteAt - 1.1 && game.nibbles < 2 && rand() < dt * 1.6) {
        game.nibbles += 1;
        burst(game, game.lure.x, WATER_LINE + 5, "#ffe9c4", 8, 70);
        sfx.soundNibble();
        say(game, "A nibble… wait for the red mark", 1.4);
      }
      if (game.elapsed >= game.biteAt) {
        game.phase = "bite";
        game.biteWindow = 0.95;
        sfx.soundBite();
      }
    } else {
      game.biteWindow -= dt;
      if (game.biteWindow <= 0) {
        game.phase = "sinking";
        game.biteAt = game.elapsed + 2.6 + rand() * 4;
        game.nibbles = 0;
        say(game, "Too slow — it tasted the lantern and left", 2.6);
      }
    }
  }
  if (game.phase === "fight" && game.fight) updateFight(dt);
}

function updateFight(dt) {
  const f = game.fight;
  f.stateTimer -= dt;
  if (f.stateTimer <= 0) {
    const temper = f.species.temper;
    const roll = rand();
    if (f.state === "surge") f.state = roll < 0.55 ? "tired" : "steady";
    else if (temper === "lunge") f.state = roll < 0.5 ? "surge" : "steady";
    else if (temper === "sulk") f.state = roll < 0.34 ? "surge" : roll < 0.6 ? "tired" : "steady";
    else f.state = roll < 0.38 ? "surge" : roll < 0.72 ? "steady" : "tired";
    f.stateTimer = f.state === "surge" ? 0.9 + rand() * 0.9 : 1.3 + rand() * 1.5;
    if (f.state === "surge") say(game, `${f.species.name} surges — ease off the reel!`, 1.5);
  }
  const surgePull = f.state === "surge" ? 34 * f.species.surge : f.state === "tired" ? -7 : 9;
  const reelPull = reelHeld ? 30 - game.gear.rod * 3.2 : -26;
  f.tension += (surgePull + reelPull) * dt * 1.55;
  f.tension = Math.max(0, Math.min(140, f.tension));
  if (reelHeld && Math.random() < dt * 7) sfx.soundReel(f.tension);
  const snap = 100 + game.gear.line * 16;
  if (f.tension >= snap) { f.redTimer += dt; game.shake = 6; } else f.redTimer = Math.max(0, f.redTimer - dt * 2);
  if (f.redTimer > 0.55) { loseFish("SNAP! The line sang, then let go. Buy silk line at the market (B)"); return; }
  if (f.tension < 9) f.slackTimer += dt; else f.slackTimer = Math.max(0, f.slackTimer - dt * 2);
  if (f.slackTimer > 1.7) { loseFish("Slack line — it spat the glowmoth and vanished"); return; }
  const inGreen = f.tension >= 34 && f.tension <= 78;
  if (reelHeld && inGreen) {
    f.dist -= dt * (7.5 + game.gear.rod * 1.4) * (f.state === "tired" ? 1.55 : 1);
    f.stamina -= dt * (f.state === "tired" ? 13 : 8);
  } else if (f.state === "surge" && !reelHeld) {
    f.dist += dt * 3.4 * f.species.surge;
    f.stamina -= dt * 5;
  } else if (reelHeld) {
    f.dist -= dt * 2.2;
    f.stamina -= dt * 3;
  }
  f.stamina = Math.max(0, f.stamina);
  if (f.stamina <= 0) f.state = "tired";
  const targetX = 430 + Math.max(0, f.dist) * 9.5;
  f.x += (targetX - f.x) * Math.min(1, dt * 2.2);
  const leapCycle = Math.sin(game.elapsed * 1.35 + f.kg);
  f.y = WATER_LINE + 66 + Math.sin(game.elapsed * 2.6) * 30 - Math.max(0, leapCycle) * 118;
  f.angle = Math.cos(game.elapsed * 1.35 + f.kg) * 0.42;
  f.flip = -1; // head toward the boat: the line meets the mouth
  if (Math.random() < dt * 3) burst(game, f.x, WATER_LINE + 6, "#bde0fe", 7, 90);
  if (f.dist <= 2.5) landFish();
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (game.shot === 0) update(dt);
  else { game.elapsed += dt; stepParticles(game, dt); }
  drawScene(ctx, game, game.elapsed);
  requestAnimationFrame(frame);
}

// ---- deterministic screenshot states: real game states, seeded rich ----
function seedShot(n) {
  game.shot = n;
  game.elapsed = 42;
  game.coins = 486;
  game.gear = { rod: 2, line: 2, lure: 2, lantern: 1 };
  game.dayLeft = 96;
  const mk = (id, kg, coins, spot) => ({ species: SPECIES.find((s) => s.id === id), kg, coins, trophy: kg > 8, spot, at: 60 });
  game.log = [
    mk("phoenixcarp", 8.7, 412, "Lantern Market Dock"),
    mk("lanterneel", 5.4, 168, "The Glass Deep"),
    mk("emberkoi", 3.1, 64, "Ember Shallows"),
    mk("glasspike", 4.2, 82, "Reed Narrows"),
    mk("reedperch", 1.6, 22, "Reed Narrows"),
    mk("ashminnow", 0.6, 9, "Ember Shallows"),
  ];
  game.earned = game.log.reduce((a, e) => a + e.coins, 0);
  game.bestKg = 8.7; game.bestName = "Phoenix Carp";
  game.casts = 11; game.hooked = 8; game.lost = 2;
  if (n === 1) {
    game.spotIndex = 3;
    game.phase = "fight";
    const sp = SPECIES.find((s) => s.id === "phoenixcarp");
    game.fight = { species: sp, kg: 8.7, coins: 412, trophy: true, dist: 27, tension: 71,
      stamina: 44, state: "surge", stateTimer: 1, x: 848, y: 372, angle: 0.3, flip: -1,
      slackTimer: 0, redTimer: 0 };
    game.lure = { x: 848, y: 372, depth: 7 };
    say(game, "Phoenix Carp surges — ease off the reel!", 99);
  } else if (n === 2) {
    game.spotIndex = 3;
    game.phase = "caught";
    game.lastCatch = game.log[0];
    say(game, "Catch counted", 99);
  } else if (n === 3) {
    game.spotIndex = 3;
    game.phase = "shop";
    say(game, "Lantern Market", 99);
  } else if (n === 4) {
    game.spotIndex = 2;
    game.phase = "map";
    say(game, "Depth map", 99);
  }
  game.messageUntil = 999;
}

const shot = Number(params.get("shot") || 0);
if (shot >= 1 && shot <= 4) seedShot(shot);
else say(game, "Golden hour. Hold SPACE or mouse — charge the cast", 6);

// ---- input: keyboard and mouse play the same game ----
window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  keys.add(event.code);
  if (["Space", "Tab", "ArrowUp", "ArrowDown"].includes(event.code)) event.preventDefault();
  if (event.code === "Space") pressAction();
  if (event.code === "KeyP") game.paused = !game.paused;
  if (event.code === "KeyH") game.help = !game.help;
  if (event.code === "KeyM") { game.muted = sfx.setMuted(!sfx.isMuted()); say(game, game.muted ? "Sound off" : "Sound on", 1.6); }
  if (event.code === "Tab") game.phase = game.phase === "map" ? "aim" : "map";
  if (event.code === "KeyB") game.phase = game.phase === "shop" ? "aim" : "shop";
  if (event.code === "Escape") { game.phase = "aim"; game.help = false; }
  if (event.code === "Enter" && game.phase === "over") resetDay();
  const digit = Number(event.key);
  if (digit >= 1 && digit <= 4 && game.phase !== "fight") {
    game.spotIndex = digit - 1;
    game.lure = null;
    if (game.phase !== "shop" && game.phase !== "map") game.phase = "aim";
    say(game, `${spotOf(game).name} — ${spotOf(game).note}`, 3);
  }
  if (digit >= 5 && digit <= 8 && game.phase === "shop") {
    const result = buyGear(game, digit - 5);
    say(game, result, 3.4);
    if (result.includes("level")) sfx.soundCoin();
  }
});
window.addEventListener("keyup", (event) => {
  keys.delete(event.code);
  if (event.code === "Space") releaseAction();
});
function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX - rect.left) * 1280 / rect.width,
    y: (event.clientY - rect.top) * 720 / rect.height };
}
canvas.addEventListener("pointerdown", (event) => {
  const pos = canvasPos(event);
  game.mouse = { ...pos, down: true };
  if (pos.y > 84 && pos.y < 136 && pos.x < 980) {
    const idx = Math.floor((pos.x - 24) / 238);
    if (idx >= 0 && idx <= 3 && game.phase !== "fight") {
      game.spotIndex = idx; game.lure = null; game.phase = "aim";
      say(game, `${spotOf(game).name} — ${spotOf(game).note}`, 3);
      return;
    }
  }
  if (pos.y > 84 && pos.y < 136 && pos.x >= 992 && pos.x < 1120) {
    game.phase = game.phase === "shop" ? "aim" : "shop"; return;
  }
  if (pos.y > 84 && pos.y < 136 && pos.x >= 1130) {
    game.phase = game.phase === "map" ? "aim" : "map"; return;
  }
  if (game.phase === "shop") {
    const idx = Math.floor((pos.x - 152) / 252);
    if (idx >= 0 && idx <= 3 && pos.y > 400 && pos.y < 480) {
      say(game, buyGear(game, idx), 3.4); sfx.soundCoin();
    }
    return;
  }
  pressAction();
});
window.addEventListener("pointerup", () => { game.mouse.down = false; releaseAction(); });
canvas.addEventListener("pointermove", (event) => { game.mouse = { ...canvasPos(event), down: game.mouse.down }; });

requestAnimationFrame(frame);
