// Screenshot scenes. `index.html?shot=<name>` freezes the real game in a chosen moment so the same picture can be
// taken again: the state below is set by hand, but every pixel is drawn by the game's own renderer, tags and HUD.

import { CELL, ZOOM } from './config.js';
import { followPlayerWithCamera } from './player.js';
import { lightLampAsLure } from './room-lamps.js';
import { tellThePlayer } from './narration.js';
import { planRouteOutOfItsSight } from './safe-route.js';
import { createListener } from './listener.js';
import { strikeLightning } from './storm.js';

const at = (thing, cx, cy) => { thing.x = cx * CELL; thing.y = cy * CELL; };
const takeKeys = (state, count) => { state.keys = count; state.pickups.filter((p) => p.kind === 'key').slice(0, count).forEach((p) => { p.taken = true; }); };

/**
 * The record a staged night would have left. The walked path is real routing (the game's own route planner, key to
 * key, then to the door); the pulse trace is a calm baseline with the spikes a night like this would have, laid at
 * the moments `scares` gives (seconds into the night, extra BPM).
 */
function leaveARecord(state, { keys, toTheDoor, seconds, scares, touches }) {
  const keysBefore = state.pickups.filter((p) => p.kind === 'key');
  keysBefore.forEach((k) => { k.taken = false; });
  state.keys = 0;
  const saved = { x: state.player.x, y: state.player.y, g: { x: state.guest.x, y: state.guest.y } };
  const path = [];
  state.player.x = state.plan.playerStart.x; state.player.y = state.plan.playerStart.y;
  const legs = [...keysBefore.slice(0, keys), ...(toTheDoor ? [null] : [])];
  const startAt = { x: state.player.x, y: state.player.y };
  path.push(startAt);
  for (const leg of legs) {
    state.guest.x = 17 * CELL; state.guest.y = 13.5 * CELL;
    const route = planRouteOutOfItsSight(state);
    const points = route.points;
    for (let k = 1; k < points.length; k++) {
      const a = points[k - 1]; const b = points[k];
      const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 36));
      for (let n = 1; n <= steps; n++) path.push({ x: Math.round(a.x + ((b.x - a.x) * n) / steps), y: Math.round(a.y + ((b.y - a.y) * n) / steps) });
    }
    if (leg) { leg.taken = true; state.keys += 1; state.player.x = leg.x; state.player.y = leg.y; }
  }
  state.player.x = saved.x; state.player.y = saved.y; state.guest.x = saved.g.x; state.guest.y = saved.g.y;
  const samples = Math.round(seconds * 2);
  const pulse = [];
  for (let i = 0; i < samples; i++) {
    const t = i / 2;
    let bpm = 68 + 5 * Math.sin(t * 0.21) + 3 * Math.sin(t * 1.3);
    for (const [at, extra] of scares) bpm += extra * Math.exp(-(((t - at) / 9) ** 2));
    pulse.push(Math.round(bpm));
  }
  // take the path down to at most 900 points, keeping its shape
  const stride = Math.max(1, Math.ceil(path.length / 900));
  state.stats.path = path.filter((_, i) => i % stride === 0);
  state.stats.pulseTrace = pulse;
  state.stats.touchAt = touches;
  state.stats.sightings = scares.filter(([, extra]) => extra > 25).map(([at]) => { const p = state.stats.path[Math.min(state.stats.path.length - 1, Math.floor((at / seconds) * state.stats.path.length))]; return { x: p.x + 70, y: p.y - 40 }; });
  state.keys = keys;
  keysBefore.forEach((k, n) => { k.taken = n < keys; });
}

const SCENES = {
  /** The cover: the Guest, arms out, red-eyed in the parlour, caught at the edge of your beam while it hunts your light. */
  seen(state) {
    state.mode = 'play';
    takeKeys(state, 1);
    state.lantern.oil = 0.58;
    at(state.player, 23.4, 22.4);
    state.player.aim = 3.72;
    state.player.moving = true;
    state.player.stride = 1.2;
    at(state.guest, 17.3, 23.5);
    state.guest.mode = 'hunt';
    state.guest.stride = 0.9;
    state.stats = { ...state.stats, seconds: 151, lampsStruck: 1, timesHunted: 2, flasks: 1, shuttered: 64 };
    tellThePlayer(state, 'It has seen your light. Shutter it, or give it a brighter one.', 9);
  },
  /** The lure: a struck lamp holds the Guest while the Listener drifts blind; you stand shuttered, deciding when to slip past. */
  lure(state) {
    state.mode = 'play';
    takeKeys(state, 3);
    state.matches = 1;
    state.lantern.oil = 0.34;
    state.lantern.open = false;
    state.player.pulse = 2;
    at(state.player, 27.6, 20.6);
    state.player.aim = 3.3;
    lightLampAsLure(state, state.lamps[6]);
    state.lamps[6].burn = 17;
    at(state.guest, 21.2, 22.6);
    state.guest.mode = 'drawn';
    state.guest.goal = { x: state.lamps[6].x, y: state.lamps[6].y };
    state.guest.atLamp = 1;
    state.listener.awake = true;
    state.listener.mode = 'drift';
    state.listener.facing = 1;
    state.listener.stride = 2;
    at(state.listener, 23.6, 22.2);
    state.widow.awake = true; state.widow.mode = 'creep'; at(state.widow, 30.3, 21.6); state.widow.facing = -1; // seen only in the flash
    state.listener.heardAt = state.time - 1;
    state.stats = { ...state.stats, seconds: 318, lampsStruck: 3, timesHunted: 4, flasks: 2, shuttered: 171, creaks: 2 };
    tellThePlayer(state, 'It is at the lamp, turning its face to the flame. It has not seen you.', 9);
  },
  /** Death: third touch, in the long hall, with three of the four keys. */
  death(state) {
    state.mode = 'dead';
    state.touchedBy = 'widow';
    takeKeys(state, 3);
    state.matches = 0;
    state.lantern.oil = 0.07;
    state.lantern.open = false;
    state.player.pulse = 0;
    at(state.player, 6.3, 13.3);
    at(state.guest, 7.0, 13.75);
    state.stats = { ...state.stats, seconds: 427, lampsStruck: 4, timesHunted: 7, flasks: 2, shuttered: 203, creaks: 3, listenerCalls: 3, touches: 3 };
    leaveARecord(state, { keys: 3, toTheDoor: false, seconds: 427, scares: [[60, 30], [118, 55], [190, 30], [255, 62], [331, 40], [398, 72]], touches: [{ x: 14.2 * CELL, y: 24 * CELL, by: 'guest' }, { x: 33 * CELL, y: 6 * CELL, by: 'listener' }, { x: 6.3 * CELL, y: 13.3 * CELL, by: 'guest' }] });
  },
  /** Escape: four keys, the front door open on daylight, and the Guest stopped where the daylight ends. */
  escape(state) {
    state.mode = 'escaped';
    takeKeys(state, 4);
    state.matches = 1;
    state.lantern.oil = 0.23;
    state.lantern.open = false;
    state.player.pulse = 2;
    state.dawn = 1;
    at(state.player, 33, 26.2);
    state.player.aim = Math.PI / 2;
    at(state.guest, 32.4, 20.1);
    state.guest.mode = 'recoil';
    state.listener.awake = true;
    at(state.listener, 38.5, 21);
    state.stats = { ...state.stats, seconds: 562, lampsStruck: 5, timesHunted: 6, flasks: 3, shuttered: 305, creaks: 2 };
    leaveARecord(state, { keys: 4, toTheDoor: true, seconds: 562, scares: [[70, 32], [150, 48], [231, 35], [310, 60], [402, 28], [488, 66], [545, 40]], touches: [{ x: 22 * CELL, y: 7 * CELL, by: 'guest' }] });
  },
};

/** Where each staged strike's bolt falls on the screen, clear of the text each scene writes there (seed fixes its shape). */
const BOLTS = { seen: [560, 4107], lure: [520, 2216], death: [300, 9051], escape: [438, 1337] };

/** Sets up the named scene on a fresh night. With `bolt` a strike is frozen at its second peak. Returns false for an unknown name. */
export function stageSceneForScreenshot(state, name, bolt = false) {
  const scene = SCENES[name];
  if (!scene) return false;
  state.time = 12.4;
  scene(state);
  if (name === 'escape') state.camera.x = 0;
  if (state.subtitle) state.subtitle.since -= 1; // already faded in
  followPlayerWithCamera(state);
  if (name === 'lure') state.camera.x -= 330 / ZOOM; // you stand right of centre, the lamp and what it holds clear of the journal
  if (name === 'escape') state.camera.x = Math.max(0, state.plan.frontDoor.x + state.plan.frontDoor.w / 2 - 225 / ZOOM); // the open door sits in the clear left third
  state.route = planRouteOutOfItsSight(state);
  if (bolt) {
    state.time += 0.25; // the second peak of the flash, which stays there because a staged scene does not advance
    state.storm.next = 99;
    strikeLightning(state, ...BOLTS[name]);
    state.storm.at = state.time - 0.25;
    state.storm.fresh = false;
    state.sounds.length = 0;
  }
  return true;
}
