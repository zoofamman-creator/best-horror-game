// The pieces every readout is built from: the two typefaces, a line of text, a dark panel, a key, a grid of numbers.

import { PALETTE } from './config.js';

export const MONO = 'ui-monospace, "DejaVu Sans Mono", Menlo, Consolas, monospace';
export const SERIF = 'Georgia, "DejaVu Serif", "Times New Roman", serif';

export function label(ctx, text, x, y, colour = PALETTE.amberSoft, size = 19, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${MONO}`;
  ctx.textAlign = align;
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

export function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(4,4,7,0.78)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(244,167,60,0.42)'; ctx.lineWidth = 1.5; ctx.stroke();
}

export function paintKeyGlyph(ctx, x, y, colour, width = 3) {
  ctx.strokeStyle = colour; ctx.lineWidth = width;
  ctx.beginPath(); ctx.arc(x, y, 6.5, 0, Math.PI * 2); ctx.moveTo(x + 6.5, y); ctx.lineTo(x + 27, y); ctx.moveTo(x + 20, y); ctx.lineTo(x + 20, y + 8); ctx.moveTo(x + 27, y); ctx.lineTo(x + 27, y + 8); ctx.stroke();
}

/** A grid of big numbers with a small caption under each: how both end-of-night screens sum the night up. */
export function paintStatGrid(ctx, x, y, columns, cellW, cellH, stats) {
  stats.forEach(([value, caption], i) => {
    const cx = x + (i % columns) * cellW;
    const cy = y + Math.floor(i / columns) * cellH;
    panel(ctx, cx, cy, cellW - 10, cellH - 10);
    label(ctx, String(value), cx + (cellW - 10) / 2, cy + cellH * 0.55, PALETTE.bone, 44, 'center');
    label(ctx, caption, cx + (cellW - 10) / 2, cy + cellH - 20, PALETTE.amberSoft, 15.5, 'center');
  });
}
