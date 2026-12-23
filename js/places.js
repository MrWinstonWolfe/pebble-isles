import { SX, SY, SZ, WATER_LEVEL, walkThrough } from './world.js';

// The places you can travel between, and where their portals stand.
export const PLACES = {
  home: { name: 'Home Isles', colour: '#5fd36a', sky: '#8fd0ff', fog: '#bfe4ff', sea: '#3f8fe0' },
  shark: { name: 'Shark Bay', colour: '#2f9be8', sky: '#9fdcff', fog: '#c8ecff', sea: '#2a7fd0' },
  critter: { name: 'Critter Island', colour: '#f2a23c', sky: '#ffe3b0', fog: '#fff0d4', sea: '#3fb0c8' },
  portal: { name: 'Portal Island', colour: '#a86be8', sky: '#c9b8ff', fog: '#e2d8ff', sea: '#5a6fd0' },
  candy: { name: 'Candy World', colour: '#ff7ab8', sky: '#ffd3ea', fog: '#ffe6f3', sea: '#f58cc4' },
  moon: { name: 'Moon World', colour: '#d8dbe6', sky: '#0b0d22', fog: '#141732', sea: null },
  lava: { name: 'Volcano World', colour: '#ff6a2a', sky: '#4a2430', fog: '#7a3a32', sea: '#ff6a1a' },
};
export const PLACE_IDS = Object.keys(PLACES);

const solidAt = (w, x, y, z) => x < 0 || z < 0 || x >= SX || z >= SZ || (y < SY && !walkThrough(w.data[w.index(x, y, z)]));
const fits = (w, x, y, z) => !solidAt(w, x, y, z) && !solidAt(w, x, y + 1, z);

// Every spot a child can reach on foot from a column: hopping up one block or dropping a few.
export function walkable(w, sx, sz) {
  let sy = w.ground(sx, sz) + 1;
  while (sy < SY && !fits(w, sx, sy, sz)) sy++; // built over: start on top
  const start = [sx, sy, sz], seen = new Set([start.join()]), queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const [x, y, z] = queue[i];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz;
      let ny = y + 1;
      if (!fits(w, nx, ny, nz) || solidAt(w, x, y + 2, z)) ny = y;
      if (!fits(w, nx, ny, nz)) continue;
      while (ny > y - 3 && ny > 1 && !solidAt(w, nx, ny - 1, nz)) ny--;
      const key = `${nx},${ny},${nz}`;
      if (!solidAt(w, nx, ny - 1, nz) || ny <= WATER_LEVEL || seen.has(key)) continue;
      seen.add(key); queue.push([nx, ny, nz]);
    }
  }
  return seen;
}

// The home islands are hilly, so their arches go in open, level spots a child can walk to.
function openSpots(w, names, cx, cz, floor, near) {
  const cells = [...walkable(w, Math.floor(cx), Math.floor(cz))].map(k => k.split(',').map(Number));
  const rank = ([x, y, z]) => {
    const d = Math.hypot(x + .5 - cx, z + .5 - cz);
    if (d < near) return Infinity;
    let rough = 0; // how much of the 3 by 3 around it is uneven or in the way
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++)
      if (!solidAt(w, x + dx, y - 1, z + dz) || [0, 1, 2].some(h => solidAt(w, x + dx, y + h, z + dz))) rough++;
    return d + Math.abs(y - floor) * 2 + rough * 3;
  };
  const best = cells.map(c => [rank(c), c]).filter(c => c[0] < Infinity).sort((a, b) => a[0] - b[0]);
  const out = [];
  for (const gap of [4, 3]) for (const [, [x, y, z]] of best) {
    if (out.length === names.length) return out;
    if (out.some(p => Math.hypot(p.x - x - .5, p.z - z - .5) < gap)) continue;
    out.push({ to: names[out.length], x: x + .5, y, z: z + .5, angle: Math.atan2(z + .5 - cz, x + .5 - cx) });
  }
  return out;
}

// Arches stand in a curve in front of the start, and in a ring on the second home island.
export function portalSpots(world) {
  const here = PLACE_IDS.filter(p => p !== world.place), s = world.spawn;
  const spot = (to, cx, cz, angle, r) => {
    const x = Math.floor(cx + Math.cos(angle) * r) + .5, z = Math.floor(cz + Math.sin(angle) * r) + .5;
    // angle is kept so the arch can face the middle of its curve
    return { to, x, z, y: world.ground(Math.floor(x), Math.floor(z)) + 1, angle };
  };
  if (world.place !== 'home') return here.map((to, i) => spot(to, s.x, s.z, (i - (here.length - 1) / 2) * Math.PI / 6, 7));
  const out = openSpots(world, here, s.x, s.z, s.y, 4);
  for (const isle of world.extraIsles) out.push(...openSpots(world, here, isle.x, isle.z, world.ground(isle.x, isle.z) + 1, 2));
  return out;
}

export const inPortal = (p, player) => Math.hypot(player.x - p.x, player.z - p.z) < .8 && player.y > p.y - 2 && player.y < p.y + 2.5;
