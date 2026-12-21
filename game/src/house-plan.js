// The house itself: nine rooms on a grid, the doorways between them, the furniture left behind, and where the
// keys, oil flasks, matches and room lamps lie. Pure data and geometry: no drawing and no DOM in this file.

import { CELL, COLS, ROWS, CREAK } from './config.js';

/** Rooms as interior cell rectangles. `floor` picks the floor pattern the painter uses. */
export const ROOMS = [
  { id: 'nursery', name: 'THE NURSERY', x: 1, y: 1, w: 9, h: 10, floor: 'carpet' },
  { id: 'bedroom', name: 'THE BEDROOM', x: 11, y: 1, w: 10, h: 10, floor: 'boards' },
  { id: 'bathroom', name: 'THE BATHROOM', x: 22, y: 1, w: 6, h: 10, floor: 'tiles' },
  { id: 'study', name: 'THE STUDY', x: 29, y: 1, w: 14, h: 10, floor: 'boards' },
  { id: 'hall', name: 'THE LONG HALL', x: 1, y: 12, w: 56, h: 3, floor: 'runner' },
  { id: 'kitchen', name: 'THE KITCHEN', x: 1, y: 16, w: 12, h: 11, floor: 'tiles' },
  { id: 'parlour', name: 'THE PARLOUR', x: 14, y: 16, w: 15, h: 11, floor: 'boards' },
  { id: 'vestibule', name: 'THE FRONT DOOR', x: 30, y: 16, w: 6, h: 11, floor: 'stone' },
  { id: 'workshop', name: 'THE WORKSHOP', x: 37, y: 16, w: 6, h: 11, floor: 'stone' },
  { id: 'chapel', name: 'THE CHAPEL', x: 44, y: 1, w: 6, h: 10, floor: 'stone' },
  { id: 'archive', name: 'THE ARCHIVE', x: 51, y: 1, w: 6, h: 10, floor: 'boards' },
  { id: 'greenhouse', name: 'THE GREENHOUSE', x: 44, y: 16, w: 6, h: 11, floor: 'tiles' },
  { id: 'coldstore', name: 'THE COLD STORE', x: 51, y: 16, w: 6, h: 11, floor: 'stone' },
];

/** Wall cells opened as doorways. Two loops (upstairs pair, downstairs chain) so a route can be planned around it. */
export const DOORWAYS = [
  [5, 11], [15, 11], [16, 11], [25, 11], [35, 11], // hall to the north rooms
  [6, 15], [20, 15], [21, 15], [32, 15], [33, 15], [40, 15], // hall to the south rooms
  [10, 5], [28, 4], // nursery-bedroom, bathroom-study
  [13, 22], [29, 20], [36, 22], // kitchen-parlour, parlour-vestibule, vestibule-workshop
  [47, 11], [54, 11], [47, 15], [54, 15], // the east wing opens off the hall
  [43, 4], [50, 5], [43, 22], [50, 22], // study-chapel, chapel-archive, workshop-greenhouse, greenhouse-cold store
];

/** Furniture: [kind, x, y, w, h, tall] in cells. Tall pieces block the lantern beam; all of them block walking. */
const FURNITURE = [
  ['crib', 2, 2, 2, 3, 0], ['wardrobe', 6.4, 1, 2.6, 1, 1], ['toychest', 1, 8.6, 2, 1.2, 0], ['rocker', 7.4, 7.2, 1.2, 1.2, 0],
  ['bed', 12, 2, 3, 4.4, 0], ['wardrobe', 18, 1, 2.8, 1, 1], ['dresser', 11, 7.8, 1, 2.4, 0], ['fallenchair', 17.2, 5.4, 1, 1, 0],
  ['tub', 22, 1.3, 2, 4.2, 0], ['sink', 26.6, 2, 1.4, 1.5, 0], ['toilet', 26.7, 6.4, 1.3, 1.4, 0],
  ['desk', 33, 3.2, 4, 1.8, 0], ['chair', 34.5, 5.3, 1, 1, 0], ['bookshelf', 30, 1, 5, 0.9, 1], ['bookshelf', 37, 1, 5, 0.9, 1],
  ['bookshelf', 39, 5, 0.9, 4, 1], ['armchair', 30, 7.4, 1.6, 1.6, 0],
  ['clock', 27, 12, 1, 0.8, 1], ['console', 8, 14.25, 2.2, 0.75, 0],
  ['table', 4, 20, 4, 2.4, 0], ['chair', 5, 19.05, 0.9, 0.9, 0], ['chair', 6.6, 19.05, 0.9, 0.9, 0], ['chair', 5, 22.5, 0.9, 0.9, 0],
  ['fallenchair', 8.6, 23.4, 1, 1, 0], ['stove', 1, 16, 2, 1.3, 0], ['counter', 7.4, 16, 3.4, 1, 0], ['pantry', 11.3, 17.5, 1.7, 3, 1],
  ['icebox', 1, 24.5, 1.6, 1.5, 1],
  ['piano', 15, 17, 3.4, 1.6, 1], ['stool', 17.1, 19.3, 0.8, 0.8, 0], ['sheetsofa', 19, 23.8, 4, 1.5, 0], ['armchair', 24.6, 22, 1.6, 1.6, 0],
  ['cabinet', 26.4, 16, 2.4, 1, 1], ['sidetable', 23.4, 24.2, 1, 1, 0],
  ['coatrack', 30, 16, 1, 1, 1], ['bench', 34.8, 17.6, 1.2, 2.4, 0],
  ['crates', 37, 24.2, 1.8, 1.8, 1], ['shelf', 37, 16, 1.6, 1, 1], ['workbench', 41.5, 18, 1.5, 4.2, 0],
  ['altar', 45, 1, 4, 1.2, 1], ['pew', 45.2, 4, 2, 0.9, 0], ['pew', 47.8, 4, 2, 0.9, 0], ['pew', 45.2, 6.4, 2, 0.9, 0], ['pew', 47.8, 6.4, 2, 0.9, 0], ['pew', 45.2, 8.6, 2, 0.9, 0], ['pew', 47.8, 8.6, 2, 0.9, 0],
  ['bookshelf', 51, 1, 6, 0.9, 1], ['bookshelf', 55.1, 3, 0.9, 7, 1], ['desk', 52.5, 3, 2.4, 1.6, 0], ['chair', 53.2, 5, 1, 1, 0], ['bookshelf', 52.5, 8.6, 3, 0.9, 1],
  ['planter', 44.5, 17.2, 2, 1.2, 0], ['planter', 47.5, 17.2, 2, 1.2, 0], ['planter', 45, 20, 1.5, 3, 0], ['planter', 47.6, 20, 1.5, 3, 0], ['statue', 46.4, 24.4, 1.2, 1.2, 1],
  ['crates', 51.5, 17.2, 1.8, 1.8, 1], ['cask', 54, 17.2, 2, 1.4, 1], ['pallet', 52, 21, 2.4, 2, 0], ['cask', 55.2, 20, 1.4, 1.4, 1], ['crates', 54.6, 24.2, 1.8, 1.8, 1],
];

/** Loose things on the floor that tell who lived here; they block nothing. [kind, x, y, w, h] in cells. */
export const LEFT_BEHIND = [
  ['rug', 3.4, 4.6, 3.6, 3], ['blocks', 4.6, 8.2, 1.4, 1], ['suitcase', 16, 7.4, 1.6, 1.1], ['papers', 31.5, 5.6, 2.6, 2],
  ['papers', 36.4, 6.6, 2, 1.6], ['rug', 18, 19.6, 6, 3.4], ['shards', 24.2, 4.6, 1.6, 1.4], ['plates', 4.4, 20.3, 3.2, 1.8],
  ['shoes', 31, 25, 1.4, 0.9], ['puddle', 23.2, 6.2, 1.8, 1.4], ['papers', 12.2, 13, 1.6, 1], ['tools', 39.2, 19, 1.4, 1],
  ['letters', 33.4, 24.4, 1.2, 0.9], ['runner', 2, 12.9, 54, 1.2],
  ['papers', 52, 6.6, 1.8, 1.4], ['shards', 47, 9.4, 1.4, 1], ['puddle', 48.4, 24, 1.6, 1.3], ['letters', 52.4, 24, 1.2, 0.9], ['shoes', 46.2, 14, 1.2, 0.8],
];

/** Loose floorboards, [x, y] in cells: stepping on one is loud however carefully you creep. */
const CREAK_SPOTS = [[8, 13.2], [20, 13.6], [31, 13.4], [46, 13.4], [15, 6.5], [32.5, 8.5], [25, 20.5], [52.5, 6.8]];

const KEY_SPOTS = [[4.7, 3.4], [41.2, 7.6], [3.5, 25.4], [52.2, 25.3]];
const OIL_SPOTS = [[24.6, 8.6], [22.2, 18], [39.6, 21.4], [19.2, 9.2], [46.6, 9.8], [49, 25]];
const MATCH_SPOTS = [[31.6, 4.6], [9.4, 17.8], [20.4, 13.4], [16.6, 3], [38.2, 20], [52.2, 7.4], [45.2, 25.2]];
const LAMP_SPOTS = [[8.5, 4.2], [19.4, 6], [36, 8], [3, 13.5], [40.5, 13.5], [9.6, 21.4], [21, 21.4], [39.6, 25.6], [46.9, 3.1], [53.6, 7.4], [46.8, 19], [53, 19.4]];

const px = (cells) => cells * CELL;

/** Builds the plan the whole game reads: the wall grid, rooms, solid furniture, pick-up spots and the front door. */
export function buildHousePlan() {
  const walls = new Uint8Array(COLS * ROWS).fill(1);
  for (const room of ROOMS) {
    for (let y = room.y; y < room.y + room.h; y++) for (let x = room.x; x < room.x + room.w; x++) walls[y * COLS + x] = 0;
  }
  for (const [x, y] of DOORWAYS) walls[y * COLS + x] = 0;

  const furniture = FURNITURE.map(([kind, x, y, w, h, tall]) => ({ kind, x: px(x), y: px(y), w: px(w), h: px(h), tall: tall === 1 }));
  const spots = (list) => list.map(([x, y]) => ({ x: px(x), y: px(y) }));
  const plan = {
    walls,
    rooms: ROOMS,
    furniture,
    tallFurniture: furniture.filter((f) => f.tall),
    keySpots: spots(KEY_SPOTS),
    oilSpots: spots(OIL_SPOTS),
    matchSpots: spots(MATCH_SPOTS),
    lampSpots: spots(LAMP_SPOTS),
    creaks: CREAK_SPOTS.map(([x, y]) => ({ x: px(x), y: px(y), w: CREAK.w, h: CREAK.h })),
    windows: boardedWindows(),
    listenerStart: { x: px(45), y: px(25.6) },
    playerStart: { x: px(33), y: px(24.4) },
    guestStart: { x: px(4.5), y: px(7.5) },
    frontDoor: { x: px(32), y: px(27), w: px(2), h: px(1) },
    width: px(COLS),
    height: px(ROWS),
  };
  return plan;
}

/** Where the boarded windows are in the outer north and south walls (the painter and the moonlight both read this). */
function boardedWindows() {
  const found = [];
  for (const cy of [0, ROWS - 1]) {
    for (let cx = 1; cx < COLS - 1; cx++) {
      if ((cx * 7 + cy * 3) % 5 === 2 && !(cx === 32 || cx === 33)) found.push({ cx, cy, x: cx * CELL + CELL / 2, y: cy === 0 ? CELL : ROWS * CELL - CELL, down: cy === 0 });
    }
  }
  return found;
}

/** True where a cell is wall (or off the plan). */
export function isWallCell(plan, cx, cy) {
  return cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS || plan.walls[cy * COLS + cx] === 1;
}

/** The room a world point stands in, or null inside a doorway. */
export function roomAt(plan, x, y) {
  const cx = x / CELL;
  const cy = y / CELL;
  for (const room of plan.rooms) {
    if (cx >= room.x && cx < room.x + room.w && cy >= room.y && cy < room.y + room.h) return room;
  }
  return null;
}

/** Whether a circle at (x, y) overlaps a wall or a piece of furniture: the one collision test walking uses. */
export function isBlockedForWalking(plan, x, y, radius) {
  for (const [ox, oy] of [[-radius, -radius], [radius, -radius], [-radius, radius], [radius, radius]]) {
    if (isWallCell(plan, Math.floor((x + ox) / CELL), Math.floor((y + oy) / CELL))) return true;
  }
  for (const f of plan.furniture) {
    if (x + radius > f.x && x - radius < f.x + f.w && y + radius > f.y && y - radius < f.y + f.h) return true;
  }
  return false;
}

/** The centre of a room, nudged to a spot that is free to stand on (the Guest drifts between these). */
export function standingSpotIn(plan, room, jitterX = 0.5, jitterY = 0.5) {
  for (let attempt = 0; attempt < 12; attempt++) {
    const x = px(room.x + 0.6 + ((jitterX + attempt * 0.37) % 1) * (room.w - 1.2));
    const y = px(room.y + 0.6 + ((jitterY + attempt * 0.61) % 1) * (room.h - 1.2));
    if (!isBlockedForWalking(plan, x, y, 14)) return { x, y };
  }
  return { x: px(room.x + room.w / 2), y: px(room.y + room.h / 2) };
}
