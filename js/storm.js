// Tornado Island: roaming tornadoes, a lid of dark cloud, lightning, thunder and rain.
// Nothing here hurts anyone or changes a block.
import * as THREE from '../vendor/three.module.js';
import { play } from './sound.js';

const GROUND = 11, NEAR = 10; // the first NEAR tornadoes roam the island, the rest are giants out at sea
export const TORNADOES = 16, TOP = GROUND + 14;

// worked out from the clock alone, so both children see them in the same places
export function tornadoAt(i, t) {
  const far = i >= NEAR, way = i % 2 ? -1 : 1;
  const a = i * 2.4 + way * t * (far ? .025 : .07 + (i % 3) * .015);
  const r = far ? 55 + (i % 3) * 8 : 26 + (i % 3) * 4 + Math.sin(t * .3 + i) * 2;
  return { x: 48 + Math.cos(a) * r, z: 48 + Math.sin(a) * r };
}

// how fast a tornado carries someone standing at p, or null if none has hold of them
export function whirl(p, t) {
  if (p.y > TOP) return null;
  for (let i = 0; i < NEAR; i++) {
    const c = tornadoAt(i, t), dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || .01;
    if (d > 2) continue;
    const next = tornadoAt(i, t + .1);
    return { vx: (next.x - c.x) * 10 - dz / d * 5 - dx * 2, vz: (next.z - c.z) * 10 + dx / d * 5 - dz * 2, vy: 8 };
  }
  return null;
}

const see = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });

function funnel() {
  const g = new THREE.Group(), rings = [];
  for (let k = 0; k < 12; k++) {
    const low = .5 + k * k * .027 + k * .12, high = .5 + (k + 1) * (k + 1) * .027 + (k + 1) * .12;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(high, low, 1.5, 9, 1, true), see(k % 2 ? '#c3cad8' : '#8d96ab', .5));
    ring.position.y = .75 + k * 1.4;
    g.add(ring); rings.push(ring);
  }
  const bits = [];
  for (let j = 0; j < 14; j++) { // twigs and clods going round
    const bit = new THREE.Mesh(new THREE.BoxGeometry(.3, .2, .3), new THREE.MeshBasicMaterial({ color: ['#6b4a30', '#4f9a35', '#8a8c94'][j % 3] }));
    g.add(bit); bits.push(bit);
  }
  return { g, rings, bits };
}

export function makeStorm(add) {
  const updates = [];
  for (let i = 0; i < TORNADOES; i++) {
    const { g, rings, bits } = funnel();
    add(g);
    if (i >= NEAR) g.scale.set(2, 1.8, 2);
    updates.push(t => {
      const c = tornadoAt(i, t);
      g.position.set(c.x, i >= NEAR ? 6 : GROUND, c.z);
      rings.forEach((ring, k) => {
        ring.rotation.y = t * (7 - k * .3);
        ring.position.x = Math.sin(t * 2 + k * .5 + i) * k * .11;
        ring.position.z = Math.cos(t * 1.6 + k * .5 + i) * k * .11;
      });
      bits.forEach((bit, j) => {
        const up = (j * 1.3 + t * 2) % 14, a = t * 5 + j * 2, r = .9 + up * up * .028 + up * .1;
        bit.position.set(Math.cos(a) * r, up, Math.sin(a) * r);
        bit.rotation.set(a, a * .7, 0);
      });
    });
  }

  // dark clouds: one material, so lightning can light them all up together
  const dark = new THREE.MeshBasicMaterial({ color: '#343a4a' }), darker = new THREE.MeshBasicMaterial({ color: '#272c39' });
  const calm = [dark.color.clone(), darker.color.clone()], lit = new THREE.Color('#aab4d8');
  const puff = new THREE.BoxGeometry(1, 1, 1);
  for (let i = 0; i < 130; i++) {
    const m = add(new THREE.Mesh(puff, i % 2 ? dark : darker));
    const x = (i * 47) % 170 - 37, z = (i * 71) % 170 - 37;
    m.scale.set(9 + i % 5 * 3, 2 + i % 3, 8 + i % 4 * 3);
    updates.push(t => m.position.set(((x + t * 1.5 + 40) % 180) - 40, 33 + (i % 4) * 1.6, z));
  }

  // lightning: one forked bolt at a time, with a single soft flash and no flickering
  const white = new THREE.MeshBasicMaterial({ color: '#fdfbff', fog: false });
  const bolt = add(new THREE.Group()), pieces = [];
  for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(puff, white); bolt.add(m); pieces.push(m); }
  const from = new THREE.Vector3(), to = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const stretch = (m, a, b, wide) => {
    m.position.copy(a).add(b).multiplyScalar(.5);
    m.scale.set(wide, a.distanceTo(b), wide);
    m.quaternion.setFromUnitVectors(up, to.clone().copy(b).sub(a).normalize());
  };
  let wait = 2, age = 9, rumble = 0;
  updates.push((t, dt) => {
    age += dt; wait -= dt;
    if (wait <= 0) {
      wait = 3 + Math.random() * 4; age = 0; rumble = .3 + Math.random() * .8;
      const a = Math.random() * Math.PI * 2, r = 20 + Math.random() * 35;
      from.set(48 + Math.cos(a) * r, 33, 48 + Math.sin(a) * r);
      const points = [from.clone()];
      for (let k = 1; k <= 10; k++) points.push(new THREE.Vector3(from.x + (Math.random() - .5) * 4, 33 - k * 2.3, from.z + (Math.random() - .5) * 4));
      for (let k = 0; k < 10; k++) stretch(pieces[k], points[k], points[k + 1], .35);
      for (let k = 10; k < 14; k++) { // side forks
        const start = points[k - 8];
        stretch(pieces[k], start, start.clone().add(new THREE.Vector3((Math.random() - .5) * 8, -3 - Math.random() * 3, (Math.random() - .5) * 8)), .18);
      }
    }
    bolt.visible = age < .3;
    const glow = Math.max(0, 1 - age / .6);
    dark.color.copy(calm[0]).lerp(lit, glow); darker.color.copy(calm[1]).lerp(lit, glow * .7);
    if (rumble > 0 && (rumble -= dt) <= 0) play('thunder');
  });

  // rain that falls around whoever is looking
  const drops = 900, at = new Float32Array(drops * 6), seed = Array.from({ length: drops * 3 }, () => Math.random() * 30);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(at, 3));
  const rain = add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#a9c4e8', transparent: true, opacity: .55 })));
  rain.frustumCulled = false;
  updates.push((t, dt, eye) => {
    for (let i = 0; i < drops; i++) {
      seed[i * 3 + 1] = (seed[i * 3 + 1] - dt * 18 + 30) % 30;
      const x = seed[i * 3], y = seed[i * 3 + 1], z = seed[i * 3 + 2];
      at.set([x, y, z, x + .08, y + .7, z], i * 6);
    }
    geo.attributes.position.needsUpdate = true;
    rain.position.set(eye.x - 15, eye.y - 12, eye.z - 15);
  });
  return updates;
}
