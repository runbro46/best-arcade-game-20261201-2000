// Synthesised sound effects with the Web Audio API — no audio files, no network.
// The context is created lazily on the first user gesture (browsers require one);
// in headless/screenshot runs there is no gesture, so everything stays silent.
// ORBITGUARD's own code, written for this entry.

let ctx = null;
let master = null;

/** Create the audio context on a user gesture. Safe to call repeatedly. */
export function ensureAudio() {
  try {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
}

/** A short oscillator blip with an exponential decay envelope. */
function blip(freqA, freqB, dur, type, vol) {
  if (!ctx || !master) return;
  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqB), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // Audio is decoration; never let it break the game.
  }
}

/** A short burst of filtered noise (explosions, impacts). */
function noise(dur, vol, lowpass) {
  if (!ctx || !master) return;
  try {
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t);
  } catch {
    // Audio is decoration; never let it break the game.
  }
}

export const sfx = {
  shoot() {
    blip(880, 420, 0.07, 'square', 0.5);
  },
  kill() {
    blip(520, 90, 0.16, 'sawtooth', 0.7);
    noise(0.12, 0.5, 2400);
  },
  coreHit() {
    blip(160, 40, 0.35, 'sine', 1.0);
    noise(0.25, 0.8, 900);
  },
  waveClear() {
    blip(523, 523, 0.09, 'triangle', 0.6);
    setTimeout(() => blip(659, 659, 0.09, 'triangle', 0.6), 90);
    setTimeout(() => blip(784, 784, 0.14, 'triangle', 0.6), 180);
  },
  gameOver() {
    blip(392, 392, 0.18, 'triangle', 0.7);
    setTimeout(() => blip(311, 311, 0.18, 'triangle', 0.7), 180);
    setTimeout(() => blip(233, 110, 0.4, 'triangle', 0.7), 360);
  },
  click() {
    blip(660, 660, 0.05, 'triangle', 0.4);
  },
};
