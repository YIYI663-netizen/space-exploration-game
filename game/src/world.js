// world.js — the Veil Reach star chart: fixed hand-placed worlds with original
// names and discoveries, plus a seeded field of background stars and caches.
// Nothing here knows about the ship or the rules; it only describes the map.

export const WORLD_WIDTH = 2600;
export const WORLD_HEIGHT = 1800;

/** Small deterministic PRNG so every chart (and every screenshot) is the same. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const WORLD_DEFS = [
  { name: 'Kharis', kind: 'Ember world', x: 640, y: 400, r: 34, hue: '#e2703a',
    found: 'Glass dunes sing under the wind; a buried cistern still holds coolant.',
    ore: 6, data: 1, fuel: 10 },
  { name: "Pell's Anvil", kind: 'Forge rock', x: 1180, y: 280, r: 26, hue: '#b8c4ce',
    found: 'A natural anvil of nickel-iron, scarred by a thousand hammering impacts.',
    ore: 14, data: 0, fuel: 0 },
  { name: 'Ondine', kind: 'Ocean world', x: 960, y: 1280, r: 42, hue: '#3f8fd2',
    found: 'Lantern fish rise to the probe light spelling old distress patterns.',
    ore: 0, data: 3, fuel: 6 },
  { name: 'Threnody', kind: 'Ice giant', x: 1620, y: 680, r: 46, hue: '#a8d8ea',
    found: 'A frozen choir: methane bells tolling inside a crevasse, perfectly in tune.',
    ore: 4, data: 2, fuel: 0 },
  { name: 'Vesperine', kind: 'Jungle world', x: 1420, y: 1380, r: 36, hue: '#58b368',
    found: 'Canopy moths the size of sails follow the ship, curious and unafraid.',
    ore: 0, data: 2, fuel: 8 },
  { name: 'Cobalt Verge', kind: 'Metallic shard', x: 2080, y: 360, r: 30, hue: '#7f7fd5',
    found: 'A compass graveyard: every needle on the surface points at our ship.',
    ore: 10, data: 1, fuel: 0 },
  { name: "Widow's Lantern", kind: 'Gas giant', x: 2260, y: 1020, r: 54, hue: '#c9a86a',
    found: 'A storm lantern lit for a century: someone keeps refuelling the beacon.',
    ore: 0, data: 4, fuel: 12 },
  { name: 'Mirrow Deep', kind: 'Dark world', x: 2420, y: 1560, r: 28, hue: '#5a6b7a',
    found: 'The surface is a perfect mirror. Our reflection waved first.',
    ore: 8, data: 3, fuel: 0 },
];

export function buildWorld(seed = 7) {
  const rand = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({ x: rand() * WORLD_WIDTH, y: rand() * WORLD_HEIGHT, r: rand() * 1.6 + 0.4, tw: rand() * 6.28 });
  }
  const planets = WORLD_DEFS.map((d, i) => ({ ...d, id: i, surveyed: false }));
  const station = { name: 'Waypoint Anchor', x: 300, y: 900, r: 30 };
  const caches = [
    { x: 1240, y: 880, r: 12, fuel: 22, taken: false },
    { x: 1980, y: 1420, r: 12, fuel: 22, taken: false },
  ];
  return { width: WORLD_WIDTH, height: WORLD_HEIGHT, stars, planets, station, caches };
}

/** Straight-line distance between two points on the chart. */
export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}
