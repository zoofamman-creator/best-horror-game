// Entry point: builds the game, and either stages a screenshot scene (?shot=name) or shows the title and starts the loop.
import { createGame } from './game.js';
import { runShot } from './shots.js';
import { runSelfTest } from './selftest.js';

const container = document.getElementById('stage');
const game = createGame(container);
window.__game = game;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  runShot(game, shot);
} else if (params.has('selftest')) {
  runSelfTest(game);
} else {
  game.start();
}
