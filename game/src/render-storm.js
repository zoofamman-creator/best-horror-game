// How lightning looks: the forked bolt seen between window planks, the long shadows it throws, the cold wash over the
// frame, and the plate that names it. The light it floods the house with is in render-light.js; the rules are in storm.js.

import { VIEW_W, VIEW_H, PALETTE } from './config.js';
import { MONO, SERIF } from './hud-parts.js';
import { flashAt } from './storm.js';

function seededRandom(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/** A jagged line from a to b: the middle is pushed sideways, then each half is split again. */
function jag(rnd, a, b, spread, depth) {
  if (depth === 0) return [a, b];
  const mid = { x: (a.x + b.x) / 2 + (rnd() - 0.5) * spread, y: (a.y + b.y) / 2 + (rnd() - 0.5) * spread * 0.3 };
  return [...jag(rnd, a, mid, spread / 1.9, depth - 1).slice(0, -1), ...jag(rnd, mid, b, spread / 1.9, depth - 1)];
}

/** The whole bolt for a seed: one trunk from the top edge and forks that leave it, as lists of points. */
export function buildBolt(seed, x, length = 470, calm = false) {
  const rnd = seededRandom(seed);
  const trunk = jag(rnd, { x, y: -10 }, { x: x + (rnd() - 0.5) * (calm ? 30 : 160), y: length }, calm ? 44 : 120, 6);
  const forks = [];
  for (const at of [0.22, 0.42, 0.6]) {
    const from = trunk[Math.floor(at * (trunk.length - 1))];
    const side = calm || rnd() < 0.5 ? -1 : 1; // over an end screen every fork leans left, away from the text
    forks.push(jag(rnd, from, { x: from.x + side * (90 + rnd() * 120), y: from.y + 110 + rnd() * 120 }, 60, 4));
  }
  return { trunk, forks };
}

function stroke(ctx, points) {
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
}

/** Draws the bolt in screen space, with the window planks it is seen between laid over its upper part. */
export function paintLightningBolt(ctx, state) {
  const s = state.storm;
  const flash = flashAt(state);
  if (flash <= 0) return;
  const bolt = (state.boltShape ??= {});
  const calm = state.mode === 'dead' || state.mode === 'escaped'; // the end screens keep their text clear of the bolt
  const key = `${s.seed}:${s.boltX}:${calm}`;
  if (bolt.key !== key) Object.assign(bolt, { key }, buildBolt(s.seed, s.boltX, 470, calm));
  const alpha = Math.min(1, flash * 1.25);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const wash = ctx.createRadialGradient(s.boltX, 0, 0, s.boltX, 0, 420); // the sky, white where it split
  wash.addColorStop(0, `rgba(215,230,255,${0.55 * alpha})`);
  wash.addColorStop(1, 'rgba(120,150,255,0)');
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, VIEW_W, 460);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const [width, colour] of [[26, 'rgba(110,150,255,0.16)'], [12, 'rgba(160,195,255,0.36)']]) {
    ctx.lineWidth = width; ctx.strokeStyle = colour; ctx.globalAlpha = alpha;
    stroke(ctx, bolt.trunk); bolt.forks.forEach((f) => stroke(ctx, f));
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = 'rgb(236,245,255)'; ctx.lineWidth = 5; stroke(ctx, bolt.trunk);
  ctx.lineWidth = 2.6; bolt.forks.forEach((f) => stroke(ctx, f));
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; stroke(ctx, bolt.trunk);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(8,8,14,0.93)'; // three nailed planks, so the bolt is seen through a boarded window
  for (let i = 0; i < (calm ? 0 : 3); i++) {
    ctx.save();
    ctx.translate(s.boltX - 120 + i * 120, 20 + i * 34); ctx.rotate(-0.16 + i * 0.1);
    ctx.fillRect(-120, -7, 240, 14);
    ctx.restore();
  }
  ctx.restore();
}

/** The cold wash over the whole frame, kept light so the details under it stay legible. */
export function paintStormWash(ctx, state, strength = 0.1) {
  const flash = flashAt(state);
  if (flash <= 0) return;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = `rgba(165,195,255,${flash * strength})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.restore();
}

/** How far the screen should shake right now: a hard flinch on the strike, gone as it fades. */
export function stormShake(state) {
  return flashAt(state) * 9;
}

/** Long stretched shadows of whoever stands in the house, thrown away from the side the bolt is on. Drawn in world space. */
export function paintLongShadows(ctx, state, figures) {
  const flash = flashAt(state);
  if (flash <= 0) return;
  const cam = state.camera;
  ctx.save();
  for (const f of figures) {
    const lean = Math.max(-0.7, Math.min(0.7, ((f.x - cam.x) * 2 - state.storm.boltX) / 700)); // the bolt is left of it: the shadow falls right
    const tipX = f.x + lean * 150, tipY = f.y + 130;
    ctx.fillStyle = `rgba(4,6,16,${0.6 * flash})`;
    ctx.beginPath();
    ctx.moveTo(f.x - 11, f.y + 6); ctx.lineTo(f.x + 11, f.y + 6);
    ctx.lineTo(tipX + 3, tipY); ctx.lineTo(tipX - 3, tipY);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(f.x, f.y + 8, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export const STORM_CAPTION = { title: 'LIGHTNING', line: 'the house flashes, you are seen, it is seen' };
const CAPTION_AT = { play: { x: 16, y: 106 }, paused: { x: 16, y: 106 }, dead: { x: 8, y: 8 }, escaped: { x: 8, y: 340 } };
export const CAPTION_SIZE = { w: 440, h: 76 };

/** Where the caption plate sits for this screen, or null when no strike is showing. */
export function stormCaptionRect(state) {
  if (flashAt(state) <= 0 && state.time - state.storm.at > 2.2) return null;
  const at = CAPTION_AT[state.mode];
  return at ? { ...at, ...CAPTION_SIZE } : null;
}

/** The plate that names the strike. It stays 2 s after the flash, so the sentence can be read. */
export function paintStormCaption(ctx, state) {
  const r = stormCaptionRect(state);
  if (!r) return;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = 'rgba(4,6,16,0.9)';
  ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 7); ctx.fill();
  ctx.strokeStyle = '#a9c4ff'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = `700 30px ${MONO}`; ctx.fillStyle = '#e6f0ff';
  ctx.fillText('⚡ ' + STORM_CAPTION.title, r.x + 14, r.y + 34);
  ctx.font = `italic 600 21px ${SERIF}`; ctx.fillStyle = PALETTE.bone;
  ctx.fillText(STORM_CAPTION.line, r.x + 14, r.y + 62, r.w - 24);
  ctx.restore();
}
