import type { StorageManager } from './StorageManager';

export type SoundName = 'click' | 'open' | 'close' | 'minimize' | 'notify' | 'startup';

interface Tone {
  freq: number;
  at: number;
  duration: number;
  type?: OscillatorType;
  gain?: number;
}

/** Sons sintetizados na hora: nenhum arquivo de áudio é baixado. */
const SOUNDS: Record<SoundName, Tone[]> = {
  click: [{ freq: 880, at: 0, duration: 0.04, type: 'square', gain: 0.35 }],
  open: [
    { freq: 523, at: 0, duration: 0.07, type: 'triangle' },
    { freq: 784, at: 0.06, duration: 0.09, type: 'triangle' },
  ],
  close: [
    { freq: 659, at: 0, duration: 0.07, type: 'triangle' },
    { freq: 392, at: 0.06, duration: 0.1, type: 'triangle' },
  ],
  minimize: [{ freq: 440, at: 0, duration: 0.08, type: 'triangle', gain: 0.6 }],
  notify: [
    { freq: 988, at: 0, duration: 0.09, type: 'sine' },
    { freq: 1319, at: 0.09, duration: 0.18, type: 'sine' },
  ],
  startup: [
    { freq: 523, at: 0, duration: 0.18, type: 'triangle' },
    { freq: 659, at: 0.16, duration: 0.18, type: 'triangle' },
    { freq: 784, at: 0.32, duration: 0.18, type: 'triangle' },
    { freq: 1047, at: 0.48, duration: 0.4, type: 'triangle' },
  ],
};

/** Ganho máximo, para os sons nunca ficarem agressivos. */
const MASTER_GAIN = 0.22;

type AudioContextCtor = typeof AudioContext;

export class AudioManager {
  private context: AudioContext | null = null;

  constructor(private readonly storage: StorageManager) {}

  play(name: SoundName): void {
    const { volume, muted } = this.storage.getSettings();
    if (muted || volume <= 0) return;
    const context = this.getContext();
    if (!context) return;
    if (context.state === 'suspended') void context.resume().catch(() => undefined);
    if (context.state === 'closed') return;

    const now = context.currentTime;
    for (const tone of SOUNDS[name]) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const peak = MASTER_GAIN * volume * (tone.gain ?? 1);
      const start = now + tone.at;
      oscillator.type = tone.type ?? 'sine';
      oscillator.frequency.setValueAtTime(tone.freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.duration);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + tone.duration + 0.02);
    }
  }

  private getContext(): AudioContext | null {
    if (this.context) return this.context;
    const Ctor: AudioContextCtor | undefined =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      this.context = new Ctor();
    } catch {
      return null;
    }
    return this.context;
  }
}
