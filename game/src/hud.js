// The heads-up display: battery, nerve and breath meters, fuse slots, the objective line, subtitles, a compass that
// points at the objective and blips red when the Warden is close, and the red heartbeat glow at the screen edge.
import { FUSES_NEEDED } from './config.js';

const byId = (id) => document.getElementById(id);

export function createHud() {
  const el = {
    root: byId('hud'), batteryFill: byId('battery-fill'), batteryText: byId('battery-text'),
    nerveFill: byId('nerve-fill'), nerveText: byId('nerve-text'), staminaFill: byId('stamina-fill'),
    fuseSlots: byId('fuse-slots'), objective: byId('objective'), subtitle: byId('subtitle'),
    compass: byId('compass'), ring: byId('heartbeat-ring'),
  };
  const cctx = el.compass.getContext('2d');
  let sayTimer = 0;
  let lastFuses = -1;

  const renderSlots = (fuses) => {
    if (fuses === lastFuses) return;
    lastFuses = fuses;
    el.fuseSlots.innerHTML = '';
    for (let i = 0; i < FUSES_NEEDED; i++) {
      const slot = document.createElement('span');
      slot.className = i < fuses ? 'slot full' : 'slot';
      el.fuseSlots.appendChild(slot);
    }
  };

  const drawCompass = (relTarget, relWarden, wardenNear) => {
    cctx.clearRect(0, 0, 120, 120);
    cctx.strokeStyle = 'rgba(160,175,160,0.55)';
    cctx.lineWidth = 2;
    cctx.beginPath(); cctx.arc(60, 60, 46, 0, Math.PI * 2); cctx.stroke();
    cctx.fillStyle = 'rgba(170,185,170,0.7)';
    cctx.font = '11px Courier New';
    cctx.textAlign = 'center';
    cctx.fillText('FWD', 60, 9);
    if (relTarget) {
      const ax = 60 + relTarget.x * 38;
      const ay = 60 - relTarget.y * 38;
      cctx.fillStyle = '#ffcf5e';
      cctx.shadowColor = '#ff9a2a'; cctx.shadowBlur = 10;
      cctx.beginPath(); cctx.arc(ax, ay, 5, 0, Math.PI * 2); cctx.fill();
      cctx.shadowBlur = 0;
    }
    if (wardenNear && relWarden) {
      cctx.fillStyle = `rgba(255,40,30,${0.35 + wardenNear * 0.6})`;
      cctx.beginPath(); cctx.arc(60 + relWarden.x * 30, 60 - relWarden.y * 30, 4 + wardenNear * 5, 0, Math.PI * 2); cctx.fill();
    }
    cctx.fillStyle = '#e8eee0';
    cctx.beginPath(); cctx.moveTo(60, 54); cctx.lineTo(55, 66); cctx.lineTo(65, 66); cctx.closePath(); cctx.fill();
  };

  return {
    show: (visible) => el.root.classList.toggle('hidden', !visible),
    say(text, seconds = 3.2) { el.subtitle.textContent = text; sayTimer = seconds; },
    update(dt, view) {
      const pct = Math.round(view.battery);
      el.batteryFill.style.width = `${pct}%`;
      el.batteryText.textContent = `${pct}%`;
      el.batteryFill.style.opacity = view.battery < 22 ? String(0.55 + 0.45 * Math.abs(Math.sin(view.time * 9))) : '1';
      el.nerveFill.style.width = `${Math.max(0, view.nerve)}%`;
      el.nerveText.textContent = String(Math.max(0, Math.round(view.nerve)));
      el.staminaFill.style.width = `${view.stamina}%`;
      renderSlots(view.fuses);
      el.objective.textContent = view.objective;
      const glow = Math.min(1, view.fear * 0.9 + (view.nerve < 40 ? (40 - view.nerve) / 60 : 0));
      const beat = 0.6 + 0.4 * Math.max(0, Math.sin(view.time * (4 + view.fear * 6)));
      el.ring.style.boxShadow = `inset 0 0 ${120 + glow * 120}px ${20 + glow * 30}px rgba(150,0,0,${(glow * 0.55 * beat).toFixed(3)})`;
      drawCompass(view.relTarget, view.relWarden, view.wardenNear);
      if (sayTimer > 0) { sayTimer -= dt; if (sayTimer <= 0) el.subtitle.textContent = ''; }
    },
  };
}
