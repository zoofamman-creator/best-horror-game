// Tuning numbers for Hollow Ward: map size, player, flashlight and the Warden. One place to rebalance the game.
export const CELL = 5;            // metres per maze cell
export const GRID_W = 9;
export const GRID_H = 8;
export const WALL_H = 3.3;
export const WALL_T = 0.34;
export const SEED = 90417;

export const PLAYER = {
  eye: 1.62,
  radius: 0.34,
  walk: 3.1,
  run: 5.6,
  staminaMax: 100,
  staminaDrain: 24,
  staminaRegen: 15,
  mouseSens: 0.0022,
};

export const LIGHT = {
  batteryMax: 100,
  drainPerSecond: 0.85,
  cellRestore: 38,
  flickerBelow: 22,
  angle: 0.46,
  intensity: 140,
  range: 30,
};

export const NERVE = {
  max: 100,
  darkDrain: 1.1,          // per second with no light and the Warden nearby
  fearRadius: 11,
  fearDrain: 5.5,          // per second inside fearRadius, scaled by closeness
  lightRegen: 2.6,
  hitDamage: 42,
};

export const WARDEN = {
  patrolSpeed: 1.5,
  huntSpeed: 3.35,
  stunSpeed: 0.7,
  sightRange: 13,
  hearWalk: 4,
  hearRun: 12,
  catchRadius: 1.05,
  beamStun: 1.3,           // seconds of light before it recoils
  recoilTime: 2.8,
  retreatDistance: 13,
  height: 2.5,
};

export const FUSES_NEEDED = 3;
export const BATTERY_CELLS = 7;
