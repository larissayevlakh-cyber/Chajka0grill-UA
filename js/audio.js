import { SPHERES } from './config.js';

let audioCtx = null;
let soundEnabled = true;
let noiseBuffer = null;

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

function getNoiseBuffer() {
  if (!audioCtx) return null;
  if (!noiseBuffer) {
    const length = Math.floor(audioCtx.sampleRate * 1.0);
    noiseBuffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }
  return noiseBuffer;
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

export function getEtherNoteFreq(freq, sphereIdx = -1, applySpherePitch = true) {
  if (!applySpherePitch || sphereIdx < 0) return freq;
  const mult = sphereIdx === 1 ? 293.66 / 261.63 : sphereIdx === 2 ? 220.00 / 261.63 : 1.0;
  return Math.max(40, freq * mult);
}

function playEtherColorLayer(freq, duration, volume, delay, sphereIdx) {
  if (!audioCtx || sphereIdx < 0) return;
  if (sphereIdx === 0) {
    // Blue Ether: bright crystalline octave chime + airy sparkle
    playTone(freq * 2, Math.min(0.75, duration * 0.9), 'triangle', volume * 0.34, delay);
    playTone(freq * 3, 0.28, 'sine', volume * 0.15, delay + 0.02);
  } else if (sphereIdx === 1) {
    // Purple Harp: dreamy fifth shimmer + soft ethereal octave swell
    playTone(freq * 1.5, Math.max(0.65, duration * 1.05), 'sine', volume * 0.36, delay + 0.015);
    playTone(freq * 2, Math.max(0.6, duration * 0.95), 'sine', volume * 0.22, delay + 0.03);
  } else if (sphereIdx === 2) {
    // Gold Acoustic: warm octave-below sub resonance + golden fifth bloom
    playTone(Math.max(55, freq * 0.5), Math.max(0.55, duration * 0.9), 'triangle', volume * 0.42, delay);
    playTone(freq * 1.5, Math.min(0.65, duration * 0.75), 'sawtooth', volume * 0.16, delay + 0.01);
  }
}

// ==========================================
// ACOUSTIC INSTRUMENT SYNTHESIZER VOICES
// ==========================================
export function playInstrumentNote(freq, duration = 0.85, instrument = 'guitar', volume = 0.13, delay = 0, sphereIdx = -1, applySpherePitch = true) {
  if (!soundEnabled) return;
  initAudio();
  if (!audioCtx) return;
  const now = audioCtx.currentTime + delay;
  const tonedFreq = getEtherNoteFreq(freq, sphereIdx, applySpherePitch);
  const cutoffMult = sphereIdx === 0 ? 1.25 : sphereIdx === 1 ? 1.05 : sphereIdx === 2 ? 0.82 : 1.0;

  if (instrument === 'violin') {
    // Bowed Violin: dual detuned sawtooth strings + body formant + vibrato + slow bow swell
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(tonedFreq, now);
    osc2.frequency.setValueAtTime(tonedFreq * 1.003, now);

    // Expressive vibrato LFO
    const lfo = audioCtx.createOscillator();
    const lfoGain = audioCtx.createGain();
    lfo.frequency.setValueAtTime(5.6, now);
    lfoGain.gain.setValueAtTime(0.0001, now);
    lfoGain.gain.linearRampToValueAtTime(tonedFreq * 0.0075, now + 0.18);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfoGain.connect(osc2.frequency);

    // Wooden violin body resonance + warm lowpass
    const bodyFilter = audioCtx.createBiquadFilter();
    bodyFilter.type = 'peaking';
    bodyFilter.frequency.setValueAtTime(520, now);
    bodyFilter.Q.setValueAtTime(1.8, now);
    bodyFilter.gain.setValueAtTime(5.5, now);

    const toneFilter = audioCtx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.setValueAtTime(2400 * cutoffMult, now);
    toneFilter.frequency.linearRampToValueAtTime(2900 * cutoffMult, now + 0.2);

    const gain = audioCtx.createGain();
    const peak = volume * 0.58;
    const attack = Math.min(0.14, duration * 0.28);
    const sustainEnd = Math.max(now + attack + 0.05, now + duration * 0.72);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + attack);
    gain.gain.setValueAtTime(peak * 0.9, sustainEnd);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.12);

    osc1.connect(bodyFilter);
    osc2.connect(bodyFilter);
    bodyFilter.connect(toneFilter);
    toneFilter.connect(gain);
    gain.connect(audioCtx.destination);

    osc1.start(now);
    osc2.start(now);
    lfo.start(now);
    const stopAt = now + duration + 0.16;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    lfo.stop(stopAt);
  } else if (instrument === 'harp') {
    // Plucked Harp: crisp transient + pure ringing fundamental & 2nd harmonic
    const dur = Math.max(duration, 1.25);
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const pluckOsc = audioCtx.createOscillator();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(tonedFreq, now);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(tonedFreq * 2, now);
    pluckOsc.type = 'sine';
    pluckOsc.frequency.setValueAtTime(tonedFreq * 3, now);

    const g1 = audioCtx.createGain();
    const g2 = audioCtx.createGain();
    const gPluck = audioCtx.createGain();

    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.exponentialRampToValueAtTime(volume * 0.95, now + 0.008);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    g2.gain.setValueAtTime(0.0001, now);
    g2.gain.exponentialRampToValueAtTime(volume * 0.3, now + 0.006);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.55);

    gPluck.gain.setValueAtTime(0.0001, now);
    gPluck.gain.exponentialRampToValueAtTime(volume * 0.16, now + 0.004);
    gPluck.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3800 * cutoffMult, now);
    filter.frequency.exponentialRampToValueAtTime(1150 * cutoffMult, now + dur * 0.7);

    osc1.connect(g1);
    osc2.connect(g2);
    pluckOsc.connect(gPluck);
    g1.connect(filter);
    g2.connect(filter);
    gPluck.connect(filter);
    filter.connect(audioCtx.destination);

    osc1.start(now);
    osc2.start(now);
    pluckOsc.start(now);
    const stopAt = now + dur + 0.05;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    pluckOsc.stop(now + 0.12);
  } else if (instrument === 'guitar') {
    // Plucked Guitar: bright string harmonic pluck decaying rapidly through lowpass + wooden body + pick click
    const dur = Math.max(duration, 0.95);
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(tonedFreq, now);
    osc2.frequency.setValueAtTime(tonedFreq, now);

    const mix1 = audioCtx.createGain();
    const mix2 = audioCtx.createGain();
    mix1.gain.setValueAtTime(0.8, now);
    mix2.gain.setValueAtTime(0.38, now);

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(1.4, now);
    filter.frequency.setValueAtTime(Math.min(5800, tonedFreq * 12 * cutoffMult), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, tonedFreq * 2.1 * cutoffMult), now + 0.24);

    const body = audioCtx.createBiquadFilter();
    body.type = 'peaking';
    body.frequency.setValueAtTime(215, now);
    body.Q.setValueAtTime(1.2, now);
    body.gain.setValueAtTime(4.0, now);

    const env = audioCtx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(volume, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc1.connect(mix1);
    osc2.connect(mix2);
    mix1.connect(filter);
    mix2.connect(filter);
    filter.connect(body);
    body.connect(env);
    env.connect(audioCtx.destination);

    // Subtle crisp guitar pick transient
    const nb = getNoiseBuffer();
    if (nb) {
      const src = audioCtx.createBufferSource();
      src.buffer = nb;
      const pickFilter = audioCtx.createBiquadFilter();
      pickFilter.type = 'bandpass';
      pickFilter.frequency.setValueAtTime(2200 * cutoffMult, now);
      pickFilter.Q.setValueAtTime(1.5, now);
      const pickGain = audioCtx.createGain();
      pickGain.gain.setValueAtTime(volume * 0.28, now);
      pickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
      src.connect(pickFilter);
      pickFilter.connect(pickGain);
      pickGain.connect(audioCtx.destination);
      src.start(now);
      src.stop(now + 0.025);
    }

    osc1.start(now);
    osc2.start(now);
    const stopAt = now + dur + 0.05;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
  } else if (instrument === 'flute') {
    // Breathy Concert Flute: bright pure register + vibrato + tuned breath noise chiff
    const fluteFreq = tonedFreq < 520 ? tonedFreq * 2 : tonedFreq;
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(fluteFreq, now);
    osc2.frequency.setValueAtTime(fluteFreq * 2, now);

    const lfo = audioCtx.createOscillator();
    const lfoGain = audioCtx.createGain();
    lfo.frequency.setValueAtTime(4.8, now);
    lfoGain.gain.setValueAtTime(0.0001, now);
    lfoGain.gain.linearRampToValueAtTime(fluteFreq * 0.0055, now + 0.16);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);

    const g1 = audioCtx.createGain();
    const g2 = audioCtx.createGain();
    const attack = Math.min(0.075, duration * 0.2);
    const sustainEnd = Math.max(now + attack + 0.05, now + duration * 0.72);
    const peak = volume * 0.78;

    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.exponentialRampToValueAtTime(peak, now + attack);
    g1.gain.setValueAtTime(peak * 0.85, sustainEnd);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.08);

    g2.gain.setValueAtTime(0.0001, now);
    g2.gain.exponentialRampToValueAtTime(peak * 0.14, now + attack);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.75);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(audioCtx.destination);
    g2.connect(audioCtx.destination);

    // Airy breath chiff layer
    const nb = getNoiseBuffer();
    if (nb) {
      const src = audioCtx.createBufferSource();
      src.buffer = nb;
      const breathFilter = audioCtx.createBiquadFilter();
      breathFilter.type = 'bandpass';
      breathFilter.frequency.setValueAtTime(fluteFreq * 1.5 * cutoffMult, now);
      breathFilter.Q.setValueAtTime(3.2, now);

      const breathGain = audioCtx.createGain();
      breathGain.gain.setValueAtTime(0.0001, now);
      breathGain.gain.exponentialRampToValueAtTime(volume * 0.24, now + 0.035);
      breathGain.gain.exponentialRampToValueAtTime(volume * 0.04, now + 0.16);
      breathGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(breathFilter);
      breathFilter.connect(breathGain);
      breathGain.connect(audioCtx.destination);
      src.start(now);
      src.stop(now + duration + 0.04);
    }

    osc1.start(now);
    osc2.start(now);
    lfo.start(now);
    const stopAt = now + duration + 0.12;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    lfo.stop(stopAt);
  } else {
    playTone(tonedFreq, duration, 'triangle', volume, delay);
  }

  playEtherColorLayer(tonedFreq, duration, volume, delay, sphereIdx);
}

export function playChordSound(sphereIdx, tamedCount = 0, instrument = 'guitar') {
  const sp = SPHERES[sphereIdx];
  if (!sp) {
    // No Ether Sphere equipped yet — play only the single starting note Do (До)
    playInstrumentNote(261.63, 0.85, instrument, 0.14, 0, -1, false);
  } else {
    const strumStep =
      instrument === 'harp' ? 0.075 :
      instrument === 'flute' ? 0.055 :
      instrument === 'violin' ? 0.035 :
      0.032;
    const noteDur =
      instrument === 'harp' ? 1.35 :
      instrument === 'violin' ? 0.95 :
      instrument === 'flute' ? 0.85 :
      1.0;

    sp.freqs.forEach((f, idx) => {
      playInstrumentNote(f, noteDur, instrument, 0.11, idx * strumStep, sphereIdx, false);
    });
  }

  // Tamed Sparks sing harmonizing overtones
  if (tamedCount > 0) {
    const sparkNotes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1174.66];
    for (let i = 0; i < Math.min(tamedCount, sparkNotes.length); i++) {
      playTone(sparkNotes[i], 0.75, 'sine', 0.055, 0.14 + i * 0.05);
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
