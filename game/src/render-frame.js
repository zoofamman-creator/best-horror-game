// One frame, in order: the painted house and what lies in it, the darkness with every light cut out of it, then
// what stands in the dark (the route, the Guest, you, the flames, dust in the beam), then film grain and a vignette.

import { VIEW_W, VIEW_H, ZOOM } from './config.js';
import { paintHouseOnce } from './render-house.js';
import { createDarknessSheet, createGlowSheet, paintBeamHaze, layHazeOverScene, paintDarknessWithLightCutOut, layDarknessOverScene, paintDustInTheBeam, traceEveryLitShape } from './render-light.js';
import { paintGuestSilhouetteInTheDark, paintGuestWhereLightReachesIt, paintShadowTheGuestCasts } from './render-guest.js';
import { paintListenerSilhouette, paintListenerWhereLightReachesIt, paintListeningRing } from './render-listener.js';
import { paintPlayerStanding } from './render-player.js';
import { paintPickupsAndLamps, paintLooseBoards, paintFrontDoor, paintFlames, paintFootstepNoise } from './render-things.js';
import { paintRouteOutOfItsSight } from './render-route.js';
import { lanternLightShapes, lanternIsShining } from './lantern.js';
import { youCanMakeOutTheGuest } from './guest.js';
import { hasClearSightline } from './sightlines.js';
import { flashRevealsBetween } from './storm.js';
import { youCanMakeOutTheWidow } from './widow.js';
import { youCanMakeOutTheGrin } from './grin.js';
import { paintWidowFigure } from './render-widow.js';
import { paintCeilingGrin } from './render-grin.js';
import { paintLightningBolt, paintStormWash, stormShake, paintLongShadows } from './render-storm.js';

export function createFrameRenderer(canvas, plan) {
  const scene = document.createElement('canvas');
  scene.width = VIEW_W;
  scene.height = VIEW_H;
  return { canvas, ctx: canvas.getContext('2d'), house: paintHouseOnce(plan), scene, sceneCtx: scene.getContext('2d'), sheet: createDarknessSheet(), glow: createGlowSheet(), grain: makeGrainTile() };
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

/** The Guest as the dark and the light together show it: a silhouette, then the lit part of it over that. */
function paintGuestHalfSeen(ctx, state, lanternShapes) {
  paintGuestSilhouetteInTheDark(ctx, state);
  ctx.save();
  traceEveryLitShape(ctx, state, lanternShapes);
  ctx.clip();
  paintGuestWhereLightReachesIt(ctx, state);
  ctx.restore();
}

/** The Listener, only once it is awake and nothing solid stands between you and it. */
function paintListenerHalfSeen(ctx, state, lanternShapes) {
  const { listener, player } = state;
  if (!listener.awake) return;
  paintListeningRing(ctx, state);
  const flashShows = flashRevealsBetween(state, listener, player);
  if (!flashShows && (Math.hypot(listener.x - player.x, listener.y - player.y) > 560 || !hasClearSightline(state.plan, player.x, player.y, listener.x, listener.y))) return;
  paintListenerSilhouette(ctx, state);
  ctx.save();
  traceEveryLitShape(ctx, state, lanternShapes);
  ctx.clip();
  paintListenerWhereLightReachesIt(ctx, state);
  ctx.restore();
}

/** Every ceiling hatch near the screen: whole where you can make out what is in it, a pair of red points where you cannot. */
function paintTheHatches(ctx, state) {
  const { camera } = state;
  for (const g of state.grins) {
    if (g.x < camera.x - 80 || g.x > camera.x + VIEW_W / ZOOM + 80 || g.y < camera.y - 80 || g.y > camera.y + VIEW_H / ZOOM + 80) continue;
    const lunge = g.mode === 'lunge' ? Math.min(1, Math.max(0, 1 - g.timer / 0.3)) : g.mode === 'drawn' ? 0.5 : 0;
    paintCeilingGrin(ctx, g, state.time, youCanMakeOutTheGrin(state, g) || g.mode === 'drawn', lunge, g.mode === 'lunge' ? 1 : 0.7);
  }
}

/** Draws the house as the player sees it right now. The HUD, tags and end screens are drawn on top by their own files. */
export function renderFrame(renderer, state) {
  const { ctx, sceneCtx, sheet } = renderer;
  const { camera, guest, player } = state;
  const shapes = lanternLightShapes(state);
  const shining = lanternIsShining(state);
  const guestShows = youCanMakeOutTheGuest(state);

  const detail = renderer.house.width / state.plan.width;
  sceneCtx.setTransform(1, 0, 0, 1, 0, 0);
  sceneCtx.drawImage(renderer.house, camera.x * detail, camera.y * detail, (VIEW_W / ZOOM) * detail, (VIEW_H / ZOOM) * detail, 0, 0, VIEW_W, VIEW_H);
  sceneCtx.setTransform(ZOOM, 0, 0, ZOOM, -camera.x * ZOOM, -camera.y * ZOOM);
  paintFrontDoor(sceneCtx, state);
  paintLooseBoards(sceneCtx, state);
  paintPickupsAndLamps(sceneCtx, state);
  if (guestShows && shining) paintShadowTheGuestCasts(sceneCtx, guest, player.x, player.y);
  paintLongShadows(sceneCtx, state, [player, ...(guestShows ? [guest] : []), ...(state.listener.awake && flashRevealsBetween(state, state.listener, player) ? [state.listener] : [])]);
  sceneCtx.setTransform(1, 0, 0, 1, 0, 0);
  paintDarknessWithLightCutOut(sheet, state, shapes);
  layDarknessOverScene(sceneCtx, sheet);
  paintBeamHaze(renderer.glow, state, shapes);
  layHazeOverScene(sceneCtx, renderer.glow, 0.85);

  const shake = (state.jolt > 0 ? state.jolt * 7 : 0) + stormShake(state);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.translate(Math.sin(state.time * 71) * shake, Math.cos(state.time * 53) * shake);
  ctx.drawImage(renderer.scene, 0, 0);
  ctx.scale(ZOOM, ZOOM);
  ctx.translate(-camera.x, -camera.y);
  paintRouteOutOfItsSight(ctx, state);
  paintTheHatches(ctx, state);
  const guestIsBehindYou = guest.y <= player.y; // whoever stands lower on the floor is drawn in front
  if (guestShows && guestIsBehindYou) paintGuestHalfSeen(ctx, state, shapes);
  paintPlayerStanding(ctx, player, shining);
  if (guestShows && !guestIsBehindYou) paintGuestHalfSeen(ctx, state, shapes);
  paintListenerHalfSeen(ctx, state, shapes);
  if (youCanMakeOutTheWidow(state)) paintWidowFigure(ctx, state.widow, state.time, state.widow.mode === 'lunge');
  paintFlames(ctx, state);
  paintDustInTheBeam(ctx, state, shapes);
  paintFootstepNoise(ctx, state);
  ctx.restore();
  paintStormWash(ctx, state);
  paintLightningBolt(ctx, state);
  paintGrainAndVignette(renderer, state);
}

function paintGrainAndVignette(renderer, state) {
  const { ctx } = renderer;
  const ox = Math.floor((state.time * 997) % 192);
  const oy = Math.floor((state.time * 613) % 192);
  for (let y = -oy; y < VIEW_H; y += 192) for (let x = -ox; x < VIEW_W; x += 192) ctx.drawImage(renderer.grain, x, y);
  const vignette = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.4, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.75);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.74)'); // deeper corners: the dark is closer than the walls
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  paintDreadNearGuest(ctx, state);
  if (state.jolt > 0.05) { // the frame is quiet, and then not
    ctx.fillStyle = `rgba(244,167,60,${Math.min(0.22, state.jolt * 0.16)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

/** The nearer the Guest, the tighter and redder the edges close in, pulsing like a heartbeat that speeds up. */
function paintDreadNearGuest(ctx, state) {
  const { guest, player } = state;
  const dist = Math.hypot(guest.x - player.x, guest.y - player.y);
  const near = Math.max(0, Math.min(1, 1 - dist / 260));
  if (near <= 0.02) return;
  const beat = Math.pow(Math.max(0, Math.sin(state.time * (3 + near * 7))), 6); // a sharp thump
  const inner = VIEW_H * (0.5 - 0.22 * near - 0.05 * beat);
  const dread = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, Math.max(40, inner), VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.62);
  dread.addColorStop(0, 'rgba(60,0,0,0)');
  dread.addColorStop(1, `rgba(40,0,0,${Math.min(0.85, 0.3 + near * 0.45 + beat * 0.15)})`);
  ctx.fillStyle = dread;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}
