// Sightlines: rays cast through the house grid. One job, used three ways: the shape light fills (so corners hide
// what is around them), whether the Guest can see your lantern, and whether you can see its eyes.

import { CELL } from './config.js';
import { isWallCell } from './house-plan.js';

const WALL_BITE = 13; // light reaches this far into a wall or a tall cupboard, so their faces show at the beam's end

/** Distance a ray travels from (ox, oy) at `angle` before a wall or tall furniture stops it, at most `reach`. */
export function castRayThroughHouse(plan, ox, oy, angle, reach) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  let cx = Math.floor(ox / CELL);
  let cy = Math.floor(oy / CELL);
  const stepX = dx > 0 ? 1 : -1;
  const stepY = dy > 0 ? 1 : -1;
  const deltaX = dx !== 0 ? Math.abs(CELL / dx) : Infinity;
  const deltaY = dy !== 0 ? Math.abs(CELL / dy) : Infinity;
  let nextX = dx > 0 ? ((cx + 1) * CELL - ox) / dx : dx < 0 ? (cx * CELL - ox) / dx : Infinity;
  let nextY = dy > 0 ? ((cy + 1) * CELL - oy) / dy : dy < 0 ? (cy * CELL - oy) / dy : Infinity;
  let travelled = 0;
  let stopped = false;
  while (travelled < reach) {
    if (nextX < nextY) { travelled = nextX; nextX += deltaX; cx += stepX; } else { travelled = nextY; nextY += deltaY; cy += stepY; }
    if (isWallCell(plan, cx, cy)) { stopped = travelled < reach; break; }
  }
  let distance = Math.min(travelled, reach);
  for (const f of plan.tallFurniture) {
    const tx1 = (f.x - ox) / dx;
    const tx2 = (f.x + f.w - ox) / dx;
    const ty1 = (f.y - oy) / dy;
    const ty2 = (f.y + f.h - oy) / dy;
    const enter = Math.max(Math.min(tx1, tx2), Math.min(ty1, ty2));
    const leave = Math.min(Math.max(tx1, tx2), Math.max(ty1, ty2));
    if (enter <= leave && enter > 0 && enter < distance) { distance = enter; stopped = true; }
  }
  return stopped ? distance + WALL_BITE : distance;
}

/**
 * The outline of what a light at (ox, oy) reaches between two angles: a fan of points, flat [x0, y0, x1, y1, ...].
 * Drawn from the light's origin it is exactly the lit floor, with every wall and cupboard throwing its shadow.
 */
export function shapeOfLightFrom(plan, ox, oy, fromAngle, toAngle, reach, rays) {
  const points = new Float32Array((rays + 1) * 2);
  for (let i = 0; i <= rays; i++) {
    const angle = fromAngle + ((toAngle - fromAngle) * i) / rays;
    const d = castRayThroughHouse(plan, ox, oy, angle, reach);
    points[i * 2] = ox + Math.cos(angle) * d;
    points[i * 2 + 1] = oy + Math.sin(angle) * d;
  }
  return points;
}

/** Whether nothing solid stands between two points. */
export function hasClearSightline(plan, x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0);
  if (d < 1) return true;
  return castRayThroughHouse(plan, x0, y0, Math.atan2(y1 - y0, x1 - x0), d) >= d - 0.5;
}

/** How far a point is inside the lantern cone, 0 (outside) to 1 (dead centre, close): used to half-show the Guest. */
export function howLitByCone(plan, ox, oy, aim, halfAngle, reach, x, y) {
  const d = Math.hypot(x - ox, y - oy);
  if (d > reach) return 0;
  let off = Math.atan2(y - oy, x - ox) - aim;
  while (off > Math.PI) off -= Math.PI * 2;
  while (off < -Math.PI) off += Math.PI * 2;
  if (Math.abs(off) > halfAngle) return 0;
  if (!hasClearSightline(plan, ox, oy, x, y)) return 0;
  return (1 - d / reach) * (1 - Math.abs(off) / halfAngle);
}
