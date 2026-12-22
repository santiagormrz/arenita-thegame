/**
 * Instrumentos del chiptune (datos puros): forma de onda, envolvente y vibrato. Los sintetiza
 * `Synth` con WebAudio. Volúmenes relativos (el bus de música aplica el volumen de Opciones).
 */
export type Wave = 'pulse50' | 'pulse25' | 'pulse12' | 'triangle' | 'noise';

export interface Instrument {
  wave: Wave;
  /** Volumen pico (0–1). */
  volume: number;
  /** Segundos de subida, de caída hasta el sostén, y de apagado al soltar. */
  attack: number;
  decay: number;
  /** Nivel de sostén (fracción del pico). */
  sustain: number;
  release: number;
  /** Vibrato: profundidad (semitonos), velocidad (Hz) y demora (s). */
  vibrato?: { depth: number; rate: number; delay: number };
  /** Para el ruido: filtro (Hz) y tipo. */
  filter?: { type: BiquadFilterType; freq: number };
  /** Bajada de tono al empezar (semitonos hacia abajo en `time` s) — bombo. */
  drop?: { semitones: number; time: number };
}

export const INSTRUMENTS = {
  /** Melodía principal: pulso 50 % con vibrato que entra tarde. */
  lead: { wave: 'pulse50', volume: 0.16, attack: 0.005, decay: 0.12, sustain: 0.65, release: 0.06, vibrato: { depth: 0.18, rate: 5.5, delay: 0.18 } },
  /** Segunda voz / contracanto: pulso 25 %, más bajo. */
  harmony: { wave: 'pulse25', volume: 0.09, attack: 0.005, decay: 0.08, sustain: 0.55, release: 0.05 },
  /** Arpegios de acompañamiento: pulso fino y corto. */
  arp: { wave: 'pulse12', volume: 0.07, attack: 0.002, decay: 0.09, sustain: 0.25, release: 0.03 },
  /** Bajo: triángulo. */
  bass: { wave: 'triangle', volume: 0.3, attack: 0.004, decay: 0.1, sustain: 0.8, release: 0.04 },
  /** Percusión (ruido filtrado y un triángulo que cae para el bombo). */
  kick: { wave: 'triangle', volume: 0.5, attack: 0.001, decay: 0.12, sustain: 0, release: 0.02, drop: { semitones: 30, time: 0.09 } },
  snare: { wave: 'noise', volume: 0.16, attack: 0.001, decay: 0.12, sustain: 0, release: 0.03, filter: { type: 'bandpass', freq: 2200 } },
  hat: { wave: 'noise', volume: 0.06, attack: 0.001, decay: 0.035, sustain: 0, release: 0.01, filter: { type: 'highpass', freq: 7000 } },
  openHat: { wave: 'noise', volume: 0.06, attack: 0.001, decay: 0.18, sustain: 0, release: 0.04, filter: { type: 'highpass', freq: 6000 } },
} as const satisfies Record<string, Instrument>;

export type InstrumentId = keyof typeof INSTRUMENTS;

/** El instrumento que toca cada golpe de percusión (en una pista de batería). */
export const DRUM_INSTRUMENT = { kick: 'kick', snare: 'snare', hat: 'hat', openHat: 'openHat' } as const satisfies Record<string, InstrumentId>;

/** Nota del bombo (empieza acá y cae). */
export const KICK_MIDI = 52;
