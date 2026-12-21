// The storm: lightning strikes at random through the night. A strike is a rule, not a picture: for a moment the
// whole house is lit, so the Guest sees you wherever you stand and you can make out what stands in the dark.

export const STORM = {
  firstStrike: [10, 20], // seconds into the night
  between: [14, 30],
  flashSeconds: 0.9,
  seenSeconds: 1.2, // how long everything is revealed
  seenReach: 700, // how far the flash reveals, through walls
  thunderDelay: [0.35, 1.0],
};

const between = ([lo, hi]) => lo + Math.random() * (hi - lo);

export function createStorm() {
  return { next: between(STORM.firstStrike), at: -99, seed: 1, boltX: 640, thunderAt: -1, strikes: 0 };
}

/** Fires a strike now. `boltX` and `seed` are random in play and fixed by hand in screenshot scenes. */
export function strikeLightning(state, boltX = 120 + Math.random() * 1040, seed = Math.floor(Math.random() * 99999)) {
  const s = state.storm;
  s.at = state.time;
  s.seed = seed;
  s.boltX = boltX;
  s.strikes += 1;
  s.fresh = true; // the Widow answers every strike; night.js reads this once
  s.thunderAt = state.time + between(STORM.thunderDelay);
  state.sounds.push('crack');
  state.stats.strikes = (state.stats.strikes ?? 0) + 1;
}

/** How bright the flash is right now, 0..1: a hard peak, a dip, a second peak, then it fades. */
export function flashAt(state) {
  const t = state.time - state.storm.at;
  if (t < 0 || t > STORM.flashSeconds) return 0;
  if (t < 0.1) return 1;
  if (t < 0.2) return 0.3 + 0.7 * Math.abs(t - 0.15) / 0.05 * 0.5;
  if (t < 0.3) return 0.95;
  return 0.95 * Math.pow(1 - (t - 0.3) / (STORM.flashSeconds - 0.3), 2);
}

/** True for the short while after a strike in which everything is seen. */
export function lightningRevealsEverything(state) {
  const t = state.time - state.storm.at;
  return t >= 0 && t < STORM.seenSeconds;
}

/** Whether the flash shows `thing` to you, or you to it: near enough, and the house is lit even through walls. */
export function flashRevealsBetween(state, a, b) {
  return lightningRevealsEverything(state) && Math.hypot(a.x - b.x, a.y - b.y) < STORM.seenReach;
}

/** One frame of weather: count down to the next strike, and let the thunder arrive late, as it does. */
export function advanceStorm(state, dt) {
  const s = state.storm;
  s.next -= dt;
  if (s.next <= 0) {
    s.next = between(STORM.between);
    strikeLightning(state);
  }
  if (s.thunderAt > 0 && state.time >= s.thunderAt) {
    s.thunderAt = -1;
    state.sounds.push('thunder');
  }
}
