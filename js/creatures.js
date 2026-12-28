import * as THREE from '../vendor/three.module.js';
import { BLOCK, HOME, FAR } from './world.js';

export const CHARACTERS = [
  { name: 'Fox', body: '#e8772e', face: '#f59a4d', ears: 'point' },
  { name: 'Frog', body: '#4cb85a', face: '#6fd27b', ears: 'eyes' },
  { name: 'Panda', body: '#2b2b33', face: '#f4f4f4', ears: 'round' },
  { name: 'Cat', body: '#8b5fd6', face: '#b694ee', ears: 'point' },
  { name: 'Bunny', body: '#f08bb4', face: '#ffc2da', ears: 'long' },
  { name: 'Penguin', body: '#27456e', face: '#dbe9ff', ears: 'none' },
];
// leg = leg height, len = body length
export const ANIMALS = [
  { name: 'Cow', body: '#5a3d2b', face: '#6d4c37', ears: 'round', size: 1.15, leg: .36, len: .95, spots: '#f2efe8', horns: true },
  { name: 'Chicken', body: '#f7f5ee', face: '#fbfaf5', ears: 'none', size: .65, leg: .2, len: .55, two: true, comb: true, wings: true },
  { name: 'Sheep', body: '#f1f1ee', face: '#d9c3a8', ears: 'round', size: 1, leg: .26, len: .8, woolly: true },
  { name: 'Piglet', body: '#f4a6b4', face: '#ffbcc8', ears: 'point', size: .85, leg: .2, len: .8, snout: '#e57f95' },
  { name: 'Horse', body: '#a5672f', face: '#b9783c', ears: 'point', size: 1.2, leg: .58, len: .95, mane: '#3f2715', tail: '#3f2715' },
  { name: 'Puppy', body: '#d8a25e', face: '#e8bb7e', ears: 'flop', size: .75, leg: .26, len: .7, tail: '#d8a25e' },
  { name: 'Kitten', body: '#8c8f99', face: '#a9acb6', ears: 'point', size: .65, leg: .22, len: .65, tail: '#8c8f99' },
  { name: 'Fox', body: '#e2701f', face: '#f08a3c', ears: 'point', size: .85, leg: .24, len: .8, tail: '#f6f1ea' },
  { name: 'Duck', body: '#f5d442', face: '#ffe264', ears: 'none', size: .65, leg: .14, len: .65, two: true, wings: true },
  { name: 'Bunny', body: '#c9a27c', face: '#ddbb98', ears: 'long', size: .7, leg: .14, len: .55, tail: '#ffffff' },
  { name: 'Panda', body: '#f4f4f4', face: '#f4f4f4', ears: 'round', size: 1.1, leg: .24, len: .85, spots: '#2b2b33', legs: '#2b2b33' },
];

export function faceCanvas(c) {
  const el = document.createElement('canvas');
  el.width = el.height = 16;
  const g = el.getContext('2d');
  const px = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  px(c.face, 0, 0, 16, 16);
  if (c.name === 'Panda') { px('#2b2b33', 2, 4, 5, 5); px('#2b2b33', 9, 4, 5, 5); }
  px('#fff', 3, 5, 3, 3); px('#fff', 10, 5, 3, 3); px('#141418', 4, 6, 2, 2); px('#141418', 10, 6, 2, 2);
  const beak = ['Chicken', 'Duck', 'Penguin', 'Goose', 'Turkey', 'Rooster'].includes(c.name);
  if (beak) px('#f59a1d', 6, 9, 4, 3); else { px('#141418', 7, 9, 2, 2); px('#141418', 5, 12, 6, 1); }
  return el;
}

const flat = color => new THREE.MeshBasicMaterial({ color });
function box(w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}
function head(c, size, y, z) {
  const tex = new THREE.CanvasTexture(faceCanvas(c));
  tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
  const side = flat(c.face), front = new THREE.MeshBasicMaterial({ map: tex });
  const g = new THREE.Group();
  g.add(box(size, size, size, [side, side, side, side, front, side], 0, 0, 0));
  const ear = flat(c.name === 'Panda' ? '#2b2b33' : c.body);
  if (c.name === 'Cow') g.add(box(size * .7, size * .3, size * .12, flat('#e9b7a6'), 0, -size * .32, size * .52));
  if (c.snout) g.add(box(size * .45, size * .3, size * .14, flat(c.snout), 0, -size * .18, size * .55));
  if (['Chicken', 'Duck', 'Goose', 'Turkey', 'Rooster'].includes(c.name)) g.add(box(size * .4, size * .18, size * .3, flat('#f59a1d'), 0, -size * .14, size * .62));
  if (c.comb) g.add(box(size * .16, size * .22, size * .45, flat('#d8303a'), 0, size * .6, 0));
  if (c.horns) for (const s of [-1, 1]) g.add(box(size * .12, size * .3, size * .12, flat('#efe6cf'), s * size * .3, size * .62, 0));
  for (const s of [-1, 1]) {
    if (c.ears === 'point') g.add(box(size * .25, size * .3, size * .15, ear, s * size * .32, size * .62, 0));
    if (c.ears === 'round') g.add(box(size * .32, size * .24, size * .15, ear, s * size * .38, size * .56, 0));
    if (c.ears === 'flop') g.add(box(size * .2, size * .5, size * .25, flat('#8a5a30'), s * size * .6, size * .08, 0));
    if (c.ears === 'long') g.add(box(size * .2, size * .7, size * .12, ear, s * size * .24, size * .82, 0));
    if (c.ears === 'eyes') g.add(box(size * .3, size * .3, size * .3, ear, s * size * .3, size * .6, size * .2));
  }
  g.position.set(0, y, z);
  return g;
}

// A player, feet at the origin, facing +z.
export function makeAvatar(look) {
  const c = CHARACTERS[look], g = new THREE.Group(), body = flat(c.body), dark = flat('#3a3a46');
  for (const s of [-1, 1]) {
    g.add(box(.22, .5, .25, dark, s * .14, .25, 0));
    g.add(box(.16, .55, .2, body, s * .36, .8, 0));
  }
  g.add(box(.52, .6, .32, body, 0, .8, 0));
  g.add(head(c, .55, 1.38, 0));
  const crown = new THREE.Group();
  crown.add(box(.4, .1, .4, flat('#ffd21f'), 0, 1.72, 0));
  for (const x of [-.15, 0, .15]) crown.add(box(.08, .12, .08, flat('#ffd21f'), x, 1.82, .15));
  crown.visible = false;
  g.add(crown);
  g.userData.crown = crown;
  return g;
}

export function makeAnimal(a) {
  const g = new THREE.Group(), body = flat(a.body), legs = flat(a.legs || (a.two ? '#f59a1d' : '#4a3b30'));
  const top = a.leg + .42, front = a.len / 2;
  const trunk = a.woolly ? .66 : .54;
  g.add(box(trunk, a.woolly ? .54 : .44, a.len, body, 0, a.leg + .22, 0));
  if (a.spots) {
    const spot = flat(a.spots);
    g.add(box(trunk + .02, .2, a.len * .3, spot, 0, a.leg + .3, a.len * .16));
    g.add(box(trunk * .5, .46, a.len * .26, spot, .14, a.leg + .22, -a.len * .24));
  }
  if (a.wings) for (const s of [-1, 1]) g.add(box(.08, .24, a.len * .65, body, s * .31, a.leg + .24, -.03));
  const limbs = [];
  for (const x of [-.18, .18]) for (const z of a.two ? [0] : [-front + .12, front - .12]) {
    const hip = new THREE.Group();
    hip.position.set(x, a.leg, z);
    hip.add(box(a.two ? .08 : .15, a.leg, a.two ? .08 : .15, legs, 0, -a.leg / 2, 0));
    if (a.two) hip.add(box(.16, .05, .2, legs, 0, -a.leg + .025, .05));
    limbs.push(hip); g.add(hip);
  }
  g.add(head(a, .44, top, front + .02));
  if (a.mane) g.add(box(.14, .5, .2, flat(a.mane), 0, top, front - .2));
  if (a.tail) g.add(box(.14, .14, .4, flat(a.tail), 0, a.leg + .34, -front - .16));
  g.scale.setScalar(a.size);
  g.userData.limbs = limbs;
  return g;
}

export function heart() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.font = '54px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ff3d6e';
  g.fillText('\u2665', 32, 34);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) }));
  s.scale.setScalar(.7);
  s.position.y = 1.9;
  return s;
}

// Homes come from the world seed, and wandering from the clock, so both players see the same animals.
export function spawnAnimals(world, scene) {
  const out = [];
  for (let i = 0, n = 0; out.length < 32 && i < 900; i++) {
    const h = Math.imul(world.seed + i * 977 + 13, 2654435761) >>> 0;
    const isle = out.length < 27 ? HOME : FAR;
    const angle = (h % 628) / 100, d = 4 + ((h >>> 10) % 1000) / 1000 * (isle.r * .78 - 4);
    const x = Math.floor(isle.x + Math.cos(angle) * d), z = Math.floor(isle.z + Math.sin(angle) * d);
    const y = world.top(x, z), g = world.get(x, y, z);
    if (g !== BLOCK.GRASS && g !== BLOCK.SNOW && g !== BLOCK.SAND) continue;
    const kind = ANIMALS[n++ % ANIMALS.length];
    const mesh = makeAnimal(kind);
    scene.add(mesh);
    const h3 = heart(); h3.visible = false; h3.position.y = kind.leg + 1.25; mesh.add(h3);
    out.push({ id: out.length, name: kind.name, tall: (kind.leg + .42) * kind.size, home: { x: x + .5, y: y + 1, z: z + .5 }, mesh, heart: h3, phase: h % 1000 });
  }
  return out;
}

export function moveAnimals(animals, world, now, eye) {
  const t = (now % 1e7) / 1000;
  for (const a of animals) {
    const s = t * .25 + a.phase;
    const x = a.home.x + Math.sin(s) * 1.6, z = a.home.z + Math.cos(s * .7) * 1.6;
    let y = world.top(Math.floor(x), Math.floor(z)) + 1;
    if (Math.abs(y - a.home.y) > 3) y = a.home.y;
    a.mesh.visible = !eye || Math.hypot(x - eye.x, z - eye.z) < 42; // saves work on tablets
    if (!a.mesh.visible) { a.mesh.position.set(x, y, z); continue; }
    a.mesh.position.set(x, y + Math.abs(Math.sin(t * 5 + a.phase)) * .08, z);
    a.mesh.userData.limbs.forEach((l, i) => l.rotation.x = Math.sin(t * 6 + a.phase + (i % 2 ? Math.PI : 0)) * .45);
    a.mesh.rotation.y = Math.atan2(Math.cos(s) * 1.6, -Math.sin(s * .7) * 1.12);
  }
}
