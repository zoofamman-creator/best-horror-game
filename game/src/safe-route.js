// The route line: the way to the next key (or the front door) that spends the fewest steps where the Guest could
// see you. It is the house plan in your head, redrawn a few times a second as the Guest moves.

import { CELL, COLS, ROWS, GUEST, KEYS_NEEDED } from './config.js';
import { isWallCell } from './house-plan.js';
import { hasClearSightline } from './sightlines.js';

const STEP_IN_ITS_SIGHT_COSTS = 9; // one step it could see is worth nine it could not
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** The nearest key not yet taken, or the front door once all three are held. */
export function whereYouNeedToGoNext(state) {
  const door = state.plan.frontDoor;
  let goal = { x: door.x + door.w / 2, y: door.y - 22, name: 'THE FRONT DOOR' };
  if (state.keys >= KEYS_NEEDED) return goal;
  let nearest = Infinity;
  for (const item of state.pickups) {
    if (item.kind !== 'key' || item.taken) continue;
    const d = Math.hypot(item.x - state.player.x, item.y - state.player.y);
    if (d < nearest) { nearest = d; goal = { x: item.x, y: item.y, name: 'THE NEXT KEY' }; }
  }
  return goal;
}

/** Cheapest walk from you to the goal, where a cell the Guest has a sightline to costs far more than one it has not. */
export function planRouteOutOfItsSight(state) {
  const { plan, player, guest } = state;
  const goal = whereYouNeedToGoNext(state);
  const total = COLS * ROWS;
  const cellOf = (p) => Math.floor(p.y / CELL) * COLS + Math.floor(p.x / CELL);
  const centreOf = (cell) => ({ x: ((cell % COLS) + 0.5) * CELL, y: (Math.floor(cell / COLS) + 0.5) * CELL });
  const seen = new Int8Array(total).fill(-1);
  const inItsSight = (cell) => {
    if (seen[cell] === -1) {
      const c = centreOf(cell);
      seen[cell] = Math.hypot(c.x - guest.x, c.y - guest.y) < GUEST.seesLanternAt && hasClearSightline(plan, guest.x, guest.y, c.x, c.y) ? 1 : 0;
    }
    return seen[cell] === 1;
  };
  const start = cellOf(player);
  const end = cellOf(goal);
  const cost = new Float32Array(total).fill(Infinity);
  const cameFrom = new Int32Array(total).fill(-1);
  const settled = new Uint8Array(total);
  cost[start] = 0;
  for (;;) {
    let here = -1;
    let least = Infinity;
    for (let c = 0; c < total; c++) if (settled[c] === 0 && cost[c] < least) { least = cost[c]; here = c; }
    if (here === -1 || here === end) break;
    settled[here] = 1;
    const hx = here % COLS;
    const hy = Math.floor(here / COLS);
    for (const [ox, oy] of STEPS) {
      if (isWallCell(plan, hx + ox, hy + oy)) continue;
      const next = (hy + oy) * COLS + hx + ox;
      const reached = least + 1 + (inItsSight(next) ? STEP_IN_ITS_SIGHT_COSTS : 0);
      if (reached < cost[next]) { cost[next] = reached; cameFrom[next] = here; }
    }
  }
  const cells = [];
  for (let c = end; c !== -1 && cells.length < total; c = cameFrom[c]) cells.push(c);
  cells.reverse();
  if (cells[0] !== start) return { goal, points: [], stepsInItsSight: 0 };
  const stepsInItsSight = cells.filter(inItsSight).length;
  const points = cells.map(centreOf);
  points[0] = { x: player.x, y: player.y };
  points[points.length - 1] = { x: goal.x, y: goal.y };
  return { goal, points: straightenWhereNothingIsInTheWay(plan, points), stepsInItsSight };
}

/** Drops the corners a walker would cut anyway, a few cells at a time. */
function straightenWhereNothingIsInTheWay(plan, points) {
  const kept = [points[0]];
  let i = 0;
  while (i < points.length - 1) {
    let j = Math.min(points.length - 1, i + 5);
    while (j > i + 1 && !hasClearSightline(plan, points[i].x, points[i].y, points[j].x, points[j].y)) j -= 1;
    kept.push(points[j]);
    i = j;
  }
  return kept;
}

/** The point a given distance along the route from you: where its label hangs. */
export function pointAlongRoute(route, distance) {
  let left = distance;
  for (let i = 1; i < route.points.length; i++) {
    const a = route.points[i - 1];
    const b = route.points[i];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= d && d > 0) return { x: a.x + ((b.x - a.x) * left) / d, y: a.y + ((b.y - a.y) * left) / d };
    left -= d;
  }
  return route.points[route.points.length - 1];
}
