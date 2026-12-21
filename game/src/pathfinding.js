// How the Guest finds its way: a flood of step counts out from wherever it wants to be, then always downhill.
// It walks through doorways like you do, but furniture does not stop it.

import { CELL, COLS, ROWS } from './config.js';
import { isWallCell } from './house-plan.js';

const NEIGHBOURS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** Steps from every open cell to the cell holding (tx, ty); -1 where unreachable. */
export function floodStepsToward(plan, tx, ty) {
  const steps = new Int16Array(COLS * ROWS).fill(-1);
  const startX = Math.floor(tx / CELL);
  const startY = Math.floor(ty / CELL);
  if (isWallCell(plan, startX, startY)) return steps;
  const queue = [startX, startY];
  steps[startY * COLS + startX] = 0;
  for (let head = 0; head < queue.length; head += 2) {
    const x = queue[head];
    const y = queue[head + 1];
    const here = steps[y * COLS + x];
    for (let n = 0; n < 4; n++) {
      const nx = x + NEIGHBOURS[n][0];
      const ny = y + NEIGHBOURS[n][1];
      if (isWallCell(plan, nx, ny) || steps[ny * COLS + nx] !== -1) continue;
      steps[ny * COLS + nx] = here + 1;
      queue.push(nx, ny);
    }
  }
  return steps;
}

/** The centre of the neighbouring cell that is nearest the flood's target (diagonals only where no corner is cut). */
export function nextStepDownhill(plan, steps, x, y) {
  const cx = Math.floor(x / CELL);
  const cy = Math.floor(y / CELL);
  let best = steps[cy * COLS + cx];
  if (best <= 0) return null;
  let bestX = cx;
  let bestY = cy;
  for (const [ox, oy] of NEIGHBOURS) {
    const nx = cx + ox;
    const ny = cy + oy;
    if (isWallCell(plan, nx, ny)) continue;
    if (ox !== 0 && oy !== 0 && (isWallCell(plan, cx + ox, cy) || isWallCell(plan, cx, cy + oy))) continue;
    const s = steps[ny * COLS + nx];
    if (s !== -1 && s < best) { best = s; bestX = nx; bestY = ny; }
  }
  return { x: (bestX + 0.5) * CELL, y: (bestY + 0.5) * CELL };
}
