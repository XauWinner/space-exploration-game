// All sound is synthesised with WebAudio oscillators: no audio files, no network.
// Every effect is a short envelope so the mix stays quiet and the game stays fast.

let audioCtx = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;

/** Lazily create the context on the first user gesture (browsers require one). */
export function ensureAudio() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  } catch {
    audioCtx = null;
  }
  return audioCtx;
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (muted) stopMusic();
  return muted;
}

/** One blip: a sine/triangle oscillator with a fast attack and an exponential decay. */
function blip(freq, seconds, type, volume, slideTo) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + seconds);
    gain.gain.setValueAtTime(volume || 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  } catch {
    // Audio is decoration: a failure here must never break the game.
  }
}

export const sfx = {
  thrust() { blip(120, 0.09, 'sawtooth', 0.02, 160); },
  scan() { blip(660, 0.35, 'sine', 0.07, 1320); },
  scanHit() { blip(880, 0.18, 'triangle', 0.09, 1174); },
  discover() {
    blip(523, 0.22, 'triangle', 0.09);
    setTimeout(() => blip(784, 0.3, 'triangle', 0.09), 110);
    setTimeout(() => blip(1046, 0.4, 'triangle', 0.08), 220);
  },
  collect() { blip(740, 0.12, 'square', 0.05, 990); },
  coin() { blip(988, 0.1, 'triangle', 0.07, 1318); },
  buy() { blip(620, 0.1, 'triangle', 0.07, 830); },
  deny() { blip(180, 0.2, 'square', 0.06, 120); },
  dock() { blip(392, 0.25, 'sine', 0.07, 523); },
  hazard() { blip(220, 0.3, 'sawtooth', 0.06, 110); },
  land() { blip(300, 0.4, 'sine', 0.08, 90); },
  launch() { blip(180, 0.5, 'sawtooth', 0.06, 520); },
  unlock() {
    blip(440, 0.2, 'triangle', 0.08);
    setTimeout(() => blip(660, 0.2, 'triangle', 0.08), 120);
    setTimeout(() => blip(880, 0.35, 'triangle', 0.08), 240);
  },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.5, 'triangle', 0.09), i * 160));
  },
  lose() {
    [392, 330, 262, 196].forEach((f, i) => setTimeout(() => blip(f, 0.5, 'sine', 0.08), i * 180));
  },
  click() { blip(500, 0.05, 'square', 0.04); },
};

/** A slow, quiet ambient pad: two detuned sines stepping through a minor arpeggio. */
const MUSIC_NOTES = [220, 261.63, 329.63, 392, 329.63, 261.63];
export function startMusic() {
  if (muted || musicTimer || !ensureAudio()) return;
  musicTimer = setInterval(() => {
    if (muted) return;
    const note = MUSIC_NOTES[musicStep % MUSIC_NOTES.length];
    musicStep++;
    blip(note, 1.6, 'sine', 0.018);
    blip(note / 2, 1.8, 'sine', 0.014);
  }, 900);
}

export function stopMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}
