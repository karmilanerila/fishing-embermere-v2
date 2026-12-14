// Embermere world state: one dusk on the crater lake. Coins, the catch log,
// gear that changes the cast, and the day-worth tally the market reads aloud.
import { SPOTS } from "./species.js";

export const DAY_SECONDS = 210;

export const GEAR = [
  { id: "rod", name: "Emberwood Rod", icon: "ROD", max: 4, base: 90,
    blurb: "longer cast, gentler tension climb",
    effect: (lvl) => `cast +${lvl * 14}% · control +${lvl * 12}%` },
  { id: "line", name: "Spider-Silk Line", icon: "LINE", max: 4, base: 80,
    blurb: "holds in the red far longer before it sings",
    effect: (lvl) => `snap limit ${100 + lvl * 16}` },
  { id: "lure", name: "Glowmoth Lure", icon: "LURE", max: 4, base: 110,
    blurb: "rare mouths rise to the little lantern",
    effect: (lvl) => `rare pull x${(1 + lvl * 0.55).toFixed(2)}` },
  { id: "lantern", name: "Market Lantern", icon: "LAMP", max: 3, base: 130,
    blurb: "buyers pay more for fish they can see shine",
    effect: (lvl) => `sale price +${lvl * 18}%` },
];

export function createGame() {
  return {
    phase: "aim",           // aim | charging | cast | sinking | bite | fight | caught | shop | map | over
    paused: false, help: false, muted: false,
    spotIndex: 0, dayLeft: DAY_SECONDS, elapsed: 0,
    coins: 40, earned: 0, casts: 0, hooked: 0, lost: 0,
    log: [], bestKg: 0, bestName: "—",
    gear: { rod: 0, line: 0, lure: 0, lantern: 0 },
    aimX: 900, aimY: WATER_LINE, power: 0, powerDir: 1,
    lure: null, biteAt: 0, biteWindow: 0, nibbles: 0,
    fight: null, lastCatch: null, message: "Hold SPACE or mouse — charge the cast",
    messageUntil: 6, shake: 0, flash: 0, particles: [],
    mouse: { x: 900, y: 360, down: false },
    shot: 0, seed: 1,
  };
}

export const WATER_LINE = 318;

export function spotOf(game) { return SPOTS[game.spotIndex]; }

export function gearPrice(game, gear) {
  const lvl = game.gear[gear.id];
  return lvl >= gear.max ? null : Math.round(gear.base * Math.pow(1.85, lvl));
}

export function buyGear(game, index) {
  const gear = GEAR[index];
  if (!gear) return "No such gear on the stall";
  const price = gearPrice(game, gear);
  if (price === null) return `${gear.name} is already the finest on the lake`;
  if (game.coins < price) return `Need ${price} coins for ${gear.name}`;
  game.coins -= price;
  game.gear[gear.id] += 1;
  return `${gear.name} level ${game.gear[gear.id]} — ${gear.effect(game.gear[gear.id])}`;
}

export function addCatch(game, caught) {
  const lampBonus = 1 + game.gear.lantern * 0.18;
  const paid = Math.round(caught.coins * lampBonus);
  const entry = { ...caught, coins: paid, spot: spotOf(game).name,
    at: Math.max(0, DAY_SECONDS - game.dayLeft) };
  game.log.unshift(entry);
  game.coins += paid;
  game.earned += paid;
  if (entry.kg > game.bestKg) { game.bestKg = entry.kg; game.bestName = entry.species.name; }
  return entry;
}

export function dayWorth(game) {
  const fishValue = game.log.reduce((sum, e) => sum + e.coins, 0);
  const gearValue = GEAR.reduce((sum, g) => sum + game.gear[g.id] * g.base, 0);
  return { fishValue, gearValue, purse: game.coins, total: fishValue + game.coins };
}

export function speciesSeen(game) {
  return new Set(game.log.map((e) => e.species.id)).size;
}

export function gradeDay(game) {
  const worth = dayWorth(game).total;
  if (worth >= 1600) return { grade: "S", title: "Lantern Legend of Embermere" };
  if (worth >= 1000) return { grade: "A", title: "Market Favourite" };
  if (worth >= 620) return { grade: "B", title: "Steady Dusk Angler" };
  if (worth >= 320) return { grade: "C", title: "Warm Stones, Honest Fish" };
  return { grade: "D", title: "The Lake Keeps Its Secrets" };
}

export function clockLabel(game) {
  const left = Math.max(0, Math.ceil(game.dayLeft));
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const part = game.dayLeft > DAY_SECONDS * 0.66 ? "Golden hour"
    : game.dayLeft > DAY_SECONDS * 0.33 ? "Ember dusk" : "Lantern night";
  return { mm, ss, part, night: 1 - Math.max(0, game.dayLeft) / DAY_SECONDS };
}

export function say(game, message, seconds = 3.2) {
  game.message = message;
  game.messageUntil = game.elapsed + seconds;
}

export function burst(game, x, y, color, count = 22, speed = 130) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random());
    game.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0.7 + Math.random() * 0.7, color, r: 2 + Math.random() * 3.5 });
  }
}

export function stepParticles(game, dt) {
  for (const p of game.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
}
