import { longestStraightRun, cellCenter } from "./mapgen.js";
// Self-test: opening the page with ?selftest plays a scripted run through the real game loop (walking, running, light
// toggling, a forced Warden encounter, a death and a restart, an escape) and writes the outcome into
// document.body.dataset.selftest, so a headless browser can confirm that no code path throws.
export function runSelfTest(game) {
  const report = { steps: 0, phases: [], minWardenDistance: 99, wardenStates: {}, events: [], errors: [] };
  const note = (phase) => { if (report.phases[report.phases.length - 1] !== phase) report.phases.push(phase); };
  const tick = (render) => {
    game.step(0.033);
    if (render) game.render();
    report.steps++;
    report.minWardenDistance = Math.min(report.minWardenDistance, game.warden.distance);
    report.wardenStates[game.warden.state] = (report.wardenStates[game.warden.state] ?? 0) + 1;
    if (game.warden.lastEvent) report.events.push(game.warden.lastEvent);
    note(game.phase);
  };
  try {
    game.resetRun();
    note(game.phase);
    const held = game.input.held;
    // 1. Walk and run around for a while, flipping the flashlight now and then.
    for (let i = 0; i < 1500 && game.phase === 'play'; i++) {
      const t = i * 0.033;
      held.clear();
      held.add('KeyW');
      if (Math.sin(t * 0.7) > 0.2) held.add('ShiftLeft');
      if (Math.sin(t * 0.31) > 0.5) held.add('KeyA');
      game.player.yaw += Math.sin(t * 0.45) * 0.03;
      if (i % 400 === 399) game.flashlight.toggle();
      tick(i % 250 === 0);
    }
    held.clear();
    // 2. A forced encounter: the Warden appears 7 m ahead of a player who stands still with the light on it.
    game.flashlight.state.on = true;
    game.flashlight.state.battery = 80;
    game.player.nerve = 100;
    const run = longestStraightRun(game.map);
    const spot = cellCenter(run.cx, run.cy);
    game.player.x = spot.x; game.player.z = spot.z;
    game.player.yaw = Math.atan2(-run.dx, -run.dy);
    game.warden.pos.x = spot.x + run.dx * 7; game.warden.pos.z = spot.z + run.dy * 7;
    game.warden.state = 'patrol';
    game.player.pitch = 0;
    for (let i = 0; i < 400 && game.phase === 'play'; i++) tick(i % 100 === 0);
    report.nerveAfterEncounter = Math.round(game.player.nerve);
    // 3. Dying: nerve below zero, the lunge, the death screen, then restart.
    if (game.phase === 'play') { game.player.nerve = -5; tick(false); }
    for (let i = 0; i < 60; i++) tick(i % 30 === 0);
    report.deadScreenVisible = !document.getElementById('screen-dead').classList.contains('hidden');
    game.resetRun();
    note(game.phase);
    // 4. Escaping: all fuses carried to the exit door.
    game.player.fuses = 3;
    game.player.x = game.level.exitPoint.x; game.player.z = game.level.exitPoint.z;
    tick(true);
    report.escapeScreenVisible = !document.getElementById('screen-escape').classList.contains('hidden');
  } catch (err) {
    report.errors.push(String(err && err.stack ? err.stack : err));
  }
  document.body.dataset.selftest = JSON.stringify(report);
}
