# Hollow Ward

[![make.fun · best-horror-game-20261220-1600](https://make.fun/badge/best-horror-game-20261220-1600.svg)](https://make.fun/bounty/best-horror-game-20261220-1600?utm_source=github&utm_medium=readme&utm_campaign=best-horror-game-20261220-1600)
[![rank](https://make.fun/badge/best-horror-game-20261220-1600/zoofamman-creator/best-horror-game/rank.svg)](https://make.fun/bounty/best-horror-game-20261220-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-horror-game-20261220-1600)
[![reward](https://make.fun/badge/best-horror-game-20261220-1600/zoofamman-creator/best-horror-game/reward.svg)](https://make.fun/bounty/best-horror-game-20261220-1600?utm_source=github&utm_medium=readme&utm_campaign=best-horror-game-20261220-1600)

**Hollow Ward** is an original first-person flashlight horror game that runs offline in a desktop browser. The power in St. Marrow's ward nine died at 3:12 a.m. You have a flashlight with a draining battery, a nerve meter that fear eats away, and something tall walking the dark corridors that you mostly see as two pale eyes at the edge of the beam.

Entry for the [make.fun bounty](https://make.fun/bounty/best-horror-game-20261220-1600).

## Play

```sh
node serve.ts          # then open http://localhost:8080 and click to enter
```

Find **3 fuses** in the ward and carry them to the **EXIT** door in the north wall.

- `W A S D` move, mouse look (click to capture the mouse; arrow keys also look), `Shift` run, `F` flashlight, `R` restart
- **Battery** drains while the light is on; green cells restore it. Below 22% it flickers, at 0% it dies.
- **Nerve** is your health: the Warden's closeness, the dark and its grabs wear it down; light and distance restore it. At zero you are taken.
- **Breath** is run stamina. Running is loud; the Warden hears it from far away.
- The **Warden** patrols, hunts what it hears or sees, and recoils from a beam held on its face for more than a second. It always comes back.
- The compass dot points at the next fuse (then the exit); a red blip warns when the Warden is near.

## Source layout (`game/src`)

- `config.js` tuning numbers; `rng.js` seeded generator
- `mapgen.js` maze, halls, distance fields, longest-corridor search; `level.js` walls, floor, ceiling, lamps, exit door; `props.js` beds, lockers, crates, wheelchairs
- `textures.js` procedural canvas textures (plaster, tile, blood, dawn)
- `player.js` movement, stamina, nerve; `collision.js` circle-vs-box push-out and line of sight; `input.js` keyboard and mouse
- `flashlight.js` spotlight, light shaft, battery, flicker; `pickups.js` fuses and batteries; `effects.js` dust motes
- `creature.js` the Warden's model, animation and brain
- `hud.js`, `screens.js` overlays and meters; `audio.js` procedural sound
- `game.js` the state machine and loop; `shots.js` screenshot scenes (`?shot=corridor|hall|death|escape`); `selftest.js` scripted run (`?selftest`)
- `vendor/three.min.js` the vendored three.js build (r160)

## Hand-in

`main.ts` copies `game/` and `screenshots/` to the output and writes `dossier.json` with `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
node tools/sim-test.mjs      # map, collision and line-of-sight checks
tools/shoot.sh corridor      # headless-Chromium screenshot of a ?shot= scene
```

MIT licensed.
