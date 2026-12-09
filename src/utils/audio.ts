let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Plays a crisp, offline-capable Web Audio chime for rest/interval timer transitions.
 */
export function playTimerCue(type: 'complete' | 'work' | 'rest' | 'tick'): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const playTone = (freq: number, start: number, duration: number, gainPeak = 0.14) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    };

    if (type === 'tick') {
      playTone(660, now, 0.08, 0.08);
    } else if (type === 'work') {
      playTone(784, now, 0.12);
      playTone(1046.5, now + 0.14, 0.22);
    } else if (type === 'rest') {
      playTone(587.33, now, 0.14);
      playTone(440, now + 0.16, 0.22);
    } else {
      // complete
      playTone(523.25, now, 0.12);
      playTone(659.25, now + 0.13, 0.12);
      playTone(783.99, now + 0.26, 0.28);
    }
  } catch {
    // Audio cue is strictly optional; ignore browser autoplay restrictions
  }
}
