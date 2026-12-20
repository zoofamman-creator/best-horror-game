// Small atmosphere effects: drifting dust motes that catch the flashlight beam.
import { THREE } from './three-global.js';

export function createDust(camera) {
  const count = 220;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 7;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 3;
    positions[i * 3 + 2] = -0.6 - Math.random() * 9;
    seeds[i * 3] = Math.random() * 6; seeds[i * 3 + 1] = Math.random() * 6; seeds[i * 3 + 2] = Math.random() * 6;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffeedd, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }));
  points.frustumCulled = false;
  camera.add(points);
  return {
    update(time) {
      for (let i = 0; i < count; i++) {
        positions[i * 3] += Math.sin(time * 0.4 + seeds[i * 3]) * 0.0016;
        positions[i * 3 + 1] += Math.sin(time * 0.3 + seeds[i * 3 + 1]) * 0.0012 - 0.0004;
        if (positions[i * 3 + 1] < -1.7) positions[i * 3 + 1] = 1.5;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
