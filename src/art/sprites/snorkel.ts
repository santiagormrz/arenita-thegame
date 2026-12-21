import { compose, type Point } from '../pixel/Raster';
import { ScaledRaster } from '../pixel/ScaledRaster';
import type { SheetSpec } from '../spritesheet';
/** El snorkel se dibuja a 2× (se muestra a escala 0,5) para que el tubo y la correa queden finos. */
const CHARACTER_DENSITY = 2;

/**
 * Antiparras y snorkel que se ponen Arenita y Alaska bajo el agua (no hay oxígeno que
 * contar: respiran por el tubo). Se dibuja encima de la cabeza; el origen es el centro de
 * la cabeza del cuadro, mirando a la derecha.
 */
const SIZE = 28;
const C = SIZE / 2;

const S = { clear: 0, outline: 1, lens: 2, lensLight: 3, frame: 4, strap: 5, tube: 6, tubeTip: 7 } as const;

const SNORKEL_PALETTE: readonly number[] = [0x000000, 0x22171c, 0x8fd3ff, 0xe8f8ff, 0xffd23f, 0x2b6fb0, 0xff7a3d, 0xffd23f];

export interface SnorkelFit {
  /** Centro de la antiparra respecto del centro de la cabeza (unidades del mundo). */
  lens: Point;
  /** Donde nace el tubo (detrás de la cabeza). */
  tube: Point;
}

function drawSnorkel(fit: SnorkelFit): ScaledRaster {
  const strap = new ScaledRaster(SIZE, SIZE, CHARACTER_DENSITY);
  const [lx, ly] = [C + fit.lens[0], C + fit.lens[1]];
  const [tx, ty] = [C + fit.tube[0], C + fit.tube[1]];
  strap.segment([lx, ly], [tx + 1, ly + 0.5], 0.7, S.strap);
  const tube = new ScaledRaster(SIZE, SIZE, CHARACTER_DENSITY);
  tube.segment([tx, ty], [tx, ty - 9], 1.1, S.tube);
  tube.segment([tx, ty - 9], [tx + 1.5, ty - 11], 1.1, S.tubeTip);
  const lens = new ScaledRaster(SIZE, SIZE, CHARACTER_DENSITY);
  lens.ellipse(lx, ly, 3.4, 2.5, S.frame);
  lens.ellipse(lx + 0.2, ly, 2.5, 1.7, S.lens);
  lens.ellipse(lx - 0.8, ly - 0.6, 0.7, 0.5, S.lensLight);
  return compose(
    SIZE,
    SIZE,
    [
      { layer: tube, outline: true },
      { layer: strap, outline: false },
      { layer: lens, outline: true },
    ],
    S.outline,
  ) as ScaledRaster;
}

/** Cómo calza en cada personaje. */
export const SNORKEL_FITS: Readonly<Record<'cat' | 'dog', SnorkelFit>> = {
  cat: { lens: [1.5, -0.5], tube: [-3.5, 1] },
  dog: { lens: [1.5, -1], tube: [-3, 1] },
};

let cached: SheetSpec | null = null;

export function snorkelSheet(): SheetSpec {
  cached ??= {
    key: 'snorkel',
    frameWidth: SIZE * CHARACTER_DENSITY,
    frameHeight: SIZE * CHARACTER_DENSITY,
    originX: C * CHARACTER_DENSITY,
    originY: C * CHARACTER_DENSITY,
    density: CHARACTER_DENSITY,
    palette: SNORKEL_PALETTE,
    frames: [
      { name: 'cat', raster: drawSnorkel(SNORKEL_FITS.cat) },
      { name: 'dog', raster: drawSnorkel(SNORKEL_FITS.dog) },
    ],
    animations: {
      cat: { frames: ['cat'], timing: { kind: 'fixed', frames: 60 }, loop: true },
      dog: { frames: ['dog'], timing: { kind: 'fixed', frames: 60 }, loop: true },
    },
  };
  return cached;
}
