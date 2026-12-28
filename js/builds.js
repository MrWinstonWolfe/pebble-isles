// Landscaping and buildings for the second batch of islands. Every design is made up for this game.
import { BLOCK as B } from './world.js';
import { THINGS, thingBlock } from './furniture.js';
import { PADS } from './turtle.js';

const thing = (name, dir = 0) => thingBlock(THINGS.findIndex(t => t[0] === name), dir);

// A palm: a leaning trunk with long leaves that droop at the tips.
function palm(t, x, y, z, height, lean = 0) {
  let px = x;
  for (let k = 1; k <= height; k++) { px = x + Math.round(lean * k / height); t.put(px, y + k, z, B.WOOD); }
  const top = y + height;
  t.put(px, top + 1, z, B.LEAVES);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const long = dx && dz ? 2 : 3;
    for (let k = 1; k <= long; k++) t.put(px + dx * k, top + (k === long ? 0 : 1), z + dz * k, B.LEAVES);
  }
}

export const BUILDS = {
  // an island riding on the back of a giant sea turtle, with a treasure room in its mouth
  turtle(t) {
    const D = 15, cx = 45, cz = 48;
    const around = (x0, z0, r, fn) => {
      for (let x = Math.floor(x0 - r - 1); x <= x0 + r + 1; x++) for (let z = Math.floor(z0 - r - 1); z <= z0 + r + 1; z++) {
        const d = Math.hypot(x - x0, z - z0);
        if (d <= r + .3) fn(x, z, d);
      }
    };
    // the shell: flat on top, stepping down into the sea, patterned in six-sided plates
    const plates = [];
    for (let row = -6; row <= 6; row++) for (let col = -6; col <= 6; col++) plates.push([cx + col * 9 + (row & 1) * 4.5, cz + row * 7.8]);
    around(cx, cz, 32, (x, z, d) => {
      const top = d <= 24 ? D : Math.max(7, D - Math.round(d - 24));
      const [a, b] = plates.map(([px, pz]) => Math.hypot(x - px, z - pz)).sort((p, q) => p - q);
      const skin = d > 30 ? B.YELLOW : b - a < 1.1 ? B.WOOD : a < 1.6 ? B.LEAVES : B.GREENW;
      t.box(x, 4, z, x, top - 1, z, B.PLANK);
      t.put(x, top, z, skin);
    });
    // the tail
    for (let x = 5; x <= 15; x++) { const w = Math.floor((x - 3) / 4); t.box(x, 7, cz - w, x, 8 + Math.floor((x - 5) / 4), cz + w, B.GREENW); }

    // neck and head, facing back at the children
    for (let x = 66; x <= 76; x++) for (let z = 42; z <= 54; z++) t.box(x, 4, z, x, D, z, (x * 3 + z * 7) % 11 ? B.GREENW : B.MINT);
    for (let x = 73; x <= 91; x++) for (let z = 38; z <= 58; z++) for (let y = 6; y <= 28; y++) {
      const round = Math.max(0, Math.abs(z - cz) - 6) + Math.max(0, y - 23) + Math.max(0, x - 85);
      if (round <= 6) t.put(x, y, z, (x * 5 + y * 3 + z * 7) % 17 ? B.GREENW : B.MINT);
    }
    // great big eyes and nostrils
    for (const z0 of [42, 52]) {
      t.box(73, D + 8, z0, 73, D + 11, z0 + 3, B.SNOW);
      t.box(73, D + 9, z0 + 1, 73, D + 10, z0 + 2, B.BASALT);
    }
    for (const z of [46, 50]) t.put(73, D + 7, z, B.BASALT);
    // the mouth, and the treasure room behind it
    t.box(73, D + 1, 44, 76, D + 5, 52, B.AIR);
    t.box(76, D + 1, 42, 87, D + 6, 54, B.AIR);
    for (let x = 73; x <= 87; x++) for (let z = 45; z <= 51; z++) t.put(x, D, z, B.CANDY); // the tongue
    for (let z = 44; z <= 52; z += 2) t.put(73, D + 5, z, B.SNOW); // teeth
    for (const x of [79, 84]) for (const z of [44, 52]) t.put(x, D + 7, z, B.GLOW);
    around(85, cz, 3, (x, z, d) => t.box(x, D + 1, z, x, D + 3 - Math.round(d), z, B.GOLD));
    t.put(85, D + 4, cz, B.CHEST);
    for (const [x, z, b] of [[79, 43, B.CHEST], [79, 53, B.CHEST], [82, 43, B.DIAMOND], [82, 53, B.EMERALD], [84, 43, B.EMERALD], [84, 53, B.DIAMOND]]) t.put(x, D + 1, z, b);

    // the wishing tree behind the start
    t.box(21, D + 1, 47, 23, D + 12, 49, B.WOOD);
    const blossom = [B.CANDY, B.LEAVES, B.MINT, B.PURPLEW, B.LEAVES, B.GLOW, B.CANDY, B.LEAVES];
    for (let dx = -7; dx <= 7; dx++) for (let dy = -4; dy <= 5; dy++) for (let dz = -7; dz <= 7; dz++)
      if (Math.hypot(dx, dy * 1.4, dz) <= 7.2) t.put(22 + dx, D + 15 + dy, cz + dz, blossom[(dx * 3 + dy * 5 + dz * 7 + 210) % 8]);

    // bounce pads
    for (const [px, pz] of PADS) around(px - .5, pz - .5, 1.6, (x, z, d) => t.put(x, D, z, d < .8 ? B.YELLOW : B.PURPLEW));
    // the treehouse you bounce up to
    for (const [x, z] of [[26, 27], [26, 34]]) t.box(x, D + 1, z, x, D + 10, z, B.WOOD);
    t.box(26, D + 6, 27, 31, D + 6, 34, B.PLANK);
    for (let k = 0; k < 3; k++) t.box(25 + k, D + 11 + k, 26 + k, 30 - k, D + 11 + k, 35 - k, B.RED);
    t.put(27, D + 7, 28, B.CHEST); t.put(27, D + 7, 33, thing('Teddy', 1));

    // a striped lighthouse
    around(45, 26, 2, (x, z) => { for (let y = D + 1; y <= D + 12; y++) t.put(x, y, z, Math.floor((y - D - 1) / 3) % 2 ? B.SNOW : B.RED); });
    t.put(45, D + 13, 26, B.GLOW); t.put(45, D + 14, 26, B.RED);
    // a toadstool cottage
    t.box(43, D + 1, 68, 49, D + 5, 74, B.SNOW); t.box(44, D + 1, 69, 48, D + 5, 73, B.AIR);
    t.box(45, D + 1, 68, 47, D + 3, 68, B.AIR);
    for (let k = 0; k < 4; k++) around(46, 71, 6 - k * 1.5, (x, z) => t.put(x, D + 6 + k, z, (x * 3 + z * 5) % 9 ? B.RED : B.SNOW));
    t.put(44, D + 1, 70, B.CHEST); t.put(47, D + 1, 26, B.CHEST);
    t.put(44, D + 1, 73, thing('Bed', 2)); t.put(48, D + 1, 73, thing('Toy box', 2)); t.put(46, D + 5, 71, B.GLOW);
    // little glowing mushrooms and flowers
    for (const [x, z, c] of [[33, 25, B.CANDY], [57, 26, B.ORANGEW], [66, 39, B.PURPLEW], [66, 58, B.BLUE], [56, 70, B.CANDY], [33, 71, B.ORANGEW], [25, 62, B.BLUE]]) {
      t.box(x, D + 1, z, x, D + 3, z, B.SNOW); t.box(x - 1, D + 4, z - 1, x + 1, D + 4, z + 1, c); t.put(x, D + 5, z, B.GLOW);
    }
    for (let x = 53; x <= 71; x += 4) for (const z of [44, 52]) { t.put(x, D + 1, z, B.WOOD); t.put(x, D + 2, z, B.GLOW); } // lamps to the mouth
    for (let i = 0; i < 90; i++) { const x = 45 + (i * 37) % 41 - 20, z = 48 + (i * 53) % 43 - 21; if (t.top(x, z) === D) t.put(x, D + 1, z, B.FLOWER); }

    t.ring = { x: cx + .5, z: cz + .5 };
    t.start = { x: 36.5, y: D + 1, z: cz + .5 };
    // no arches on the way to the mouth, or on the pads
    t.keepClear = (x, z) => (x > 52 && Math.abs(z - 48.5) < 4) || PADS.some(([px, pz]) => Math.hypot(x - px, z - pz) < 3);
  },
  // a farm floating among the clouds: a stream that pours off the front, fields, a pen, a house and a purple gate
  cloud(t) {
    const D = 24; // the grass
    const reach = (x, z) => ((x - 48) ** 4 + (z - 48) ** 4) ** .25; // a square with rounded corners
    for (let x = 16; x <= 80; x++) for (let z = 16; z <= 80; z++) {
      const s = reach(x, z);
      if (s > 29) continue;
      const hang = Math.max(2, Math.min(12, Math.round((29 - s) * .7 + 2 + Math.sin(x * .8) + Math.sin(z * .6) * 1.5)));
      for (let y = D - hang; y <= D; y++) {
        const gem = (x * 31 + y * 17 + z * 13) % 97;
        t.put(x, y, z, y === D ? B.GRASS : y >= D - 3 ? B.DIRT : gem === 0 ? B.GOLD : gem === 1 ? B.EMERALD : gem === 2 ? B.DIAMOND : B.STONE);
      }
    }
    const water = (x, z) => { t.put(x, D, z, B.WATER); t.put(x, D - 1, z, B.SAND); };
    const lamp = (x, z) => { t.put(x, D + 1, z, B.WOOD); t.put(x, D + 2, z, B.WOOD); t.put(x, D + 3, z, B.GLOW); };

    // a rock at the back with water running down it into a pool
    for (let x = 70; x <= 76; x++) for (let z = 44; z <= 52; z++) if (reach(x, z) <= 29) t.box(x, D + 1, z, x, D + 5 - (Math.abs(z - 48) > 2 ? 2 : 0), z, B.STONE);
    t.box(70, D + 1, 47, 70, D + 5, 49, B.WATER);
    for (let x = 66; x <= 69; x++) for (let z = 45; z <= 51; z++) if (Math.hypot(x - 69, z - 48) <= 3.3) water(x, z);
    // the stream, with two plank bridges, and the long fall off the front to the sea
    for (let x = 19; x <= 66; x++) for (let z = 47; z <= 49; z++) water(x, z);
    for (const x of [30, 46, 62]) t.box(x, D, 47, x + 2, D, 49, B.PLANK);
    t.box(18, t.sea + 1, 47, 18, D, 49, B.WATER);

    // trees at the back
    for (const [x, z] of [[72, 31], [66, 34], [73, 38], [68, 40], [72, 57], [67, 60]]) {
      const top = t.tower(x, z, 4, B.WOOD); t.ball(x, top + 1, z, 2, B.LEAVES);
    }
    // the lookout hut
    for (const [x, z] of [[60, 22], [66, 22], [60, 27], [66, 27]]) t.box(x, D + 1, z, x, D + 4, z, B.WOOD);
    for (let k = 0; k < 3; k++) t.box(59 + k, D + 5 + k, 21 + k, 67 - k, D + 5 + k, 28 - k, B.PLANK);
    t.put(63, D + 1, 24, thing('Table')); t.put(62, D + 1, 24, thing('Chair', 1));
    // the animal pen, with a gap to walk in
    for (let x = 28; x <= 37; x++) for (let z = 23; z <= 31; z++)
      if ((x === 28 || x === 37 || z === 23 || z === 31) && !(z === 31 && x >= 32 && x <= 33)) t.put(x, D + 1, z, B.WOOD);
    // fields in rows, with water between
    for (let x = 22; x <= 27; x++) for (let z = 31; z <= 43; z++) {
      if (x === 24) water(x, z);
      else if (x % 2) { t.put(x, D, z, B.DIRT); t.put(x, D + 1, z, z % 4 ? B.TUFT : B.FLOWER); }
      else { t.put(x, D, z, B.SAND); if (z % 3 === 0) t.box(x, D + 1, z, x, D + 2, z, B.LEAVES); }
    }
    // the house, its door facing the middle
    t.box(27, D + 1, 62, 35, D + 4, 70, B.PLANK); t.box(28, D + 1, 63, 34, D + 4, 69, B.AIR);
    for (const [x, z] of [[27, 62], [35, 62], [27, 70], [35, 70]]) t.box(x, D + 1, z, x, D + 4, z, B.WOOD);
    t.box(30, D + 1, 62, 32, D + 3, 62, B.AIR);
    for (const z of [65, 66, 67]) { t.put(35, D + 2, z, B.GLASS); t.put(27, D + 2, z, B.GLASS); }
    for (let k = 0; k < 4; k++) t.box(26 + k, D + 5 + k, 61 + k, 36 - k, D + 5 + k, 71 - k, B.STONE);
    t.put(28, D + 1, 68, thing('Bed', 2)); t.put(34, D + 1, 68, thing('Fireplace', 2)); t.put(34, D + 1, 64, thing('Table')); t.put(33, D + 1, 64, thing('Chair', 1));
    t.put(31, D + 4, 66, B.GLOW);
    // the purple gate
    t.box(68, D + 1, 67, 68, D + 5, 71, B.BASALT); t.box(68, D + 1, 68, 68, D + 4, 70, B.AIR);
    for (const z of [67, 71]) t.put(68, D + 6, z, B.GLOW);
    // tall canes beside it
    for (let x = 56; x <= 62; x += 2) for (let z = 67; z <= 71; z += 2) t.box(x, D + 1, z, x, D + 2 + ((x + z) % 3 ? 1 : 0), z, B.LEAVES);
    for (const [x, z] of [[27, 45], [27, 51], [61, 44], [61, 52], [40, 66], [56, 28]]) lamp(x, z);
    for (let i = 0; i < 260; i++) { const [x, z] = t.pick(8, 30); if (t.top(x, z) === D) t.plant(x, z, i % 4 ? B.TUFT : B.FLOWER); }
    // treasure
    for (const [x, z] of [[65, 25], [28, 64], [74, 62]]) t.put(x, D + 1, z, B.CHEST);
    t.ring = { x: 48.5, z: 48.5 };
    t.start = { x: 37.5, y: D + 1, z: 53.5 };
  },
  // a modern house on a tall rock: pool in the middle, glass rooms, roof decks and a helipad
  skyhouse(t) {
    const D = 22; // the deck
    const disc = (cx, cz, r, fn) => {
      for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) for (let z = Math.floor(cz - r - 1); z <= cz + r + 1; z++) {
        const d = Math.hypot(x - cx, z - cz);
        if (d <= r) fn(x, z, d);
      }
    };
    // the rock, rough and mossy, narrower below the deck
    for (let x = 12; x <= 84; x++) for (let z = 12; z <= 84; z++) {
      const d = Math.hypot(x - 48, z - 48), a = Math.atan2(z - 48, x - 48);
      for (let y = 1; y <= D; y++) {
        const edge = y >= D - 1 ? 31 : 31 - Math.min(5, 2 + (D - 2 - y) * .5) + Math.sin(a * 9 + y * .2) * 1.6 + Math.sin(a * 17) * .9;
        if (d > edge) continue;
        const moss = Math.sin(x * .9 + y * .5) + Math.sin(z * .8 - y * .7);
        t.put(x, y, z, y >= D - 1 ? B.SNOW : moss > 1 ? B.GRASS : moss < -1.5 ? B.DIRT : B.STONE);
      }
    }
    // the deck: white and sandy rings, with a glass rail round the edge
    disc(48, 48, 31, (x, z, d) => {
      t.put(x, D, z, (d > 11.5 && d <= 14) || (d > 18 && d <= 19.5) || (d > 24 && d <= 28) ? B.SAND : B.SNOW);
      if (d > 29.8) t.put(x, D + 1, z, B.GLASS);
    });
    // the pool, one block deep so it is easy to hop out
    disc(48, 48, 9.6, (x, z, d) => {
      if (d > 8.3) return t.put(x, D, z, B.STONE);
      const dx = Math.abs(x - 48), dz = Math.abs(z - 48);
      t.put(x, D, z, B.WATER);
      t.put(x, D - 1, z, Math.abs(dx - dz) < 1 || Math.round(d) === 6 ? B.SNOW : B.SAND);
    });
    for (let i = 0; i < 12; i++) { // lamps round the pool
      const a = i * Math.PI / 6 + .26, x = Math.round(48 + Math.cos(a) * 9.2), z = Math.round(48 + Math.sin(a) * 9.2);
      if (x < 42 && Math.abs(z - 48) < 6) continue; // leave the view from the start open
      t.put(x, D + 1, z, B.WOOD); t.put(x, D + 2, z, B.GLOW);
    }
    // a rocky island in the pool, with palms
    disc(54, 48, 3, (x, z, d) => t.box(x, D - 1, z, x, D + (d < 1.5 ? 2 : d < 2.5 ? 1 : 0), z, B.STONE));
    palm(t, 54, D + 2, 47, 8, -2); palm(t, 55, D + 2, 49, 6, 1); palm(t, 45, D, 37, 4);

    // the two side houses, each with a roof deck and stairs up to it
    for (const [z0, z1, out] of [[19, 27, -1], [69, 77, 1]]) {
      const front = out < 0 ? z1 : z0, back = out < 0 ? z0 : z1;
      for (let x = 42; x <= 54; x++) for (let z = z0; z <= z1; z++) {
        const wall = x === 42 || x === 54 || z === z0 || z === z1;
        for (let y = D + 1; y <= D + 8; y++) if (wall) t.put(x, y, z, z === back && y <= D + 4 ? B.PLANK : x % 6 === 0 ? B.WOOD : B.GLASS);
        t.put(x, D, z, B.PLANK); t.put(x, D + 5, z, B.PLANK);
      }
      t.box(46, D + 1, front, 50, D + 4, front, B.AIR); // the way in
      for (let z = z0 - 2 + (out > 0 ? 1 : 0); z <= z1 + 1 + (out > 0 ? 1 : 0); z++) t.box(40, D + 9, z, 56, D + 9, z, B.SNOW);
      for (let k = 1; k <= 8; k++) t.box(31 + k, D + 1, out < 0 ? 25 : 69, 31 + k, D + k, out < 0 ? 27 : 71, B.PLANK);
    }
    // inside: a sitting room on one side and a kitchen table on the other
    t.put(45, D + 1, 21, thing('Sofa')); t.put(46, D + 1, 21, thing('Sofa')); t.put(46, D + 1, 24, thing('Telly', 2));
    t.put(51, D + 1, 21, thing('Fish tank')); t.put(44, D + 1, 23, thing('Plant pot'));
    t.put(47, D + 1, 73, thing('Table')); t.put(46, D + 1, 73, thing('Chair', 1)); t.put(48, D + 1, 73, thing('Chair', 3));
    t.put(52, D + 1, 75, thing('Fridge', 2)); t.put(51, D + 1, 75, thing('Cooker', 2)); t.put(44, D + 1, 75, thing('Bed', 2));

    // the helipad on the left roof
    disc(49, 22, 5, (x, z) => t.put(x, D + 9, z, B.BASALT));
    for (let k = -2; k <= 2; k++) { t.put(49 + k, D + 9, 20, B.SNOW); t.put(49 + k, D + 9, 24, B.SNOW); } // a big H
    t.box(49, D + 9, 21, 49, D + 9, 23, B.SNOW);
    // bushes and sun beds on the right roof
    for (let x = 42; x <= 54; x += 3) t.box(x, D + 10, 77, x + 1, D + 10, 78, B.LEAVES);
    for (const x of [44, 48, 52]) t.put(x, D + 10, 74, thing('Bed', 2));
    for (const [x, z] of [[41, 17], [55, 17], [41, 79], [55, 79]]) { t.put(x, D + 10, z, B.WOOD); t.put(x, D + 11, z, B.GLOW); }

    // the back of the house: two glass towers either side of a mossy spire
    for (const [z0, z1] of [[35, 43], [53, 61]]) for (let x = 66; x <= 73; x++) for (let z = z0; z <= z1; z++) {
      const wall = x === 66 || x === 73 || z === z0 || z === z1;
      for (let y = D + 1; y <= D + 10; y++) if (wall) t.put(x, y, z, x === 73 ? B.PLANK : z === z0 || z === z1 ? (x % 7 === 3 ? B.WOOD : B.GLASS) : B.GLASS);
      t.put(x, D, z, B.PLANK); t.put(x, D + 5, z, B.PLANK);
    }
    for (const z of [39, 57]) t.box(66, D + 1, z - 1, 66, D + 3, z + 1, B.AIR);
    t.put(70, D + 1, 37, thing('Piano')); t.put(70, D + 1, 59, thing('Bookshelf', 2)); t.put(70, D + 1, 57, thing('Rug'));
    disc(71, 48, 3.6, (x, z, d) => {
      const h = D + 10 - Math.floor(Math.max(0, d - 2) * 2);
      for (let y = D + 1; y <= h; y++) t.put(x, y, z, (x * 3 + y * 5 + z * 7) % 11 < 3 ? B.GRASS : B.STONE);
    });
    // the long roof deck on top
    t.box(60, D + 11, 32, 76, D + 11, 64, B.SNOW);
    for (let z = 33; z <= 63; z += 3) t.box(76, D + 12, z, 76, D + 12, z + 1, B.LEAVES);
    for (let x = 65; x <= 74; x += 3) for (const z of [32, 64]) t.put(x, D + 12, z, B.LEAVES);
    palm(t, 70, D + 11, 48, 4, 1);
    // white walkways from the side roofs up to the top
    for (const flip of [z => z, z => 96 - z]) {
      for (let z = 24; z <= 27; z++) for (let x = 57; x <= 63; x++) t.put(x, D + 9, flip(z), B.SNOW);
      for (let z = 28; z <= 31; z++) for (let x = 60; x <= 63; x++) t.put(x, D + (z < 30 ? 9 : 10), flip(z), B.SNOW);
    }
    // treasure
    for (const [x, y, z] of [[53, D + 10, 20], [52, D + 1, 71], [74, D + 12, 62]]) t.put(x, y, z, B.CHEST);
    t.ring = { x: 48.5, z: 48.5 };
    t.start = { x: 36.5, y: D + 1, z: 48.5 };
  },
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
