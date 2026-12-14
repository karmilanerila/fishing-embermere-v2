// Embermere rendering: HUD that stays out of the water, a tension meter you
// can read at a glance, and panels for the catch card, market stall, depth
// map and end-of-day tally. Every screenshot state is drawn by this file.
import { W, H, WATER_Y, panel, text, roundRect, seeded, drawSkyAndCrater,
  drawWater, drawBoatAndAngler, drawFish, drawSplash, drawReeds, drawLantern } from "./art.js";
import { SPOTS, SPECIES } from "./species.js";
import { GEAR, gearPrice, dayWorth, gradeDay, clockLabel, spotOf, speciesSeen } from "./world.js";

const GOLD = "#ffd166", CREAM = "#ffe9c4", MINT = "#7bf1a8", ROSE = "#ff7b9c";

export function drawScene(ctx, game, t) {
  const spot = spotOf(game);
  const clock = clockLabel(game);
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawSkyAndCrater(ctx, spot, t, clock.night);
  drawWater(ctx, spot, t);
  drawAmbientFish(ctx, game, t);
  drawReeds(ctx, t, -1);
  const rodBend = game.phase === "fight" ? game.fight.tension * 0.85
    : game.phase === "charging" ? -game.power * 0.35 : 8 + Math.sin(t * 1.6) * 3;
  const boat = drawBoatAndAngler(ctx, t, rodBend, game.phase === "charging");
  drawLineAndLure(ctx, game, t, boat);
  if (game.phase === "fight") drawFightFish(ctx, game, t, boat);
  drawReeds(ctx, t, 1);
  drawParticles(ctx, game);
  ctx.restore();
  drawHud(ctx, game, clock);
  if (game.phase === "caught") drawCatchCard(ctx, game, t);
  if (game.phase === "shop") drawShop(ctx, game, t);
  if (game.phase === "map") drawDepthMap(ctx, game, t);
  if (game.phase === "over") drawDayTally(ctx, game, t);
  if (game.help) drawHelp(ctx);
  if (game.paused && game.phase !== "over") {
    panel(ctx, 490, 300, 300, 92);
    text(ctx, "PAUSED", 640, 332, 40, GOLD, "center");
    text(ctx, "P to keep fishing", 640, 368, 20, CREAM, "center", 400);
  }
  if (game.flash > 0) {
    ctx.fillStyle = `rgba(255,240,200,${game.flash * 0.35})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawAmbientFish(ctx, game, t) {
  const rand = seeded(2026 + game.spotIndex * 17);
  for (let i = 0; i < 7; i++) {
    const sp = SPECIES[Math.floor(rand() * SPECIES.length)];
    const depthY = WATER_Y + 110 + rand() * 260;
    const speed = 14 + rand() * 26;
    const x = ((rand() * 1400 + t * speed * (i % 2 ? 1 : -1)) % 1500 + 1500) % 1500 - 110;
    ctx.save(); ctx.globalAlpha = 0.2;
    drawFish(ctx, sp, x, depthY + Math.sin(t + i * 2) * 8, 48 + rand() * 58,
      Math.sin(t * 0.8 + i) * 0.08, t + i, i % 2 ? 1 : -1);
    ctx.restore();
  }
}

function drawLineAndLure(ctx, game, t, boat) {
  const lure = game.lure;
  if (!lure && game.phase !== "fight") {
    if (game.phase === "aim" || game.phase === "charging") drawAimGuide(ctx, game, boat);
    return;
  }
  const target = game.phase === "fight"
    ? { x: game.fight.x - 138, y: game.fight.y + 14 } : lure; // the mouth, where the hook is
  const sag = game.phase === "fight"
    ? Math.max(4, 46 - game.fight.tension * 0.42)
    : 34;
  ctx.save();
  ctx.strokeStyle = game.phase === "fight" && game.fight.tension > 82 ? "#ff5964" : "rgba(255,246,220,0.95)";
  ctx.lineWidth = game.phase === "fight" ? 3.2 : 2.2;
  ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 3;
  ctx.beginPath();
  ctx.moveTo(boat.tipX, boat.tipY);
  ctx.quadraticCurveTo((boat.tipX + target.x) / 2, Math.min(boat.tipY, target.y) + sag, target.x, target.y);
  ctx.stroke();
  ctx.restore();
  if (lure && game.phase !== "fight") {
    drawLantern(ctx, lure.x, lure.y, t, 0.42);
    if (lure.y > WATER_Y + 6) {
      ctx.beginPath(); ctx.ellipse(lure.x, WATER_Y + 4, 26, 7, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(220,245,255,0.7)"; ctx.lineWidth = 2.4; ctx.stroke();
      text(ctx, `${lure.depth.toFixed(0)}m`, lure.x + 34, lure.y, 20, "#bde0fe", "left");
    }
  }
  if (game.phase === "bite") {
    const pulse = 1 + Math.sin(t * 18) * 0.16;
    ctx.save(); ctx.translate(target.x, target.y - 74); ctx.scale(pulse, pulse);
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fillStyle = "#ef233c"; ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 4; ctx.stroke();
    text(ctx, "!", 0, 2, 46, "#ffffff", "center");
    ctx.restore();
    drawSplash(ctx, target.x, WATER_Y + 6, t, 1.25);
    text(ctx, "BITE!  SPACE / CLICK — HOOK IT NOW", 640, 128, 38, "#ffffff", "center");
  }
}

function drawAimGuide(ctx, game, boat) {
  const power = game.phase === "charging" ? game.power : 42;
  const reach = 300 + power * 5.4 * (1 + game.gear.rod * 0.14);
  const landX = Math.min(1210, boat.tipX + reach);
  ctx.save();
  ctx.setLineDash([9, 11]);
  ctx.strokeStyle = "rgba(255,209,102,0.85)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(boat.tipX, boat.tipY);
  ctx.quadraticCurveTo((boat.tipX + landX) / 2, boat.tipY - 190 - power, landX, WATER_Y + 8);
  ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath(); ctx.ellipse(landX, WATER_Y + 10, 44, 12, 0, 0, Math.PI * 2);
  ctx.strokeStyle = GOLD; ctx.stroke();
  ctx.restore();
  if (game.phase === "charging") {
    panel(ctx, 430, 596, 420, 74);
    text(ctx, "CAST POWER", 640, 618, 19, CREAM, "center");
    meter(ctx, 456, 634, 368, 20, game.power / 100, powerColor(game.power));
    text(ctx, `${Math.round(game.power)}%`, 640, 645, 19, "#14101f", "center");
  }
}

function powerColor(p) { return p < 55 ? MINT : p < 82 ? GOLD : ROSE; }

export function meter(ctx, x, y, w, h, frac, color) {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = "rgba(8,6,18,0.78)"; ctx.fill();
  ctx.strokeStyle = "rgba(255,233,196,0.65)"; ctx.lineWidth = 2; ctx.stroke();
  const fw = Math.max(0, Math.min(1, frac)) * (w - 6);
  if (fw > 4) {
    roundRect(ctx, x + 3, y + 3, fw, h - 6, (h - 6) / 2);
    ctx.fillStyle = color; ctx.fill();
  }
}

function drawFightFish(ctx, game, t, boat) {
  const f = game.fight;
  const leap = f.y < WATER_Y + 10;
  if (leap) drawSplash(ctx, f.x, WATER_Y + 8, t, 1.7);
  else drawSplash(ctx, f.x, WATER_Y + 6, t, 0.9);
  const len = 205 + Math.min(105, f.kg * 11);
  drawFish(ctx, f.species, f.x, f.y, len, f.angle, t, f.flip);
  // nameplate: what is on the line, how far, how tired
  const plateY = Math.max(196, f.y - 158);
  panel(ctx, f.x - 168, plateY, 336, 72);
  text(ctx, f.species.name.toUpperCase(), f.x, plateY + 23, 25, GOLD, "center");
  text(ctx, `${f.kg.toFixed(1)} kg · ${f.species.rarity} · ${Math.max(0, f.dist).toFixed(0)} m out`,
    f.x, plateY + 51, 20, CREAM, "center", 400);
  drawTensionMeter(ctx, game);
}

function drawTensionMeter(ctx, game) {
  const f = game.fight;
  const snap = 100 + game.gear.line * 16;
  panel(ctx, 340, 584, 600, 112);
  text(ctx, "LINE TENSION", 368, 612, 20, CREAM, "left");
  text(ctx, f.state === "surge" ? "IT SURGES — EASE OFF!" : f.state === "tired" ? "TIRED — REEL HARD!" : "HOLD TO REEL · STAY IN THE GREEN",
    912, 612, 21, f.state === "surge" ? ROSE : MINT, "right");
  // track with green band and red snap zone
  const x = 368, y = 630, w = 544, h = 26;
  roundRect(ctx, x, y, w, h, 13); ctx.fillStyle = "#241433"; ctx.fill();
  ctx.fillStyle = "rgba(123,241,168,0.75)";
  ctx.fillRect(x + w * 0.34, y + 3, w * 0.38, h - 6);
  ctx.fillStyle = "rgba(239,35,60,0.8)";
  ctx.fillRect(x + w * 0.86, y + 3, w * 0.14 - 3, h - 6);
  const frac = Math.min(1, f.tension / snap);
  roundRect(ctx, x + 3, y + 3, Math.max(8, frac * (w - 6)), h - 6, 10);
  ctx.fillStyle = f.tension > 86 ? "#ef233c" : f.tension > 62 ? GOLD : MINT; ctx.fill();
  text(ctx, `${Math.round(f.tension)}`, x + frac * w, y + h / 2 + 1, 20, "#14101f", "center");
  text(ctx, "fish stamina", 368, 680, 17, "#cdb4db", "left", 400);
  meter(ctx, 492, 671, 300, 16, f.stamina / 100, "#4cc9f0");
  text(ctx, `${Math.round(f.stamina)}%`, 812, 680, 17, CREAM, "left", 400);
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.color; ctx.fill(); ctx.restore();
  }
}

function drawHud(ctx, game, clock) {
  // top bar: title, clock, purse, catch count — out of the water
  panel(ctx, 18, 14, 1244, 66, "rgba(14,8,26,0.78)");
  text(ctx, "EMBERMERE", 42, 40, 30, GOLD, "left");
  text(ctx, "lanterns on black water", 42, 65, 16, "#cdb4db", "left", 400);
  text(ctx, `${clock.part}  ${clock.mm}:${clock.ss}`, 430, 47, 27, CREAM, "center");
  meter(ctx, 330, 66, 200, 9, game.dayLeft / 210, GOLD);
  text(ctx, `COINS ${game.coins}`, 640, 40, 27, GOLD, "center");
  text(ctx, `day worth ${dayWorth(game).total}`, 640, 65, 16, "#cdb4db", "center", 400);
  text(ctx, `CAUGHT ${game.log.length}`, 852, 40, 27, MINT, "center");
  text(ctx, game.bestKg ? `best ${game.bestName} ${game.bestKg.toFixed(1)}kg` : "no catch yet",
    852, 65, 16, "#cdb4db", "center", 400);
  text(ctx, `ROD ${game.gear.rod} · LINE ${game.gear.line} · LURE ${game.gear.lure}`,
    1090, 40, 21, CREAM, "center");
  text(ctx, game.muted ? "M sound off" : "M sound on", 1090, 65, 16, "#cdb4db", "center", 400);
  // spot tabs
  SPOTS.forEach((spot, i) => {
    const x = 24 + i * 238, active = i === game.spotIndex;
    panel(ctx, x, 88, 226, 44, active ? "rgba(122,52,24,0.92)" : "rgba(14,8,26,0.66)");
    text(ctx, `${i + 1}  ${spot.name}`, x + 113, 110, 19, active ? "#fff3c4" : "#cdb4db", "center");
  });
  panel(ctx, 992, 88, 128, 44, "rgba(14,8,26,0.66)");
  text(ctx, "B  MARKET", 1056, 110, 19, GOLD, "center");
  panel(ctx, 1130, 88, 128, 44, "rgba(14,8,26,0.66)");
  text(ctx, "TAB  MAP", 1194, 110, 19, GOLD, "center");
  // message ribbon
  if (game.elapsed < game.messageUntil && game.phase !== "bite") {
    panel(ctx, 290, 140, 700, 46, "rgba(14,8,26,0.72)");
    text(ctx, game.message, 640, 163, 23, CREAM, "center");
  }
  // depth gauge on the right edge while the lure is down
  if (game.lure && (game.phase === "sinking" || game.phase === "bite")) {
    panel(ctx, 1176, 300, 84, 330, "rgba(14,8,26,0.7)");
    text(ctx, "DEPTH", 1218, 324, 16, GOLD, "center");
    const frac = Math.min(1, game.lure.depth / 28);
    roundRect(ctx, 1206, 344, 24, 240, 12); ctx.fillStyle = "#241433"; ctx.fill();
    roundRect(ctx, 1206, 344, 24, Math.max(10, frac * 240), 12);
    ctx.fillStyle = "#4cc9f0"; ctx.fill();
    text(ctx, `${game.lure.depth.toFixed(0)}m`, 1218, 606, 20, CREAM, "center");
    text(ctx, "W/S", 1218, 628, 15, "#cdb4db", "center", 400);
  }
  text(ctx, "SPACE/click cast+hook+reel · 1-4 spots · W/S lure depth · B market · TAB map · H help · P pause",
    640, 706, 17, "rgba(255,233,196,0.82)", "center", 400);
}

function drawCatchCard(ctx, game, t) {
  const c = game.lastCatch;
  if (!c) return;
  ctx.fillStyle = "rgba(8,5,18,0.45)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, 300, 128, 680, 440, "rgba(22,13,38,0.94)");
  text(ctx, c.trophy ? "TROPHY CATCH!" : "CATCH COUNTED", 640, 172, 42, GOLD, "center");
  text(ctx, `#${game.log.length} in the log · ${c.spot}`, 640, 206, 20, "#cdb4db", "center", 400);
  drawLantern(ctx, 392, 300, t, 1.1);
  drawLantern(ctx, 888, 300, t + 2, 1.1);
  drawFish(ctx, c.species, 640, 322, 330, Math.sin(t * 2) * 0.05, t, 1);
  text(ctx, c.species.name, 640, 436, 44, "#ffffff", "center");
  text(ctx, `${c.kg.toFixed(1)} kg · ${c.species.rarity.toUpperCase()} · feeds at ${c.species.depth[0]}–${c.species.depth[1]} m`,
    640, 466, 23, CREAM, "center", 400);
  panel(ctx, 452, 492, 376, 56, "rgba(122,52,24,0.95)");
  text(ctx, `SOLD AT THE DOCK  +${c.coins} COINS`, 640, 520, 26, "#fff3c4", "center");
  text(ctx, `purse ${game.coins} · day worth ${dayWorth(game).total} · SPACE to cast again`,
    640, 566, 19, "#cdb4db", "center", 400);
}

function drawShop(ctx, game, t) {
  ctx.fillStyle = "rgba(8,5,18,0.55)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, 120, 104, 1040, 512, "rgba(22,13,38,0.95)");
  drawLantern(ctx, 196, 176, t, 1.15);
  drawLantern(ctx, 1084, 176, t + 2, 1.15);
  text(ctx, "LANTERN MARKET — WHAT THE DAY WAS WORTH", 640, 152, 34, GOLD, "center");
  const worth = dayWorth(game);
  text(ctx, `purse ${worth.purse} coins · fish sold ${worth.fishValue} · gear ${worth.gearValue} · DAY WORTH ${worth.total}`,
    640, 190, 23, CREAM, "center", 400);
  GEAR.forEach((gear, i) => {
    const x = 152 + i * 252, lvl = game.gear[gear.id], price = gearPrice(game, gear);
    panel(ctx, x, 222, 236, 218, "rgba(36,20,51,0.95)");
    text(ctx, gear.icon, x + 118, 252, 20, "#4cc9f0", "center");
    text(ctx, gear.name, x + 118, 286, 23, "#ffffff", "center");
    text(ctx, "●".repeat(lvl) + "○".repeat(gear.max - lvl), x + 118, 318, 24, GOLD, "center");
    wrapText(ctx, gear.blurb, x + 118, 352, 204, 18, "#cdb4db");
    text(ctx, gear.effect(Math.min(gear.max, lvl + (price === null ? 0 : 1))), x + 118, 402, 17, MINT, "center", 400);
    panel(ctx, x + 28, 420, 180, 42, price !== null && game.coins >= price ? "rgba(20,83,45,0.95)" : "rgba(60,40,70,0.9)");
    text(ctx, price === null ? "FINEST" : `KEY ${i + 5} · ${price} coins`, x + 118, 441, 19, "#fff3c4", "center");
  });
  text(ctx, "TODAY'S LOG", 152, 472, 22, GOLD, "left");
  if (!game.log.length) text(ctx, "nothing yet — the first fish is still deciding", 152, 504, 20, CREAM, "left", 400);
  game.log.slice(0, 4).forEach((entry, i) => {
    const y = 496 + i * 27;
    drawFish(ctx, entry.species, 216, y, 64, 0, t + i, 1);
    text(ctx, `${entry.species.name} ${entry.kg.toFixed(1)}kg`, 268, y, 20, CREAM, "left", 400);
    text(ctx, `+${entry.coins}`, 700, y, 20, GOLD, "right");
    text(ctx, entry.spot, 730, y, 18, "#cdb4db", "left", 400);
  });
  text(ctx, "B / ESC back to the water", 1010, 592, 20, "#cdb4db", "center", 400);
}

function wrapText(ctx, str, x, y, maxWidth, size, color) {
  ctx.font = `400 ${size}px Georgia, serif`;
  const words = str.split(" ");
  let line = "", yy = y;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxWidth && line) {
      text(ctx, line, x, yy, size, color, "center", 400);
      line = word; yy += size + 5;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) text(ctx, line, x, yy, size, color, "center", 400);
}

function drawDepthMap(ctx, game, t) {
  ctx.fillStyle = "rgba(8,5,18,0.5)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, 90, 96, 1100, 528, "rgba(16,12,36,0.96)");
  text(ctx, "EMBERMERE DEPTH MAP — WHERE THE MOUTHS ARE", 640, 140, 33, GOLD, "center");
  text(ctx, "cast far, sink the glowmoth to the band, read the surge — spots and depth decide the fish",
    640, 174, 20, "#cdb4db", "center", 400);
  const zones = [
    ["0–4 m  sun shelf", "#f4842c"], ["4–10 m  reed doors", "#2a9d8f"],
    ["10–18 m  lantern dark", "#4361ee"], ["18–28 m  the void floor", "#7209b7"],
  ];
  zones.forEach(([label, color], i) => {
    const y = 206 + i * 92;
    roundRect(ctx, 150, y, 980, 80, 14);
    ctx.fillStyle = color; ctx.globalAlpha = 0.34; ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, label, 176, y + 24, 21, "#ffffff", "left");
    const inZone = SPECIES.filter((s) => (s.depth[0] + s.depth[1]) / 2 >= i * 6.5
      && (s.depth[0] + s.depth[1]) / 2 < (i + 1) * 7.2).slice(0, 3);
    inZone.forEach((sp, j) => {
      const x = 470 + j * 240;
      drawFish(ctx, sp, x, y + 38, 112, 0, t + j, 1);
      text(ctx, `${sp.name} · ${sp.price}+`, x, y + 68, 16, CREAM, "center", 400);
    });
  });
  SPOTS.forEach((spot, i) => {
    text(ctx, `${i + 1} ${spot.name} ${spot.depth[0]}–${spot.depth[1]}m x${spot.bonus}`,
      170 + i * 272, 596, 18, i === game.spotIndex ? GOLD : "#cdb4db", "center", 400);
  });
}

function drawDayTally(ctx, game, t) {
  ctx.fillStyle = "rgba(8,5,18,0.6)"; ctx.fillRect(0, 0, W, H);
  const worth = dayWorth(game);
  const grade = gradeDay(game);
  panel(ctx, 280, 104, 720, 512, "rgba(22,13,38,0.96)");
  drawLantern(ctx, 368, 180, t, 1.2);
  drawLantern(ctx, 912, 180, t + 2, 1.2);
  text(ctx, "THE DAY IS WORTH", 640, 166, 30, "#cdb4db", "center");
  text(ctx, `${worth.total} COINS`, 640, 222, 64, GOLD, "center");
  text(ctx, `GRADE ${grade.grade} — ${grade.title}`, 640, 272, 28, "#ffffff", "center");
  const rows = [
    ["fish caught", `${game.log.length} · ${speciesSeen(game)} species (sold for ${worth.fishValue})`],
    ["best fish", game.bestKg ? `${game.bestName} · ${game.bestKg.toFixed(1)} kg` : "the lake kept them all"],
    ["casts / hooked / lost", `${game.casts} / ${game.hooked} / ${game.lost}`],
    ["purse + gear", `${worth.purse} coins · gear worth ${worth.gearValue}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 330 + i * 44;
    text(ctx, label, 400, y, 22, "#cdb4db", "left", 400);
    text(ctx, value, 880, y, 22, CREAM, "right");
  });
  game.log.slice(0, 3).forEach((entry, i) => {
    drawFish(ctx, entry.species, 470 + i * 170, 532, 132, 0, t + i, 1);
  });
  text(ctx, "ENTER — fish another dusk", 640, 584, 23, MINT, "center");
}

function drawHelp(ctx) {
  ctx.fillStyle = "rgba(8,5,18,0.62)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, 300, 120, 680, 470, "rgba(22,13,38,0.97)");
  text(ctx, "HOW TO FISH EMBERMERE", 640, 168, 34, GOLD, "center");
  const lines = [
    "1-4  choose a spot — depth and hour change the fish",
    "HOLD SPACE / mouse  charge, RELEASE to cast far",
    "W / S  sink or lift the glowmoth lure to a depth band",
    "Nibbles tease. On the red ! press SPACE / CLICK fast",
    "FIGHT: hold to reel, ease off when it surges (red)",
    "Keep tension in the green — slack lets it spit the hook",
    "B market: sell value is automatic, buy rod/line/lure",
    "TAB depth map · P pause · M sound · H close help",
    "One dusk: 3:30. Make the day worth as much as you can.",
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 224 + i * 40, 22, CREAM, "center", 400));
}
