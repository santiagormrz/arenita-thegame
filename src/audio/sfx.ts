/**
 * Efectos de sonido PROVISORIOS sintetizados con WebAudio (el motor de audio de verdad llega
 * en la Fase 10). Un tono o ráfaga de ruido corta por evento, a volumen bajo.
 */
export type SfxName = 'croqueta' | 'monitor' | 'spring' | 'crunch' | 'hurt' | 'death' | 'lifeUp' | 'shieldLost' | 'pop';

const VOLUME = 0.12;

interface Tone {
  /** Frecuencias (Hz) de cada nota, una tras otra. */
  notes: readonly number[];
  /** Duración de cada nota (s). */
  step: number;
  wave: OscillatorType;
}

const TONES: Readonly<Partial<Record<SfxName, Tone>>> = {
  croqueta: { notes: [1318, 1760], step: 0.05, wave: 'square' },
  monitor: { notes: [392, 523, 659], step: 0.05, wave: 'square' },
  spring: { notes: [262, 392, 523, 784], step: 0.03, wave: 'triangle' },
  hurt: { notes: [440, 330, 220], step: 0.06, wave: 'sawtooth' },
  death: { notes: [523, 392, 294, 196, 131], step: 0.09, wave: 'square' },
  lifeUp: { notes: [523, 659, 784, 1047, 784, 1047], step: 0.08, wave: 'square' },
  shieldLost: { notes: [880, 440], step: 0.05, wave: 'triangle' },
  /** Enemigo reventado. */
  pop: { notes: [196, 392, 784], step: 0.035, wave: 'square' },
};

export class Sfx {
  private noise: AudioBuffer | null = null;

  /** `volume`: multiplicador de 0 a 1 (la opción de volumen de efectos), leído en cada sonido. */
  constructor(
    private readonly ctx: AudioContext | null,
    private readonly volume: () => number = () => 1,
  ) {}

  play(name: SfxName): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || this.volume() <= 0) return;
    if (name === 'crunch') {
      this.crunch(ctx);
      return;
    }
    const t = TONES[name];
    if (!t) return;
    const start = ctx.currentTime;
    t.notes.forEach((f, i) => this.beep(ctx, f, start + i * t.step, t.step, t.wave));
  }

  private beep(ctx: AudioContext, freq: number, at: number, dur: number, wave: OscillatorType): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(Math.max(0.0001, VOLUME * this.volume()), at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + dur);
  }

  /** "Crunch": tres ráfagas cortas de ruido filtrado, como masticar croquetas. */
  private crunch(ctx: AudioContext): void {
    this.noise ??= this.makeNoise(ctx);
    for (let i = 0; i < 3; i++) {
      const at = ctx.currentTime + i * 0.09;
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1800 + i * 500;
      filter.Q.value = 1.2;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(Math.max(0.0001, VOLUME * 2.5 * this.volume()), at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.06);
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start(at);
      src.stop(at + 0.07);
    }
  }

  private makeNoise(ctx: AudioContext): AudioBuffer {
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.1), ctx.sampleRate);
    const data = buf.getChannelData(0);
    // Ruido determinista (LCG): el mismo crunch siempre.
    let seed = 12345;
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      data[i] = (seed / 0x7fffffff) * 2 - 1;
    }
    return buf;
  }
}
