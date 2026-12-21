// One frame, in order: the painted house, the things in it, the darkness with every light cut out of it, then what
// shows through the dark (flames, the Guest's eyes, dust in the beam), then film grain and a vignette.

import { VIEW_W, VIEW_H, ZOOM, LANTERN } from './config.js';
import { paintHouseOnce } from './render-house.js';
import { createDarknessSheet, paintDarknessWithLightCutOut, layDarknessOverScene, paintDustInTheBeam } from './render-light.js';
import { paintGuestInTheHouse, paintGuestEyesInTheDark } from './render-guest.js';
import { paintPlayerWithLantern, paintPickupsAndLamps, paintFrontDoor, paintFlames, paintFootstepNoise } from './render-things.js';
import { lanternLightShapes, lanternIsShining } from './lantern.js';
import { hasClearSightline, howLitByCone } from './sightlines.js';

export function createFrameRenderer(canvas, plan) {
  const scene = document.createElement('canvas');
  scene.width = VIEW_W;
  scene.height = VIEW_H;
  return { canvas, ctx: canvas.getContext('2d'), house: paintHouseOnce(plan), scene, sceneCtx: scene.getContext('2d'), sheet: createDarknessSheet(), grain: makeGrainTile() };
}

function makeGrainTile() {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 192;
  const ctx = tile.getContext('2d');
  const image = ctx.createImageData(192, 192);
  let seed = 7;
  for (let i = 0; i < image.data.length; i += 4) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const v = seed >>> 24;
    image.data[i] = image.data[i + 1] = image.data[i + 2] = v;
    image.data[i + 3] = 11;
  }
  ctx.putImageData(image, 0, 0);
  return tile;
}

/** Draws the house as the player sees it right now. The HUD and the end screens are drawn on top by their own files. */
export function renderFrame(renderer, state) {
  const { ctx, sceneCtx, sheet } = renderer;
  const { camera, guest, player } = state;
  const shapes = lanternLightShapes(state);

  const detail = renderer.house.width / state.plan.width;
  sceneCtx.setTransform(1, 0, 0, 1, 0, 0);
  sceneCtx.drawImage(renderer.house, camera.x * detail, camera.y * detail, (VIEW_W / ZOOM) * detail, (VIEW_H / ZOOM) * detail, 0, 0, VIEW_W, VIEW_H);
  sceneCtx.setTransform(ZOOM, 0, 0, ZOOM, -camera.x * ZOOM, -camera.y * ZOOM);
  paintFrontDoor(sceneCtx, state);
  paintPickupsAndLamps(sceneCtx, state);
  paintGuestInTheHouse(sceneCtx, guest, state.time);
  paintPlayerWithLantern(sceneCtx, player);
  sceneCtx.setTransform(1, 0, 0, 1, 0, 0);
  paintDarknessWithLightCutOut(sheet, state, shapes);
  layDarknessOverScene(sceneCtx, sheet);

  const shake = state.jolt > 0 ? state.jolt * 7 : 0;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.translate(Math.sin(state.time * 71) * shake, Math.cos(state.time * 53) * shake);
  ctx.drawImage(renderer.scene, 0, 0);
  ctx.scale(ZOOM, ZOOM);
  ctx.translate(-camera.x, -camera.y);
  paintFlames(ctx, state);
  const litByBeam = lanternIsShining(state) ? howLitByCone(state.plan, player.x, player.y, player.aim, LANTERN.halfAngle, shapes.beamReach, guest.x, guest.y) : 0;
  const eyesShow = Math.hypot(guest.x - player.x, guest.y - player.y) < 460 && hasClearSightline(state.plan, player.x, player.y, guest.x, guest.y);
  paintGuestEyesInTheDark(ctx, guest, litByBeam, eyesShow, state.time);
  paintDustInTheBeam(ctx, state, shapes);
  paintFootstepNoise(ctx, state);
  ctx.restore();
  paintGrainAndVignette(renderer, state);
}

function paintGrainAndVignette(renderer, state) {
  const { ctx } = renderer;
  const ox = Math.floor((state.time * 997) % 192);
  const oy = Math.floor((state.time * 613) % 192);
  for (let y = -oy; y < VIEW_H; y += 192) for (let x = -ox; x < VIEW_W; x += 192) ctx.drawImage(renderer.grain, x, y);
  const vignette = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.35, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.72);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.7)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (state.jolt > 0.05) { // the frame is quiet, and then not
    ctx.fillStyle = `rgba(244,167,60,${Math.min(0.22, state.jolt * 0.16)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}
