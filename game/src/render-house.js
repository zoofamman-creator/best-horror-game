// Paints the whole house once, from above, onto one big canvas: floors, walls, boarded windows, furniture and what
// was left on the floors. Each frame copies the part the camera sees and lays darkness over it.

import { CELL, COLS, ROWS } from './config.js';
import { isWallCell, LEFT_BEHIND } from './house-plan.js';
import { paintFurniture, paintThingLeftBehind, scatter } from './render-furniture.js';

const ROOM_TINT = {
  nursery: '#d9b4b4', bedroom: '#d8c0a0', bathroom: '#a8c8c8', study: '#c9a77c', hall: '#c8b48e', kitchen: '#b4c4a0',
  parlour: '#d2a98c', vestibule: '#b8b8cc', workshop: '#c0b090', chapel: '#b8a0cc', archive: '#c8b078', greenhouse: '#9cc89c', coldstore: '#a0b8d8',
};
const DETAIL = 2; // painted at twice its size so floorboards and furniture stay sharp when the camera is close

const FLOOR_PAINTERS = {
  boards(ctx, x, y, w, h) {
    ctx.fillStyle = '#7b7b7b'; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#5a5a5a'; ctx.lineWidth = 1.5;
    for (let row = 0; row * 20 < h; row++) {
      ctx.beginPath(); ctx.moveTo(x, y + row * 20); ctx.lineTo(x + w, y + row * 20); ctx.stroke();
      for (let seam = x + scatter(row, 4) * 90; seam < x + w; seam += 90 + scatter(row, seam) * 60) { ctx.beginPath(); ctx.moveTo(seam, y + row * 20); ctx.lineTo(seam, Math.min(y + h, y + row * 20 + 20)); ctx.stroke(); }
    }
  },
  tiles(ctx, x, y, w, h) {
    for (let ty = 0; ty * 20 < h; ty++) for (let tx = 0; tx * 20 < w; tx++) {
      ctx.fillStyle = (tx + ty) % 2 === 0 ? '#8e8e8e' : '#6f6f6f';
      if (scatter(tx + x, ty + y) > 0.94) ctx.fillStyle = '#4f4f4f'; // a cracked tile
      ctx.fillRect(x + tx * 20, y + ty * 20, 20, 20);
    }
  },
  carpet(ctx, x, y, w, h) {
    ctx.fillStyle = '#727272'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#7d7d7d';
    for (let ty = 10; ty < h; ty += 20) for (let tx = 10 + ((ty / 20) % 2) * 10; tx < w; tx += 20) ctx.fillRect(x + tx - 2, y + ty - 2, 4, 4);
  },
  stone(ctx, x, y, w, h) {
    ctx.fillStyle = '#6c6c6c'; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#535353'; ctx.lineWidth = 2;
    for (let ty = 0; ty < h; ty += 40) for (let tx = ((ty / 40) % 2) * 30; tx < w; tx += 60) ctx.strokeRect(x + tx, y + ty, 60, 40);
  },
  runner(ctx, x, y, w, h) { FLOOR_PAINTERS.boards(ctx, x, y, w, h); },
};

/** Returns a canvas the size of the house with everything that never moves painted on it. */
export function paintHouseOnce(plan) {
  const canvas = document.createElement('canvas');
  canvas.width = plan.width * DETAIL;
  canvas.height = plan.height * DETAIL;
  const ctx = canvas.getContext('2d');
  ctx.scale(DETAIL, DETAIL);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, plan.width, plan.height);
  for (const room of plan.rooms) {
    ctx.save();
    ctx.beginPath(); ctx.rect(room.x * CELL, room.y * CELL, room.w * CELL, room.h * CELL); ctx.clip();
    FLOOR_PAINTERS[room.floor](ctx, room.x * CELL, room.y * CELL, room.w * CELL, room.h * CELL);
    ctx.restore();
  }
  for (const room of plan.rooms) { // each room has its own dye, so the house is not one grey: the light multiplies with it
    const tint = ROOM_TINT[room.id];
    if (!tint) continue;
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = tint;
    ctx.fillRect(room.x * CELL, room.y * CELL, room.w * CELL, room.h * CELL);
    ctx.globalCompositeOperation = 'source-over';
  }
  paintWallsAndThresholds(ctx, plan);
  for (const [kind, x, y, w, h] of LEFT_BEHIND) paintThingLeftBehind(ctx, kind, x * CELL, y * CELL, w * CELL, h * CELL);
  for (const f of plan.furniture) paintFurniture(ctx, f);
  ctx.globalCompositeOperation = 'color-dodge'; // one pass that lifts every grey by about a third, so lit floors read clearly
  ctx.fillStyle = '#3b3b3b';
  ctx.fillRect(0, 0, plan.width, plan.height);
  ctx.globalCompositeOperation = 'source-over';
  return canvas;
}

function paintWallsAndThresholds(ctx, plan) {
  const inRoom = (cx, cy) => plan.rooms.some((r) => cx >= r.x && cx < r.x + r.w && cy >= r.y && cy < r.y + r.h);
  for (let cy = 0; cy < ROWS; cy++) for (let cx = 0; cx < COLS; cx++) {
    const x = cx * CELL;
    const y = cy * CELL;
    if (!isWallCell(plan, cx, cy)) {
      if (!inRoom(cx, cy)) { ctx.fillStyle = '#5f5f5f'; ctx.fillRect(x, y, CELL, CELL); ctx.fillStyle = '#4a4a4a'; ctx.fillRect(x + 4, y + 4, CELL - 8, CELL - 8); } // a worn threshold
      continue;
    }
    ctx.fillStyle = '#3f3f3f';
    ctx.fillRect(x, y, CELL, CELL);
    ctx.fillStyle = '#a2a2a2'; // skirting: the pale edge a wall shows to the room it faces
    if (!isWallCell(plan, cx, cy + 1)) ctx.fillRect(x, y + CELL - 6, CELL, 6);
    if (!isWallCell(plan, cx, cy - 1)) ctx.fillRect(x, y, CELL, 6);
    if (!isWallCell(plan, cx + 1, cy)) ctx.fillRect(x + CELL - 6, y, 6, CELL);
    if (!isWallCell(plan, cx - 1, cy)) ctx.fillRect(x, y, 6, CELL);
    const outer = cy === 0 || cx === 0 || cx === COLS - 1 || cy === ROWS - 1;
    if (outer && (cx * 7 + cy * 3) % 5 === 2 && (cy === 0 || cy === ROWS - 1) && !(cx === 32 || cx === 33)) paintBoardedWindow(ctx, x, y, cy === 0);
  }
}

/** A window in the outer wall, nailed shut from the inside with three planks. */
function paintBoardedWindow(ctx, x, y, top) {
  const wy = top ? y + CELL - 14 : y;
  ctx.fillStyle = '#151515'; ctx.fillRect(x - 12, wy, CELL + 24, 14);
  ctx.fillStyle = '#8a8a8a';
  for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(x - 8 + i * 24, wy + 7); ctx.rotate((scatter(x, i) - 0.5) * 0.5); ctx.fillRect(-4, -11, 8, 22); ctx.restore(); }
}
