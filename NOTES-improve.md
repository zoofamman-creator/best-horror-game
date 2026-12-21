# LAMPBLACK: improvement notes (written before the edits)

Where we stand: rank 19/118. Judge sees four screenshots, a title and a short outline. Top rivals have warm volumetric light, fog, a big creature, big HUD type, a named mechanic on the image, and stat/graph end screens with content counts in the title.

## Candidate ideas (>=10)

1. **Bigger HUD type**: every readout >= 17 px at 1280 wide, panels merged so fewer, larger blocks. Title/room name moves to a big top-left plate.
2. **Mechanic banner on the image**: one large (30 px) caption line naming the mechanic + the current choice, e.g. `LANTERN OPEN: IT CAN SEE YOU` / `[SPACE] SHUTTER   [E] LURE`. Computed live from game state, so it is real UI and also the screenshot caption.
3. **Volumetric beam**: draw the lit shapes on a half-size glow sheet, multiply with a scrolling fog texture, stretch up and add it over the scene (no ctx.filter). Gives a warm cone with fog drifting inside it.
4. **Moon slats**: cold blue light shafts from the boarded windows, added into the darkness sheet, so rooms have a cold vs warm contrast.
5. **Heavier vignette + warm bloom** around the lantern and lamps; deeper blue ambient in the dark.
6. **Bigger, scarier Guest** (about 1.4x current): glowing eyes visible in the dark, with a tell per mode (hunt: red eyes, both arms out; drawn: amber eyes, face to the flame; search: head swings; listen: hand cupped at ear).
7. **More house**: widen to 58 columns, add an east wing (chapel, archive, greenhouse, cold store): 13 rooms, 12 lamps, 4 locks and keys.
8. **Second stalker, the Listener**: blind, ignores light and lamps, comes only to sound; wakes when the Guest learns lesson 4.
9. **Hazard: creaking boards**: 8 loose boards that are loud even while creeping, so the creep rule is not a free pass.
10. **Five lessons instead of four** (it wakes the Listener, it waits at the door added to the existing three), with a "what it learned" list in HUD and end screens.
11. **End screens with graphs**: a pulse (BPM) trace over the night, a forensic map of the path walked with the Guest's sightings marked, the lesson list, and a stat grid. Needs the game to record a path and per-second pulse samples.
12. **Painted props**: candle stubs, wall sconces, blood-dark stains, cobwebs in corners, so floors are not flat grey.
13. Title screen as a poster: large Guest, content counts line.
14. Screenshot staging that frames each shot as one dramatic moment (guest in the beam edge, lure with both stalkers, death, escape).

## Tough critique of the current game

- HUD text is 12.5 to 19 px, so at thumbnail size it is mush; panels cover a quarter of the frame but say little.
- The Guest is small relative to the frame and reads as a sticker on a flat floor. Eyes vanish in the dark.
- Everything is one hue family and one layer: no fog, no shafts, no bloom. Floors are flat greys multiplied by a gradient.
- Only 9 rooms, 8 lamps, 3 keys, 4 lessons, 150 s oil: it reads as small next to "12 wings, 1,440 shifts" titles.
- Only one threat; once you learn the rule the game is solved.
- End screens are stat grids only: no graph, no map, nothing that looks like a record of what happened.
- Title says nothing about content.

## What I will do (priority)

HUD size + banner (1, 2), lighting (3, 4, 5), Guest (6), content (7, 8, 9, 10), end screens (11), screenshots (14), README/title. Skipped: 12 beyond a few props, 13 beyond counts on the title screen. Honest counts only, taken from the code.

## Outcome

Done: ideas 1-11 and 14, plus the Listener, loose boards, 13 rooms. Counts in the title come from the code: 13 rooms, 12 lamps, 4 keys, 5 lessons, 2 stalkers (Guest, Listener), 210 s oil. Skipped: extra painted props, a title poster. The end screens path and pulse in the screenshots are staged (real route planner, hand-laid scares); in play they come from recordTheNight.
