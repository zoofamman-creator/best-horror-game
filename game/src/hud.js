// The readouts: oil, matches and pulse (what you can run out of), keys and the objective, the room you are in,
// the journal of what the Guest has learned, and whether you can currently be seen or heard.

import { VIEW_W, VIEW_H, ZOOM, PALETTE, PLAYER } from './config.js';
import { roomAt } from './house-plan.js';
import { lessonsLearnedSoFar } from './guest-learning.js';
import { lanternIsShining } from './lantern.js';
import { lampWithinReach } from './room-lamps.js';
import { lineBeingTold } from './narration.js';

export const MONO = 'ui-monospace, "DejaVu Sans Mono", Menlo, Consolas, monospace';
export const SERIF = 'Georgia, "DejaVu Serif", "Times New Roman", serif';

function label(ctx, text, x, y, colour = PALETTE.amberSoft, size = 17, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${MONO}`;
  ctx.textAlign = align;
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(0,0,0,0.62)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(244,167,60,0.28)'; ctx.lineWidth = 1; ctx.stroke();
}

/** Top left: the three things that run out. */
function paintOilMatchesPulse(ctx, state) {
  panel(ctx, 16, 14, 392, 112);
  const oil = state.lantern.oil;
  label(ctx, 'OIL', 30, 44);
  ctx.strokeStyle = PALETTE.amberSoft; ctx.lineWidth = 2; ctx.strokeRect(138, 29, 200, 17);
  ctx.fillStyle = oil < 0.15 && Math.sin(state.time * 9) > 0 ? PALETTE.bone : PALETTE.amber;
  ctx.fillRect(141, 32, 194 * oil, 11);
  label(ctx, `${Math.round(oil * 100)}%`, 396, 44, PALETTE.bone, 17, 'right');
  label(ctx, 'MATCHES', 30, 78);
  for (let i = 0; i < 5; i++) {
    const have = i < state.matches;
    ctx.fillStyle = have ? PALETTE.bone : 'rgba(239,230,214,0.16)';
    ctx.fillRect(142 + i * 18, 62, 4, 18);
    ctx.fillStyle = have ? PALETTE.amber : 'rgba(244,167,60,0.2)';
    ctx.beginPath(); ctx.arc(144 + i * 18, 62, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  label(ctx, 'PULSE', 30, 112);
  for (let i = 0; i < PLAYER.startPulse; i++) {
    const beat = i < state.player.pulse ? 1 + 0.12 * Math.max(0, Math.sin(state.time * 5 - i)) : 1;
    ctx.save(); ctx.translate(150 + i * 30, 106); ctx.rotate(Math.PI / 4); ctx.scale(beat, beat);
    if (i < state.player.pulse) { ctx.fillStyle = PALETTE.amber; ctx.fillRect(-7, -7, 14, 14); } else { ctx.strokeStyle = PALETTE.amberDim; ctx.lineWidth = 2; ctx.strokeRect(-7, -7, 14, 14); }
    ctx.restore();
  }
}

/** Top right: keys held and what to do next. */
function paintKeysAndObjective(ctx, state) {
  panel(ctx, VIEW_W - 408, 14, 392, 84);
  label(ctx, 'DOOR KEYS', VIEW_W - 394, 44);
  for (let i = 0; i < 3; i++) {
    const x = VIEW_W - 150 + i * 44;
    ctx.strokeStyle = i < state.keys ? PALETTE.amber : PALETTE.amberDim; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, 38, 6, 0, Math.PI * 2); ctx.moveTo(x + 6, 38); ctx.lineTo(x + 24, 38); ctx.moveTo(x + 18, 38); ctx.lineTo(x + 18, 45); ctx.moveTo(x + 24, 38); ctx.lineTo(x + 24, 45); ctx.stroke();
  }
  const objective = state.keys >= 3 ? 'All three keys. Now reach the front door.' : `Keys: ${state.keys} of 3. Each one teaches it more.`;
  label(ctx, objective, VIEW_W - 394, 78, PALETTE.bone, 15, 'left', 500);
}

/** Bottom left: the journal. Each line is a rule the Guest has learned, which is also a rule you now play by. */
function paintJournalOfLessons(ctx, state) {
  const lessons = lessonsLearnedSoFar(state);
  const height = 38 + lessons.length * 44;
  const top = VIEW_H - 16 - height;
  panel(ctx, 16, top, 430, height);
  label(ctx, 'WHAT IT HAS LEARNED', 30, top + 25, PALETTE.amberSoft, 15);
  lessons.forEach((lesson, i) => {
    const fresh = i === lessons.length - 1 && state.time - state.lessonLearnedAt < 6 && Math.sin(state.time * 8) > 0;
    label(ctx, `${i + 1}. ${lesson.rule}`, 30, top + 52 + i * 44, fresh ? PALETTE.bone : PALETTE.amber, 16);
    label(ctx, lesson.note, 52, top + 70 + i * 44, PALETTE.bone, 13, 'left', 400);
  });
}

/** Bottom right: can it see you, can it hear you. The two questions every decision in the game comes down to. */
function paintSeenAndHeard(ctx, state) {
  panel(ctx, VIEW_W - 408, VIEW_H - 118, 392, 102);
  const shining = lanternIsShining(state);
  const lanternLine = state.lantern.oil <= 0 ? 'LANTERN DRY' : shining ? 'LANTERN OPEN' : 'LANTERN SHUTTERED';
  label(ctx, lanternLine, VIEW_W - 394, VIEW_H - 90, shining ? PALETTE.amber : PALETTE.amberDim, 16);
  label(ctx, shining ? 'it can see you' : 'you are dark', VIEW_W - 30, VIEW_H - 90, PALETTE.bone, 14, 'right', 400);
  const p = state.player;
  const moveLine = !p.moving ? 'STANDING STILL' : p.creeping ? 'CREEPING' : 'WALKING';
  const heard = p.moving && !p.creeping;
  label(ctx, moveLine, VIEW_W - 394, VIEW_H - 64, heard ? PALETTE.amber : PALETTE.amberDim, 16);
  label(ctx, heard ? (state.keys >= 1 ? 'it can hear you' : 'it is not listening yet') : 'silent', VIEW_W - 30, VIEW_H - 64, PALETTE.bone, 14, 'right', 400);
  label(ctx, 'WASD move  SHIFT creep  SPACE shutter  E lamp', VIEW_W - 394, VIEW_H - 34, 'rgba(239,230,214,0.6)', 12.5, 'left', 400);
}

function paintRoomNameAndSubtitle(ctx, state) {
  const room = roomAt(state.plan, state.player.x, state.player.y);
  if (room) label(ctx, room.name, VIEW_W / 2, 40, 'rgba(239,230,214,0.75)', 16, 'center');
  const line = lineBeingTold(state);
  if (line) {
    ctx.font = `italic 25px ${SERIF}`;
    ctx.textAlign = 'center';
    const width = ctx.measureText(line.text).width;
    ctx.globalAlpha = line.fade;
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(VIEW_W / 2 - width / 2 - 16, VIEW_H - 286, width + 32, 40); // above the journal, below your feet
    ctx.fillStyle = PALETTE.bone;
    ctx.fillText(line.text, VIEW_W / 2, VIEW_H - 258);
    ctx.globalAlpha = 1;
  }
}

/** A prompt beside a lamp you could strike, in view space. */
function paintLampPrompt(ctx, state) {
  const lamp = lampWithinReach(state);
  if (!lamp) return;
  const text = lamp.lit ? 'E  pinch it out' : state.matches > 0 ? 'E  strike a match: light it as a lure' : 'no matches';
  label(ctx, text, (lamp.x - state.camera.x) * ZOOM, (lamp.y - state.camera.y) * ZOOM - 34, PALETTE.amber, 16, 'center');
}

/** Draws the readouts over the house while a night is being played. */
export function paintHud(ctx, state) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.textBaseline = 'alphabetic';
  paintOilMatchesPulse(ctx, state);
  paintKeysAndObjective(ctx, state);
  paintJournalOfLessons(ctx, state);
  paintSeenAndHeard(ctx, state);
  paintRoomNameAndSubtitle(ctx, state);
  paintLampPrompt(ctx, state);
}
