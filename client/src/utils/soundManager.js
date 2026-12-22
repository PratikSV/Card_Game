const STORAGE_KEY = 'mendicot_muted';

let ctx = null;
let unlocked = false;
let mutedState =
  typeof window !== 'undefined'
    ? (() => {
        try {
          return localStorage.getItem(STORAGE_KEY) === 'true';
        } catch {
          return false;
        }
      })()
    : false;
const listeners = new Set();

/**
 * Create/resume the AudioContext. Must only be called synchronously from a
 * real user gesture (pointerdown / touchstart / keydown / click).
 */
function ensureContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;

  if (!ctx) {
    try {
      ctx = new AudioCtx();
    } catch {
      return null;
    }
  }

  if (ctx.state === 'suspended') {
    try {
      ctx.resume().catch(() => {});
    } catch {
      // Ignore browsers that reject resume outside a gesture.
    }
  }

  return ctx;
}

/**
 * Unlock Web Audio on a genuine user gesture. Browsers reject AudioContext
 * creation/resume before the user interacts with the page.
 */
export function unlockAudio() {
  unlocked = true;
  return ensureContext();
}

if (typeof window !== 'undefined') {
  const gestureHandler = () => {
    const audioCtx = unlockAudio();
    if (audioCtx && audioCtx.state === 'running') {
      window.removeEventListener('pointerdown', gestureHandler, true);
      window.removeEventListener('touchstart', gestureHandler, true);
      window.removeEventListener('keydown', gestureHandler, true);
      window.removeEventListener('click', gestureHandler, true);
    }
  };

  // Capture phase catches the first gesture before React handlers run.
  window.addEventListener('pointerdown', gestureHandler, { passive: true, capture: true });
  window.addEventListener('touchstart', gestureHandler, { passive: true, capture: true });
  window.addEventListener('keydown', gestureHandler, { passive: true, capture: true });
  window.addEventListener('click', gestureHandler, { passive: true, capture: true });
}

function playTone(freq, duration = 0.12, type = 'sine', volume = 0.15, delay = 0) {
  if (mutedState || !unlocked) return;
  // Never create or resume an AudioContext outside a gesture; only play if
  // the gesture-unlocked context is already running.
  if (!ctx || ctx.state !== 'running') return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function isMuted() {
  return mutedState;
}

export function setMuted(muted) {
  mutedState = Boolean(muted);
  try {
    localStorage.setItem(STORAGE_KEY, String(mutedState));
  } catch {
    // Ignore storage errors
  }
  for (const cb of listeners) {
    try {
      cb(mutedState);
    } catch {
      // Ignore subscriber errors
    }
  }
  if (!mutedState) {
    unlockAudio();
    playTone(587.33, 0.1, 'triangle', 0.14); // instant confirmation chime
  }
  return mutedState;
}

export function toggleMute() {
  return setMuted(!mutedState);
}

export function subscribeMute(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function playTestChime() {
  unlockAudio();
  playTone(587.33, 0.1, 'triangle', 0.14);
}

export function playSound(name) {
  switch (name) {
    case 'uiClick':
      playTone(520, 0.06, 'triangle', 0.12);
      break;
    case 'hoverTick':
      playTone(760, 0.025, 'sine', 0.035);
      break;
    case 'cardFlip':
    case 'cardPlay':
      playTone(220, 0.07, 'square', 0.08);
      playTone(330, 0.05, 'triangle', 0.06, 0.02);
      break;
    case 'cardShuffle':
    case 'deal':
      [0, 0.07, 0.14, 0.21].forEach((d) => playTone(280, 0.05, 'triangle', 0.08, d));
      break;
    case 'trumpSet':
      playTone(440, 0.22, 'triangle', 0.16, 0);
      playTone(659.25, 0.28, 'sine', 0.14, 0.08);
      break;
    case 'trickWin':
      playTone(523.25, 0.12, 'triangle', 0.14, 0);
      playTone(659.25, 0.18, 'triangle', 0.16, 0.1);
      break;
    case 'tenCaptured':
      playTone(783.99, 0.14, 'sine', 0.18, 0);
      playTone(1046.5, 0.25, 'sine', 0.18, 0.09);
      break;
    case 'gameWin':
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
        playTone(f, 0.28, 'triangle', 0.16, i * 0.1)
      );
      break;
    case 'mendicot':
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
        playTone(f, 0.32, 'triangle', 0.18, i * 0.09)
      );
      break;
    case 'gameLose':
      [392, 349.23, 311.13].forEach((f, i) =>
        playTone(f, 0.24, 'sine', 0.14, i * 0.14)
      );
      break;
    default:
      break;
  }
}

export const soundManager = {
  isMuted,
  setMuted,
  toggleMute,
  subscribeMute,
  unlock: unlockAudio,
  playTestChime,
  play: playSound,
  uiClick: () => playSound('uiClick'),
  cardPlay: () => playSound('cardPlay'),
  deal: () => playSound('deal'),
  trumpSet: () => playSound('trumpSet'),
  trickWin: () => playSound('trickWin'),
  tenCaptured: () => playSound('tenCaptured'),
  gameWin: () => playSound('gameWin'),
  mendicot: () => playSound('mendicot'),
  gameLose: () => playSound('gameLose'),
};
