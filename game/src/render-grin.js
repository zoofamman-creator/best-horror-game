// How the Ceiling Grin looks: a dark blue-black skull face in a square gap in the ceiling, spiky hair, two glowing
// red-orange ringed eyes, a wide grin of small white teeth, and spindly clawed hands gripping the hatch's edge.

export const GRIN_HEIGHT = 70;
const SKIN = '#0d1430';
const RIM = '#2c3f78';

/** The hatch itself: a dark square with a splintered frame. */
function paintHatch(ctx) {
  ctx.fillStyle = '#02030a'; ctx.fillRect(-36, -28, 72, 56);
  ctx.strokeStyle = '#4b5272'; ctx.lineWidth = 5; ctx.strokeRect(-38, -30, 76, 60);
  ctx.strokeStyle = '#7d86ad'; ctx.lineWidth = 1.5; ctx.strokeRect(-41, -33, 82, 66);
  ctx.fillStyle = '#4b5272';
  for (const [x, y, w] of [[-44, -12, 12], [32, 8, 14], [-8, 30, 18]]) ctx.fillRect(x, y, w, 3);
}

/** The face, `drop` 0..1 how far it has come out of the gap; `glow` 0..1 how brightly its eyes burn. */
function paintFace(ctx, time, drop, glow, lit) {
  const s = 1 + drop * 0.55;
  ctx.save(); ctx.translate(0, drop * 14); ctx.scale(s, s);
  ctx.strokeStyle = lit ? RIM : '#0a0f24'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; // spiky hair
  for (let i = 0; i < 15; i++) {
    const a = Math.PI * (1.08 + (i / 14) * 0.84);
    const len = 14 + (i * 7 % 9);
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * 20, Math.sin(a) * 22); ctx.lineTo(Math.cos(a) * (20 + len) + (i % 2 ? 3 : -3), Math.sin(a) * (22 + len)); ctx.stroke();
  }
  ctx.fillStyle = lit ? '#152050' : SKIN; // a skull: broad brow, narrow jaw
  ctx.beginPath(); ctx.moveTo(-22, -10); ctx.quadraticCurveTo(-24, -26, 0, -27); ctx.quadraticCurveTo(24, -26, 22, -10); ctx.quadraticCurveTo(20, 6, 11, 20); ctx.quadraticCurveTo(0, 25, -11, 20); ctx.quadraticCurveTo(-20, 6, -22, -10); ctx.fill();
  for (const side of [-1, 1]) { // the eyes: a dark ring, a red-orange burn, a small black pupil
    const ex = side * 10.5, ey = -8;
    ctx.fillStyle = '#04050f'; ctx.beginPath(); ctx.arc(ex, ey, 9.5, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createRadialGradient(ex, ey, 1, ex, ey, 8);
    g.addColorStop(0, `rgba(255,${150 + 70 * glow},90,1)`); g.addColorStop(0.7, `rgba(${200 + 55 * glow},58,34,1)`); g.addColorStop(1, 'rgba(120,20,16,1)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex, ey, 7.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#12040a'; ctx.beginPath(); ctx.arc(ex + side * 0.6, ey + 0.4, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#02030a'; ctx.beginPath(); ctx.moveTo(-2.4, 2); ctx.lineTo(0, -2); ctx.lineTo(2.4, 2); ctx.lineTo(0, 4); ctx.fill(); // nose
  ctx.fillStyle = '#04050f'; ctx.beginPath(); ctx.moveTo(-14, 8); ctx.quadraticCurveTo(0, 20 + drop * 4, 14, 8); ctx.quadraticCurveTo(0, 12, -14, 8); ctx.fill(); // the grin
  ctx.fillStyle = '#f0f0e6';
  ctx.beginPath(); ctx.moveTo(-13, 8.6);
  for (let i = 0; i < 9; i++) { const x = -12 + i * 3; const y = 9.8 + Math.sin(((i + 0.5) / 9) * Math.PI) * 3.4; ctx.lineTo(x - 1.2, y - 0.6); ctx.lineTo(x + 0.3, y + 3.4); ctx.lineTo(x + 1.5, y - 0.4); }
  ctx.fill();
  ctx.beginPath(); ctx.moveTo(-11, 14);
  for (let i = 0; i < 7; i++) { const x = -10 + i * 3.3; const y = 14.2 + Math.sin(((i + 0.5) / 7) * Math.PI) * 2.6; ctx.lineTo(x - 1, y); ctx.lineTo(x + 0.5, y - 3); ctx.lineTo(x + 1.6, y); }
  ctx.fill();
  ctx.restore();
}

/** Spindly arms and claws gripping the frame, longer and more bent as it comes out. */
function paintLimbs(ctx, drop, lit) {
  ctx.strokeStyle = lit ? '#1a2760' : '#0b1128'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 16, 14); ctx.lineTo(side * (30 + drop * 8), 24 + drop * 6); ctx.lineTo(side * (42 + drop * 14), 36 + drop * 22); ctx.stroke();
    ctx.lineWidth = 1.8;
    const hx = side * (42 + drop * 14), hy = 36 + drop * 22;
    for (let f = -1; f <= 1; f++) { ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + side * 9 + f * 3, hy + 9 + f * 5 + drop * 6); ctx.stroke(); }
    ctx.lineWidth = 3.4;
  }
}

/**
 * One hatch. `seen` is whether you can make out what is in it: a lurking Grin you cannot see shows only a faint
 * red glint, and a seen one is painted whole. `lunge` 0..1 is how far it has dropped.
 */
export function paintCeilingGrin(ctx, g, time, seen, lunge, glow = 0.7) {
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.scale(g.mode === 'lunge' ? 1.45 : 1.25, g.mode === 'lunge' ? 1.45 : 1.25);
  if (seen) {
    paintHatch(ctx);
    ctx.save(); ctx.beginPath(); ctx.rect(-36, -28, 72, 56); if (lunge < 0.05) ctx.clip();
    paintLimbs(ctx, lunge, true);
    paintFace(ctx, time, lunge, glow, true);
    ctx.restore();
    ctx.globalCompositeOperation = 'lighter'; // the glow the eyes spill
    for (const side of [-1, 1]) {
      const r = ctx.createRadialGradient(side * 10.5, -8 + lunge * 14, 2, side * 10.5, -8 + lunge * 14, 30);
      r.addColorStop(0, `rgba(255,110,50,${0.55 * glow})`); r.addColorStop(1, 'rgba(255,60,20,0)');
      ctx.fillStyle = r; ctx.fillRect(side * 10.5 - 30, -8 + lunge * 14 - 30, 60, 60);
    }
  } else { // only a faint pair of red points in the dark gap
    ctx.fillStyle = `rgba(255,90,40,${0.25 + 0.2 * Math.sin(time * 2.4)})`;
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(side * 10.5, -8, 1.6, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
}
