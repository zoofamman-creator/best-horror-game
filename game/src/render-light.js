// Darkness and light. The darkness is a black sheet over the house; every light cuts its own shape out of it, and
// the shape is whatever its rays reach, so light falls off with distance and stops dead at walls and corners.

import { VIEW_W, VIEW_H, ZOOM, LANTERN, ROOM_LAMP } from './config.js';
import { shapeOfLightFrom } from './sightlines.js';
import { flashAt } from './storm.js';

const SOFT = 0.5; // the sheet is drawn at half size and stretched back, which is what softens every shadow's edge
const EDGE = 8; // and it is a little larger than the view, so its stretched edge never shows
const AMBIENT_RGB = [26, 34, 64];
const FLASH_RGB = [104, 126, 196]; // the house under lightning: cold blue-white, but multiplied, so the floor still shows
const AMBIENT = 'rgb(26,34,64)'; // what the house looks like with no light at all: a cold, near-black plan of itself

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
  const flash = flashAt(state);
  ctx.fillStyle = flash > 0 ? `rgb(${AMBIENT_RGB.map((v, i) => Math.round(v + (FLASH_RGB[i] - v) * flash)).join(',')})` : AMBIENT;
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
  paintMoonSlats(ctx, state);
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

const MOON = [[0, 'rgba(110,140,220,0.5)'], [1, 'rgba(60,80,160,0)']];
const MOON_FLASH = [[0, 'rgba(210,228,255,1)'], [0.5, 'rgba(150,180,255,0.55)'], [1, 'rgba(90,120,220,0)']];

/** Cold light leaking through the boarded windows in long slanted slats: blue against the lantern's amber. */
function paintMoonSlats(ctx, state) {
  const { camera, plan } = state;
  const flash = flashAt(state);
  const seenW = VIEW_W / ZOOM + 200;
  for (const w of plan.windows) {
    if (w.x < camera.x - 120 || w.x > camera.x + seenW) continue;
    const dir = w.down ? 1 : -1;
    const grad = ctx.createLinearGradient(0, w.y, 0, w.y + dir * 190);
    for (const [at, colour] of MOON) grad.addColorStop(at, colour);
    ctx.fillStyle = grad;
    for (let slat = -1; slat <= 1; slat++) {
      const x0 = w.x + slat * 8;
      ctx.beginPath();
      ctx.moveTo(x0 - 3, w.y); ctx.lineTo(x0 + 3, w.y);
      ctx.lineTo(x0 + 3 + 40 + slat * 10, w.y + dir * 190); ctx.lineTo(x0 - 3 + 40 + slat * 10, w.y + dir * 190);
      ctx.closePath(); ctx.fill();
    }
    if (flash > 0) paintFlashShafts(ctx, w, dir, flash);
  }
}

/** Under lightning each window throws three long, hard shafts of white-blue light across the floor. */
function paintFlashShafts(ctx, w, dir, flash) {
  const reach = 330;
  const grad = ctx.createLinearGradient(0, w.y, 0, w.y + dir * reach);
  for (const [at, colour] of MOON_FLASH) grad.addColorStop(at, colour);
  ctx.globalAlpha = flash;
  ctx.fillStyle = grad;
  for (let slat = -1; slat <= 1; slat++) {
    const x0 = w.x + slat * 8;
    ctx.beginPath();
    ctx.moveTo(x0 - 4, w.y); ctx.lineTo(x0 + 4, w.y);
    ctx.lineTo(x0 + 4 + 70 + slat * 16, w.y + dir * reach); ctx.lineTo(x0 - 4 + 70 + slat * 16, w.y + dir * reach);
    ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** A fog tile that wraps: soft grey blobs on near-black, drifted across the beam so the air inside it seems to move. */
function makeFogTile() {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 256;
  const ctx = tile.getContext('2d');
  ctx.fillStyle = 'rgb(70,70,70)';
  ctx.fillRect(0, 0, 256, 256);
  let seed = 11;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 26; i++) {
    const x = rnd() * 256, y = rnd() * 256, r = 34 + rnd() * 52, v = 150 + Math.floor(rnd() * 105);
    for (const [ox, oy] of [[0, 0], [-256, 0], [256, 0], [0, -256], [0, 256]]) {
      const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      g.addColorStop(0, `rgba(${v},${v},${v},0.8)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`);
      ctx.fillStyle = g; ctx.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
  return tile;
}

export function createGlowSheet() {
  const sheet = createDarknessSheet();
  sheet.fog = makeFogTile();
  return sheet;
}

/**
 * The haze: the lit shapes drawn again, bright and warm, on a half-size black sheet, with drifting fog multiplied
 * in and rays of light picked out inside the cone. Stretched up and added over the scene it is the cone as air.
 */
export function paintBeamHaze(glow, state, lanternShapes) {
  const { ctx } = glow;
  const { player, camera } = state;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, glow.canvas.width, glow.canvas.height);
  const scale = ZOOM * SOFT;
  ctx.setTransform(scale, 0, 0, scale, EDGE - camera.x * scale, EDGE - camera.y * scale);
  ctx.globalCompositeOperation = 'lighter';
  for (const lamp of state.lamps) {
    if (lamp.lit) cutLightShape(ctx, lamp.x, lamp.y, lamp.shape, ROOM_LAMP.radius * 0.9, [[0, 'rgba(255,190,110,0.62)'], [0.6, 'rgba(230,130,50,0.3)'], [1, 'rgba(120,50,10,0)']]);
  }
  if (lanternShapes.beam) {
    cutLightShape(ctx, player.x, player.y, lanternShapes.beam, lanternShapes.beamReach, [[0, 'rgba(255,214,150,0.75)'], [0.45, 'rgba(250,170,80,0.5)'], [1, 'rgba(160,80,20,0)']]);
    ctx.save();
    ctx.beginPath(); ctx.moveTo(player.x, player.y);
    for (let i = 0; i < lanternShapes.beam.length; i += 2) ctx.lineTo(lanternShapes.beam[i], lanternShapes.beam[i + 1]);
    ctx.closePath(); ctx.clip();
    for (let k = 0; k < 7; k++) { // rays: thin wedges that breathe at their own pace
      const off = (k / 6 - 0.5) * 2 * LANTERN.halfAngle * 0.9;
      const a = player.aim + off + Math.sin(state.time * 0.6 + k * 1.7) * 0.03;
      const w = 0.035 + 0.02 * ((k * 3) % 4);
      ctx.fillStyle = `rgba(255,224,170,${0.1 + 0.07 * Math.sin(state.time * 1.3 + k * 2.1)})`;
      ctx.beginPath(); ctx.moveTo(player.x, player.y);
      ctx.lineTo(player.x + Math.cos(a - w) * lanternShapes.beamReach, player.y + Math.sin(a - w) * lanternShapes.beamReach);
      ctx.lineTo(player.x + Math.cos(a + w) * lanternShapes.beamReach, player.y + Math.sin(a + w) * lanternShapes.beamReach);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'multiply';
  const tile = glow.fog;
  const half = tile.width * 0.9;
  const driftX = (state.time * 9 + camera.x * 0.5) % half;
  const driftY = (state.time * 4 + camera.y * 0.5) % half;
  for (let y = -driftY - half; y < glow.canvas.height; y += half) for (let x = -driftX - half; x < glow.canvas.width; x += half) ctx.drawImage(tile, x, y, half, half);
  ctx.globalCompositeOperation = 'source-over';
}

/** Adds the haze over the scene (screen space, full size). */
export function layHazeOverScene(ctx, glow, strength) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = strength;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(glow.canvas, -EDGE / SOFT, -EDGE / SOFT, glow.canvas.width / SOFT, glow.canvas.height / SOFT);
  ctx.restore();
}
