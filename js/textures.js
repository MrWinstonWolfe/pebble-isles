import { BLOCK } from './world.js';
import { FIRST_THING, isThing } from './furniture.js';

const S = 32, COLS = 8, ROWS = 5; // tiles are drawn on a 16 grid, then given finer detail
const BASE = { 1: '#5fae3f', 2: '#866043', 3: '#82848a', 4: '#dfcf8e', 5: '#6f5030', 6: '#35792c', 7: '#b88a4f', 8: '#4a4a52',
  9: '#82848a', 10: '#a86b2b', 11: '#cdefff', 12: '#a4503c', 13: '#c93c3c', 14: '#3a6fc8', 15: '#e8c22c', 16: '#ffffff', 17: '#f4d06a',
  18: '#3a7fd8', 19: '#f1f6fc', 20: '#ff6fa5', 21: '#82848a', 22: '#82848a', 23: '#d8303a', 24: '#f28a1e', 25: '#4f9a35',
  26: '#f2621a', 27: '#ff9fce', 28: '#9fe8c6', 29: '#fbf3f3', 30: '#b9bcc6', 31: '#3b3840', 32: '#ff6f7d', 33: '#8a5436', 34: '#f08030', 35: '#4cb84a', 36: '#8b4fd6' };
export const NAMES = { 1: 'Grass', 2: 'Dirt', 3: 'Stone', 4: 'Sand', 5: 'Log', 6: 'Leaves', 7: 'Plank', 9: 'Gold', 11: 'Glass', 12: 'Brick',
  13: 'Red wool', 14: 'Blue wool', 15: 'Yellow wool', 16: 'Rainbow', 17: 'Glow', 19: 'Snow', 27: 'Pink candy', 28: 'Mint candy', 29: 'Candy cane', 30: 'Moon rock', 31: 'Black rock', 32: 'Coral', 33: 'Chocolate', 34: 'Orange wool', 35: 'Green wool', 36: 'Purple wool' };
// tile numbers: one per block, plus grass side and log top
const GRASS_SIDE = FIRST_THING, LOG_TOP = FIRST_THING + 1;
export const WHITE = FIRST_THING + 2; // plain tile, coloured by the household things
const ORES = { [BLOCK.GOLD]: ['#f7c51c', '#fff2a8'], [BLOCK.EMERALD]: ['#17c45a', '#b9ffd2'], [BLOCK.DIAMOND]: ['#37d8e0', '#e4ffff'] };

function drawBase(g, tile) {
  const b = tile === GRASS_SIDE ? BLOCK.DIRT : tile === LOG_TOP ? BLOCK.PLANK : tile;
  const px = (x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const S = 16;
  // the same speckle every time for a given tile
  let seed = tile * 7919 + 17;
  const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  if (b === BLOCK.FLOWER) {
    px(7, 7, '#2f8f3a', 2, 9); px(5, 3, BASE[b], 6, 4); px(6, 2, BASE[b], 4, 6); px(7, 4, '#ffe14d', 2, 2);
    return;
  }
  if (b === BLOCK.TUFT) {
    for (let x = 0; x < S; x += 2) { const h = 5 + Math.floor(rand() * 10); px(x, S - h, rand() < .5 ? BASE[b] : '#66b545', 1, h); }
    return;
  }
  if (tile === WHITE) return px(0, 0, '#fff', S, S);
  px(0, 0, BASE[b] || '#000', S, S);
  for (let x = 0; x < S; x++) for (let y = 0; y < S; y++) {
    const v = rand(), strength = b === BLOCK.SNOW || b === BLOCK.SAND ? .5 : 1;
    if (v < .18) px(x, y, `rgba(0,0,0,${.2 * strength})`);
    else if (v < .36) px(x, y, `rgba(0,0,0,${.09 * strength})`);
    else if (v > .82) px(x, y, `rgba(255,255,255,${.13 * strength})`);
  }
  const line = 'rgba(0,0,0,.34)';
  if (b === BLOCK.STONE || ORES[b]) for (let i = 0; i < 7; i++) px(Math.floor(rand() * 13), Math.floor(rand() * 15), 'rgba(0,0,0,.14)', 3 + Math.floor(rand() * 3), 1);
  if (b === BLOCK.DIRT) for (let i = 0; i < 6; i++) px(Math.floor(rand() * 14), Math.floor(rand() * 14), rand() < .5 ? '#6b4a30' : '#9c7656', 2, 2);
  if (b === BLOCK.LEAVES) for (let i = 0; i < 22; i++) px(Math.floor(rand() * 15), Math.floor(rand() * 15), rand() < .6 ? '#1f5520' : '#57a33c', 2, rand() < .5 ? 1 : 2);
  if (b === BLOCK.PLANK && tile !== LOG_TOP) for (let y = 3; y < S; y += 4) { px(0, y, line, S, 1); px((y * 5) % S, y - 3, line, 1, 3); }
  if (tile === LOG_TOP) for (const r of [1, 3, 5]) { g.strokeStyle = line; g.strokeRect(r + .5, r + .5, S - 2 * r - 1, S - 2 * r - 1); }
  if (b === BLOCK.WOOD) for (let x = 1; x < S; x += 3) { px(x, 0, line, 1, S); px(x + 1, Math.floor(rand() * 12), '#8a673f', 1, 4); }
  if (b === BLOCK.BRICK) for (let y = 3; y < S; y += 4) { px(0, y, '#cdb7aa', S, 1); px(y % 8 === 3 ? 4 : 12, y - 3, '#cdb7aa', 1, 3); }
  if (ORES[b]) for (const [x, y] of [[2, 3], [9, 2], [5, 9], [11, 10]]) {
    const [c, shine] = ORES[b];
    px(x, y + 1, 'rgba(0,0,0,.35)', 4, 3); px(x + 1, y, c, 2, 4); px(x, y + 1, c, 4, 2); px(x + 1, y + 1, shine);
  }
  if (b === BLOCK.APPLE || b === BLOCK.ORANGE) { px(3, 3, 'rgba(255,255,255,.65)', 3, 3); for (const [x, y] of [[0, 0], [12, 0], [0, 12], [12, 12]]) g.clearRect(x, y, 4, 4); for (const [x, y] of [[4, 0], [10, 0], [0, 4], [14, 4], [0, 10], [14, 10], [4, 14], [10, 14]]) g.clearRect(x, y, 2, 2); px(7, 0, '#5b3a1c', 2, 3); px(9, 0, '#3f9d24', 4, 2); }
  if (b === BLOCK.CHEST) { px(0, 0, '#5d3612', S, 1); px(0, 15, '#5d3612', S, 1); px(0, 0, '#5d3612', 1, S); px(15, 0, '#5d3612', 1, S); px(0, 6, '#5d3612', S, 2); px(6, 5, '#ffd21f', 4, 5); px(7, 7, '#5d3612', 2, 2); }
  if (b === BLOCK.GLASS) { g.clearRect(1, 1, 14, 14); px(3, 3, '#fff', 1, 4); px(4, 3, '#fff', 3, 1); px(11, 11, '#fff', 2, 2); }
  if (b === BLOCK.RAINBOW) ['#e5484d', '#f5852a', '#f2cc33', '#4cb85a', '#3d9be0', '#8b5fd6'].forEach((c, i) => px(0, Math.round(i * S / 6), c, S, 3));
  if (b === BLOCK.GLOW) { px(4, 4, '#fff3c0', 8, 8); px(6, 6, '#ffffff', 4, 4); }
  if (b === BLOCK.LAVA) for (let i = 0; i < 16; i++) px(Math.floor(rand() * 13), Math.floor(rand() * 14), rand() < .5 ? '#ffc62e' : '#c22d10', 3, 2);
  if (b === BLOCK.CANDY || b === BLOCK.MINT) for (let i = 0; i < 9; i++) px(Math.floor(rand() * 14), Math.floor(rand() * 15), ['#fff', '#ffe14d', '#3d9be0', '#e5484d'][i % 4], 2, 1);
  if (b === BLOCK.CANE) for (let x = 0; x < S; x++) for (let y = 0; y < S; y++) if ((x + y) % 8 < 3) px(x, y, '#e5484d');
  if (b === BLOCK.MOONROCK) for (const [x, y] of [[2, 2], [10, 4], [5, 10], [12, 12]]) { px(x, y, 'rgba(0,0,0,.25)', 3, 3); px(x + 1, y + 3, 'rgba(255,255,255,.3)', 2, 1); }
  if (b === BLOCK.CHOC) { for (let y = 7; y < S; y += 8) px(0, y, line, S, 1); for (let x = 7; x < S; x += 8) px(x, 0, line, 1, S); }
  if (tile === GRASS_SIDE) {
    for (let x = 0; x < S; x++) { const h = 3 + Math.floor(rand() * 3); px(x, 0, BASE[1], 1, h); if (rand() < .4) px(x, 1, '#4f9a35'); px(x, h, 'rgba(0,0,0,.2)'); }
  }
}

// the finer half of each picture: grain, blades, cracks and soft edges
function drawDetail(g, tile) {
  const b = tile === GRASS_SIDE ? BLOCK.DIRT : tile === LOG_TOP ? BLOCK.PLANK : tile;
  if ([BLOCK.FLOWER, BLOCK.TUFT, BLOCK.APPLE, BLOCK.ORANGE, BLOCK.GLASS, WHITE].includes(tile)) return;
  const px = (x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  let seed = tile * 4421 + 5;
  const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const at = n => Math.floor(rand() * n);
  for (let i = 0; i < 170; i++) px(at(S), at(S), rand() < .5 ? 'rgba(0,0,0,.09)' : 'rgba(255,255,255,.1)');
  if (b === BLOCK.GRASS) for (let i = 0; i < 44; i++) { const x = at(S), y = at(S - 4); px(x, y, rand() < .5 ? '#80cd55' : '#48902f', 1, 2 + at(3)); }
  if (tile === GRASS_SIDE) for (let x = 0; x < S; x++) if (rand() < .6) px(x, 5 + at(4), rand() < .5 ? '#5fae3f' : '#4a9031', 1, 2 + at(4));
  if (b === BLOCK.STONE || b === BLOCK.MOONROCK || b === BLOCK.BEDROCK) for (let i = 0; i < 4; i++) {
    let x = at(S), y = at(S - 8);
    for (let j = 0; j < 9; j++) { px(x, y, 'rgba(0,0,0,.28)'); px(x, y + 1, 'rgba(255,255,255,.18)'); x += 1; y += at(3) - 1; }
  }
  if (b === BLOCK.DIRT) for (let i = 0; i < 12; i++) { const x = at(S - 3), y = at(S - 3); px(x, y, 'rgba(255,255,255,.2)', 2, 1); px(x, y + 1, 'rgba(0,0,0,.25)', 3, 1); }
  if (b === BLOCK.WOOD || (b === BLOCK.PLANK && tile !== LOG_TOP)) for (let i = 0; i < 16; i++) b === BLOCK.WOOD ? px(at(S), at(S - 8), 'rgba(0,0,0,.2)', 1, 4 + at(8)) : px(at(S - 8), at(S), 'rgba(0,0,0,.16)', 4 + at(8), 1);
  if (b === BLOCK.PLANK && tile !== LOG_TOP) for (let y = 2; y < S; y += 8) { px(3, y, 'rgba(0,0,0,.4)', 2, 2); px(S - 5, y, 'rgba(0,0,0,.4)', 2, 2); }
  if (b === BLOCK.SAND) for (let y = 5; y < S; y += 9) for (let x = 0; x < S; x++) px(x, y + Math.round(Math.sin((x + tile) / 4) * 2), 'rgba(160,130,60,.22)');
  if (b === BLOCK.LEAVES) for (let i = 0; i < 30; i++) { const x = at(S - 2), y = at(S - 2); px(x, y, '#6dbb4a', 2, 1); px(x + 1, y + 1, '#24601f', 2, 1); }
  if (b === BLOCK.SNOW) for (let i = 0; i < 14; i++) px(at(S), at(S), '#ffffff', 2, 2);
  // light along the top and left, shade along the bottom and right
  if (b !== BLOCK.LAVA && b !== 18 && tile !== GRASS_SIDE) {
    const soft = b === BLOCK.GRASS || b === BLOCK.SAND || b === BLOCK.SNOW || b === BLOCK.LEAVES ? .5 : 1;
    px(0, 0, `rgba(255,255,255,${.2 * soft})`, S, 1); px(0, 1, `rgba(255,255,255,${.14 * soft})`, 1, S - 1);
    px(0, S - 1, `rgba(0,0,0,${.18 * soft})`, S, 1); px(S - 1, 1, `rgba(0,0,0,${.12 * soft})`, 1, S - 2);
  }
}
function drawTile(g, tile) {
  g.save(); g.scale(S / 16, S / 16); drawBase(g, tile); g.restore();
  drawDetail(g, tile);
}

export function makeAtlas() {
  const atlas = document.createElement('canvas');
  atlas.width = COLS * S; atlas.height = ROWS * S;
  const g = atlas.getContext('2d');
  for (let tile = 1; tile <= WHITE; tile++) {
    g.save(); g.translate((tile % COLS) * S, Math.floor(tile / COLS) * S); drawTile(g, tile); g.restore();
  }
  return atlas;
}

export function faceTile(b, dirY) {
  if (isThing(b)) return BLOCK.PLANK; // bits that fly off furniture look like wood

  if (b === BLOCK.GRASS) return dirY > 0 ? BLOCK.GRASS : dirY < 0 ? BLOCK.DIRT : GRASS_SIDE;
  if (b === BLOCK.WOOD && dirY !== 0) return LOG_TOP;
  return b;
}

export function tileUV(tile) {
  const u = (tile % COLS) / COLS, v = 1 - (Math.floor(tile / COLS) + 1) / ROWS, pad = 0.001;
  return [u + pad, v + pad, u + 1 / COLS - pad, v + 1 / ROWS - pad];
}

export function blockIcon(atlas, b) {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const t = faceTile(b, 0);
  c.getContext('2d').drawImage(atlas, (t % COLS) * S, Math.floor(t / COLS) * S, S, S, 0, 0, S, S);
  return c;
}
