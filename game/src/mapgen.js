// Maze-of-rooms generator: a seeded depth-first maze over a grid of cells, then extra doorways knocked through
// so the ward has loops, and a few 2x2 halls opened up. The result is plain data (walls on cell edges);
// level.js turns it into meshes and collision boxes.
import { CELL, GRID_W, GRID_H, SEED } from './config.js';
import { makeRng } from './rng.js';

export function generateMap(seed = SEED) {
  const rng = makeRng(seed);
  // hWalls[y][x]: wall on the north edge of cell (x,y), y in 0..GRID_H. vWalls[y][x]: wall on the west edge, x in 0..GRID_W.
  const hWalls = Array.from({ length: GRID_H + 1 }, () => Array(GRID_W).fill(true));
  const vWalls = Array.from({ length: GRID_H }, () => Array(GRID_W + 1).fill(true));
  const seen = Array.from({ length: GRID_H }, () => Array(GRID_W).fill(false));

  const carve = (x, y, nx, ny) => {
    if (nx === x + 1) vWalls[y][x + 1] = false;
    else if (nx === x - 1) vWalls[y][x] = false;
    else if (ny === y + 1) hWalls[y + 1][x] = false;
    else hWalls[y][x] = false;
  };

  const stack = [[0, GRID_H - 1]];
  seen[GRID_H - 1][0] = true;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const options = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([dx, dy]) => [x + dx, y + dy])
      .filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < GRID_W && ny < GRID_H && !seen[ny][nx]);
    if (!options.length) { stack.pop(); continue; }
    const [nx, ny] = rng.pick(options);
    carve(x, y, nx, ny);
    seen[ny][nx] = true;
    stack.push([nx, ny]);
  }

  // Loops: remove a share of the remaining interior walls.
  for (let y = 1; y < GRID_H; y++) for (let x = 0; x < GRID_W; x++) if (hWalls[y][x] && rng() < 0.2) hWalls[y][x] = false;
  for (let y = 0; y < GRID_H; y++) for (let x = 1; x < GRID_W; x++) if (vWalls[y][x] && rng() < 0.2) vWalls[y][x] = false;

  // Open three 2x2 halls (the day room, the chapel, the dormitory).
  const halls = [];
  const spots = rng.shuffle([[2, 1], [5, 2], [3, 5], [6, 5], [1, 3]]).slice(0, 3);
  for (const [hx, hy] of spots) {
    vWalls[hy][hx + 1] = false; vWalls[hy + 1][hx + 1] = false;
    hWalls[hy + 1][hx] = false; hWalls[hy + 1][hx + 1] = false;
    halls.push({ x: hx, y: hy });
  }

  return { hWalls, vWalls, halls, width: GRID_W, height: GRID_H };
}

export function cellCenter(cx, cy) {
  return { x: (cx + 0.5) * CELL, z: (cy + 0.5) * CELL };
}

export function worldToCell(x, z) {
  return { cx: Math.max(0, Math.min(GRID_W - 1, Math.floor(x / CELL))), cy: Math.max(0, Math.min(GRID_H - 1, Math.floor(z / CELL))) };
}

// Which neighbour cells can be walked to from (cx,cy).
export function openNeighbours(map, cx, cy) {
  const out = [];
  if (cx + 1 < map.width && !map.vWalls[cy][cx + 1]) out.push([cx + 1, cy]);
  if (cx - 1 >= 0 && !map.vWalls[cy][cx]) out.push([cx - 1, cy]);
  if (cy + 1 < map.height && !map.hWalls[cy + 1][cx]) out.push([cx, cy + 1]);
  if (cy - 1 >= 0 && !map.hWalls[cy][cx]) out.push([cx, cy - 1]);
  return out;
}

// The longest straight run of open cells: used to stage the corridor shot. dir is a unit step (dx, dy).
export function longestStraightRun(map) {
  let best = { len: 0 };
  for (let cy = 0; cy < map.height; cy++) {
    for (let cx = 0; cx < map.width; cx++) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        let len = 1;
        let x = cx;
        let y = cy;
        for (;;) {
          const next = openNeighbours(map, x, y).find(([nx, ny]) => nx === x + dx && ny === y + dy);
          if (!next) break;
          [x, y] = next;
          len++;
        }
        if (len > best.len) best = { cx, cy, dx, dy, len };
      }
    }
  }
  return best;
}

// Breadth-first walking distances from one cell to every other: used to place the exit far away and to path the Warden.
export function distanceField(map, fromX, fromY) {
  const dist = Array.from({ length: map.height }, () => Array(map.width).fill(Infinity));
  dist[fromY][fromX] = 0;
  const queue = [[fromX, fromY]];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i];
    for (const [nx, ny] of openNeighbours(map, x, y)) {
      if (dist[ny][nx] === Infinity) { dist[ny][nx] = dist[y][x] + 1; queue.push([nx, ny]); }
    }
  }
  return dist;
}
