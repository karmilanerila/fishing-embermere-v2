// Embermere sound: every noise is a WebAudio oscillator, no audio files.
// A low pluck for the cast, a bright ping for the bite, creaks under tension.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; return muted; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

export function unlockAudio() { ensureContext(); }

function tone(freq, seconds, type, gainPeak, slideTo) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const now = ac.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + seconds);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.05);
}

export function soundCast() { tone(520, 0.28, "sine", 0.08, 140); }
export function soundSplash() { tone(220, 0.18, "triangle", 0.1, 70); tone(880, 0.1, "sine", 0.04, 440); }
export function soundBite() { tone(1320, 0.16, "square", 0.05); setTimeout(() => tone(1760, 0.2, "square", 0.05), 90); }
export function soundHook() { tone(330, 0.22, "sawtooth", 0.06, 660); }
export function soundReel(tension) { tone(180 + tension * 5, 0.07, "triangle", 0.035); }
export function soundSnap() { tone(1400, 0.3, "sawtooth", 0.09, 90); }
export function soundCatch(rare) {
  [523, 659, 784, rare ? 1180 : 1046].forEach((f, i) =>
    setTimeout(() => tone(f, 0.34, "triangle", 0.09), i * 95));
}
export function soundCoin() { tone(1568, 0.12, "square", 0.04); setTimeout(() => tone(2093, 0.2, "square", 0.04), 70); }
export function soundDusk() { tone(196, 1.4, "sine", 0.07, 147); tone(294, 1.4, "sine", 0.04, 220); }
export function soundNibble() { tone(988, 0.08, "sine", 0.03, 740); }
