import { BLOCK } from './world.js';

export const MISSIONS = [
  { id: 'dig', text: 'Dig 10 blocks', need: 10 },
  { id: 'build', text: 'Build with 20 blocks', need: 20 },
  { id: 'friend', text: 'Make friends with 5 animals', need: 5 },
  { id: 'fruit', text: 'Pick 8 fruits from the trees', need: 8 },
  { id: 'chest', text: 'Open 3 treasure chests', need: 3 },
  { id: 'gold', text: 'Dig up 5 gold blocks', need: 5 },
  { id: 'emerald', text: 'Dig deep for 3 emeralds', need: 3 },
  { id: 'diamond', text: 'Dig to the very bottom for 3 diamonds', need: 3 },
  { id: 'far', text: 'Reach the snowy island', need: 1 },
  { id: 'high', text: 'Build a tall tower up to the clouds', need: 1 },
  { id: 'together', text: 'Team up: stand next to your partner', need: 1 },
];

const START = [BLOCK.GRASS, BLOCK.DIRT, BLOCK.STONE, BLOCK.WOOD, BLOCK.PLANK, BLOCK.SAND, BLOCK.RED, BLOCK.BLUE, BLOCK.YELLOW];
const REWARDS = [[1, BLOCK.GLASS], [2, BLOCK.BRICK], [3, BLOCK.LEAVES], [4, BLOCK.GLOW], [5, BLOCK.RAINBOW], [6, BLOCK.SNOW]];

export const newProgress = () => Object.fromEntries(MISSIONS.map(m => [m.id, 0]));

export function loadProgress(saved) {
  const p = newProgress();
  for (const m of MISSIONS) {
    const v = saved && saved[m.id];
    if (Number.isInteger(v) && v > 0) p[m.id] = Math.min(v, m.need);
  }
  return p;
}

export const TREASURES = ['fruit', 'gold', 'emerald', 'diamond'];
export const loadBag = saved => Object.fromEntries(TREASURES.map(k => [k, Number.isInteger(saved?.[k]) && saved[k] > 0 ? saved[k] : 0]));

export const done = (p, m) => p[m.id] >= m.need;
export const stars = p => MISSIONS.filter(m => done(p, m)).length;
export const unlockedBlocks = p => START.concat(REWARDS.filter(([n]) => stars(p) >= n).map(([, b]) => b));

// Counts an event; returns the missions it just completed.
export function record(p, id) {
  const m = MISSIONS.find(m => m.id === id);
  if (!m || done(p, m)) return [];
  p[id]++;
  return done(p, m) ? [m] : [];
}
