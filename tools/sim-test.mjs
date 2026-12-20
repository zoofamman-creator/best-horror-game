// Plays the game headlessly with the real modules' logic where it can run without a browser: map generation, the
// connectivity of the maze, collision and line of sight. Run with `node tools/sim-test.mjs`; exits 1 on a failed check.
import { generateMap, distanceField, longestStraightRun } from '../game/src/mapgen.js';
import { moveWithCollision, hasLineOfSight } from '../game/src/collision.js';
import { makeRng } from '../game/src/rng.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${detail}`);
  if (!ok) failed++;
};

const map = generateMap();
const dist = distanceField(map, 0, map.height - 1);
const unreachable = dist.flat().filter((d) => !Number.isFinite(d)).length;
check('every cell is reachable from the start', unreachable === 0, `(${unreachable} unreachable)`);
check('the map is a maze with 3 opened halls', map.halls.length === 3, `(${map.halls.length})`);
const run = longestStraightRun(map);
check('a long straight corridor exists for staging', run.len >= 3, `(len ${run.len})`);

const a = makeRng(5);
const b = makeRng(5);
check('the seeded generator repeats', a() === b() && a.int(1, 9) === b.int(1, 9));

const wall = { minX: 4, maxX: 4.4, minZ: 0, maxZ: 10, wall: true };
const pos = { x: 3.5, z: 5 };
for (let i = 0; i < 30; i++) moveWithCollision(pos, 0.28, 0, 0.34, [wall]); // 0.28 m is the longest step of a 50 ms frame at run speed
check('walking into a wall stops at its face', pos.x <= 4 - 0.34 + 1e-6, `(x=${pos.x.toFixed(2)})`);
const slide = { x: 3.5, z: 5 };
moveWithCollision(slide, 2, 1, 0.34, [wall]);
check('the player slides along a wall', slide.z > 5.9, `(z=${slide.z.toFixed(2)})`);
check('a wall blocks line of sight', !hasLineOfSight(2, 5, 6, 5, [wall]));
check('an open line of sight is clear', hasLineOfSight(2, 1, 3, 9, [wall]));

if (failed) { console.error(`${failed} check(s) failed`); process.exit(1); }
console.log('all checks passed');
