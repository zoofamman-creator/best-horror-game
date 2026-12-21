// What the Guest learns. Every key you take teaches it something, so the threat you escape is not the threat you
// met: first it only comes to light, then it hears walking, then it snuffs your lures, then it waits at the door.

import { tellThePlayer } from './narration.js';

/** The lessons in the order they are learned; `afterKeys` is how many keys you hold when it learns each. */
export const LESSONS = [
  { afterKeys: 0, rule: 'IT COMES TO LIGHT', note: 'Your open lantern is seen. A struck lamp lures it.' },
  { afterKeys: 1, rule: 'IT KNOWS YOUR STEP', note: 'Walking is heard now. Hold SHIFT to creep.' },
  { afterKeys: 2, rule: 'IT SNUFFS THE LAMPS', note: 'A lure dies when it arrives. Time it.' },
  { afterKeys: 3, rule: 'IT WAKES THE LISTENER', note: 'Blind, deaf to lamps. Creep. Mind the loose boards.' },
  { afterKeys: 4, rule: 'IT WAITS AT THE DOOR', note: 'Lure it off, then run for the locks.' },
];

export const guestHearsFootsteps = (state) => state.keys >= 1;
export const guestSnuffsLamps = (state) => state.keys >= 2;
export const guestWaitsAtTheDoor = (state) => state.keys >= 4;

/** The lessons learned so far: what the journal in the corner of the screen lists. */
export function lessonsLearnedSoFar(state) {
  return LESSONS.filter((lesson) => lesson.afterKeys <= state.keys);
}

/** Called when a key is picked up: the Guest learns its next lesson and the player is told what changed. */
export function guestLearnsWhenAKeyIsTaken(state) {
  const lesson = LESSONS.find((l) => l.afterKeys === state.keys);
  if (!lesson) return;
  state.lessonLearnedAt = state.time;
  state.jolt = Math.max(state.jolt, 0.6);
  state.sounds.push('lesson');
  tellThePlayer(state, `Somewhere in the house it stops, and learns. ${lesson.rule}.`, 6, 3);
}
