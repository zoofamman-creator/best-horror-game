# LAMPBLACK: lightning storm, plan and critique (written before the edits)

Request: "Add the lightning strikes in the images". Each of the 4 screenshots must show a bolt, and a strike must be a mechanic, not decor.

## Ideas (>= 5)

1. **Strike clock** (`storm.js`): a random timer (14-30 s, first one 10-20 s) fires a strike; state keeps `at`, a bolt seed, and `seenUntil`. A pure function `flashAt(state)` gives 0..1 with a double flicker (peak, dip, second peak, decay over ~0.9 s).
2. **Whole-house flood**: the darkness sheet's ambient colour lerps from near-black blue to a cold blue-white by the flash value, so rooms, furniture and walls light up for a moment (multiply, so details stay readable, not a white fill).
3. **Window shafts**: the existing moon slats are redrawn brighter and longer while the flash lasts, one set per boarded window.
4. **The bolt**: a jagged forked polyline (midpoint displacement, seeded, so shots are deterministic) drawn in screen space with 3 stroke widths for glow (no ctx.filter, no blur), with dark planks laid across it so it reads as seen through window slats, and a pale sky-wash at the edge.
5. **Long shadows**: while flashing, the player, Guest and Listener throw long stretched dark shadows away from the bolt's side.
6. **Thunder**: `audio.js` gets a `crack` (bright noise burst) and a delayed `thunder` (low noise + sub tone glide ~2.5 s) via the existing queued-sound list.
7. **Screen shake** proportional to the flash.
8. **Mechanic**: for ~1.2 s after a strike, the Guest sees you wherever you are within 700 px (even shuttered, even without sightline), so it hunts toward where you were; and you can make out the Guest and the Listener's silhouettes through walls in the same window.
9. **Banner + caption**: banner reads `LIGHTNING · YOU ARE SEEN, IT IS SEEN`; a caption plate names it: `LIGHTNING: the house flashes, you are seen, it is seen`.
10. **Deterministic shots**: `?shot=NAME&bolt=1` stages a strike frozen near its peak with a fixed bolt seed/position per scene; `shots.json` and `take-screenshots.sh` use it.
11. Night-test additions: the clock fires, flash profile is bounded 0..1, a strike makes a shuttered, far Guest see you, and the strike expires.

## Critique (what could go wrong)

- A flash that floods the frame will blow out the picture and wash the captions. Keep ambient peak around (96,116,182) times scene, cap the overlay alpha, and draw HUD after.
- Lightning that only paints is decor. It has to change what the Guest does (idea 8), and the banner has to say so.
- The camera never sees outside the house, so a "bolt in the world" is invisible; hence a screen-space bolt behind window planks.
- End screens are covered by a 0.88 black layer and would hide the bolt: the bolt and caption must be painted again over them, in columns that avoid their text.
- Random strikes hurt determinism: only the timer uses `Math.random`, the staged shots set everything by hand.
- Stacking on the existing jolt shake/amber tint would muddy things: the storm gets its own shake and a cold tint.
- HUD text must stay >= 17 px, so strings are short and the caption plate is a fixed size.
