// The flashlight: a spotlight on the camera plus a faint volumetric cone, a battery that drains while it is on,
// a flicker when the cell runs low, and a hard cut-out at zero. Also answers "is this point inside the beam?".
import { THREE } from './three-global.js';
import { LIGHT } from './config.js';

export function createFlashlight(camera) {
  const spot = new THREE.SpotLight(0xfff0d0, LIGHT.intensity, LIGHT.range, LIGHT.angle, 0.55, 1.6);
  spot.position.set(0.16, -0.14, 0);
  const target = new THREE.Object3D();
  target.position.set(0.16, -0.14, -6);
  camera.add(spot);
  camera.add(target);
  spot.target = target;

  // Light shaft: an open cone with a vertical alpha gradient, additive and depth-write free.
  const shaftLength = 15;
  const shaftRadius = Math.tan(LIGHT.angle) * shaftLength;
  const shaftGeo = new THREE.CylinderGeometry(0.03, shaftRadius, shaftLength, 28, 1, true);
  shaftGeo.translate(0, -shaftLength / 2, 0);
  shaftGeo.rotateX(Math.PI / 2);
  const gradient = document.createElement('canvas');
  gradient.width = 4; gradient.height = 64;
  const gctx = gradient.getContext('2d');
  const grad = gctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, 'rgba(255,255,255,0.0)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.7)');
  grad.addColorStop(1, 'rgba(255,255,255,0.0)');
  gctx.fillStyle = grad; gctx.fillRect(0, 0, 4, 64);
  const shaft = new THREE.Mesh(shaftGeo, new THREE.MeshBasicMaterial({ color: 0xffe9c0, map: new THREE.CanvasTexture(gradient), transparent: true, opacity: 0.075, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  shaft.position.copy(spot.position);
  camera.add(shaft);

  const state = { on: true, battery: LIGHT.batteryMax, flicker: 1, dead: false, dim: 1 };

  const update = (dt, time) => {
    if (state.on && state.battery > 0) state.battery = Math.max(0, state.battery - LIGHT.drainPerSecond * dt);
    state.dead = state.battery <= 0;
    let level = state.on && !state.dead ? 1 : 0;
    if (level && state.battery < LIGHT.flickerBelow) {
      const wobble = Math.sin(time * 37) * Math.sin(time * 11.3) + Math.sin(time * 5.1);
      const severity = 1 - state.battery / LIGHT.flickerBelow;
      level = wobble > -0.9 + severity * 1.5 ? 1 - severity * 0.35 * Math.abs(Math.sin(time * 23)) : 0.08;
    }
    state.flicker = level;
    spot.intensity = LIGHT.intensity * level * state.dim;
    shaft.visible = level > 0.1;
    shaft.material.opacity = 0.075 * level;
  };

  const toggle = () => {
    if (state.battery <= 0) return false;
    state.on = !state.on;
    return true;
  };

  const addCharge = (amount) => { state.battery = Math.min(LIGHT.batteryMax, state.battery + amount); };

  // Is a world point inside the lit cone (angle from the view axis below the beam half-angle, within range)?
  const lights = (camera, x, y, z, slack = 1) => {
    if (!state.on || state.dead || state.flicker < 0.3) return false;
    const toPoint = new THREE.Vector3(x, y, z).sub(camera.position);
    const dist = toPoint.length();
    if (dist > LIGHT.range * 0.55) return false;
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    return toPoint.normalize().angleTo(forward) < LIGHT.angle * slack;
  };

  return { spot, state, update, toggle, addCharge, lights };
}
