// The lantern: the only light you carry and the scarce thing the game is about. Open, it burns oil and can be seen
// from across the house. Shuttered, it burns nothing, shows you almost nothing, and hides you.

import { LANTERN } from './config.js';
import { shapeOfLightFrom } from './sightlines.js';
import { tellThePlayer } from './narration.js';

export function createLantern() {
  return { oil: 1, open: true, flicker: 1, wasDry: false };
}

/** True while the lantern is open and has oil: the state the Guest can see. */
export function lanternIsShining(state) {
  return state.lantern.open && state.lantern.oil > 0;
}

/** SPACE opens or closes the shutter; an open lantern burns its oil down. */
export function burnOilWhileShutterIsOpen(state, input, dt) {
  const lantern = state.lantern;
  if (input.wasPressed('Space')) {
    lantern.open = !lantern.open;
    state.sounds.push('shutter');
    tellThePlayer(state, lantern.open ? 'Shutter open. Anything in the house can see this.' : 'Shutter closed. You are dark, and nearly blind.', 3);
  }
  if (lantern.open && lantern.oil > 0) lantern.oil = Math.max(0, lantern.oil - dt / LANTERN.burnSeconds);
  else state.stats.shuttered += dt;
  if (lantern.oil <= 0 && !lantern.wasDry) {
    lantern.wasDry = true;
    tellThePlayer(state, 'The lantern is dry. Find a flask by feel, or strike a lamp.', 6, 2);
  }
  if (lantern.oil > 0) lantern.wasDry = false;
  const low = lantern.oil < 0.15 ? 0.25 : 0.05;
  lantern.flicker = 1 - low * (0.5 + 0.5 * Math.sin(state.time * 23) * Math.sin(state.time * 7.3));
}

/** The beam (a cone with shadows) and the small glow around your feet, as light shapes in world space. */
export function lanternLightShapes(state) {
  const { plan, player, lantern } = state;
  const shining = lanternIsShining(state);
  const spillReach = (shining ? LANTERN.spill : LANTERN.shutteredSpill) * lantern.flicker;
  const spill = shapeOfLightFrom(plan, player.x, player.y, 0, Math.PI * 2, spillReach, 48);
  if (!shining) return { beam: null, spill, spillReach, beamReach: 0 };
  const beamReach = LANTERN.range * lantern.flicker * (0.55 + 0.45 * Math.min(1, lantern.oil / 0.15));
  const beam = shapeOfLightFrom(plan, player.x, player.y, player.aim - LANTERN.halfAngle, player.aim + LANTERN.halfAngle, beamReach, 120);
  return { beam, spill, spillReach, beamReach };
}
