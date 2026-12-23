/**
 * Efectos de sonido como datos (puros): cada uno es una lista de tramos con forma de onda,
 * frecuencia inicial y final, momento, duración y volumen. Los toca `Sfx` con el `Synth`.
 */
import type { Wave } from './instruments';

export interface SfxSegment {
  wave: Wave;
  /** Hz al empezar y al terminar (rampa exponencial). Para el ruido, frecuencia del filtro. */
  from: number;
  to?: number;
  /** Segundos desde el comienzo del efecto. */
  at: number;
  dur: number;
  volume: number;
}

const tone = (wave: Wave, notes: readonly number[], step: number, volume: number, at = 0): SfxSegment[] =>
  notes.map((f, i) => ({ wave, from: f, at: at + i * step, dur: step, volume }));

export const SFX = {
  croqueta: tone('pulse25', [1318, 1976], 0.045, 0.14),
  jump: [{ wave: 'pulse25', from: 330, to: 740, at: 0, dur: 0.12, volume: 0.1 }],
  monitor: [...tone('pulse50', [392, 523, 659, 784], 0.04, 0.12), { wave: 'noise', from: 1800, at: 0, dur: 0.08, volume: 0.12 }],
  spring: [{ wave: 'pulse12', from: 220, to: 1320, at: 0, dur: 0.18, volume: 0.13 }],
  /** El tazón (GDD §5.1): crocante, tres mordiscos de ruido sobre golpecitos graves. */
  crunch: [0, 0.085, 0.17].flatMap((at, i): SfxSegment[] => [
    { wave: 'noise', from: 2000 + i * 500, at, dur: 0.06, volume: 0.32 },
    { wave: 'triangle', from: 180 - i * 20, to: 90, at, dur: 0.05, volume: 0.25 },
  ]),
  hurt: [{ wave: 'pulse50', from: 560, to: 140, at: 0, dur: 0.22, volume: 0.13 }, { wave: 'noise', from: 900, at: 0, dur: 0.12, volume: 0.1 }],
  death: [...tone('pulse50', [523, 440, 349, 262, 196, 131], 0.08, 0.13)],
  lifeUp: tone('pulse50', [523, 659, 784, 1047, 784, 1047, 1319], 0.07, 0.12),
  shieldLost: [{ wave: 'pulse25', from: 1200, to: 300, at: 0, dur: 0.18, volume: 0.12 }],
  pop: [{ wave: 'noise', from: 1400, at: 0, dur: 0.09, volume: 0.2 }, { wave: 'pulse50', from: 196, to: 784, at: 0.02, dur: 0.1, volume: 0.1 }],
  splash: [{ wave: 'noise', from: 900, at: 0, dur: 0.22, volume: 0.16 }, { wave: 'noise', from: 2600, at: 0.05, dur: 0.15, volume: 0.08 }],
  bark: [{ wave: 'pulse50', from: 330, to: 220, at: 0, dur: 0.07, volume: 0.15 }, { wave: 'pulse50', from: 360, to: 240, at: 0.12, dur: 0.07, volume: 0.15 }],
  /** La pelota de Alaska: un "boing" de goma corto. */
  ballBounce: [{ wave: 'triangle', from: 520, to: 260, at: 0, dur: 0.08, volume: 0.28 }],
  ballToss: [{ wave: 'pulse25', from: 300, to: 900, at: 0, dur: 0.09, volume: 0.09 }],
  /** Sorpresa de Alaska ("¡!"): dos notas que suben rápido. */
  surprise: [{ wave: 'pulse50', from: 660, to: 990, at: 0, dur: 0.07, volume: 0.13 }, { wave: 'pulse50', from: 990, to: 1480, at: 0.09, dur: 0.1, volume: 0.13 }],
  harpoon: [{ wave: 'noise', from: 3000, at: 0, dur: 0.1, volume: 0.14 }, { wave: 'pulse12', from: 880, to: 220, at: 0, dur: 0.16, volume: 0.1 }],
  harpoonStuck: [{ wave: 'triangle', from: 140, to: 70, at: 0, dur: 0.1, volume: 0.35 }, { wave: 'noise', from: 600, at: 0, dur: 0.06, volume: 0.14 }],
  bossHit: [{ wave: 'pulse50', from: 220, to: 110, at: 0, dur: 0.14, volume: 0.15 }, { wave: 'noise', from: 1200, at: 0, dur: 0.14, volume: 0.18 }],
  blast: [{ wave: 'noise', from: 500, at: 0, dur: 0.28, volume: 0.24 }, { wave: 'triangle', from: 110, to: 40, at: 0, dur: 0.22, volume: 0.3 }],
  escape: [{ wave: 'pulse12', from: 440, to: 1760, at: 0, dur: 0.5, volume: 0.08 }],
  serve: tone('triangle', [392, 523], 0.07, 0.2),
  tick: [{ wave: 'pulse25', from: 1568, at: 0, dur: 0.03, volume: 0.07 }],
  tallyDone: tone('pulse50', [784, 1047, 1319, 1568], 0.06, 0.11),
  /** Un tablón del puente que se suelta: crujido de madera y un golpe seco. */
  creak: [
    { wave: 'pulse12', from: 160, to: 120, at: 0, dur: 0.12, volume: 0.1 },
    { wave: 'noise', from: 700, at: 0.04, dur: 0.08, volume: 0.14 },
  ],
  /** Chirrido de la chicharra que marea: trino agudo que tiembla y baja. */
  daze: [0, 0.05, 0.1, 0.15].map((at, i): SfxSegment => ({ wave: 'pulse12', from: 2600 - i * 300, to: 2200 - i * 300, at, dur: 0.045, volume: 0.07 })),
  /** Bocina de auto (dos tonos desafinados) y su motor pasando. */
  horn: [
    { wave: 'pulse50', from: 392, at: 0, dur: 0.28, volume: 0.09 },
    { wave: 'pulse25', from: 466, at: 0, dur: 0.28, volume: 0.07 },
  ],
  /** Chorro de una filtración: ruido que se abre. */
  gush: [{ wave: 'noise', from: 500, to: 1600, at: 0, dur: 0.45, volume: 0.1 }],
  /** Entrar a un tubo: "fiuuu" que sube. */
  tube: [{ wave: 'pulse12', from: 300, to: 1400, at: 0, dur: 0.22, volume: 0.1 }, { wave: 'noise', from: 3000, at: 0, dur: 0.2, volume: 0.05 }],
  /** Baldosa floja: "plof" de agua sucia. */
  puddle: [{ wave: 'noise', from: 1400, to: 400, at: 0, dur: 0.14, volume: 0.14 }, { wave: 'triangle', from: 260, to: 120, at: 0, dur: 0.08, volume: 0.15 }],
  /** Toldo: "boing" de lona, más grave que el resorte. */
  awning: [{ wave: 'triangle', from: 160, to: 520, at: 0, dur: 0.16, volume: 0.2 }, { wave: 'pulse25', from: 200, to: 600, at: 0.02, dur: 0.12, volume: 0.06 }],
  /** Cable: chirrido metálico de la roldana. */
  swing: [{ wave: 'pulse25', from: 900, to: 1300, at: 0, dur: 0.08, volume: 0.05 }, { wave: 'pulse25', from: 1300, to: 900, at: 0.1, dur: 0.08, volume: 0.05 }],
  sand: [{ wave: 'noise', from: 900, to: 300, at: 0, dur: 0.18, volume: 0.08 }],
  thud: [{ wave: 'noise', from: 400, to: 120, at: 0, dur: 0.12, volume: 0.1 }, { wave: 'triangle', from: 120, to: 60, at: 0, dur: 0.1, volume: 0.12 }],
  woof: [{ wave: 'pulse25', from: 260, to: 150, at: 0, dur: 0.09, volume: 0.14 }, { wave: 'noise', from: 600, to: 300, at: 0, dur: 0.09, volume: 0.06 }, { wave: 'pulse25', from: 280, to: 160, at: 0.14, dur: 0.09, volume: 0.14 }],
  zipline: [{ wave: 'pulse12', from: 1800, to: 900, at: 0, dur: 0.25, volume: 0.05 }, { wave: 'noise', from: 3000, to: 2000, at: 0, dur: 0.3, volume: 0.06 }],
  menuMove: [{ wave: 'pulse25', from: 880, at: 0, dur: 0.035, volume: 0.08 }],
  menuSelect: tone('pulse50', [660, 990], 0.05, 0.1),
} as const satisfies Record<string, readonly SfxSegment[]>;

export type SfxName = keyof typeof SFX;

/** Largo de un efecto (s). */
export function sfxDuration(name: SfxName): number {
  return Math.max(...SFX[name].map((s) => s.at + s.dur));
}
