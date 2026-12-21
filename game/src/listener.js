// The Listener: the second thing in the house. It is blind and does not care about light, so a lamp lures it nowhere
// and a shuttered lantern does not hide you from it. It wakes when the Guest learns to wake it (the third key) and
// then it goes only to sound: a walking step, or a loose board, which is loud even when you creep.

import { CELL, COLS, LISTENER } from './config.js';
import { standingSpotIn } from './house-plan.js';
import { floodStepsToward, nextStepDownhill } from './pathfinding.js';
import { tellThePlayer } from './narration.js';

export function createListener(plan) {
  return { x: plan.listenerStart.x, y: plan.listenerStart.y, awake: false, mode: 'asleep', goal: null, steps: null, goalCell: -1, stride: 0, linger: 0, recoil: 0, facing: 1, senseTimer: 0.4, heardAt: -99 };
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** One frame: wake it when the key count says so, hear things now and then, and walk to the last sound. */
export function updateListener(state, dt) {
  const l = state.listener;
  if (!l.awake) {
    if (state.keys >= LISTENER.wakesAtKeys) {
      l.awake = true;
      l.mode = 'drift';
      state.sounds.push('lesson');
      tellThePlayer(state, 'Something else in the house wakes. It has no eyes. It has ears.', 6, 3);
    }
    return;
  }
  l.senseTimer -= dt;
  if (l.senseTimer <= 0) {
    l.senseTimer = 0.2;
    if (l.mode === 'recoil') {
      l.recoil -= 0.2;
      if (l.recoil <= 0) { l.mode = 'drift'; l.goal = null; }
    } else hearWhatThereIsToHear(state, l);
  }
  walkToTheSound(state, l, dt);
  if (l.mode !== 'recoil' && state.player.mercy <= 0 && distance(l, state.player) < LISTENER.catchAt) { state.touched = true; state.touchedBy = 'listener'; }
}

function hearWhatThereIsToHear(state, l) {
  const noise = state.noise;
  if (noise && state.time - noise.at < 0.25) {
    const reach = noise.kind === 'creak' ? LISTENER.hearsCreakAt : LISTENER.hearsWalkingAt;
    if (distance(l, noise) < reach) {
      if (l.mode !== 'comes') {
        state.stats.listenerCalls += 1;
        tellThePlayer(state, noise.kind === 'creak' ? 'A board cried out. Something blind is coming for it.' : 'The Listener heard you walk. Stand still.', 4, 2);
      }
      l.mode = 'comes'; l.goal = { x: noise.x, y: noise.y }; l.linger = 3.2; l.heardAt = state.time;
      return;
    }
  }
  if (l.mode === 'comes') {
    if (distance(l, l.goal) < 30) { l.linger -= 0.2; if (l.linger <= 0) { l.mode = 'drift'; l.goal = null; } }
    return;
  }
  l.mode = 'drift';
  if (l.goal === null || distance(l, l.goal) < 30) {
    const room = state.plan.rooms[Math.floor(Math.random() * state.plan.rooms.length)];
    l.goal = standingSpotIn(state.plan, room, Math.random(), Math.random());
  }
}

function walkToTheSound(state, l, dt) {
  if (l.goal === null) return;
  const cell = Math.floor(l.goal.y / CELL) * COLS + Math.floor(l.goal.x / CELL);
  if (cell !== l.goalCell) { l.steps = floodStepsToward(state.plan, l.goal.x, l.goal.y); l.goalCell = cell; }
  const target = nextStepDownhill(state.plan, l.steps, l.x, l.y) ?? l.goal;
  const d = distance(target, l);
  if (d < 2) return;
  const speed = l.mode === 'comes' ? LISTENER.comesSpeed : l.mode === 'recoil' ? LISTENER.comesSpeed * 1.2 : LISTENER.driftSpeed;
  const step = Math.min(d, speed * dt);
  l.x += ((target.x - l.x) / d) * step;
  l.y += ((target.y - l.y) / d) * step;
  l.stride += step * 0.12;
  if (Math.abs(target.x - l.x) > 1) l.facing = target.x >= l.x ? 1 : -1;
}

/** After a touch it too withdraws, to the room farthest from you. */
export function listenerWithdraws(state) {
  const l = state.listener;
  if (!l.awake) return;
  let far = state.plan.rooms[0];
  let best = -1;
  for (const room of state.plan.rooms) {
    const spot = standingSpotIn(state.plan, room);
    const d = distance(spot, state.player);
    if (d > best) { best = d; far = room; }
  }
  l.mode = 'recoil'; l.recoil = 5; l.goal = standingSpotIn(state.plan, far);
}
