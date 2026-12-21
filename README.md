# LAMPBLACK: 13 rooms, 12 lure lamps, 4 keys, 5 lessons, 4 stalkers, 210 s of oil, lightning storm

[![make.fun · best-horror-game-20261220-1600](https://make.fun/badge/best-horror-game-20261220-1600.svg)](https://make.fun/bounty/best-horror-game-20261220-1600?utm_source=github&utm_medium=readme&utm_campaign=best-horror-game-20261220-1600)
[![rank](https://make.fun/badge/best-horror-game-20261220-1600/zoofamman-creator/best-horror-game/rank.svg)](https://make.fun/bounty/best-horror-game-20261220-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-horror-game-20261220-1600)
[![reward](https://make.fun/badge/best-horror-game-20261220-1600/zoofamman-creator/best-horror-game/reward.svg)](https://make.fun/bounty/best-horror-game-20261220-1600?utm_source=github&utm_medium=readme&utm_campaign=best-horror-game-20261220-1600)

**Lampblack** is an original top-down horror game that runs offline in a desktop browser, drawn on one 2D canvas with no libraries. You are locked in a thirteen-room dark house with a lantern, two matches, 210 seconds of oil, and four things that hunt: one that comes to light, one that comes to sound, one that only shows in lightning, and one that waits in the ceiling. And a storm.

Entry for the [make.fun bounty](https://make.fun/bounty/best-horror-game-20261220-1600).

## Play

```sh
node serve.ts          # then open http://localhost:8080 and click to go in
```

The front door has **four locks**. Find the four keys and get back to it.

- `W A S D` move, mouse aims the lantern, `Shift` creep, `Space` open or close the shutter, `E` strike or pinch out a room lamp, `P` pause, `R` restart
- The **lantern** shows you the rooms and shows you to the Guest. It burns oil while open; flasks refill it. Shuttered, you are hidden and nearly blind.
- A **match** lights a room lamp. The Guest goes to the lamp instead of you for as long as it burns, so a lamp is a lure.
- Every **key** teaches the Guest something (**5 lessons**): it comes to light, it hears walking, it snuffs your lures, it wakes the Listener, it waits at the front door.
- **The Listener** wakes on the third key. It is blind, ignores lamps and a shuttered lantern, and goes only to sound: a walking step, or one of **8 loose boards**, which cry out even when you creep.
- **The storm.** Lightning strikes at random (every 14-30 s). For about a second the whole house floods cold blue-white through the boarded windows, a forked bolt shows behind the planks, the thunder follows late, and the frame shakes. A strike is a rule: **you are seen** (the Guest hunts toward you even shuttered, within 700 px, through walls) and **it is seen** (the Guest, the Listener, the Widow and any Ceiling Grin show to you through walls). The banner and a caption name it: `LIGHTNING: the house flashes, you are seen, it is seen`.
- **The Widow** (third stalker): a pale, hunched, long-limbed woman in a tattered gown, black hair in wavy strands, black hollow eyes, a gaping mouth of jagged teeth. She is only seen in a flash or held in your open beam. The first strike calls her into the house; between strikes she walks toward you, but not while your beam is on her. A strike with her near and your beam elsewhere makes her lunge (a touch).
- **The Ceiling Grin** (fourth stalker): a skull-faced thing with red ringed eyes in 5 ceiling hatches (3 over the long hall, one in the parlour, one in the kitchen). Seen only in a flash, in your beam, or when your light passes under it. Stand under it and it drops: walking fast takes about 1.5 s, creeping about 6 s. A struck lamp near a hatch holds it instead.
- It can touch you three times (**pulse**). The third ends the night.
- The big **banner** at the top names the mechanic you are inside and the choice it puts to you.
- The dotted **route** leads to the next key by the way that crosses the Guest's sight least; tags beside things say what each is doing.

## Source layout (`game/src`)

- `config.js` every tuning number
- `night.js` the rules of one night; `player.js`, `lantern.js`, `room-lamps.js`, `pickups.js`
- `listener.js` the blind second stalker; `render-listener.js` how it looks
- `guest.js` what draws the Guest; `guest-learning.js` what each key teaches it; `pathfinding.js` how it finds its way
- `house-plan.js` 13 rooms, doorways, furniture, loose boards, windows; `sightlines.js` ray casting for light and sight; `safe-route.js` the route that crosses its sight least
- `render-frame.js` one frame in order, ending in grain, a deeper vignette, and a blood-dark heartbeat vignette that tightens and quickens as the Guest closes in; `render-house.js`, `render-furniture.js`, `render-things.js` what lies in the house; `render-light.js` the darkness, the light cut out of it, moonlight slats, and the fog-and-ray haze laid over the beam (drawn on a half-size sheet and stretched)
- `render-guest.js` the Guest, silhouette and lit; `render-player.js` you; `render-route.js` the route line; `render-tags.js` the labels beside things
- `hud.js`, `hud-banner.js`, `hud-house-map.js`, `hud-parts.js` readouts, the mechanic banner and the house map; `screens.js` title, death and escape screens, `screens-debrief.js` their shared record (stat grid, forensic path map, pulse graph, what it learned); `narration.js` the one line of text
- `storm.js` the strike clock, flash profile and the reveal rule; `render-storm.js` bolt, long shadows, wash, shake and the caption plate; `widow.js` / `render-widow.js` the Widow; `grin.js` / `render-grin.js` the Ceiling Grin (all drawn from curves and polygons)
- `audio.js` sound made with Web Audio, thunder and shrieks included; `input.js` keyboard and mouse
- `staging.js` screenshot scenes (`?shot=seen|lure|death|escape`, add `&bolt=1` to freeze a strike at its peak; the four screenshots use it); `main.js` the frame loop

## Hand-in

`main.ts` copies `game/` and `screenshots/` to the output and writes `dossier.json` with `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
node tools/night-test.mjs        # rules checked without a browser
tools/take-screenshots.sh        # the four screenshots, from the real game (the end screens' path and pulse are staged from the game's own route planner)
python3 tools/contact-sheet.py   # the four laid out the way the judge is shown them
```

MIT licensed.