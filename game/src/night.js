// The rules of one night: what a new night starts with, what happens each frame, what a touch costs, and how the
// night ends (the lamp goes out, or you are out before dawn).

import { LANTERN } from './config.js';
import { roomAt } from './house-plan.js';
import { createPlayer, walkCreepAndMakeNoise, followPlayerWithCamera } from './player.js';
import { createLantern, burnOilWhileShutterIsOpen } from './lantern.js';
import { createRoomLamps, strikeMatchOnLamp, burnRoomLampsDown } from './room-lamps.js';
import { createPickups, collectWhatYouWalkOver, tryTheFrontDoor } from './pickups.js';
import { createGuest, updateGuest, guestWithdrawsAfterTouch, youCanMakeOutTheGuest } from './guest.js';
import { planRouteOutOfItsSight } from './safe-route.js';
import { tellThePlayer } from './narration.js';

/** Everything a night holds, fresh: full lantern, two matches, three pulses, no keys, the Guest in the nursery. */
export function beginNewNight(plan) {
  const state = {
    plan,
    mode: 'title',
    time: 0,
    camera: { x: 0, y: 0 },
    player: createPlayer(plan),
    lantern: createLantern(),
    lamps: createRoomLamps(plan),
    pickups: createPickups(plan),
    guest: createGuest(plan),
    matches: LANTERN.startMatches,
    keys: 0,
    noise: null,
    sounds: [],
    subtitle: null,
    touched: false,
    doorTold: false,
    lessonLearnedAt: -99,
    jolt: 0,
    dawn: 0,
    stats: { seconds: 0, lampsStruck: 0, timesHunted: 0, flasks: 0, shuttered: 0 },
    route: null,
    routeAge: 1,
    guestLastSeen: null,
  };
  followPlayerWithCamera(state);
  return state;
}

export function stepIntoTheHouse(state) {
  state.mode = 'play';
  tellThePlayer(state, 'The door locked behind you. Three locks. The keys are in the house.', 6);
}

/** One frame of play, in the order things depend on each other. */
export function advanceNight(state, input, dt) {
  state.time += dt;
  state.stats.seconds += dt;
  walkCreepAndMakeNoise(state, input, dt);
  followPlayerWithCamera(state);
  burnOilWhileShutterIsOpen(state, input, dt);
  strikeMatchOnLamp(state, input);
  burnRoomLampsDown(state, dt);
  collectWhatYouWalkOver(state);
  updateGuest(state, dt);
  if (youCanMakeOutTheGuest(state)) state.guestLastSeen = { x: state.guest.x, y: state.guest.y };
  state.routeAge += dt;
  if (state.routeAge > 0.4) {
    state.routeAge = 0;
    state.route = planRouteOutOfItsSight(state);
  }
  if (state.touched) {
    state.touched = false;
    theGuestTouchesYou(state);
  }
  if (state.mode === 'play' && tryTheFrontDoor(state)) escapeIntoTheDawn(state);
  state.jolt = Math.max(0, state.jolt - dt * 1.5);
}

/** A touch takes one pulse and some oil, and the Guest withdraws with it. The third touch ends the night. */
function theGuestTouchesYou(state) {
  const p = state.player;
  p.pulse -= 1;
  p.mercy = 2.6;
  state.jolt = 1.5;
  state.sounds.push('touch');
  state.lantern.oil = Math.max(0, state.lantern.oil - 0.06);
  if (p.pulse <= 0) {
    state.mode = 'dead';
    state.lantern.open = false;
    return;
  }
  guestWithdrawsAfterTouch(state);
  const where = roomAt(state.plan, p.x, p.y);
  tellThePlayer(state, `It touched you${where ? ' in ' + where.name.toLowerCase() : ''}. It took something and withdrew. Pulse ${p.pulse} of 3.`, 5, 3);
}

function escapeIntoTheDawn(state) {
  state.mode = 'escaped';
  state.dawn = 1;
  state.sounds.push('door');
  guestWithdrawsAfterTouch(state);
}

/** After the night has ended the house keeps flickering behind the end screen, but nothing in it moves. */
export function lingerAfterTheEnd(state, dt) {
  state.time += dt;
  state.jolt = Math.max(0, state.jolt - dt * 1.5);
}
