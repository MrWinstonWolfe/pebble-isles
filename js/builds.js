// Landscaping and buildings for the second batch of islands. Every design is made up for this game.
import { BLOCK as B } from './world.js';
import { THINGS, thingBlock } from './furniture.js';

const thing = (name, dir = 0) => thingBlock(THINGS.findIndex(t => t[0] === name), dir);

export const BUILDS = {
  tornado(t) {
    const y = t.level;
    for (let i = 0; i < 26; i++) { // bare, wind-blown trees
      const [x, z] = t.pick(19, 34), top = t.tower(x, z, 3 + (i % 3), B.WOOD);
      t.put(x + 1, top, z, B.WOOD); t.put(x + 2, top + 1, z, B.WOOD);
    }
    // a stone storm shelter with lamps, and a doorway facing the start
    t.box(66, y + 1, 43, 74, y + 4, 53, B.STONE); t.box(67, y + 1, 44, 73, y + 3, 52, B.AIR);
    t.box(66, y + 1, 47, 66, y + 3, 49, B.AIR);
    for (const z of [45, 51]) t.put(73, y + 2, z, B.GLOW);
    for (let i = 0; i < 160; i++) t.plant(...t.pick(16, 34), B.TUFT);
  },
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
  monster(t) {
    for (let i = 0; i < 26; i++) { const [x, z] = t.pick(31, 36), y = t.tower(x, z, 3, B.WOOD); t.ball(x, y + 1, z, 2, B.LEAVES); }
    for (let i = 0; i < 420; i++) t.plant(...t.pick(12, 31), i % 7 ? B.TUFT : B.FLOWER); // long grass where monsters hide
    // the monster den: a big stripy dome
    for (let dx = -6; dx <= 6; dx++) for (let dz = -6; dz <= 6; dz++) for (let dy = 0; dy <= 6; dy++) {
      const d = Math.hypot(dx, dy, dz);
      if (d <= 6.3 && d > 5.1 && !(dx < -3 && Math.abs(dz) < 2 && dy < 4)) t.put(74 + dx, t.level + 1 + dy, 48 + dz, (dx + dz + 40) % 4 < 2 ? B.PURPLEW : B.YELLOW);
    }
    t.put(74, t.level + 1, 48, B.GLOW);
  },
  funfair(t) {
    const y = t.level;
    const stall = (x, z, a, c) => { // counter and striped roof
      t.box(x, y + 1, z, x + 4, y + 1, z, B.PLANK);
      for (const px of [x, x + 4]) t.box(px, y + 1, z + 3, px, y + 3, z + 3, B.WOOD);
      for (let i = 0; i <= 4; i++) t.box(x + i, y + 4, z, x + i, y + 4, z + 3, i % 2 ? a : c);
      t.put(x + 1, y + 2, z, thing('Teddy', 2)); t.put(x + 3, y + 2, z, thing('Present', 2));
    };
    stall(36, 70, B.RED, B.SNOW); stall(46, 70, B.BLUE, B.YELLOW); stall(56, 70, B.PURPLEW, B.SNOW);
    // bouncy castle: a walled soft floor with turrets
    t.box(22, y, 40, 32, y, 54, B.CANDY);
    for (const [x, z] of [[22, 40], [32, 40], [22, 54], [32, 54]]) { t.box(x, y + 1, z, x, y + 4, z, B.YELLOW); t.put(x, y + 5, z, B.RED); }
    for (let x = 23; x <= 31; x++) for (const z of [40, 54]) t.put(x, y + 1, z, x % 2 ? B.BLUE : B.RED);
    for (let z = 41; z <= 53; z++) t.put(22, y + 1, z, z % 2 ? B.BLUE : B.RED);
    // bunting poles
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + .2, x = Math.round(48 + Math.cos(a) * 31), z = Math.round(48 + Math.sin(a) * 31); t.box(x, t.top(x, z) + 1, z, x, t.top(x, z) + 4, z, B.CANE); t.ball(x, t.top(x, z) + 2, z, 1, [B.RED, B.BLUE, B.YELLOW, B.GREENW][i % 4]); }
  },
  chomper(t) {
    const y = t.level;
    // four lamp posts mark the camp, where chompers never come
    for (const [x, z] of [[42, 42], [54, 42], [42, 54], [54, 54]]) { t.box(x, y + 1, z, x, y + 3, z, B.WOOD); t.put(x, y + 4, z, B.GLOW); }
    // broken castle walls to hide behind
    for (let i = 0; i < 14; i++) {
      const a = i * Math.PI / 7 + .25, x = Math.round(48 + Math.cos(a) * 23), z = Math.round(48 + Math.sin(a) * 23), across = Math.abs(Math.cos(a)) > .7;
      for (let k = -2; k <= 2; k++) t.box(x + (across ? 0 : k), y + 1, z + (across ? k : 0), x + (across ? 0 : k), y + 1 + ((i + k + 8) % 3), z + (across ? k : 0), B.STONE);
    }
    // watch towers
    for (const [x, z] of [[76, 48], [20, 48]]) {
      for (const [a, b] of [[-2, -2], [-2, 2], [2, -2], [2, 2]]) t.box(x + a, y + 1, z + b, x + a, y + 7, z + b, B.BRICK);
      t.box(x - 2, y + 5, z - 2, x + 2, y + 5, z + 2, B.PLANK);
      t.put(x, y + 6, z, B.CHEST); t.put(x, y + 8, z, B.GLOW);
      for (let k = 1; k <= 4; k++) t.box(x - 1, y + k, z + 7 - k, x, y + k, z + 7 - k, B.PLANK);
    }
    for (let i = 0; i < 40; i++) { const [x, z] = t.pick(27, 33), h = t.tower(x, z, 2 + (i % 3), B.WOOD); t.ball(x, h + 1, z, 2, B.LEAVES); }
    for (let i = 0; i < 260; i++) t.plant(...t.pick(10, 33), i % 5 ? B.TUFT : B.FLOWER);
  },
  christmas(t) {
    const y = t.level;
    // the great tree
    t.box(71, y + 1, 47, 73, y + 4, 49, B.WOOD);
    for (let k = 0; k < 14; k++) {
      const r = Math.round(8 - k * .55);
      for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) if (Math.hypot(dx, dz) <= r + .3)
        t.put(72 + dx, y + 4 + k, 48 + dz, Math.hypot(dx, dz) > r - 1 && (dx * 7 + dz * 3 + k * 5 + 200) % 11 === 0 ? [B.RED, B.BLUE, B.GLOW, B.YELLOW][(dx + dz + k + 40) % 4] : B.LEAVES);
    }
    t.put(72, y + 18, 48, B.GOLD); t.put(72, y + 19, 48, B.GLOW);
    for (const [dx, dz, d] of [[-10, -3, 3], [-10, 0, 3], [-10, 3, 3], [-7, -8, 0], [-7, 8, 2], [0, 10, 2], [0, -10, 0]]) t.put(72 + dx, y + 1, 48 + dz, thing('Present', d));
    // gingerbread house, ready to move into
    t.box(24, y + 1, 40, 32, y + 5, 54, B.CHOC); t.box(25, y + 1, 41, 31, y + 5, 53, B.AIR);
    t.box(32, y + 1, 46, 32, y + 3, 48, B.AIR); t.put(32, y + 1, 47, thing('Door', 1));
    for (const z of [42, 43, 51, 52]) t.box(32, y + 2, z, 32, y + 3, z, B.GLASS);
    for (let k = 0; k < 4; k++) t.box(23 + k, y + 6 + k, 39, 33 - k, y + 6 + k, 55, k % 2 ? B.SNOW : B.CANDY);
    t.put(25, y + 1, 47, thing('Fireplace', 1)); t.put(25, y + 2, 45, thing('Stocking', 1)); t.put(25, y + 2, 49, thing('Stocking', 1));
    t.put(28, y + 1, 51, thing('Xmas tree', 2)); t.put(28, y + 1, 43, thing('Table')); t.put(29, y + 1, 43, thing('Chair', 3));
    // candy cane path and snowmen
    for (let x = 37; x <= 59; x += 4) for (const z of [26, 70]) t.box(x, y + 1, z, x, y + 3, z, B.CANE);
    for (const [x, z] of [[40, 72], [56, 72], [48, 22], [38, 24]]) t.put(x, y + 1, z, thing('Snowman', z > 48 ? 2 : 0));
    for (let i = 0; i < 22; i++) { const [x, z] = t.pick(31, 35), h = t.tower(x, z, 4, B.WOOD); for (let k = 0; k < 3; k++) t.box(x - (2 - k), h - 1 + k, z - (2 - k), x + (2 - k), h - 1 + k, z + (2 - k), k === 2 ? B.SNOW : B.LEAVES, true); t.put(x, h + 2, z, B.SNOW); }
  },
  asteroid(t) {
    const y = t.level;
    // craters with shining crystals at the bottom
    for (const [cx, cz, r] of [[72, 48, 7], [28, 34, 6], [30, 66, 6], [58, 74, 5]]) {
      for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
        const d = Math.hypot(dx, dz);
        if (d > r) continue;
        const top = t.top(cx + dx, cz + dz), deep = Math.round((1 - d / (r + 1)) * 4);
        for (let k = 0; k < deep; k++) t.put(cx + dx, top - k, cz + dz, B.AIR);
        if (d < r - 2 && (dx * 5 + dz * 3 + 99) % 4 === 0) t.put(cx + dx, top - deep, cz + dz, (dx + dz) % 2 ? B.EMERALD : B.DIAMOND);
      }
    }
    // floating rocks to hop across
    for (const [x, z, h, r] of [[64, 30, 4, 3], [70, 24, 7, 3], [76, 20, 10, 2], [70, 68, 5, 3], [26, 50, 6, 3], [20, 44, 9, 2], [48, 78, 8, 3], [48, 16, 11, 3]]) {
      for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
        const d = Math.hypot(dx, dz);
        if (d <= r + .3) { t.put(x + dx, y + h, z + dz, B.MOONROCK); if (d < r - 1) t.put(x + dx, y + h - 1, z + dz, B.BASALT); }
      }
      t.put(x, y + h + 1, z, h > 8 ? B.CHEST : B.GLOW);
    }
    for (let i = 0; i < 90; i++) { const [x, z] = t.pick(2, 46); t.put(x, 39, z, B.GLOW); } // stars
  },
};
