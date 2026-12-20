// Keyboard and mouse input: held keys, pointer-lock mouse look, and edge-triggered key presses for toggles.
export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const look = { dx: 0, dy: 0 };
  let locked = false;

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    held.add(e.code);
    pressed.add(e.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());
  window.addEventListener('mousemove', (e) => {
    if (!locked) return;
    look.dx += e.movementX;
    look.dy += e.movementY;
  });
  document.addEventListener('pointerlockchange', () => {
    locked = document.pointerLockElement === canvas;
    api.onLockChange?.(locked);
  });

  const api = {
    held,
    isDown: (code) => held.has(code),
    wasPressed: (code) => pressed.has(code),
    endFrame: () => { pressed.clear(); look.dx = 0; look.dy = 0; },
    look,
    get locked() { return locked; },
    requestLock: () => { try { canvas.requestPointerLock?.(); } catch { /* headless or denied: keyboard look still works */ } },
    onLockChange: null,
    axisMove() {
      const forward = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0);
      const strafe = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
      return { forward, strafe };
    },
    keyLook() {
      return { yaw: (held.has('ArrowLeft') ? 1 : 0) - (held.has('ArrowRight') ? 1 : 0), pitch: (held.has('ArrowUp') ? 1 : 0) - (held.has('ArrowDown') ? 1 : 0) };
    },
  };
  return api;
}
