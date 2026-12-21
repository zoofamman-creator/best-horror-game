// A play-through without a browser: imports the game's own rule files and checks the things a player would trip
// over. Run with `node tools/night-test.mjs`. It prints one line per check and exits 1 if any fails.

import { buildHousePlan, isBlockedForWalking, roomAt } from '../game/src/house-plan.js';
import { floodStepsToward } from '../game/src/pathfinding.js';
import { hasClearSightline, shapeOfLightFrom } from '../game/src/sightlines.js';
import { beginNewNight, stepIntoTheHouse, advanceNight } from '../game/src/night.js';
import { lightLampAsLure } from '../game/src/room-lamps.js';
import { lessonsLearnedSoFar } from '../game/src/guest-learning.js';
import { CELL, COLS } from '../game/src/config.js';

let failures = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ': ' + detail : ''}`); if (!ok) failures += 1; };
const fakeInput = (held = [], pressed = []) => ({ mouseX: 640, mouseY: 300, clicked: false, isDown: (c) => held.includes(c), wasPressed: (c) => pressed.includes(c), endFrame() {} });

const plan = buildHousePlan();
const fromStart = floodStepsToward(plan, plan.playerStart.x, plan.playerStart.y);
const reach = (p) => fromStart[Math.floor(p.y / CELL) * COLS + Math.floor(p.x / CELL)];
const everySpot = [...plan.keySpots, ...plan.oilSpots, ...plan.matchSpots, ...plan.lampSpots, plan.guestStart];
check('every key, flask, match and lamp can be walked to', everySpot.every((s) => reach(s) > 0), everySpot.map(reach).join(','));
check('nothing to pick up is inside furniture', [...plan.keySpots, ...plan.oilSpots, ...plan.matchSpots, plan.playerStart].every((s) => !isBlockedForWalking(plan, s.x, s.y, 8)));
check('every room is reachable', plan.rooms.every((r) => reach({ x: (r.x + 0.5) * CELL, y: (r.y + 0.5) * CELL }) >= 0));
check('walls block sight', !hasClearSightline(plan, plan.playerStart.x, plan.playerStart.y, plan.guestStart.x, plan.guestStart.y));
const lightShape = shapeOfLightFrom(plan, plan.playerStart.x, plan.playerStart.y, 0, Math.PI * 2, 4000, 360);
const insideHouse = (i) => lightShape[i * 2] > CELL - 1 && lightShape[i * 2] < plan.width - CELL + 14 && lightShape[i * 2 + 1] > CELL - 1 && lightShape[i * 2 + 1] < plan.height - CELL + 14;
check('no light leaves the house, however far it reaches', [...Array(361).keys()].every(insideHouse));

// A lure works: with a lamp burning in the nursery the Guest goes there even while the lantern is open far away.
let night = beginNewNight(plan);
stepIntoTheHouse(night);
lightLampAsLure(night, night.lamps[0]);
for (let i = 0; i < 60 * 8; i++) advanceNight(night, fakeInput(), 1 / 60);
check('a burning lamp draws the Guest', night.guest.mode === 'drawn' && Math.hypot(night.guest.x - night.lamps[0].x, night.guest.y - night.lamps[0].y) < 60, night.guest.mode);

// An open lantern in plain sight is hunted, a shuttered one is lost, and three touches end the night.
night = beginNewNight(plan);
stepIntoTheHouse(night);
night.guest.x = night.player.x; night.guest.y = night.player.y - 200;
for (let i = 0; i < 45; i++) advanceNight(night, fakeInput(), 1 / 60);
check('an open lantern in sight is hunted', night.guest.mode === 'hunt', night.guest.mode);
advanceNight(night, fakeInput([], ['Space']), 1 / 60);
for (let i = 0; i < 30; i++) advanceNight(night, fakeInput(), 1 / 60);
check('a shuttered lantern is lost', night.guest.mode === 'search', night.guest.mode);
advanceNight(night, fakeInput([], ['Space']), 1 / 60);
let frames = 0;
while (night.mode === 'play' && frames < 60 * 240) { advanceNight(night, fakeInput(), 1 / 60); frames += 1; }
check('three touches end the night on the death screen', night.mode === 'dead' && night.player.pulse === 0, `${night.mode} after ${(frames / 60).toFixed(0)} s`);

// Keys teach it, and three keys at the front door end the night on the escape screen.
night = beginNewNight(plan);
stepIntoTheHouse(night);
night.guest.x = 3 * CELL; night.guest.y = 3 * CELL;
for (const key of plan.keySpots) { night.player.x = key.x; night.player.y = key.y; night.guest.x = 20 * CELL; night.guest.y = 13 * CELL; night.lantern.open = false; advanceNight(night, fakeInput(), 1 / 60); }
check('three keys are held and four lessons learned', night.keys === 3 && lessonsLearnedSoFar(night).length === 4, `${night.keys} keys`);
night.player.x = plan.frontDoor.x + 40; night.player.y = plan.frontDoor.y - 14;
advanceNight(night, fakeInput(), 1 / 60);
check('the front door opens with three keys', night.mode === 'escaped' && night.dawn === 1, night.mode);

// Walking: the player cannot leave the house or walk through furniture, and can cross a doorway.
night = beginNewNight(plan);
stepIntoTheHouse(night);
night.guest.x = 3 * CELL; night.guest.y = 3 * CELL; night.lantern.open = false;
for (let i = 0; i < 60 * 30; i++) advanceNight(night, fakeInput(['KeyW']), 1 / 60);
check('walking north from the start crosses into the hall and stops at a wall', roomAt(plan, night.player.x, night.player.y)?.id === 'hall' && !isBlockedForWalking(plan, night.player.x, night.player.y, 10), roomAt(plan, night.player.x, night.player.y)?.id);

process.exit(failures === 0 ? 0 : 1);
