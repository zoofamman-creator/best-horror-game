// The screens that are not play: the title, the pause, the death screen and the escape screen. The last two are
// drawn over the house as it stands at that moment and sum the night up in numbers.

import { VIEW_W, VIEW_H, PALETTE } from './config.js';
import { roomAt } from './house-plan.js';
import { paintGuestStanding } from './render-guest.js';
import { paintWidowCloseUp } from './render-widow.js';
import { MONO, SERIF, label } from './hud-parts.js';
import { paintDebrief } from './screens-debrief.js';

function centred(ctx, text, x, y, font, colour) {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const shareShuttered = (state) => `${Math.round((100 * state.stats.shuttered) / Math.max(1, state.stats.seconds))}%`;

export const TITLE_COUNTS = '13 ROOMS · 12 LURE LAMPS · 4 KEYS · 5 LESSONS · 4 STALKERS · 210 s OF OIL · LIGHTNING STORM';

export function paintTitleScreen(ctx, time) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const flicker = 0.9 + 0.1 * Math.sin(time * 9) * Math.sin(time * 2.3);
  const glow = ctx.createRadialGradient(VIEW_W / 2, 250, 0, VIEW_W / 2, 250, 460 * flicker);
  glow.addColorStop(0, 'rgba(244,167,60,0.34)');
  glow.addColorStop(1, 'rgba(244,167,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  paintGuestStanding(ctx, 1060, 790, 4.4, -1, time, time * 0.8, false);
  centred(ctx, 'LAMPBLACK', 560, 250, `700 128px ${SERIF}`, PALETTE.amber);
  centred(ctx, 'it comes to the light', 560, 306, `italic 34px ${SERIF}`, PALETTE.bone);
  centred(ctx, TITLE_COUNTS, 560, 356, `700 18px ${MONO}`, PALETTE.amberSoft);
  const lines = [
    'The front door has four locks. The keys are in the house, and so is the Guest.',
    'Your lantern shows you the rooms and shows you to it. Shutter it: hidden, and blind.',
    'A match lights a room lamp. It goes to that instead of you, while the lamp burns.',
    'Every key you take, it learns something. By the third, something blind wakes too.',
  ];
  lines.forEach((text, i) => centred(ctx, text, 560, 424 + i * 36, `400 22px ${SERIF}`, 'rgba(239,230,214,0.85)'));
  centred(ctx, 'WASD move   MOUSE aim   SHIFT creep   SPACE shutter   E strike a lamp   P pause', 560, 610, `600 18px ${MONO}`, PALETTE.amberSoft);
  if (Math.sin(time * 3) > -0.4) centred(ctx, 'CLICK TO GO IN', 560, 690, `700 28px ${MONO}`, PALETTE.amber);
}

export function paintPausedScreen(ctx) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  centred(ctx, 'PAUSED', VIEW_W / 2, 380, `700 64px ${SERIF}`, PALETTE.amber);
  centred(ctx, 'click, or press P, to go back into the house', VIEW_W / 2, 430, `italic 22px ${SERIF}`, PALETTE.bone);
}

/** The Guest, very large, lit only as far up as a lantern dropped on the floor can reach. */
function paintGuestOverTheDroppedLantern(ctx, time) {
  const lantern = { x: 330, y: 730 };
  const glow = ctx.createRadialGradient(lantern.x, lantern.y, 0, lantern.x, lantern.y, 360);
  glow.addColorStop(0, 'rgba(244,167,60,0.5)');
  glow.addColorStop(1, 'rgba(244,167,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 300, 700, 500);
  paintGuestStanding(ctx, 200, 790, 5.2, 1, time, time * 0.7, false, 'hunt');
  ctx.save();
  ctx.beginPath(); ctx.arc(lantern.x, lantern.y, 300 + Math.sin(time * 11) * 8, 0, Math.PI * 2); ctx.clip();
  paintGuestStanding(ctx, 200, 790, 5.2, 1, time, time * 0.7, true, 'hunt');
  ctx.restore();
  ctx.save(); ctx.translate(lantern.x, lantern.y); ctx.rotate(1.35); // your lantern, on its side
  ctx.fillStyle = '#0d0b08'; ctx.fillRect(-13, -20, 26, 40);
  ctx.fillStyle = PALETTE.amber; ctx.fillRect(-8, -12, 16, 22);
  ctx.restore();
}

/** The Widow's lunge: her face fills the left of the frame, hair streaming past it, over the dropped lantern. */
function paintWidowLunge(ctx, time) {
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, 446, VIEW_H); ctx.clip();
  const glow = ctx.createRadialGradient(230, 330, 0, 230, 330, 380);
  glow.addColorStop(0, 'rgba(150,170,230,0.3)'); glow.addColorStop(1, 'rgba(150,170,230,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, 446, VIEW_H);
  paintWidowCloseUp(ctx, 228, 300, 215, time);
  ctx.restore();
  ctx.save(); ctx.translate(330, 740); ctx.rotate(1.35); // your lantern, on its side
  ctx.fillStyle = '#0d0b08'; ctx.fillRect(-13, -20, 26, 40);
  ctx.fillStyle = PALETTE.amber; ctx.fillRect(-8, -12, 16, 22);
  ctx.restore();
}

/** Death: the lantern is on the floor, the Guest is over it, and the night is laid out as a record on the right. */
export function paintDeathScreen(ctx, state) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = 'rgba(2,2,5,0.88)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (state.touchedBy === 'widow') paintWidowLunge(ctx, state.time);
  else paintGuestOverTheDroppedLantern(ctx, state.time);
  const x = 450;
  const w = 814;
  const s = state.stats;
  const room = roomAt(state.plan, state.player.x, state.player.y);
  centred(ctx, 'THE LAMP IS OUT', x + w / 2, 84, `700 74px ${SERIF}`, PALETTE.amber);
  centred(ctx, `${{ listener: 'The Listener', widow: 'The Widow', grin: 'The Ceiling Grin' }[state.touchedBy] ?? 'It'} found you in ${room ? room.name.toLowerCase() : 'a doorway'}. That was the third touch.`, x + w / 2, 126, `italic 25px ${SERIF}`, PALETTE.bone);
  paintDebrief(ctx, state, x, 148, w, [
    [clock(s.seconds), 'YOU LASTED'], [`${state.keys} / 4`, 'KEYS FOUND'], [s.timesHunted, 'TIMES IT SAW YOU'],
    [s.lampsStruck, 'LAMPS STRUCK'], [s.creaks, 'BOARDS CREAKED'], [shareShuttered(state), 'SHUTTERED'],
  ], 'WHAT IT HAD LEARNED BY THEN');
  const advice = s.creaks > 2 ? 'Next time: creep over the loose boards, or go round them.' : s.timesHunted > s.lampsStruck * 2 ? 'Next time: shutter sooner. It hunts the light, not you.' : 'Next time: strike the lamp early, and be gone when it arrives.';
  centred(ctx, advice, x + w / 2, 726, `italic 24px ${SERIF}`, PALETTE.bone);
  centred(ctx, 'PRESS R · LIGHT THE LANTERN AGAIN', x + w / 2, 774, `700 26px ${MONO}`, PALETTE.amber);
}

/** The column the escape screen writes in; the open door and what stands behind you are left clear on the left. */
export const ESCAPE_TEXT_COLUMNS = [{ x: 440, y: 0, w: VIEW_W - 440, h: VIEW_H }, { x: 0, y: 0, w: 430, h: 330 }];

/** Escape: the door is open on a grey morning, the Guest stops where the daylight starts, and the record is on the right. */
export function paintEscapeScreen(ctx, state) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const shade = ctx.createLinearGradient(380, 0, VIEW_W, 0);
  shade.addColorStop(0, 'rgba(2,2,5,0)');
  shade.addColorStop(0.12, 'rgba(2,2,5,0.88)');
  shade.addColorStop(1, 'rgba(2,2,5,0.92)');
  ctx.fillStyle = shade;
  ctx.fillRect(380, 0, VIEW_W - 380, VIEW_H);
  const top = ctx.createLinearGradient(0, 0, 0, 340);
  top.addColorStop(0, 'rgba(2,2,5,0.92)'); top.addColorStop(1, 'rgba(2,2,5,0)');
  ctx.fillStyle = top; ctx.fillRect(0, 0, 440, 340);
  ['OUT', 'BEFORE', 'DAWN'].forEach((word, i) => centred(ctx, word, 215, 92 + i * 80, `700 84px ${SERIF}`, PALETTE.bone));
  const x = 450;
  const w = 814;
  const s = state.stats;
  centred(ctx, 'Four locks, four keys. It stops where the daylight starts.', x + w / 2, 44, `italic 26px ${SERIF}`, PALETTE.amber);
  paintDebrief(ctx, state, x, 64, w, [
    [clock(s.seconds), 'OUT IN'], [`${Math.round(state.lantern.oil * 100)}%`, 'OIL LEFT'], [s.timesHunted, 'TIMES IT SAW YOU'],
    [`${state.player.pulse} / 3`, 'PULSE LEFT'], [s.creaks, 'BOARDS CREAKED'], [shareShuttered(state), 'SHUTTERED'],
  ], 'IT HAD LEARNED ALL');
  centred(ctx, 'PRESS R · GO BACK IN', x + w / 2, 700, `700 26px ${MONO}`, PALETTE.bone);
}
