// sound.js — tiny synthesized effects via WebAudio. No audio files, no network.
// The context is created lazily on the first user gesture (browser autoplay rules).
let ctx = null;
let muted = false;
export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  } catch { /* audio is decoration; never break the game for it */ }
}

export function playSound(name) {
  if (name === 'attack') tone(220, 0.16, 'sawtooth', 0.07, 70);
  else if (name === 'skill') tone(520, 0.18, 'triangle', 0.1, 780);
  else if (name === 'power') { tone(392, 0.22, 'triangle', 0.1); tone(587, 0.3, 'triangle', 0.1, null, 0.09); }
  else if (name === 'hurt') tone(140, 0.22, 'square', 0.06, 80);
  else if (name === 'win') [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.11, null, i * 0.11));
  else if (name === 'lose') [392, 330, 262, 196].forEach((f, i) => tone(f, 0.42, 'sine', 0.12, null, i * 0.17));
  else if (name === 'coin') { tone(988, 0.1, 'square', 0.05); tone(1319, 0.22, 'square', 0.05, null, 0.07); }
  else if (name === 'click') tone(700, 0.06, 'triangle', 0.05);
}
