export const SX = 96, SY = 40, SZ = 96, WATER_LEVEL = 8;

export const BLOCK = { AIR: 0, GRASS: 1, DIRT: 2, STONE: 3, SAND: 4, WOOD: 5, LEAVES: 6, PLANK: 7, BEDROCK: 8,
  GOLD: 9, CHEST: 10, GLASS: 11, BRICK: 12, RED: 13, BLUE: 14, YELLOW: 15, RAINBOW: 16, GLOW: 17, WATER: 18, SNOW: 19, FLOWER: 20,
  EMERALD: 21, DIAMOND: 22, APPLE: 23, ORANGE: 24, TUFT: 25 };
export const BLOCK_COUNT = 26;

const SOFT = new Set([BLOCK.AIR, BLOCK.WATER, BLOCK.FLOWER, BLOCK.APPLE, BLOCK.ORANGE, BLOCK.TUFT]);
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
  constructor(seed, edits = []) {
    this.seed = seed >>> 0;
    this.data = new Uint8Array(SX * SY * SZ);
    this.changed = new Map();
    this.generate();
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
