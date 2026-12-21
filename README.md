# Lampblack

[![make.fun · best-horror-game-20261220-1600](https://make.fun/badge/best-horror-game-20261220-1600.svg)](https://make.fun/bounty/best-horror-game-20261220-1600?utm_source=github&utm_medium=readme&utm_campaign=best-horror-game-20261220-1600)
[![rank](https://make.fun/badge/best-horror-game-20261220-1600/zoofamman-creator/best-horror-game/rank.svg)](https://make.fun/bounty/best-horror-game-20261220-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-horror-game-20261220-1600)
[![reward](https://make.fun/badge/best-horror-game-20261220-1600/zoofamman-creator/best-horror-game/reward.svg)](https://make.fun/bounty/best-horror-game-20261220-1600?utm_source=github&utm_medium=readme&utm_campaign=best-horror-game-20261220-1600)

**Lampblack** is an original top-down horror game that runs offline in a desktop browser, drawn on one 2D canvas with no libraries. You are locked in a dark house with a lantern, two matches and something that comes to light.

Entry for the [make.fun bounty](https://make.fun/bounty/best-horror-game-20261220-1600).

## Play

```sh
node serve.ts          # then open http://localhost:8080 and click to go in
```

The front door has **three locks**. Find the three keys and get back to it.

- `W A S D` move, mouse aims the lantern, `Shift` creep, `Space` open or close the shutter, `E` strike or pinch out a room lamp, `P` pause, `R` restart
- The **lantern** shows you the rooms and shows you to the Guest. It burns oil while open; flasks refill it. Shuttered, you are hidden and nearly blind.
- A **match** lights a room lamp. The Guest goes to the lamp instead of you for as long as it burns, so a lamp is a lure.
- Every **key** teaches the Guest something: first it hears walking, then it snuffs your lures, then it waits at the front door.
- It can touch you three times (**pulse**). The third ends the night.

## Source layout (`game/src`)

- `config.js` every tuning number
- `house-plan.js` rooms, doorways, furniture, where things lie; `sightlines.js` ray casting for light and sight; `pathfinding.js` how the Guest finds its way
- `night.js` the rules of one night; `player.js`, `lantern.js`, `room-lamps.js`, `pickups.js`
- `guest.js` what draws the Guest; `guest-learning.js` what each key teaches it
- `render-frame.js` one frame in order; `render-house.js`, `render-furniture.js`, `render-things.js`, `render-guest.js` what is painted; `render-light.js` the darkness and the light cut out of it
- `hud.js`, `screens.js`, `narration.js` readouts, title and end screens, the one line of text
- `audio.js` sound made with Web Audio; `input.js` keyboard and mouse
- `staging.js` screenshot scenes (`?shot=seen|lure|death|escape`); `main.js` the frame loop

## Hand-in

`main.ts` copies `game/` and `screenshots/` to the output and writes `dossier.json` with `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
node tools/night-test.mjs        # rules checked without a browser
tools/take-screenshots.sh        # the four screenshots, from the real game
```

MIT licensed.
