// Screenshot scenes. Opening the page with ?shot=<name> stages a real moment of the game with its own code (same level,
// Warden, flashlight, HUD and overlays) and renders it once, so the README screenshots are genuine renders, not mock-ups.
import { THREE } from './three-global.js';
import { CELL } from './config.js';
import { longestStraightRun, cellCenter } from './mapgen.js';

function begin(game) {
  game.phase = 'play';
  game.screens.hideAll();
  game.hud.show(true);
  game.hud.say('', 0);
}

function face(dx, dz) { return Math.atan2(-dx, -dz); }

function settle(game, steps = 6, dt = 0.016) {
  for (let i = 0; i < steps; i++) game.step(dt);
  game.render();
}

const SCENES = {
  // A long corridor with the Warden at the edge of the beam: the cover image.
  corridor(game) {
    const run = longestStraightRun(game.map);
    const start = cellCenter(run.cx, run.cy);
    const { player, warden, flashlight } = game;
    begin(game);
    player.x = start.x - run.dx * 1.2; player.z = start.z - run.dy * 1.2;
    player.yaw = face(run.dx, run.dy);
    player.pitch = -0.04;
    player.nerve = 71; player.fuses = 1; player.stamina = 82;
    flashlight.state.battery = 63;
    const reach = Math.min(run.len * CELL - 4, 8.8);
    warden.pos.x = player.x + run.dx * reach - run.dy * 1.1;
    warden.pos.z = player.z + run.dy * reach + run.dx * 1.1;
    warden.yaw = face(-run.dx, -run.dy);
    warden.state = 'hunt'; warden.memory = 9; warden.lastKnown = { ...game.startCell };
    game.hud.say('Something is standing at the end of the corridor.', 99);
    game.time = 41.3;
    settle(game);
  },
  // A dark hall with a fuse in the beam and two pale eyes in the corner, battery low and flickering.
  hall(game) {
    const hall = game.map.halls[0];
    const { player, warden, flashlight } = game;
    begin(game);
    player.x = hall.x * CELL + 1.8; player.z = hall.y * CELL + 1.8;
    const aim = Math.atan2(-1, -1) - 0.1;
    player.yaw = aim; player.pitch = -0.1;
    player.nerve = 54; player.fuses = 1; player.stamina = 40;
    flashlight.state.battery = 19;
    const fwd = { x: -Math.sin(aim), z: -Math.cos(aim) };
    const fuse = game.pickups.items.find((i) => i.kind === 'fuse');
    fuse.x = player.x + fwd.x * 4.6; fuse.z = player.z + fwd.z * 4.6; fuse.taken = false;
    fuse.mesh.position.set(fuse.x, 0.95, fuse.z); fuse.mesh.visible = true;
    for (const other of game.pickups.items) {
      if (other !== fuse && Math.hypot(other.x - player.x, other.z - player.z) < 3) { other.taken = true; other.mesh.visible = false; }
    }
    const side = aim + 0.62;
    warden.pos.x = player.x - Math.sin(side) * 9.5; warden.pos.z = player.z - Math.cos(side) * 9.5;
    warden.yaw = face(-Math.sin(side) * -1, -Math.cos(side) * -1);
    warden.state = 'hunt'; warden.memory = 9; warden.lastKnown = { ...game.startCell };
    game.hud.say('The beam gutters. Two pale eyes in the corner.', 99);
    game.time = 12.62;
    settle(game);
  },
  // The Warden's grab: it fills the frame, face lit by the beam, and the death screen comes down.
  death(game) {
    const run = longestStraightRun(game.map);
    const start = cellCenter(run.cx, run.cy);
    const { player, flashlight } = game;
    begin(game);
    player.x = start.x; player.z = start.z;
    player.yaw = face(run.dx, run.dy); player.pitch = 0.36;
    player.nerve = 0; player.fuses = 2;
    flashlight.state.battery = 31;
    game.runTime = 143;
    game.die();
    game.time = 9.1;
    settle(game, 80, 0.016);
    player.pitch = 0.36;
    settle(game, 2);
  },
  // Out of the ward: the exit door slides open on grey dawn and the escape screen shows.
  escape(game) {
    const { player, flashlight } = game;
    const ec = cellCenter(game.exitCell.cx, game.exitCell.cy);
    begin(game);
    player.x = ec.x; player.z = 3.2; player.yaw = 0; player.pitch = 0.02;
    player.nerve = 64; player.fuses = 3;
    flashlight.state.battery = 47;
    game.runTime = 187;
    game.escape();
    game.time = 5.5;
    settle(game, 10);
  },
};

export function runShot(game, name) {
  const scene = SCENES[name];
  if (!scene) throw new Error(`unknown shot ${name}`);
  scene(game);
  document.title = `shot-ready ${name}`;
  const gl = game.renderer.getContext();
  const px = new Uint8Array(4);
  gl.readPixels(640, 240, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  document.body.dataset.info = JSON.stringify({ px: [...px], cam: game.camera.position.toArray().map((v) => +v.toFixed(2)), calls: game.renderer.info.render.calls, programs: game.renderer.info.programs.length, glErr: gl.getError(), size: [game.renderer.domElement.width, game.renderer.domElement.height] });
  window.__shotReady = name;
  // Keep presenting the staged frame so the compositor always has a fresh canvas to capture.
  const present = () => { game.render(); requestAnimationFrame(present); };
  requestAnimationFrame(present);
}

export const SHOT_NAMES = Object.keys(SCENES);
export { THREE };
