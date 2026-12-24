// Chomper Island: green monsters that bump and barge, and the sword, shield and armour to see them off.
// They are made up for this game. They never change a block, so walls and houses keep a child safe.
import * as THREE from '../vendor/three.module.js';
import { footing } from './puffer.js';

export const COUNT = 6;
export const MAX = 20;  // health in half hearts: ten hearts
export const CAMP = 8;  // chompers never come this close to the start
export const HEAL = 6, HEAL_WAIT = 4;
const NOTICE = 14, CLOSE = 1.5, REACH = 2.2, WIND = .8, REST = 1.6, SPEED = 2.2, AWAY = 18, KNOCK = 2.4;

export function newMobs(w) {
  return Array.from({ length: COUNT }, (_, id) => {
    const angle = id / COUNT * Math.PI * 2 + .5, d = 20 + (Math.imul(w.seed + id * 977 + 13, 2654435761) >>> 24) % 6;
    const x = Math.floor(w.spawn.x + Math.cos(angle) * d), z = Math.floor(w.spawn.z + Math.sin(angle) * d);
    const home = { x: x + .5, y: w.ground(x, z) + 1, z: z + .5 };
    return { id, home, ...home, facing: 0, hp: 1, wind: 0, rest: 0, gone: 0, bites: 0, seen: 0 };
  });
}

const inCamp = (w, x, z) => Math.hypot(x - w.spawn.x, z - w.spawn.z) < CAMP;
function step(m, w, dx, dz) {
  const x = m.x + dx, z = m.z + dz, y = footing(w, x, m.y, z);
  if (y === null || inCamp(w, x, z)) return;
  Object.assign(m, { x, y, z });
}

// Moves one chomper on by dt seconds. players are those on the island. Returns 'chomp' or 'back'.
export function stalk(m, w, players, dt) {
  if (m.gone > 0) {
    m.gone = Math.max(0, m.gone - dt);
    if (m.gone) return;
    Object.assign(m, m.home, { hp: 1 });
    return 'back';
  }
  if (m.rest > 0) { m.rest = Math.max(0, m.rest - dt); return; }
  let goal = null, far = NOTICE;
  for (const p of players) {
    const d = Math.hypot(p.x - m.x, p.z - m.z);
    if (d < far && Math.abs(p.y - m.y) < 3 && !inCamp(w, p.x, p.z)) { goal = p; far = d; }
  }
  if (m.wind > 0) { // puffing up: it lunges whether or not anyone is still there
    m.wind += dt;
    if (m.wind < WIND) return;
    m.wind = 0; m.rest = REST; m.bites = (m.bites + 1) % 1000;
    return 'chomp';
  }
  // nobody about: stroll home
  const to = goal || m.home, dx = to.x - m.x, dz = to.z - m.z, d = Math.hypot(dx, dz);
  if (!goal && d < .5) return;
  m.facing = Math.atan2(dx, dz);
  if (goal && d < CLOSE) { m.wind = dt; return; }
  const s = (goal ? SPEED : 1) * dt / d;
  step(m, w, dx * s, dz * s);
}

// A sword swing (damage 1) or a shove off a shield (damage 0). Returns 'bonk' or 'popped'.
export function swat(m, w, from, damage) {
  if (m.gone > 0) return;
  const dx = m.x - from.x, dz = m.z - from.z, d = Math.hypot(dx, dz) || 1;
  for (let i = 0; i < 6; i++) step(m, w, dx / d * KNOCK / 6, dz / d * KNOCK / 6);
  m.wind = 0; m.rest = .7;
  m.hp -= damage;
  if (m.hp > 0) return 'bonk';
  m.hp = 0; m.gone = AWAY;
  return 'popped';
}

// What a snap does to this child: half hearts lost, or 'blocked'.
export function biteFor(player, m, { armour = false, shield = false }) {
  const dx = m.x - player.x, dz = m.z - player.z, d = Math.hypot(dx, dz);
  if (d > REACH || Math.abs(player.y - m.y) > 2) return 0;
  // the child looks along (-sin yaw, -cos yaw)
  if (shield && d > 0 && -(Math.sin(player.yaw) * dx + Math.cos(player.yaw) * dz) / d > .3) return 'blocked';
  return armour ? 2 : 4;
}

const round = v => Math.round(v * 100) / 100;
export const pack = m => [round(m.x), round(m.y), round(m.z), round(m.facing), round(m.wind), m.hp, round(m.gone), m.bites];
export function unpack(m, a) {
  [m.x, m.y, m.z, m.facing, m.wind, m.hp, m.gone, m.bites] = a;
}

// ---------- how they look ----------
const flat = color => new THREE.MeshBasicMaterial({ color });
function box(g, w, h, d, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flat(color));
  m.position.set(x, y, z);
  g.add(m);
  return m;
}

function buildChomper(g) {
  const body = new THREE.Group();
  for (const s of [-1, 1]) { box(body, .26, .3, .34, '#2f7a35', s * .22, .15, .02); box(body, .09, .06, .08, '#f4ecd8', s * .28, .03, .21); box(body, .14, .34, .14, '#3f9d42', s * .5, .62, .12).rotation.x = -.6; }
  box(body, .78, .46, .6, '#4cb84f', 0, .55, 0);
  box(body, .52, .26, .05, '#a9e07a', 0, .52, .31);
  box(body, .9, .52, .74, '#57c95a', 0, 1.04, .02);
  for (const s of [-1, 1]) {
    box(body, .22, .22, .06, '#fff36a', s * .22, 1.08, .4);
    box(body, .09, .13, .03, '#1a1020', s * .2, 1.06, .44);
    box(body, .26, .07, .08, '#1f5a28', s * .22, 1.23, .41).rotation.z = s * .35;
    box(body, .1, .2, .1, '#f4ecd8', s * .3, 1.38, -.1);
  }
  for (const z of [-.27, -.02, .23]) box(body, .12, .14, .14, '#2f7a35', 0, 1.36, z);
  g.add(body);
  return { body };
}

export function spawnChomper(scene) {
  const mesh = new THREE.Group(), parts = buildChomper(mesh);
  scene.add(mesh);
  return { mesh, ...parts };
}
export function drawChomper(view, m, t) {
  view.mesh.visible = m.gone === 0;
  view.mesh.position.set(m.x, m.y + (m.wind || m.rest ? 0 : Math.abs(Math.sin(t * 7 + m.id)) * .08), m.z);
  view.mesh.rotation.y = m.facing;
  view.body.rotation.z = m.wind || m.rest ? 0 : Math.sin(t * 7 + m.id) * .08;
  // puffs up just before it lunges, so there is time to raise the shield
  view.body.scale.setScalar(1 + Math.min(1, m.wind / WIND) * .3);
}

export function buildSword() {
  const g = new THREE.Group();
  box(g, .09, .2, .09, '#7a4a2a', 0, .1, 0);
  box(g, .34, .08, .12, '#f2cc33', 0, .24, 0);
  box(g, .12, .6, .05, '#dfe8f2', 0, .58, 0);
  box(g, .04, .6, .06, '#aab8cc', 0, .58, 0);
  box(g, .08, .1, .05, '#dfe8f2', 0, .92, 0);
  return g;
}
export function buildShield() {
  const g = new THREE.Group();
  box(g, .62, .56, .08, '#c8ccd8', 0, .1, 0);
  box(g, .4, .2, .08, '#c8ccd8', 0, -.27, 0);
  box(g, .5, .46, .1, '#2f6fd0', 0, .12, 0);
  box(g, .3, .18, .1, '#2f6fd0', 0, -.19, 0);
  box(g, .12, .34, .12, '#ffd21f', 0, .1, 0);
  box(g, .34, .12, .12, '#ffd21f', 0, .14, 0);
  return g;
}
// fits over a player built by makeAvatar: feet at the origin, facing +z
export function buildArmour() {
  const g = new THREE.Group();
  box(g, .6, .5, .42, '#aab8cc', 0, .84, 0);
  box(g, .2, .2, .03, '#ffd21f', 0, .9, .22);
  box(g, .62, .09, .44, '#6a7a92', 0, .57, 0);
  for (const s of [-1, 1]) box(g, .24, .2, .3, '#c8d4e6', s * .38, 1.06, 0);
  box(g, .62, .2, .62, '#aab8cc', 0, 1.72, 0);
  box(g, .12, .16, .4, '#e5484d', 0, 1.9, 0);
  return g;
}

// gear on the other player: bits are 1 armour, 2 sword, 4 shield, 8 shield raised
export function dress(avatar, bits) {
  let gear = avatar.userData.gear;
  if (!gear) {
    if (!bits) return;
    gear = avatar.userData.gear = { armour: buildArmour(), sword: buildSword(), shield: buildShield() };
    gear.sword.position.set(-.4, .5, .14); gear.sword.rotation.x = .9;
    avatar.add(gear.armour, gear.sword, gear.shield);
  }
  gear.armour.visible = !!(bits & 1);
  gear.sword.visible = !!(bits & 2);
  gear.shield.visible = !!(bits & 4);
  if (bits & 8) gear.shield.position.set(0, .95, .42); else gear.shield.position.set(.46, .8, .1);
  gear.shield.rotation.y = bits & 8 ? 0 : Math.PI / 2;
}

// The sword and shield the child sees in their own hands. Fixed to the camera.
export function makeArms(camera) {
  const root = new THREE.Group(), sword = buildSword(), shield = buildShield();
  root.add(sword, shield);
  root.traverse(o => { if (o.material) { o.material.depthTest = false; o.material.fog = false; o.material.transparent = true; o.renderOrder = 12; } });
  camera.add(root);
  let swinging = 0;
  return {
    swing() { swinging = .3; },
    update(dt, hasSword, hasShield, up) {
      swinging = Math.max(0, swinging - dt);
      const s = Math.sin(swinging / .3 * Math.PI), side = Math.min(.5, camera.aspect * .3);
      sword.visible = hasSword; shield.visible = hasShield;
      sword.scale.setScalar(.5); sword.position.set(side - s * .3, -.42 + s * .06, -.7 - s * .1); sword.rotation.set(-.35 - s * 1.2, -.3, .25 + s * .5);
      shield.scale.setScalar(up ? .52 : .42);
      shield.position.set(up ? -side * .55 : -side, up ? -.3 : -.4, up ? -.68 : -.75);
      shield.rotation.set(0, up ? .12 : .6, 0);
    },
  };
}

// The camp's three stands: tap one to put it on.
const STANDS = [['armour', 'Armour', 45, buildArmour], ['sword', 'Sword', 48, buildSword], ['shield', 'Shield', 51, buildShield]];
export function makeStands(w, scene, label) {
  return STANDS.map(([gear, name, z, build]) => {
    const g = new THREE.Group();
    box(g, .8, .3, .8, '#6b4a30', 0, .15, 0);
    box(g, .12, .5, .12, '#8a6a44', 0, .55, 0);
    const item = build();
    if (gear === 'armour') item.position.y = -.05;
    else if (gear === 'sword') item.position.y = .8;
    else item.position.y = 1.15;
    if (gear !== 'armour') item.rotation.y = -Math.PI / 2;
    g.add(item);
    const sign = label(name); sign.scale.set(1.8, .45, 1); sign.position.y = 2.6; g.add(sign);
    g.position.set(53.5, w.spawn.y, z + .5);
    scene.add(g);
    return { gear, name, mesh: g, item, tall: 1, reach: .9 };
  });
}
