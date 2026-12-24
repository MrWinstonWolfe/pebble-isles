import * as THREE from '../vendor/three.module.js';
import { PLACES, portalSpots } from './places.js';

export function label(text) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.font = 'bold 30px "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 7; g.strokeStyle = '#000'; g.fillStyle = '#fff';
  g.strokeText(text, 128, 32); g.fillText(text, 128, 32);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) }));
  s.scale.set(2.8, .7, 1);
  return s;
}

export function makePortals(world, scene) {
  const spots = portalSpots(world), groups = spots.map((p, i) => {
    const g = new THREE.Group(), colour = PLACES[p.to].colour;
    const stone = new THREE.MeshBasicMaterial({ color: '#4b4660' });
    for (const [w, h, x, y] of [[.3, 2.6, -1, 1.3], [.3, 2.6, 1, 1.3], [2.3, .3, 0, 2.75]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .4), stone);
      m.position.set(x, y, 0); g.add(m);
    }
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.6), new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: .6, side: THREE.DoubleSide, depthWrite: false }));
    glow.position.y = 1.3; g.add(glow);
    const name = label(PLACES[p.to].name);
    // neighbouring names sit at two heights so they do not overlap
    name.position.y = i % 2 ? 3.95 : 3.3; g.add(name);
    g.position.set(p.x, p.y, p.z);
    g.rotation.y = Math.atan2(-Math.cos(p.angle), -Math.sin(p.angle));
    g.userData.glow = glow;
    scene.add(g);
    return g;
  });
  return {
    spots,
    update(now) { for (const g of groups) g.userData.glow.material.opacity = .5 + Math.sin(now / 250 + g.position.x) * .18; },
    remove() { for (const g of groups) scene.remove(g); },
  };
}
