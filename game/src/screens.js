// The screens that are not play: the title, the pause, the death screen and the escape screen. The last two are
// drawn over the house as it stands at that moment, so the end of a night is still a picture of the game.

import { VIEW_W, VIEW_H, PALETTE } from './config.js';
import { roomAt } from './house-plan.js';
import { MONO, SERIF } from './hud.js';

function centred(ctx, text, y, font, colour) {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.fillStyle = colour;
  ctx.fillText(text, VIEW_W / 2, y);
}

function veil(ctx, top, bottom) {
  const shade = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  shade.addColorStop(0, `rgba(0,0,0,${top})`);
  shade.addColorStop(1, `rgba(0,0,0,${bottom})`);
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export function paintTitleScreen(ctx, time) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const flicker = 0.9 + 0.1 * Math.sin(time * 9) * Math.sin(time * 2.3);
  const glow = ctx.createRadialGradient(VIEW_W / 2, 250, 0, VIEW_W / 2, 250, 420 * flicker);
  glow.addColorStop(0, 'rgba(244,167,60,0.34)');
  glow.addColorStop(1, 'rgba(244,167,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  centred(ctx, 'LAMPBLACK', 290, `700 118px ${SERIF}`, PALETTE.amber);
  centred(ctx, 'it comes to the light', 340, `italic 30px ${SERIF}`, PALETTE.bone);
  const lines = [
    'The front door has three locks. The keys are somewhere in the house, and so is the Guest.',
    'Your lantern shows you the rooms and shows you to it. Shutter it and you are hidden, and blind.',
    'A match lights a room lamp. It will go to that instead of you, for as long as the lamp burns.',
    'Every key you take, it learns something.',
  ];
  lines.forEach((text, i) => centred(ctx, text, 420 + i * 34, `400 19px ${SERIF}`, 'rgba(239,230,214,0.82)'));
  centred(ctx, 'WASD move    MOUSE aim the lantern    SHIFT creep    SPACE shutter    E strike a lamp    P pause', 610, `500 16px ${MONO}`, PALETTE.amberSoft);
  if (Math.sin(time * 3) > -0.4) centred(ctx, 'CLICK TO GO IN', 690, `700 26px ${MONO}`, PALETTE.amber);
}

export function paintPausedScreen(ctx) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  veil(ctx, 0.7, 0.7);
  centred(ctx, 'PAUSED', 380, `700 64px ${SERIF}`, PALETTE.amber);
  centred(ctx, 'click, or press P, to go back into the house', 430, `italic 22px ${SERIF}`, PALETTE.bone);
}

/** Death: the lantern is out, the Guest is at your shoulder, and the night is summed up. */
export function paintDeathScreen(ctx, state) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  veil(ctx, 0.05, 0.9);
  const room = roomAt(state.plan, state.player.x, state.player.y);
  centred(ctx, 'THE LAMP IS OUT', 628, `700 96px ${SERIF}`, PALETTE.amber);
  centred(ctx, `It found you in ${room ? room.name.toLowerCase() : 'a doorway'}, and it kept what it found.`, 674, `italic 27px ${SERIF}`, PALETTE.bone);
  const s = state.stats;
  centred(ctx, `LASTED ${clock(s.seconds)}   KEYS ${state.keys} OF 3   LAMPS STRUCK ${s.lampsStruck}   SEEN ${s.timesHunted} TIMES`, 722, `700 20px ${MONO}`, PALETTE.amberSoft);
  centred(ctx, 'PRESS R TO LIGHT THE LANTERN AGAIN', 766, `700 21px ${MONO}`, PALETTE.bone);
}

/** Escape: the door is open on a grey morning, and the Guest stops where the daylight starts. */
export function paintEscapeScreen(ctx, state) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  veil(ctx, 0.8, 0);
  centred(ctx, 'OUT BEFORE DAWN', 118, `700 88px ${SERIF}`, PALETTE.bone);
  centred(ctx, 'Three locks, three keys. It stops where the daylight starts.', 162, `italic 27px ${SERIF}`, PALETTE.amber);
  const s = state.stats;
  centred(ctx, `OUT IN ${clock(s.seconds)}   OIL LEFT ${Math.round(state.lantern.oil * 100)}%   MATCHES LEFT ${state.matches}   PULSE ${state.player.pulse} OF 3   SEEN ${s.timesHunted} TIMES`, 204, `700 20px ${MONO}`, PALETTE.amberSoft);
  centred(ctx, 'PRESS R TO GO BACK IN', 242, `700 21px ${MONO}`, PALETTE.bone);
}
