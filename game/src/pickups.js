// Things picked up by walking over them (keys, oil flasks, matches) and the front door with its three locks.

import { LANTERN, KEYS_NEEDED } from './config.js';
import { guestLearnsWhenAKeyIsTaken } from './guest-learning.js';
import { tellThePlayer } from './narration.js';

const TOUCH = 24;
const MOST_MATCHES = 5;

export function createPickups(plan) {
  const of = (kind, spots) => spots.map((s) => ({ kind, x: s.x, y: s.y, taken: false }));
  return [...of('key', plan.keySpots), ...of('oil', plan.oilSpots), ...of('match', plan.matchSpots)];
}

/** Takes whatever the player is standing on. A flask is left where it lies while the lantern is nearly full. */
export function collectWhatYouWalkOver(state) {
  const p = state.player;
  for (const item of state.pickups) {
    if (item.taken || Math.hypot(item.x - p.x, item.y - p.y) > TOUCH) continue;
    if (item.kind === 'key') {
      item.taken = true;
      state.keys += 1;
      state.sounds.push('key');
      guestLearnsWhenAKeyIsTaken(state);
    } else if (item.kind === 'oil' && state.lantern.oil < 0.9) {
      item.taken = true;
      state.lantern.oil = Math.min(1, state.lantern.oil + LANTERN.flaskRefill);
      state.stats.flasks += 1;
      state.sounds.push('pour');
      tellThePlayer(state, 'Lamp oil. You pour it in by feel.', 3);
    } else if (item.kind === 'match' && state.matches < MOST_MATCHES) {
      item.taken = true;
      state.matches += 1;
      state.sounds.push('key');
      tellThePlayer(state, 'A match. One lamp, one lure.', 3);
    }
  }
}

/** Standing at the front door: with three keys it opens and the night is over; with fewer, it says how many. */
export function tryTheFrontDoor(state) {
  const door = state.plan.frontDoor;
  const p = state.player;
  const near = Math.abs(p.x - (door.x + door.w / 2)) < 46 && door.y - p.y < 34;
  if (!near) { state.doorTold = false; return false; }
  if (state.keys >= KEYS_NEEDED) return true;
  if (!state.doorTold) {
    state.doorTold = true;
    tellThePlayer(state, `Four locks on the front door. You hold ${state.keys} of the keys.`, 4);
  }
  return false;
}
