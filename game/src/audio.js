// Tiny WebAudio synth: every sound is generated, no audio files.
// The context is created lazily on the first user gesture.

let ctx = null;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, delay, length, type = 'sine', volume = 0.16) {
  const ac = ensureContext();
  if (!ac) return;
  const start = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(ac.destination);
  osc.start(start);
  osc.stop(start + length + 0.05);
}

const SOUNDS = {
  find() {
    tone(880, 0, 0.18, 'sine', 0.18);
    tone(1318, 0.07, 0.24, 'sine', 0.16);
  },
  combo() {
    tone(880, 0, 0.14, 'triangle', 0.18);
    tone(1108, 0.06, 0.14, 'triangle', 0.18);
    tone(1479, 0.12, 0.26, 'triangle', 0.2);
  },
  wrong() {
    tone(196, 0, 0.22, 'sawtooth', 0.08);
    tone(147, 0.05, 0.26, 'sawtooth', 0.07);
  },
  hint() {
    tone(1568, 0, 0.3, 'sine', 0.12);
    tone(2093, 0.1, 0.36, 'sine', 0.1);
  },
  denied() {
    tone(330, 0, 0.12, 'square', 0.05);
  },
  hurry() {
    tone(1046, 0, 0.12, 'square', 0.07);
    tone(1046, 0.18, 0.12, 'square', 0.07);
  },
  'level-done'() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.32, 'triangle', 0.17));
  },
  victory() {
    [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.13, 0.4, 'triangle', 0.18));
  },
  'time-up'() {
    [392, 330, 262].forEach((f, i) => tone(f, i * 0.18, 0.34, 'triangle', 0.15));
  },
};

export function playSound(name, muted) {
  if (muted) return;
  const fn = SOUNDS[name];
  if (fn) {
    try {
      fn();
    } catch {
      // Audio is decoration; never let it break the hunt.
    }
  }
}

export function unlockAudio() {
  try {
    ensureContext();
  } catch {
    // Same reasoning as above.
  }
}
