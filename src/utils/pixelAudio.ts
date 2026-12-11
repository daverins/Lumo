// Playful, crisp Web Audio API sound effects with reliable AudioContext unlocking

let audioCtx: AudioContext | null = null;
let soundEnabled = true;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  return audioCtx;
}

if (typeof window !== 'undefined') {
  const unlockCtx = () => {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  };
  window.addEventListener('pointerdown', unlockCtx, { passive: true });
  window.addEventListener('keydown', unlockCtx, { passive: true });
}

export function setPixelSoundEnabled(enabled: boolean) {
  soundEnabled = enabled;
}

function scheduleTone(
  ctx: AudioContext,
  freq: number,
  duration: number,
  type: OscillatorType,
  volume: number,
  delay: number
) {
  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.015);
  } catch {
    // Ignore Web Audio scheduling errors
  }
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'triangle',
  volume = 0.08,
  delay = 0
) {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    ctx
      .resume()
      .then(() => {
        if (soundEnabled) {
          scheduleTone(ctx, freq, duration, type, volume, delay);
        }
      })
      .catch(() => {});
    return;
  }

  scheduleTone(ctx, freq, duration, type, volume, delay);
}

export function playPixelClick() {
  playTone(540, 0.06, 'triangle', 0.07);
}

export function playPixelCoin() {
  playTone(987.77, 0.09, 'triangle', 0.09, 0);
  playTone(1318.51, 0.2, 'triangle', 0.09, 0.075);
}

export function playPixelCorrect() {
  playTone(523.25, 0.09, 'triangle', 0.1, 0);
  playTone(659.25, 0.09, 'triangle', 0.1, 0.08);
  playTone(783.99, 0.18, 'triangle', 0.11, 0.16);
}

export function playPixelWrong() {
  playTone(230, 0.13, 'triangle', 0.08, 0);
  playTone(185, 0.17, 'triangle', 0.08, 0.1);
}

export function playPixelVictory() {
  playTone(523.25, 0.1, 'triangle', 0.09, 0);
  playTone(659.25, 0.1, 'triangle', 0.09, 0.1);
  playTone(783.99, 0.1, 'triangle', 0.09, 0.2);
  playTone(1046.5, 0.3, 'triangle', 0.11, 0.3);
}
