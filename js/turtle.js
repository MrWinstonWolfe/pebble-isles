// Giant Turtle Island: everything that moves (flippers, blinking, fireworks, lanterns) and the bounce pads.
import * as THREE from '../vendor/three.module.js';
import { play } from './sound.js';

export const DECK = 15; // the flat top of the shell
export const PADS = [[35.5, 30.5], [35.5, 66.5], [62.5, 33.5], [62.5, 63.5]];
// how hard the pad under this child throws them, or 0
export const padUnder = (place, p) => place === 'turtle' && p.y > DECK + .4 && p.y < DECK + 1.6
  && PADS.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 1.9) ? 23 : 0;

const paint = color => new THREE.MeshBasicMaterial({ color });
const cube = new THREE.BoxGeometry(1, 1, 1);
function part(g, material, w, h, d, x, y, z) {
  const m = new THREE.Mesh(cube, material);
  m.scale.set(w, h, d); m.position.set(x, y, z); g.add(m);
  return m;
}

export function babyTurtle() {
  const g = new THREE.Group(), skin = paint('#8fe0a8'), shell = paint('#2f8f4a'), dark = paint('#1d5c32');
  part(g, shell, .7, .25, .8, 0, .32, 0); part(g, dark, .45, .15, .5, 0, .5, 0);
  part(g, skin, .3, .26, .3, 0, .36, .52);
  for (const s of [-1, 1]) {
    part(g, paint('#141418'), .07, .07, .03, s * .09, .42, .68);
    part(g, skin, .3, .09, .2, s * .45, .18, .24); part(g, skin, .24, .09, .18, s * .4, .18, -.3);
  }
  return g;
}

export function makeTurtle(add) {
  const updates = [], skin = paint('#7fd69c'), spot = paint('#3f9e62'), white = paint('#e8f8ff');

  // four huge flippers that row slowly
  for (const [x, z, sweep] of [[62, 19, 1], [62, 78, -1], [27, 19, 1], [27, 78, -1]]) {
    const g = add(new THREE.Group());
    g.position.set(x, 8.7, z);
    const out = -sweep, long = x > 45 ? 16 : 11;
    part(g, skin, 7, 1.2, long, 0, 0, out * long / 2);
    part(g, skin, 5, 1, 4, -1.5, 0, out * (long + 1.5));
    for (let i = 0; i < 4; i++) part(g, spot, 1.6, .2, 1.6, (i % 2 ? 1.6 : -1.4), .65, out * (2 + i * long / 5));
    updates.push(now => {
      g.rotation.y = sweep * Math.sin(now / 1400 + (x > 45 ? 0 : 2)) * .3;
      g.position.y = 8.7 + Math.cos(now / 1400 + (x > 45 ? 0 : 2)) * .25;
    });
  }

  // the eyelids: the turtle blinks at you
  for (const z of [43.5, 53.5]) {
    const lid = add(part(new THREE.Group(), skin, .2, 4.1, 4.1, 0, 0, 0));
    updates.push(now => {
      const t = now % 4200, shut = t < 360 ? Math.sin(t / 360 * Math.PI) : 0;
      lid.visible = shut > .02; lid.scale.y = 4.1 * shut; lid.position.set(72.85, 27 - 2.05 * shut, z);
    });
  }

  // a spout of water from the top of its head
  const drops = Array.from({ length: 30 }, () => add(part(new THREE.Group(), white, .35, .35, .35, 0, 0, 0)));
  updates.push(now => drops.forEach((d, i) => {
    const t = (now / 1500 + i / 30) % 1, a = i * 2.4;
    d.position.set(83 + Math.cos(a) * t * 3.5, 29 + t * 16 - t * t * 15, 48.5 + Math.sin(a) * t * 3.5);
  }));

  // the lighthouse beam
  const beam = add(new THREE.Group());
  beam.position.set(45.5, DECK + 13.5, 26.5);
  const light = new THREE.MeshBasicMaterial({ color: '#fff3a0', transparent: true, opacity: .28, depthWrite: false });
  part(beam, light, 18, .8, .8, 10, 0, 0);
  updates.push(now => { beam.rotation.y = now / 900; });

  // baby turtles paddling in the sea
  for (let i = 0; i < 6; i++) {
    const t = add(babyTurtle());
    t.scale.setScalar(1.8);
    updates.push(now => {
      const a = now / 7000 + i * Math.PI / 3, r = 41 + (i % 2) * 4;
      t.position.set(45 + Math.cos(a) * r, 8.45 + Math.sin(now / 500 + i) * .15, 48 + Math.sin(a) * r);
      t.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a));
    });
  }

  // paper lanterns floating up into the sky
  const glows = ['#ffb347', '#ff8a5c', '#ffd86b'].map(paint);
  const lanterns = Array.from({ length: 36 }, (_, i) => add(part(new THREE.Group(), glows[i % 3], .55, .75, .55, 0, 0, 0)));
  updates.push(now => lanterns.forEach((l, i) => {
    const t = (now / 26000 + i * .618) % 1, a = i * 2.4, r = 46 + (i * 7) % 20; // clear of the head
    l.position.set(48 + Math.cos(a) * r + Math.sin(now / 2000 + i) * 1.5, 9 + t * 40, 48 + Math.sin(a) * r);
  }));

  // fireworks, mostly over the turtle's head where the children are looking
  const colours = ['#ff4f6d', '#ffe14d', '#4cd6ff', '#9dff6a', '#ff7ae8', '#ffffff', '#ff9a3c'].map(paint);
  const rockets = Array.from({ length: 5 }, () => ({ born: -9999, at: [0, 0, 0], bits: Array.from({ length: 48 }, () => add(part(new THREE.Group(), colours[0], .5, .5, .5, 0, 0, 0))) }));
  let next = 0, count = 0;
  updates.push(now => {
    if (now > next) {
      next = now + 900 + Math.random() * 900;
      const r = rockets[count++ % rockets.length], colour = colours[Math.floor(Math.random() * colours.length)];
      r.born = now;
      const front = count % 4 !== 0;
      r.at = [front ? 72 + Math.random() * 22 : 8 + Math.random() * 30, 28 + Math.random() * 12, 14 + Math.random() * 68];
      for (const b of r.bits) b.material = colour;
      play('firework');
    }
    for (const r of rockets) {
      const t = (now - r.born) / 1700;
      r.bits.forEach((b, i) => {
        b.visible = t >= 0 && t < 1;
        if (!b.visible) return;
        const y = 1 - 2 * (i + .5) / 48, ring = Math.sqrt(1 - y * y), a = i * 2.39996, far = 11 * (1 - (1 - t) ** 3);
        b.position.set(r.at[0] + Math.cos(a) * ring * far, r.at[1] + y * far - t * t * 4, r.at[2] + Math.sin(a) * ring * far);
        b.scale.setScalar(.6 * (1 - t) + .1);
      });
    }
  });
  return updates.map(u => seconds => u(seconds * 1000)); // the game counts in seconds; the timings above are in milliseconds
}
