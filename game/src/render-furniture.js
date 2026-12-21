// Furniture and the loose things left on the floors, painted from above in greys. Nothing here is lit: the painter
// draws the house as it would look with every lamp on, and the darkness is laid over it afterwards.

const OUTLINE = '#1d1d1d';

function block(ctx, x, y, w, h, fill, radius = 3) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(x + 3, y + 4, w, h);
  ctx.fillStyle = fill;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.stroke();
}

function line(ctx, x0, y0, x1, y1, colour, width = 1.5) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

/** A stable 0..1 number from two integers, so scattered things land in the same place every night. */
export function scatter(a, b) {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

const PAINTERS = {
  bed(ctx, x, y, w, h) {
    block(ctx, x, y, w, h, '#7a7a7a', 5);
    block(ctx, x + 8, y + 8, w - 16, 30, '#c4c4c4', 8); // pillow, still dented
    ctx.fillStyle = '#9b9b9b'; // blanket dragged half off the bed
    ctx.beginPath();
    ctx.moveTo(x + 2, y + h * 0.45); ctx.lineTo(x + w - 2, y + h * 0.32); ctx.lineTo(x + w + 14, y + h * 0.8); ctx.lineTo(x + w - 2, y + h - 2); ctx.lineTo(x + 2, y + h - 2);
    ctx.closePath(); ctx.fill(); ctx.strokeStyle = OUTLINE; ctx.stroke();
    for (let i = 0; i < 4; i++) line(ctx, x + 10 + i * 24, y + h * 0.5, x + 22 + i * 24, y + h - 8, '#6f6f6f');
  },
  crib(ctx, x, y, w, h) {
    block(ctx, x, y, w, h, '#8d8d8d', 4);
    block(ctx, x + 7, y + 7, w - 14, h - 14, '#b9b9b9', 3);
    for (let i = 1; i < 9; i++) line(ctx, x, y + (h * i) / 9, x + 7, y + (h * i) / 9, OUTLINE);
    for (let i = 1; i < 9; i++) line(ctx, x + w - 7, y + (h * i) / 9, x + w, y + (h * i) / 9, OUTLINE);
    ctx.fillStyle = '#6a6a6a'; // a blanket folded back, nobody under it
    ctx.fillRect(x + 9, y + h * 0.5, w - 18, h * 0.38);
  },
  cupboard(ctx, x, y, w, h) {
    block(ctx, x, y, w, h, '#595959');
    if (w > h) { line(ctx, x + w / 2, y + 2, x + w / 2, y + h - 2, OUTLINE); } else { line(ctx, x + 2, y + h / 2, x + w - 2, y + h / 2, OUTLINE); }
    ctx.fillStyle = '#a5a5a5';
    ctx.fillRect(x + w / 2 - 6, y + h / 2 - 2, 4, 4);
    ctx.fillRect(x + w / 2 + 3, y + h / 2 - 2, 4, 4);
  },
  bookshelf(ctx, x, y, w, h) {
    block(ctx, x, y, w, h, '#4d4d4d', 1);
    const along = Math.max(w, h);
    for (let i = 4; i < along - 6; i += 7) {
      ctx.fillStyle = scatter(i, x) > 0.25 ? ['#8f8f8f', '#6b6b6b', '#a8a8a8'][i % 3] : '#2a2a2a'; // gaps where books were taken
      if (w > h) ctx.fillRect(x + i, y + 4, 5, h - 8); else ctx.fillRect(x + 4, y + i, w - 8, 5);
    }
  },
  tub(ctx, x, y, w, h) {
    block(ctx, x, y, w, h, '#c9c9c9', 22);
    ctx.fillStyle = '#3b3b3b'; // the water never drained
    ctx.beginPath(); ctx.roundRect(x + 9, y + 12, w - 18, h - 24, 18); ctx.fill();
    ctx.fillStyle = '#8a8a8a'; ctx.beginPath(); ctx.arc(x + w / 2, y + 18, 4, 0, 7); ctx.fill();
  },
  basin(ctx, x, y, w, h) {
    block(ctx, x, y, w, h, '#c2c2c2', 10);
    ctx.fillStyle = '#6e6e6e'; ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2, w / 2 - 9, h / 2 - 9, 0, 0, 7); ctx.fill();
  },
  desk(ctx, x, y, w, h) {
    block(ctx, x, y, w, h, '#6a6a6a');
    for (let i = 0; i < 5; i++) { // papers squared away, then one knocked askew
      ctx.save(); ctx.translate(x + 22 + i * 26, y + 18 + scatter(i, 3) * 26); ctx.rotate((scatter(i, 9) - 0.5) * (i === 3 ? 1.6 : 0.3));
      ctx.fillStyle = '#d2d2d2'; ctx.fillRect(-9, -12, 18, 24); ctx.restore();
    }
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x + w - 16, y + 14, 6, 0, 7); ctx.fill();
  },
  chair(ctx, x, y, w, h) {
    block(ctx, x + 4, y + 4, w - 8, h - 8, '#777');
    line(ctx, x + 4, y + 6, x + w - 4, y + 6, '#3a3a3a', 5);
  },
  fallenchair(ctx, x, y, w, h) {
    ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(0.7);
    block(ctx, -w / 2 + 4, -h / 2 + 8, w - 8, h - 14, '#777');
    for (const side of [-1, 1]) line(ctx, side * (w / 2 - 6), h / 2 - 8, side * (w / 2 + 2), h / 2 + 12, '#555', 4);
    ctx.restore();
  },
  armchair(ctx, x, y, w, h) {
    block(ctx, x, y, w, h, '#636363', 9);
    block(ctx, x + 9, y + 12, w - 18, h - 18, '#868686', 6);
  },
  sheetsofa(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x + 3, y + 5, w + 8, h + 6);
    ctx.fillStyle = '#cfcfcf'; ctx.strokeStyle = '#6d6d6d'; ctx.lineWidth = 2; // a dust sheet, sagging over the arms
    ctx.beginPath(); ctx.moveTo(x - 6, y + 4);
    for (let i = 0; i <= 8; i++) ctx.lineTo(x - 6 + ((w + 12) * i) / 8, y - 4 + (i % 2) * 7);
    for (let i = 8; i >= 0; i--) ctx.lineTo(x - 6 + ((w + 12) * i) / 8, y + h + 9 - (i % 2) * 8);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    for (let i = 1; i < 6; i++) line(ctx, x + (w * i) / 6, y + 6, x + (w * i) / 6 + 6, y + h, '#a9a9a9');
  },
  table(ctx, x, y, w, h) { block(ctx, x, y, w, h, '#757575', 6); },
  stove(ctx, x, y, w, h) {
    block(ctx, x, y, w, h, '#3e3e3e');
    for (const cx of [0.28, 0.72]) { ctx.strokeStyle = '#8b8b8b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + w * cx, y + h / 2, 11, 0, 7); ctx.stroke(); }
  },
  piano(ctx, x, y, w, h) {
    block(ctx, x, y, w, h, '#2f2f2f');
    ctx.fillStyle = '#dcdcdc'; ctx.fillRect(x + 8, y + h - 16, w - 16, 12); // the lid was left up
    for (let i = x + 12; i < x + w - 10; i += 6) line(ctx, i, y + h - 16, i, y + h - 4, '#333', 1);
  },
  stool(ctx, x, y, w, h) { ctx.save(); ctx.translate(x + w / 2, y + h / 2); block(ctx, -w / 2 + 3, -h / 2 + 3, w - 6, h - 6, '#6c6c6c', 12); line(ctx, 8, 8, 20, 18, '#555', 4); ctx.restore(); },
  crates(ctx, x, y, w, h) {
    block(ctx, x, y, w, h, '#6b6b6b', 1);
    line(ctx, x, y, x + w, y + h, '#3a3a3a', 3); line(ctx, x + w, y, x, y + h, '#3a3a3a', 3);
    ctx.strokeStyle = '#3a3a3a'; ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
  },
  workbench(ctx, x, y, w, h) {
    block(ctx, x, y, w, h, '#6f6f6f', 1);
    for (let i = 0; i < 5; i++) line(ctx, x + 8, y + 16 + i * 30, x + w - 10, y + 24 + i * 30 + scatter(i, 5) * 8, '#2c2c2c', 4);
  },
};
const SAME_AS = { altar: 'cupboard', statue: 'cupboard', cask: 'crates', pew: 'bench', planter: 'table', pallet: 'table', wardrobe: 'cupboard', toychest: 'cupboard', dresser: 'cupboard', pantry: 'cupboard', icebox: 'cupboard', cabinet: 'cupboard', shelf: 'cupboard', clock: 'cupboard', coatrack: 'cupboard', console: 'table', sidetable: 'table', counter: 'table', bench: 'table', rocker: 'armchair', sink: 'basin', toilet: 'basin' };

/** Paints one piece of furniture at its place in the house. */
export function paintFurniture(ctx, f) {
  (PAINTERS[f.kind] ?? PAINTERS[SAME_AS[f.kind]] ?? PAINTERS.table)(ctx, f.x, f.y, f.w, f.h);
}

/** Paints one thing left on the floor: rugs, papers, a child's blocks, an open suitcase, a meal that was never eaten. */
export function paintThingLeftBehind(ctx, kind, x, y, w, h) {
  if (kind === 'rug' || kind === 'runner') {
    ctx.fillStyle = kind === 'rug' ? '#5c5c5c' : '#565656';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#7e7e7e'; ctx.lineWidth = 2; ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
    if (kind === 'rug') { ctx.save(); ctx.fillStyle = '#6a6a6a'; ctx.beginPath(); ctx.moveTo(x + w, y + h); ctx.lineTo(x + w - 46, y + h); ctx.lineTo(x + w - 14, y + h - 34); ctx.closePath(); ctx.fill(); ctx.restore(); } // a corner kicked up
    return;
  }
  if (kind === 'puddle') { ctx.fillStyle = 'rgba(20,20,20,0.6)'; ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0.4, 0, 7); ctx.fill(); return; }
  if (kind === 'suitcase') {
    block(ctx, x, y, w * 0.5, h, '#525252'); block(ctx, x + w * 0.5, y, w * 0.5, h, '#6a6a6a'); // open, half packed
    ctx.fillStyle = '#bdbdbd'; ctx.fillRect(x + w * 0.56, y + 6, w * 0.3, h - 14);
    return;
  }
  if (kind === 'plates') {
    for (let i = 0; i < 3; i++) { ctx.fillStyle = '#d6d6d6'; ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + 18 + i * 44, y + 16 + (i % 2) * 34, 11, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#4a4a4a'; ctx.beginPath(); ctx.arc(x + 18 + i * 44, y + 16 + (i % 2) * 34, 5, 0, 7); ctx.fill(); }
    return;
  }
  const count = kind === 'papers' ? 9 : kind === 'letters' ? 4 : 6;
  for (let i = 0; i < count; i++) {
    const px = x + scatter(i, x) * w;
    const py = y + scatter(i, y + 7) * h;
    ctx.save(); ctx.translate(px, py); ctx.rotate(scatter(i, x + y) * 6.28);
    if (kind === 'papers' || kind === 'letters') { ctx.fillStyle = '#cdcdcd'; ctx.fillRect(-7, -9, 14, 18); line(ctx, -4, -4, 4, -4, '#777', 1); line(ctx, -4, 0, 4, 0, '#777', 1); }
    else if (kind === 'blocks') { ctx.fillStyle = ['#b5b5b5', '#8c8c8c', '#dedede'][i % 3]; ctx.fillRect(-5, -5, 10, 10); ctx.strokeStyle = '#333'; ctx.lineWidth = 1; ctx.strokeRect(-5, -5, 10, 10); }
    else if (kind === 'shards') { ctx.fillStyle = '#e3e3e3'; ctx.beginPath(); ctx.moveTo(-6, 3); ctx.lineTo(5, -5); ctx.lineTo(2, 6); ctx.closePath(); ctx.fill(); }
    else if (kind === 'shoes') { ctx.fillStyle = '#3c3c3c'; ctx.beginPath(); ctx.ellipse(0, 0, 9, 4.5, 0, 0, 7); ctx.fill(); }
    else { line(ctx, -9, 0, 9, 0, '#2e2e2e', 3); ctx.fillStyle = '#9a9a9a'; ctx.fillRect(6, -3, 6, 6); } // tools
    ctx.restore();
  }
}
