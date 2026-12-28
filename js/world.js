import { BUILDS } from './builds.js';
import { THINGS, THING_END, thingBlock } from './furniture.js';

export const SX = 96, SY = 40, SZ = 96, WATER_LEVEL = 8;

export const BLOCK = { AIR: 0, GRASS: 1, DIRT: 2, STONE: 3, SAND: 4, WOOD: 5, LEAVES: 6, PLANK: 7, BEDROCK: 8,
  GOLD: 9, CHEST: 10, GLASS: 11, BRICK: 12, RED: 13, BLUE: 14, YELLOW: 15, RAINBOW: 16, GLOW: 17, WATER: 18, SNOW: 19, FLOWER: 20,
  EMERALD: 21, DIAMOND: 22, APPLE: 23, ORANGE: 24, TUFT: 25,
  LAVA: 26, CANDY: 27, MINT: 28, CANE: 29, MOONROCK: 30, BASALT: 31, CORAL: 32, CHOC: 33,
  ORANGEW: 34, GREENW: 35, PURPLEW: 36 };
export const BLOCK_COUNT = THING_END; // ordinary blocks, then household things

const SOFT = new Set([BLOCK.AIR, BLOCK.WATER, BLOCK.FLOWER, BLOCK.APPLE, BLOCK.ORANGE, BLOCK.TUFT, BLOCK.LAVA]);
THINGS.forEach(([, , soft], i) => { if (soft) for (let d = 0; d < 4; d++) SOFT.add(thingBlock(i, d)); });
export const walkThrough = b => SOFT.has(b);

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function noise2(seed) {
  const h = (x, z) => rng(Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ seed)();
  const s = t => t * t * (3 - 2 * t);
  return (x, z) => {
    const x0 = Math.floor(x), z0 = Math.floor(z), fx = s(x - x0), fz = s(z - z0);
    const a = h(x0, z0) + (h(x0 + 1, z0) - h(x0, z0)) * fx;
    const b = h(x0, z0 + 1) + (h(x0 + 1, z0 + 1) - h(x0, z0 + 1)) * fx;
    return a + (b - a) * fz;
  };
}

// Two islands with sea between them: home, and a smaller snowy one to bridge to.
export const HOME = { x: 34, z: 48, r: 31 }, FAR = { x: 80, z: 48, r: 14 };

export class World {
  constructor(seed, edits = [], place = 'home') {
    this.seed = seed >>> 0;
    this.place = place;
    this.extraIsles = place === 'home' ? [FAR] : [];
    this.data = new Uint8Array(SX * SY * SZ);
    this.changed = new Map();
    if (place === 'home') this.generate(); else generatePlace(this);
    this.pristine = this.data.slice(); // portals stand on the untouched ground
    for (const [i, b] of edits) {
      if (Number.isInteger(i) && i >= SX * SZ && i < this.data.length && Number.isInteger(b) && b >= 0 && b < BLOCK_COUNT) {
        this.data[i] = b; this.changed.set(i, b);
      }
    }
  }
  index(x, y, z) { return x + SX * (z + SZ * y); }
  inside(x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < SX && y < SY && z < SZ; }
  get(x, y, z) { return this.inside(x, y, z) ? this.data[this.index(x, y, z)] : BLOCK.AIR; }
  solid(x, y, z) {
    if (x < 0 || z < 0 || x >= SX || z >= SZ) return true; // invisible wall at the edge
    return !walkThrough(this.get(x, y, z));
  }
  set(x, y, z, b) {
    if (!this.inside(x, y, z) || y === 0) return false;
    const i = this.index(x, y, z);
    this.data[i] = b; this.changed.set(i, b);
    return true;
  }
  edits() { return [...this.changed]; }
  top(x, z) { for (let y = SY - 1; y >= 0; y--) if (this.solid(x, y, z)) return y; return 0; }

  // highest natural ground, ignoring trees and anything built since
  ground(x, z) {
    for (let y = SY - 1; y > 0; y--) {
      const b = this.pristine[this.index(x, y, z)];
      if (!walkThrough(b) && b !== BLOCK.WOOD && b !== BLOCK.LEAVES && b !== BLOCK.CHEST && b !== BLOCK.CANE && b !== BLOCK.CANDY) return y;
    }
    return 0;
  }

  generate() {
    const rand = rng(this.seed), n = noise2(this.seed);
    const put = (x, y, z, b) => { if (this.inside(x, y, z)) this.data[this.index(x, y, z)] = b; };
    for (let x = 0; x < SX; x++) for (let z = 0; z < SZ; z++) {
      let height = 4, snowy = false;
      for (const isle of [HOME, FAR]) {
        const d = Math.hypot(x - isle.x, z - isle.z) / isle.r;
        if (d >= 1) continue;
        const rise = Math.min(1, (1 - d) * 2.2);
        const h = 4 + Math.round(rise * (7 + n(x / 11, z / 11) * 8 + n(x / 4, z / 4) * 2));
        if (h > height) { height = h; snowy = isle === FAR; }
      }
      for (let y = 0; y <= Math.max(height, WATER_LEVEL); y++) {
        let b = BLOCK.STONE;
        if (y === 0) b = BLOCK.BEDROCK;
        else if (y > height) b = BLOCK.WATER;
        else if (y === height) b = height <= WATER_LEVEL + 1 ? BLOCK.SAND : snowy ? BLOCK.SNOW : BLOCK.GRASS;
        else if (y > height - 4) b = height <= WATER_LEVEL + 1 ? BLOCK.SAND : BLOCK.DIRT;
        put(x, y, z, b);
      }
    }
    const pick = isle => {
      const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * isle.r * 0.7;
      return [Math.round(isle.x + Math.cos(a) * d), Math.round(isle.z + Math.sin(a) * d)];
    };
    const sx = HOME.x, sz = HOME.z;
    // trees and flowers
    for (let i = 0; i < 70; i++) {
      const [x, z] = pick(i < 58 ? HOME : FAR), y = this.top(x, z), ground = this.get(x, y, z);
      if ((ground !== BLOCK.GRASS && ground !== BLOCK.SNOW) || Math.hypot(x - sx, z - sz) < 8) continue;
      const tall = 3 + Math.floor(rand() * 2);
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 0; dy <= 2; dy++) {
        const r = dy === 2 ? 1 : 2;
        if (Math.abs(dx) <= r && Math.abs(dz) <= r && !(Math.abs(dx) === r && Math.abs(dz) === r)
          && this.get(x + dx, y + tall + dy, z + dz) === BLOCK.AIR) put(x + dx, y + tall + dy, z + dz, BLOCK.LEAVES);
      }
      for (let dy = 1; dy <= tall; dy++) put(x, y + dy, z, BLOCK.WOOD);
      // fruit hanging under the edge of the leaves
      const fruit = i % 3 === 0 ? BLOCK.ORANGE : BLOCK.APPLE;
      for (const [dx, dz] of [[2, 0], [-2, 1], [0, 2], [1, -2], [-1, -1]]) {
        const fy = y + tall - 1;
        if (rand() < 0.75 && this.get(x + dx, fy, z + dz) === BLOCK.AIR && this.get(x + dx, fy + 1, z + dz) === BLOCK.LEAVES) put(x + dx, fy, z + dz, fruit);
      }
    }
    for (let i = 0; i < 420; i++) {
      const [x, z] = pick(HOME), y = this.top(x, z);
      if (this.get(x, y, z) === BLOCK.GRASS && this.get(x, y + 1, z) === BLOCK.AIR) put(x, y + 1, z, BLOCK.TUFT);
    }
    for (let i = 0; i < 120; i++) {
      const [x, z] = pick(HOME), y = this.top(x, z);
      if (this.get(x, y, z) === BLOCK.GRASS && this.get(x, y + 1, z) === BLOCK.AIR) put(x, y + 1, z, BLOCK.FLOWER);
    }
    // caves: a few wandering tunnels, with gold in their floors
    for (let c = 0; c < 4; c++) {
      let [x, z] = pick(HOME), y = this.top(x, z), angle = rand() * Math.PI * 2;
      for (let step = 0; step < 26; step++) {
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
          const bx = Math.round(x) + dx, by = Math.round(y) + dy, bz = Math.round(z) + dz;
          const b = this.get(bx, by, bz);
          if (by > 1 && b !== BLOCK.WATER && b !== BLOCK.AIR && Math.hypot(bx - sx, bz - sz) > 3) put(bx, by, bz, BLOCK.AIR);
        }
        if (step % 4 === 3) {
          const bx = Math.round(x), by = Math.round(y) - 2, bz = Math.round(z);
          if (this.get(bx, by, bz) === BLOCK.STONE) put(bx, by, bz, BLOCK.GOLD);
        }
        angle += (rand() - 0.5) * 1.2;
        x += Math.cos(angle) * 1.2; z += Math.sin(angle) * 1.2;
        y = Math.max(WATER_LEVEL + 1, y - (step < 10 ? 0.6 : 0));
      }
    }
    // extra gold buried in stone, so there is always enough
    for (let placed = 0, tries = 0; placed < 14 && tries < 4000; tries++) {
      const [x, z] = pick(HOME), y = 2 + Math.floor(rand() * 12);
      if (this.get(x, y, z) === BLOCK.STONE) { put(x, y, z, BLOCK.GOLD); placed++; }
    }
    // gems in small clusters: emeralds part way down, diamonds right at the bottom
    const vein = (b, total, low, high) => {
      for (let placed = 0, tries = 0; placed < total && tries < 6000; tries++) {
        let [x, z] = pick(HOME);
        const y = low + Math.floor(rand() * (high - low + 1));
        for (let k = 0; k < 3 && placed < total; k++, x++) if (this.get(x, y, z) === BLOCK.STONE) { put(x, y, z, b); placed++; }
      }
    };
    vein(BLOCK.EMERALD, 40, 2, 10);
    vein(BLOCK.DIAMOND, 32, 1, 5);
    // treasure chests on the surface: four at home, two on the far island
    for (let placed = 0, tries = 0; placed < 6 && tries < 600; tries++) {
      const [x, z] = pick(placed < 4 ? HOME : FAR), y = this.top(x, z);
      const g = this.get(x, y, z);
      if (this.get(x, y + 1, z) === BLOCK.APPLE || this.get(x, y + 1, z) === BLOCK.ORANGE || g === BLOCK.WOOD || g === BLOCK.LEAVES || g === BLOCK.CHEST || y <= WATER_LEVEL || Math.hypot(x - sx, z - sz) < 8) continue;
      put(x, y + 1, z, BLOCK.CHEST); placed++;
    }
    // flat grass where players appear
    const floor = Math.max(this.top(sx, sz), WATER_LEVEL + 2);
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
      for (let y = 1; y < SY; y++) {
        if (y > floor) put(sx + dx, y, sz + dz, BLOCK.AIR);
        else if (y === floor) put(sx + dx, y, sz + dz, BLOCK.GRASS);
        else if (this.get(sx + dx, y, sz + dz) === BLOCK.AIR) put(sx + dx, y, sz + dz, BLOCK.DIRT);
      }
    }
    this.spawn = { x: sx + 0.5, y: floor + 1, z: sz + 0.5 };
  }
}

// The other places: one island each, with a flat middle for the start and the portals.
const SHAPES = {
  shark: { r: 24, sea: 2, liquid: BLOCK.WATER, flat: 10, top: BLOCK.SAND, under: BLOCK.SAND },
  critter: { r: 36, sea: 4, liquid: BLOCK.WATER, flat: 11, top: BLOCK.GRASS, under: BLOCK.DIRT, hills: 7 },
  portal: { r: 30, sea: 4, liquid: BLOCK.WATER, flat: 11, top: BLOCK.STONE, under: BLOCK.STONE, hills: 0 },
  candy: { r: 36, sea: 4, liquid: BLOCK.WATER, flat: 11, top: BLOCK.CANDY, under: BLOCK.CHOC, hills: 6 },
  moon: { r: 200, sea: 4, liquid: 0, flat: 11, top: BLOCK.MOONROCK, under: BLOCK.MOONROCK, hills: 3 },
  lava: { r: 34, sea: 4, liquid: BLOCK.LAVA, flat: 11, top: BLOCK.BASALT, under: BLOCK.BASALT, hills: 4 },
  asteroid: { r: 40, sea: 4, liquid: 0, flat: 29, top: BLOCK.MOONROCK, under: BLOCK.BASALT, hills: 4, built: true },
  // no ground of its own: the build raises a rock out of the sea
  skyhouse: { r: 0, sea: 4, liquid: BLOCK.WATER, flat: 29, top: BLOCK.SAND, under: BLOCK.SAND, built: true },
  cloud: { r: 0, sea: 4, liquid: BLOCK.WATER, flat: 29, top: BLOCK.SAND, under: BLOCK.SAND, built: true }, // floats above the sea
  turtle: { r: 0, sea: 4, liquid: BLOCK.WATER, flat: 29, top: BLOCK.SAND, under: BLOCK.SAND, built: true }, // the island is a turtle
  ...Object.fromEntries(Object.entries({
    dino: [BLOCK.GRASS, BLOCK.DIRT, 4], snow: [BLOCK.SNOW, BLOCK.DIRT, 3], princess: [BLOCK.GRASS, BLOCK.DIRT, 0],
    farm: [BLOCK.GRASS, BLOCK.DIRT, 0], food: [BLOCK.GRASS, BLOCK.DIRT, 0], laser: [BLOCK.BASALT, BLOCK.BASALT, 0],
    monster: [BLOCK.GRASS, BLOCK.DIRT, 5], funfair: [BLOCK.GRASS, BLOCK.DIRT, 0], christmas: [BLOCK.SNOW, BLOCK.DIRT, 0],
    giant: [BLOCK.GRASS, BLOCK.DIRT, 0], dragon: [BLOCK.GRASS, BLOCK.DIRT, 3], rainbow: [BLOCK.GRASS, BLOCK.DIRT, 0], car: [BLOCK.GRASS, BLOCK.DIRT, 0],
    chomper: [BLOCK.GRASS, BLOCK.DIRT, 0],
    tornado: [BLOCK.GRASS, BLOCK.DIRT, 0],
  }).map(([place, [top, under, hills]]) => [place, { r: 38, sea: 4, liquid: BLOCK.WATER, flat: 29, top, under, hills, built: true }])),
};
const LEVEL = WATER_LEVEL + 2; // height of the flat middle

function generatePlace(w) {
  const place = w.place, shape = SHAPES[place];
  const rand = rng(w.seed + place.length * 1009 + place.charCodeAt(0)), n = noise2(w.seed ^ place.charCodeAt(1));
  const cx = 48, cz = 48;
  const put = (x, y, z, b) => { if (w.inside(x, y, z) && y > 0) w.data[w.index(x, y, z)] = b; };
  for (let x = 0; x < SX; x++) for (let z = 0; z < SZ; z++) {
    const d = Math.hypot(x - cx, z - cz);
    let h = shape.sea;
    if (d < shape.r) {
      // a gentle beach: about one block up for each block inland
      const rise = Math.min(1, (shape.r - d) / (LEVEL - shape.sea + 1));
      const bumps = d > shape.flat + 2 ? Math.round(n(x / 8, z / 8) * (shape.hills || 0) * Math.min(1, (d - shape.flat - 2) / 6)) : 0;
      h = shape.sea + Math.round(rise * (LEVEL - shape.sea)) + (rise === 1 ? bumps : 0);
    }
    w.data[w.index(x, 0, z)] = BLOCK.BEDROCK;
    for (let y = 1; y <= Math.max(h, shape.liquid ? WATER_LEVEL : 0); y++)
      put(x, y, z, y > h ? shape.liquid : y === h ? (h <= WATER_LEVEL + 1 && shape.liquid === BLOCK.WATER ? BLOCK.SAND : shape.top) : y > h - 4 ? shape.under : BLOCK.STONE);
  }
  // a random spot away from the middle
  const pick = (min, max) => {
    const a = rand() * Math.PI * 2, d = min + rand() * (max - min);
    return [Math.round(cx + Math.cos(a) * d), Math.round(cz + Math.sin(a) * d)];
  };
  const tower = (x, z, height, b, cap) => {
    const y = w.top(x, z);
    for (let i = 1; i <= height; i++) put(x, y + i, z, b);
    if (cap) put(x, y + height + 1, z, cap);
    return y + height;
  };
  const ball = (x, y, z, r, b) => {
    for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++)
      if (dx * dx + dy * dy + dz * dz <= r * r + 1 && w.get(x + dx, y + dy, z + dz) === BLOCK.AIR) put(x + dx, y + dy, z + dz, b);
  };
  const chests = count => { for (let i = 0; i < count; i++) { const [x, z] = pick(13, Math.min(shape.r - 6, 30)), y = w.top(x, z); if (y > WATER_LEVEL + 1) put(x, y + 1, z, BLOCK.CHEST); } };

  if (place === 'shark') {
    for (let i = 0; i < 260; i++) { const [x, z] = pick(26, 46); if (w.get(x, 3, z) === BLOCK.WATER) tower(x, z, 1 + Math.floor(rand() * 2), rand() < .7 ? BLOCK.CORAL : BLOCK.LEAVES); }
    for (let i = 0; i < 6; i++) { const [x, z] = pick(13, 16), y = tower(x, z, 4, BLOCK.WOOD); ball(x, y + 1, z, 2, BLOCK.LEAVES); }
  } else if (place === 'critter') {
    for (let i = 0; i < 38; i++) { const [x, z] = pick(14, 30), y = tower(x, z, 3, BLOCK.WOOD); ball(x, y + 1, z, 2, BLOCK.LEAVES); }
    for (let i = 0; i < 260; i++) { const [x, z] = pick(3, 30), y = w.top(x, z); if (w.get(x, y, z) === BLOCK.GRASS && w.get(x, y + 1, z) === BLOCK.AIR) put(x, y + 1, z, i % 3 ? BLOCK.TUFT : BLOCK.FLOWER); }
  } else if (place === 'portal') {
    // a ring of stone pillars with lamps, and a rainbow tower behind the start
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; tower(Math.round(cx + Math.cos(a) * 18), Math.round(cz + Math.sin(a) * 18), 6, BLOCK.BRICK, BLOCK.GLOW); }
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (Math.abs(dx) === 2 || Math.abs(dz) === 2) tower(cx - 15 + dx, cz + dz, 14, BLOCK.RAINBOW);
    ball(cx - 15, LEVEL + 17, cz, 2, BLOCK.GLOW);
  } else if (place === 'candy') {
    for (let i = 0; i < 30; i++) { const [x, z] = pick(14, 30), y = tower(x, z, 4, BLOCK.CANE); ball(x, y + 2, z, 2, [BLOCK.CANDY, BLOCK.MINT, BLOCK.CHOC, BLOCK.RAINBOW][i % 4]); }
    for (let i = 0; i < 90; i++) { const [x, z] = pick(12, 30), y = w.top(x, z); if (y > WATER_LEVEL + 1 && w.get(x, y, z) === BLOCK.CANDY) put(x, y, z, BLOCK.MINT); }
  } else if (place === 'moon') {
    for (let i = 0; i < 16; i++) {
      const [x, z] = pick(20, 44), r = 3 + Math.floor(rand() * 3);
      for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) if (Math.hypot(dx, dz) <= r && w.inside(x + dx, 1, z + dz))
        for (let y = w.top(x + dx, z + dz), k = 0; k < Math.round((1 - Math.hypot(dx, dz) / (r + 1)) * 3); k++, y--) put(x + dx, y, z + dz, BLOCK.AIR);
    }
    for (let i = 0; i < 12; i++) { const [x, z] = pick(14, 40); tower(x, z, 1 + Math.floor(rand() * 2), BLOCK.MOONROCK, i % 2 ? BLOCK.GLOW : 0); }
    // stars far overhead
    for (let i = 0; i < 90; i++) put(Math.floor(rand() * SX), SY - 1, Math.floor(rand() * SZ), BLOCK.GLOW);
  } else if (place === 'lava') {
    // the volcano, with lava in its mouth
    for (let dx = -10; dx <= 10; dx++) for (let dz = -10; dz <= 10; dz++) {
      const d = Math.hypot(dx, dz), x = cx - 21 + dx, z = cz + dz;
      if (d > 10) continue;
      const h = d < 3 ? 22 : Math.round(LEVEL + (10 - d) * 2.2);
      for (let y = w.top(x, z) + 1; y <= h; y++) put(x, y, z, d < 3 && y > 19 ? BLOCK.LAVA : BLOCK.BASALT);
    }
    for (let i = 0; i < 24; i++) { const [x, z] = pick(13, 28), y = w.top(x, z); if (y > WATER_LEVEL) tower(x, z, 1 + Math.floor(rand() * 4), BLOCK.BASALT, i % 3 ? 0 : BLOCK.GLOW); }
  }
  let start = null;
  if (shape.built) {
    const box = (x0, y0, z0, x1, y1, z1, b, onlyAir) => {
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) if (!onlyAir || w.get(x, y, z) === BLOCK.AIR) put(x, y, z, b);
    };
    const plant = (x, z, b) => { const y = w.top(x, z); if (w.get(x, y, z) === BLOCK.GRASS && w.get(x, y + 1, z) === BLOCK.AIR) put(x, y + 1, z, b); };
    const t = { put, box, ball, tower, pick, plant, top: (x, z) => w.top(x, z), level: LEVEL, sea: WATER_LEVEL };
    BUILDS[place](t);
    // a build may choose its own start and the middle of its ring of arches (it then places its own treasure)
    start = t.start;
    w.ring = t.ring;
    w.keepClear = t.keepClear;
  }
  if (!start) chests(3);
  w.spawn = start || { x: cx + .5, y: LEVEL + 1, z: cz + .5 };
}
