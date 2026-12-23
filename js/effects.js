import * as THREE from '../vendor/three.module.js';
import { blockIcon } from './textures.js';

const pixelTexture = canvas => {
  const t = new THREE.CanvasTexture(canvas);
  t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

// Square sun and drifting blocky clouds.
export function makeSky(scene) {
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshBasicMaterial({ color: '#fff6b0', fog: false }));
  sun.position.set(150, 90, 20); sun.lookAt(48, 10, 48); scene.add(sun);
  const white = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .82 });
  const clouds = [];
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Group();
    for (let j = 0; j < 3; j++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(5 + (i + j) % 3 * 2, 1.4, 4 + (i * j) % 3 * 2), white);
      m.position.set(j * 3.5 - 3.5, (j % 2) * .02, (j % 2) * 3);
      c.add(m);
    }
    c.position.set((i * 37) % 170 - 35, 41 + i % 3 * 1.5, (i * 53) % 140 - 22);
    c.userData.x = c.position.x; clouds.push(c); scene.add(c);
  }
  return { show: (cloudy, sunny) => { sun.visible = sunny; for (const c of clouds) c.visible = cloudy; }, update: now => clouds.forEach(c => c.position.x = ((c.userData.x + now / 1200 + 40) % 180) - 40) };
}

// Little bits that fly off a block when it is dug.
export function makeParticles(scene, atlas) {
  const geo = new THREE.BoxGeometry(.13, .13, .13), mats = new Map(), live = [];
  const material = b => {
    if (!mats.has(b)) mats.set(b, new THREE.MeshBasicMaterial({ map: pixelTexture(blockIcon(atlas, b)), alphaTest: .5 }));
    return mats.get(b);
  };
  return {
    burst(x, y, z, b) {
      for (let i = 0; i < 14; i++) {
        const m = new THREE.Mesh(geo, material(b));
        m.position.set(x + .2 + Math.random() * .6, y + .2 + Math.random() * .6, z + .2 + Math.random() * .6);
        m.userData = { v: new THREE.Vector3((Math.random() - .5) * 3, 1 + Math.random() * 3, (Math.random() - .5) * 3), life: .7 };
        scene.add(m); live.push(m);
      }
    },
    update(dt) {
      for (let i = live.length - 1; i >= 0; i--) {
        const m = live[i], d = m.userData;
        d.life -= dt; d.v.y -= 12 * dt; m.position.addScaledVector(d.v, dt);
        if (d.life <= 0) { scene.remove(m); live.splice(i, 1); }
      }
    },
  };
}

// The player's arm, holding the chosen block while building.
export function makeHand(camera, atlas) {
  const root = new THREE.Group();
  // drawn last and without depth testing, so the arm never pokes into walls
  const mat = options => new THREE.MeshBasicMaterial({ depthTest: false, transparent: true, fog: false, ...options });
  const arm = new THREE.Mesh(new THREE.BoxGeometry(.08, .08, .27), ['#d99a6c', '#c4895d', '#e8ab7c', '#b57c52', '#d99a6c', '#c4895d'].map(color => mat({ color })));
  arm.rotation.set(.35, .25, 0);
  arm.renderOrder = 10;
  root.add(arm);
  let held = null, swinging = 0;
  const textures = new Map();
  camera.add(root);
  return {
    show(block) {
      if (held) { root.remove(held); held.geometry.dispose(); held.material.forEach(m => m.dispose()); held = null; }
      if (!block) return;
      if (!textures.has(block)) textures.set(block, pixelTexture(blockIcon(atlas, block)));
      const faces = [.8, .7, 1, .5, .9, .6].map(l => mat({ map: textures.get(block), color: new THREE.Color(l, l, l) }));
      held = new THREE.Mesh(new THREE.BoxGeometry(.17, .17, .17), faces);
      held.position.set(-.03, .1, -.2); held.rotation.set(.25, .7, 0); held.renderOrder = 11;
      root.add(held);
    },
    swing() { swinging = .25; },
    visible(v) { root.visible = v; },
    update(dt, stride) {
      swinging = Math.max(0, swinging - dt);
      const s = Math.sin(swinging / .25 * Math.PI);
      const side = Math.min(.45, camera.aspect * .26);
      root.position.set(side + Math.sin(stride) * .012 - s * .12, -.34 + Math.abs(Math.cos(stride)) * .012 + s * .05, -.62 - s * .1);
      root.rotation.x = -s * .7;
    },
  };
}
