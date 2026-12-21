// Sound, all of it made here with the Web Audio API: a low drone, a heartbeat that quickens as the Guest nears,
// and short noises for steps, the shutter, a match, a key, thunder, and the moment it sees you. No sound files.

export function createAudio() {
  return { context: null, master: null, heartbeatAt: 0 };
}

/** Browsers only allow sound after a click, so the audio graph is built on the first one. */
export function startAudioOnFirstClick(audio) {
  if (audio.context) { audio.context.resume(); return; }
  const Context = window.AudioContext ?? window.webkitAudioContext;
  if (!Context) return;
  const context = new Context();
  const master = context.createGain();
  master.gain.value = 0.5;
  master.connect(context.destination);
  for (const [frequency, level] of [[43, 0.16], [43.7, 0.14], [86.4, 0.04]]) { // the drone: two notes a hair apart, beating slowly
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = frequency;
    gain.gain.value = level;
    const muffle = context.createBiquadFilter();
    muffle.type = 'lowpass';
    muffle.frequency.value = 160;
    osc.connect(muffle).connect(gain).connect(master);
    osc.start();
  }
  audio.context = context;
  audio.master = master;
}

function tone(audio, frequency, seconds, level, type = 'sine', glideTo = frequency) {
  const { context, master } = audio;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, context.currentTime);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, glideTo), context.currentTime + seconds);
  gain.gain.setValueAtTime(level, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + seconds);
  osc.connect(gain).connect(master);
  osc.start();
  osc.stop(context.currentTime + seconds + 0.02);
}

function hiss(audio, seconds, level, cutoff) {
  const { context, master } = audio;
  const buffer = context.createBuffer(1, Math.floor(context.sampleRate * seconds), context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const gain = context.createGain();
  gain.gain.value = level;
  source.connect(filter).connect(gain).connect(master);
  source.start();
}

const NOISES = {
  step: (a) => hiss(a, 0.09, 0.5, 300),
  creak: (a) => { tone(a, 180, 0.7, 0.22, 'sawtooth', 95); tone(a, 133, 0.7, 0.15, 'square', 70); },
  shutter: (a) => tone(a, 900, 0.05, 0.2, 'square', 300),
  match: (a) => hiss(a, 0.5, 0.35, 5000),
  snuff: (a) => hiss(a, 0.25, 0.25, 900),
  pour: (a) => hiss(a, 0.7, 0.2, 1400),
  key: (a) => { tone(a, 1320, 0.25, 0.16); tone(a, 1760, 0.4, 0.1); },
  lesson: (a) => { tone(a, 110, 2.4, 0.4, 'triangle', 104); tone(a, 164, 2.4, 0.2, 'sine', 155); },
  seen: (a) => { tone(a, 233, 1.1, 0.3, 'sawtooth', 220); tone(a, 247, 1.1, 0.3, 'sawtooth', 262); },
  touch: (a) => { tone(a, 70, 0.9, 0.7, 'sine', 30); hiss(a, 0.4, 0.5, 500); },
  crack: (a) => { hiss(a, 0.35, 0.9, 7000); tone(a, 2400, 0.12, 0.25, 'square', 300); },
  thunder: (a) => { hiss(a, 2.6, 0.9, 170); tone(a, 52, 2.4, 0.55, 'sawtooth', 26); tone(a, 38, 3, 0.4, 'sine', 24); },
  shriek: (a) => { tone(a, 880, 1.3, 0.28, 'sawtooth', 1500); tone(a, 1320, 1.3, 0.18, 'square', 640); hiss(a, 0.9, 0.3, 4000); },
  drop: (a) => { tone(a, 160, 0.4, 0.5, 'square', 40); hiss(a, 0.3, 0.6, 1200); },
  door: (a) => { tone(a, 196, 2.5, 0.2); tone(a, 294, 2.5, 0.16); tone(a, 392, 3, 0.12); },
};

/** Plays the noises the game queued this frame and keeps the heartbeat in time with how near the Guest is. */
export function playQueuedSounds(audio, state) {
  const queued = state.sounds.splice(0);
  if (!audio.context) return;
  for (const name of queued) NOISES[name]?.(audio);
  if (state.mode !== 'play') return;
  const near = 1 - Math.min(1, Math.hypot(state.guest.x - state.player.x, state.guest.y - state.player.y) / 520);
  if (near > 0.05 && audio.context.currentTime > audio.heartbeatAt) {
    tone(audio, 58, 0.14, 0.25 + near * 0.5, 'sine', 40);
    audio.heartbeatAt = audio.context.currentTime + 1.15 - near * 0.75;
  }
}
