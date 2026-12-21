// How the Widow looks: pale, hunched, long-limbed, in a tattered white gown, long black hair streaming in wavy
// strands, huge black hollow eyes and a grotesquely wide mouth full of jagged teeth streaked dark red. Everything is
// drawn from curves and polygons; head units: the face is 68 wide and 92 tall at scale 1, centred on (0, 0).

export const WIDOW_HEIGHT = 150;
const BONE = '#ddd5c8';
const SHADE = '#a79d93';
const INK = '#050306';

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/** Wavy strands of black hair that leave the crown and stream down and out, each a pair of quadratic curves. */
function paintHair(ctx, time, count, spread, length, width, flow) {
  const r = rng(77);
  ctx.strokeStyle = INK; ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const a = Math.PI * (1.05 + (i / (count - 1)) * 0.9) + (r() - 0.5) * 0.2; // fanned over the crown
    const sx = Math.cos(a) * 30 * spread, sy = -4 + Math.sin(a) * 40;
    const len = length * (0.6 + r() * 0.6);
    const side = Math.cos(a) > 0 ? 1 : -1;
    const sway = Math.sin(time * 2.2 + i * 1.3) * 10 * flow;
    const mx = sx + side * len * 0.35 + sway, my = sy + len * 0.25;
    const ex = sx + side * len * 0.55 - sway * 0.6 + (r() - 0.5) * 30, ey = sy + len;
    const wd = width * (0.6 + r() * 0.9);
    for (const [pass, colour, extra] of [[0, 'rgba(120,135,190,0.55)', 2.4], [1, INK, 0]]) { // a cold rim of light, then the black strand
      ctx.strokeStyle = colour; ctx.lineWidth = wd + extra;
      ctx.beginPath(); ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(mx + side * 22, my - 10, mx, my);
      ctx.quadraticCurveTo(mx - side * 26, my + len * 0.35, ex, ey);
      ctx.stroke();
    }
  }
}

/** The mouth: a huge dark gape, wider than the eyes, a polygon of triangular teeth around its rim, red streaks down it. */
function paintGape(ctx, open, time) {
  const depth = 40 + open * 30;
  ctx.fillStyle = '#12040a';
  ctx.beginPath();
  ctx.moveTo(-25, 8);
  ctx.quadraticCurveTo(-34, 8 + depth * 1.05, 0, 10 + depth * 1.15);
  ctx.quadraticCurveTo(34, 8 + depth * 1.05, 25, 8);
  ctx.quadraticCurveTo(0, 0, -25, 8);
  ctx.fill();
  ctx.fillStyle = '#e9e0c8'; // upper teeth along the top rim, long fangs toward the corners
  const teeth = 12;
  ctx.beginPath(); ctx.moveTo(-25, 8);
  for (let i = 0; i < teeth; i++) {
    const x = -23 + (i / (teeth - 1)) * 46;
    const y = 6.5 + 1.5 * (1 - Math.abs(x) / 25) * -1 + 3.2 * (1 - (x / 25) ** 2) * 0 ;
    const h = 8 + 9 * Math.abs(Math.sin(i * 2.1 + 0.6)) + (Math.abs(x) > 14 ? 3 : 0);
    ctx.lineTo(x - 2.2, y); ctx.lineTo(x + 0.2, y + h); ctx.lineTo(x + 2.2, y);
  }
  ctx.lineTo(25, 8); ctx.closePath(); ctx.fill();
  const lowY = (x) => 8 + depth * 1.1 * (1 - (x / 27) ** 2); // the lower rim follows the curve of the jaw
  for (let i = 0; i < 9; i++) { // the lower teeth, each its own triangle standing up out of the jaw
    const x = -20 + i * 5; const y = lowY(x) - 1; const h = 6 + 7 * Math.abs(Math.sin(i * 1.7 + 2));
    ctx.beginPath(); ctx.moveTo(x - 2, y); ctx.lineTo(x + 0.3, y - h); ctx.lineTo(x + 2, y); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = '#8f1215'; ctx.lineCap = 'round'; ctx.lineWidth = 1.5; // dark red streaks, from the gums into the throat
  for (let i = 0; i < 6; i++) {
    const x = -18 + i * 7.2;
    ctx.beginPath(); ctx.moveTo(x, 12 + (i % 2) * 4); ctx.quadraticCurveTo(x + Math.sin(i * 2) * 5, 22 + depth * 0.3, x + (i % 2 ? 4 : -4), 14 + depth * (0.45 + 0.08 * (i % 3))); ctx.stroke();
  }
  ctx.lineWidth = 2.2; ctx.strokeStyle = '#7a0d10'; // drips from the lower lip down over the chin
  for (const x of [-12, 3, 14]) { ctx.beginPath(); ctx.moveTo(x, lowY(x)); ctx.quadraticCurveTo(x + 3, lowY(x) + 10, x - 1, lowY(x) + 22 + Math.sin(time * 3 + x) * 3); ctx.stroke(); }
}

/** The head: hair behind, the long pale face, black hollow eyes, slit nose, the gape. `open` 0..1 is how far it screams. */
export function paintWidowHead(ctx, time, open = 0.5, lit = true) {
  paintHair(ctx, time, 26, 1, 150, 3.2, 1);
  ctx.fillStyle = lit ? BONE : '#17151a';
  ctx.beginPath(); ctx.ellipse(0, 0, 34, 46, 0, 0, Math.PI * 2); ctx.fill();
  if (lit) {
    ctx.fillStyle = SHADE; ctx.beginPath(); ctx.ellipse(-20, 6, 12, 36, 0.1, 0, Math.PI * 2); ctx.fill(); // one side in shadow
    ctx.fillStyle = BONE; ctx.beginPath(); ctx.ellipse(2, 0, 30, 44, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = INK; // eyes: huge, black, hollow, tilted down toward the nose
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(side * 14, -14, 9, 13, side * 0.28, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(235,235,255,0.85)'; for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(side * 14 + 2, -19, 1.8, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = INK; for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(side * 3, 0, 1.6, 3, side * 0.3, 0, Math.PI * 2); ctx.fill(); } // nose
  ctx.strokeStyle = '#8a1214'; ctx.lineWidth = 1.4; // a streak of old blood under each eye
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(side * 16, -3); ctx.quadraticCurveTo(side * 19, 4, side * 15, 10); ctx.stroke(); }
  paintGape(ctx, open, time);
  ctx.fillStyle = INK; // a lock of hair across the brow, over the face
  ctx.beginPath(); ctx.moveTo(-34, -22); ctx.quadraticCurveTo(-6, -64, 34, -28); ctx.quadraticCurveTo(0, -36, -34, -22); ctx.fill();
}

/** The whole Widow in the house: hunched in a tattered gown with arms that hang to its knees, head thrust forward. */
export function paintWidowFigure(ctx, w, time, lunging) {
  const sway = Math.sin(w.stride * 2) * 3;
  ctx.save();
  ctx.translate(w.x, w.y + 6);
  ctx.scale(w.facing * 0.78, 0.78);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, 4, 40, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e4dcd0'; // the gown: a long hunched shape with a ragged hem
  ctx.beginPath(); ctx.moveTo(-26, -128); ctx.quadraticCurveTo(-52, -70, -44, 0);
  for (let i = 0; i < 8; i++) ctx.lineTo(-44 + (i + 1) * 11, i % 2 ? -4 : 8 + (i % 3) * 4);
  ctx.quadraticCurveTo(52, -70, 28, -128); ctx.quadraticCurveTo(0, -140, -26, -128); ctx.fill();
  ctx.strokeStyle = '#9d9388'; ctx.lineWidth = 2; // folds and tears
  for (const x of [-22, -8, 6, 20]) { ctx.beginPath(); ctx.moveTo(x, -96); ctx.quadraticCurveTo(x + 4, -50, x - 3, -6); ctx.stroke(); }
  ctx.strokeStyle = '#d4cbbe'; ctx.lineWidth = 7; // arms far too long
  const reach = lunging ? 1 : 0.35;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 30, -112); ctx.quadraticCurveTo(side * 62, -70 + sway, side * (50 + reach * 38), -14 - reach * 62); ctx.stroke();
    ctx.lineWidth = 2.5; for (let f = -1; f <= 1; f++) { ctx.beginPath(); ctx.moveTo(side * (50 + reach * 38), -14 - reach * 62); ctx.lineTo(side * (56 + reach * 44) + f * 6, 4 - reach * 70 + Math.abs(f) * 4); ctx.stroke(); }
    ctx.lineWidth = 7;
  }
  ctx.translate(sway * 0.5, -134);
  paintWidowHead(ctx, time, lunging ? 1 : 0.55, true);
  ctx.restore();
}

/** A huge close-up of the lunge: the face fills the frame, hair streaming past, the gown's shoulders and a reaching hand. */
export function paintWidowCloseUp(ctx, cx, cy, size, time) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#d8d0c3'; // shoulders in the gown
  ctx.beginPath(); ctx.moveTo(-size * 1.7, size * 3); ctx.quadraticCurveTo(-size * 1.2, size * 0.7, -size * 0.45, size * 0.55); ctx.lineTo(size * 0.45, size * 0.55); ctx.quadraticCurveTo(size * 1.2, size * 0.7, size * 1.7, size * 3); ctx.fill();
  ctx.strokeStyle = '#9d9388'; ctx.lineWidth = 3;
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * size * 0.3, size * 0.6); ctx.quadraticCurveTo(i * size * 0.34, size, i * size * 0.4, size * 3); ctx.stroke(); }
  ctx.save(); ctx.scale(size / 46, size / 46);
  ctx.save(); ctx.scale(1.0, 1.0); paintWidowHead(ctx, time, 1, true); ctx.restore();
  ctx.restore();
  ctx.restore();
}
