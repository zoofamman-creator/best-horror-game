// How the Listener looks: low, pale, blind. It crawls on long arms with no face at all, only a pair of huge ears
// turned toward whatever it last heard. Drawn twice like the Guest: a black shape in the dark, and its true colours
// only inside the shapes your lights reach. A ring of sound shows where it is listening.

import { PALETTE } from './config.js';

export const LISTENER_HEIGHT = 74;
const INK = '#030409';
const SKIN = '#c9bfae';

function paintCrawler(ctx, l, time, inFull) {
  const sway = Math.sin(l.stride * 1.4) * 3;
  const reach = Math.sin(l.stride * 1.4 + 1.4);
  ctx.save();
  ctx.translate(l.x, l.y + 10);
  ctx.scale(l.facing * 1.55, 1.55);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const body = inFull ? '#b8ab96' : INK;
  ctx.strokeStyle = inFull ? '#7a6e5c' : INK; ctx.lineWidth = 5.5; // four long limbs
  for (const [bx, phase] of [[-14, 0], [-6, 1.6], [12, 3.1], [20, 4.7]]) {
    const lift = Math.sin(l.stride * 1.4 + phase);
    ctx.beginPath(); ctx.moveTo(bx, -16); ctx.lineTo(bx + 8 + lift * 7, -8 + Math.max(0, lift) * -5); ctx.lineTo(bx + 14 + lift * 11, 0); ctx.stroke();
  }
  ctx.fillStyle = body; // the hunched back, ridged
  ctx.beginPath(); ctx.moveTo(-26, -8); ctx.quadraticCurveTo(-18, -40 + sway, 8, -30); ctx.quadraticCurveTo(28, -26, 30, -12); ctx.quadraticCurveTo(0, -6, -26, -8); ctx.fill();
  if (inFull) { ctx.strokeStyle = SKIN; ctx.lineWidth = 1.6; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-18 + i * 7, -24 + Math.abs(i - 2) * 2); ctx.lineTo(-18 + i * 7, -14); ctx.stroke(); } }
  ctx.fillStyle = body; // the head: a smooth blank ovoid, thrust forward
  ctx.beginPath(); ctx.ellipse(34, -18 + reach, 12, 9, 0.2, 0, Math.PI * 2); ctx.fill();
  const earTurn = l.mode === 'comes' ? 1 : 0.55 + 0.2 * Math.sin(time * 3);
  for (const side of [-1, 1]) { // ears: wide, thin and turned to the sound
    ctx.fillStyle = inFull ? '#d6c5b0' : INK;
    ctx.beginPath(); ctx.moveTo(30, -22 + reach); ctx.quadraticCurveTo(26 - side * 3, -52 * earTurn - 8 * side, 40, -48 * earTurn + side * 4); ctx.quadraticCurveTo(42, -30, 36, -22 + reach); ctx.fill();
  }
  if (inFull) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.ellipse(40, -17 + reach, 4, 2, 0, 0, Math.PI * 2); ctx.fill(); }
  else { ctx.fillStyle = 'rgba(159,208,255,0.55)'; ctx.beginPath(); ctx.arc(39, -18 + reach, 1.6, 0, Math.PI * 2); ctx.fill(); } // a faint cold glint where eyes would be
  ctx.restore();
}

export function paintListenerSilhouette(ctx, state) { paintCrawler(ctx, state.listener, state.time, false); }
export function paintListenerWhereLightReachesIt(ctx, state) { paintCrawler(ctx, state.listener, state.time, true); }

/** The ring it listens with, drawn while it is coming to a sound. */
export function paintListeningRing(ctx, state) {
  const l = state.listener;
  if (!l.awake) return;
  const pulse = (state.time * 0.9) % 1;
  ctx.strokeStyle = 'rgba(159,208,255,0.55)'; ctx.lineWidth = 2;
  ctx.globalAlpha = (1 - pulse) * (l.mode === 'comes' ? 0.9 : 0.35);
  ctx.beginPath(); ctx.arc(l.x, l.y - 6, 20 + pulse * 70, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 1;
}
