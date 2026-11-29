import { SPHERES } from './config.js';

let audioCtx = null;
let soundEnabled = true;

export function isSoundEnabled() {
  return soundEnabled;
}

export function setSoundEnabled(enabled) {
  soundEnabled = enabled;
}

export function initAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

export function playTone(freq, duration = 0.5, type = 'sine', volume = 0.14, delay = 0) {
  if (!soundEnabled) return;
  initAudio();
  if (!audioCtx) return;
  const now = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(type === 'sawtooth' ? 1400 : 2800, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.04);
}

export function playChordSound(sphereIdx, tamedCount = 0) {
  const sp = SPHERES[sphereIdx];
  sp.freqs.forEach((f, idx) => {
    playTone(f, 0.85, sp.type, sp.type === 'sawtooth' ? 0.07 : 0.11, idx * 0.045);
  });
  // Tamed Sparks sing harmonizing overtones
  if (tamedCount > 0) {
    const sparkNotes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1174.66];
    for (let i = 0; i < Math.min(tamedCount, sparkNotes.length); i++) {
      playTone(sparkNotes[i], 0.75, 'sine', 0.06, 0.14 + i * 0.05);
    }
  }
}

export function playFanfare() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone(f, 0.65, 'triangle', 0.12, i * 0.09));
}

export function playPurr() {
  playTone(110, 0.35, 'sine', 0.12, 0);
  playTone(138.59, 0.45, 'sine', 0.10, 0.18);
  playTone(164.81, 0.5, 'sine', 0.09, 0.36);
}

export function playDiamondPickup() {
  playTone(880, 0.18, 'sine', 0.11, 0);
  playTone(1318.51, 0.24, 'triangle', 0.10, 0.055);
}
