// The Warden: a tall, thin thing in a tattered gown with arms that reach its knees and two pale eyes that glow in the
// dark. This file holds its model, its animation and its brain (patrol, hunt, recoil from light, catch the player).
import { THREE } from './three-global.js';
import { WARDEN, GRID_W, GRID_H } from './config.js';
import { moveWithCollision, hasLineOfSight } from './collision.js';
import { cellCenter, worldToCell, distanceField } from './mapgen.js';
import { glowSpriteTexture } from './textures.js';

function limb(radiusTop, radiusBottom, length, material) {
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, length, 8);
  geo.translate(0, -length / 2, 0);
  return new THREE.Mesh(geo, material);
}

export function buildWardenModel() {
  const skin = new THREE.MeshStandardMaterial({ color: 0x8e897b, roughness: 0.9, metalness: 0 });
  const cloth = new THREE.MeshStandardMaterial({ color: 0x4a4f4b, roughness: 1, side: THREE.DoubleSide });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xf2f7c8 });
  const root = new THREE.Group();

  const body = new THREE.Group();
  root.add(body);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.2, 10), skin);
  torso.position.y = 1.55;
  body.add(torso);
  const gown = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.62, 1.25, 14, 1, true), cloth);
  gown.position.y = 0.85;
  body.add(gown);
  const rags = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.55, 0.6, 14, 1, true), cloth);
  rags.position.y = 1.7;
  body.add(rags);

  const legs = [];
  for (const sx of [-0.12, 0.12]) {
    const leg = limb(0.07, 0.045, 0.9, skin);
    leg.position.set(sx, 0.9, 0);
    root.add(leg);
    legs.push(leg);
  }

  const head = new THREE.Group();
  head.position.y = 2.28;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), skin);
  skull.scale.set(0.82, 1.35, 0.95);
  head.add(skull);
  const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 8), skin);
  jaw.rotation.x = Math.PI;
  jaw.position.set(0, -0.28, 0.04);
  head.add(jaw);
  const glowTex = glowSpriteTexture();
  const glows = [];
  for (const sx of [-0.075, 0.075]) {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), new THREE.MeshBasicMaterial({ color: 0x050505 }));
    socket.scale.set(1.25, 1.35, 0.55);
    socket.position.set(sx, 0.03, 0.155);
    head.add(socket);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), eyeMat);
    eye.position.set(sx, 0.025, 0.178);
    head.add(eye);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xdfe8a8, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55, fog: false }));
    glow.scale.set(0.3, 0.3, 1);
    glow.position.set(sx, 0.03, 0.2);
    head.add(glow);
    glows.push(glow);
  }
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.03), new THREE.MeshBasicMaterial({ color: 0x050303 }));
  mouth.position.set(0, -0.17, 0.15);
  head.add(mouth);
  for (let t = -2; t <= 2; t++) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.045, 4), new THREE.MeshBasicMaterial({ color: 0xcfc9b0 }));
    tooth.rotation.x = Math.PI;
    tooth.position.set(t * 0.02, -0.15, 0.168);
    head.add(tooth);
  }
  body.add(head);

  const arms = [];
  for (const sx of [-0.33, 0.33]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(sx, 2.05, 0);
    const upper = limb(0.055, 0.04, 0.85, skin);
    shoulder.add(upper);
    const fore = limb(0.04, 0.03, 0.85, skin);
    fore.position.y = -0.85;
    upper.add(fore);
    for (let f = -1; f <= 1; f++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.28, 5), skin);
      claw.position.set(f * 0.035, -0.98, 0);
      claw.rotation.z = f * 0.15;
      fore.add(claw);
    }
    body.add(shoulder);
    arms.push(shoulder);
  }
  return { root, body, head, legs, arms, glows, eyeMat };
}

export function createWarden(scene, map, startCell) {
  const model = buildWardenModel();
  scene.add(model.root);
  const start = cellCenter(startCell.cx, startCell.cy);
  const pos = { x: start.x, z: start.z };
  const fieldCache = new Map();
  const field = (cx, cy) => {
    const key = cx * 100 + cy;
    if (!fieldCache.has(key)) fieldCache.set(key, distanceField(map, cx, cy));
    return fieldCache.get(key);
  };

  const warden = {
    model, pos, yaw: 0, state: 'patrol', speed: 0, memory: 0, stun: 0, recoilTimer: 0, walkPhase: 0,
    targetCell: null, lastKnown: null, lit: false, distance: 99, lastEvent: null, scareCooldown: 0,
  };

  const pickPatrolCell = (rng) => ({ cx: Math.floor(rng() * GRID_W), cy: Math.floor(rng() * GRID_H) });

  const steerTo = (dt, goalX, goalZ, speed, boxes) => {
    const dx = goalX - pos.x;
    const dz = goalZ - pos.z;
    const d = Math.hypot(dx, dz) || 1;
    const step = Math.min(d, speed * dt);
    moveWithCollision(pos, (dx / d) * step, (dz / d) * step, 0.38, boxes);
    const targetYaw = Math.atan2(dx, dz);
    let diff = targetYaw - warden.yaw;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    warden.yaw += diff * Math.min(1, dt * 6);
    warden.speed = speed;
  };

  // Walk along the maze toward a target cell, one cell centre at a time.
  const pathStep = (dt, target, speed, boxes, goalPoint) => {
    const here = worldToCell(pos.x, pos.z);
    if (here.cx === target.cx && here.cy === target.cy) {
      const g = goalPoint ?? cellCenter(target.cx, target.cy);
      steerTo(dt, g.x, g.z, speed, boxes);
      return;
    }
    const dist = field(target.cx, target.cy);
    let best = null;
    for (const [nx, ny] of [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [here.cx + dx, here.cy + dy])) {
      if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) continue;
      if (dist[ny][nx] < dist[here.cy][here.cx] && (!best || dist[ny][nx] < best.d)) best = { nx, ny, d: dist[ny][nx] };
    }
    if (!best) { warden.speed = 0; return; }
    const c = cellCenter(best.nx, best.ny);
    steerTo(dt, c.x, c.z, speed, boxes);
  };

  warden.reset = (cell) => {
    const c = cellCenter(cell.cx, cell.cy);
    pos.x = c.x; pos.z = c.z;
    warden.state = 'patrol'; warden.memory = 0; warden.stun = 0; warden.recoilTimer = 0; warden.targetCell = null;
  };

  warden.update = (dt, ctx) => {
    const { player, boxes, camera, flashlight, rng, time } = ctx;
    const dx = player.x - pos.x;
    const dz = player.z - pos.z;
    const d = Math.hypot(dx, dz);
    warden.distance = d;
    const los = hasLineOfSight(pos.x, pos.z, player.x, player.z, boxes);
    warden.lit = los && d < 16 && flashlight.lights(camera, pos.x, 1.5, pos.z, 1.0);

    const noise = player.running ? WARDEN.hearRun : player.moving ? WARDEN.hearWalk : 1.5;
    const heard = d < noise * (los ? 1 : 0.7);
    const seen = los && d < WARDEN.sightRange && (flashlight.state.on || d < 5);
    warden.lastEvent = null;
    warden.scareCooldown = Math.max(0, warden.scareCooldown - dt);

    if (warden.lit && warden.state !== 'recoil') warden.stun += dt;
    else warden.stun = Math.max(0, warden.stun - dt * 0.8);
    const lightSlow = warden.lit ? 0.45 : 1;

    if (warden.state !== 'recoil' && (seen || heard)) {
      if (warden.state === 'patrol') warden.lastEvent = 'spotted';
      warden.state = 'hunt';
      warden.memory = 7;
      warden.lastKnown = worldToCell(player.x, player.z);
    }

    if (warden.state === 'recoil') {
      warden.recoilTimer -= dt;
      if (!warden.targetCell) {
        const dist = field(worldToCell(player.x, player.z).cx, worldToCell(player.x, player.z).cy);
        let best = null;
        for (let i = 0; i < 24; i++) {
          const c = pickPatrolCell(rng);
          if (dist[c.cy][c.cx] >= 5 && (!best || dist[c.cy][c.cx] < best.d)) best = { ...c, d: dist[c.cy][c.cx] };
        }
        warden.targetCell = best ?? pickPatrolCell(rng);
      }
      pathStep(dt, warden.targetCell, WARDEN.huntSpeed * 0.85, boxes);
      if (warden.recoilTimer <= 0) { warden.state = 'hunt'; warden.memory = 3; warden.targetCell = null; warden.stun = 0; warden.lastKnown = worldToCell(player.x, player.z); }
    } else if (warden.state === 'hunt') {
      if (!(seen || heard)) warden.memory -= dt;
      if (warden.memory <= 0) { warden.state = 'patrol'; warden.targetCell = null; }
      const goalPoint = seen && d < 6 ? { x: player.x, z: player.z } : null;
      pathStep(dt, warden.lastKnown ?? worldToCell(player.x, player.z), WARDEN.huntSpeed * lightSlow, boxes, goalPoint);
      if (warden.stun > WARDEN.beamStun) {
        warden.state = 'recoil'; warden.recoilTimer = WARDEN.recoilTime; warden.targetCell = null; warden.lastEvent = 'recoil';
      } else if (d < WARDEN.catchRadius) {
        warden.state = 'recoil'; warden.recoilTimer = 4.2; warden.targetCell = null; warden.lastEvent = 'hit';
      }
    } else {
      const here = worldToCell(pos.x, pos.z);
      if (!warden.targetCell || (here.cx === warden.targetCell.cx && here.cy === warden.targetCell.cy)) warden.targetCell = pickPatrolCell(rng);
      pathStep(dt, warden.targetCell, WARDEN.patrolSpeed * lightSlow, boxes);
      if (warden.stun > WARDEN.beamStun) { warden.state = 'recoil'; warden.recoilTimer = WARDEN.recoilTime; warden.targetCell = null; warden.lastEvent = 'recoil'; }
    }
    animate(dt, time);
  };

  const animate = (dt, time) => {
    const m = model;
    m.root.position.set(pos.x, 0, pos.z);
    m.root.rotation.y = warden.yaw;
    warden.walkPhase += dt * (1.5 + warden.speed * 1.6);
    const p = warden.walkPhase;
    const hunting = warden.state === 'hunt';
    m.legs[0].rotation.x = Math.sin(p) * 0.45;
    m.legs[1].rotation.x = -Math.sin(p) * 0.45;
    m.arms[0].rotation.x = -0.15 + Math.sin(p + 1) * 0.18 - (hunting ? 0.55 : 0);
    m.arms[1].rotation.x = -0.15 - Math.sin(p + 1) * 0.18 - (hunting ? 0.55 : 0);
    m.arms[0].rotation.z = 0.12 + Math.sin(time * 1.3) * 0.05;
    m.arms[1].rotation.z = -0.12 - Math.sin(time * 1.1) * 0.05;
    m.body.position.y = Math.abs(Math.sin(p)) * 0.05;
    m.body.rotation.x = hunting ? 0.28 : 0.08 + Math.sin(time * 0.7) * 0.03;
    m.head.rotation.z = Math.sin(time * 0.9) * 0.18 + (Math.sin(time * 7.3) > 0.96 ? 0.35 : 0);
    m.head.rotation.x = hunting ? 0.25 : 0.05;
    const pulse = hunting ? 0.9 + Math.sin(time * 12) * 0.1 : 0.55 + Math.sin(time * 2.3) * 0.12;
    for (const glow of m.glows) glow.material.opacity = warden.state === 'recoil' ? 0.2 : pulse;
    m.eyeMat.color.setHex(warden.state === 'recoil' ? 0x884433 : hunting ? 0xffe9b0 : 0xe4efc0);
  };

  return warden;
}
