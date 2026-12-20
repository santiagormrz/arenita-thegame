import { compose, Raster } from '../pixel/Raster';
import type { SheetSpec, SpriteFrame } from '../spritesheet';

/** Objetos chicos del evento de Alaska: la pelota, la bolsa-paracaídas y el signo de sorpresa. */
const P = {
  clear: 0,
  outline: 1,
  red: 2,
  redShade: 3,
  stripe: 4,
  bag: 5,
  bagShade: 6,
  bagPrint: 7,
  mark: 8,
  spark: 9,
} as const;

const PROPS_PALETTE: readonly number[] = [
  0x000000, // transparente
  0x2a1c24, // contorno
  0xe0453c, // pelota roja
  0xa82c2e, // pelota sombra
  0xf6e7b8, // franja de la pelota
  0xf2f2ee, // bolsa
  0xc9cbd2, // bolsa sombra
  0x5aa86a, // estampado verde de la bolsa
  0xffd23f, // signo de sorpresa
  0xffffff, // brillo
];

export const PROP_SIZE = 24;
const C = PROP_SIZE / 2;

/** Pelota de goma roja con una franja, girada `turn` cuartos de vuelta. */
function ballFrame(turn: number): Raster {
  const r = new Raster(PROP_SIZE, PROP_SIZE);
  const a = (turn * Math.PI) / 2;
  r.ellipse(C, C, 4.2, 4.2, (x, y) => {
    const dx = x - C;
    const dy = y - C;
    const u = dx * Math.cos(a) + dy * Math.sin(a);
    if (Math.abs(u) < 1) return P.stripe;
    return dy > 1.5 ? P.redShade : P.red;
  });
  r.set(C - 2, C - 2, P.spark);
  return compose(PROP_SIZE, PROP_SIZE, [{ layer: r, outline: true }], P.outline);
}

/** Bolsa de supermercado inflada como paracaídas; las manijas cuelgan hacia abajo. */
function bagFrame(sway: number): Raster {
  const r = new Raster(PROP_SIZE, PROP_SIZE);
  r.ellipse(C + sway * 0.5, 8, 9, 6.5, (x, y) => {
    if (y > 10) return P.bagShade;
    if (Math.abs(x - C - 2 - sway * 0.5) < 2 && Math.abs(y - 8) < 2) return P.bagPrint;
    return P.bag;
  });
  // Borde ondulado de abajo y manijas.
  for (let x = Math.round(C - 8 + sway * 0.5); x <= C + 8 + sway * 0.5; x += 3) r.set(x, 15, P.clear);
  r.segment([C - 6 + sway, 13], [C - 2, 22], 0.6, P.bagShade);
  r.segment([C + 6 + sway, 13], [C + 2, 22], 0.6, P.bagShade);
  return compose(PROP_SIZE, PROP_SIZE, [{ layer: r, outline: true }], P.outline);
}

/** Signo de exclamación de la sorpresa. */
function markFrame(): Raster {
  const r = new Raster(PROP_SIZE, PROP_SIZE);
  r.fill(C - 1, C - 7, C + 1, C + 2, () => true, P.mark);
  r.fill(C - 1, C + 4, C + 1, C + 6, () => true, P.mark);
  return compose(PROP_SIZE, PROP_SIZE, [{ layer: r, outline: true }], P.outline);
}

function buildFrames(): SpriteFrame[] {
  const frames: SpriteFrame[] = [];
  for (let i = 0; i < 4; i++) frames.push({ name: `ball${i}`, raster: ballFrame(i) });
  for (let i = 0; i < 2; i++) frames.push({ name: `bag${i}`, raster: bagFrame(i === 0 ? -1 : 1) });
  frames.push({ name: 'mark', raster: markFrame() });
  return frames;
}

let cached: SheetSpec | null = null;

export function propsSheet(): SheetSpec {
  cached ??= {
    key: 'props',
    frameWidth: PROP_SIZE,
    frameHeight: PROP_SIZE,
    originX: C,
    originY: C,
    palette: PROPS_PALETTE,
    frames: buildFrames(),
    animations: {
      ball: { frames: ['ball0', 'ball1', 'ball2', 'ball3'], timing: { kind: 'speed', base: 8, min: 2 }, loop: true },
      bag: { frames: ['bag0', 'bag1'], timing: { kind: 'fixed', frames: 24 }, loop: true },
      mark: { frames: ['mark'], timing: { kind: 'fixed', frames: 60 }, loop: true },
    },
  };
  return cached;
}
