// The banner: one large two-line caption that names the mechanic you are inside right now and the choice it puts to
// you. It is read from the game's own state every frame, so it is part of playing, not a label added for pictures.

import { ROOM_LAMP } from './config.js';
import { lanternIsShining } from './lantern.js';
import { youCanMakeOutTheGuest } from './guest.js';
import { lightningRevealsEverything } from './storm.js';

/** What the banner says: { title, choice, alarm } or null. A scene may force a caption by setting state.caption. */
export function bannerForThisMoment(state) {
  if (state.caption) return state.caption;
  if (state.mode !== 'play' && state.mode !== 'paused') return null;
  if (lightningRevealsEverything(state)) return { title: 'LIGHTNING · YOU ARE SEEN, IT IS SEEN', choice: 'THE HOUSE FLASHES · MOVE AWAY NOW', alarm: true };
  const { guest, listener, player, lamps } = state;
  if (state.widow.awake && state.widow.mode === 'lunge') return { title: 'THE WIDOW · SHE LUNGED IN THE FLASH', choice: 'SHE WITHDRAWS · KEEP YOUR BEAM ON HER', alarm: true };
  if (state.grins.some((g) => g.mode === 'lunge')) return { title: 'THE CEILING GRIN · IT DROPPED', choice: 'RUN · IT GOES BACK UP AFTER A WHILE', alarm: true };
  if (state.widow.awake && state.widow.mode === 'held') return { title: 'THE WIDOW · FROZEN IN YOUR BEAM', choice: 'LOOK AWAY AND SHE WALKS · MIND THE GUEST', alarm: false };
  if (state.grins.some((g) => g.mode === 'lurk' && g.under > 0.2)) return { title: 'THE CEILING GRIN · IT WAITS ABOVE YOU', choice: 'CREEP [SHIFT] PAST · OR LURE IT WITH A LAMP', alarm: true };
  const shining = lanternIsShining(state);
  const seen = youCanMakeOutTheGuest(state);
  if (listener.awake && listener.mode === 'comes') return { title: 'THE LISTENER · BLIND, COMING TO A SOUND', choice: 'HOLD STILL · CREEP [SHIFT] · AVOID LOOSE BOARDS', alarm: true };
  if (state.noise?.kind === 'creak' && state.time - state.noise.at < 1.2) return { title: 'LOOSE BOARD · LOUD EVEN WHEN CREEPING', choice: 'STEP OFF IT · EVERYTHING NEARBY HEARD', alarm: true };
  if (guest.mode === 'hunt') return { title: 'IT SEES YOUR LANTERN', choice: 'SHUTTER [SPACE] · STRIKE A LURE [E] · OR RUN', alarm: true };
  const burning = lamps.filter((l) => l.lit);
  if (guest.mode === 'drawn' && burning.length > 0) return { title: 'LURE LAMP · IT IS HELD AT THE FLAME', choice: `SLIP PAST NOW · THE FLAME LASTS ${Math.ceil(Math.max(...burning.map((l) => l.burn)))} s MORE` };
  if (guest.mode === 'search') return { title: 'IT LOST YOUR LIGHT · SEARCHING', choice: 'STAY SHUTTERED · LET IT GIVE UP' };
  if (!shining) return { title: 'SHUTTERED · HIDDEN AND NEARLY BLIND', choice: 'OPEN [SPACE] TO SEE · IT SEES YOU THEN' };
  if (seen) return { title: 'IT IS NEAR · YOUR BEAM SHOWS IT', choice: 'SHUTTER NOW OR BACK AWAY' };
  return { title: 'LANTERN OPEN · THE BEAM BURNS OIL', choice: `OIL BUYS ${Math.round(state.lantern.oil * 210)} s OF LIGHT · SHUTTER TO SAVE IT` };
}
