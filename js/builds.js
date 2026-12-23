// Landscaping and buildings for the second batch of islands. Every design is made up for this game.
import { BLOCK as B } from './world.js';

export const BUILDS = {
  dino(t) {
    for (let i = 0; i < 12; i++) { const [x, z] = t.pick(29, 34), y = t.tower(x, z, 3 + (i % 3), B.WOOD); t.ball(x, y + 1, z, 2, B.LEAVES); }
    for (let i = 0; i < 220; i++) t.plant(...t.pick(3, 33), B.TUFT);
    for (const [x, z] of [[66, 66], [28, 30], [70, 34]]) for (const [dx, dz] of [[0, 0], [2, 1], [-1, 2]]) { const y = t.top(x + dx, z + dz); t.box(x + dx, y + 1, z + dz, x + dx, y + 2, z + dz, B.SNOW); }
  },
  snow(t) {
    for (let i = 0; i < 34; i++) { // pine trees
      const [x, z] = t.pick(17, 33), y = t.tower(x, z, 5, B.WOOD);
      for (let k = 0; k < 4; k++) t.box(x - (k < 2 ? 2 : 1), y - 3 + k * 1 + (k > 1 ? 1 : 0), z - (k < 2 ? 2 : 1), x + (k < 2 ? 2 : 1), y - 3 + k * 1 + (k > 1 ? 1 : 0), z + (k < 2 ? 2 : 1), k % 2 ? B.SNOW : B.LEAVES, true);
      t.put(x, y + 3, z, B.SNOW);
    }
    for (const [x, z] of [[66, 48], [31, 62], [40, 26]]) { // snow figures
      const y = t.top(x, z);
      t.ball(x, y + 2, z, 2, B.SNOW); t.ball(x, y + 5, z, 1, B.SNOW);
      t.put(x, y + 7, z, B.BASALT); t.put(x + 2, y + 5, z, B.ORANGEW);
    }
  },
  princess(t) {
    const y = t.level; // a castle with four towers on the far side
    for (let x = 66; x <= 80; x++) for (let z = 40; z <= 56; z++) if (x === 66 || x === 80 || z === 40 || z === 56) t.box(x, y + 1, z, x, y + 6 + ((x + z) % 2), z, B.CANDY);
    t.box(66, y + 1, 46, 66, y + 5, 50, B.AIR);
    for (const [x, z] of [[66, 40], [66, 56], [80, 40], [80, 56]]) {
      t.box(x - 1, y + 1, z - 1, x + 1, y + 11, z + 1, B.SNOW);
      t.box(x - 2, y + 12, z - 2, x + 2, y + 12, z + 2, B.PURPLEW); t.box(x - 1, y + 13, z - 1, x + 1, y + 14, z + 1, B.PURPLEW); t.put(x, y + 15, z, B.GOLD);
    }
    t.box(52, y, 47, 65, y, 49, B.RED);
    t.box(78, y + 1, 47, 79, y + 1, 49, B.GOLD); t.box(79, y + 2, 48, 79, y + 3, 48, B.GOLD);
    for (let i = 0; i < 200; i++) t.plant(...t.pick(16, 32), B.FLOWER);
  },
  farm(t) {
    const y = t.level;
    t.box(66, y + 1, 40, 78, y + 6, 56, B.RED); t.box(67, y + 1, 41, 77, y + 6, 55, B.AIR);
    t.box(66, y + 1, 46, 66, y + 4, 50, B.AIR);
    for (let k = 0; k < 4; k++) t.box(65, y + 7 + k, 40 + k * 2, 79, y + 7 + k, 56 - k * 2, B.BASALT);
    for (let x = 36; x <= 60; x++) for (const z0 of [68, 22]) for (let z = z0; z <= z0 + 8; z++) { // crop fields
      if (z % 3 === 0) t.put(x, y, z, B.WATER); else { t.put(x, y, z, B.DIRT); t.put(x, y + 1, z, x % 5 === 0 ? B.FLOWER : B.TUFT); }
    }
    for (const [x, z] of [[24, 40], [24, 46], [27, 58], [30, 60]]) t.box(x, y + 1, z, x + 1, y + 2, z + 1, B.YELLOW);
    for (let z = 32; z <= 64; z += 2) t.put(20, t.top(20, z) + 1, z, B.WOOD);
  },
  food(t) {
    const y = t.level;
    const disc = (cx, cy, cz, r, b, hole = -1) => { for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) { const d = Math.hypot(dx, dz); if (d <= r + .3 && d > hole) t.put(cx + dx, cy, cz + dz, b); } };
    // burger
    disc(72, y + 1, 48, 7, B.PLANK); disc(72, y + 2, 48, 7, B.PLANK); disc(72, y + 3, 48, 7, B.LEAVES); disc(72, y + 4, 48, 7, B.CHOC); disc(72, y + 5, 48, 7, B.YELLOW); disc(72, y + 6, 48, 7, B.RED); disc(72, y + 7, 48, 7, B.PLANK); disc(72, y + 8, 48, 6, B.PLANK); disc(72, y + 9, 48, 4, B.PLANK);
    // ring doughnut
    disc(48, y + 1, 72, 7, B.PLANK, 2.5); disc(48, y + 2, 72, 7, B.PLANK, 2.5); disc(48, y + 3, 72, 6, B.CANDY, 2.5);
    // ice cream cone
    for (let k = 0; k < 8; k++) disc(48, y + 1 + k, 24, Math.floor(k / 2), B.PLANK);
    t.ball(48, y + 11, 24, 4, B.CANDY); t.ball(48, y + 16, 24, 3, B.MINT); t.put(48, y + 20, 24, B.RED);
    // watermelon slice
    for (let dx = -7; dx <= 7; dx++) for (let dy = 0; dy <= 7; dy++) { const d = Math.hypot(dx, dy); if (d <= 7.3) t.box(24, y + 8 - dy, 48 + dx, 26, y + 8 - dy, 48 + dx, d > 6 ? B.LEAVES : (dx * 3 + dy) % 7 === 0 ? B.BASALT : B.RED); }
  },
  laser(t) {
    const y = t.level;
    for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10, x = Math.round(48 + Math.cos(a) * 26), z = Math.round(48 + Math.sin(a) * 26); t.box(x, y + 1, z, x, y + 5, z, B.BLUE); t.put(x, y + 6, z, B.GLOW); }
    for (let x = 16; x <= 80; x++) for (let z = 16; z <= 80; z++) if ((x % 8 === 0 || z % 8 === 0) && t.top(x, z) === y && Math.hypot(x - 48, z - 48) > 15) t.put(x, y, z, B.PURPLEW);
  },
  giant(t) {
    const y = t.level;
    for (const [x, z, c] of [[70, 36, B.RED], [68, 66, B.PURPLEW], [28, 66, B.ORANGEW], [26, 34, B.CANDY]]) { // huge flowers
      t.box(x, y + 1, z, x + 1, y + 12, z + 1, B.LEAVES); t.box(x + 2, y + 5, z, x + 4, y + 5, z + 1, B.LEAVES);
      for (const [dx, dz] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) t.ball(x + dx, y + 14, z + dz, 2, c);
      t.ball(x, y + 14, z, 2, B.YELLOW);
    }
    // a huge mushroom
    t.box(46, y + 1, 72, 49, y + 9, 75, B.SNOW); for (let k = 0; k < 3; k++) t.box(41 + k * 2, y + 10 + k, 67 + k * 2, 54 - k * 2, y + 10 + k, 80 - k * 2, B.RED);
    // a huge chair
    for (const [x, z] of [[72, 46], [72, 52], [78, 46], [78, 52]]) t.box(x, y + 1, z, x, y + 7, z, B.PLANK);
    t.box(72, y + 8, 46, 78, y + 8, 52, B.PLANK); t.box(78, y + 9, 46, 78, y + 16, 52, B.PLANK);
    for (let i = 0; i < 140; i++) { const [x, z] = t.pick(16, 32); if (t.top(x, z) === y) t.tower(x, z, 2 + (i % 3), B.LEAVES); }
  },
  dragon(t) {
    for (const [cx, cz, r] of [[74, 48, 12], [30, 26, 9]]) for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
      const d = Math.hypot(dx, dz);
      if (d <= r) for (let y = t.top(cx + dx, cz + dz) + 1; y <= t.level + (r - d) * 1.8; y++) t.put(cx + dx, y, cz + dz, y > t.level + r ? B.SNOW : B.STONE);
    }
    for (const [x, z] of [[48, 70], [30, 62], [62, 24]]) { const y = t.top(x, z); t.box(x - 2, y + 1, z - 2, x + 2, y + 1, z + 2, B.WOOD); t.box(x - 1, y + 1, z - 1, x + 1, y + 1, z + 1, B.AIR); t.put(x, y + 1, z, B.PURPLEW); t.put(x + 1, y + 1, z, B.MINT); t.put(x, y + 1, z + 1, B.ORANGEW); }
    for (let i = 0; i < 24; i++) { const [x, z] = t.pick(17, 33), y = t.tower(x, z, 3, B.WOOD); t.ball(x, y + 1, z, 2, B.LEAVES); }
  },
  rainbow(t) {
    const colours = [B.RED, B.ORANGEW, B.YELLOW, B.GREENW, B.BLUE, B.PURPLEW];
    for (let x = 0; x < 96; x++) for (let z = 0; z < 96; z++) {
      const d = Math.hypot(x - 48, z - 48);
      if (d > 15 && d < 34) { const y = t.top(x, z); if (y > t.sea) t.put(x, y, z, colours[Math.floor((d - 15) / 3) % 6]); }
    }
    // a great rainbow arching over the far side
    for (let a = 0; a <= Math.PI; a += .01) for (let i = 0; i < 6; i++) t.put(70, Math.round(t.level + Math.sin(a) * (24 - i)), Math.round(48 + Math.cos(a) * (24 - i)), colours[i]);
  },
  car(t) {
    const y = t.level;
    for (let x = 16; x <= 80; x++) for (let z = 16; z <= 80; z++) {
      const d = Math.hypot(x - 48, z - 48);
      if (d >= 19 && d <= 27) t.put(x, y, z, Math.abs(d - 23) < .5 && Math.floor(Math.atan2(z - 48, x - 48) * 12) % 2 === 0 ? B.SNOW : B.BASALT);
      else if (d > 27 && d <= 28) t.put(x, y + 1, z, (x + z) % 2 ? B.RED : B.SNOW);
    }
    for (let k = 0; k < 8; k++) t.put(67 + k, y, 48, k % 2 ? B.SNOW : B.BASALT);
  },
};
