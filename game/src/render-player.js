// How you look: a small figure in a coat and a flat cap, standing upright, holding the lantern out toward wherever
// the mouse points. Small on purpose. The Guest is three times your height.

const DRAWN_LARGER = 1.3;
export const PLAYER_HEIGHT = 50 * DRAWN_LARGER;

/** Where the lantern hangs at the end of your arm, in the house: the flame is drawn here. */
export function lanternPosition(player) {
  return { x: player.x + Math.cos(player.aim) * 14 * DRAWN_LARGER, y: player.y + 12 + (-21 + Math.sin(player.aim) * 6) * DRAWN_LARGER };
}

export function paintPlayerStanding(ctx, player, lanternIsShining) {
  const bob = player.moving ? Math.abs(Math.sin(player.stride)) * 1.6 : 0;
  const stride = player.moving ? Math.sin(player.stride) * 4 : 0;
  const hand = lanternPosition(player);
  ctx.save();
  ctx.translate(player.x, player.y + 12); // your feet
  ctx.scale(DRAWN_LARGER, DRAWN_LARGER);
  ctx.lineCap = 'round';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.ellipse(0, 0, 12, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#17140f'; ctx.lineWidth = 4.6; // legs
  ctx.beginPath(); ctx.moveTo(-3.5, -15); ctx.lineTo(-3.5 + stride, -1); ctx.moveTo(3.5, -15); ctx.lineTo(3.5 - stride, -1); ctx.stroke();
  ctx.fillStyle = lanternIsShining ? '#8a6f4a' : '#44454e'; // the coat takes the lantern's colour only while it is open
  ctx.strokeStyle = '#0d0b09'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(-7.5, -35 + bob); ctx.lineTo(7.5, -35 + bob); ctx.lineTo(10.5, -13); ctx.lineTo(-10.5, -13); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = lanternIsShining ? '#e2c9a0' : '#8d8f9a'; // face
  ctx.beginPath(); ctx.arc(0, -41 + bob, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#15120e'; // flat cap
  ctx.beginPath(); ctx.ellipse(0, -45 + bob, 8.6, 3.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-5.5, -50 + bob, 11, 5);
  const hx = (hand.x - player.x) / DRAWN_LARGER;
  const hy = (hand.y - (player.y + 12)) / DRAWN_LARGER;
  ctx.strokeStyle = lanternIsShining ? '#8a6f4a' : '#44454e'; ctx.lineWidth = 4.2; // the arm that holds the lantern out
  ctx.beginPath(); ctx.moveTo(Math.sign(hx || 1) * 6, -31 + bob); ctx.lineTo(hx, hy - 6); ctx.stroke();
  ctx.fillStyle = '#0f0d0a'; // the lantern: a handle, a cage, and a window that glows while there is oil
  ctx.fillRect(hx - 3.5, hy - 5, 7, 10);
  ctx.strokeStyle = '#0f0d0a'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(hx, hy - 5, 3, Math.PI, 0); ctx.stroke();
  ctx.restore();
}
