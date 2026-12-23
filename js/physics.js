export const HALF = 0.3, HEIGHT = 1.7, EYE = 1.55;
const E = 1e-4;


function collides(w, p) {
  for (let x = Math.floor(p.x - HALF); x <= Math.floor(p.x + HALF); x++)
    for (let y = Math.floor(p.y); y <= Math.floor(p.y + HEIGHT); y++)
      for (let z = Math.floor(p.z - HALF); z <= Math.floor(p.z + HALF); z++)
        if (w.solid(x, y, z)) return true;
  return false;
}

// Moves p (feet position) by the given amounts, stopping at blocks.
export function move(w, p, dx, dy, dz) {
  const out = { grounded: false, bumped: false, ceiling: false };
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) / 0.4));
  for (let s = 0; s < steps; s++) {
    for (const [axis, d] of [['x', dx / steps], ['y', dy / steps], ['z', dz / steps]]) {
      if (!d) continue;
      const old = p[axis];
      p[axis] += d;
      if (!collides(w, p)) continue;
      if (axis === 'y') {
        p.y = d < 0 ? Math.floor(p.y) + 1 : Math.floor(p.y + HEIGHT) - HEIGHT - E;
        if (d < 0) out.grounded = true; else out.ceiling = true;
        if (collides(w, p)) p.y = old;
      } else { p[axis] = old; out.bumped = true; }
    }
  }
  return out;
}

export function overlapsBlock(p, x, y, z) {
  return p.x + HALF > x && p.x - HALF < x + 1 && p.y + HEIGHT > y && p.y < y + 1 && p.z + HALF > z && p.z - HALF < z + 1;
}

// First non-air, non-water block along a ray, plus the cell just before it.
export function raycast(w, o, d, max) {
  let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z), t = 0, place = null;
  const sx = Math.sign(d.x), sy = Math.sign(d.y), sz = Math.sign(d.z);
  const next = (p, c, s, v) => v ? ((s > 0 ? c + 1 - p : p - c) / Math.abs(v)) : Infinity;
  let tx = next(o.x, x, sx, d.x), ty = next(o.y, y, sy, d.y), tz = next(o.z, z, sz, d.z);
  while (t <= max) {
    const b = w.get(x, y, z);
    if (b !== 0 && b !== 18 && b !== 26) return { x, y, z, b, place, t };
    place = { x, y, z };
    if (tx < ty && tx < tz) { x += sx; t = tx; tx += 1 / Math.abs(d.x); }
    else if (ty < tz) { y += sy; t = ty; ty += 1 / Math.abs(d.y); }
    else { z += sz; t = tz; tz += 1 / Math.abs(d.z); }
  }
  return null;
}
