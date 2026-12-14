// Embermere art: all canvas drawing. Layered crater sky, black glass water,
// a lantern boat, and fish drawn from their species colours so a koi never
// looks like a pike. Coordinates live in a fixed 1280x720 stage.
export const W = 1280;
export const H = 720;
export const WATER_Y = 318;

export function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, fill = "rgba(16,10,28,0.82)") {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,209,102,0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export function text(ctx, str, x, y, size, color = "#ffe9c4", align = "left", weight = 700) {
  ctx.save();
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function drawSkyAndCrater(ctx, spot, t, night) {
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, spot.sky[1]);
  sky.addColorStop(0.62, spot.sky[0]);
  sky.addColorStop(1, "#ffd9a0");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, WATER_Y);
  // low sun / moon disc with a halo
  const sunX = 1015, sunY = 118 + night * 30;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, night > 0.5 ? "rgba(220,230,255,0.85)" : "rgba(255,236,180,0.95)");
  halo.addColorStop(0.25, "rgba(255,180,90,0.35)");
  halo.addColorStop(1, "rgba(255,160,80,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.beginPath(); ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
  ctx.fillStyle = night > 0.5 ? "#eef2ff" : "#fff3c4"; ctx.fill();
  // stars fade in as the day dies
  const rand = seeded(77);
  ctx.fillStyle = `rgba(255,255,255,${0.25 + night * 0.7})`;
  for (let i = 0; i < 90; i++) {
    const x = rand() * W, y = rand() * 190, r = rand() * 1.8 + 0.4;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  // three crater ridges, far to near
  const ridges = [
    { base: 268, amp: 74, color: "rgba(74,44,94,0.75)", seed: 11 },
    { base: 296, amp: 58, color: "rgba(46,28,66,0.9)", seed: 23 },
    { base: 322, amp: 40, color: "#241433", seed: 41 },
  ];
  for (const ridge of ridges) {
    const r = seeded(ridge.seed);
    ctx.beginPath(); ctx.moveTo(0, WATER_Y + 4);
    for (let x = 0; x <= W; x += 64) {
      const peak = ridge.base - Math.abs(Math.sin(x * 0.006 + ridge.seed)) * ridge.amp - r() * 18;
      ctx.lineTo(x, peak);
    }
    ctx.lineTo(W, WATER_Y + 4); ctx.closePath();
    ctx.fillStyle = ridge.color; ctx.fill();
  }
  // drifting ember motes above the rim
  const er = seeded(99);
  for (let i = 0; i < 46; i++) {
    const x = (er() * W + t * (6 + er() * 14)) % W;
    const y = 60 + er() * 240 + Math.sin(t * 1.4 + i) * 7;
    ctx.beginPath(); ctx.arc(x, y, 1.6 + er() * 2.2, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,${150 + Math.floor(er() * 70)},60,${0.35 + er() * 0.5})`;
    ctx.fill();
  }
}

export function drawWater(ctx, spot, t) {
  const water = ctx.createLinearGradient(0, WATER_Y, 0, H);
  water.addColorStop(0, spot.water[0]);
  water.addColorStop(0.35, spot.water[1]);
  water.addColorStop(1, "#04060f");
  ctx.fillStyle = water;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // sun glitter path
  const rand = seeded(1234);
  for (let i = 0; i < 130; i++) {
    const y = WATER_Y + 8 + rand() * 300;
    const spread = 30 + (y - WATER_Y) * 0.55;
    const x = 1015 + (rand() - 0.5) * spread * 2 + Math.sin(t * 2 + i) * 6;
    const len = 8 + rand() * 34;
    ctx.strokeStyle = `rgba(255,${190 + Math.floor(rand() * 50)},110,${0.12 + rand() * 0.4})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
  }
  // layered wave strokes
  for (let row = 0; row < 9; row++) {
    const y = WATER_Y + 16 + row * 42;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const yy = y + Math.sin(x * 0.018 + t * (1.1 + row * 0.14) + row * 2) * 3.2;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.strokeStyle = `rgba(170,220,255,${0.16 - row * 0.012})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // depth glow bands so deep water reads as deep
  const bands = [["#ffd166", 0.05], ["#4cc9f0", 0.045], ["#b5179e", 0.05]];
  bands.forEach(([color, alpha], i) => {
    ctx.fillStyle = color; ctx.globalAlpha = alpha;
    ctx.fillRect(0, WATER_Y + 92 + i * 96, W, 92);
    ctx.globalAlpha = 1;
  });
}

export function drawLantern(ctx, x, y, t, scale = 1) {
  const flicker = 0.82 + Math.sin(t * 9 + x) * 0.1 + Math.sin(t * 23 + y) * 0.08;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, 64 * scale);
  glow.addColorStop(0, `rgba(255,205,110,${0.75 * flicker})`);
  glow.addColorStop(1, "rgba(255,150,60,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - 70 * scale, y - 70 * scale, 140 * scale, 140 * scale);
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  roundRect(ctx, -13, -19, 26, 38, 11);
  ctx.fillStyle = "#ffdf9e"; ctx.fill();
  ctx.strokeStyle = "#7a3418"; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-13, -6); ctx.lineTo(13, -6);
  ctx.moveTo(-13, 7); ctx.lineTo(13, 7); ctx.stroke();
  ctx.fillStyle = "#5c2a12"; ctx.fillRect(-8, -26, 16, 7); ctx.fillRect(-8, 19, 16, 7);
  ctx.restore();
}

export function drawBoatAndAngler(ctx, t, rodBend, charging) {
  const bob = Math.sin(t * 1.6) * 4;
  const bx = 196, by = WATER_Y + 26 + bob;
  // reflection smear
  ctx.save(); ctx.globalAlpha = 0.28; ctx.fillStyle = "#120a20";
  ctx.beginPath(); ctx.ellipse(bx + 30, by + 66, 190, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  // hull: curved lantern boat
  ctx.beginPath();
  ctx.moveTo(bx - 168, by - 6);
  ctx.quadraticCurveTo(bx - 120, by + 62, bx - 10, by + 68);
  ctx.quadraticCurveTo(bx + 150, by + 66, bx + 208, by - 26);
  ctx.quadraticCurveTo(bx + 120, by + 8, bx + 10, by + 10);
  ctx.quadraticCurveTo(bx - 100, by + 10, bx - 168, by - 6);
  ctx.closePath();
  const hull = ctx.createLinearGradient(0, by - 30, 0, by + 70);
  hull.addColorStop(0, "#8a4b2a"); hull.addColorStop(1, "#3d1e12");
  ctx.fillStyle = hull; ctx.fill();
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = "rgba(255,220,160,0.5)"; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(bx - 130 + i * 8, by + 16 + i * 13);
    ctx.quadraticCurveTo(bx + 30, by + 30 + i * 13, bx + 168 - i * 16, by + 2 + i * 13);
    ctx.stroke();
  }
  // mast, sail pennant and hanging lanterns
  ctx.strokeStyle = "#2e1a10"; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(bx - 74, by + 8); ctx.lineTo(bx - 74, by - 176); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx - 74, by - 176);
  ctx.quadraticCurveTo(bx - 6, by - 150 + Math.sin(t * 3) * 5, bx + 44, by - 168);
  ctx.quadraticCurveTo(bx - 16, by - 128, bx - 74, by - 116);
  ctx.closePath(); ctx.fillStyle = "#ef476f"; ctx.fill();
  drawLantern(ctx, bx - 128, by - 58, t, 0.9);
  drawLantern(ctx, bx + 178, by - 66, t + 2, 1.05);
  drawLantern(ctx, bx - 74, by - 196, t + 4, 0.8);
  // angler: cloak, hat, arms to the rod
  const ax = bx + 66, ay = by - 8;
  ctx.beginPath();
  ctx.moveTo(ax - 30, ay + 12);
  ctx.quadraticCurveTo(ax - 26, ay - 74, ax + 2, ay - 88);
  ctx.quadraticCurveTo(ax + 34, ay - 72, ax + 34, ay + 12);
  ctx.closePath(); ctx.fillStyle = "#14532d"; ctx.fill();
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.beginPath(); ctx.arc(ax + 3, ay - 104, 21, 0, Math.PI * 2);
  ctx.fillStyle = "#f2c49b"; ctx.fill();
  ctx.beginPath(); ctx.ellipse(ax + 3, ay - 120, 40, 11, -0.08, 0, Math.PI * 2);
  ctx.fillStyle = "#b45309"; ctx.fill();
  ctx.beginPath(); ctx.arc(ax + 3, ay - 124, 22, Math.PI, Math.PI * 2);
  ctx.fillStyle = "#92400e"; ctx.fill();
  ctx.strokeStyle = "#0f3d22"; ctx.lineWidth = 13; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(ax + 16, ay - 62); ctx.lineTo(ax + 66, ay - 44); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 12, ay - 48); ctx.lineTo(ax + 52, ay - 30); ctx.stroke();
  // rod: a bending quadratic, tip returned for the line
  const gripX = ax + 58, gripY = ay - 38;
  const lean = charging ? -46 : 0;
  const tipX = gripX + 252 + lean, tipY = gripY - 196 + rodBend * 1.15;
  const ctrlX = gripX + 150, ctrlY = gripY - 178 + rodBend * 0.35;
  ctx.strokeStyle = "#3b2314"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(gripX - 34, gripY + 22);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY); ctx.stroke();
  ctx.strokeStyle = "rgba(255,209,102,0.85)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(gripX - 34, gripY + 22);
  ctx.quadraticCurveTo(ctrlX, ctrlY - 3, tipX, tipY - 3); ctx.stroke();
  ctx.beginPath(); ctx.arc(gripX + 8, gripY + 8, 13, 0, Math.PI * 2);
  ctx.fillStyle = "#ffd166"; ctx.fill(); ctx.strokeStyle = "#7a3418"; ctx.stroke();
  return { tipX, tipY, boatX: bx, boatY: by, gripX, gripY };
}

export function drawFish(ctx, species, x, y, len, angle, t, flip = 1) {
  const h = len * 0.34;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle); ctx.scale(flip, 1);
  const wag = Math.sin(t * 9 + x * 0.02) * len * 0.05;
  // tail fin
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.66, -h * 0.95 + wag, -len * 0.6, -h * 0.12);
  ctx.quadraticCurveTo(-len * 0.72, wag * 0.4, -len * 0.6, h * 0.72 + wag);
  ctx.quadraticCurveTo(-len * 0.55, h * 0.3, -len * 0.42, 0);
  ctx.closePath(); ctx.fillStyle = species.fin; ctx.globalAlpha = 0.92; ctx.fill(); ctx.globalAlpha = 1;
  // body with a belly gradient
  const body = ctx.createLinearGradient(0, -h, 0, h);
  body.addColorStop(0, species.hue);
  body.addColorStop(0.62, species.hue);
  body.addColorStop(1, species.belly);
  ctx.beginPath();
  ctx.moveTo(-len * 0.46, 0);
  ctx.quadraticCurveTo(-len * 0.1, -h * 1.05, len * 0.3, -h * 0.62);
  ctx.quadraticCurveTo(len * 0.52, -h * 0.2, len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.52, h * 0.34, len * 0.26, h * 0.68);
  ctx.quadraticCurveTo(-len * 0.12, h * 1.02, -len * 0.46, 0);
  ctx.closePath(); ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = "rgba(10,8,24,0.55)"; ctx.lineWidth = Math.max(2, len * 0.012); ctx.stroke();
  // dorsal + pectoral fins
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -h * 0.82);
  ctx.quadraticCurveTo(len * 0.06, -h * 1.5, len * 0.24, -h * 0.66);
  ctx.quadraticCurveTo(len * 0.02, -h * 0.6, -len * 0.12, -h * 0.82);
  ctx.closePath(); ctx.fillStyle = species.fin; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(len * 0.12, h * 0.34);
  ctx.quadraticCurveTo(len * 0.02, h * 1.05, -len * 0.14, h * 0.92);
  ctx.quadraticCurveTo(len * 0.02, h * 0.5, len * 0.12, h * 0.34);
  ctx.closePath(); ctx.fillStyle = species.fin; ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1;
  // gill curve and scale arcs
  ctx.strokeStyle = "rgba(10,8,24,0.4)"; ctx.lineWidth = Math.max(1.6, len * 0.01);
  ctx.beginPath(); ctx.arc(len * 0.3, 0, h * 0.62, -1.1, 1.1); ctx.stroke();
  const rand = seeded(species.name.length * 31 + species.spots);
  for (let i = 0; i < 14; i++) {
    const sx = -len * 0.34 + rand() * len * 0.58;
    const sy = -h * 0.55 + rand() * h * 1.05;
    ctx.beginPath(); ctx.arc(sx, sy, len * 0.045, 0.2, Math.PI - 0.2); ctx.stroke();
  }
  // species spots
  ctx.fillStyle = species.fin;
  for (let i = 0; i < species.spots; i++) {
    const sx = -len * 0.36 + rand() * len * 0.66;
    const sy = -h * 0.6 + rand() * h * 1.15;
    ctx.beginPath(); ctx.arc(sx, sy, len * (0.02 + rand() * 0.028), 0, Math.PI * 2);
    ctx.globalAlpha = 0.75; ctx.fill(); ctx.globalAlpha = 1;
  }
  // eye and mouth: the hook goes here
  ctx.beginPath(); ctx.arc(len * 0.38, -h * 0.22, Math.max(2.6, len * 0.034), 0, Math.PI * 2);
  ctx.fillStyle = "#fff"; ctx.fill();
  ctx.beginPath(); ctx.arc(len * 0.395, -h * 0.22, Math.max(1.6, len * 0.02), 0, Math.PI * 2);
  ctx.fillStyle = "#10101c"; ctx.fill();
  ctx.strokeStyle = "#10101c"; ctx.lineWidth = Math.max(2, len * 0.014);
  ctx.beginPath(); ctx.arc(len * 0.5, h * 0.12, len * 0.05, 2.4, 4.4); ctx.stroke();
  ctx.restore();
  return { mouthX: x + Math.cos(angle) * len * 0.52 * flip, mouthY: y + Math.sin(angle) * len * 0.52 };
}

export function drawSplash(ctx, x, y, t, power = 1) {
  ctx.save();
  for (let ring = 0; ring < 3; ring++) {
    const r = (14 + ring * 20) * power + Math.sin(t * 5 + ring) * 3;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.28, 0, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(220,245,255,${0.75 - ring * 0.2})`;
    ctx.lineWidth = 3 - ring * 0.6; ctx.stroke();
  }
  const rand = seeded(Math.floor(x) + 5);
  for (let i = 0; i < 26; i++) {
    const a = -Math.PI * (0.12 + rand() * 0.76);
    const d = (18 + rand() * 58) * power;
    const px = x + Math.cos(a) * d;
    const py = y + Math.sin(a) * d * 0.85 + Math.sin(t * 8 + i) * 3;
    ctx.beginPath(); ctx.arc(px, py, 2 + rand() * 3.4, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(235,250,255,0.92)"; ctx.fill();
  }
  ctx.restore();
}

export function drawReeds(ctx, t, side = 1) {
  const rand = seeded(side > 0 ? 515 : 616);
  ctx.save(); ctx.lineCap = "round";
  for (let i = 0; i < 34; i++) {
    const x = side > 0 ? W - rand() * 150 : rand() * 90;
    const hgt = 90 + rand() * 170;
    const sway = Math.sin(t * 1.3 + i * 1.7) * 9;
    ctx.strokeStyle = i % 3 ? "rgba(38,92,64,0.92)" : "rgba(84,140,72,0.92)";
    ctx.lineWidth = 4 + rand() * 3;
    ctx.beginPath(); ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway * 0.4, H - hgt * 0.6, x + sway, H - hgt); ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillStyle = "#7a4a21";
      roundRect(ctx, x + sway - 5, H - hgt - 34, 10, 40, 5); ctx.fill();
    }
  }
  ctx.restore();
}
