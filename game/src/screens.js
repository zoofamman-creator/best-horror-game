// The screens that are not play: the title, the pause, the death screen and the escape screen. The last two are
// drawn over the house as it stands at that moment and sum the night up in numbers.

import { VIEW_W, VIEW_H, PALETTE } from './config.js';
import { roomAt } from './house-plan.js';
import { lessonsLearnedSoFar } from './guest-learning.js';
import { paintGuestStanding } from './render-guest.js';
import { MONO, SERIF, label, paintStatGrid } from './hud-parts.js';

function centred(ctx, text, x, y, font, colour) {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const shareShuttered = (state) => `${Math.round((100 * state.stats.shuttered) / Math.max(1, state.stats.seconds))}%`;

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
  centred(ctx, 'LAMPBLACK', 560, 290, `700 118px ${SERIF}`, PALETTE.amber);
  centred(ctx, 'it comes to the light', 560, 340, `italic 30px ${SERIF}`, PALETTE.bone);
  const lines = [
    'The front door has three locks. The keys are in the house, and so is the Guest.',
    'Your lantern shows you the rooms and shows you to it. Shutter it: hidden, and blind.',
    'A match lights a room lamp. It goes to that instead of you, while the lamp burns.',
    'Every key you take, it learns something.',
  ];
  lines.forEach((text, i) => centred(ctx, text, 560, 420 + i * 34, `400 20px ${SERIF}`, 'rgba(239,230,214,0.85)'));
  centred(ctx, 'WASD move   MOUSE aim   SHIFT creep   SPACE shutter   E strike a lamp   P pause', 560, 610, `500 16px ${MONO}`, PALETTE.amberSoft);
  if (Math.sin(time * 3) > -0.4) centred(ctx, 'CLICK TO GO IN', 560, 690, `700 26px ${MONO}`, PALETTE.amber);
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
  const lantern = { x: 392, y: 716 };
  const glow = ctx.createRadialGradient(lantern.x, lantern.y, 0, lantern.x, lantern.y, 360);
  glow.addColorStop(0, 'rgba(244,167,60,0.5)');
  glow.addColorStop(1, 'rgba(244,167,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 300, 760, 500);
  paintGuestStanding(ctx, 236, 770, 4.7, 1, time, time * 0.7, false);
  ctx.save();
  ctx.beginPath(); ctx.arc(lantern.x, lantern.y, 300 + Math.sin(time * 11) * 8, 0, Math.PI * 2); ctx.clip();
  paintGuestStanding(ctx, 236, 770, 4.7, 1, time, time * 0.7, true);
  ctx.restore();
  ctx.save(); ctx.translate(lantern.x, lantern.y); ctx.rotate(1.35); // your lantern, on its side
  ctx.fillStyle = '#0d0b08'; ctx.fillRect(-13, -20, 26, 40);
  ctx.fillStyle = PALETTE.amber; ctx.fillRect(-8, -12, 16, 22);
  ctx.restore();
}

/** Death: the lantern is on the floor, the Guest is over it, and the night is summed up with what to try next. */
export function paintDeathScreen(ctx, state) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = 'rgba(2,2,5,0.86)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  paintGuestOverTheDroppedLantern(ctx, state.time);
  const x = 872;
  const s = state.stats;
  const room = roomAt(state.plan, state.player.x, state.player.y);
  centred(ctx, 'THE LAMP IS OUT', x, 106, `700 74px ${SERIF}`, PALETTE.amber);
  centred(ctx, `It found you in ${room ? room.name.toLowerCase() : 'a doorway'}. That was the third touch.`, x, 152, `italic 25px ${SERIF}`, PALETTE.bone);
  paintStatGrid(ctx, x - 375, 182, 3, 250, 112, [
    [clock(s.seconds), 'YOU LASTED'], [`${state.keys} / 3`, 'KEYS FOUND'], [s.timesHunted, 'TIMES IT SAW YOUR LIGHT'],
    [s.lampsStruck, 'LAMPS STRUCK AS LURES'], [shareShuttered(state), 'OF THE NIGHT SHUTTERED'], [s.flasks, 'OIL FLASKS POURED'],
  ]);
  const lessons = lessonsLearnedSoFar(state);
  label(ctx, `WHAT IT HAD LEARNED BY THEN · ${lessons.length} OF 4`, x - 370, 446, PALETTE.amberSoft, 17);
  lessons.forEach((lesson, i) => label(ctx, `${i + 1}. ${lesson.rule}`, x - 370 + (i % 2) * 380, 482 + Math.floor(i / 2) * 34, PALETTE.amber, 20));
  const advice = s.timesHunted > s.lampsStruck * 2 ? 'Next time: shutter sooner. It hunts the light, not you.' : 'Next time: strike the lamp early, and be gone when it arrives.';
  centred(ctx, advice, x, 600, `italic 25px ${SERIF}`, PALETTE.bone);
  centred(ctx, 'PRESS R · LIGHT THE LANTERN AGAIN', x, 668, `700 27px ${MONO}`, PALETTE.amber);
}

/** The two columns the escape screen writes in; the middle is left clear for the open door and what stands behind you. */
export const ESCAPE_TEXT_COLUMNS = [{ x: 0, y: 0, w: 440, h: VIEW_H }, { x: VIEW_W - 440, y: 0, w: 440, h: VIEW_H }];

/** Escape: the door is open on a grey morning, and the Guest stops where the daylight starts. */
export function paintEscapeScreen(ctx, state) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const shade = ctx.createLinearGradient(0, 0, VIEW_W, 0);
  shade.addColorStop(0, 'rgba(2,2,5,0.92)');
  shade.addColorStop(0.36, 'rgba(2,2,5,0)');
  shade.addColorStop(0.64, 'rgba(2,2,5,0)');
  shade.addColorStop(1, 'rgba(2,2,5,0.92)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ['OUT', 'BEFORE', 'DAWN'].forEach((word, i) => centred(ctx, word, 222, 190 + i * 98, `700 100px ${SERIF}`, PALETTE.bone));
  centred(ctx, 'Three locks, three keys.', 222, 462, `italic 27px ${SERIF}`, PALETTE.amber);
  centred(ctx, 'It stops where the daylight starts.', 222, 498, `italic 27px ${SERIF}`, PALETTE.amber);
  centred(ctx, 'PRESS R · GO BACK IN', 222, 580, `700 24px ${MONO}`, PALETTE.bone);
  const s = state.stats;
  paintStatGrid(ctx, VIEW_W - 426, 96, 2, 208, 118, [
    [clock(s.seconds), 'OUT IN'], [`${Math.round(state.lantern.oil * 100)}%`, 'OIL LEFT'],
    [state.matches, 'MATCHES LEFT'], [`${state.player.pulse} / 3`, 'PULSE LEFT'],
    [s.timesHunted, 'TIMES IT SAW YOU'], [shareShuttered(state), 'OF IT SHUTTERED'],
  ]);
  label(ctx, 'IT HAD LEARNED ALL 4:', VIEW_W - 420, 486, PALETTE.amberSoft, 17);
  lessonsLearnedSoFar(state).forEach((lesson, i) => label(ctx, `${i + 1}. ${lesson.rule}`, VIEW_W - 420, 520 + i * 32, PALETTE.amber, 19));
}
