// The Ceiling Grin: the fourth stalker. It lives in ceiling hatches above the long hall and a few rooms. It cannot be
// seen until lightning flashes, your beam crosses it, or your light passes right under it. Stand under it and it
// drops; walk fast under it and it drops sooner; creep and it takes a long time; strike a lamp near it and it will
// hang its face over the flame instead of you.

import { LANTERN } from './config.js';
import { lanternIsShining } from './lantern.js';
import { tellThePlayer } from './narration.js';
import { flashRevealsBetween, flashAt } from './storm.js';
import { beamHoldsThe } from './widow.js';

export const GRIN = { under: 84, dropAt: 1.5, lungeSeconds: 0.55, spentSeconds: 18, lampHold: 300, glimpse: 230 };
const HATCHES = [[13, 13.5], [31, 13.5], [47, 13.5], [27.5, 18.7], [6, 21]]; // in cells: three over the hall, parlour, kitchen
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createGrins(plan, cell) {
  return HATCHES.map(([cx, cy]) => ({ x: cx * cell, y: cy * cell, mode: 'lurk', under: 0, timer: 0, told: false }));
}

/** Whether you can make out what is in this hatch: a flash, the beam, or your light right under it. */
export function youCanMakeOutTheGrin(state, g) {
  if (g.mode === 'lunge') return true;
  const p = state.player;
  return flashRevealsBetween(state, g, p) || beamHoldsThe(state, g) || (lanternIsShining(state) && distance(g, p) < 130);
}

export function updateGrins(state, dt) {
  const p = state.player;
  for (const g of state.grins) {
    const near = distance(g, p);
    if (g.mode === 'spent') { g.timer -= dt; if (g.timer <= 0) g.mode = 'lurk'; continue; }
    if (g.mode === 'lunge') {
      g.timer -= dt;
      if (g.timer <= 0) { g.mode = 'spent'; g.timer = GRIN.spentSeconds; g.under = 0; }
      continue;
    }
    const lamp = state.lamps.find((l) => l.lit && distance(l, g) < GRIN.lampHold);
    if (lamp) { g.mode = 'drawn'; g.goal = lamp; g.under = 0; continue; }
    g.mode = 'lurk';
    if (near < GRIN.under) {
      const rate = p.creeping ? 0.25 : p.moving ? 1.0 : 0.5;
      g.under += dt * rate;
      if (!g.told) { g.told = true; tellThePlayer(state, 'Something above you is breathing. Do not stay under it. Creep.', 4, 2); }
    } else g.under = Math.max(0, g.under - dt * 0.5);
    const flashed = flashAt(state) > 0.9 && near < GRIN.glimpse + 60 && state.time - state.storm.at < 0.12;
    if (g.under > GRIN.dropAt || flashed) {
      g.mode = 'lunge'; g.timer = GRIN.lungeSeconds; g.facing = p.x >= g.x ? 1 : -1;
      state.sounds.push('drop');
      if (p.mercy <= 0 && near < 150) { state.touched = true; state.touchedBy = 'grin'; }
    }
  }
}
