// Room lamps: the choice the scarce matches buy. A struck lamp lights a whole room for a while and, because the
// Guest comes to light, it is also a lure: strike one to pull it away from where you need to go.

import { ROOM_LAMP } from './config.js';
import { shapeOfLightFrom } from './sightlines.js';
import { tellThePlayer } from './narration.js';

export function createRoomLamps(plan) {
  return plan.lampSpots.map((spot) => ({ x: spot.x, y: spot.y, lit: false, burn: 0, shape: null }));
}

/** The unlit or lit lamp within arm's reach of the player, or null. */
export function lampWithinReach(state) {
  let best = null;
  let bestDistance = ROOM_LAMP.reach;
  for (const lamp of state.lamps) {
    const d = Math.hypot(lamp.x - state.player.x, lamp.y - state.player.y);
    if (d < bestDistance) { best = lamp; bestDistance = d; }
  }
  return best;
}

/** Lights a lamp as a lure. Its light shape is cast once, since a lamp does not move. */
export function lightLampAsLure(state, lamp) {
  lamp.lit = true;
  lamp.burn = ROOM_LAMP.burnSeconds;
  lamp.shape = shapeOfLightFrom(state.plan, lamp.x, lamp.y, 0, Math.PI * 2, ROOM_LAMP.radius, 220);
}

/** E beside a lamp: spend a match to light it, or pinch a burning one out to save the lure for later. */
export function strikeMatchOnLamp(state, input) {
  if (!input.wasPressed('KeyE')) return;
  const lamp = lampWithinReach(state);
  if (!lamp) return;
  if (lamp.lit) {
    snuffLamp(state, lamp);
    tellThePlayer(state, 'You pinch the lamp out.', 2.5);
  } else if (state.matches <= 0) {
    tellThePlayer(state, 'No matches. The lamp stays cold.', 3);
  } else {
    state.matches -= 1;
    state.stats.lampsStruck += 1;
    lightLampAsLure(state, lamp);
    state.sounds.push('match');
    tellThePlayer(state, 'The lamp takes. It will come to this. Be somewhere else.', 4);
  }
}

export function snuffLamp(state, lamp) {
  lamp.lit = false;
  lamp.burn = 0;
  state.sounds.push('snuff');
}

/** Lamps burn down on their own; the last seconds gutter. */
export function burnRoomLampsDown(state, dt) {
  for (const lamp of state.lamps) {
    if (!lamp.lit) continue;
    lamp.burn -= dt;
    if (lamp.burn <= 0) snuffLamp(state, lamp);
  }
}

/** The nearest burning lamp to a point within `reach`, with its distance: what the Guest feels through the walls. */
export function nearestBurningLamp(state, x, y, reach) {
  let best = null;
  let bestDistance = reach;
  for (const lamp of state.lamps) {
    if (!lamp.lit) continue;
    const d = Math.hypot(lamp.x - x, lamp.y - y);
    if (d < bestDistance) { best = lamp; bestDistance = d; }
  }
  return best ? { lamp: best, distance: bestDistance } : null;
}
