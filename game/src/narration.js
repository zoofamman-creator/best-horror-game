// The one line of text at the bottom of the screen: what you notice, said once and then gone.

/** Shows a line for a few seconds. A louder line (higher weight) is not replaced by a quieter one while it lasts. */
export function tellThePlayer(state, text, seconds = 4, weight = 1) {
  const current = state.subtitle;
  if (current && state.time < current.until && current.weight > weight) return;
  state.subtitle = { text, until: state.time + seconds, since: state.time, weight };
}

/** The line to draw right now, with a 0..1 fade, or null. */
export function lineBeingTold(state) {
  const s = state.subtitle;
  if (!s || state.time >= s.until) return null;
  const fade = Math.min(1, (state.time - s.since) / 0.3, (s.until - state.time) / 0.6);
  return { text: s.text, fade };
}
