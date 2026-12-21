// The record panel both end screens share: six numbers, the forensic map of where you walked and where it saw you,
// the pulse trace of the night, and what the Guest had learned. Everything is drawn from state.stats, which the
// night fills in as it is played (see recordTheNight in night.js).

import { PALETTE } from './config.js';
import { lessonsLearnedSoFar, LESSONS } from './guest-learning.js';
import { label, panel, paintStatGrid } from './hud-parts.js';

/** The forensic map: the house plan small, the path walked, the places the Guest saw you (red), the touches (x). */
export function paintForensicMap(ctx, state, x, y, w, h) {
  panel(ctx, x, y, w, h);
  label(ctx, 'FORENSIC PATH', x + 12, y + 24, PALETTE.amberSoft, 17);
  const scale = (w - 24) / state.plan.width;
  const left = x + 12;
  const top = y + 36;
  const at = (px, py) => [left + px * scale, top + py * scale];
  ctx.fillStyle = 'rgba(239,230,214,0.08)'; ctx.strokeStyle = 'rgba(244,167,60,0.55)'; ctx.lineWidth = 1;
  for (const r of state.plan.rooms) {
    const [rx, ry] = at(r.x * 40, r.y * 40);
    ctx.fillRect(rx, ry, r.w * 40 * scale, r.h * 40 * scale); ctx.strokeRect(rx, ry, r.w * 40 * scale, r.h * 40 * scale);
  }
  const path = state.stats.path;
  if (path.length > 1) {
    ctx.strokeStyle = PALETTE.amber; ctx.lineWidth = 2.4; ctx.lineJoin = 'round';
    ctx.beginPath();
    path.forEach((p, i) => { const [px, py] = at(p.x, p.y); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,90,60,0.8)';
  for (const s of state.stats.sightings) { const [px, py] = at(s.x, s.y); ctx.beginPath(); ctx.arc(px, py, 2.6, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = PALETTE.bone;
  for (const item of state.pickups) {
    if (item.kind !== 'key' || !item.taken) continue;
    const [px, py] = at(item.x, item.y);
    ctx.save(); ctx.translate(px, py); ctx.rotate(Math.PI / 4); ctx.fillRect(-4, -4, 8, 8); ctx.restore();
  }
  ctx.strokeStyle = '#ff5a3c'; ctx.lineWidth = 3;
  for (const t of state.stats.touchAt) { const [px, py] = at(t.x, t.y); ctx.beginPath(); ctx.moveTo(px - 6, py - 6); ctx.lineTo(px + 6, py + 6); ctx.moveTo(px + 6, py - 6); ctx.lineTo(px - 6, py + 6); ctx.stroke(); }
  const door = state.plan.frontDoor;
  const [dx, dy] = at(door.x + door.w / 2, door.y);
  ctx.fillStyle = PALETTE.bone; ctx.fillRect(dx - 7, dy - 2, 14, 5);
  label(ctx, '◆ key  ● seen  ✕ touch', x + w - 12, y + 24, 'rgba(239,230,214,0.85)', 14.5, 'right', 600);
}

/** The pulse trace: beats per minute across the night, calm in the dark and racing near it. */
export function paintPulseGraph(ctx, state, x, y, w, h) {
  panel(ctx, x, y, w, h);
  const trace = state.stats.pulseTrace;
  const peak = trace.length ? Math.max(...trace) : 0;
  label(ctx, `PULSE · PEAK ${peak} BPM`, x + 12, y + 24, PALETTE.amberSoft, 17);
  label(ctx, 'BPM across the night', x + w - 12, y + 24, 'rgba(239,230,214,0.85)', 14.5, 'right', 600);
  const gx = x + 52, gy = y + 36, gw = w - 66, gh = h - 48;
  const lo = 50, hi = Math.max(150, peak + 10);
  const yOf = (v) => gy + gh - ((v - lo) / (hi - lo)) * gh;
  ctx.font = `600 14px monospace`;
  for (const v of [60, 100, 140]) {
    ctx.strokeStyle = 'rgba(244,167,60,0.2)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(gx, yOf(v)); ctx.lineTo(gx + gw, yOf(v)); ctx.stroke();
    label(ctx, String(v), gx - 8, yOf(v) + 5, 'rgba(239,230,214,0.7)', 14, 'right', 600);
  }
  if (trace.length < 2) return;
  const px = (i) => gx + (i / (trace.length - 1)) * gw;
  ctx.beginPath();
  trace.forEach((v, i) => { if (i === 0) ctx.moveTo(px(i), yOf(v)); else ctx.lineTo(px(i), yOf(v)); });
  ctx.lineTo(px(trace.length - 1), gy + gh); ctx.lineTo(px(0), gy + gh); ctx.closePath();
  const fill = ctx.createLinearGradient(0, gy, 0, gy + gh);
  fill.addColorStop(0, 'rgba(255,90,60,0.45)'); fill.addColorStop(1, 'rgba(244,167,60,0.05)');
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = PALETTE.amber; ctx.lineWidth = 2.4; ctx.lineJoin = 'round';
  ctx.beginPath();
  trace.forEach((v, i) => { if (i === 0) ctx.moveTo(px(i), yOf(v)); else ctx.lineTo(px(i), yOf(v)); });
  ctx.stroke();
  const at = trace.indexOf(peak);
  ctx.fillStyle = '#ff5a3c'; ctx.beginPath(); ctx.arc(px(at), yOf(peak), 5, 0, Math.PI * 2); ctx.fill();
}

/** The lessons list, two columns, at the foot of the panel. */
export function paintWhatItLearned(ctx, state, x, y, w, heading) {
  const lessons = lessonsLearnedSoFar(state);
  label(ctx, `${heading} · ${lessons.length} OF ${LESSONS.length}`, x, y, PALETTE.amberSoft, 18);
  lessons.forEach((lesson, i) => label(ctx, `${i + 1}. ${lesson.rule}`, x + (i % 2) * (w / 2), y + 32 + Math.floor(i / 2) * 30, PALETTE.amber, 20));
}

/** The whole record, laid out in a column of width w starting at (x, y). Returns the y it ended at. */
export function paintDebrief(ctx, state, x, y, w, stats, learnedHeading) {
  const colW = Math.floor((w - 14) / 2);
  const cellW = Math.floor(colW / 2) + 1;
  paintStatGrid(ctx, x, y, 2, cellW, 86, stats);
  paintForensicMap(ctx, state, x + colW + 14, y, w - colW - 14, 3 * 86 - 10);
  paintPulseGraph(ctx, state, x, y + 3 * 86 + 4, w, 150);
  paintWhatItLearned(ctx, state, x + 4, y + 3 * 86 + 4 + 150 + 36, w - 8, learnedHeading);
}
