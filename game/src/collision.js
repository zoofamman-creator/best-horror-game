// Collision helpers: circle-versus-box pushing for the player and the Warden, and a segment test for line of sight.
// Boxes are plain {minX, maxX, minZ, maxZ} objects collected by level.js from walls and props.

// Moves a circle by (dx, dz) one axis at a time so it slides along walls instead of sticking to them.
export function moveWithCollision(pos, dx, dz, radius, boxes) {
  pos.x += dx;
  pushOut(pos, radius, boxes);
  pos.z += dz;
  pushOut(pos, radius, boxes);
}

function pushOut(pos, radius, boxes) {
  for (let pass = 0; pass < 2; pass++) {
    for (const b of boxes) {
      const nx = Math.max(b.minX, Math.min(pos.x, b.maxX));
      const nz = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
      const ox = pos.x - nx;
      const oz = pos.z - nz;
      const d2 = ox * ox + oz * oz;
      if (d2 >= radius * radius) continue;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2);
        pos.x = nx + (ox / d) * radius;
        pos.z = nz + (oz / d) * radius;
      } else {
        // centre is inside the box: leave by the nearest face
        const left = pos.x - b.minX, right = b.maxX - pos.x, up = pos.z - b.minZ, down = b.maxZ - pos.z;
        const m = Math.min(left, right, up, down);
        if (m === left) pos.x = b.minX - radius;
        else if (m === right) pos.x = b.maxX + radius;
        else if (m === up) pos.z = b.minZ - radius;
        else pos.z = b.maxZ + radius;
      }
    }
  }
}

// True when no box blocks the straight line between the two points (slab method).
export function hasLineOfSight(ax, az, bx, bz, boxes) {
  const dx = bx - ax;
  const dz = bz - az;
  for (const b of boxes) {
    if (!b.wall) continue;
    let t0 = 0;
    let t1 = 1;
    let hit = true;
    for (const [o, d, lo, hi] of [[ax, dx, b.minX, b.maxX], [az, dz, b.minZ, b.maxZ]]) {
      if (Math.abs(d) < 1e-9) {
        if (o < lo || o > hi) { hit = false; break; }
      } else {
        let ta = (lo - o) / d;
        let tb = (hi - o) / d;
        if (ta > tb) [ta, tb] = [tb, ta];
        t0 = Math.max(t0, ta);
        t1 = Math.min(t1, tb);
        if (t0 > t1) { hit = false; break; }
      }
    }
    if (hit) return false;
  }
  return true;
}
