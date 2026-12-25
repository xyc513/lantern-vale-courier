// Synthesised sound: wind chimes, a puttering cart engine, lantern-lighting bells
// and festival fireworks. WebAudio only — no audio files, nothing fetched.

let ctx = null;
let master = null;
let engine = null;
let muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startWind();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, dur, type = 'sine', gain = 0.16, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain, freq, when = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const len = Math.max(1, (ctx.sampleRate * dur) | 0);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(t0);
}

function startWind() {
  // Soft filtered noise that breathes like valley wind.
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = 420; filter.Q.value = 0.6;
  const g = ctx.createGain();
  g.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.028;
  lfo.connect(lfoGain); lfoGain.connect(g.gain);
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(); lfo.start();
}

const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
let chimeTimer = 0;
export function ambientChimes(dt, dusk) {
  if (!ctx || muted) return;
  chimeTimer -= dt;
  if (chimeTimer <= 0) {
    chimeTimer = 2.4 + Math.random() * 3.4;
    const note = PENTA[(Math.random() * PENTA.length) | 0];
    tone(note, 1.6, 'sine', 0.045 + dusk * 0.03);
    tone(note * 2, 0.9, 'sine', 0.016);
  }
}

export function setEngine(on, speedRatio) {
  if (!ctx) return;
  if (on && !engine) {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 320;
    const g = ctx.createGain();
    g.gain.value = 0.0;
    osc.connect(filter); filter.connect(g); g.connect(master);
    osc.start();
    engine = { osc, g, filter };
  }
  if (engine) {
    const target = on && !muted ? 0.035 + speedRatio * 0.05 : 0;
    engine.g.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
    engine.osc.frequency.setTargetAtTime(52 + speedRatio * 66, ctx.currentTime, 0.1);
    engine.filter.frequency.setTargetAtTime(280 + speedRatio * 520, ctx.currentTime, 0.15);
  }
}

export function chimeStar() {
  tone(1318.5, 0.7, 'sine', 0.1);
  tone(1975.5, 0.5, 'sine', 0.05, 0.05);
}

export function bellLantern(count) {
  // A little bell arpeggio, one note higher for each landmark lit.
  const base = PENTA[Math.min(count, PENTA.length - 1)];
  tone(base, 1.8, 'sine', 0.2);
  tone(base * 1.5, 1.5, 'sine', 0.13, 0.12);
  tone(base * 2, 1.3, 'sine', 0.1, 0.24);
  noiseBurst(0.25, 0.05, 2400, 0.02);
}

export function hopSound() { tone(392, 0.22, 'triangle', 0.12, 0, 587); }
export function bumpSound() { noiseBurst(0.14, 0.12, 500); tone(98, 0.18, 'sine', 0.12); }

export function festivalFanfare() {
  const seq = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
  seq.forEach((f, i) => {
    tone(f, 1.4, 'triangle', 0.16, i * 0.17);
    tone(f / 2, 1.4, 'sine', 0.1, i * 0.17);
  });
  for (let i = 0; i < 5; i++) {
    noiseBurst(0.7, 0.14, 900, 0.4 + i * 0.55);
    tone(1568, 0.8, 'sine', 0.05, 0.45 + i * 0.55);
  }
}
