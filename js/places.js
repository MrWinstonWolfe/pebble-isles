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
  dino: { name: 'Dino Island', colour: '#7a9a2a', sky: '#bfe8d8', fog: '#d8f0e4', sea: '#2f9aa0', hello: 'Dino Island! Mind the big feet.' },
  snow: { name: 'Bunny Snowland', colour: '#bfe8ff', sky: '#cfdcec', fog: '#e6eef8', sea: '#5a90c8', hello: 'Bunny Snowland! So many bunnies.' },
  princess: { name: 'Princess Island', colour: '#f59ad0', sky: '#e8d4ff', fog: '#f6e8ff', sea: '#7aa8f0', hello: 'Princess Island! Visit the castle.' },
  farm: { name: 'Farm Island', colour: '#d8b23a', sky: '#9fd8ff', fog: '#d4efff', sea: '#3f8fe0', hello: 'Farm Island! Say hello to the animals.' },
  food: { name: 'Food Island', colour: '#ff9a3c', sky: '#ffe0c0', fog: '#fff0e0', sea: '#c86a4a', hello: 'Food Island! Everything looks tasty.' },
  laser: { name: 'Laser Island', colour: '#38ffb0', sky: '#090a1c', fog: '#141030', sea: '#1a1650', hello: 'Laser Island! Jump over the beams.' },
  giant: { name: 'Tiny Island', colour: '#b0e838', sky: '#a8e0ff', fog: '#d4f0ff', sea: '#3f8fe0', hello: 'Tiny Island! You have shrunk!' },
  dragon: { name: 'Dragon Island', colour: '#d8303a', sky: '#f2b88a', fog: '#f8d8c0', sea: '#3a6a9a', hello: 'Dragon Island! Look up!' },
  rainbow: { name: 'Rainbow Island', colour: '#ff5ad8', sky: '#b8ecff', fog: '#e0f6ff', sea: '#40b8e0', hello: 'Rainbow Island!' },
  car: { name: 'Car Island', colour: '#e5484d', sky: '#9fd0ff', fog: '#d0e8ff', sea: '#3f8fe0', hello: 'Car Island! Tap a car to drive it.' },
  monster: { name: 'Monster Island', colour: '#ffd21f', sky: '#c4ecff', fog: '#e4f6ff', sea: '#3fa0e0', hello: 'Monster Island! Tap a monster to throw a ball.' },
  funfair: { name: 'Funfair Island', colour: '#ff4f6d', sky: '#ffc9a8', fog: '#ffe4d4', sea: '#4a90d8', hello: 'Funfair! Tap a ticket stand to go on a ride.' },
  christmas: { name: 'Christmas Island', colour: '#18a050', sky: '#1b2a55', fog: '#3a4a78', sea: '#24508a', hello: 'Merry Christmas! Open the presents and ride the sleigh.' },
  chomper: { name: 'Chomper Island', colour: '#2f8f3a', sky: '#f6c9a0', fog: '#fbe0c4', sea: '#2f7a8a', hello: 'Chomper Island! Grab your sword, shield and armour.' },
  asteroid: { name: 'Asteroid Island', colour: '#8a7aff', sky: '#05061a', fog: '#0c0e2a', sea: null, hello: 'Asteroid Island! Jump high and ride the rocket.' },
  skyhouse: { name: 'Sky House Island', colour: '#ffd45a', sky: '#9fd8ff', fog: '#cdeaff', sea: '#2a7fd0', hello: 'Sky House! Climb to the roofs. Press Fly if you fall in the sea.' },
  cloud: { name: 'Cloud Island', colour: '#7fd0ff', sky: '#7cc4ff', fog: '#c4e6ff', sea: '#2a78d0', hello: 'Cloud Island! Fell off? Swim up the waterfall, or press Fly.' },
  turtle: { name: 'Giant Turtle Island', colour: '#2fd6a0', sky: '#2b1d5c', fog: '#5b3b82', sea: '#1f4f9a', hello: 'You are riding a GIANT TURTLE! Walk into its mouth...' },
  tornado: { name: 'Tornado Island', colour: '#7d8aa6', sky: '#8089a2', fog: '#6a7388', sea: '#3a5064', hello: 'Tornado Island! Run into a tornado and whirl!' },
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

// Arches go in a wide ring of open, level spots a child can walk to, so nothing built is in the way.
function openSpots(w, names, cx, cz, floor, ring, from = { x: cx, z: cz }) {
  const cells = [...walkable(w, Math.floor(from.x), Math.floor(from.z))].map(k => k.split(',').map(Number));
  const rank = ([x, y, z]) => {
    const d = Math.hypot(x + .5 - cx, z + .5 - cz);
    if (d < 3) return Infinity;
    let rough = 0; // how much of the 3 by 3 around it is uneven or in the way
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++)
      if (!solidAt(w, x + dx, y - 1, z + dz) || [0, 1, 2].some(h => solidAt(w, x + dx, y + h, z + dz))) rough++;
    return Math.abs(d - ring) + Math.abs(y - floor) * 2 + rough * 3;
  };
  const best = cells.map(c => [rank(c), c]).filter(([r, [x, , z]]) => r < Infinity && !w.keepClear?.(x + .5, z + .5)).sort((a, b) => a[0] - b[0]);
  const found = [];
  for (const gap of [4, 3, 2.2]) for (const [, [x, y, z]] of best) {
    if (found.length === names.length) break;
    if (found.some(p => Math.hypot(p.x - x - .5, p.z - z - .5) < gap)) continue;
    found.push({ x: x + .5, y, z: z + .5, angle: Math.atan2(z + .5 - cz, x + .5 - cx) });
  }
  // named in order round the ring
  return found.sort((a, b) => a.angle - b.angle).map((p, i) => ({ to: names[i], ...p }));
}

export function portalSpots(world) {
  const here = PLACE_IDS.filter(p => p !== world.place), s = world.spawn;
  const mid = world.ring || s;
  const out = openSpots(world, here, mid.x, mid.z, s.y, world.place === 'home' || world.place === 'shark' ? 11 : 16, s);
  for (const isle of world.extraIsles) out.push(...openSpots(world, here, isle.x, isle.z, world.ground(isle.x, isle.z) + 1, 9));
  return out;
}

// the big purple gate built into Cloud Island leads to Portal Island
export const CLOUD_GATE = { x: 68.5, y: 25, z: 69.5, to: 'portal' };
export const inCloudGate = p => Math.abs(p.x - CLOUD_GATE.x) < .6 && Math.abs(p.z - CLOUD_GATE.z) < 1.5 && p.y > CLOUD_GATE.y - 2 && p.y < CLOUD_GATE.y + 2.5;

export const inPortal = (p, player) => Math.hypot(player.x - p.x, player.z - p.z) < .8 && player.y > p.y - 2 && player.y < p.y + 2.5;
