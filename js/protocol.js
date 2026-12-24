import { BLOCK_COUNT, SX, SY, SZ } from './world.js';
import { PLACE_IDS } from './places.js';

export const CRITTERS = 12, MONSTERS = 13; // the twelve in wildlife.js and the Puffer Pop
export const PET_COUNT = 9, CAR_COUNT = 6;

const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no I, O, 0, 1

export function makeCode() {
  const r = crypto.getRandomValues(new Uint32Array(5));
  return [...r].map(n => ABC[n % ABC.length]).join('');
}
export const cleanCode = s => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
export const peerId = code => 'pebble-isles-v1-' + code;
export const LOOKS = 6;
export const EVENTS = ['dig', 'build', 'friend', 'chest', 'gold', 'far', 'high', 'together'];

const int = (v, max) => Number.isInteger(v) && v >= 0 && v < max;
const place = v => v === undefined || PLACE_IDS.includes(v);
const num = v => Number.isFinite(v) && Math.abs(v) < 1000;

// Only these message shapes are accepted from the other player. No free text at all.
export function validMessage(m) {
  if (!m || typeof m !== 'object') return false;
  switch (m.t) {
    case 'set': return place(m.w) && int(m.x, SX) && int(m.y, SY) && int(m.z, SZ) && int(m.b, BLOCK_COUNT);
    case 'mobs': return Array.isArray(m.list) && m.list.length <= 8 && m.list.every(a => Array.isArray(a) && a.length === 8 && a.every(num));
    case 'swat': return int(m.id, 8) && int(m.d, 2);
    case 'pos': return place(m.w) && (m.g === undefined || int(m.g, 16)) && (m.pet === undefined || int(m.pet, PET_COUNT)) && (m.ride === undefined || int(m.ride, CAR_COUNT)) && num(m.x) && num(m.y) && num(m.z) && num(m.yaw) && int(m.look, LOOKS);
    case 'event': return EVENTS.includes(m.id) && (m.key === undefined || int(m.key, SX * SY * SZ));
    case 'progress': return !!m.p && typeof m.p === 'object';
    case 'welcome': return Number.isInteger(m.seed) && Array.isArray(m.edits) && !!m.p && Array.isArray(m.friends);
    case 'heart': return int(m.id, 100);
    case 'catch': return int(m.id, CRITTERS);
    case 'monster': return int(m.id, MONSTERS);
    case 'full': return true;
    default: return false;
  }
}
