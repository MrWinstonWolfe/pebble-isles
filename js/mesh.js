import * as THREE from '../vendor/three.module.js';
import { BLOCK, SX, SY, SZ, walkThrough } from './world.js';
import { faceTile, tileUV, WHITE } from './textures.js';
import { isThing, thingOf, turnPoint, FIRST_THING } from './furniture.js';

export const CHUNK = 16;
// direction, brightness, four corners (counter-clockwise seen from outside) with their texture corner
const FACES = [
  { d: [1, 0, 0], l: .8, v: [[1,0,1,0,0],[1,0,0,1,0],[1,1,0,1,1],[1,1,1,0,1]] },
  { d: [-1, 0, 0], l: .8, v: [[0,0,0,0,0],[0,0,1,1,0],[0,1,1,1,1],[0,1,0,0,1]] },
  { d: [0, 1, 0], l: 1, v: [[0,1,1,0,0],[1,1,1,1,0],[1,1,0,1,1],[0,1,0,0,1]] },
  { d: [0, -1, 0], l: .5, v: [[0,0,0,0,0],[1,0,0,1,0],[1,0,1,1,1],[0,0,1,0,1]] },
  { d: [0, 0, 1], l: .65, v: [[0,0,1,0,0],[1,0,1,1,0],[1,1,1,1,1],[0,1,1,0,1]] },
  { d: [0, 0, -1], l: .65, v: [[1,0,0,0,0],[0,0,0,1,0],[0,1,0,1,1],[1,1,0,0,1]] },
];

const see = b => walkThrough(b) || b === BLOCK.GLASS || isThing(b);
const shades = b => !walkThrough(b) && b !== BLOCK.GLASS && b !== BLOCK.GLOW && !isThing(b);

// Household things are plain coloured boxes, turned to face the way they were placed.
const tints = new Map();
const tint = hex => { if (!tints.has(hex)) tints.set(hex, new THREE.Color(hex)); return tints.get(hex); };
function furniture(g, b, x, y, z) {
  const dir = (b - FIRST_THING) & 3;
  for (const [x0, y0, z0, x1, y1, z1, colour] of thingOf(b)[3]) {
    const [ax, az] = turnPoint(x0 / 16, z0 / 16, dir), [bx, bz] = turnPoint(x1 / 16, z1 / 16, dir);
    const lx = Math.min(ax, bx), lz = Math.min(az, bz), sx = Math.abs(bx - ax), sz = Math.abs(bz - az), ly = y0 / 16, sy = (y1 - y0) / 16;
    const c = tint(colour);
    for (const f of FACES) quad(g, f.v.map(([cx, cy, cz, u, v]) => [lx + cx * sx, ly + cy * sy, lz + cz * sz, u, v]), x, y, z, WHITE, f.l, null, c);
  }
}
const AO = [.48, .66, .83, 1];

// Darkens a corner by how many blocks crowd around it, which gives the world its depth.
function cornerShade(w, x, y, z, d, corner) {
  const base = [x + d[0], y + d[1], z + d[2]];
  const [a, b] = [0, 1, 2].filter(i => !d[i]);
  const at = (da, db) => { const p = [...base]; p[a] += da; p[b] += db; return shades(w.get(...p)) ? 1 : 0; };
  const sa = corner[a] ? 1 : -1, sb = corner[b] ? 1 : -1;
  const s1 = at(sa, 0), s2 = at(0, sb);
  return AO[s1 && s2 ? 0 : 3 - s1 - s2 - at(sa, sb)];
}

// A small cube, for fruit.
function cube(g, x, y, z, tile, ox, oy, oz, size) {
  for (const f of FACES) quad(g, f.v.map(([cx, cy, cz, u, v]) => [ox + cx * size, oy + cy * size, oz + cz * size, u, v]), x, y, z, tile, Math.min(1, f.l + .15));
}

function bucket() { return { pos: [], uv: [], col: [], idx: [] }; }
function quad(g, corners, x, y, z, tile, light, shade, colour) {
  const [u0, v0, u1, v1] = tileUV(tile), n = g.pos.length / 3;
  for (const [cx, cy, cz, cu, cv] of corners) {
    g.pos.push(x + cx, y + cy, z + cz);
    g.uv.push(cu ? u1 : u0, cv ? v1 : v0);
    const l = light * (shade ? shade[(g.pos.length / 3 - 1) - n] : 1);
    if (colour) g.col.push(colour.r * l, colour.g * l, colour.b * l); else g.col.push(l, l, l);
  }
  // split the square along the brighter diagonal so shadows look even
  if (shade && shade[0] + shade[2] < shade[1] + shade[3]) g.idx.push(n + 1, n + 2, n + 3, n + 1, n + 3, n);
  else g.idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
}
function geometry(g) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(g.col, 3));
  geo.setIndex(g.idx);
  geo.computeBoundingSphere();
  return geo;
}

export function buildChunk(w, cx, cz) {
  const solid = bucket(), water = bucket();
  for (let x = cx * CHUNK; x < Math.min(SX, (cx + 1) * CHUNK); x++)
    for (let z = cz * CHUNK; z < Math.min(SZ, (cz + 1) * CHUNK); z++)
      for (let y = 0; y < SY; y++) {
        const b = w.get(x, y, z);
        if (b === BLOCK.AIR) continue;
        if (isThing(b)) { furniture(solid, b, x, y, z); continue; }
        if (b === BLOCK.APPLE || b === BLOCK.ORANGE) {
          cube(solid, x, y, z, b, .28, .5, .28, .44);
          cube(solid, x, y, z, BLOCK.WOOD, .48, .93, .48, .06); // stalk
          continue;
        }
        if (b === BLOCK.FLOWER || b === BLOCK.TUFT) {
          const a = [[0,0,0,0,0],[1,0,1,1,0],[1,1,1,1,1],[0,1,0,0,1]], c = [[1,0,0,0,0],[0,0,1,1,0],[0,1,1,1,1],[1,1,0,0,1]];
          for (const q of [a, c].map(f => f.map(([fx, fy, fz, u, v]) => b === BLOCK.TUFT ? [fx, fy * .55, fz, u, v] : [.25 + fx * .5, fy * .6, .25 + fz * .5, u, v]))) { quad(solid, q, x, y, z, b, 1); quad(solid, [q[1], q[0], q[3], q[2]], x, y, z, b, 1); }
          continue;
        }
        if (b === BLOCK.WATER) {
          if (w.get(x, y + 1, z) === BLOCK.AIR) quad(water, FACES[2].v, x, y - .15, z, b, 1);
          continue;
        }
        if (b === BLOCK.LAVA) {
          if (w.get(x, y + 1, z) === BLOCK.AIR) quad(solid, FACES[2].v, x, y - .15, z, b, 1.15);
          continue;
        }
        for (const f of FACES) {
          const nx = x + f.d[0], ny = y + f.d[1], nz = z + f.d[2];
          if (ny < 0 || nx < 0 || nz < 0 || nx >= SX || nz >= SZ) continue;
          const nb = w.get(nx, ny, nz);
          if (!see(nb) || (b === BLOCK.GLASS && nb === BLOCK.GLASS)) continue;
          const glow = b === BLOCK.GLOW;
          quad(solid, f.v, x, y, z, faceTile(b, f.d[1]), glow ? 1.2 : f.l, glow ? null : f.v.map(c => cornerShade(w, x, y, z, f.d, c)));
        }
      }
  return { solid: geometry(solid), water: geometry(water) };
}
