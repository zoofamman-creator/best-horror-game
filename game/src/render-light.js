// Darkness and light. The darkness is a black sheet over the house; every light cuts its own shape out of it, and
// the shape is whatever its rays reach, so light falls off with distance and stops dead at walls and corners.

import { VIEW_W, VIEW_H, ZOOM, LANTERN, ROOM_LAMP } from './config.js';
import { shapeOfLightFrom } from './sightlines.js';

const SOFT = 0.5; // the sheet is drawn at half size and stretched back, which is what softens every shadow's edge
const EDGE = 8; // and it is a little larger than the view, so its stretched edge never shows
const AMBIENT = 'rgb(17,24,46)'; // what the house looks like with no light at all: a cold, near-black plan of itself

const BEAM = [[0, 'rgba(255,232,184,1)'], [0.3, 'rgba(252,184,96,0.92)'], [0.72, 'rgba(196,110,36,0.5)'], [1, 'rgba(80,36,8,0)']];
const SPILL = [[0, 'rgba(255,204,130,0.8)'], [1, 'rgba(120,60,16,0)']];
const LAMP = [[0, 'rgba(255,222,160,1)'], [0.45, 'rgba(232,150,66,0.62)'], [1, 'rgba(90,40,8,0)']];
const DAWN_REACH = 300; // daylight gets this far into the house, and the Guest comes no nearer than that
const DAWN = [[0, 'rgba(226,232,244,1)'], [0.6, 'rgba(150,160,180,0.5)'], [1, 'rgba(60,66,80,0)']];

export function createDarknessSheet() {
  const canvas = document.createElement('canvas');
  canvas.width = VIEW_W * SOFT + EDGE * 2;
  canvas.height = VIEW_H * SOFT + EDGE * 2;
  return { canvas, ctx: canvas.getContext('2d') };
}

function cutLightShape(ctx, ox, oy, points, reach, falloff) {
  const gradient = ctx.createRadialGradient(ox, oy, 0, ox, oy, Math.max(1, reach));
  for (const [at, colour] of falloff) gradient.addColorStop(at, colour);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.closePath();
  ctx.fill();
}

/** Fills the sheet with darkness, then adds the lantern beam, the glow at your feet, each burning lamp and the dawn. */
export function paintDarknessWithLightCutOut(sheet, state, lanternShapes) {
  const { ctx } = sheet;
  const { player, camera } = state;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = AMBIENT;
  ctx.fillRect(0, 0, sheet.canvas.width, sheet.canvas.height);
  const scale = ZOOM * SOFT;
  ctx.setTransform(scale, 0, 0, scale, EDGE - camera.x * scale, EDGE - camera.y * scale);
  ctx.globalCompositeOperation = 'lighter';
  for (const lamp of state.lamps) {
    if (!lamp.lit) continue;
    const guttering = lamp.burn < 5 ? 0.7 + 0.3 * Math.abs(Math.sin(state.time * 13 + lamp.x)) : 0.97 + 0.03 * Math.sin(state.time * 9 + lamp.x);
    cutLightShape(ctx, lamp.x, lamp.y, lamp.shape, ROOM_LAMP.radius * guttering, LAMP);
  }
  cutLightShape(ctx, player.x, player.y, lanternShapes.spill, lanternShapes.spillReach, SPILL);
  if (lanternShapes.beam) cutLightShape(ctx, player.x, player.y, lanternShapes.beam, lanternShapes.beamReach, BEAM);
  if (state.dawn > 0) {
    const door = state.plan.frontDoor;
    const ox = door.x + door.w / 2;
    const oy = door.y - 3;
    state.dawnShape ??= shapeOfLightFrom(state.plan, ox, oy, -Math.PI + 0.05, -0.05, DAWN_REACH, 160);
    ctx.globalAlpha = state.dawn;
    cutLightShape(ctx, ox, oy, state.dawnShape, DAWN_REACH, DAWN);
    ctx.globalAlpha = 1;
  }
}

/** Lays the sheet over the painted scene: everything is multiplied by the light that reaches it. */
export function layDarknessOverScene(sceneCtx, sheet) {
  sceneCtx.globalCompositeOperation = 'multiply';
  sceneCtx.imageSmoothingEnabled = true;
  sceneCtx.drawImage(sheet.canvas, -EDGE / SOFT, -EDGE / SOFT, sheet.canvas.width / SOFT, sheet.canvas.height / SOFT);
  sceneCtx.globalCompositeOperation = 'source-over';
}

/** Dust hanging in the beam: motes show only inside the lit shape, so the cone reads as a volume of air. */
export function paintDustInTheBeam(ctx, state, lanternShapes) {
  const beam = lanternShapes.beam;
  if (!beam) return;
  const { player } = state;
  const rays = beam.length / 2 - 1;
  ctx.fillStyle = 'rgba(255,214,150,0.5)';
  for (let i = 0; i < 90; i++) {
    const across = (i * 0.618 + state.time * 0.004 * ((i % 5) - 2)) % 1;
    const along = 0.12 + ((i * 0.377 + state.time * 0.012) % 0.82);
    const ray = Math.max(0, Math.min(rays, Math.round((across < 0 ? across + 1 : across) * rays)));
    const reach = Math.hypot(beam[ray * 2] - player.x, beam[ray * 2 + 1] - player.y);
    const d = along * lanternShapes.beamReach;
    if (d > reach - 14) continue;
    const angle = player.aim + ((ray / rays) * 2 - 1) * LANTERN.halfAngle;
    const size = 1 + (i % 3) * 0.5;
    ctx.globalAlpha = 0.55 * (1 - along);
    ctx.fillRect(player.x + Math.cos(angle) * d, player.y + Math.sin(angle) * d, size, size);
  }
  ctx.globalAlpha = 1;
}
/** One path made of every lit shape (beam, burning lamps, dawn): clip to it and only what stands in light is drawn. */
export function traceEveryLitShape(ctx, state, lanternShapes) {
  const add = (ox, oy, points) => {
    ctx.moveTo(ox, oy);
    for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath();
  };
  ctx.beginPath();
  if (lanternShapes.beam) add(state.player.x, state.player.y, lanternShapes.beam);
  for (const lamp of state.lamps) if (lamp.lit) add(lamp.x, lamp.y, lamp.shape);
  if (state.dawn > 0 && state.dawnShape) add(state.plan.frontDoor.x + state.plan.frontDoor.w / 2, state.plan.frontDoor.y - 3, state.dawnShape);
}
