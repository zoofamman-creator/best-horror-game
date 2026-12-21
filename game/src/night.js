// The rules of one night: what a new night starts with, what happens each frame, what a touch costs, and how the
// night ends (the lamp goes out, or you are out before dawn).

import { LANTERN, ZOOM, CELL } from './config.js';
import { roomAt } from './house-plan.js';
import { createPlayer, walkCreepAndMakeNoise, followPlayerWithCamera } from './player.js';
import { createLantern, burnOilWhileShutterIsOpen } from './lantern.js';
import { createRoomLamps, strikeMatchOnLamp, burnRoomLampsDown } from './room-lamps.js';
import { createPickups, collectWhatYouWalkOver, tryTheFrontDoor } from './pickups.js';
import { createGuest, updateGuest, guestWithdrawsAfterTouch, youCanMakeOutTheGuest } from './guest.js';
import { planRouteOutOfItsSight } from './safe-route.js';
import { createListener, updateListener, listenerWithdraws } from './listener.js';
import { tellThePlayer } from './narration.js';
import { createStorm, advanceStorm } from './storm.js';
import { createWidow, updateWidow, widowAnswersStrike, widowWithdraws } from './widow.js';
import { createGrins, updateGrins } from './grin.js';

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
    listener: createListener(plan),
    touchedBy: 'guest',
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
    stats: { seconds: 0, lampsStruck: 0, timesHunted: 0, flasks: 0, shuttered: 0, listenerCalls: 0, creaks: 0, touches: 0, path: [], pulseTrace: [], sightings: [], touchAt: [], nextSample: 0 },
    route: null,
    routeAge: 1,
    guestLastSeen: null,
    storm: createStorm(),
    widow: createWidow(),
    grins: createGrins(plan, CELL),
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
  advanceStorm(state, dt);
  if (state.storm.fresh) { state.storm.fresh = false; widowAnswersStrike(state); }
  updateGuest(state, dt);
  updateListener(state, dt);
  updateWidow(state, dt);
  updateGrins(state, dt);
  recordTheNight(state, dt);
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

const WHO_TOUCHED = { listener: 'The Listener', widow: 'The Widow', grin: 'The Ceiling Grin' };

/** A touch takes one pulse and some oil, and the Guest withdraws with it. The third touch ends the night. */
function theGuestTouchesYou(state) {
  const p = state.player;
  p.pulse -= 1;
  p.mercy = 2.6;
  state.jolt = 1.5;
  state.sounds.push('touch');
  state.stats.touches += 1;
  state.stats.touchAt.push({ x: p.x, y: p.y, by: state.touchedBy });
  state.lantern.oil = Math.max(0, state.lantern.oil - 0.06);
  if (p.pulse <= 0) {
    state.mode = 'dead';
    state.lantern.open = false;
    return;
  }
  guestWithdrawsAfterTouch(state);
  listenerWithdraws(state);
  widowWithdraws(state);
  const where = roomAt(state.plan, p.x, p.y);
  tellThePlayer(state, `${WHO_TOUCHED[state.touchedBy] ?? 'It'} touched you${where ? ' in ' + where.name.toLowerCase() : ''}. It took something and withdrew. Pulse ${p.pulse} of 3.`, 5, 3);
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
  if (state.mode === 'escaped') { // the view slides so the open door sits in the clear left third of the screen
    const want = Math.max(0, state.plan.frontDoor.x + state.plan.frontDoor.w / 2 - 225 / ZOOM);
    state.camera.x += (want - state.camera.x) * Math.min(1, dt * 2.5);
  }
  state.jolt = Math.max(0, state.jolt - dt * 1.5);
}

/**
 * Keeps the record the end screens draw: where you walked, a pulse reading twice a second (calm shuttered in the
 * dark, racing when something is close or has seen you) and where the Guest was seen.
 */
function recordTheNight(state, dt) {
  const st = state.stats;
  if (state.time < st.nextSample) return;
  st.nextSample = state.time + 0.5;
  const { player, guest, listener } = state;
  const near = Math.min(Math.hypot(guest.x - player.x, guest.y - player.y), listener.awake ? Math.hypot(listener.x - player.x, listener.y - player.y) : 9999);
  const fear = Math.max(0, 1 - near / 420) * 60 + (guest.mode === 'hunt' ? 18 : 0) + (state.jolt > 0.3 ? 14 : 0) + (player.creeping ? -6 : player.moving ? 6 : 0);
  st.pulseTrace.push(Math.round(66 + fear + Math.sin(state.time * 2.1) * 2));
  if (st.pulseTrace.length > 600) st.pulseTrace.shift();
  st.path.push({ x: Math.round(player.x), y: Math.round(player.y) });
  if (st.path.length > 900) st.path.shift();
  if (guest.mode === 'hunt' && Math.hypot(guest.x - player.x, guest.y - player.y) < 560) st.sightings.push({ x: Math.round(guest.x), y: Math.round(guest.y) });
  if (st.sightings.length > 60) st.sightings.shift();
}
