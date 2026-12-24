// The tool belt. Tools that change blocks work out a list of changes here; the game applies them.
import { BLOCK as B, WATER_LEVEL } from './world.js';
import { isThing, thingBlock, FIRST_THING, THINGS } from './furniture.js';

// key, name, picture, what to tell the child
export const TOOLS = [
  ['pickaxe', 'Big pickaxe', '⛏️', 'Tap to dig a big square'],
  ['shovel', 'Shovel', '\u{1F944}', 'Tap to scoop a flat patch'],
  ['drill', 'Drill', '\u{1F529}', 'Tap to drill straight down'],
  ['axe', 'Axe', '\u{1F332}', 'Tap a tree to chop it all down'],
  ['boom', 'Boom bubble', '\u{1F4A5}', 'Tap to clear a big hole'],
  ['wall', 'Wall hammer', '\u{1F528}', 'Tap to put up a wall'],
  ['floor', 'Floor roller', '\u{1F9F1}', 'Tap to lay a floor'],
  ['tower', 'Tower stick', '\u{1F5FC}', 'Tap to build a tall tower'],
  ['house', 'House kit', '\u{1F3E0}', 'Tap flat ground to build a house'],
  ['brush', 'Paintbrush', '\u{1F58C}️', 'Tap to change a block into your block'],
  ['wand', 'Rainbow wand', '✨', 'Tap to make things rainbow'],
  ['tree', 'Tree seed', '\u{1F331}', 'Tap the ground to grow a tree'],
  ['flowers', 'Flower seeds', '\u{1F338}', 'Tap grass to plant flowers'],
  ['bucket', 'Bucket', '\u{1F4A7}', 'Tap to pour water; tap water to scoop it up'],
  ['torch', 'Magic torch', '\u{1F526}', 'Tap to put down a light'],
  ['snow', 'Snow maker', '❄️', 'Tap to make it snowy'],
  ['rod', 'Fishing rod', '\u{1F3A3}', 'Tap the water to fish'],
  ['ball', 'Catch ball', '\u{1F52E}', 'Tap a monster to catch it'],
  ['snowball', 'Snowballs', '⚪', 'Tap to throw a snowball'],
  ['bubbles', 'Bubble blower', '\u{1F535}', 'Tap to blow bubbles'],
  ['fireworks', 'Fireworks', '\u{1F386}', 'Tap to set off a firework'],
  ['jetpack', 'Jet pack', '\u{1F680}', 'Hold Jump to zoom up'],
  ['boots', 'Spring boots', '\u{1F97E}', 'Jump really high'],
  ['balloon', 'Balloon', '\u{1F388}', 'Jump and float down slowly'],
];
export const toolOf = key => TOOLS.find(t => t[0] === key);

// Blocks a tool may put down even before they are unlocked in the hotbar.
export const TOOL_BLOCKS = new Set([B.WOOD, B.LEAVES, B.FLOWER, B.TUFT, B.WATER, B.GLOW, B.RAINBOW, B.SNOW, B.GLASS, B.PLANK, B.BRICK, B.RED, B.AIR]);

const open = b => b === B.AIR || b === B.TUFT || b === B.FLOWER;
const diggable = b => b !== B.AIR && b !== B.WATER && b !== B.LAVA && b !== B.BEDROCK && !isThing(b);

// hit = { x, y, z, b, place }; yaw = which way the child faces; block = the block chosen in the hotbar.
export function plan(key, w, hit, { yaw = 0, block = B.PLANK } = {}) {
  const out = [], seen = new Set();
  const set = (x, y, z, b) => {
    const i = `${x},${y},${z}`;
    if (!w.inside(x, y, z) || y === 0 || seen.has(i) || w.get(x, y, z) === b) return;
    seen.add(i); out.push([x, y, z, b]);
  };
  const dig = (x, y, z) => { if (diggable(w.get(x, y, z))) set(x, y, z, B.AIR); };
  const fill = (x, y, z, b) => { if (open(w.get(x, y, z))) set(x, y, z, b); };
  const { x, y, z } = hit;
  const soft = hit.b === B.FLOWER || hit.b === B.TUFT;
  const at = soft ? hit : hit.place || { x, y: y + 1, z };
  const dir = ((Math.round(yaw / (Math.PI / 2)) % 4) + 4) % 4;
  const [fx, fz] = [[0, -1], [-1, 0], [0, 1], [1, 0]][dir]; // forwards
  const [rx, rz] = [-fz, fx]; // to the right
  const each = (n, f) => { for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) f(a, b); };

  if (key === 'pickaxe') for (let a = -1; a <= 1; a++) for (let h = -1; h <= 1; h++) dig(x + rx * a, y + h, z + rz * a);
  else if (key === 'shovel') each(1, (a, b) => dig(x + a, y, z + b));
  else if (key === 'drill') for (let d = 0; d < 6; d++) dig(x, y - d, z);
  else if (key === 'boom') each(1, (a, b) => { for (let h = -1; h <= 1; h++) dig(x + a, y + h, z + b); });
  else if (key === 'axe') {
    const tree = b => b === B.WOOD || b === B.LEAVES || b === B.APPLE || b === B.ORANGE || b === B.CANE;
    if (!tree(w.get(x, y, z))) return out;
    const queue = [[x, y, z]];
    set(x, y, z, B.AIR);
    for (let i = 0; i < queue.length && out.length < 140; i++) {
      const [cx, cy, cz] = queue[i];
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        const n = [cx + dx, cy + dy, cz + dz];
        if (tree(w.get(...n)) && !seen.has(n.join()) && out.length < 140) { set(...n, B.AIR); queue.push(n); }
      }
    }
  } else if (key === 'wall') for (let a = -2; a <= 2; a++) for (let h = 0; h < 3; h++) fill(at.x + rx * a, at.y + h, at.z + rz * a, block);
  else if (key === 'floor') each(2, (a, b) => fill(at.x + a, at.y, at.z + b, block));
  else if (key === 'tower') for (let h = 0; h < 8; h++) fill(at.x, at.y + h, at.z, block);
  else if (key === 'house') {
    // a 7 by 7 house in front of the child, door facing them, with room inside for furniture
    const cx = at.x + fx * 3, cz = at.z + fz * 3, door = dir;
    each(3, (a, b) => {
      const across = a * rx + b * rz, along = a * fx + b * fz;
      const hx = cx + a, hz = cz + b, edge = Math.abs(a) === 3 || Math.abs(b) === 3;
      for (let h = 0; h < 3; h++) if (edge) fill(hx, at.y + h, hz, h === 1 && (across === 0 || along === 0) ? B.GLASS : block);
      fill(hx, at.y + 3, hz, B.RED);
    });
    const front = [cx - fx * 3, cz - fz * 3];
    for (const h of [0, 1]) {
      const i = out.findIndex(c => c[0] === front[0] && c[1] === at.y + h && c[2] === front[1]);
      if (i >= 0) out.splice(i, 1);
    }
    if (open(w.get(front[0], at.y, front[1]))) out.push([front[0], at.y, front[1], thingBlock(THINGS.findIndex(t => t[0] === 'Door'), door)]);
  } else if (key === 'brush') { if (diggable(hit.b) && hit.b !== B.CHEST) set(x, y, z, block); }
  else if (key === 'wand') each(1, (a, b) => { for (let h = -1; h <= 1; h++) { const n = w.get(x + a, y + h, z + b); if (diggable(n) && n !== B.CHEST && !open(n)) set(x + a, y + h, z + b, B.RAINBOW); } });
  else if (key === 'tree') {
    for (let h = 0; h < 4; h++) fill(at.x, at.y + h, at.z, B.WOOD);
    each(2, (a, b) => { for (let h = 3; h <= 5; h++) { const r = h === 5 ? 1 : 2; if (Math.abs(a) <= r && Math.abs(b) <= r && !(Math.abs(a) === r && Math.abs(b) === r)) fill(at.x + a, at.y + h, at.z + b, B.LEAVES); } });
  } else if (key === 'flowers') each(2, (a, b) => { const g = w.get(at.x + a, at.y - 1, at.z + b); if (g === B.GRASS && w.get(at.x + a, at.y, at.z + b) === B.AIR && (a + b) % 2 === 0) set(at.x + a, at.y, at.z + b, a % 2 ? B.TUFT : B.FLOWER); });
  else if (key === 'bucket') {
    // only water above sea level can be scooped, so the sea never gets holes
    if (w.get(at.x, at.y, at.z) === B.WATER) { if (at.y > WATER_LEVEL) set(at.x, at.y, at.z, B.AIR); }
    else fill(at.x, at.y, at.z, B.WATER);
  } else if (key === 'torch') fill(at.x, at.y, at.z, B.GLOW);
  else if (key === 'snow') each(2, (a, b) => { for (let h = 2; h >= -2; h--) { const n = w.get(x + a, y + h, z + b); if (diggable(n) && !open(n) && n !== B.CHEST && open(w.get(x + a, y + h + 1, z + b))) { set(x + a, y + h, z + b, B.SNOW); break; } } });
  return out;
}
export const BLOCK_TOOLS = new Set(['pickaxe', 'shovel', 'drill', 'axe', 'boom', 'wall', 'floor', 'tower', 'house', 'brush', 'wand', 'tree', 'flowers', 'bucket', 'torch', 'snow']);
export { FIRST_THING };
