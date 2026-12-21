// Screenshot scenes. `index.html?shot=<name>` freezes the real game in a chosen moment so the same picture can be
// taken again: the state below is set by hand, but every pixel is drawn by the game's own renderer, tags and HUD.

import { CELL } from './config.js';
import { followPlayerWithCamera } from './player.js';
import { lightLampAsLure } from './room-lamps.js';
import { tellThePlayer } from './narration.js';
import { planRouteOutOfItsSight } from './safe-route.js';

const at = (thing, cx, cy) => { thing.x = cx * CELL; thing.y = cy * CELL; };
const takeKeys = (state, count) => { state.keys = count; state.pickups.filter((p) => p.kind === 'key').slice(0, count).forEach((p) => { p.taken = true; }); };

const SCENES = {
  /** The cover: your beam crosses the parlour and its edge catches the Guest's head, shoulder and reaching arm. */
  seen(state) {
    state.mode = 'play';
    takeKeys(state, 1);
    state.lantern.oil = 0.58;
    at(state.player, 24, 21.6);
    state.player.aim = 3.72;
    state.player.moving = true;
    state.player.stride = 1.2;
    at(state.guest, 17.3, 23.5);
    state.guest.mode = 'hunt';
    state.guest.stride = 0.9;
    state.stats = { seconds: 151, lampsStruck: 1, timesHunted: 2, flasks: 1, shuttered: 64 };
    tellThePlayer(state, 'It has seen your light. Shutter it, or give it a brighter one.', 9);
  },
  /** The lure: a struck lamp in the study holds the Guest while you stand shuttered in a bookshelf's shadow. */
  lure(state) {
    state.mode = 'play';
    takeKeys(state, 2);
    state.matches = 1;
    state.lantern.oil = 0.34;
    state.lantern.open = false;
    state.player.pulse = 2;
    at(state.player, 40.2, 10.4);
    state.player.aim = 3.3;
    lightLampAsLure(state, state.lamps[2]);
    state.lamps[2].burn = 17;
    at(state.guest, 37.3, 9.4);
    state.guest.mode = 'drawn';
    state.guest.goal = { x: state.lamps[2].x, y: state.lamps[2].y };
    state.guest.atLamp = 1;
    state.stats = { seconds: 318, lampsStruck: 3, timesHunted: 4, flasks: 2, shuttered: 171 };
    tellThePlayer(state, 'It is at the lamp, turning its face to the flame. It has not seen you.', 9);
  },
  /** Death: third touch, in the long hall, with two of the three keys. */
  death(state) {
    state.mode = 'dead';
    takeKeys(state, 2);
    state.matches = 0;
    state.lantern.oil = 0.07;
    state.lantern.open = false;
    state.player.pulse = 0;
    at(state.player, 6.3, 13.3);
    at(state.guest, 7.0, 13.75);
    state.stats = { seconds: 427, lampsStruck: 4, timesHunted: 7, flasks: 2, shuttered: 203 };
  },
  /** Escape: three keys, the front door open on daylight, and the Guest stopped where the daylight ends. */
  escape(state) {
    state.mode = 'escaped';
    takeKeys(state, 3);
    state.matches = 1;
    state.lantern.oil = 0.23;
    state.lantern.open = false;
    state.player.pulse = 2;
    state.dawn = 1;
    at(state.player, 33, 26.2);
    state.player.aim = Math.PI / 2;
    at(state.guest, 32.4, 20.1);
    state.guest.mode = 'recoil';
    state.stats = { seconds: 562, lampsStruck: 5, timesHunted: 6, flasks: 3, shuttered: 305 };
  },
};

/** Sets up the named scene on a fresh night. Returns false (and changes nothing) for an unknown name. */
export function stageSceneForScreenshot(state, name) {
  const scene = SCENES[name];
  if (!scene) return false;
  state.time = 12.4;
  scene(state);
  if (state.subtitle) state.subtitle.since -= 1; // already faded in
  followPlayerWithCamera(state);
  state.route = planRouteOutOfItsSight(state);
  return true;
}
