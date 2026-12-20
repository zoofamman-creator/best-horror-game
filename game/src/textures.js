// Procedural canvas textures for the ward: stained plaster, cracked floor tile, ceiling board and a blood smear.
// Everything is drawn from a seeded generator so no image files are needed and every run looks the same.
import { THREE } from './three-global.js';
import { makeRng } from './rng.js';

function makeCanvas(size) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  return [canvas, canvas.getContext('2d')];
}

function toTexture(canvas, repeatX, repeatY) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function speckle(ctx, size, rng, count, alphaMax, shade) {
  for (let i = 0; i < count; i++) {
    const v = shade + Math.floor(rng() * 40);
    ctx.fillStyle = `rgba(${v},${v},${v - 4},${rng() * alphaMax})`;
    ctx.fillRect(rng() * size, rng() * size, (size / 256) * (0.7 + rng() * 1.5), (size / 256) * (0.7 + rng() * 1.5));
  }
}

export function plasterTexture() {
  const size = 512;
  const rng = makeRng(11);
  const [canvas, ctx] = makeCanvas(size);
  ctx.fillStyle = '#767b6e';
  ctx.fillRect(0, 0, size, size);
  speckle(ctx, size, rng, 9000, 0.35, 70);
  // water stains running down from the ceiling
  for (let i = 0; i < 9; i++) {
    const x = rng() * size;
    const grad = ctx.createLinearGradient(x, 0, x, size * (0.4 + rng() * 0.6));
    grad.addColorStop(0, 'rgba(40,34,20,0.5)');
    grad.addColorStop(1, 'rgba(40,34,20,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, 6 + rng() * 22, size);
  }
  // a green dado stripe low on the wall
  ctx.fillStyle = 'rgba(38,70,54,0.85)';
  ctx.fillRect(0, size * 0.62, size, size * 0.38);
  ctx.fillStyle = 'rgba(15,20,16,0.7)';
  ctx.fillRect(0, size * 0.62, size, 3);
  speckle(ctx, size, rng, 4000, 0.5, 20);
  return toTexture(canvas, 1, 1);
}

export function floorTexture() {
  const size = 256;
  const rng = makeRng(23);
  const [canvas, ctx] = makeCanvas(size);
  const tile = size / 4;
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const v = 62 + Math.floor(rng() * 28);
      ctx.fillStyle = `rgb(${v},${v + 4},${v})`;
      ctx.fillRect(tx * tile, ty * tile, tile, tile);
    }
  }
  ctx.strokeStyle = 'rgba(8,8,8,0.85)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath(); ctx.moveTo(i * tile, 0); ctx.lineTo(i * tile, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * tile); ctx.lineTo(size, i * tile); ctx.stroke();
  }
  speckle(ctx, size, rng, 2200, 0.4, 30);
  ctx.strokeStyle = 'rgba(10,10,10,0.7)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 6; i++) {
    let x = rng() * size;
    let y = rng() * size;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let s = 0; s < 6; s++) { x += rng() * 24 - 12; y += rng() * 24 - 4; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  return toTexture(canvas, 1, 1);
}

export function ceilingTexture() {
  const size = 128;
  const rng = makeRng(37);
  const [canvas, ctx] = makeCanvas(size);
  ctx.fillStyle = '#464a45';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, size, size);
  speckle(ctx, size, rng, 700, 0.5, 40);
  return toTexture(canvas, 1, 1);
}

export function smearTexture(seed) {
  const size = 128;
  const rng = makeRng(seed);
  const [canvas, ctx] = makeCanvas(size);
  ctx.clearRect(0, 0, size, size);
  for (let i = 0; i < 26; i++) {
    const x = size / 2 + (rng() - 0.5) * 70;
    const y = size / 2 + (rng() - 0.5) * 70;
    const r = 3 + rng() * 15;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(110,8,8,0.9)');
    grad.addColorStop(1, 'rgba(70,4,4,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function glowSpriteTexture() {
  const [canvas, ctx] = makeCanvas(64);
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

// The view through the open exit door: a grey-blue dawn sky over a ridge of black pines.
export function dawnTexture() {
  const [canvas, ctx] = makeCanvas(256);
  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#6f8aa6');
  sky.addColorStop(0.6, '#b9c9d2');
  sky.addColorStop(1, '#e6d9c2');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 256, 256);
  const rng = makeRng(77);
  ctx.fillStyle = '#17211d';
  for (let x = 0; x < 256; x += 10) {
    const h = 40 + rng() * 70;
    ctx.beginPath(); ctx.moveTo(x, 256); ctx.lineTo(x + 5, 256 - h - 60); ctx.lineTo(x + 12, 256); ctx.fill();
  }
  ctx.fillRect(0, 232, 256, 24);
  return new THREE.CanvasTexture(canvas);
}
