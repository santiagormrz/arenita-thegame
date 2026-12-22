/**
 * Síntesis con WebAudio (adaptador fino): ondas de pulso (12,5/25/50 %), triángulo y ruido, con
 * envolvente, vibrato y filtro. Dos buses (música y efectos) con su volumen.
 */
import { INSTRUMENTS, KICK_MIDI, type Instrument, type InstrumentId, type Wave } from './instruments';
import { midiToFreq } from './notes';

const PULSE_HARMONICS = 48;
/** Volumen general (con todo al máximo en Opciones). */
const MASTER = { music: 0.55, sfx: 0.9 } as const;
/** Cuánto baja la música en la pausa. */
export const PAUSE_DUCK = 0.35;

export class Synth {
  readonly music: GainNode;
  readonly sfx: GainNode;
  private readonly pulses = new Map<Wave, PeriodicWave>();
  private readonly noise: AudioBuffer;

  constructor(readonly ctx: AudioContext) {
    this.music = ctx.createGain();
    this.sfx = ctx.createGain();
    this.music.connect(ctx.destination);
    this.sfx.connect(ctx.destination);
    for (const [wave, duty] of [['pulse50', 0.5], ['pulse25', 0.25], ['pulse12', 0.125]] as const) this.pulses.set(wave, pulseWave(ctx, duty));
    this.noise = noiseBuffer(ctx);
  }

  /** Volúmenes de 0 a 1 (las opciones); se aplican con una rampa corta para que no haga clic. */
  setVolumes(music: number, sfx: number): void {
    const t = this.ctx.currentTime;
    this.music.gain.setTargetAtTime(music * MASTER.music, t, 0.03);
    this.sfx.gain.setTargetAtTime(sfx * MASTER.sfx, t, 0.03);
  }

  /** Una nota de un instrumento. `midi` null en la percusión de ruido. */
  note(id: InstrumentId, midi: number | null, time: number, duration: number, bus: GainNode = this.music, volume = 1): void {
    const inst: Instrument = INSTRUMENTS[id];
    const freq = midiToFreq(midi ?? KICK_MIDI);
    this.voice(inst.wave, inst, freq, time, duration, bus, volume, inst.drop ? freq / 2 ** (inst.drop.semitones / 12) : null, inst.drop?.time ?? 0);
  }

  /** Un tono de efecto: rampa de `from` a `to` Hz (en el ruido, del filtro). */
  tone(wave: Wave, from: number, to: number | undefined, time: number, duration: number, volume: number): void {
    const env: Instrument = { wave, volume, attack: 0.003, decay: duration * 0.6, sustain: 0.6, release: Math.min(0.05, duration * 0.4) };
    if (wave === 'noise') env.filter = { type: 'bandpass', freq: from };
    this.voice(wave, env, from, time, duration, this.sfx, 1, to ?? null, duration);
  }

  private voice(wave: Wave, inst: Instrument, freq: number, time: number, duration: number, bus: GainNode, volume: number, slideTo: number | null, slideTime: number): void {
    const ctx = this.ctx;
    const gain = ctx.createGain();
    const peak = inst.volume * volume;
    const end = time + Math.max(duration, inst.attack + 0.01);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(peak, time + inst.attack);
    gain.gain.setTargetAtTime(peak * inst.sustain, time + inst.attack, Math.max(0.005, inst.decay / 3));
    gain.gain.setTargetAtTime(0, end, Math.max(0.005, inst.release / 3));
    const stopAt = end + inst.release * 2 + 0.02;

    let source: AudioScheduledSourceNode;
    if (wave === 'noise') {
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = inst.filter?.type ?? 'bandpass';
      filter.frequency.setValueAtTime(inst.filter?.freq ?? freq, time);
      if (slideTo !== null) filter.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), time + slideTime);
      filter.Q.value = 0.9;
      src.connect(filter).connect(gain);
      source = src;
    } else {
      const osc = ctx.createOscillator();
      const pulse = this.pulses.get(wave);
      if (pulse) osc.setPeriodicWave(pulse);
      else osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), time + Math.max(0.01, slideTime));
      if (inst.vibrato && duration > inst.vibrato.delay) {
        const lfo = ctx.createOscillator();
        const depth = ctx.createGain();
        lfo.frequency.value = inst.vibrato.rate;
        depth.gain.setValueAtTime(0, time);
        depth.gain.linearRampToValueAtTime(freq * (2 ** (inst.vibrato.depth / 12) - 1), time + inst.vibrato.delay + 0.08);
        lfo.connect(depth).connect(osc.frequency);
        lfo.start(time + inst.vibrato.delay);
        lfo.stop(stopAt);
      }
      osc.connect(gain);
      source = osc;
    }
    gain.connect(bus);
    source.start(time);
    source.stop(stopAt);
  }
}

/** Onda de pulso con un ancho dado (serie de Fourier). */
function pulseWave(ctx: AudioContext, duty: number): PeriodicWave {
  const real = new Float32Array(PULSE_HARMONICS);
  const imag = new Float32Array(PULSE_HARMONICS);
  for (let n = 1; n < PULSE_HARMONICS; n++) real[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
  return ctx.createPeriodicWave(real, imag);
}

/** Un segundo de ruido blanco determinista (siempre suena igual). */
function noiseBuffer(ctx: AudioContext): AudioBuffer {
  const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let seed = 12345;
  for (let i = 0; i < data.length; i++) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    data[i] = (seed / 0x7fffffff) * 2 - 1;
  }
  return buf;
}
