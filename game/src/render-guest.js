// How the Guest looks. It stands upright and far taller than you, and it is drawn twice: once as a black shape with
// two pale eyes, which is all the dark gives you, and once in full, but only inside the shapes your lights reach.
// A beam that clips its shoulder shows you a shoulder and an arm, and nothing else.

import { PALETTE } from './config.js';

const FIGURE_HEIGHT = 132; // the figure as drawn below, before it is scaled up
const TALLER_THAN_DRAWN = 1.75;
export const GUEST_HEIGHT = FIGURE_HEIGHT * TALLER_THAN_DRAWN; // in the house: more than three times your height
const INK = '#030409';
const BONE_IN_LAMPLIGHT = '#e4d6bb';

function traceShroud(ctx, sway, time) {
  ctx.beginPath();
  ctx.moveTo(-13 + sway, -101);
  ctx.quadraticCurveTo(-22, -60, -25, -8);
  const raggedHem = [[-28, 5], [-21, -6], [-16, 8], [-10, -4], [-4, 10], [3, -5], [9, 7], [15, -6], [21, 6], [27, -8]];
  for (const [x, y] of raggedHem) ctx.lineTo(x + Math.sin(time * 1.7 + x) * 1.3, y);
  ctx.quadraticCurveTo(22, -60, 13 + sway, -101);
  ctx.quadraticCurveTo(sway, -109, -13 + sway, -101);
  ctx.closePath();
}

/** Shoulder, elbow, wrist. The arm on the side of whatever draws it is held out; the other hangs past its knees. */
function armJoints(side, reaching, sway, time) {
  const shoulder = { x: side * 12 + sway, y: -98 };
  if (!reaching) return [shoulder, { x: side * 23 + sway * 0.5, y: -60 }, { x: side * 19, y: -22 }];
  const bob = Math.sin(time * 1.3) * 2;
  return [shoulder, { x: side * 29, y: -87 + bob }, { x: side * 51, y: -77 + bob * 1.6 }];
}

function traceFingers(ctx, wrist, side, reaching, time) {
  ctx.beginPath();
  for (let finger = 0; finger < 4; finger++) {
    const fan = (finger - 1.5) * (reaching ? 0.3 : 0.17);
    const toward = reaching ? (side > 0 ? 0.22 : Math.PI - 0.22) : Math.PI / 2;
    const angle = toward + fan + Math.sin(time * 2 + finger) * 0.05;
    const length = 19 - Math.abs(finger - 1.5) * 2.4;
    ctx.moveTo(wrist.x, wrist.y);
    ctx.lineTo(wrist.x + Math.cos(angle) * length, wrist.y + Math.sin(angle) * length);
  }
}

function paintArm(ctx, side, reaching, sway, time, inFull) {
  const [shoulder, elbow, wrist] = armJoints(side, reaching, sway, time);
  const traceBones = () => { ctx.beginPath(); ctx.moveTo(shoulder.x, shoulder.y); ctx.lineTo(elbow.x, elbow.y); ctx.lineTo(wrist.x, wrist.y); };
  ctx.strokeStyle = INK; ctx.lineWidth = 6.4; traceBones(); ctx.stroke();
  ctx.lineWidth = 3.4; traceFingers(ctx, wrist, side, reaching, time); ctx.stroke();
  if (!inFull) return;
  ctx.strokeStyle = BONE_IN_LAMPLIGHT; ctx.lineWidth = 3.3; traceBones(); ctx.stroke();
  ctx.lineWidth = 1.7; traceFingers(ctx, wrist, side, reaching, time); ctx.stroke();
  ctx.fillStyle = BONE_IN_LAMPLIGHT;
  ctx.beginPath(); ctx.arc(elbow.x, elbow.y, 2.6, 0, Math.PI * 2); ctx.arc(wrist.x, wrist.y, 2.4, 0, Math.PI * 2); ctx.fill();
}

/** Its eyes tell you its mind: red while it hunts, amber at a flame, bone while it searches, dim while it drifts. */
const EYES = { hunt: '#ff4a2a', drawn: '#ffc260', search: '#efe6d6', listen: '#9fd0ff', drift: '#8a8f9c', recoil: '#8a8f9c' };

function paintMaskFace(ctx, x, y, reachSide, inFull, mode, time) {
  ctx.save();
  ctx.translate(x, y);
  const tilt = mode === 'listen' ? 0.38 * reachSide : mode === 'search' ? Math.sin(time * 2.2) * 0.42 : mode === 'hunt' ? reachSide * 0.22 + Math.sin(time * 30) * 0.02 : reachSide * 0.16;
  ctx.rotate(tilt);
  ctx.beginPath(); ctx.ellipse(0, 0, 8.6, 12.6, 0, 0, Math.PI * 2);
  if (inFull) {
    ctx.fillStyle = PALETTE.bone; ctx.fill();
    ctx.fillStyle = 'rgba(70,48,26,0.45)'; // the side turned away from the light
    ctx.beginPath(); ctx.ellipse(-reachSide * 4.4, 1, 5, 11.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#000'; // sockets too tall to be eyes, and a mouth that is only a slot
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(side * 3.5, -2.6, 2.5, 4.3, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.beginPath(); ctx.ellipse(0, 7.2, 1.4, 4.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(2, -12); ctx.lineTo(0.5, -8); ctx.lineTo(2.4, -6.4); ctx.stroke();
  } else {
    ctx.fillStyle = INK; ctx.fill();
    ctx.strokeStyle = 'rgba(150,170,215,0.3)'; ctx.lineWidth = 1.2; ctx.stroke();
    for (const side of [-1, 1]) {
      const eye = EYES[mode] ?? EYES.drift;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; // a glow round each eye, readable across a dark room
      const glow = ctx.createRadialGradient(side * 3.5, -2.6, 0, side * 3.5, -2.6, mode === 'hunt' ? 11 : 7);
      glow.addColorStop(0, eye); glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = mode === 'hunt' ? 0.9 : 0.5; ctx.fillStyle = glow; ctx.fillRect(side * 3.5 - 12, -14, 24, 24);
      ctx.restore();
      ctx.fillStyle = eye; ctx.beginPath(); ctx.ellipse(side * 3.5, -2.6, 1.5, mode === 'hunt' ? 2.6 : 1.5, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * The whole figure with its feet at (x, y). `inFull` false is the silhouette: black cloth, a cold rim, two eyes.
 * `inFull` true is what light shows: lamp-coloured cloth with its folds, bone arms, and the mask it has for a face.
 */
export function paintGuestStanding(ctx, x, y, scale, reachSide, time, stride, inFull, mode = 'drift') {
  const sway = Math.sin(stride) * 2.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  paintArm(ctx, -reachSide, mode === 'hunt', sway, time, inFull); // while it hunts, both arms come out
  traceShroud(ctx, sway, time);
  if (inFull) {
    const cloth = ctx.createLinearGradient(reachSide * 28, 0, -reachSide * 28, 0);
    cloth.addColorStop(0, '#b78a4c');
    cloth.addColorStop(0.5, '#4f3c27');
    cloth.addColorStop(1, '#16110c');
    ctx.fillStyle = cloth; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.42)';
    for (let fold = -2; fold <= 2; fold++) { ctx.beginPath(); ctx.moveTo(fold * 5 + sway, -97); ctx.quadraticCurveTo(fold * 9, -50, fold * 10.5, -3); ctx.stroke(); }
  } else {
    ctx.fillStyle = INK; ctx.fill();
    ctx.strokeStyle = 'rgba(150,170,215,0.26)'; ctx.lineWidth = 1.3; ctx.stroke();
  }
  const face = { x: sway * 1.5 + reachSide * 3, y: -116 };
  ctx.strokeStyle = inFull ? '#a6977d' : INK; ctx.lineWidth = inFull ? 4 : 5.4;
  ctx.beginPath(); ctx.moveTo(sway, -101); ctx.lineTo(face.x, face.y + 9); ctx.stroke();
  paintArm(ctx, reachSide, true, sway, time, inFull);
  paintMaskFace(ctx, face.x, face.y, reachSide, inFull, mode, time);
  ctx.restore();
}

/** +1 or -1: the side of whatever draws it right now, a burning lamp or you. Its long arm goes out that way. */
export function whichWayTheGuestReaches(state) {
  const g = state.guest;
  const toward = g.mode === 'drawn' && g.goal ? g.goal : state.player;
  return toward.x >= g.x ? 1 : -1;
}

export function paintGuestSilhouetteInTheDark(ctx, state) {
  const g = state.guest;
  paintGuestStanding(ctx, g.x, g.y, TALLER_THAN_DRAWN, whichWayTheGuestReaches(state), state.time, g.stride, false, g.mode);
}

/** Call with the canvas clipped to the lit shapes: only the part of it standing in light gets drawn. */
export function paintGuestWhereLightReachesIt(ctx, state) {
  const g = state.guest;
  paintGuestStanding(ctx, g.x, g.y, TALLER_THAN_DRAWN, whichWayTheGuestReaches(state), state.time, g.stride, true, g.mode);
}

/** The shadow it throws down your beam: a long dark wedge on the floor behind it, pointing away from the lantern. */
export function paintShadowTheGuestCasts(ctx, guest, lanternX, lanternY) {
  const d = Math.hypot(guest.x - lanternX, guest.y - lanternY);
  if (d < 1) return;
  const ux = (guest.x - lanternX) / d;
  const uy = (guest.y - lanternY) / d;
  ctx.fillStyle = 'rgba(0,0,0,0.82)';
  ctx.beginPath();
  ctx.moveTo(guest.x - uy * 15, guest.y + ux * 15);
  ctx.lineTo(guest.x + ux * 210 - uy * 52, guest.y + uy * 210 + ux * 52);
  ctx.lineTo(guest.x + ux * 210 + uy * 52, guest.y + uy * 210 - ux * 52);
  ctx.lineTo(guest.x + uy * 15, guest.y - ux * 15);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath(); ctx.ellipse(guest.x, guest.y, 24, 8, 0, 0, Math.PI * 2); ctx.fill();
}
