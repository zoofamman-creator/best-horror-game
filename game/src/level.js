// Builds the ward's architecture from the map data: floor, ceiling, wall boxes with collision, dead ceiling lamps
// with a small pool of real lights that follow the player, the exit door, and the blood smears.
import { THREE } from './three-global.js';
import { CELL, GRID_W, GRID_H, WALL_H, WALL_T } from './config.js';
import { plasterTexture, floorTexture, ceilingTexture, smearTexture, dawnTexture } from './textures.js';
import { cellCenter } from './mapgen.js';

const LAMP_POOL = 3;

function wallBox(x, z, lengthX, lengthZ) {
  return { minX: x - lengthX / 2, maxX: x + lengthX / 2, minZ: z - lengthZ / 2, maxZ: z + lengthZ / 2, wall: true };
}

function makeExitSign() {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0b1a0d'; ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#6dff8a'; ctx.lineWidth = 6; ctx.strokeRect(6, 6, 244, 84);
  ctx.fillStyle = '#6dff8a'; ctx.font = 'bold 58px Courier New'; ctx.textAlign = 'center'; ctx.fillText('EXIT', 128, 66);
  return new THREE.CanvasTexture(canvas);
}

export function buildLevel(scene, map, rng, exitCell) {
  const group = new THREE.Group();
  scene.add(group);
  const boxes = [];

  const wallMat = new THREE.MeshStandardMaterial({ map: plasterTexture(), roughness: 0.92, metalness: 0 });
  const floorTex = floorTexture();
  floorTex.repeat.set(GRID_W * 2, GRID_H * 2);
  const ceilTex = ceilingTexture();
  ceilTex.repeat.set(GRID_W * 2, GRID_H * 2);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(GRID_W * CELL, GRID_H * CELL), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.55, metalness: 0.1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set((GRID_W * CELL) / 2, 0, (GRID_H * CELL) / 2);
  group.add(floor);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(GRID_W * CELL, GRID_H * CELL), new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 1 }));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set((GRID_W * CELL) / 2, WALL_H, (GRID_H * CELL) / 2);
  group.add(ceiling);

  const segLen = CELL + WALL_T;
  for (let y = 0; y <= GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      if (!map.hWalls[y][x]) continue;
      const px = (x + 0.5) * CELL;
      const pz = y * CELL;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(segLen, WALL_H, WALL_T), wallMat);
      mesh.position.set(px, WALL_H / 2, pz);
      group.add(mesh);
      boxes.push(wallBox(px, pz, segLen, WALL_T));
    }
  }
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x <= GRID_W; x++) {
      if (!map.vWalls[y][x]) continue;
      const px = x * CELL;
      const pz = (y + 0.5) * CELL;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(WALL_T, WALL_H, segLen), wallMat);
      mesh.position.set(px, WALL_H / 2, pz);
      group.add(mesh);
      boxes.push(wallBox(px, pz, WALL_T, segLen));
    }
  }

  // Blood smears on the floor and walls.
  const smearMats = [1, 2, 3].map((s) => new THREE.MeshBasicMaterial({ map: smearTexture(s * 7), transparent: true, depthWrite: false, opacity: 0.8 }));
  for (let i = 0; i < 16; i++) {
    const cx = rng.int(0, GRID_W - 1);
    const cy = rng.int(0, GRID_H - 1);
    const c = cellCenter(cx, cy);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(rng.range(1.2, 2.6), rng.range(1.2, 2.6)), rng.pick(smearMats));
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = rng() * Math.PI;
    mesh.position.set(c.x + rng.range(-1.6, 1.6), 0.012, c.z + rng.range(-1.6, 1.6));
    group.add(mesh);
  }

  // Dead ceiling lamps: a dull housing in every cell; some carry a failing red emergency bulb.
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x2a2c2a, roughness: 0.8 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0x331010 });
  const lamps = [];
  for (let cy = 0; cy < GRID_H; cy++) {
    for (let cx = 0; cx < GRID_W; cx++) {
      const c = cellCenter(cx, cy);
      const housing = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.28), housingMat);
      housing.position.set(c.x, WALL_H - 0.06, c.z);
      group.add(housing);
      if (rng() < 0.22) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), bulbMat.clone());
        bulb.position.set(c.x, WALL_H - 0.16, c.z);
        group.add(bulb);
        lamps.push({ x: c.x, z: c.z, phase: rng() * 10, bulb, color: rng() < 0.7 ? 0xff3a22 : 0xffc27a });
      }
    }
  }
  const lampLights = [];
  for (let i = 0; i < LAMP_POOL; i++) {
    const light = new THREE.PointLight(0xff3a22, 0, 14, 2);
    light.position.set(0, WALL_H - 0.4, 0);
    scene.add(light);
    lampLights.push(light);
  }

  const updateLamps = (time, playerPos) => {
    const ranked = lamps
      .map((lamp) => ({ lamp, d: (lamp.x - playerPos.x) ** 2 + (lamp.z - playerPos.z) ** 2 }))
      .sort((a, b) => a.d - b.d);
    lampLights.forEach((light, i) => {
      const entry = ranked[i];
      if (!entry) { light.intensity = 0; return; }
      const lamp = entry.lamp;
      const flick = Math.sin(time * 9 + lamp.phase) * Math.sin(time * 3.1 + lamp.phase * 2) > -0.1 ? 1 : 0.05;
      const buzz = 0.75 + 0.25 * Math.sin(time * 40 + lamp.phase);
      light.position.set(lamp.x, WALL_H - 0.5, lamp.z);
      light.color.setHex(lamp.color);
      light.intensity = 9 * flick * buzz;
    });
    for (const lamp of lamps) {
      const flick = Math.sin(time * 9 + lamp.phase) * Math.sin(time * 3.1 + lamp.phase * 2) > -0.1;
      lamp.bulb.material.color.setHex(flick ? lamp.color : 0x220808);
    }
  };

  // The exit door in the north wall of the exit cell: a steel door, a status light and a glowing sign.
  const door = new THREE.Group();
  const ec = cellCenter(exitCell.cx, exitCell.cy);
  const doorZ = exitCell.cy * CELL + WALL_T / 2 + 0.03;
  door.position.set(ec.x, 0, doorZ);
  const steel = new THREE.MeshStandardMaterial({ color: 0x4d5750, roughness: 0.5, metalness: 0.6 });
  const panel = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.5, 0.12), steel);
  panel.position.y = 1.25;
  door.add(panel);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1d211e, roughness: 0.7 });
  for (const sx of [-1.05, 1.05]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.7, 0.2), frameMat);
    post.position.set(sx, 1.35, 0);
    door.add(post);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.2, 0.2), frameMat);
  lintel.position.y = 2.6;
  door.add(lintel);
  const status = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2a1a }));
  status.position.set(1.05, 1.7, 0.12);
  door.add(status);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.34), new THREE.MeshBasicMaterial({ map: makeExitSign() }));
  sign.position.set(0, 2.85, 0.12);
  door.add(sign);
  group.add(door);
  const exitPoint = { x: ec.x, z: exitCell.cy * CELL + 0.7 };

  // The doorway behind the steel panel: a pale dawn-lit opening that only shows once the door is open.
  const portal = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.5), new THREE.MeshBasicMaterial({ map: dawnTexture(), fog: false }));
  portal.position.set(0, 1.25, -0.02);
  portal.visible = false;
  door.add(portal);
  const dawnLight = new THREE.PointLight(0xbfd8ff, 0, 16, 1.6);
  dawnLight.position.set(0, 1.6, 1.4);
  door.add(dawnLight);

  // state: 'locked' (red light), 'unlocked' (green light, all fuses carried) or 'open' (panel slid aside, dawn light).
  const setDoorState = (state) => {
    status.material.color.setHex(state === 'locked' ? 0xff2a1a : 0x3dff6a);
    panel.position.x = state === 'open' ? 1.9 : 0;
    portal.visible = state === 'open';
    dawnLight.intensity = state === 'open' ? 22 : 0;
  };

  return { group, boxes, lamps, updateLamps, door, exitPoint, setDoorState };
}
