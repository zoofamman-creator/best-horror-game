// The readouts around the edge of the screen: what runs out (oil, matches, pulse, keys), the house map, the journal
// of what the Guest has learned, and the three ways to not be found with the one you are using lit up.

import { VIEW_W, VIEW_H, PALETTE, PLAYER, LANTERN, ROOM_LAMP } from './config.js';
import { roomAt } from './house-plan.js';
import { lessonsLearnedSoFar } from './guest-learning.js';
import { lanternIsShining } from './lantern.js';
import { lineBeingTold } from './narration.js';
import { MONO, SERIF, label, panel, paintKeyGlyph } from './hud-parts.js';
import { paintHouseMap } from './hud-house-map.js';

const RUNS_OUT = { x: 16, y: 14, w: 420, h: 176 };
const TITLE = { x: VIEW_W / 2 - 170, y: 12, w: 340, h: 74 };
const MAP = { x: VIEW_W - 318, y: 14, w: 302, h: 224 };
const WAYS = { x: VIEW_W - 500, y: VIEW_H - 178, w: 484, h: 162 };
const SUBTITLE = { x: 200, y: VIEW_H - 252, w: VIEW_W - 400, h: 46 };
const journalRect = (state) => { const h = 42 + lessonsLearnedSoFar(state).length * 48; return { x: 16, y: VIEW_H - 16 - h, w: 484, h }; };

/** The parts of the screen the readouts cover, so tags hang somewhere else. */
export function hudPanelRects(state) {
  return [RUNS_OUT, TITLE, MAP, WAYS, journalRect(state), ...(lineBeingTold(state) ? [SUBTITLE] : [])];
}

/** Top left: oil with the seconds of light it is worth, matches, pulse, and the three door keys. */
function paintWhatRunsOut(ctx, state) {
  const { x, y, w, h } = RUNS_OUT;
  panel(ctx, x, y, w, h);
  const oil = state.lantern.oil;
  label(ctx, 'OIL', x + 16, y + 38);
  ctx.strokeStyle = PALETTE.amberSoft; ctx.lineWidth = 2; ctx.strokeRect(x + 132, y + 20, 150, 20);
  ctx.fillStyle = oil < 0.15 && Math.sin(state.time * 9) > 0 ? PALETTE.bone : PALETTE.amber;
  ctx.fillRect(x + 135, y + 23, 144 * oil, 14);
  label(ctx, `${Math.round(oil * 100)}% · ${Math.round(oil * LANTERN.burnSeconds)} s`, x + w - 14, y + 38, PALETTE.bone, 18, 'right');
  label(ctx, 'MATCHES', x + 16, y + 78);
  for (let i = 0; i < 5; i++) {
    const have = i < state.matches;
    ctx.fillStyle = have ? PALETTE.bone : 'rgba(239,230,214,0.16)';
    ctx.fillRect(x + 136 + i * 22, y + 60, 5, 21);
    ctx.fillStyle = have ? PALETTE.amber : 'rgba(244,167,60,0.2)';
    ctx.beginPath(); ctx.arc(x + 138.5 + i * 22, y + 60, 5.5, 0, Math.PI * 2); ctx.fill();
  }
  label(ctx, `${state.matches} LURE${state.matches === 1 ? '' : 'S'}`, x + w - 14, y + 78, PALETTE.bone, 18, 'right');
  label(ctx, 'PULSE', x + 16, y + 118);
  for (let i = 0; i < PLAYER.startPulse; i++) {
    const beat = i < state.player.pulse ? 1 + 0.14 * Math.max(0, Math.sin(state.time * 5 - i)) : 1;
    ctx.save(); ctx.translate(x + 146 + i * 34, y + 111); ctx.rotate(Math.PI / 4); ctx.scale(beat, beat);
    if (i < state.player.pulse) { ctx.fillStyle = PALETTE.amber; ctx.fillRect(-8, -8, 16, 16); } else { ctx.strokeStyle = PALETTE.amberDim; ctx.lineWidth = 2; ctx.strokeRect(-8, -8, 16, 16); }
    ctx.restore();
  }
  label(ctx, `${state.player.pulse} TOUCH${state.player.pulse === 1 ? '' : 'ES'} LEFT`, x + w - 14, y + 118, PALETTE.bone, 18, 'right');
  label(ctx, 'DOOR KEYS', x + 16, y + 158);
  for (let i = 0; i < 3; i++) paintKeyGlyph(ctx, x + 142 + i * 44, y + 151, i < state.keys ? PALETTE.amber : PALETTE.amberDim);
  label(ctx, `${state.keys} OF 4`, x + w - 14, y + 158, PALETTE.bone, 18, 'right');
}

/** Top centre: the game's name and the room you are standing in. */
function paintNameAndRoom(ctx, state) {
  panel(ctx, TITLE.x, TITLE.y, TITLE.w, TITLE.h);
  ctx.font = `700 31px ${SERIF}`; ctx.textAlign = 'center'; ctx.fillStyle = PALETTE.amber;
  ctx.fillText('LAMPBLACK', VIEW_W / 2, TITLE.y + 36);
  const room = roomAt(state.plan, state.player.x, state.player.y);
  label(ctx, room ? room.name : 'A DOORWAY', VIEW_W / 2, TITLE.y + 61, PALETTE.bone, 16, 'center');
}

/** Top right: the house map. */
function paintMapPanel(ctx, state) {
  panel(ctx, MAP.x, MAP.y, MAP.w, MAP.h);
  label(ctx, 'THE HOUSE · 9 ROOMS · 8 LAMPS', MAP.x + 12, MAP.y + 22, PALETTE.amberSoft, 14);
  paintHouseMap(ctx, state, MAP.x + 12, MAP.y + 30, 0.121);
  label(ctx, '● you   ◆ key   ▲ it', MAP.x + MAP.w / 2, MAP.y + MAP.h - 8, 'rgba(239,230,214,0.75)', 12.5, 'center', 500);
}

/** Bottom left: the journal. Each line is a rule the Guest has learned, which is also a rule you now play by. */
function paintJournalOfLessons(ctx, state) {
  const lessons = lessonsLearnedSoFar(state);
  const { x, y, w, h } = journalRect(state);
  panel(ctx, x, y, w, h);
  label(ctx, `WHAT IT HAS LEARNED · ${lessons.length} OF 4`, x + 14, y + 26, PALETTE.amberSoft, 16);
  lessons.forEach((lesson, i) => {
    const fresh = i === lessons.length - 1 && state.time - state.lessonLearnedAt < 6 && Math.sin(state.time * 8) > 0;
    label(ctx, `${i + 1}. ${lesson.rule}`, x + 14, y + 56 + i * 48, fresh ? PALETTE.bone : PALETTE.amber, 19);
    label(ctx, lesson.note, x + 40, y + 75 + i * 48, PALETTE.bone, 14, 'left', 500);
  });
}

/** Bottom right: shutter, creep, lure. The row you are using right now has its key filled in. */
function paintThreeWaysToNotBeFound(ctx, state) {
  const { x, y, w, h } = WAYS;
  panel(ctx, x, y, w, h);
  label(ctx, 'THREE WAYS TO NOT BE FOUND', x + 14, y + 26, PALETTE.amberSoft, 16);
  const shining = lanternIsShining(state);
  const p = state.player;
  const rows = [
    ['SPACE', !shining, shining ? 'SHUTTER: hidden, and nearly blind' : 'SHUTTERED: it cannot see you'],
    ['SHIFT', p.creeping, p.creeping ? 'CREEPING: silent, and slow' : state.keys >= 1 ? 'CREEP: it hears walking now' : 'CREEP: it is not listening yet'],
    ['E', false, state.matches > 0 ? `MATCH ON A LAMP: lures it for ${ROOM_LAMP.burnSeconds} s` : 'NO MATCHES LEFT: no more lures'],
  ];
  rows.forEach(([key, inUse, text], i) => {
    const ry = y + 42 + i * 34;
    ctx.beginPath(); ctx.roundRect(x + 14, ry, 78, 27, 4);
    if (inUse) { ctx.fillStyle = PALETTE.amber; ctx.fill(); } else { ctx.strokeStyle = PALETTE.amberSoft; ctx.lineWidth = 1.5; ctx.stroke(); }
    label(ctx, key, x + 53, ry + 20, inUse ? PALETTE.ink : PALETTE.amber, 16, 'center');
    label(ctx, text, x + 104, ry + 20, PALETTE.bone, 16, 'left', 500);
  });
  label(ctx, 'WASD move · MOUSE aim the lantern · P pause', x + 14, y + h - 10, 'rgba(239,230,214,0.6)', 12.5, 'left', 400);
}

/** Bottom centre: the one line of narration. */
function paintNarration(ctx, state) {
  const line = lineBeingTold(state);
  if (!line) return;
  ctx.font = `italic 26px ${SERIF}`;
  ctx.textAlign = 'center';
  const width = ctx.measureText(line.text).width;
  ctx.globalAlpha = line.fade;
  ctx.fillStyle = 'rgba(0,0,0,0.78)';
  ctx.fillRect(VIEW_W / 2 - width / 2 - 18, SUBTITLE.y, width + 36, SUBTITLE.h);
  ctx.fillStyle = PALETTE.bone;
  ctx.fillText(line.text, VIEW_W / 2, SUBTITLE.y + 32);
  ctx.globalAlpha = 1;
}

/** Draws the readouts over the house while a night is being played. */
export function paintHud(ctx, state) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.textBaseline = 'alphabetic';
  paintWhatRunsOut(ctx, state);
  paintNameAndRoom(ctx, state);
  paintMapPanel(ctx, state);
  paintJournalOfLessons(ctx, state);
  paintThreeWaysToNotBeFound(ctx, state);
  paintNarration(ctx, state);
}
