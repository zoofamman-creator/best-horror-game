// The game controller: builds the world, runs the loop, and owns the state machine (title, play, dead, escape).
// Everything else (level, Warden, flashlight, HUD, audio) is built in its own module and wired together here.
import { THREE } from './three-global.js';
import { CELL, GRID_W, GRID_H, WALL_H, PLAYER, NERVE, WARDEN, FUSES_NEEDED, SEED } from './config.js';
import { makeRng } from './rng.js';
import { generateMap, cellCenter, distanceField, worldToCell } from './mapgen.js';
import { buildLevel } from './level.js';
import { scatterProps } from './props.js';
import { placePickups, animatePickups } from './pickups.js';
import { createFlashlight } from './flashlight.js';
import { createPlayer, updatePlayer } from './player.js';
import { createWarden } from './creature.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createHud } from './hud.js';
import { createScreens, formatTime } from './screens.js';
import { createDust } from './effects.js';

export function createGame(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x020304);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x040506, 0.062);
  const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 90);
  camera.rotation.order = 'YXZ';
  scene.add(camera);
  scene.add(new THREE.HemisphereLight(0x39465a, 0x15110e, 0.8));

  const map = generateMap(SEED);
  const rng = makeRng(SEED + 1);
  const startCell = { cx: 0, cy: GRID_H - 1 };
  const fromStart = distanceField(map, startCell.cx, startCell.cy);
  let exitCell = { cx: 0, cy: 0, d: -1 };
  for (let cx = 0; cx < GRID_W; cx++) if (fromStart[0][cx] > exitCell.d) exitCell = { cx, cy: 0, d: fromStart[0][cx] };

  const level = buildLevel(scene, map, rng, exitCell);
  const propBoxes = scatterProps(level.group, rng, [startCell, exitCell]);
  const boxes = [...level.boxes, ...propBoxes];
  const pickups = placePickups(scene, map, rng, startCell, [startCell, exitCell]);

  let wardenStart = { cx: 4, cy: 3 };
  for (let cy = 0; cy < GRID_H; cy++) for (let cx = 0; cx < GRID_W; cx++) if (fromStart[cy][cx] >= 9 && fromStart[cy][cx] <= 12) wardenStart = { cx, cy };
  const warden = createWarden(scene, map, wardenStart);

  const input = createInput(renderer.domElement);
  const audio = createAudio();
  const hud = createHud();
  const screens = createScreens();
  const flashlight = createFlashlight(camera);
  const dust = createDust(camera);
  const startPoint = cellCenter(startCell.cx, startCell.cy);
  const player = createPlayer(startPoint);
  // A cold red light that only comes on for the Warden's final grab, so its face is readable in the death screen.
  const grabLight = new THREE.PointLight(0xff5a40, 0, 9, 1.5);
  scene.add(grabLight);

  const game = {
    phase: 'title', time: 0, runTime: 0, deadTimer: 0, hitFlash: 0, restartPending: false,
    renderer, scene, camera, map, level, boxes, pickups, warden, player, flashlight, hud, screens, input, audio,
    exitCell, startCell, rng,
  };

  const resize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', resize);
  resize();

  const resetRun = () => {
    Object.assign(player, createPlayer(startPoint));
    flashlight.state.on = true;
    flashlight.state.battery = 100;
    warden.reset(wardenStart);
    for (const item of pickups.items) { item.taken = false; item.mesh.visible = true; }
    level.setDoorState('locked');
    game.runTime = 0; game.deadTimer = 0; game.hitFlash = 0;
    grabLight.intensity = 0;
    flashlight.state.dim = 1;
    game.phase = 'play';
    screens.hideAll();
    hud.show(true);
    hud.say('The power is out. Find three fuses. Do not run unless you have to.', 6);
  };
  game.resetRun = resetRun;

  const begin = () => {
    audio.unlock();
    input.requestLock();
    if (game.phase === 'title' || game.phase === 'paused') {
      if (game.phase === 'title') resetRun();
      else { game.phase = 'play'; screens.hideAll(); }
    }
  };
  screens.onStartClick(begin);
  screens.onPauseClick(begin);
  input.onLockChange = (locked) => {
    if (!locked && game.phase === 'play') { game.phase = 'paused'; screens.show('pause'); }
  };

  const objectiveText = () => {
    if (player.fuses >= FUSES_NEEDED) return 'All fuses found. Reach the EXIT door (north wall).';
    return `Find fuses (${player.fuses}/${FUSES_NEEDED}). Spare batteries are green.`;
  };

  const nearestTarget = () => {
    if (player.fuses >= FUSES_NEEDED) return level.exitPoint;
    let best = null;
    for (const item of pickups.items) {
      if (item.kind !== 'fuse' || item.taken) continue;
      const d = Math.hypot(item.x - player.x, item.z - player.z);
      if (!best || d < best.d) best = { x: item.x, z: item.z, d };
    }
    return best;
  };

  const relative = (x, z, maxDist) => {
    const dx = x - player.x;
    const dz = z - player.z;
    const forward = dx * -Math.sin(player.yaw) + dz * -Math.cos(player.yaw);
    const right = dx * Math.cos(player.yaw) + dz * -Math.sin(player.yaw);
    const len = Math.hypot(forward, right) || 1;
    return { x: right / len, y: forward / len, dist: len, near: maxDist ? Math.max(0, 1 - len / maxDist) : 0 };
  };

  const fearLevel = () => Math.max(0, 1 - warden.distance / NERVE.fearRadius) * (warden.state === 'recoil' ? 0.4 : 1);

  const die = () => {
    game.phase = 'dying';
    game.deadTimer = 1.1;
    audio.dead();
    document.exitPointerLock?.();
    // The Warden lunges into the player's face for the last frame.
    const fx = -Math.sin(player.yaw);
    const fz = -Math.cos(player.yaw);
    warden.pos.x = player.x + fx * 1.65;
    warden.pos.z = player.z + fz * 1.65;
    warden.yaw = Math.atan2(-fx, -fz);
    warden.state = 'grab';
    flashlight.state.on = true;
    flashlight.state.dim = 0.18;
    grabLight.intensity = 6;
    grabLight.position.set(player.x - fx * 0.4, 2.3, player.z - fz * 0.4);
  };
  game.die = die;

  const escape = () => {
    game.phase = 'escaped';
    level.setDoorState('open');
    audio.door();
    document.exitPointerLock?.();
    hud.show(false);
    screens.escape({ time: formatTime(game.runTime), nerve: Math.round(player.nerve), battery: Math.round(flashlight.state.battery) });
  };
  game.escape = escape;

  const updatePlay = (dt) => {
    game.runTime += dt;
    updatePlayer(player, dt, input, boxes);
    if (input.wasPressed('KeyF') && flashlight.toggle()) audio.click();
    flashlight.update(dt, game.time);
    if (player.stepped) audio.footstep(player.running);

    for (const item of pickups.items) {
      if (item.taken || Math.hypot(item.x - player.x, item.z - player.z) > 0.95) continue;
      item.taken = true;
      item.mesh.visible = false;
      if (item.kind === 'fuse') {
        player.fuses++;
        audio.pickup();
        hud.say(player.fuses >= FUSES_NEEDED ? 'That is the last fuse. Find the exit door.' : `Fuse ${player.fuses} of ${FUSES_NEEDED}. Something is listening.`);
        if (player.fuses >= FUSES_NEEDED) level.setDoorState('unlocked');
      } else {
        flashlight.addCharge(38);
        audio.battery();
        hud.say('Fresh battery. The beam steadies.');
      }
    }

    warden.update(dt, { player, boxes, camera, flashlight, rng: Math.random, time: game.time });
    if (warden.lastEvent === 'spotted') { audio.shriek(); hud.say('It heard you. Run, or blind it with the light.', 3.5); }
    if (warden.lastEvent === 'recoil') hud.say('It recoils from the light - but it will be back.', 3);
    if (warden.lastEvent === 'hit') {
      player.nerve -= NERVE.hitDamage;
      player.shake = 1;
      game.hitFlash = 1;
      audio.hit();
      hud.say('Cold fingers. Get away from it!', 2.4);
    }

    const fear = fearLevel();
    const lightOn = flashlight.state.on && !flashlight.state.dead;
    if (fear > 0) player.nerve -= fear * NERVE.fearDrain * dt * (lightOn ? 1 : 1.6);
    if (!lightOn) player.nerve -= NERVE.darkDrain * dt * (0.4 + fear * 2);
    else if (fear < 0.15) player.nerve = Math.min(NERVE.max, player.nerve + NERVE.lightRegen * dt);
    if (flashlight.state.dead && !game.deadLightSaid) { game.deadLightSaid = true; hud.say('The battery is dead. Find a green cell.', 4); }
    if (!flashlight.state.dead) game.deadLightSaid = false;

    if (player.nerve <= 0) { die(); return; }
    if (player.fuses >= FUSES_NEEDED && Math.hypot(level.exitPoint.x - player.x, level.exitPoint.z - player.z) < 1.8) escape();
  };

  const positionCamera = (dt) => {
    const bob = player.moving ? Math.sin(player.bobPhase) * (player.running ? 0.05 : 0.028) : 0;
    const sway = player.moving ? Math.cos(player.bobPhase * 0.5) * 0.012 : 0;
    const shake = player.shake * 0.05;
    camera.position.set(player.x + sway + (Math.random() - 0.5) * shake, PLAYER.eye + bob + (Math.random() - 0.5) * shake, player.z + (Math.random() - 0.5) * shake);
    camera.rotation.set(player.pitch, player.yaw, 0);
  };

  const updateHud = (dt) => {
    const target = nearestTarget();
    const rel = target ? relative(target.x, target.z) : null;
    const wr = relative(warden.pos.x, warden.pos.z, 13);
    hud.update(dt, {
      battery: flashlight.state.battery, nerve: player.nerve, stamina: (player.stamina / PLAYER.staminaMax) * 100, fuses: player.fuses,
      objective: objectiveText(), fear: fearLevel(), time: game.time, relTarget: rel, relWarden: wr, wardenNear: wr.near,
    });
  };

  // One simulation step: used by the live loop and, with a fixed dt, by the screenshot scenes.
  game.step = (dt) => {
    game.time += dt;
    if (game.phase === 'play') updatePlay(dt);
    else if (game.phase === 'dying') {
      game.deadTimer -= dt;
      // The Warden is frozen mid-lunge: only its pose is set below.
      if (game.deadTimer <= 0) {
        game.phase = 'dead';
        hud.show(false);
        screens.dead({ time: formatTime(game.runTime), fuses: player.fuses, needed: FUSES_NEEDED, battery: Math.round(flashlight.state.battery) }, 'The Warden found you in the dark.');
      }
    }
    if (game.phase === 'dying' || game.phase === 'dead') {
      warden.model.root.position.set(warden.pos.x, 0, warden.pos.z);
      warden.model.root.rotation.y = warden.yaw;
      warden.model.arms[0].rotation.x = -1.3; warden.model.arms[1].rotation.x = -1.3;
      warden.model.body.rotation.x = 0.4;
      warden.model.head.rotation.z = Math.sin(game.time * 20) * 0.08;
    }
    if (game.phase !== 'paused') {
      if (game.phase !== 'play') flashlight.update(dt, game.time);
      positionCamera(dt);
      level.updateLamps(game.time, player);
      animatePickups(pickups.items, game.time);
      dust.update(game.time);
      if (game.phase === 'play' || game.phase === 'dying') {
        const fear = fearLevel();
        audio.ambient(dt, Math.max(fear, (NERVE.max - player.nerve) / 140), warden.distance, warden.state === 'hunt');
      }
      updateHud(dt);
      game.hitFlash = Math.max(0, game.hitFlash - dt * 1.8);
      document.getElementById('vignette').style.boxShadow = game.hitFlash > 0 ? `inset 0 0 220px 60px rgba(200,0,0,${(game.hitFlash * 0.7).toFixed(2)})` : 'none';
    }
    if (input.wasPressed('KeyR') && (game.phase === 'play' || game.phase === 'dead' || game.phase === 'escaped' || game.phase === 'paused')) resetRun();
    input.endFrame();
  };

  game.render = () => renderer.render(scene, camera);

  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.step(dt);
    game.render();
    requestAnimationFrame(frame);
  };
  game.start = () => requestAnimationFrame(frame);
  return game;
}
