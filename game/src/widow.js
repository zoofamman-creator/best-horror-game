// The Widow: the third stalker. It is only ever seen in lightning. Each strike shows it where it stands, and if it is
// close and your beam is not on it, it lunges. Between strikes it walks toward you in the dark, but it will not move
// while your open lantern is held on it: the only way to hold it is to look, and looking shows you to the Guest.

import { CELL, COLS, LANTERN } from './config.js';
import { standingSpotIn } from './house-plan.js';
import { hasClearSightline } from './sightlines.js';
import { floodStepsToward, nextStepDownhill } from './pathfinding.js';
import { lanternIsShining } from './lantern.js';
import { tellThePlayer } from './narration.js';
import { flashRevealsBetween } from './storm.js';

export const WIDOW = { creepSpeed: 34, shutteredSpeed: 52, lungeReach: 250, catchAt: 22, recoilSeconds: 8, lungeSeconds: 0.9 };

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createWidow() {
  return { x: -500, y: -500, awake: false, mode: 'asleep', stride: 0, facing: 1, timer: 0, goalCell: -1, steps: null, lungeFrom: null };
}

/** Whether your open lantern is held on it: inside the cone, in range, nothing solid between. */
export function beamHoldsThe(state, thing) {
  const p = state.player;
  if (!lanternIsShining(state) || distance(p, thing) > LANTERN.range) return false;
  let off = Math.atan2(thing.y - p.y, thing.x - p.x) - p.aim;
  while (off > Math.PI) off -= Math.PI * 2;
  while (off < -Math.PI) off += Math.PI * 2;
  return Math.abs(off) < LANTERN.halfAngle && hasClearSightline(state.plan, p.x, p.y, thing.x, thing.y);
}

/** You can see it in a flash that reaches it, or in the beam. */
export function youCanMakeOutTheWidow(state) {
  const w = state.widow;
  return w.awake && (flashRevealsBetween(state, w, state.player) || beamHoldsThe(state, w));
}

function farthestRoomSpot(state) {
  let best = null; let bestD = -1;
  for (const room of state.plan.rooms) {
    const spot = standingSpotIn(state.plan, room);
    const d = distance(spot, state.player);
    if (d > bestD) { best = spot; bestD = d; }
  }
  return best;
}

/** Every strike: the first one calls it into the house at a distance; later ones show it, and may let it lunge. */
export function widowAnswersStrike(state) {
  const w = state.widow;
  const p = state.player;
  state.sounds.push('shriek');
  if (!w.awake) {
    const rooms = [...state.plan.rooms].sort(() => Math.random() - 0.5);
    let spot = null;
    for (const room of rooms) {
      const s = standingSpotIn(state.plan, room, Math.random(), Math.random());
      const d = distance(s, p);
      if (d > 280 && d < 560) { spot = s; if (hasClearSightline(state.plan, p.x, p.y, s.x, s.y)) break; }
    }
    spot ??= farthestRoomSpot(state);
    Object.assign(w, { x: spot.x, y: spot.y, awake: true, mode: 'creep' });
    tellThePlayer(state, 'A pale shape stood in the flash. It was not there before. The Widow.', 6, 3);
    return;
  }
  if (w.mode === 'recoil' || w.mode === 'lunge') return;
  if (distance(w, p) < WIDOW.lungeReach && !beamHoldsThe(state, w)) {
    const d = Math.max(1, distance(w, p));
    w.lungeFrom = { x: w.x, y: w.y };
    w.x = p.x + ((w.x - p.x) / d) * 34; w.y = p.y + ((w.y - p.y) / d) * 34;
    w.facing = p.x >= w.x ? 1 : -1;
    w.mode = 'lunge'; w.timer = WIDOW.lungeSeconds;
    if (p.mercy <= 0) { state.touched = true; state.touchedBy = 'widow'; }
  } else tellThePlayer(state, 'The Widow, in the flash. Every flash it is nearer.', 4, 2);
}

/** After it touches you it is gone from the room for a while. */
export function widowWithdraws(state) {
  const w = state.widow;
  if (!w.awake) return;
  const far = farthestRoomSpot(state);
  Object.assign(w, { x: far.x, y: far.y, mode: 'recoil', timer: WIDOW.recoilSeconds, goalCell: -1 });
}

export function updateWidow(state, dt) {
  const w = state.widow;
  if (!w.awake) return;
  if (w.mode === 'lunge') { w.timer -= dt; if (w.timer <= 0 && state.mode === 'play') widowWithdraws(state); return; }
  if (w.mode === 'recoil') { w.timer -= dt; if (w.timer <= 0) w.mode = 'creep'; return; }
  w.mode = beamHoldsThe(state, w) ? 'held' : 'creep';
  if (w.mode === 'held') return;
  const p = state.player;
  const cell = Math.floor(p.y / CELL) * COLS + Math.floor(p.x / CELL);
  if (cell !== w.goalCell) { w.steps = floodStepsToward(state.plan, p.x, p.y); w.goalCell = cell; }
  const target = nextStepDownhill(state.plan, w.steps, w.x, w.y) ?? p;
  const d = distance(target, w);
  if (d >= 2) {
    const step = Math.min(d, (lanternIsShining(state) ? WIDOW.creepSpeed : WIDOW.shutteredSpeed) * dt);
    w.x += ((target.x - w.x) / d) * step; w.y += ((target.y - w.y) / d) * step; w.stride += step * 0.08;
    if (Math.abs(target.x - w.x) > 1) w.facing = target.x >= w.x ? 1 : -1;
  }
  if (state.player.mercy <= 0 && distance(w, p) < WIDOW.catchAt) { state.touched = true; state.touchedBy = 'widow'; }
}
