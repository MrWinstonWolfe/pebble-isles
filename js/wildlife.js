// Fish, sharks and the Critter Island creatures. All of them are made up for this game.
import * as THREE from '../vendor/three.module.js';
import { BLOCK, WATER_LEVEL } from './world.js';
import { heart } from './creatures.js';
import { CRITTERS, MONSTERS } from './protocol.js';

const flat = color => new THREE.MeshBasicMaterial({ color });
function box(g, w, h, d, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flat(color));
  m.position.set(x, y, z);
  g.add(m);
  return m;
}
const eyes = (g, x, y, z, s = .12) => { for (const side of [-1, 1]) { box(g, s, s, .04, '#ffffff', side * x, y, z); box(g, s * .55, s * .55, .04, '#141418', side * x, y, z + .02); } };
const legs = (g, color, xs, zs, h) => { for (const x of xs) for (const z of zs) box(g, .12, h, .12, color, x, h / 2, z); };

// name, how it moves, and how to build it (feet at the origin, facing +z)
export const CRITTER_KINDS = [
  ['Puddlepot', 'walk', g => { legs(g, '#7a4a2a', [-.18, .18], [0], .2); box(g, .65, .5, .55, '#3d9be0', 0, .45, 0); box(g, .4, .1, .35, '#f1f6fc', 0, .75, 0); box(g, .12, .12, .12, '#f2cc33', 0, .86, 0); box(g, .14, .14, .35, '#3d9be0', .4, .5, .2); box(g, .08, .3, .2, '#2b6fa8', -.38, .45, 0); eyes(g, .14, .52, .29); }],
  ['Cloudkin', 'float', g => { box(g, .7, .35, .4, '#8c93ad', 0, .5, 0); box(g, .4, .25, .35, '#aab0c6', -.12, .75, 0); box(g, .3, .2, .3, '#aab0c6', .22, .7, 0); legs(g, '#f2cc33', [-.15, .15], [0], .3); eyes(g, .14, .52, .22); }],
  ['Mossback', 'walk', g => { box(g, .3, .2, .9, '#e2b98f', 0, .12, .05); box(g, .55, .5, .55, '#8a5436', 0, .47, -.1); box(g, .6, .12, .6, '#4cb85a', 0, .77, -.1); box(g, .1, .2, .1, '#ff6fa5', .14, .9, -.2); box(g, .1, .16, .1, '#ffe14d', -.16, .88, 0); box(g, .28, .3, .2, '#e2b98f', 0, .35, .45); eyes(g, .08, .42, .56, .1); }],
  ['Lantern moth', 'float', g => { box(g, .25, .35, .25, '#5b4a7a', 0, .75, 0); box(g, .22, .25, .22, '#fff3a0', 0, .45, 0); for (const s of [-1, 1]) { box(g, .45, .4, .05, '#c89cf0', s * .34, .85, 0); box(g, .3, .25, .05, '#f0a8d8', s * .27, .53, 0); box(g, .03, .25, .03, '#5b4a7a', s * .08, 1.03, 0); } eyes(g, .07, .8, .14, .09); }],
  ['Pebblepup', 'walk', g => { legs(g, '#6a6c74', [-.2, .2], [-.18, .18], .16); box(g, .6, .3, .6, '#82848a', 0, .31, 0); box(g, .45, .28, .45, '#9a9ca4', .03, .6, .05); box(g, .25, .16, .25, '#b9bcc6', -.02, .82, 0); box(g, .08, .2, .08, '#4cb85a', 0, .99, 0); eyes(g, .11, .62, .29); }],
  ['Scarfworm', 'walk', g => { for (let i = 0; i < 6; i++) box(g, .26, .22, .2, i % 2 ? '#e5484d' : '#f1f6fc', Math.sin(i) * .08, .14, .3 - i * .2); box(g, .34, .34, .28, '#e5484d', 0, .34, .48); box(g, .36, .1, .3, '#3a6fc8', 0, .54, .48); eyes(g, .09, .38, .63, .1); }],
  ['Button crab', 'walk', g => { box(g, .7, .25, .5, '#ff8a3c', 0, .3, 0); box(g, .55, .08, .4, '#8b5fd6', 0, .46, 0); for (const s of [-1, 1]) { box(g, .09, .09, .04, '#ffffff', s * .1, .5, 0); box(g, .22, .22, .18, '#e8641e', s * .48, .42, .2); box(g, .07, .2, .07, '#e8641e', s * .14, .6, .2); } legs(g, '#c9501a', [-.3, .3], [-.18, .05], .18); eyes(g, .14, .72, .22, .1); }],
  ['Kitewing', 'float', g => { const k = new THREE.Group(); box(k, .45, .45, .1, '#2fc4b2', 0, 0, 0).rotation.z = Math.PI / 4; k.position.y = .9; g.add(k); for (let i = 1; i < 5; i++) box(g, .12, .08, .08, i % 2 ? '#ffe14d' : '#ff6fa5', Math.sin(i * 2) * .1, .65 - i * .13, -.05); eyes(g, .1, .93, .09); }],
  ['Sockling', 'hop', g => { box(g, .34, .6, .34, '#f08bb4', 0, .35, 0); box(g, .36, .1, .36, '#ffffff', 0, .5, 0); box(g, .38, .3, .5, '#f08bb4', 0, .78, .08); box(g, .3, .06, .16, '#7a2030', 0, .72, .29); eyes(g, .09, .94, .25); }],
  ['Umbrellop', 'float', g => { box(g, .75, .16, .75, '#e5484d', 0, 1, 0); box(g, .45, .14, .45, '#f2cc33', 0, 1.15, 0); box(g, .08, .14, .08, '#e5484d', 0, 1.28, 0); box(g, .36, .3, .36, '#bfe4ff', 0, .77, 0); for (const x of [-.12, 0, .12]) box(g, .06, .35, .06, '#8fd0ff', x, .45, 0); eyes(g, .09, .8, .19, .1); }],
  ['Cactopus', 'walk', g => { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; box(g, .14, .12, .4, '#3f9d24', Math.sin(a) * .3, .08, Math.cos(a) * .3).rotation.y = a; } box(g, .45, .55, .45, '#4cb85a', 0, .42, 0); box(g, .16, .16, .16, '#ff6fa5', .05, .78, 0); for (const s of [-1, 1]) box(g, .08, .04, .04, '#f1f6fc', s * .27, .45, 0); eyes(g, .11, .52, .24); }],
  ['Starloaf', 'hop', g => { legs(g, '#6b4a30', [-.15, .15], [0], .16); box(g, .55, .4, .75, '#d8a25e', 0, .36, 0); box(g, .62, .2, .78, '#b87a38', 0, .63, 0); box(g, .04, .3, .04, '#6b4a30', 0, .87, .2); box(g, .22, .08, .06, '#ffe14d', 0, 1.05, .2); box(g, .08, .22, .06, '#ffe14d', 0, 1.05, .2); eyes(g, .13, .42, .39); }],
];
if (CRITTER_KINDS.length !== CRITTERS) throw new Error('creature count');

// Monster Island's monsters. Also all made up for this game.
const spikes = (g, color, y, n = 3) => { for (let i = 0; i < n; i++) box(g, .12, .22, .12, color, (i - (n - 1) / 2) * .2, y, 0); };
export const MONSTER_KINDS = [
  ['Emberox', 'walk', g => { legs(g, '#8a2a1a', [-.22, .22], [-.2, .2], .2); box(g, .7, .5, .75, '#e8542a', 0, .45, 0); box(g, .5, .4, .35, '#f5852a', 0, .75, .4); for (const s of [-1, 1]) box(g, .09, .3, .09, '#f4ecd8', s * .2, 1.05, .4); spikes(g, '#ffe14d', .8); eyes(g, .13, .8, .59); }],
  ['Splashby', 'hop', g => { box(g, .65, .6, .6, '#2f9be8', 0, .35, 0); box(g, .45, .2, .4, '#6fd0ff', 0, .75, 0); box(g, .14, .3, .14, '#bfe4ff', 0, .98, 0); for (const s of [-1, 1]) box(g, .3, .1, .35, '#1f70c0', s * .42, .12, .15); eyes(g, .15, .5, .31, .16); }],
  ['Sproutle', 'walk', g => { legs(g, '#5a8a2a', [-.16, .16], [0], .2); box(g, .5, .55, .45, '#8fd06a', 0, .46, 0); for (const s of [-1, 1]) box(g, .4, .08, .25, '#2f8f3a', s * .22, .92, 0).rotation.z = s * .5; box(g, .08, .2, .08, '#6b4a30', 0, .84, 0); eyes(g, .12, .55, .24); }],
  ['Zappet', 'hop', g => { box(g, .45, .45, .45, '#4a3a8a', 0, .4, 0); for (const [x, y] of [[.3, .75], [.18, .95], [-.3, .75], [-.18, .95]]) box(g, .14, .24, .1, '#38ffd0', x, y, 0); box(g, .5, .08, .5, '#38ffd0', 0, .3, 0); legs(g, '#4a3a8a', [-.12, .12], [0], .18); eyes(g, .11, .48, .24); }],
  ['Boo-bean', 'float', g => { box(g, .5, .7, .45, '#e8e0ff', 0, .6, 0); for (const x of [-.16, 0, .16]) box(g, .12, .2, .4, '#e8e0ff', x, .18, 0); for (const s of [-1, 1]) box(g, .1, .16, .04, '#2a1a4a', s * .11, .72, .24); box(g, .14, .14, .04, '#ff6fa5', 0, .5, .24); }],
  ['Frostnib', 'walk', g => { legs(g, '#6fa8d8', [-.18, .18], [-.16, .16], .18); box(g, .55, .4, .65, '#d4f0ff', 0, .38, 0); box(g, .4, .35, .3, '#ffffff', 0, .68, .32); for (const s of [-1, 1]) box(g, .14, .34, .08, '#8fd0ff', s * .16, 1, .3); box(g, .16, .16, .45, '#8fd0ff', 0, .5, -.5); eyes(g, .1, .72, .48); }],
  ['Rockroll', 'walk', g => { box(g, .75, .7, .7, '#8c8578', 0, .4, 0); box(g, .5, .2, .5, '#a8a092', 0, .85, 0); for (const s of [-1, 1]) box(g, .28, .28, .3, '#6f6a60', s * .5, .3, .1); box(g, .3, .06, .04, '#22222a', 0, .3, .36); eyes(g, .15, .55, .36); }],
  ['Twiggle', 'hop', g => { box(g, .18, .8, .18, '#9a6a3a', 0, .55, 0); box(g, .5, .35, .35, '#b88a4f', 0, 1.05, 0); for (const s of [-1, 1]) { box(g, .35, .08, .08, '#9a6a3a', s * .25, .7, 0); box(g, .18, .18, .08, '#4cb85a', s * .42, .8, 0); } legs(g, '#6b4a30', [-.1, .1], [0], .2); eyes(g, .12, 1.08, .19); }],
  ['Jellypuff', 'float', g => { box(g, .6, .4, .6, '#ff8fd0', 0, .8, 0); box(g, .4, .15, .4, '#ffc2e4', 0, 1.07, 0); for (const x of [-.2, 0, .2]) for (const z of [-.18, .18]) box(g, .08, .4, .08, '#ffc2e4', x, .42, z); eyes(g, .13, .82, .31); }],
  ['Cogbug', 'walk', g => { box(g, .6, .3, .7, '#c8a22c', 0, .35, 0); box(g, .4, .15, .4, '#f2cc33', 0, .57, 0); box(g, .1, .2, .1, '#8c93ad', 0, .73, 0); box(g, .3, .08, .08, '#8c93ad', 0, .84, 0); for (const s of [-1, 1]) for (const z of [-.22, 0, .22]) box(g, .25, .06, .06, '#4a4a52', s * .4, .18, z); eyes(g, .15, .4, .36); }],
  ['Moonmoth', 'float', g => { box(g, .2, .5, .2, '#2a2a5a', 0, .7, 0); for (const s of [-1, 1]) { box(g, .55, .5, .05, '#4a5ad8', s * .38, .85, 0); box(g, .35, .3, .05, '#8a7aff', s * .28, .45, 0); box(g, .14, .14, .07, '#ffe14d', s * .45, .9, 0); box(g, .03, .28, .03, '#ffe14d', s * .07, 1.08, 0); } eyes(g, .06, .85, .11, .08); }],
  ['Goldwing', 'float', g => { box(g, .45, .4, .6, '#f7c51c', 0, .75, 0); box(g, .32, .3, .3, '#ffe14d', 0, 1.05, .35); box(g, .1, .08, .2, '#f5852a', 0, 1, .58); for (const s of [-1, 1]) box(g, .7, .08, .4, '#fff2a8', s * .55, .85, -.05).rotation.z = s * .35; box(g, .2, .08, .5, '#f5852a', 0, .7, -.5); eyes(g, .1, 1.1, .51, .09); }],
];
if (MONSTER_KINDS.length !== MONSTERS - 1) throw new Error('monster count');

const hash = (seed, i) => Math.imul(seed + i * 977 + 13, 2654435761) >>> 0;

// Homes come from the untouched world and wandering from the clock, so both players see the same ones.
export const spawnCritters = (world, scene) => spawnKinds(CRITTER_KINDS, world, scene);
export const spawnMonsters = (world, scene) => spawnKinds(MONSTER_KINDS, world, scene).map(m => ({ ...m, monster: true, reach: .9 }));
function spawnKinds(kinds, world, scene) {
  return kinds.map(([name, gait, build], id) => {
    const angle = id / kinds.length * Math.PI * 2 + (hash(world.seed, id) % 40) / 100;
    const d = 12 + (hash(world.seed, id + 50) >>> 8) % 12;
    const x = Math.floor(48 + Math.cos(angle) * d), z = Math.floor(48 + Math.sin(angle) * d);
    const mesh = new THREE.Group();
    build(mesh);
    const love = heart(); love.visible = false; love.position.y = 1.6; mesh.add(love);
    scene.add(mesh);
    return { id, name, gait, tall: .5, home: { x: x + .5, y: world.ground(x, z) + 1, z: z + .5 }, mesh, heart: love, phase: id * 1.7 };
  });
}

export function moveCritters(list, world, now, eye) {
  const t = (now % 1e7) / 1000;
  for (const c of list) {
    const s = t * .2 + c.phase;
    const r = c.range || 1.5;
    const x = c.home.x + Math.sin(s) * r, z = c.home.z + Math.cos(s * .7) * r;
    c.mesh.visible = !eye || Math.hypot(x - eye.x, z - eye.z) < 48; // saves work on tablets
    let y = world.top(Math.floor(x), Math.floor(z)) + 1;
    if (Math.abs(y - c.home.y) > 3) y = c.home.y;
    const lift = c.gait === 'float' ? .4 + Math.sin(t * 2 + c.phase) * .2 : c.gait === 'hop' ? Math.abs(Math.sin(t * 4 + c.phase)) * .35 : Math.abs(Math.sin(t * 5 + c.phase)) * .05;
    c.mesh.position.set(x, y + lift, z);
    c.mesh.rotation.y = Math.atan2(Math.cos(s) * 1.5, -Math.sin(s * .7) * 1.05);
  }
}

const FISH = ['#ff8a3c', '#ffe14d', '#ff6fa5', '#8b5fd6', '#4cd6a0', '#e5484d'];
function makeFish(colour) {
  const g = new THREE.Group();
  box(g, .14, .26, .45, colour, 0, 0, 0);
  box(g, .15, .28, .07, '#ffffff', 0, 0, .05);
  const tail = box(g, .05, .24, .18, colour, 0, 0, -.3);
  for (const s of [-1, 1]) box(g, .03, .06, .06, '#141418', s * .08, .05, .15);
  return { g, tail };
}
function makeShark() {
  const g = new THREE.Group(), skin = '#6d7f91';
  box(g, .7, .65, 1.9, skin, 0, 0, 0);
  box(g, .72, .22, 1.7, '#e8edf2', 0, -.26, .05);
  box(g, .5, .4, .5, skin, 0, .03, 1.15);
  box(g, .1, .65, .5, skin, 0, .58, -.1); // the fin that pokes out of the water
  for (const s of [-1, 1]) { box(g, .6, .08, .4, skin, s * .6, -.2, .2); box(g, .04, .1, .1, '#141418', s * .36, .1, .8); }
  box(g, .4, .06, .04, '#ffffff', 0, -.14, 1.41);
  const tail = new THREE.Group();
  tail.position.z = -1;
  box(tail, .24, .24, .6, skin, 0, 0, -.2);
  box(tail, .08, .8, .28, skin, 0, .1, -.55);
  g.add(tail);
  return { g, tail };
}

// puffer fish, turtles, jellyfish and seahorses
const OTHERS = [
  g => { box(g, .5, .45, .5, '#f2cc33', 0, 0, 0); for (const [x, y] of [[0, .3], [.32, 0], [-.32, 0], [0, -.3]]) box(g, .08, .08, .08, '#c8862a', x, y, 0); eyes(g, .12, .06, .26); },
  g => { box(g, .7, .25, .85, '#3f8f4a', 0, .05, 0); box(g, .5, .12, .6, '#2f6b36', 0, .22, 0); box(g, .3, .22, .3, '#8fd06a', 0, 0, .55); for (const s of [-1, 1]) for (const z of [-.3, .3]) box(g, .35, .07, .18, '#8fd06a', s * .5, -.08, z); eyes(g, .09, .06, .71, .08); },
  g => { box(g, .45, .25, .45, '#ff9fce', 0, .2, 0); for (const x of [-.14, 0, .14]) for (const z of [-.14, .14]) box(g, .05, .45, .05, '#ffd3ea', x, -.15, z); eyes(g, .1, .2, .23, .07); },
  g => { box(g, .14, .5, .2, '#f5852a', 0, 0, 0); box(g, .16, .18, .36, '#f5852a', 0, .32, .08); box(g, .14, .14, .24, '#f5852a', 0, -.3, .06); box(g, .1, .1, .1, '#f5852a', 0, -.3, .2); box(g, .05, .24, .12, '#ffe14d', 0, .05, -.14); eyes(g, .09, .36, .18, .07); },
];
const makeOther = i => { const g = new THREE.Group(); OTHERS[i](g); return { g, tail: new THREE.Group() }; };

export function spawnOctopuses(world, scene) {
  return ['#c04ad0', '#e5484d', '#f5852a', '#3a6fc8'].map((colour, id) => {
    const g = new THREE.Group();
    box(g, 1.1, .9, 1.1, colour, 0, .75, 0); box(g, .8, .35, .8, colour, 0, 1.35, 0);
    eyes(g, .27, .75, .56, .28);
    box(g, .3, .08, .05, '#3a1030', 0, .42, .57);
    const arms = Array.from({ length: 8 }, (_, k) => {
      const arm = new THREE.Group(); arm.rotation.y = k * Math.PI / 4;
      const joints = [];
      let at = arm;
      for (let j = 0; j < 4; j++) {
        const joint = new THREE.Group(); joint.position.z = j ? .42 : .4; joint.position.y = j ? 0 : .35;
        box(joint, .3 - j * .055, .24 - j * .045, .46, colour, 0, 0, .21);
        box(joint, .1, .04, .1, '#ffd3ea', 0, -.13 + j * .022, .2);
        at.add(joint); at = joint; joints.push(joint);
      }
      g.add(arm);
      return joints;
    });
    g.scale.setScalar(id ? 1.3 : 2);
    const love = heart(); love.visible = false; love.position.y = 2.2; g.add(love);
    scene.add(g);
    const a = id * Math.PI / 2 + .6, r = 27 + (id % 2) * 3;
    return { id, name: 'Octopus', resident: true, tall: id ? 1 : 1.6, reach: id ? 1.2 : 2, mesh: g, heart: love,
      swim(t) {
        const s = a + Math.sin(t * .15 + id) * .5;
        g.position.set(48 + Math.cos(s) * r, WATER_LEVEL - .9 + Math.sin(t * .7 + id) * .5, 48 + Math.sin(s) * r);
        g.rotation.y = Math.atan2(-Math.cos(s), -Math.sin(s)); // looking at the beach
        arms.forEach((joints, k) => joints.forEach((j, n) => j.rotation.x = Math.sin(t * 2.2 + k + n * .9) * .38 - (n ? 0 : .15)));
      } };
  });
}

export function spawnSea(world, scene) {
  const list = [];
  for (let i = 0; i < 96; i++) {
    const shark = i < 5, h = hash(world.seed, i);
    const other = i >= 72 ? i % 4 : -1;
    const { g, tail } = shark ? makeShark() : other < 0 ? makeFish(FISH[i % FISH.length]) : makeOther(other);
    if (!shark && other < 0 && i % 9 === 0) g.scale.setScalar(2); // some big ones
    scene.add(g);
    // fish swim round the island in little schools, sharks further out
    const radius = shark ? 27 + i * 2.4 : 19 + (i % 7) * 2.5 + (i % 13) * .4 + (h % 10) / 10;
    const depth = shark ? WATER_LEVEL - .1 : 4 + (h >>> 8) % 40 / 10;
    list.push({ shark, mesh: g, tail, radius, depth, angle: shark ? i * 1.26 : (i % 7) * .9 + (i % 4) * .08, speed: (shark ? 2.6 : 1.4) / radius * (shark && i % 2 ? -1 : 1), pos: null, rest: 0 });
  }
  return list;
}

const inSea = (world, x, z) => world.get(Math.floor(x), WATER_LEVEL, Math.floor(z)) === BLOCK.WATER && world.get(Math.floor(x), WATER_LEVEL - 2, Math.floor(z)) === BLOCK.WATER;

// Sharks chase a swimmer. Returns true when one reaches them (all it does is send them back to the beach).
export function moveSea(list, world, now, dt, player, canChase) {
  // bobbing at the surface still counts as swimming
  const swimming = canChase && player.y < WATER_LEVEL + 1.5 && inSea(world, player.x, player.z);
  const t = (now % 1e7) / 1000;
  let bumped = false;
  for (const f of list) {
    const a = f.angle + t * f.speed;
    const path = { x: 48 + Math.cos(a) * f.radius, y: f.depth, z: 48 + Math.sin(a) * f.radius };
    f.pos ||= { ...path };
    f.rest = Math.max(0, f.rest - dt);
    const chasing = f.shark && swimming && !f.rest && Math.hypot(player.x - f.pos.x, player.z - f.pos.z) < 11;
    const goal = chasing ? { x: player.x, y: Math.min(WATER_LEVEL, player.y + .5), z: player.z } : path;
    const dx = goal.x - f.pos.x, dy = goal.y - f.pos.y, dz = goal.z - f.pos.z, far = Math.hypot(dx, dy, dz);
    // slower than a swimming child, so there is time to get away
    const step = Math.min(far, (f.shark ? 3.4 : 2.5) * dt);
    if (far > .01) {
      const nx = f.pos.x + dx / far * step, nz = f.pos.z + dz / far * step;
      if (inSea(world, nx, nz)) Object.assign(f.pos, { x: nx, y: f.pos.y + dy / far * step, z: nz });
      f.mesh.rotation.y = Math.atan2(dx, dz);
    }
    f.mesh.position.set(f.pos.x, f.pos.y, f.pos.z);
    f.mesh.visible = Math.hypot(f.pos.x - player.x, f.pos.z - player.z) < 40; // saves work on tablets
    f.tail.rotation.y = Math.sin(t * (f.shark ? 6 : 12) + f.angle) * .4;
    if (chasing && Math.hypot(player.x - f.pos.x, player.z - f.pos.z) < 1.4 && Math.abs(player.y + .5 - f.pos.y) < 2.2) { bumped = true; f.rest = 6; }
  }
  return bumped;
}
