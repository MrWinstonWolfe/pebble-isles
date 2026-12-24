// Sparks, bubbles, fireworks, dinosaur fire and thrown balls. All are for show and never hurt.
import * as THREE from '../vendor/three.module.js';

const FIRE = ['#ffe14d', '#ff9a1d', '#f2521a', '#d8301a'];
const BRIGHT = ['#ff3b6b', '#38ffb0', '#ffe14d', '#3dd0ff', '#c86bff', '#ffffff'];

export function makeFun(scene) {
  const geo = new THREE.BoxGeometry(1, 1, 1), mats = new Map(), live = [];
  const mat = c => { if (!mats.has(c)) mats.set(c, new THREE.MeshBasicMaterial({ color: c })); return mats.get(c); };
  const any = list => list[Math.floor(Math.random() * list.length)];
  function spark(from, v, colour, life, size, gravity = 0, then) {
    if (live.length > 500) return then?.(); // keeps tablets quick
    const m = new THREE.Mesh(geo, mat(colour));
    m.position.copy(from); m.scale.setScalar(size);
    m.userData = { v, life, gravity, then };
    scene.add(m); live.push(m);
  }
  const spread = k => (Math.random() - .5) * k;
  return {
    flame(from, way) {
      for (let i = 0; i < 2; i++) spark(from, new THREE.Vector3(way.x * 5 + spread(1.4), spread(1.2), way.z * 5 + spread(1.4)), any(FIRE), .5 + Math.random() * .25, .12 + Math.random() * .2);
    },
    bubbles(from, way) {
      for (let i = 0; i < 24; i++) spark(from, way.clone().multiplyScalar(1 + Math.random() * 2).add(new THREE.Vector3(spread(1.5), .3 + Math.random(), spread(1.5))), any(['#bfe4ff', '#e8f6ff', '#ffd3ea']), 1.5 + Math.random() * 1.5, .06 + Math.random() * .12);
    },
    firework(from) {
      spark(from, new THREE.Vector3(spread(2), 14, spread(2)), '#ffffff', .9, .2, 0, at => {
        const colour = any(BRIGHT);
        for (let i = 0; i < 70; i++) spark(at, new THREE.Vector3().randomDirection().multiplyScalar(5 + Math.random() * 3), i % 4 ? colour : '#ffffff', .9 + Math.random() * .6, .22, 4);
      });
    },
    // a ball that flies to a spot, then does something
    lob(from, to, colour, size, then) {
      const time = .45, v = to.clone().sub(from).divideScalar(time);
      v.y += .5 * 12 * time;
      spark(from, v, colour, time, size, 12, then);
    },
    // a cartoon explosion: a flash, fire and smoke
    boom(at) {
      spark(at, new THREE.Vector3(), '#fff6c0', .12, 1.7);
      for (let i = 0; i < 60; i++) spark(at, new THREE.Vector3().randomDirection().multiplyScalar(3 + Math.random() * 5), any(FIRE), .35 + Math.random() * .3, .16 + Math.random() * .24, 6);
      for (let i = 0; i < 18; i++) spark(at, new THREE.Vector3(spread(3), 1 + Math.random() * 2.5, spread(3)), any(['#6a6a72', '#8a8a92', '#57c95a']), .7 + Math.random() * .5, .2 + Math.random() * .3);
    },
    pop(at, colour) { for (let i = 0; i < 16; i++) spark(at, new THREE.Vector3(spread(5), Math.random() * 4, spread(5)), colour, .5, .1, 9); },
    update(dt) {
      for (let i = live.length - 1; i >= 0; i--) {
        const m = live[i], d = m.userData;
        d.life -= dt; d.v.y -= d.gravity * dt; m.position.addScaledVector(d.v, dt);
        if (d.life <= 0) { scene.remove(m); live.splice(i, 1); d.then?.(m.position.clone()); }
      }
    },
  };
}
