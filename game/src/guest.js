// The Guest: the one thing in the dark. It never runs a script. Five times a second it asks what draws it (a lamp,
// your open lantern, a footstep it heard, the place it last saw light) and walks there through the doorways.

import { CELL, COLS, GUEST, ROOM_LAMP } from './config.js';
import { standingSpotIn } from './house-plan.js';
import { hasClearSightline } from './sightlines.js';
import { floodStepsToward, nextStepDownhill } from './pathfinding.js';
import { lanternIsShining } from './lantern.js';
import { nearestBurningLamp, snuffLamp } from './room-lamps.js';
import { guestHearsFootsteps, guestSnuffsLamps, guestWaitsAtTheDoor } from './guest-learning.js';
import { tellThePlayer } from './narration.js';
import { flashRevealsBetween } from './storm.js';

const SENSE_EVERY = 0.2;

export function createGuest(plan) {
  return { x: plan.guestStart.x, y: plan.guestStart.y, facing: 0, mode: 'drift', goal: null, steps: null, goalCell: -1, senseTimer: 0.5, linger: 0, atLamp: 0, lastSeen: null, recoil: 0, stride: 0 };
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const reachedGoal = (g) => g.goal !== null && distance(g, g.goal) < 26;

/** Whether you can make the Guest out at all: it is near enough and nothing solid stands between you. */
export function youCanMakeOutTheGuest(state) {
  const g = state.guest;
  const p = state.player;
  return (Math.hypot(g.x - p.x, g.y - p.y) < 560 && hasClearSightline(state.plan, p.x, p.y, g.x, g.y)) || flashRevealsBetween(state, g, p);
}

/** One frame of the Guest: sense now and then, walk every frame, and report a touch. */
export function updateGuest(state, dt) {
  const g = state.guest;
  g.senseTimer -= dt;
  if (g.senseTimer <= 0) {
    g.senseTimer = SENSE_EVERY;
    decideWhatDrawsIt(state);
  }
  walkTowardWhatDrawsIt(state, dt);
  if (g.mode !== 'recoil' && state.player.mercy <= 0 && distance(g, state.player) < GUEST.catchAt) { state.touched = true; state.touchedBy = 'guest'; }
}

/** Whether the Guest can see the player: an open lantern from far along a sightline, a shuttered one only by touch. */
export function guestSeesYourLight(state) {
  const g = state.guest;
  const d = distance(g, state.player);
  if (flashRevealsBetween(state, g, state.player)) return true; // lightning lights you up, shuttered or not
  if (!lanternIsShining(state)) return d < GUEST.bumpsIntoYouAt;
  return d < 150 || (d < GUEST.seesLanternAt && hasClearSightline(state.plan, g.x, g.y, state.player.x, state.player.y));
}

/** The priority list that is the whole of its mind: brightest light first, then sound, then memory, then drifting. */
function decideWhatDrawsIt(state) {
  const g = state.guest;
  const p = state.player;
  if (g.mode === 'recoil') {
    g.recoil -= SENSE_EVERY;
    if (g.recoil > 0) return;
    g.mode = 'drift';
    g.goal = null;
  }
  const dPlayer = distance(g, p);
  const lure = nearestBurningLamp(state, g.x, g.y, GUEST.feelsLampAt);
  const lampWins = lure !== null && dPlayer > 80 && lure.distance * 0.6 < dPlayer;
  if (guestSeesYourLight(state) && !lampWins) {
    if (g.mode !== 'hunt') {
      state.stats.timesHunted += 1;
      state.jolt = 1;
      state.sounds.push('seen');
      tellThePlayer(state, 'It has seen your light. Shutter it, or give it a brighter one.', 4, 2);
    }
    g.mode = 'hunt';
    g.goal = { x: p.x, y: p.y };
    g.lastSeen = { x: p.x, y: p.y };
    return;
  }
  if (lure !== null) {
    g.mode = 'drawn';
    g.goal = { x: lure.lamp.x, y: lure.lamp.y };
    if (lure.distance < ROOM_LAMP.reach) {
      if (g.atLamp === 0 && !lanternIsShining(state)) tellThePlayer(state, 'It is at the lamp, turning its face to the flame. It has not seen you.', 5);
      g.atLamp += SENSE_EVERY;
      if (guestSnuffsLamps(state) && g.atLamp > ROOM_LAMP.snuffAfter) {
        snuffLamp(state, lure.lamp);
        g.atLamp = 0;
        tellThePlayer(state, 'A lamp goes out. It has learned to do that.', 3);
      }
    }
    return;
  }
  g.atLamp = 0;
  if (g.mode === 'hunt') {
    g.mode = 'search';
    g.goal = g.lastSeen;
    g.linger = GUEST.lingerSeconds;
    tellThePlayer(state, 'It lost the light. It goes to where the light was.', 4);
    return;
  }
  const noise = state.noise;
  if ((guestHearsFootsteps(state) || noise?.kind === 'creak') && noise && state.time - noise.at < 0.25 && distance(g, noise) < (noise.kind === 'creak' ? 520 : noise.radius)) {
    if (g.mode !== 'listen') tellThePlayer(state, 'It heard that. Stand still.', 3);
    g.mode = 'listen';
    g.goal = { x: noise.x, y: noise.y };
    g.linger = GUEST.lingerSeconds;
    return;
  }
  if (g.mode === 'search' || g.mode === 'listen') {
    if (reachedGoal(g)) {
      g.linger -= SENSE_EVERY;
      if (g.linger <= 0) { g.mode = 'drift'; g.goal = null; }
    }
    return;
  }
  g.mode = 'drift';
  if (g.goal === null || reachedGoal(g)) g.goal = pickSomewhereToDrift(state);
}

/** Drifting is room to room; once it waits at the door, most of its drifting circles the front door. */
function pickSomewhereToDrift(state) {
  const rooms = state.plan.rooms;
  let room = rooms[Math.floor(Math.random() * rooms.length)];
  if (guestWaitsAtTheDoor(state) && Math.random() < 0.7) room = rooms.find((r) => r.id === 'vestibule');
  return standingSpotIn(state.plan, room, Math.random(), Math.random());
}

function walkTowardWhatDrawsIt(state, dt) {
  const g = state.guest;
  if (g.goal === null) return;
  const cell = Math.floor(g.goal.y / CELL) * COLS + Math.floor(g.goal.x / CELL);
  if (cell !== g.goalCell) {
    g.steps = floodStepsToward(state.plan, g.goal.x, g.goal.y);
    g.goalCell = cell;
  }
  const target = nextStepDownhill(state.plan, g.steps, g.x, g.y) ?? g.goal;
  const d = Math.hypot(target.x - g.x, target.y - g.y);
  if (d < 2) return;
  const lessons = Math.min(3, state.keys);
  const base = g.mode === 'hunt' ? GUEST.huntSpeed : g.mode === 'drift' ? GUEST.driftSpeed : GUEST.drawnSpeed;
  const speed = (base + lessons * GUEST.speedPerLesson) * (g.mode === 'recoil' ? 1.6 : 1);
  const step = Math.min(d, speed * dt);
  g.x += ((target.x - g.x) / d) * step;
  g.y += ((target.y - g.y) / d) * step;
  g.stride += step * 0.09;
  let turn = Math.atan2(target.y - g.y, target.x - g.x) - g.facing;
  while (turn > Math.PI) turn -= Math.PI * 2;
  while (turn < -Math.PI) turn += Math.PI * 2;
  g.facing += turn * Math.min(1, dt * 5);
}

/** After a touch it does not stay: it withdraws to the far side of the house and is harmless for a few seconds. */
export function guestWithdrawsAfterTouch(state) {
  const g = state.guest;
  let farthest = state.plan.rooms[0];
  let farthestDistance = -1;
  for (const room of state.plan.rooms) {
    const spot = standingSpotIn(state.plan, room);
    const d = distance(spot, state.player);
    if (d > farthestDistance) { farthest = room; farthestDistance = d; }
  }
  g.mode = 'recoil';
  g.recoil = GUEST.recoilSeconds;
  g.goal = standingSpotIn(state.plan, farthest);
}
