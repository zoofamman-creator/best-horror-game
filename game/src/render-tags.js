// Tags: the short labels that hang beside the things that matter, saying what each one is doing to you right now.
// "THE GUEST - HUNTING YOUR LIGHT", "LURE - 17 s LEFT", "KEY 2 OF 3 - THEN IT SNUFFS THE LAMPS".

import { VIEW_W, VIEW_H, ZOOM, PALETTE, LANTERN } from './config.js';
import { hasClearSightline } from './sightlines.js';
import { lanternIsShining } from './lantern.js';
import { LESSONS } from './guest-learning.js';
import { youCanMakeOutTheGuest } from './guest.js';
import { pointAlongRoute } from './safe-route.js';
import { LISTENER_HEIGHT } from './render-listener.js';
import { GUEST_HEIGHT } from './render-guest.js';
import { PLAYER_HEIGHT } from './render-player.js';
import { MONO } from './hud-parts.js';
import { youCanMakeOutTheWidow } from './widow.js';
import { youCanMakeOutTheGrin } from './grin.js';
import { WIDOW_HEIGHT } from './render-widow.js';
import { GRIN_HEIGHT } from './render-grin.js';

const WHAT_THE_GUEST_IS_DOING = {
  hunt: 'HUNTING YOUR LIGHT',
  drawn: 'HELD BY THE LAMP',
  search: 'SEARCHING WHERE YOUR LIGHT WAS',
  listen: 'COMING TO YOUR FOOTSTEP',
  drift: 'DRIFTING. IT HAS NOT SEEN YOU',
  recoil: 'WITHDRAWING',
};

/** Every tag worth showing this frame: where it hangs in the house (x, top, bottom) and what it says. */
export function tagsForThisFrame(state) {
  const { player, guest, plan } = state;
  const shining = lanternIsShining(state);
  const tags = [];
  const boardTags = [];
  const inYourView = (x, y, reach) => Math.hypot(x - player.x, y - player.y) < reach && hasClearSightline(plan, player.x, player.y, x, y);
  if (youCanMakeOutTheGuest(state)) {
    const doing = state.dawn > 0 ? 'STOPPED WHERE THE DAYLIGHT STARTS' : WHAT_THE_GUEST_IS_DOING[guest.mode];
    tags.push({ x: guest.x, top: guest.y - GUEST_HEIGHT, bottom: guest.y, text: `THE GUEST · ${doing}`, strong: true });
  }
  const ear = state.listener;
  if (ear.awake && Math.hypot(ear.x - player.x, ear.y - player.y) < 560 && hasClearSightline(plan, player.x, player.y, ear.x, ear.y)) {
    tags.push({ x: ear.x, top: ear.y - LISTENER_HEIGHT, bottom: ear.y, text: `THE LISTENER · ${ear.mode === 'comes' ? 'COMING TO A SOUND' : ear.mode === 'recoil' ? 'WITHDRAWING' : 'BLIND, LISTENING'}`, strong: true });
  }
  if (youCanMakeOutTheWidow(state)) {
    const w = state.widow;
    tags.push({ x: w.x, top: w.y - WIDOW_HEIGHT, bottom: w.y, text: `THE WIDOW · ${w.mode === 'lunge' ? 'LUNGING' : w.mode === 'held' ? 'FROZEN IN YOUR BEAM' : 'WALKS WHEN YOU LOOK AWAY'}`, strong: true });
  }
  for (const g of state.grins) if (youCanMakeOutTheGrin(state, g)) tags.push({ x: g.x, top: g.y - GRIN_HEIGHT * 0.6, bottom: g.y + GRIN_HEIGHT * 0.6, text: `THE CEILING GRIN · ${g.mode === 'lunge' ? 'IT DROPPED' : g.mode === 'drawn' ? 'HELD BY THE LAMP' : g.mode === 'spent' ? 'BACK IN THE ROOF' : 'WAITS IN THE HATCH'}`, strong: true });
  for (const board of plan.creaks) if (inYourView(board.x + board.w / 2, board.y + board.h / 2, shining ? 150 : 70)) boardTags.push({ x: board.x + board.w / 2, top: board.y, bottom: board.y + board.h, text: 'LOOSE BOARD · LOUD WHEN CREPT ON', strong: false });
  if (state.dawn === 0) {
    const you = shining ? 'LANTERN OPEN · IT CAN SEE THIS' : state.lantern.oil <= 0 ? 'LANTERN DRY · YOU ARE DARK' : 'SHUTTERED · IT CANNOT SEE YOU';
    tags.push({ x: player.x, top: player.y + 12 - PLAYER_HEIGHT, bottom: player.y + 14, text: you, strong: false });
  }
  for (const lamp of state.lamps) {
    if (lamp.lit) tags.push({ x: lamp.x, top: lamp.y - 16, bottom: lamp.y + 16, text: `LURE · ${Math.ceil(lamp.burn)} s LEFT`, strong: false });
    else if (inYourView(lamp.x, lamp.y, 130)) tags.push({ x: lamp.x, top: lamp.y - 14, bottom: lamp.y + 14, text: state.matches > 0 ? 'LAMP · E + 1 MATCH = A LURE' : 'LAMP · NO MATCH TO LIGHT IT', strong: false });
  }
  for (const item of state.pickups) {
    if (item.taken || !inYourView(item.x, item.y, shining ? 360 : 90)) continue;
    const next = LESSONS[state.keys + 1];
    const text = item.kind === 'key' ? `KEY ${state.keys + 1} OF 4 · THEN ${next ? next.rule : 'RUN'}` : item.kind === 'oil' ? `OIL +${Math.round(LANTERN.flaskRefill * 100)}%` : 'MATCH +1 LURE';
    tags.push({ x: item.x, top: item.y - 14, bottom: item.y + 14, text, strong: false });
  }
  const door = plan.frontDoor;
  if (state.dawn > 0 || inYourView(door.x + door.w / 2, door.y - 20, 300)) tags.push({ x: door.x + door.w / 2, top: door.y - 30, bottom: door.y + 4, text: `FRONT DOOR · ${state.keys} OF 4 LOCKS OPEN`, strong: false });
  const route = state.route;
  if (route && route.points.length > 1 && state.dawn === 0) {
    const at = pointAlongRoute(route, 120);
    const verdict = route.stepsInItsSight > 0 ? `CROSSES ITS SIGHT FOR ${route.stepsInItsSight} STEPS` : 'OUT OF ITS SIGHT';
    tags.push({ x: at.x, top: at.y - 6, bottom: at.y + 6, text: `ROUTE TO ${route.goal.name} · ${verdict}`, strong: false });
  }
  tags.push(...boardTags);
  return tags.slice(0, 8);
}

const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));

/** Draws the tags in screen space, each in the first free spot around its thing: above, right, left, below. */
export function paintTags(ctx, state, rectsToKeepClear) {
  const taken = [...rectsToKeepClear];
  const { camera } = state;
  const you = { x: (state.player.x - camera.x) * ZOOM - 34, y: (state.player.y - camera.y) * ZOOM - 100, w: 68, h: 130 };
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.textBaseline = 'alphabetic';
  for (const tag of tagsForThisFrame(state)) {
    const size = tag.strong ? 23 : 18;
    ctx.font = `700 ${size}px ${MONO}`;
    const w = ctx.measureText(tag.text).width + 22;
    const h = size + 15;
    const sx = (tag.x - camera.x) * ZOOM;
    const top = (tag.top - camera.y) * ZOOM;
    const bottom = (tag.bottom - camera.y) * ZOOM;
    if (sx < -30 || sx > VIEW_W + 30 || bottom < 0 || top > VIEW_H) continue;
    const middle = (top + bottom) / 2 - h / 2;
    const keepOffYou = tag.text.startsWith('LANTERN OPEN') || tag.text.startsWith('SHUTTERED') || tag.text.startsWith('LANTERN DRY') ? [] : [you];
    const tries = [[sx - w / 2, top - h - 16], [sx + 34, middle], [sx - 34 - w, middle], [sx - w / 2, bottom + 14], [sx - w / 2, top - h * 2 - 24], [sx + 34, top - h - 16], [sx - 34 - w, bottom + 14]];
    let box = null;
    for (const [x, y] of tries) {
      const candidate = { x: clamp(x, 8, VIEW_W - w - 8), y: clamp(y, 8, VIEW_H - h - 8), w, h };
      if (![...taken, ...keepOffYou].some((other) => overlaps(other, candidate))) { box = candidate; break; }
    }
    if (!box) continue;
    taken.push(box);
    const colour = tag.strong ? PALETTE.bone : PALETTE.amber;
    ctx.strokeStyle = colour; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.7;
    ctx.beginPath(); ctx.moveTo(sx, clamp(box.y + h / 2, top, bottom)); ctx.lineTo(box.x + w / 2, box.y + h / 2); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(5,5,8,0.9)';
    ctx.beginPath(); ctx.roundRect(box.x, box.y, w, h, 5); ctx.fill();
    ctx.lineWidth = tag.strong ? 2.5 : 1.6; ctx.stroke();
    ctx.fillStyle = colour;
    ctx.textAlign = 'left';
    ctx.fillText(tag.text, box.x + 11, box.y + h - 10);
  }
}
