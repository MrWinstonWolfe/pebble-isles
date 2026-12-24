// Fairground rides, the Christmas sleigh and the rocket. Tap a ticket stand to hop on.
// Positions come from the clock, so both players see the rides in the same places.
import * as THREE from '../vendor/three.module.js';
import { label } from './portals.js';

const flat = color => new THREE.MeshBasicMaterial({ color });
function box(g, w, h, d, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flat(color));
  m.position.set(x, y, z);
  g.add(m);
  return m;
}
const COLOURS = ['#e5484d', '#3a6fc8', '#f2cc33', '#4cb85a', '#8b5fd6', '#f5852a', '#ff6fa5', '#2fc4b2'];
const Y = 11; // standing height on the flat middle of an island

export function makeRides(world, scene) {
  const things = [], updates = [], stands = [];
  const add = o => { scene.add(o); things.push(o); return o; };
  const group = (x = 0, y = 0, z = 0) => { const g = add(new THREE.Group()); g.position.set(x, y, z); return g; };

  // seat(t) says where the rider is and which way they look
  function stand(name, x, z, colour, seat) {
    const g = group(x, Y, z);
    box(g, .15, 1.2, .15, '#6b4a30', 0, .6, 0);
    box(g, 1.1, .6, .12, colour, 0, 1.4, 0);
    const text = label(name); text.position.y = 2.2; g.add(text);
    stands.push({ funride: true, name, tall: 1.2, reach: 1.1, mesh: g, heart: { visible: false }, seat, exit: { x: x + 1.2, y: Y, z: z + 1.2 } });
  }
  const look = (dx, dz) => Math.atan2(-dx, -dz); // the yaw that faces along (dx, dz)

  if (world.place === 'funfair') {
    // the big wheel
    const cx = 48, cy = Y + 10.5, cz = 20, R = 9;
    const frame = group();
    for (const s of [-1, 1]) for (const side of [-1, 1]) box(frame, .4, 11.5, .4, '#c8ccd8', cx + side * 3, Y + 5, cz + s * 1.3).rotation.z = side * .27;
    const wheel = group(cx, cy, cz);
    for (let i = 0; i < 8; i++) box(wheel, R * 2, .15, .15, '#f4f6fa', 0, 0, 0).rotation.z = i * Math.PI / 8;
    for (let i = 0; i < 32; i++) { const a = i * Math.PI / 16; box(wheel, 1.85, .25, .25, COLOURS[i % 8], Math.cos(a) * R, Math.sin(a) * R, 0).rotation.z = a + Math.PI / 2; }
    const cars = Array.from({ length: 8 }, (_, i) => { const c = group(); box(c, 1.5, .2, 1.4, COLOURS[i], 0, -1.3, 0); box(c, 1.5, .6, .12, COLOURS[i], 0, -.9, -.65); box(c, .1, 1.3, .1, '#8c93ad', 0, -.6, 0); return c; });
    const turn = (t, i) => t * .25 + i * Math.PI / 4;
    updates.push(t => { wheel.rotation.z = t * .25; cars.forEach((c, i) => c.position.set(cx + Math.cos(turn(t, i)) * R, cy + Math.sin(turn(t, i)) * R, cz)); });
    stand('Big wheel', 48, 29, '#e5484d', t => ({ x: cx + Math.cos(turn(t, 0)) * R, y: cy + Math.sin(turn(t, 0)) * R - 1.2, z: cz + .4, yaw: Math.PI }));

    // the carousel
    const mx = 74, mz = 48, base = group(mx, Y, mz), roof = group(mx, Y + 4.2, mz), poles = group(mx, Y, mz);
    box(base, 9, .3, 9, '#ff6fa5', 0, .15, 0).rotation.y = Math.PI / 4; box(base, 9, .28, 9, '#ff6fa5', 0, .15, 0);
    box(base, .6, 4.4, .6, '#f7c51c', 0, 2.2, 0);
    for (let k = 0; k < 4; k++) box(roof, 9 - k * 2.1, .4, 9 - k * 2.1, k % 2 ? '#f4f6fa' : '#e5484d', 0, k * .4, 0);
    const horses = Array.from({ length: 6 }, (_, i) => {
      const h = group(), c = COLOURS[i + 1];
      box(h, .45, .45, 1.1, '#ffffff', 0, 0, 0); box(h, .3, .5, .35, '#ffffff', 0, .4, .5); box(h, .12, .5, .3, c, 0, .45, .3);
      box(h, .5, .12, .45, c, 0, .28, -.05); box(h, .08, 3.6, .08, '#f7c51c', 0, 1, 0);
      return h;
    });
    const spin = (t, i) => t * .6 + i * Math.PI / 3;
    const horse = (t, i) => ({ x: mx + Math.cos(spin(t, i)) * 3.4, y: Y + 1.2 + Math.sin(t * 3 + i * 2) * .35, z: mz + Math.sin(spin(t, i)) * 3.4 });
    updates.push(t => horses.forEach((h, i) => { const p = horse(t, i); h.position.set(p.x, p.y, p.z); h.rotation.y = -spin(t, i); }));
    stand('Carousel', 66, 48, '#8b5fd6', t => { const p = horse(t, 0), a = spin(t, 0); return { x: p.x, y: p.y - .5, z: p.z, yaw: look(-Math.sin(a), Math.cos(a)) }; });

    // the roller coaster, all the way round the island
    const track = a => ({ x: 48 + Math.cos(a) * 35, y: Y + 4 + Math.sin(a * 5) * 3, z: 48 + Math.sin(a) * 35 });
    const rails = group();
    for (let i = 0; i < 180; i++) {
      const a = i / 180 * Math.PI * 2, p = track(a), q = track(a + Math.PI / 90);
      const tie = box(rails, 1.3, .18, .5, i % 2 ? '#e5484d' : '#f4f6fa', p.x, p.y, p.z);
      tie.lookAt(q.x, q.y, q.z);
      if (i % 6 === 0) box(rails, .25, p.y - 7, .25, '#c8ccd8', p.x, (p.y + 7) / 2, p.z);
    }
    const trucks = [0, 1, 2].map(i => { const c = group(); box(c, 1.1, .5, 1.4, COLOURS[i * 2], 0, .35, 0); box(c, 1.1, .4, .15, COLOURS[i * 2 + 1], 0, .75, -.65); return c; });
    updates.push(t => trucks.forEach((c, i) => { const a = t * .28 - i * .047, p = track(a), q = track(a + .02); c.position.set(p.x, p.y, p.z); c.lookAt(q.x, q.y, q.z); }));
    stand('Roller coaster', 40, 66, '#f2cc33', t => { const a = t * .28, p = track(a); return { x: p.x, y: p.y + .2, z: p.z, yaw: look(-Math.sin(a), Math.cos(a)) }; });
  }

  const flyer = (name, x, z, colour, make, path) => {
    const g = group();
    make(g);
    updates.push(t => { const p = path(t); g.position.set(p.x, p.y, p.z); g.rotation.y = p.yaw + Math.PI; });
    stand(name, x, z, colour, path);
  };
  if (world.place === 'christmas') flyer('Sleigh ride', 52, 30, '#d8303a', g => {
    box(g, 1.6, .5, 2, '#d8303a', 0, .1, 0); box(g, 1.6, .7, .2, '#d8303a', 0, .6, -1);
    for (const s of [-1, 1]) box(g, .15, .15, 2.6, '#f7c51c', s * .75, -.35, .1);
    box(g, .8, .7, .7, '#4cb85a', 0, .65, -.6);
    for (let i = 0; i < 2; i++) for (const s of [-1, 1]) {
      const z = 2.6 + i * 1.9, x = s * .55;
      box(g, .45, .45, 1, '#8a5436', x, .2, z); box(g, .35, .4, .35, '#8a5436', x, .6, z + .55);
      box(g, .12, .12, .12, i === 1 && s === 1 ? '#ff2a2a' : '#22222a', x, .6, z + .76);
      for (const k of [-1, 1]) { box(g, .06, .45, .06, '#d8a25e', x + k * .14, 1, z + .5); box(g, .2, .06, .06, '#d8a25e', x + k * .24, 1.1, z + .5); }
      for (const lz of [-.35, .35]) box(g, .1, .45, .1, '#6b4a30', x, -.2, z + lz);
    }
  }, t => { const a = t * .18; return { x: 48 + Math.cos(a) * 26, y: Y + 22 + Math.sin(t * .8) * 1.2, z: 48 + Math.sin(a) * 26, yaw: look(-Math.sin(a), Math.cos(a)) }; });

  if (world.place === 'asteroid') flyer('Rocket', 56, 30, '#38ffb0', g => {
    box(g, 1.5, .7, 3, '#f4f6fa', 0, -.2, 0); box(g, 1, .5, .8, '#e5484d', 0, -.2, 1.9); box(g, .5, .3, .4, '#e5484d', 0, -.2, 2.5);
    for (const s of [-1, 1]) box(g, 1, .12, 1, '#e5484d', s * 1.1, -.3, -1);
    box(g, .12, .9, .9, '#e5484d', 0, .5, -1.2); box(g, .8, .5, .4, '#ff9a1d', 0, -.2, -1.7); box(g, .5, .3, .5, '#ffe14d', 0, -.2, -2);
  }, t => { const a = t * .3; return { x: 48 + Math.cos(a) * 30, y: Y + 19 + Math.sin(a * 2) * 6, z: 48 + Math.sin(a) * 30, yaw: look(-Math.sin(a), Math.cos(a)) }; });

  return {
    stands,
    update(now) { const t = (now % 1e7) / 1000; for (const u of updates) u(t); },
    // where the rider should be right now
    seat(ride, now) { return ride.seat((now % 1e7) / 1000); },
    remove() { for (const o of things) scene.remove(o); },
  };
}
// the soft floor of the bouncy castle
export const onBouncyCastle = (place, p) => place === 'funfair' && p.x > 23 && p.x < 32 && p.z > 41 && p.z < 54 && p.y < 11.6 && p.y > 10.4;
