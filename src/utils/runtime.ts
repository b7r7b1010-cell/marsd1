/**
 * Central Timer Registry — guarantees stopAllActiveTimers() cancels every active
 * quiz/speed/duel/panic interval upon navigation or idle privacy reset.
 */
const activeCleanups = new Set<() => void>();

export function registerActiveTimer(cleanup: () => void): () => void {
  activeCleanups.add(cleanup);
  return () => {
    activeCleanups.delete(cleanup);
  };
}

export function stopAllActiveTimers(): void {
  for (const cleanup of Array.from(activeCleanups)) {
    try {
      cleanup();
    } catch {
      // ignore cleanup error
    }
    activeCleanups.delete(cleanup);
  }
}

/**
 * Web Audio synthesized SFX (correct, wrong, tick, celebration) — no external audio files.
 */
let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    audioCtx = new AudioCtor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playSfx(kind: 'correct' | 'wrong' | 'tick' | 'win', muted: boolean) {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const playTone = (freq: number, start: number, duration: number, type: OscillatorType = 'sine', vol = 0.08) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + start);
    gain.gain.setValueAtTime(vol, now + start);
    gain.gain.exponentialRampToValueAtTime(0.001, now + start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + start);
    osc.stop(now + start + duration);
  };

  if (kind === 'correct') {
    playTone(523.25, 0, 0.12, 'triangle', 0.1);
    playTone(659.25, 0.08, 0.16, 'triangle', 0.1);
  } else if (kind === 'wrong') {
    playTone(220, 0, 0.18, 'sawtooth', 0.06);
    playTone(174.61, 0.1, 0.22, 'sawtooth', 0.05);
  } else if (kind === 'tick') {
    playTone(880, 0, 0.04, 'sine', 0.03);
  } else if (kind === 'win') {
    playTone(523.25, 0, 0.14, 'triangle', 0.09);
    playTone(659.25, 0.12, 0.14, 'triangle', 0.09);
    playTone(783.99, 0.24, 0.18, 'triangle', 0.09);
    playTone(1046.5, 0.36, 0.32, 'triangle', 0.1);
  }
}

/**
 * Arabic Web Speech API read-aloud helper (optional accessibility feature).
 */
export function speakArabic(text: string): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  window.speechSynthesis.cancel();
  const clean = text.replace(/\$/g, ' ').replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1 على $2');
  const utter = new SpeechSynthesisUtterance(clean);
  utter.lang = 'ar-SA';
  utter.rate = 0.95;
  window.speechSynthesis.speak(utter);
  return true;
}

export function stopSpeech() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
