// Lantern Tide field guide: every species, spot, bait and rod the day offers.
// Pure data plus the weighted pick that decides who is circling the bobber.

export const SPECIES = [
  { id: "minnow",   name: "Pebble Minnow",    rarity: 1, kg: [0.05, 0.4],  coins: 4,   fight: 0.25, body: "#b9c4c9", belly: "#e8ece7", fin: "#7d8b91", mark: "plain",  depth: 0.25 },
  { id: "dace",     name: "Copper Dace",      rarity: 1, kg: [0.2, 0.9],   coins: 7,   fight: 0.35, body: "#c97e4a", belly: "#f2d7ae", fin: "#8a4f27", mark: "stripe", depth: 0.35 },
  { id: "perch",    name: "Reed Perch",       rarity: 2, kg: [0.4, 1.6],   coins: 12,  fight: 0.45, body: "#7fae56", belly: "#e9e6b8", fin: "#d98a3d", mark: "bars",   depth: 0.45 },
  { id: "carp",     name: "Ember Carp",       rarity: 2, kg: [0.8, 3.2],   coins: 16,  fight: 0.55, body: "#d98a4b", belly: "#f6dfba", fin: "#a85a2c", mark: "scales", depth: 0.6 },
  { id: "trout",    name: "Moonfin Trout",    rarity: 3, kg: [0.6, 2.4],   coins: 26,  fight: 0.65, body: "#6f9fc4", belly: "#eef3f0", fin: "#46688a", mark: "spots",  depth: 0.5 },
  { id: "catfish",  name: "Velvet Catfish",   rarity: 3, kg: [1.5, 5.5],   coins: 34,  fight: 0.75, body: "#5c5a78", belly: "#b9b4cc", fin: "#3d3b55", mark: "whiskers", depth: 0.85 },
  { id: "pike",     name: "Bramble Pike",     rarity: 4, kg: [1.2, 4.8],   coins: 48,  fight: 0.85, body: "#4e7d5a", belly: "#dfe8c8", fin: "#2f5138", mark: "snout",  depth: 0.55 },
  { id: "gar",      name: "Glass Gar",        rarity: 4, kg: [0.9, 3.0],   coins: 62,  fight: 0.8,  body: "#a8d8d2", belly: "#f4fbf7", fin: "#5d9a94", mark: "snout",  depth: 0.4 },
  { id: "eel",      name: "Lantern Eel",      rarity: 5, kg: [0.7, 2.6],   coins: 95,  fight: 0.95, body: "#3a4a7a", belly: "#ffd98a", fin: "#ffb84d", mark: "glow",   depth: 0.9 },
  { id: "singer",   name: "The Tide Singer",  rarity: 6, kg: [3.0, 9.0],   coins: 220, fight: 1.15, body: "#8a5fb0", belly: "#ffe9f4", fin: "#ffd166", mark: "glow",   depth: 0.7 },
];

export const SPOTS = [
  { id: "reeds",   name: "Reed Shallows", blurb: "Warm, shallow, forgiving. Perch hide in the green.",
    table: { minnow: 30, dace: 26, perch: 24, carp: 12, trout: 5, catfish: 3 } },
  { id: "pier",    name: "Lantern Pier",  blurb: "Lantern light draws carp and curious trout.",
    table: { dace: 18, perch: 18, carp: 24, trout: 18, catfish: 10, pike: 8, gar: 4 } },
  { id: "channel", name: "Moon Channel",  blurb: "Deep and cold. What glows down there is worth the wait.",
    table: { trout: 16, catfish: 20, pike: 18, gar: 14, eel: 16, carp: 8, singer: 3, perch: 5 } },
];

export const BAITS = [
  { id: "crumb", name: "Crumb Ball",  price: 0,  rareBoost: 0,    biteSpeed: 1.0,  blurb: "Free, humble, honest." },
  { id: "worm",  name: "Garden Worm", price: 3,  rareBoost: 0.7,  biteSpeed: 1.25, blurb: "Everything likes a worm." },
  { id: "glow",  name: "Glow Lure",   price: 9,  rareBoost: 1.8,  biteSpeed: 1.1,  blurb: "A false lantern for deep water." },
];

export const RODS = [
  { id: "twig",   name: "Willow Twig",  price: 0,   tensionCap: 1.0,  reelRate: 1.0,  blurb: "Bends like it means it." },
  { id: "ash",    name: "Ashwood Rod",  price: 60,  tensionCap: 1.25, reelRate: 1.2,  blurb: "Steadier hands, longer casts." },
  { id: "brass",  name: "Brass Reel",   price: 160, tensionCap: 1.55, reelRate: 1.45, blurb: "Sings when a singer pulls." },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// Weighted pick: spot table, tilted by bait rarity boost and by dusk
// (rare fish wake as the light fails). rng is a function returning [0,1).
export function pickSpecies(spot, bait, dusk01, rng) {
  let total = 0;
  const weights = [];
  for (const [id, base] of Object.entries(spot.table)) {
    const sp = speciesById(id);
    const tilt = 1 + (sp.rarity - 1) * (bait.rareBoost * 0.45 + dusk01 * 0.35);
    const w = base * tilt;
    weights.push([sp, w]);
    total += w;
  }
  let roll = rng() * total;
  for (const [sp, w] of weights) {
    roll -= w;
    if (roll <= 0) return sp;
  }
  return weights[weights.length - 1][0];
}

export function rollWeight(species, rng) {
  const [lo, hi] = species.kg;
  const t = Math.pow(rng(), 1.6); // most fish modest, a few are stories
  return Math.round((lo + (hi - lo) * t) * 100) / 100;
}

export function coinValue(species, kg, combo) {
  const sizeBonus = 1 + (kg - species.kg[0]) / Math.max(0.1, species.kg[1] - species.kg[0]);
  const comboBonus = 1 + Math.min(combo, 8) * 0.08;
  return Math.max(1, Math.round(species.coins * sizeBonus * comboBonus));
}

export function rarityStars(rarity) {
  return "★".repeat(rarity) + "☆".repeat(Math.max(0, 6 - rarity));
}
