// Synthesized sound: no audio files, just WebAudio oscillators shaped into
// footsteps, chimes, a creaking door, a sentinel's sting and a finish fanfare.

let ctx = null;
let muted = false;
let droneNodes = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  startDrone();
}

export function toggleMute() {
  muted = !muted;
  if (ctx) muted ? ctx.suspend() : ctx.resume();
  return muted;
}

export function isMuted() { return muted; }

function startDrone() {
  const gain = ctx.createGain();
  gain.gain.value = 0.016;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = 55;
  const osc2 = ctx.createOscillator();
  osc2.type = 'triangle';
  osc2.frequency.value = 82.5;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.008;
  lfo.connect(lfoGain).connect(gain.gain);
  osc.connect(gain); osc2.connect(gain);
  gain.connect(ctx.destination);
  osc.start(); osc2.start(); lfo.start();
  droneNodes = { gain, osc, osc2 };
}

function tone(freq, dur, { type = 'sine', gain = 0.12, slideTo = null, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain, filterFreq) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t0);
}

let stepFlip = false;
export function playEvent(name) {
  if (!ctx || muted) return;
  switch (name) {
    case 'step':
      stepFlip = !stepFlip;
      noiseBurst(0.05, 0.018, stepFlip ? 420 : 340);
      break;
    case 'key':
      tone(880, 0.16, { type: 'triangle', gain: 0.1 });
      tone(1318, 0.24, { type: 'triangle', gain: 0.1, delay: 0.09 });
      break;
    case 'gem':
      tone(1568, 0.18, { gain: 0.07 });
      tone(2093, 0.26, { gain: 0.05, delay: 0.05 });
      break;
    case 'oil':
      tone(392, 0.2, { type: 'triangle', gain: 0.09, slideTo: 587 });
      break;
    case 'door':
      tone(98, 0.7, { type: 'sawtooth', gain: 0.05, slideTo: 65 });
      noiseBurst(0.5, 0.05, 300);
      tone(659, 0.3, { type: 'triangle', gain: 0.08, delay: 0.45 });
      break;
    case 'locked':
      tone(147, 0.14, { type: 'square', gain: 0.045 });
      tone(147, 0.14, { type: 'square', gain: 0.045, delay: 0.18 });
      break;
    case 'caught':
      tone(466, 0.5, { type: 'sawtooth', gain: 0.1, slideTo: 116 });
      noiseBurst(0.35, 0.09, 900);
      break;
    case 'finish':
      [523, 659, 784, 1047].forEach((f, i) =>
        tone(f, 0.42, { type: 'triangle', gain: 0.11, delay: i * 0.13 }));
      tone(1319, 0.8, { type: 'triangle', gain: 0.09, delay: 0.55 });
      break;
    case 'start':
      tone(330, 0.25, { type: 'triangle', gain: 0.09 });
      tone(495, 0.35, { type: 'triangle', gain: 0.09, delay: 0.12 });
      break;
  }
}
