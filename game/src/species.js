// Embermere species table: every fish is invented for this crater lake.
// depth is metres below the surface where it feeds; surge is how hard it runs;
// temper names the fight pattern the player must read, not mash through.
export const SPECIES = [
  { id: "ashminnow", name: "Ash Minnow", depth: [1, 4], kg: [0.2, 0.7], price: 6,
    rarity: "common", surge: 0.35, temper: "dart", hue: "#cfd8dc", belly: "#fff3d6", fin: "#ff9e57", spots: 0 },
  { id: "reedperch", name: "Reed Perch", depth: [2, 6], kg: [0.6, 1.8], price: 14,
    rarity: "common", surge: 0.5, temper: "dart", hue: "#7fb069", belly: "#f2e8a2", fin: "#386641", spots: 4 },
  { id: "emberkoi", name: "Ember Koi", depth: [3, 8], kg: [1.2, 3.4], price: 38,
    rarity: "uncommon", surge: 0.65, temper: "circle", hue: "#f4842c", belly: "#ffe8c2", fin: "#c1440e", spots: 7 },
  { id: "glasspike", name: "Glass Pike", depth: [5, 11], kg: [1.8, 4.6], price: 55,
    rarity: "uncommon", surge: 0.85, temper: "lunge", hue: "#9ad1d4", belly: "#eefafa", fin: "#3a7ca5", spots: 3 },
  { id: "sootcat", name: "Soot Catfish", depth: [8, 15], kg: [3, 8.5], price: 72,
    rarity: "uncommon", surge: 0.7, temper: "sulk", hue: "#4a4458", belly: "#b8a9c9", fin: "#241f31", spots: 0 },
  { id: "lanterneel", name: "Lantern Eel", depth: [10, 18], kg: [2.4, 6.2], price: 110,
    rarity: "rare", surge: 0.9, temper: "circle", hue: "#ffd166", belly: "#fff7ae", fin: "#ef476f", spots: 9 },
  { id: "cinderbass", name: "Cinder Bass", depth: [6, 13], kg: [2.8, 7.4], price: 96,
    rarity: "rare", surge: 1.0, temper: "lunge", hue: "#8c5e58", belly: "#f4d8b2", fin: "#5c374c", spots: 5 },
  { id: "moonmoth", name: "Moonmoth Ray", depth: [12, 20], kg: [4, 11], price: 165,
    rarity: "rare", surge: 0.8, temper: "sulk", hue: "#cdb4db", belly: "#fff0f6", fin: "#7b5ea7", spots: 11 },
  { id: "obsidiansturgeon", name: "Obsidian Sturgeon", depth: [15, 24], kg: [7, 18], price: 260,
    rarity: "epic", surge: 1.15, temper: "sulk", hue: "#2b2d42", belly: "#edf2f4", fin: "#ef233c", spots: 6 },
  { id: "phoenixcarp", name: "Phoenix Carp", depth: [4, 10], kg: [3.5, 9.5], price: 320,
    rarity: "epic", surge: 1.25, temper: "lunge", hue: "#ff5d3b", belly: "#ffd23f", fin: "#9d0208", spots: 13 },
  { id: "voidleviathan", name: "Little Void Leviathan", depth: [18, 28], kg: [12, 30], price: 650,
    rarity: "legendary", surge: 1.45, temper: "circle", hue: "#3a0ca3", belly: "#b5179e", fin: "#4cc9f0", spots: 17 },
  { id: "dawnchoir", name: "Dawn Choir Trout", depth: [2, 7], kg: [1, 3], price: 210,
    rarity: "epic", surge: 1.05, temper: "dart", hue: "#ffb4a2", belly: "#fff1e6", fin: "#6d6875", spots: 21 },
];

// Four fishing spots: place, depth band and the hour each one wakes up.
export const SPOTS = [
  { id: "shallows", name: "Ember Shallows", depth: [1, 8], bonus: 1.0, note: "warm stones, honest fish",
    sky: ["#ff9e5e", "#5b2a6e"], water: ["#7a3b5e", "#1d2a52"] },
  { id: "reeds", name: "Reed Narrows", depth: [2, 13], bonus: 1.15, note: "pike hide in the green doors",
    sky: ["#f7c873", "#3d5a80"], water: ["#2a6f6a", "#12263f"] },
  { id: "glassdeep", name: "The Glass Deep", depth: [8, 28], bonus: 1.4, note: "drop past the lantern light",
    sky: ["#6d597a", "#14213d"], water: ["#1d3557", "#050814"] },
  { id: "market", name: "Lantern Market Dock", depth: [3, 18], bonus: 1.25, note: "buyers watch every splash",
    sky: ["#ff7b54", "#2b1055"], water: ["#5e2b6e", "#101a3a"] },
];

// How each temperament fights, in words the help screen can quote.
export const TEMPER_NOTES = {
  dart: "quick sideways darts, low tension, easy to slack",
  circle: "wide circles, steady pull, stamina drains evenly",
  lunge: "sudden lunges: ease off or the line sings",
  sulk: "sits deep and heavy, then one long run",
};

export function rarityWeight(rarity, lureLevel) {
  const base = { common: 46, uncommon: 27, rare: 15, epic: 7, legendary: 2 };
  const lift = 1 + lureLevel * 0.55;
  return rarity === "common" ? base[rarity] : base[rarity] * lift;
}

export function pickSpecies(spot, lureDepth, lureLevel, rand) {
  const pool = SPECIES.filter((s) => s.depth[1] >= spot.depth[0] && s.depth[0] <= spot.depth[1]);
  const weighted = pool.map((s) => {
    const mid = (s.depth[0] + s.depth[1]) / 2;
    const near = Math.max(0.12, 1 - Math.abs(mid - lureDepth) / 16);
    return { s, w: rarityWeight(s.rarity, lureLevel) * near };
  });
  let total = weighted.reduce((a, b) => a + b.w, 0);
  let roll = rand() * total;
  for (const entry of weighted) { roll -= entry.w; if (roll <= 0) return entry.s; }
  return weighted[weighted.length - 1].s;
}

export function rollCatch(species, spot, rand) {
  const t = Math.pow(rand(), 1.35);
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * t;
  const trophy = t > 0.92;
  const coins = Math.round(species.price * (0.55 + kg / species.kg[1]) * spot.bonus * (trophy ? 1.6 : 1));
  return { species, kg: Math.round(kg * 10) / 10, coins, trophy };
}
