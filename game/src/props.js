// Furniture that makes the ward feel lived-in and abandoned: crates, drums, iron beds, steel lockers and a wheelchair.
// Props sit in cell corners so the cross-shaped path through each cell stays clear; each one adds a collision box.
import { THREE } from './three-global.js';
import { CELL, GRID_W, GRID_H } from './config.js';
import { cellCenter } from './mapgen.js';

const mats = () => ({
  wood: new THREE.MeshStandardMaterial({ color: 0x4a3a28, roughness: 0.9 }),
  rust: new THREE.MeshStandardMaterial({ color: 0x5a3322, roughness: 0.7, metalness: 0.5 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x59625c, roughness: 0.45, metalness: 0.65 }),
  linen: new THREE.MeshStandardMaterial({ color: 0x8a8a78, roughness: 1 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.6, metalness: 0.4 }),
});

function crate(m) {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 0.95), m.wood);
  box.position.y = 0.45;
  g.add(box);
  return { g, half: 0.5 };
}

function drum(m) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 1.0, 14), m.rust);
  body.position.y = 0.5;
  g.add(body);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 6, 16), m.dark);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.7;
  g.add(ring);
  return { g, half: 0.36 };
}

function bed(m) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 2.0), m.steel);
  frame.position.y = 0.5;
  g.add(frame);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.16, 1.9), m.linen);
  mattress.position.y = 0.64;
  g.add(mattress);
  for (const [lx, lz] of [[-0.42, -0.95], [0.42, -0.95], [-0.42, 0.95], [0.42, 0.95]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), m.steel);
    leg.position.set(lx, 0.25, lz);
    g.add(leg);
  }
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.7, 0.06), m.steel);
  head.position.set(0, 0.85, -0.98);
  g.add(head);
  return { g, half: 1.0, halfX: 0.5 };
}

function locker(m) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.2, 0.62), m.steel);
  body.position.y = 1.1;
  g.add(body);
  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.02), m.dark);
  slit.position.set(0, 1.85, 0.32);
  g.add(slit);
  return { g, half: 0.36 };
}

function wheelchair(m) {
  const g = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.5), m.dark);
  seat.position.y = 0.5;
  g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.05), m.dark);
  back.position.set(0, 0.8, -0.24);
  g.add(back);
  for (const sx of [-0.3, 0.3]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 6, 20), m.steel);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(sx, 0.3, -0.05);
    g.add(wheel);
  }
  return { g, half: 0.42 };
}

const KINDS = [crate, drum, bed, bed, locker, wheelchair, crate];

export function scatterProps(parent, rng, keepClear) {
  const m = mats();
  const boxes = [];
  for (let cy = 0; cy < GRID_H; cy++) {
    for (let cx = 0; cx < GRID_W; cx++) {
      if (keepClear.some((k) => k.cx === cx && k.cy === cy)) continue;
      if (rng() < 0.4) continue;
      const c = cellCenter(cx, cy);
      const sx = rng() < 0.5 ? -1 : 1;
      const sz = rng() < 0.5 ? -1 : 1;
      const prop = rng.pick(KINDS)(m);
      const px = c.x + sx * 1.75;
      const pz = c.z + sz * 1.75;
      prop.g.position.set(px, 0, pz);
      prop.g.rotation.y = rng.range(-0.25, 0.25) + (prop.halfX ? 0 : rng() * Math.PI);
      parent.add(prop.g);
      const hx = prop.halfX ?? prop.half;
      boxes.push({ minX: px - hx, maxX: px + hx, minZ: pz - prop.half, maxZ: pz + prop.half });
    }
  }
  return boxes;
}
