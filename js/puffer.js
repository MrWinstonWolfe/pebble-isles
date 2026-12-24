// The Puffer Pop: a sneaky mushroom that creeps up, swells and pops into confetti.
// It never changes a block and never hurts: the child just gets a little bounce.
import * as THREE from '../vendor/three.module.js';
import { BLOCK, WATER_LEVEL, walkThrough } from './world.js';
import { heart } from './creatures.js';

const NOTICE = 10, CLOSE = 1.6, ESCAPE = 3, SWELL = 1.5, AWAY = 20;

export const newPuffer = home => ({ home: { ...home }, ...home, swell: 0, gone: 0, facing: 0 });

// the ground it would stand on one step away: a block up or a few down, never water or a roof
export function footing(w, x, y, z) {
  const bx = Math.floor(x), bz = Math.floor(z), by = Math.floor(y);
  for (let h = by + 1; h >= by - 2; h--) {
    const under = w.get(bx, h - 1, bz);
    if (under !== BLOCK.WATER && under !== BLOCK.LAVA && !walkThrough(under) && walkThrough(w.get(bx, h, bz)) && w.get(bx, h, bz) !== BLOCK.WATER) return h;
  }
  return null;
}

// Where puffers live: dry, open, level ground on the main island, well away from where a child starts.
export function denSpots(w, n) {
  const open = (x, z) => {
    const y = w.ground(x, z);
    if (y <= WATER_LEVEL || w.get(x, y + 1, z) !== BLOCK.AIR) return false;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (Math.abs(w.ground(x + a, z + b) - y) > 1) return false;
    return true;
  };
  const all = [];
  for (let x = 20; x < 76; x++) for (let z = 20; z < 76; z++) if (Math.hypot(x - w.spawn.x, z - w.spawn.z) > 14 && open(x, z)) all.push([x, z]);
  // shuffled the same way on every device
  const mix = ([x, z]) => Math.imul(w.seed + x * 7919 + z * 104729, 2654435761) >>> 0;
  all.sort((a, b) => mix(a) - mix(b));
  const found = [];
  for (const [x, z] of all) {
    if (found.length === n) break;
    if (!found.some(([a, b]) => Math.hypot(x - a, z - b) < 10)) found.push([x, z]);
  }
  return found;
}

// Moves one puffer on by dt seconds. Returns 'hiss', 'pop' or nothing.
export function creep(p, w, player, dt) {
  if (p.gone > 0) {
    p.gone = Math.max(0, p.gone - dt);
    if (!p.gone) Object.assign(p, p.home);
    return;
  }
  const dx = player.x - p.x, dz = player.z - p.z, far = Math.hypot(dx, dz), level = Math.abs(player.y - p.y) < 3;
  if (p.swell > 0) {
    if (far > ESCAPE || !level) { p.swell = 0; return; }
    p.swell += dt;
    if (p.swell < SWELL) return;
    p.swell = 0; p.gone = AWAY;
    return 'pop';
  }
  if (far > NOTICE || !level) return;
  p.facing = Math.atan2(dx, dz);
  if (far < CLOSE) { p.swell = dt; return 'hiss'; }
  // the child looks along (-sin yaw, -cos yaw); creep slowly while they are watching
  const watched = (Math.sin(player.yaw) * dx + Math.cos(player.yaw) * dz) / far > .5;
  const step = (watched ? .6 : 1.9) * dt;
  const x = p.x + dx / far * step, z = p.z + dz / far * step, y = footing(w, x, p.y, z);
  if (y !== null) Object.assign(p, { x, y, z });
}

const flat = color => new THREE.MeshBasicMaterial({ color });
function box(g, w, h, d, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flat(color));
  m.position.set(x, y, z);
  g.add(m);
  return m;
}
export function buildPuffer(g) {
  const body = new THREE.Group();
  for (const s of [-1, 1]) box(body, .18, .12, .24, '#c9772a', s * .15, .06, .03);
  box(body, .42, .5, .4, '#ffe9c4', 0, .36, 0);
  box(body, .9, .24, .86, '#ff8a2a', 0, .72, 0);
  box(body, .66, .18, .62, '#ffa23c', 0, .92, 0);
  box(body, .36, .12, .34, '#ffb954', 0, 1.06, 0);
  for (const [x, y, z] of [[-.28, .72, .44], [.22, .76, .44], [-.46, .72, -.1], [.46, .7, .15], [.1, .94, .32], [-.15, 1.13, -.02], [.1, .74, -.44]])
    box(body, .13, .12, .04, '#ffffff', x, y, z);
  for (const s of [-1, 1]) { box(body, .12, .15, .03, '#2a1a3a', s * .1, .44, .21); box(body, .04, .05, .02, '#ffffff', s * .1 + .02, .48, .23); box(body, .08, .05, .02, '#ff9fb4', s * .17, .33, .21); }
  box(body, .1, .05, .02, '#7a2a3a', 0, .29, .21);
  g.add(body);
  return body;
}

// One visible puffer standing at home.
export function spawnPuffer(world, scene, id, x, z) {
  const mesh = new THREE.Group(), body = buildPuffer(mesh);
  const love = heart(); love.visible = false; love.position.y = 1.8; mesh.add(love);
  const at = { x: x + .5, y: world.ground(x, z) + 1, z: z + .5 };
  mesh.position.set(at.x, at.y, at.z);
  scene.add(mesh);
  return { id, name: 'Puffer Pop', monster: true, tall: .6, reach: .9, mesh, body, heart: love, ...newPuffer(at) };
}
export function drawPuffer(p, t) {
  p.mesh.visible = p.gone === 0;
  p.mesh.position.set(p.x, p.y + (p.swell ? 0 : Math.abs(Math.sin(t * 6)) * .05), p.z);
  p.mesh.rotation.y = p.facing;
  const big = 1 + p.swell / SWELL * .7;
  p.body.scale.set(big, big * (p.swell ? 1 + Math.sin(t * 30) * .05 : 1), big);
}
