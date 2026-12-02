// Sunpetal Acres — tiny sound maker: short WebAudio blips, no audio files.
// Everything is synthesised at run time; M toggles mute.

let audioCtx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function ensureAudio() {
  if (audioCtx) return audioCtx;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  audioCtx = new Ctor();
  return audioCtx;
}

function blip(freqStart, freqEnd, duration, type, gain) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx || ctx.state === 'suspended') return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freqStart, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), ctx.currentTime + duration);
  amp.gain.setValueAtTime(gain || 0.08, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration + 0.02);
}

export function playSound(kind) {
  try {
    if (kind === 'till') blip(160, 90, 0.12, 'triangle', 0.1);
    else if (kind === 'plant') { blip(520, 780, 0.12, 'sine', 0.09); }
    else if (kind === 'water') { blip(900, 300, 0.25, 'sine', 0.06); blip(1200, 500, 0.18, 'sine', 0.04); }
    else if (kind === 'harvest') { blip(660, 990, 0.1, 'sine', 0.09); setTimeout(() => blip(880, 1320, 0.12, 'sine', 0.08), 70); }
    else if (kind === 'sell') { blip(700, 700, 0.08, 'square', 0.05); setTimeout(() => blip(1050, 1050, 0.1, 'square', 0.05), 80); }
    else if (kind === 'error') blip(220, 140, 0.15, 'sawtooth', 0.05);
    else if (kind === 'level') { blip(523, 523, 0.1, 'sine', 0.08); setTimeout(() => blip(659, 659, 0.1, 'sine', 0.08), 90); setTimeout(() => blip(784, 784, 0.16, 'sine', 0.08), 180); }
    else if (kind === 'day') { blip(392, 523, 0.2, 'sine', 0.07); setTimeout(() => blip(523, 659, 0.22, 'sine', 0.07), 160); }
    else if (kind === 'shoo') blip(300, 600, 0.1, 'triangle', 0.07);
  } catch (err) {
    // Sound is garnish: never let it break the game.
  }
}

export function unlockAudio() {
  ensureAudio();
}
