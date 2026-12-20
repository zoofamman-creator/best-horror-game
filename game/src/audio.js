// Procedural sound with the Web Audio API (no audio files): a low drone and wind, footsteps, a heartbeat that
// speeds up with fear, the Warden's breathing and shriek, and small UI sounds for pickups, the flashlight and the door.
export function createAudio() {
  let ctx = null;
  let master = null;
  let wardenGain = null;
  let wardenOsc = null;
  let noiseBuffer = null;
  let beatTimer = 0;

  const ensure = () => {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.7;
    master.connect(ctx.destination);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    startAmbience();
    return true;
  };

  const startAmbience = () => {
    for (const [freq, gain] of [[43, 0.09], [64.5, 0.05], [97, 0.025]]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = gain;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = 180;
      osc.connect(f); f.connect(g); g.connect(master);
      osc.start();
    }
    const wind = ctx.createBufferSource();
    wind.buffer = noiseBuffer; wind.loop = true;
    const wf = ctx.createBiquadFilter();
    wf.type = 'bandpass'; wf.frequency.value = 420; wf.Q.value = 0.6;
    const wg = ctx.createGain();
    wg.gain.value = 0.03;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.11;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain); lfoGain.connect(wg.gain); lfo.start();
    wind.connect(wf); wf.connect(wg); wg.connect(master); wind.start();

    wardenOsc = ctx.createOscillator();
    wardenOsc.type = 'sawtooth';
    wardenOsc.frequency.value = 58;
    const wl = ctx.createBiquadFilter();
    wl.type = 'lowpass'; wl.frequency.value = 260;
    wardenGain = ctx.createGain();
    wardenGain.gain.value = 0;
    wardenOsc.connect(wl); wl.connect(wardenGain); wardenGain.connect(master); wardenOsc.start();
  };

  const burst = (duration, freq, q, gain, type = 'bandpass') => {
    if (!ensure()) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0005, ctx.currentTime + duration);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(ctx.currentTime, Math.random());
    src.stop(ctx.currentTime + duration);
  };

  const tone = (freq, duration, gain, type = 'sine', slideTo = null) => {
    if (!ensure()) return;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0005, ctx.currentTime + duration);
    osc.connect(g); g.connect(master);
    osc.start(); osc.stop(ctx.currentTime + duration);
  };

  return {
    unlock: ensure,
    footstep: (running) => burst(running ? 0.13 : 0.1, running ? 260 : 190, 0.9, running ? 0.35 : 0.2),
    click: () => { burst(0.04, 2800, 2, 0.25); tone(900, 0.04, 0.05, 'square'); },
    pickup: () => { tone(660, 0.12, 0.12, 'triangle'); setTimeout(() => tone(990, 0.2, 0.12, 'triangle'), 90); },
    battery: () => { tone(330, 0.15, 0.12, 'triangle'); setTimeout(() => tone(495, 0.15, 0.12, 'triangle'), 80); setTimeout(() => tone(660, 0.25, 0.12, 'triangle'), 160); },
    door: () => { tone(90, 1.2, 0.25, 'sawtooth', 40); burst(0.9, 300, 0.7, 0.3, 'lowpass'); },
    shriek: () => { tone(900, 0.7, 0.18, 'sawtooth', 1800); tone(1250, 0.7, 0.1, 'square', 600); burst(0.6, 2000, 0.5, 0.3); },
    hit: () => { tone(70, 0.5, 0.5, 'sawtooth', 28); burst(0.45, 900, 0.5, 0.5); },
    dead: () => { tone(110, 2.4, 0.3, 'sawtooth', 30); burst(1.6, 500, 0.6, 0.35, 'lowpass'); },
    // Called every frame: the heartbeat and the Warden's drone follow how afraid the player is and how close it is.
    ambient(dt, fear, wardenDistance, hunting) {
      if (!ctx) return;
      if (wardenGain) {
        const near = Math.max(0, 1 - wardenDistance / 16);
        wardenGain.gain.value = near * near * (hunting ? 0.28 : 0.14);
        wardenOsc.frequency.value = 52 + near * 14 + (hunting ? 9 : 0);
      }
      beatTimer -= dt;
      if (beatTimer <= 0 && fear > 0.12) {
        beatTimer = 1.05 - fear * 0.6;
        tone(55, 0.14, 0.45 * fear + 0.08, 'sine', 38);
        setTimeout(() => tone(48, 0.12, 0.3 * fear + 0.05, 'sine', 34), 170);
      }
    },
  };
}
