// Pickups: amber fuses (the objective) and green battery cells (flashlight refills). Each is a small glowing object
// that bobs and spins in the dark so the player can spot it at the edge of the beam.
import { THREE } from './three-global.js';
import { cellCenter, distanceField } from './mapgen.js';
import { FUSES_NEEDED, BATTERY_CELLS, GRID_W, GRID_H } from './config.js';
import { glowSpriteTexture } from './textures.js';

function makeFuse(glowTex) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.28, 10), new THREE.MeshStandardMaterial({ color: 0xffb24a, emissive: 0xff8a1a, emissiveIntensity: 1.4, roughness: 0.3 }));
  g.add(body);
  for (const y of [-0.15, 0.15]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 10), new THREE.MeshStandardMaterial({ color: 0x8a8f8c, metalness: 0.9, roughness: 0.3 }));
    cap.position.y = y;
    g.add(cap);
  }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffa23a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9 }));
  glow.scale.set(1.3, 1.3, 1);
  g.add(glow);
  return g;
}

function makeBattery(glowTex) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.24, 12), new THREE.MeshStandardMaterial({ color: 0x38c86a, emissive: 0x1d9a48, emissiveIntensity: 1.1, roughness: 0.4 }));
  body.rotation.z = Math.PI / 2;
  g.add(body);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 8), new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.9, roughness: 0.3 }));
  tip.rotation.z = Math.PI / 2;
  tip.position.x = 0.14;
  g.add(tip);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x4aff8a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 }));
  glow.scale.set(0.9, 0.9, 1);
  g.add(glow);
  return g;
}

// Chooses cells for the fuses (far from the start, in three different thirds of the walking distance) and batteries (spread out).
export function placePickups(scene, map, rng, startCell, reserved) {
  const dist = distanceField(map, startCell.cx, startCell.cy);
  const cells = [];
  for (let cy = 0; cy < GRID_H; cy++) {
    for (let cx = 0; cx < GRID_W; cx++) {
      if (reserved.some((r) => r.cx === cx && r.cy === cy)) continue;
      if (dist[cy][cx] >= 3 && Number.isFinite(dist[cy][cx])) cells.push({ cx, cy, d: dist[cy][cx] });
    }
  }
  cells.sort((a, b) => a.d - b.d);
  const maxD = cells[cells.length - 1].d;
  const band = (lo, hi) => rng.shuffle(cells.filter((c) => c.d >= maxD * lo && c.d <= maxD * hi));
  const used = [];
  const take = (list) => {
    const c = list.find((q) => !used.some((u) => Math.abs(u.cx - q.cx) + Math.abs(u.cy - q.cy) < 3)) ?? list[0];
    used.push(c);
    return c;
  };
  const fuseCells = [take(band(0.35, 0.6)), take(band(0.6, 0.85)), take(band(0.8, 1))].slice(0, FUSES_NEEDED);
  const batteryCells = [];
  for (let i = 0; i < BATTERY_CELLS; i++) batteryCells.push(take(rng.shuffle(cells.slice())));

  const glowTex = glowSpriteTexture();
  const items = [];
  const make = (kind, cell) => {
    const c = cellCenter(cell.cx, cell.cy);
    const mesh = kind === 'fuse' ? makeFuse(glowTex) : makeBattery(glowTex);
    const ox = rng.range(-1, 1);
    const oz = rng.range(-1, 1);
    mesh.position.set(c.x + ox, 0.95, c.z + oz);
    scene.add(mesh);
    items.push({ kind, mesh, x: c.x + ox, z: c.z + oz, taken: false, phase: rng() * 6 });
  };
  fuseCells.forEach((c) => make('fuse', c));
  batteryCells.forEach((c) => make('battery', c));
  return { items, fuseCells, batteryCells };
}

export function animatePickups(items, time) {
  for (const item of items) {
    if (item.taken) continue;
    item.mesh.position.y = 0.95 + Math.sin(time * 1.8 + item.phase) * 0.07;
    item.mesh.rotation.y = time * 0.9 + item.phase;
  }
}
