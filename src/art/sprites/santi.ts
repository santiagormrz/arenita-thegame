import type { Point } from '../pixel/Raster';
import type { AnimationDef, SheetSpec, SpriteFrame } from '../spritesheet';
import { SANTI_REFERENCE } from './data/referenceFrames';
import { frontmost, ReferenceSprites } from './reference';

/**
 * Santi, que espera a las chicas al final de cada acto. Cuadros de la hoja de referencia
 * (docs/referencias/personajes.webp). El origen es el piso, entre los pies; mira a la derecha
 * (la escena lo da vuelta para que mire hacia donde llegan).
 */

export const SANTI_LAYOUT = { frameWidth: 56, frameHeight: 76, originX: 28, originY: 74, ground: 74 } as const;

/** Servir: de pie con el tazón en la mano y agachado para dejarlo en el piso. */
const SERVE_SOURCES = ['idle', 'jump'] as const;

function build(): { frames: SpriteFrame[]; hands: Point[] } {
  const sprites = new ReferenceSprites(SANTI_REFERENCE, SANTI_LAYOUT, 'idle');
  const frames: SpriteFrame[] = [
    { name: 'idle0', raster: sprites.place('idle') },
    { name: 'wave0', raster: sprites.place('wave') },
    { name: 'run0', raster: sprites.place('run') },
  ];
  const hands: Point[] = [];
  for (const [i, src] of SERVE_SOURCES.entries()) {
    const raster = sprites.place(src);
    frames.push({ name: `serve${i}`, raster });
    // La mano de adelante: lo más adelantado entre el pecho y la cintura.
    const top = SANTI_LAYOUT.ground - 48;
    hands.push(frontmost(raster, top, top + 22));
  }
  return { frames, hands };
}

const built = build();

/** Dónde está la mano de adelante en cada cuadro de servir (px del cuadro), para llevar el tazón. */
export const SANTI_SERVE_HAND: readonly Point[] = built.hands;

export const SANTI_ANIMATIONS: Readonly<Record<string, AnimationDef>> = {
  idle: { frames: ['idle0'], timing: { kind: 'fixed', frames: 60 }, loop: true },
  wave: { frames: ['wave0', 'idle0'], timing: { kind: 'fixed', frames: 14 }, loop: true },
  serve: { frames: ['serve0', 'serve1'], timing: { kind: 'fixed', frames: 35 }, loop: false },
  pet: { frames: ['serve1', 'wave0'], timing: { kind: 'fixed', frames: 16 }, loop: true },
};

let cached: SheetSpec | null = null;

export function santiSheet(): SheetSpec {
  cached ??= {
    key: 'santi',
    ...SANTI_LAYOUT,
    palette: SANTI_REFERENCE.palette,
    frames: built.frames,
    animations: SANTI_ANIMATIONS,
  };
  return cached;
}
