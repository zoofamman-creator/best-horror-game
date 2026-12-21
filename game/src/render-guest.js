// How the Guest looks. In the light it is drawn into the house like the furniture, so the dark hides whatever part
// of it the beam does not reach. In the dark all that shows is two pale points where its face is.

import { PALETTE } from './config.js';

const TALLER_THAN_YOU = 1.3; // drawn a third larger than a person would be

/** The Guest seen from above: a long shroud dragging behind, arms far too long reaching ahead, a pale face. */
export function paintGuestInTheHouse(ctx, guest, time) {
  const sway = Math.sin(guest.stride) * 0.22;
  ctx.save();
  ctx.translate(guest.x, guest.y);
  ctx.rotate(guest.facing);
  ctx.scale(TALLER_THAN_YOU, TALLER_THAN_YOU);
  ctx.fillStyle = '#161616'; // the shroud: ragged, longer than a person is tall
  ctx.strokeStyle = '#4b4b4b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(10, -11);
  ctx.quadraticCurveTo(-6, -19, -30, -13 + sway * 10);
  for (let i = 0; i < 6; i++) ctx.lineTo(-44 - (i % 2) * 16 - Math.sin(time * 2 + i) * 3, -12 + i * 5 + sway * 14);
  ctx.quadraticCurveTo(-6, 19, 10, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  for (const side of [-1, 1]) { // arms: two joints too many, held out ahead of it
    const reach = 40 + Math.sin(guest.stride + side) * 6;
    ctx.strokeStyle = '#d9d9d9';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4, side * 10);
    ctx.lineTo(18, side * (21 + sway * 8 * side));
    ctx.lineTo(reach - 8, side * 13);
    ctx.lineTo(reach, side * (7 - sway * 5));
    ctx.stroke();
    ctx.lineWidth = 1.5;
    for (let finger = -1; finger <= 1; finger++) {
      ctx.beginPath();
      ctx.moveTo(reach, side * (7 - sway * 5));
      ctx.lineTo(reach + 13, side * (7 - sway * 5) + finger * 6);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#f1f1f1'; // the face, turned up toward you
  ctx.beginPath();
  ctx.ellipse(8, 0, 9, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#060606';
  ctx.beginPath(); ctx.ellipse(11, -4.5, 2.6, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(11, 4.5, 2.6, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/** Two pale points in the dark, drawn over the darkness: fainter the better the Guest is lit (then you see it instead). */
export function paintGuestEyesInTheDark(ctx, guest, howLit, visible, time) {
  if (!visible) return;
  const alpha = 0.55 * (1 - Math.min(1, howLit * 3)) * (0.8 + 0.2 * Math.sin(time * 3.1));
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.translate(guest.x, guest.y);
  ctx.rotate(guest.facing);
  ctx.scale(TALLER_THAN_YOU, TALLER_THAN_YOU);
  ctx.fillStyle = PALETTE.bone;
  ctx.globalAlpha = alpha;
  ctx.beginPath(); ctx.arc(11, -4.5, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(11, 4.5, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
