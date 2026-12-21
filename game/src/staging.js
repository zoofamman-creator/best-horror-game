// Screenshot scenes. `index.html?shot=<name>` freezes the real game in a chosen moment so the same picture can be
// taken again: the state below is set by hand, but every pixel is drawn by the game's own renderer and HUD.

import { CELL } from './config.js';
import { followPlayerWithCamera } from './player.js';
import { lightLampAsLure } from './room-lamps.js';
import { tellThePlayer } from './narration.js';

const at = (thing, cx, cy) => { thing.x = cx * CELL; thing.y = cy * CELL; };
const takeKeys = (state, count) => { state.keys = count; state.pickups.filter((p) => p.kind === 'key').slice(0, count).forEach((p) => { p.taken = true; }); };

const SCENES = {
  /** The cover: the beam sweeps the parlour and the edge of it catches the Guest coming in from the kitchen. */
  seen(state) {
    state.mode = 'play';
    takeKeys(state, 1);
    state.lantern.oil = 0.58;
    at(state.player, 24, 21.6);
    state.player.aim = Math.PI + 0.26;
    state.player.moving = true;
    state.player.stride = 1.2;
    at(state.guest, 17.3, 23.5);
    state.guest.facing = -0.28;
    state.guest.mode = 'hunt';
    state.guest.stride = 0.9;
    state.stats = { seconds: 151, lampsStruck: 1, timesHunted: 2, flasks: 1 };
    state.noise = { x: state.player.x, y: state.player.y, radius: 210, at: state.time - 0.3 };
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
    at(state.player, 41.2, 6.4);
    state.player.aim = 2.9;
    lightLampAsLure(state, state.lamps[2]);
    state.lamps[2].burn = 17;
    at(state.guest, 36.9, 7.1);
    state.guest.facing = 2.2;
    state.guest.mode = 'drawn';
    state.guest.atLamp = 1;
    state.stats = { seconds: 318, lampsStruck: 3, timesHunted: 4, flasks: 2 };
    tellThePlayer(state, 'It is at the lamp, turning its face to the flame. It has not seen you.', 9);
  },
  /** Death: third touch, in the long hall, by the last of a lamp you struck too late. */
  death(state) {
    state.mode = 'dead';
    takeKeys(state, 2);
    state.matches = 0;
    state.lantern.oil = 0.07;
    state.lantern.open = false;
    state.player.pulse = 0;
    at(state.player, 6.3, 13.3);
    state.player.aim = 2.9;
    lightLampAsLure(state, state.lamps[3]);
    state.lamps[3].burn = 14;
    at(state.guest, 7.0, 13.75);
    state.guest.facing = Math.PI + 0.55;
    state.stats = { seconds: 427, lampsStruck: 4, timesHunted: 7, flasks: 2 };
  },
  /** Escape: three keys, the front door open on daylight, and the Guest stopped where the daylight ends. */
  escape(state) {
    state.mode = 'escaped';
    takeKeys(state, 3);
    state.matches = 1;
    state.lantern.oil = 0.23;
    state.player.pulse = 2;
    state.dawn = 1;
    state.lantern.open = false;
    at(state.player, 33, 26.2);
    state.player.aim = Math.PI / 2;
    at(state.guest, 32.4, 20.9);
    state.guest.facing = Math.PI / 2;
    state.guest.mode = 'recoil';
    state.stats = { seconds: 562, lampsStruck: 5, timesHunted: 6, flasks: 3 };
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
  return true;
}
