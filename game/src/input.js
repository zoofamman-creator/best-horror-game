// Keyboard and mouse. Keys are read two ways: held (walking) and pressed once (shutter, strike a lamp, restart).

import { VIEW_W, VIEW_H } from './config.js';

const KEYS_THE_PAGE_MUST_NOT_SCROLL_ON = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export function listenToKeyboardAndMouse(canvas) {
  const held = new Set();
  const pressed = new Set();
  const input = {
    mouseX: VIEW_W / 2,
    mouseY: VIEW_H / 2 - 100,
    clicked: false,
    isDown: (code) => held.has(code),
    wasPressed: (code) => pressed.has(code),
    endFrame() { pressed.clear(); input.clicked = false; },
  };
  window.addEventListener('keydown', (event) => {
    if (KEYS_THE_PAGE_MUST_NOT_SCROLL_ON.has(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('mousemove', (event) => {
    const box = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - box.left) / box.width) * VIEW_W;
    input.mouseY = ((event.clientY - box.top) / box.height) * VIEW_H;
  });
  canvas.addEventListener('mousedown', () => { input.clicked = true; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  return input;
}
