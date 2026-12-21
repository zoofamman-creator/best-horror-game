// The small things drawn into the house each frame: you and your lantern, room lamps, keys, flasks, matches and
// the front door. They are painted in greys before the darkness goes on, and their flames are added after it.

import { CELL, PALETTE } from './config.js';
import { lanternIsShining } from './lantern.js';

/** Where the lantern hangs: at the end of your arm, a little ahead and to the right of you. */
export function lanternPosition(player) {
  return { x: player.x + Math.cos(player.aim) * 15 - Math.sin(player.aim) * 7, y: player.y + Math.sin(player.aim) * 15 + Math.cos(player.aim) * 7 };
}

export function paintPlayerWithLantern(ctx, player) {
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.aim);
  const swing = player.moving ? Math.sin(player.stride) * 2.5 : 0;
  ctx.fillStyle = '#4c4c4c'; // coat
  ctx.strokeStyle = '#1b1b1b';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(-1, 0, 8, 12.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#5d5d5d'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(1, 10); ctx.lineTo(14, 7 + swing * 0.3); ctx.stroke(); // the arm holding the lantern out
  ctx.beginPath(); ctx.moveTo(1, -10); ctx.lineTo(6 + swing, -11); ctx.stroke();
  ctx.fillStyle = '#b9b9b9'; // head
  ctx.beginPath(); ctx.arc(1, 0, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a2a2a';
  ctx.fillRect(12, 4, 6, 6); // the lantern's body
  ctx.restore();
}

export function paintPickupsAndLamps(ctx, state) {
  for (const lamp of state.lamps) {
    ctx.fillStyle = '#2c2c2c';
    ctx.beginPath(); ctx.arc(lamp.x, lamp.y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b5b5b5'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(lamp.x, lamp.y, 6, 0, Math.PI * 2); ctx.stroke();
  }
  for (const item of state.pickups) {
    if (item.taken) continue;
    ctx.save();
    ctx.translate(item.x, item.y);
    if (item.kind === 'key') {
      ctx.strokeStyle = '#f2f2f2'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(-6, 0, 5, 0, Math.PI * 2); ctx.moveTo(-1, 0); ctx.lineTo(11, 0); ctx.moveTo(7, 0); ctx.lineTo(7, 5); ctx.moveTo(11, 0); ctx.lineTo(11, 5); ctx.stroke();
    } else if (item.kind === 'oil') {
      ctx.fillStyle = '#dadada'; ctx.strokeStyle = '#222'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(-6, -5, 12, 13, 3); ctx.fill(); ctx.stroke();
      ctx.fillRect(-2.5, -10, 5, 5); ctx.strokeRect(-2.5, -10, 5, 5);
    } else {
      ctx.fillStyle = '#cfcfcf'; ctx.strokeStyle = '#222'; ctx.lineWidth = 1.5;
      ctx.fillRect(-7, -4, 14, 9); ctx.strokeRect(-7, -4, 14, 9);
      ctx.fillStyle = '#444'; ctx.fillRect(-7, 2, 14, 3);
    }
    ctx.restore();
  }
}

/** The front door in the south wall: three locks while shut, a slab of daylight once it is open. */
export function paintFrontDoor(ctx, state) {
  const door = state.plan.frontDoor;
  if (state.dawn > 0) {
    ctx.fillStyle = '#f4f4f4';
    ctx.fillRect(door.x, door.y, door.w, door.h);
    ctx.fillStyle = '#6a6a6a';
    ctx.fillRect(door.x - 6, door.y - 4, 8, CELL * 0.9); // the door, swung in against the wall
    return;
  }
  ctx.fillStyle = '#6b6b6b';
  ctx.fillRect(door.x, door.y, door.w, 12);
  ctx.strokeStyle = '#1d1d1d'; ctx.lineWidth = 2; ctx.strokeRect(door.x, door.y, door.w, 12);
  for (let lock = 0; lock < 3; lock++) {
    ctx.fillStyle = lock < state.keys ? '#f0f0f0' : '#242424';
    ctx.beginPath(); ctx.arc(door.x + 20 + lock * 20, door.y + 6, 4, 0, Math.PI * 2); ctx.fill();
  }
}

/** Flames, drawn over the darkness in the one colour the game has. */
export function paintFlames(ctx, state) {
  ctx.globalCompositeOperation = 'lighter';
  const flame = (x, y, size) => {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, size);
    glow.addColorStop(0, 'rgba(255,236,190,0.95)');
    glow.addColorStop(0.25, 'rgba(244,167,60,0.6)');
    glow.addColorStop(1, 'rgba(244,167,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, size, 0, Math.PI * 2); ctx.fill();
  };
  for (const lamp of state.lamps) if (lamp.lit) flame(lamp.x, lamp.y, 30 + Math.sin(state.time * 11 + lamp.x) * 3);
  const at = lanternPosition(state.player);
  if (lanternIsShining(state)) flame(at.x, at.y, 16 * state.lantern.flicker);
  else if (state.lantern.oil > 0) flame(at.x, at.y, 5);
  if (state.dawn > 0) { // the open doorway: daylight itself, brighter than anything the house has held all night
    const door = state.plan.frontDoor;
    const day = ctx.createLinearGradient(0, door.y - 10, 0, door.y + door.h);
    day.addColorStop(0, 'rgba(226,232,244,0)');
    day.addColorStop(0.35, 'rgba(226,232,244,0.95)');
    day.addColorStop(1, 'rgba(240,244,250,1)');
    ctx.fillStyle = day;
    ctx.fillRect(door.x, door.y - 10, door.w, door.h + 10);
  }
  ctx.globalCompositeOperation = 'source-over';
}

/** The ring a footstep sends out: sound made visible, so you can see how far a walking step carries. */
export function paintFootstepNoise(ctx, state) {
  const noise = state.noise;
  if (!noise) return;
  const age = (state.time - noise.at) / 0.55;
  if (age < 0 || age > 1) return;
  ctx.strokeStyle = PALETTE.amberSoft;
  ctx.globalAlpha = 0.3 * (1 - age);
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 9]);
  ctx.beginPath(); ctx.arc(noise.x, noise.y, 18 + (noise.radius - 18) * age, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}
