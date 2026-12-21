// The house map in the corner: all nine rooms, where you are, the keys still out there, which lamps burn, the route,
// and the Guest, shown where it stands only while you can see it. After that the map keeps the last place you saw it.

import { CELL, PALETTE } from './config.js';
import { DOORWAYS, roomAt } from './house-plan.js';
import { youCanMakeOutTheGuest } from './guest.js';

export function paintHouseMap(ctx, state, left, top, scale) {
  const at = (x, y) => [left + x * scale, top + y * scale];
  const here = roomAt(state.plan, state.player.x, state.player.y);
  for (const room of state.plan.rooms) {
    const [x, y] = at(room.x * CELL, room.y * CELL);
    ctx.fillStyle = room === here ? 'rgba(244,167,60,0.3)' : 'rgba(239,230,214,0.07)';
    ctx.fillRect(x, y, room.w * CELL * scale, room.h * CELL * scale);
    ctx.strokeStyle = 'rgba(244,167,60,0.55)'; ctx.lineWidth = 1;
    ctx.strokeRect(x, y, room.w * CELL * scale, room.h * CELL * scale);
  }
  ctx.fillStyle = 'rgba(244,167,60,0.4)';
  for (const [cx, cy] of DOORWAYS) { const [x, y] = at(cx * CELL, cy * CELL); ctx.fillRect(x, y, CELL * scale, CELL * scale); }
  const route = state.route;
  if (route && route.points.length > 1) {
    ctx.strokeStyle = PALETTE.amber; ctx.lineWidth = 1.5; ctx.setLineDash([2, 3]);
    ctx.beginPath();
    for (const p of route.points) ctx.lineTo(...at(p.x, p.y));
    ctx.stroke(); ctx.setLineDash([]);
  }
  for (const lamp of state.lamps) {
    const [x, y] = at(lamp.x, lamp.y);
    if (lamp.lit) { ctx.fillStyle = 'rgba(244,167,60,0.35)'; ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = lamp.lit ? PALETTE.amber : 'rgba(244,167,60,0.4)';
    ctx.beginPath(); ctx.arc(x, y, lamp.lit ? 3.5 : 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = PALETTE.bone;
  for (const item of state.pickups) {
    if (item.kind !== 'key' || item.taken) continue;
    const [x, y] = at(item.x, item.y);
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillRect(-3.2, -3.2, 6.4, 6.4); ctx.restore();
  }
  const door = state.plan.frontDoor;
  ctx.fillRect(...at(door.x, door.y - 6), door.w * scale, 4);
  const seenNow = youCanMakeOutTheGuest(state);
  const it = seenNow ? state.guest : state.guestLastSeen;
  if (it) {
    const [x, y] = at(it.x, it.y);
    ctx.strokeStyle = PALETTE.bone; ctx.fillStyle = PALETTE.bone; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.lineTo(x + 7, y + 6); ctx.lineTo(x - 7, y + 6); ctx.closePath();
    if (seenNow) ctx.fill(); else ctx.stroke();
  }
  const ear = state.listener;
  if (ear.awake && state.time - ear.heardAt < 4) { // the map shows the Listener only just after it has called out
    const [x, y] = at(ear.x, ear.y);
    ctx.strokeStyle = '#9fd0ff'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(x - 4.5, y - 4.5); ctx.lineTo(x + 4.5, y + 4.5); ctx.moveTo(x + 4.5, y - 4.5); ctx.lineTo(x - 4.5, y + 4.5); ctx.stroke();
  }
  const [px, py] = at(state.player.x, state.player.y);
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.amber; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(state.player.aim) * 11, py + Math.sin(state.player.aim) * 11); ctx.stroke();
}
