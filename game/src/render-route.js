// Draws the route line on the floor: amber dashes that crawl toward the next key, ending in a ring around it.

import { PALETTE } from './config.js';

export function paintRouteOutOfItsSight(ctx, state) {
  const route = state.route;
  if (!route || route.points.length < 2 || state.mode === 'dead' || state.mode === 'escaped') return;
  ctx.save();
  ctx.strokeStyle = PALETTE.amber;
  ctx.globalAlpha = 0.62;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.setLineDash([2, 10]);
  ctx.lineDashOffset = -state.time * 16;
  ctx.beginPath();
  ctx.moveTo(route.points[0].x, route.points[0].y);
  for (const p of route.points) ctx.lineTo(p.x, p.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(route.goal.x, route.goal.y, 15 + Math.sin(state.time * 3) * 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
