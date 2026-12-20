// The player body: look, walk and run with stamina, collision against walls and props, nerve (the health meter),
// fuses carried, and the head bob that drives the camera. No rendering here; game.js moves the camera from this state.
import { PLAYER, NERVE } from './config.js';
import { moveWithCollision } from './collision.js';

export function createPlayer(startPoint) {
  return {
    x: startPoint.x, z: startPoint.z,
    yaw: 0, pitch: 0,
    stamina: PLAYER.staminaMax, winded: false,
    nerve: NERVE.max, fuses: 0,
    moving: false, running: false, bobPhase: 0, stepTimer: 0, stepped: false,
    shake: 0,
  };
}

export function updatePlayer(p, dt, input, boxes) {
  const mouse = input.look;
  const keys = input.keyLook();
  p.yaw -= mouse.dx * PLAYER.mouseSens + keys.yaw * dt * 1.9;
  p.pitch -= mouse.dy * PLAYER.mouseSens + keys.pitch * dt * 1.4;
  p.pitch = Math.max(-1.25, Math.min(1.25, p.pitch));

  const { forward, strafe } = input.axisMove();
  const wantsMove = forward !== 0 || strafe !== 0;
  const wantsRun = wantsMove && (input.isDown('ShiftLeft') || input.isDown('ShiftRight')) && !p.winded;
  if (p.winded && p.stamina > 30) p.winded = false;

  let speed = PLAYER.walk;
  if (wantsRun && p.stamina > 0) {
    speed = PLAYER.run;
    p.stamina = Math.max(0, p.stamina - PLAYER.staminaDrain * dt);
    if (p.stamina === 0) p.winded = true;
  } else {
    p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRegen * (wantsMove ? 0.6 : 1.4) * dt);
  }
  p.running = wantsMove && speed === PLAYER.run;
  p.moving = wantsMove;

  if (wantsMove) {
    const len = Math.hypot(forward, strafe);
    const fx = -Math.sin(p.yaw);
    const fz = -Math.cos(p.yaw);
    const rx = Math.cos(p.yaw);
    const rz = -Math.sin(p.yaw);
    const vx = ((fx * forward + rx * strafe) / len) * speed * dt;
    const vz = ((fz * forward + rz * strafe) / len) * speed * dt;
    moveWithCollision(p, vx, vz, PLAYER.radius, boxes);
    p.bobPhase += dt * (p.running ? 11 : 7);
    p.stepped = false;
    const half = Math.floor(p.bobPhase / Math.PI);
    if (half !== p.stepTimer) { p.stepTimer = half; p.stepped = true; }
  }
  p.shake = Math.max(0, p.shake - dt * 1.6);
}
