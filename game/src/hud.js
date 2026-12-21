// The readouts around the edge of the screen, all at 17 px or larger: the name plate, the banner naming the mechanic
// in play, what runs out (oil, matches, pulse, keys) along the bottom, the house map, the journal of what the Guest
// has learned, and the three ways to not be found with the one you are using lit up.

import { VIEW_W, VIEW_H, PALETTE, PLAYER, LANTERN, ROOM_LAMP, KEYS_NEEDED } from './config.js';
import { roomAt } from './house-plan.js';
import { lessonsLearnedSoFar, LESSONS } from './guest-learning.js';
import { lanternIsShining } from './lantern.js';
import { lineBeingTold } from './narration.js';
import { MONO, SERIF, label, panel, paintKeyGlyph } from './hud-parts.js';
import { paintHouseMap } from './hud-house-map.js';
import { bannerForThisMoment } from './hud-banner.js';
import { stormCaptionRect, paintStormCaption } from './render-storm.js';

const BAR = { x: 0, y: VIEW_H - 62, w: VIEW_W, h: 62 };
const PLATE = { x: 16, y: 14, w: 330, h: 84 };
const BANNER = { x: 366, y: 14, w: 580, h: 84 };
const MAP = { x: VIEW_W - 318, y: 14, w: 302, h: 202 };
const SUBTITLE = { x: 200, y: BAR.y - 56, w: VIEW_W - 400, h: 44 };
const WAYS = { x: VIEW_W - 480, y: SUBTITLE.y - 12 - 138, w: 464, h: 138 };
const journalRect = (state) => { const n = lessonsLearnedSoFar(state).length; const h = 44 + n * 29 + 26; return { x: 16, y: SUBTITLE.y - 12 - h, w: 500, h }; };

/** The parts of the screen the readouts cover, so tags hang somewhere else. */
export function hudPanelRects(state) {
  return [BAR, PLATE, BANNER, MAP, WAYS, journalRect(state), ...(lineBeingTold(state) ? [SUBTITLE] : []), ...(stormCaptionRect(state) ? [stormCaptionRect(state)] : [])];
}

/** The bar along the bottom: what runs out. Oil with the seconds it is worth, matches, pulse, door keys. */
function paintWhatRunsOut(ctx, state) {
  const { x, y, w, h } = BAR;
  ctx.fillStyle = 'rgba(3,3,6,0.9)'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(244,167,60,0.5)'; ctx.fillRect(x, y, w, 2);
  const mid = y + 40;
  const oil = state.lantern.oil;
  label(ctx, 'OIL', 20, mid, PALETTE.amberSoft, 22);
  ctx.strokeStyle = PALETTE.amberSoft; ctx.lineWidth = 2; ctx.strokeRect(70, y + 16, 190, 28);
  ctx.fillStyle = oil < 0.15 && Math.sin(state.time * 9) > 0 ? PALETTE.bone : PALETTE.amber;
  ctx.fillRect(73, y + 19, 184 * oil, 22);
  label(ctx, `${Math.round(oil * 100)}% · ${Math.round(oil * LANTERN.burnSeconds)} s`, 272, mid, PALETTE.bone, 22);
  label(ctx, 'MATCHES', 450, mid, PALETTE.amberSoft, 22);
  for (let i = 0; i < 5; i++) {
    const have = i < state.matches;
    ctx.fillStyle = have ? PALETTE.bone : 'rgba(239,230,214,0.16)';
    ctx.fillRect(578 + i * 22, y + 20, 6, 26);
    ctx.fillStyle = have ? PALETTE.amber : 'rgba(244,167,60,0.2)';
    ctx.beginPath(); ctx.arc(581 + i * 22, y + 20, 6.5, 0, Math.PI * 2); ctx.fill();
  }
  label(ctx, 'PULSE', 722, mid, PALETTE.amberSoft, 22);
  for (let i = 0; i < PLAYER.startPulse; i++) {
    const beat = i < state.player.pulse ? 1 + 0.14 * Math.max(0, Math.sin(state.time * 5 - i)) : 1;
    ctx.save(); ctx.translate(823 + i * 34, y + 31); ctx.rotate(Math.PI / 4); ctx.scale(beat, beat);
    if (i < state.player.pulse) { ctx.fillStyle = PALETTE.amber; ctx.fillRect(-9, -9, 18, 18); } else { ctx.strokeStyle = PALETTE.amberDim; ctx.lineWidth = 2; ctx.strokeRect(-9, -9, 18, 18); }
    ctx.restore();
  }
  label(ctx, 'KEYS', 940, mid, PALETTE.amberSoft, 22);
  for (let i = 0; i < KEYS_NEEDED; i++) paintKeyGlyph(ctx, 1010 + i * 50, y + 31, i < state.keys ? PALETTE.amber : PALETTE.amberDim, 3.4);
  label(ctx, `${state.keys}/${KEYS_NEEDED}`, VIEW_W - 20, mid, PALETTE.bone, 24, 'right');
}

/** Top left: the game's name and the room you are standing in, large. */
function paintNameAndRoom(ctx, state) {
  panel(ctx, PLATE.x, PLATE.y, PLATE.w, PLATE.h);
  ctx.font = `700 36px ${SERIF}`; ctx.textAlign = 'left'; ctx.fillStyle = PALETTE.amber;
  ctx.fillText('LAMPBLACK', PLATE.x + 16, PLATE.y + 40);
  const room = roomAt(state.plan, state.player.x, state.player.y);
  label(ctx, room ? room.name : 'A DOORWAY', PLATE.x + 16, PLATE.y + 70, PALETTE.bone, 20);
}

/** Top centre: the mechanic in play and the choice it puts to you. Red-edged while something is coming. */
function paintBanner(ctx, state) {
  const b = bannerForThisMoment(state);
  if (!b) return;
  const { x, y, w, h } = BANNER;
  ctx.fillStyle = 'rgba(4,3,5,0.88)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 7); ctx.fill();
  ctx.strokeStyle = b.alarm ? '#d2452c' : PALETTE.amber; ctx.lineWidth = b.alarm ? 3 : 2; ctx.stroke();
  ctx.font = `700 25px ${MONO}`; ctx.textAlign = 'center'; ctx.fillStyle = b.alarm ? '#ff8a5c' : PALETTE.amber;
  ctx.fillText(b.title, x + w / 2, y + 36, w - 24);
  ctx.font = `600 19px ${MONO}`; ctx.fillStyle = PALETTE.bone;
  ctx.fillText(b.choice, x + w / 2, y + 66, w - 24);
}

/** Top right: the house map. */
function paintMapPanel(ctx, state) {
  panel(ctx, MAP.x, MAP.y, MAP.w, MAP.h);
  label(ctx, `HOUSE · ${state.plan.rooms.length} ROOMS · ${state.lamps.length} LAMPS`, MAP.x + 12, MAP.y + 24, PALETTE.amberSoft, 17);
  paintHouseMap(ctx, state, MAP.x + 10, MAP.y + 36, 0.123);
  label(ctx, '● you ◆ key ▲ Guest ✕ Listener', MAP.x + MAP.w / 2, MAP.y + MAP.h - 10, 'rgba(239,230,214,0.85)', 14.5, 'center', 600);
}

/** Left, above the bar: the journal. Each line is a rule the Guest has learned, which is also a rule you now play by. */
function paintJournalOfLessons(ctx, state) {
  const lessons = lessonsLearnedSoFar(state);
  const { x, y, w, h } = journalRect(state);
  panel(ctx, x, y, w, h);
  label(ctx, `WHAT IT HAS LEARNED · ${lessons.length} OF ${LESSONS.length}`, x + 14, y + 29, PALETTE.amberSoft, 18);
  lessons.forEach((lesson, i) => {
    const fresh = i === lessons.length - 1 && state.time - state.lessonLearnedAt < 6 && Math.sin(state.time * 8) > 0;
    label(ctx, `${i + 1}. ${lesson.rule}`, x + 14, y + 60 + i * 29, fresh ? PALETTE.bone : PALETTE.amber, 20);
  });
  const last = lessons[lessons.length - 1];
  label(ctx, last.note, x + 14, y + h - 12, PALETTE.bone, 16, 'left', 500);
}

/** Right, above the bar: shutter, creep, lure. The row you are using right now has its key filled in. */
function paintThreeWaysToNotBeFound(ctx, state) {
  const { x, y, w, h } = WAYS;
  panel(ctx, x, y, w, h);
  label(ctx, 'THREE WAYS TO NOT BE FOUND', x + 14, y + 28, PALETTE.amberSoft, 18);
  const shining = lanternIsShining(state);
  const p = state.player;
  const rows = [
    ['SPACE', !shining, shining ? 'SHUTTER: hidden, nearly blind' : 'SHUTTERED: it cannot see you'],
    ['SHIFT', p.creeping, p.creeping ? 'CREEPING: silent, and slow' : state.keys >= 1 ? 'CREEP: it hears walking now' : 'CREEP: it is not listening yet'],
    ['E', false, state.matches > 0 ? `MATCH ON A LAMP: lure, ${ROOM_LAMP.burnSeconds} s` : 'NO MATCHES LEFT: no more lures'],
  ];
  rows.forEach(([key, inUse, text], i) => {
    const ry = y + 42 + i * 31;
    ctx.beginPath(); ctx.roundRect(x + 14, ry, 82, 26, 4);
    if (inUse) { ctx.fillStyle = PALETTE.amber; ctx.fill(); } else { ctx.strokeStyle = PALETTE.amberSoft; ctx.lineWidth = 1.5; ctx.stroke(); }
    label(ctx, key, x + 55, ry + 20, inUse ? PALETTE.ink : PALETTE.amber, 17, 'center');
    label(ctx, text, x + 108, ry + 20, PALETTE.bone, 17, 'left', 600);
  });
}

/** Above the bar, centre: the one line of narration. */
function paintNarration(ctx, state) {
  const line = lineBeingTold(state);
  if (!line) return;
  ctx.font = `italic 27px ${SERIF}`;
  ctx.textAlign = 'center';
  const width = Math.min(VIEW_W - 60, ctx.measureText(line.text).width);
  ctx.globalAlpha = line.fade;
  ctx.fillStyle = 'rgba(0,0,0,0.8)';
  ctx.fillRect(VIEW_W / 2 - width / 2 - 18, SUBTITLE.y, width + 36, SUBTITLE.h);
  ctx.fillStyle = PALETTE.bone;
  ctx.fillText(line.text, VIEW_W / 2, SUBTITLE.y + 32, VIEW_W - 60);
  ctx.globalAlpha = 1;
}

/** Draws the readouts over the house while a night is being played. */
export function paintHud(ctx, state) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.textBaseline = 'alphabetic';
  paintWhatRunsOut(ctx, state);
  paintNameAndRoom(ctx, state);
  paintBanner(ctx, state);
  paintMapPanel(ctx, state);
  paintJournalOfLessons(ctx, state);
  paintThreeWaysToNotBeFound(ctx, state);
  paintNarration(ctx, state);
  paintStormCaption(ctx, state);
}
