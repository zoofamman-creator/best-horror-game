// You: walking or creeping through the house, bumping into walls and furniture, aiming the lantern with the mouse,
// and making noise. Walking is the reason to stop: each step can be heard once the Guest has learned your step.

import { PLAYER, CREAK, VIEW_W, VIEW_H, ZOOM } from './config.js';
import { isBlockedForWalking } from './house-plan.js';

export function createPlayer(plan) {
  return { x: plan.playerStart.x, y: plan.playerStart.y, aim: -Math.PI / 2, moving: false, creeping: false, pulse: PLAYER.startPulse, mercy: 0, stepTimer: 0, stride: 0 };
}

/** Moves the player from the held keys, one axis at a time so walls can be slid along, and leaves a noise per step. */
export function walkCreepAndMakeNoise(state, input, dt) {
  const p = state.player;
  let mx = (input.isDown('KeyD') || input.isDown('ArrowRight') ? 1 : 0) - (input.isDown('KeyA') || input.isDown('ArrowLeft') ? 1 : 0);
  let my = (input.isDown('KeyS') || input.isDown('ArrowDown') ? 1 : 0) - (input.isDown('KeyW') || input.isDown('ArrowUp') ? 1 : 0);
  p.creeping = input.isDown('ShiftLeft') || input.isDown('ShiftRight');
  const length = Math.hypot(mx, my);
  p.moving = false;
  if (length > 0) {
    const speed = (p.creeping ? PLAYER.creepSpeed : PLAYER.walkSpeed) * dt;
    mx = (mx / length) * speed;
    my = (my / length) * speed;
    if (!isBlockedForWalking(state.plan, p.x + mx, p.y, PLAYER.radius)) { p.x += mx; p.moving = true; }
    if (!isBlockedForWalking(state.plan, p.x, p.y + my, PLAYER.radius)) { p.y += my; p.moving = true; }
  }
  aimLanternAtMouse(state, input);
  if (p.moving) p.stride += dt * (p.creeping ? 5 : 11);
  if (p.moving && !p.creeping) {
    p.stepTimer -= dt;
    if (p.stepTimer <= 0) {
      p.stepTimer = PLAYER.stepEvery;
      state.noise = { x: p.x, y: p.y, radius: PLAYER.walkNoiseRadius, at: state.time };
      state.sounds.push('step');
    }
  } else {
    p.stepTimer = Math.min(p.stepTimer, 0.12);
  }
  stepOnLooseBoards(state, p, dt);
  if (p.mercy > 0) p.mercy -= dt;
}

/** Turns the lantern toward the mouse pointer (the view is centred on the camera, not the player). */
export function aimLanternAtMouse(state, input) {
  const p = state.player;
  const wx = input.mouseX / ZOOM + state.camera.x;
  const wy = input.mouseY / ZOOM + state.camera.y;
  if (Math.hypot(wx - p.x, wy - p.y) > 6) p.aim = Math.atan2(wy - p.y, wx - p.x);
}

/** Keeps the player near the middle of the view without showing past the edge of the house. */
export function followPlayerWithCamera(state) {
  const { plan, player, camera } = state;
  const seenW = VIEW_W / ZOOM;
  const seenH = VIEW_H / ZOOM;
  camera.x = Math.max(0, Math.min(plan.width - seenW, player.x - seenW / 2));
  camera.y = Math.max(0, Math.min(plan.height - seenH, player.y - seenH / 2));
}

/** A loose board cries out under any step, creeping or not, about twice a second while you stay on it. */
function stepOnLooseBoards(state, p, dt) {
  p.creakTimer = Math.max(0, (p.creakTimer ?? 0) - dt);
  if (!p.moving || p.creakTimer > 0) return;
  for (const board of state.plan.creaks) {
    if (p.x > board.x && p.x < board.x + board.w && p.y > board.y && p.y < board.y + board.h) {
      p.creakTimer = 0.9;
      state.noise = { x: p.x, y: p.y, radius: CREAK.radius, at: state.time, kind: 'creak' };
      state.sounds.push('creak');
      state.stats.creaks += 1;
      return;
    }
  }
}
