// LAMPBLACK starts here: build the house, listen for input, then run one frame after another. The rules of a night
// live in night.js; this file only decides which screen is showing and hands each frame to the right painter.

import { beginNewNight, stepIntoTheHouse, advanceNight, lingerAfterTheEnd } from './night.js';
import { buildHousePlan } from './house-plan.js';
import { createFrameRenderer, renderFrame } from './render-frame.js';
import { paintHud, hudPanelRects } from './hud.js';
import { paintTags } from './render-tags.js';
import { paintTitleScreen, paintPausedScreen, paintDeathScreen, paintEscapeScreen, ESCAPE_TEXT_COLUMNS } from './screens.js';
import { createAudio, startAudioOnFirstClick, playQueuedSounds } from './audio.js';
import { listenToKeyboardAndMouse } from './input.js';
import { stageSceneForScreenshot } from './staging.js';
import { paintLightningBolt, paintStormWash, paintStormCaption } from './render-storm.js';

const canvas = document.getElementById('lampblack-house');
const plan = buildHousePlan();
const renderer = createFrameRenderer(canvas, plan);
const input = listenToKeyboardAndMouse(canvas);
const audio = createAudio();
let night = beginNewNight(plan);
const frozenForScreenshot = stageSceneForScreenshot(night, new URLSearchParams(location.search).get('shot') ?? '', new URLSearchParams(location.search).get('bolt') === '1');
let lastFrameAt = performance.now();

/** Moves the game on by one frame, depending on which screen is showing. */
function playOneFrame(dt) {
  if (night.mode === 'title') {
    night.time += dt;
    if (input.clicked || input.wasPressed('Enter')) {
      startAudioOnFirstClick(audio);
      stepIntoTheHouse(night);
    }
  } else if (night.mode === 'play') {
    if (input.wasPressed('KeyP') || input.wasPressed('Escape')) night.mode = 'paused';
    else advanceNight(night, input, dt);
  } else if (night.mode === 'paused') {
    if (input.clicked || input.wasPressed('KeyP') || input.wasPressed('Escape')) night.mode = 'play';
  } else {
    lingerAfterTheEnd(night, dt);
    if (input.wasPressed('KeyR')) {
      night = beginNewNight(plan);
      stepIntoTheHouse(night);
    }
  }
}

/** Draws whichever screen is showing: the title, or the house with its HUD and any end-of-night screen over it. */
function drawOneFrame() {
  const ctx = renderer.ctx;
  if (night.mode === 'title') {
    paintTitleScreen(ctx, night.time);
    return;
  }
  renderFrame(renderer, night);
  if (night.mode === 'dead') {
    paintDeathScreen(ctx, night);
    paintStormOverTheEndScreen();
  } else if (night.mode === 'escaped') {
    paintEscapeScreen(ctx, night);
    paintStormOverTheEndScreen();
    paintTags(ctx, night, ESCAPE_TEXT_COLUMNS);
  } else {
    paintHud(ctx, night);
    paintTags(ctx, night, hudPanelRects(night));
  }
  if (night.mode === 'paused') paintPausedScreen(ctx);
}

/** The end screens shade the house nearly black, so a strike over them is painted again on top of the shade. */
function paintStormOverTheEndScreen() {
  paintStormWash(renderer.ctx, night, 0.06);
  paintLightningBolt(renderer.ctx, night);
  paintStormCaption(renderer.ctx, night);
}

/** One whole frame: play it, draw it, sound it. `dt` is seconds since the last one. */
function oneFrame(dt) {
  if (!frozenForScreenshot) playOneFrame(dt);
  drawOneFrame();
  playQueuedSounds(audio, night);
  input.endFrame();
}

function everyFrame(now) {
  const dt = Math.min(0.05, (now - lastFrameAt) / 1000);
  lastFrameAt = now;
  oneFrame(dt);
  requestAnimationFrame(everyFrame);
}

window.lampblack = { night: () => night, input, oneFrame }; // for the browser console and the play-through test
requestAnimationFrame(everyFrame);
