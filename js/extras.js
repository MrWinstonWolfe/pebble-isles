// Who lives on the newer islands, plus pets, cars, lasers and falling snow. All designed for this game.
import * as THREE from '../vendor/three.module.js';
import { makeAnimal, ANIMALS, heart } from './creatures.js';
import { makeStorm } from './storm.js';
import { makeTurtle, babyTurtle } from './turtle.js';

const flat = color => new THREE.MeshBasicMaterial({ color });
function box(g, w, h, d, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flat(color));
  m.position.set(x, y, z);
  g.add(m);
  return m;
}
const eyes = (g, x, y, z, s = .1) => { for (const side of [-1, 1]) box(g, s, s, .05, '#141418', side * x, y, z); };
const legs = (g, color, xs, zs, h, t = .18) => { for (const x of xs) for (const z of zs) box(g, t, h, t, color, x, h / 2, z); };
const animal = name => ANIMALS.find(a => a.name === name);
const beast = (name, extra = {}) => { const a = { ...animal(name), ...extra }; const g = new THREE.Group(); g.add(makeAnimal(a)); return g; };

function longneck(body = '#6fae5a') {
  const g = new THREE.Group();
  legs(g, '#4f8a40', [-.3, .3], [-.45, .45], .6, .26);
  box(g, .9, .65, 1.4, body, 0, .9, 0);
  box(g, .28, 1.3, .3, body, 0, 1.7, .72);
  box(g, .36, .3, .55, body, 0, 2.45, .85);
  box(g, .22, .22, 1.1, body, 0, .9, -1.15);
  eyes(g, .19, 2.52, 1.05);
  return g;
}
function threehorn() {
  const g = new THREE.Group(), body = '#c9853a';
  legs(g, '#9a6228', [-.3, .3], [-.4, .4], .4, .24);
  box(g, .85, .65, 1.3, body, 0, .72, 0);
  box(g, .9, .8, .14, '#e8b062', 0, 1.05, .68);
  box(g, .55, .5, .55, body, 0, .82, .95);
  for (const s of [-1, 1]) box(g, .09, .09, .5, '#f4ecd8', s * .18, 1.1, 1.3);
  box(g, .1, .3, .1, '#f4ecd8', 0, 1.02, 1.2);
  box(g, .2, .2, .7, body, 0, .7, -.95);
  eyes(g, .2, .9, 1.23);
  return g;
}
function chomper(body = '#8a5a9a') {
  const g = new THREE.Group();
  legs(g, body, [-.26, .26], [0], .65, .28);
  box(g, .65, .7, 1.1, body, 0, .98, 0);
  box(g, .6, .5, .8, body, 0, 1.6, .65);
  box(g, .55, .12, .6, '#ffffff', 0, 1.34, .72);
  box(g, .5, .14, .65, body, 0, 1.22, .7);
  for (const s of [-1, 1]) box(g, .12, .28, .12, body, s * .34, 1, .5);
  box(g, .3, .3, .9, body, 0, 1, -.95);
  eyes(g, .2, 1.75, 1.06, .13);
  return g;
}
function dragon(body, wing) {
  const g = new THREE.Group();
  legs(g, body, [-.22, .22], [-.3, .3], .25, .16);
  box(g, .55, .45, 1, body, 0, .47, 0);
  box(g, .36, .34, .5, body, 0, .85, .65);
  box(g, .2, .4, .2, body, 0, .68, .48);
  for (const s of [-1, 1]) box(g, .08, .22, .08, '#f4ecd8', s * .12, 1.12, .55);
  box(g, .18, .18, .8, body, 0, .45, -.85);
  box(g, .3, .06, .22, wing, 0, .5, -1.3);
  eyes(g, .12, .9, .91);
  const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * .28, .65, 0); box(w, 1.1, .07, .6, wing, s * .55, 0, 0); g.add(w); return w; });
  g.userData.wings = wings;
  return g;
}
function unicorn(mane = '#ff7ab8') {
  const g = beast('Horse', { body: '#ffffff', face: '#fff4fa', mane, tail: mane, size: 1.15 });
  box(g, .09, .45, .09, '#ffd21f', 0, 1.82, .62);
  return g;
}
function swan() {
  const g = new THREE.Group();
  box(g, .55, .35, .8, '#ffffff', 0, .3, 0); box(g, .14, .65, .14, '#ffffff', 0, .72, .34);
  box(g, .22, .2, .26, '#ffffff', 0, 1.1, .38); box(g, .1, .08, .2, '#f59a1d', 0, 1.08, .58);
  eyes(g, .12, 1.15, .45, .06);
  return g;
}
// farmyard friends who only live on Farm Island
const bird = { ears: 'none', two: true, wings: true };
function goat() {
  const g = new THREE.Group();
  g.add(makeAnimal({ name: 'Goat', body: '#e9e4d8', face: '#f4efe4', ears: 'flop', size: .9, leg: .32, len: .75, horns: true, tail: '#e9e4d8' }));
  box(g, .1, .2, .08, '#b9b2a4', 0, .48, .66); // beard
  return g;
}
const donkey = () => { const g = new THREE.Group(); g.add(makeAnimal({ name: 'Donkey', body: '#8e8a92', face: '#d9d4cf', ears: 'long', size: 1.05, leg: .46, len: .9, mane: '#4a4650', tail: '#4a4650' })); return g; };
const rooster = () => {
  const g = new THREE.Group();
  g.add(makeAnimal({ ...bird, name: 'Rooster', body: '#c2451f', face: '#f2a23c', size: .75, leg: .24, len: .55, comb: true }));
  for (const [i, c] of ['#1f6b4a', '#27456e', '#1f6b4a'].entries()) box(g, .06, .34 - i * .05, .12, c, (i - 1) * .08, .62, -.3);
  return g;
};
function turkey() {
  const g = new THREE.Group();
  g.add(makeAnimal({ ...bird, name: 'Turkey', body: '#6b4a30', face: '#c98a7a', size: .95, leg: .24, len: .6 }));
  for (let i = -3; i <= 3; i++) { const f = box(g, .13, .6, .05, i % 2 ? '#8a5a30' : '#d8a25e', 0, .62, -.34); f.geometry.translate(0, .22, 0); f.rotation.z = i * .36; }
  box(g, .06, .18, .06, '#d8303a', 0, .55, .62);
  return g;
}
function goose() {
  const g = new THREE.Group();
  legs(g, '#f59a1d', [-.13, .13], [0], .24, .09);
  box(g, .5, .38, .75, '#f4f4f0', 0, .43, 0); box(g, .16, .6, .16, '#f4f4f0', 0, .85, .32);
  box(g, .24, .22, .28, '#f4f4f0', 0, 1.22, .38); box(g, .14, .09, .2, '#f59a1d', 0, 1.18, .6);
  eyes(g, .13, 1.27, .45, .06);
  return g;
}

function cupcake(icing) {
  const g = new THREE.Group();
  legs(g, '#6b4a30', [-.14, .14], [0], .2, .1);
  box(g, .55, .4, .55, '#d8a25e', 0, .4, 0); box(g, .68, .2, .68, icing, 0, .7, 0); box(g, .42, .2, .42, icing, 0, .9, 0); box(g, .14, .14, .14, '#d8303a', 0, 1.07, 0);
  eyes(g, .12, .45, .29);
  return g;
}
function robot(colour) {
  const g = new THREE.Group();
  legs(g, '#8c93ad', [-.16, .16], [0], .3, .14);
  box(g, .55, .55, .4, '#c8ccd8', 0, .58, 0); box(g, .42, .36, .36, '#c8ccd8', 0, 1.06, 0); box(g, .34, .12, .05, colour, 0, 1.09, .19);
  box(g, .04, .22, .04, '#8c93ad', 0, 1.34, 0); box(g, .12, .12, .12, colour, 0, 1.48, 0);
  return g;
}

function person(shirt, skin, hat, nose) {
  const g = new THREE.Group();
  legs(g, '#3a3a46', [-.13, .13], [0], .45, .2);
  box(g, .5, .55, .3, shirt, 0, .72, 0); box(g, .42, .4, .4, skin, 0, 1.2, 0);
  for (const s of [-1, 1]) box(g, .13, .45, .15, shirt, s * .33, .76, 0);
  box(g, .46, .12, .46, hat, 0, 1.45, 0); box(g, .26, .2, .26, hat, 0, 1.6, 0); box(g, .1, .1, .1, '#ffffff', 0, 1.75, 0);
  eyes(g, .11, 1.26, .21, .07); box(g, .1, .1, .08, nose, 0, 1.15, .23);
  return g;
}
// the princesses of Princess Island: our own, one colour each
function princess(gown, trim, hair, skin) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) box(g, .14, .1, .2, trim, s * .12, .05, .2); // shoes peeping out
  box(g, .8, .22, .66, gown, 0, .2, 0); box(g, .66, .22, .54, gown, 0, .42, 0); box(g, .5, .2, .42, gown, 0, .63, 0);
  box(g, .82, .06, .68, trim, 0, .12, 0);
  box(g, .36, .38, .28, gown, 0, .92, 0); box(g, .4, .08, .31, trim, 0, .76, 0);
  for (const s of [-1, 1]) { box(g, .16, .14, .2, trim, s * .26, 1.05, 0); box(g, .1, .36, .12, skin, s * .28, .82, 0); }
  box(g, .4, .38, .36, skin, 0, 1.31, 0);
  box(g, .46, .12, .42, hair, 0, 1.53, 0); box(g, .46, .72, .1, hair, 0, 1.2, -.22);
  for (const s of [-1, 1]) box(g, .07, .5, .28, hair, s * .23, 1.27, -.05);
  box(g, .3, .07, .26, '#ffd21f', 0, 1.62, 0);
  for (const x of [-.12, 0, .12]) box(g, .06, x ? .1 : .16, .06, '#ffd21f', x, x ? 1.7 : 1.73, .1);
  box(g, .06, .06, .03, trim, 0, 1.62, .14);
  eyes(g, .1, 1.34, .19, .06); box(g, .12, .035, .03, '#d8506a', 0, 1.21, .19);
  return g;
}
// name, gown, trim, hair, skin
const PRINCESSES = [
  ['Rosa', '#ff6fa5', '#ffd3e4', '#5a3420', '#d99a6c'], ['Lily', '#f4f0ff', '#8fd0ff', '#f2cc55', '#ffd9b0'],
  ['Amber', '#f5a52a', '#ffe9a8', '#a8401c', '#ffd9b0'], ['Skye', '#3d9be0', '#d4f0ff', '#1c1a22', '#8a5a3c'],
  ['Violet', '#8b5fd6', '#e2d4ff', '#1c1a22', '#ffd9b0'], ['Coral', '#ff6a5a', '#ffd0c4', '#2a1810', '#6b4028'],
  ['Hazel', '#3fae6a', '#c8f4d4', '#7a4a24', '#f0c090'], ['Pearl', '#ffc2da', '#ffffff', '#e8e0f0', '#b87a50'],
];
// where the first two wait: inside the castle walls
const AT_CASTLE = [[72, 44], [72, 52]];

function balloonDog(c) {
  const g = new THREE.Group();
  legs(g, c, [-.13, .13], [-.25, .25], .35, .16);
  box(g, .22, .22, .75, c, 0, .46, 0); box(g, .2, .45, .2, c, 0, .7, .32); box(g, .24, .22, .42, c, 0, .96, .45);
  for (const s of [-1, 1]) box(g, .09, .3, .14, c, s * .14, 1.14, .38);
  box(g, .12, .32, .12, c, 0, .66, -.38);
  eyes(g, .09, 1, .67, .06);
  return g;
}
function reindeer() {
  const g = beast('Horse', { body: '#8a5436', face: '#a5672f', mane: '#f4ecd8', tail: '#f4ecd8' });
  for (const s of [-1, 1]) { box(g, .07, .5, .07, '#d8a25e', s * .18, 1.95, .55); box(g, .3, .07, .07, '#d8a25e', s * .32, 2.05, .55); }
  box(g, .12, .12, .1, '#ff2a2a', 0, 1.42, .98);
  return g;
}
function penguin() {
  const g = new THREE.Group();
  legs(g, '#f59a1d', [-.13, .13], [0], .1, .18);
  box(g, .45, .7, .35, '#27456e', 0, .45, 0); box(g, .3, .5, .05, '#f4f6fa', 0, .4, .18);
  box(g, .14, .08, .16, '#f59a1d', 0, .66, .24);
  eyes(g, .11, .74, .2, .07);
  box(g, .48, .1, .38, '#d8303a', 0, .6, 0);
  return g;
}
function alien(c) {
  const g = new THREE.Group();
  legs(g, c, [-.13, .13], [0], .25, .12);
  box(g, .34, .4, .26, c, 0, .45, 0); box(g, .6, .45, .45, c, 0, .9, 0);
  box(g, .2, .2, .05, '#ffffff', 0, .95, .24); box(g, .1, .1, .06, '#141418', 0, .95, .26);
  box(g, .25, .05, .05, '#2a4a2a', 0, .76, .24);
  for (const s of [-1, 1]) { box(g, .04, .3, .04, c, s * .18, 1.25, 0); box(g, .12, .12, .12, '#ffe14d', s * .18, 1.43, 0); }
  return g;
}

// name, how to build it, gait, and how big it looks
const RESIDENTS = {
  turtle: { count: 8, at: [[40, 44], [40, 53], [50, 41], [51, 55], [45, 60], [44, 37], [55, 46], [34, 54]], kinds: [['Baby turtle', babyTurtle, 'walk', 1]] },
  cloud: { count: 10, at: [[30, 25], [33, 26], [31, 29], [35, 29], [35, 25], [30, 58], [34, 58], [58, 30], [61, 66], [42, 70]],
    kinds: ['Sheep', 'Piglet', 'Cow', 'Sheep', 'Puppy'].map(n => [n, () => beast(n), 'walk', 1]) },
  dino: { count: 10, kinds: [['Longneck', () => longneck(), 'walk', 2], ['Three-horn', threehorn, 'walk', 1.6], ['Chomper', () => chomper(), 'walk', 1.7], ['Little longneck', () => longneck('#4fb0a0'), 'walk', 1]] },
  snow: { count: 36, kinds: [['Snow bunny', () => beast('Bunny', { body: '#ffffff', face: '#ffffff', tail: '#f4f4f4' }), 'hop', 1], ['Brown bunny', () => beast('Bunny'), 'hop', 1], ['Grey bunny', () => beast('Bunny', { body: '#a9acb6', face: '#c4c7d0' }), 'hop', 1]] },
  princess: { count: 10, kinds: [['Unicorn', () => unicorn(), 'walk', 1.2], ['Swan', swan, 'walk', 1], ['Lilac unicorn', () => unicorn('#a86be8'), 'walk', 1.2]] },
  farm: { count: 44, kinds: [...['Cow', 'Sheep', 'Chicken', 'Piglet', 'Horse', 'Duck', 'Puppy', 'Kitten'].map(n => [n, () => beast(n), n === 'Chicken' ? 'hop' : 'walk', 1]),
    ['Goat', goat, 'hop', 1], ['Donkey', donkey, 'walk', 1], ['Rooster', rooster, 'hop', 1], ['Turkey', turkey, 'walk', 1], ['Goose', goose, 'walk', 1]] },
  food: { count: 14, kinds: [['Pink cupcake', () => cupcake('#ff9fce'), 'hop', 1], ['Mint cupcake', () => cupcake('#9fe8c6'), 'hop', 1], ['Choc cupcake', () => cupcake('#8a5436'), 'walk', 1]] },
  laser: { count: 8, kinds: [['Green robot', () => robot('#38ffb0'), 'walk', 1], ['Pink robot', () => robot('#ff4ad0'), 'walk', 1]] },
  giant: { count: 9, kinds: [['Giant kitten', () => beast('Kitten'), 'walk', 5], ['Giant chicken', () => beast('Chicken'), 'hop', 5], ['Giant bunny', () => beast('Bunny'), 'hop', 5], ['Giant puppy', () => beast('Puppy'), 'walk', 4]] },
  dragon: { count: 8, kinds: [['Baby red dragon', () => dragon('#d8303a', '#f5852a'), 'walk', 1], ['Baby blue dragon', () => dragon('#3a6fc8', '#8fd0ff'), 'hop', 1]] },
  rainbow: { count: 14, kinds: [['Unicorn', () => unicorn('#3d9be0'), 'walk', 1.2], ['Candy bunny', () => beast('Bunny', { body: '#ffc2da', face: '#ffe0ec' }), 'hop', 1], ['Sky bunny', () => beast('Bunny', { body: '#bfe4ff', face: '#e0f2ff' }), 'hop', 1]] },
  car: { count: 0, kinds: [] },
  funfair: { count: 12, kinds: [['Clown', () => person('#ff4f6d', '#ffd9b0', '#3a6fc8', '#ff2a2a'), 'walk', 1], ['Juggler', () => person('#8b5fd6', '#d99a6c', '#f2cc33', '#6b4a30'), 'hop', 1], ['Balloon puppy', () => balloonDog('#ff6fa5'), 'hop', 1], ['Blue balloon puppy', () => balloonDog('#3d9be0'), 'hop', 1]] },
  christmas: { count: 16, kinds: [['Reindeer', reindeer, 'walk', 1.2], ['Elf', () => person('#18a050', '#ffd9b0', '#d8303a', '#d99a6c'), 'hop', 1], ['Penguin', penguin, 'walk', 1]] },
  asteroid: { count: 14, kinds: [['Green alien', () => alien('#7ae85a'), 'hop', 1], ['Purple alien', () => alien('#b07aff'), 'walk', 1], ['Space robot', () => robot('#ffe14d'), 'walk', 1]] },
};

const hash = (seed, i) => Math.imul(seed + i * 977 + 13, 2654435761) >>> 0;

export function spawnResidents(world, scene) {
  const set = RESIDENTS[world.place], out = [];
  if (!set) return out;
  const put = (name, model, gait, size, x, z, phase) => {
    const mesh = new THREE.Group();
    if (size > 2) model.scale.setScalar(size); else if (size > 1.2) model.scale.setScalar(size * .9);
    mesh.add(model);
    const mouth = MOUTHS[name] && { y: MOUTHS[name][0] * model.scale.y, z: MOUTHS[name][1] * model.scale.z };
    const love = heart(); love.visible = false; love.position.y = size > 2 ? size * 1.1 : 2.2; mesh.add(love);
    scene.add(mesh);
    out.push({ id: out.length, name, gait, mouth, resident: true, tall: size > 2 ? size * .45 : .6 * size, reach: .6 * Math.max(1, size), range: size > 2 ? 3 : 1.8, home: { x: x + .5, y: world.ground(x, z) + 1, z: z + .5 }, mesh, heart: love, phase });
  };
  set.at?.forEach(([x, z], i) => { // an island that says exactly where its animals live
    const [name, build, gait, size] = set.kinds[i % set.kinds.length];
    put(name, build(), gait, size, x, z, i * 1.7);
  });
  for (let i = 0; out.length < set.count && i < 600; i++) {
    const h = hash(world.seed, i), angle = (h % 628) / 100, d = 15 + ((h >>> 10) % 1000) / 1000 * 17;
    const x = Math.floor(48 + Math.cos(angle) * d), z = Math.floor(48 + Math.sin(angle) * d);
    const y = world.ground(x, z);
    if (world.top(x, z) !== y || y < 9 || y > 13) continue; // on open ground, not up a tree or on a roof
    const [name, build, gait, size] = set.kinds[out.length % set.kinds.length];
    put(name, build(), gait, size, x, z, i * 1.7);
  }
  if (world.place === 'princess') PRINCESSES.forEach(([name, ...look], i) => {
    let spot = AT_CASTLE[i];
    for (let k = 0; !spot && k < 200; k++) { // the others stroll on open grass, nearer the arrival spot
      const h = hash(world.seed, 700 + i * 31 + k), angle = (h % 628) / 100, d = 5 + ((h >>> 10) % 1000) / 1000 * 7;
      const x = Math.floor(48 + Math.cos(angle) * d), z = Math.floor(48 + Math.sin(angle) * d);
      if (world.top(x, z) === world.ground(x, z) && world.ground(x, z) >= 9 && world.ground(x, z) <= 13) spot = [x, z];
    }
    if (!spot) return;
    put('Princess ' + name, princess(...look), 'walk', 1, ...spot, i * 2.3);
    out[out.length - 1].proper = true; // a real name, so no "The" in front of it
  });
  return out;
}

// where each dinosaur breathes fire from: height and how far forward
const MOUTHS = { Longneck: [2.42, 1.2], 'Little longneck': [2.42, 1.2], 'Three-horn': [.8, 1.3], Chomper: [1.42, 1.15] };

// ---------- pets ----------
export const PETS = [
  ['No pet', null],
  ['Puppy', () => beast('Puppy')],
  ['Kitten', () => beast('Kitten')],
  ['Bunny', () => beast('Bunny', { body: '#ffffff', face: '#ffffff' })],
  ['Panda', () => beast('Panda', { size: .7 })],
  ['Baby dragon', () => dragon('#4cb85a', '#ffe14d')],
  ['Baby dino', () => longneck('#f08bb4')],
  ['Unicorn', () => unicorn('#8b5fd6')],
  ['Robot', () => robot('#3d9be0')],
];
export function makePet(i) {
  const g = new THREE.Group(), model = PETS[i][1]();
  model.scale.setScalar(PETS[i][0] === 'Baby dino' ? .38 : PETS[i][0] === 'Unicorn' ? .55 : .7);
  g.add(model);
  return g;
}
// trots along behind and to one side of its owner
export function movePet(pet, owner, dt, now, small) {
  const tx = owner.x + Math.sin(owner.yaw) * 1.3 + Math.cos(owner.yaw) * .8, tz = owner.z + Math.cos(owner.yaw) * 1.3 - Math.sin(owner.yaw) * .8;
  const dx = tx - pet.position.x, dz = tz - pet.position.z, far = Math.hypot(dx, dz);
  if (far > 10) pet.position.set(tx, owner.y, tz);
  else {
    const k = Math.min(1, dt * 5);
    pet.position.x += dx * k; pet.position.z += dz * k; pet.position.y += (owner.y - pet.position.y) * Math.min(1, dt * 10);
  }
  if (far > .15) pet.rotation.y = Math.atan2(dx, dz);
  pet.scale.setScalar(small ? .55 : 1);
  pet.children[0].position.y = far > .15 ? Math.abs(Math.sin(now / 90)) * .12 : 0;
}

// ---------- cars ----------
export const CAR_COLOURS = ['#e5484d', '#3a6fc8', '#f2cc33', '#4cb85a', '#8b5fd6', '#f5852a'];
export function makeCar(colour) {
  const g = new THREE.Group(), c = CAR_COLOURS[colour];
  box(g, 1.2, .35, 2, c, 0, .42, 0);
  box(g, 1.1, .22, .5, c, 0, .7, .7);
  box(g, 1.1, .35, .12, '#bfe4ff', 0, .75, -.75);
  for (const x of [-.62, .62]) for (const z of [-.65, .65]) box(g, .2, .42, .42, '#1c1c22', x, .22, z);
  for (const x of [-.38, .38]) box(g, .22, .12, .06, '#fff6b0', x, .5, 1.02);
  return g;
}

// ---------- the things that move around each island ----------
export function makeScenery(world, scene) {
  const place = world.place, things = [], updates = [], cars = [];
  const add = o => { scene.add(o); things.push(o); return o; };
  let zapped = () => false;

  if (place === 'tornado') updates.push(...makeStorm(add));
  if (place === 'turtle') updates.push(...makeTurtle(add));
  if (place === 'cloud') {
    // the shimmer inside the purple gate
    const shimmer = new THREE.Mesh(new THREE.BoxGeometry(.2, 4, 3), new THREE.MeshBasicMaterial({ color: '#a23cff', transparent: true, opacity: .7 }));
    shimmer.position.set(68.5, 27, 69.5); add(shimmer);
    updates.push(now => { shimmer.material.opacity = .65 + Math.sin(now / .3) * .15; });
    // the game only draws the tops of water, so the two falls are drawn here, with foam streaks running down
    const blue = new THREE.MeshBasicMaterial({ color: '#4aa8f0', transparent: true, opacity: .75 }), foam = new THREE.MeshBasicMaterial({ color: '#e8f8ff' });
    for (const [x, top, bottom] of [[18.5, 25, 8.85], [70.5, 30, 25]]) {
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(.9, top - bottom, 3), blue);
      sheet.position.set(x, (top + bottom) / 2, 48.5); add(sheet);
      const drops = [];
      for (let i = 0; i < 14; i++) drops.push(add(new THREE.Mesh(new THREE.BoxGeometry(.94, .7, .16), foam)));
      updates.push(now => drops.forEach((drop, i) =>
        drop.position.set(x - .02, top - .4 - (now / .11 + i * 3.7) % (top - bottom - .7), 47.2 + (i * 5 % 14) * .19)));
    }
    // fat white clouds drifting round, below the island
    const white = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85 }), cube = new THREE.BoxGeometry(1, 1, 1);
    const puffs = [];
    for (let i = 0; i < 18; i++) {
      const cloud = new THREE.Group();
      for (const [x, y, z, w, h, d] of [[0, 0, 0, 5, 1.4, 3.5], [1.6, .9, .6, 2.6, 1.2, 2.2], [-2, .7, -.6, 2.2, 1, 2.2]]) {
        const m = new THREE.Mesh(cube, white); m.position.set(x, y, z); m.scale.set(w, h, d); cloud.add(m);
      }
      puffs.push(add(cloud));
    }
    updates.push(now => puffs.forEach((cloud, i) => {
      const a = i * Math.PI * 2 / puffs.length + now / 90, r = 50 + (i % 3) * 13;
      cloud.position.set(48 + Math.cos(a) * r, 10.5 + (i % 4) * 1.7, 48 + Math.sin(a) * r);
    }));
  }
  if (place === 'car') {
    for (let i = 0; i < 6; i++) { // parked cars waiting for a driver
      const a = i * Math.PI / 3 + .5, x = 48 + Math.cos(a) * 16, z = 48 + Math.sin(a) * 16;
      const mesh = add(makeCar(i));
      mesh.position.set(x, 11, z); mesh.rotation.y = -a;
      cars.push({ car: true, colour: i, name: 'car', tall: .6, reach: 1.2, mesh, heart: { visible: false } });
    }
    for (let i = 0; i < 4; i++) { // cars going round the track
      const mesh = add(makeCar((i + 2) % 6));
      updates.push(t => { const a = t * (.32 + i * .03) + i * 1.6, r = 21 + (i % 2) * 4; mesh.position.set(48 + Math.cos(a) * r, 11, 48 + Math.sin(a) * r); mesh.rotation.y = -a; });
    }
  }
  if (place === 'dragon') for (let i = 0; i < 5; i++) {
    const mesh = add(dragon(['#d8303a', '#3a6fc8', '#4cb85a', '#8b5fd6', '#f5852a'][i], '#ffd27a'));
    mesh.scale.setScalar(2.2);
    updates.push(t => {
      const way = i % 2 ? 1 : -1, a = way * t * (.22 + i * .02) + i * 1.3, r = 16 + i * 4;
      mesh.position.set(48 + Math.cos(a) * r, 24 + i * 1.6 + Math.sin(t + i) * 1.5, 48 + Math.sin(a) * r);
      mesh.rotation.y = way > 0 ? -a : Math.PI - a;
      mesh.userData.wings.forEach((w, k) => w.rotation.z = Math.sin(t * 4 + i) * .5 * (k ? 1 : -1));
    });
  }
  if (place === 'laser') {
    const beams = [];
    for (let i = 0; i < 5; i++) { // low beams that sweep round; jump over them
      const a = i * Math.PI * 2 / 5 + .3, cx = 48 + Math.cos(a) * 21, cz = 48 + Math.sin(a) * 21;
      const colour = ['#ff3b6b', '#38ffb0', '#ffe14d', '#ff4ad0', '#3dd0ff'][i];
      const g = add(new THREE.Group());
      g.position.set(cx, 11.4, cz);
      box(g, 11, .12, .12, colour, 0, 0, 0); box(g, .5, .8, .5, '#c8ccd8', 0, -.1, 0);
      beams.push({ g, speed: (i % 2 ? -1 : 1) * (.7 + i * .08) });
      const sky = add(new THREE.Mesh(new THREE.BoxGeometry(.18, 40, .18), flat(colour)));
      sky.position.set(cx, 30, cz);
      updates.push(t => { sky.rotation.z = Math.sin(t * .6 + i) * .5; sky.rotation.x = Math.cos(t * .5 + i) * .4; });
    }
    updates.push(t => beams.forEach(b => b.g.rotation.y = t * b.speed));
    zapped = p => beams.some(b => {
      const dx = p.x - b.g.position.x, dz = p.z - b.g.position.z, a = b.g.rotation.y;
      const along = dx * Math.cos(a) - dz * Math.sin(a), across = dx * Math.sin(a) + dz * Math.cos(a);
      return Math.abs(along) < 5.5 && Math.abs(across) < .35 && p.y < 11.45 && p.y > 9.8;
    });
  }
  if (place === 'asteroid') for (let i = 0; i < 14; i++) { // rocks tumbling overhead
    const g = add(new THREE.Group()), size = 1 + (i % 4) * .8;
    box(g, size, size * .8, size * .9, '#7a7488', 0, 0, 0); box(g, size * .6, size * .6, size * 1.1, '#5d586a', size * .3, size * .2, 0);
    updates.push(t => {
      const a = t * (.04 + (i % 5) * .012) * (i % 2 ? 1 : -1) + i * .9, r = 22 + (i % 6) * 6;
      g.position.set(48 + Math.cos(a) * r, 30 + (i % 5) * 3, 48 + Math.sin(a) * r);
      g.rotation.set(t * .3 + i, t * .2, i);
    });
  }
  if (place === 'snow' || place === 'christmas') {
    const n = 700, pos = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) pos[i] = Math.random() * 30;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const flakes = add(new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffffff', size: .14 })));
    flakes.frustumCulled = false;
    updates.push((t, dt, eye) => {
      for (let i = 0; i < n; i++) { pos[i * 3 + 1] -= dt * 2; if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] += 30; }
      geo.attributes.position.needsUpdate = true;
      flakes.position.set(eye.x - 15, eye.y - 10, eye.z - 15);
    });
  }
  return {
    cars,
    zapped: p => zapped(p),
    update(now, dt, eye) { for (const u of updates) u((now % 1e7) / 1000, dt, eye); },
    remove() { for (const o of things) scene.remove(o); },
  };
}
