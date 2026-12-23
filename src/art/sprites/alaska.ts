import type { AnimationDef, SheetSpec, SpriteFrame } from '../spritesheet';
import { ALASKA_REFERENCE } from './data/referenceFrames';
import { ReferenceSprites, type PlaceOptions } from './reference';

/**
 * Alaska: perra negra de pelo largo. Cuadros de la hoja de referencia
 * (docs/referencias/personajes.webp), ubicados sobre el cuerpo físico. Mira a la derecha.
 */

export const ALASKA_LAYOUT = { frameWidth: 80, frameHeight: 64, originX: 40, originY: 37, ground: 52 } as const;

const BALL_FRAMES = 8;
/** La bolita llega hasta el piso (`ground`), igual que las patas. */
const BALL_RADIUS = ALASKA_LAYOUT.ground - ALASKA_LAYOUT.originY;

const FRAMES: readonly (readonly [string, string, PlaceOptions?])[] = [
  ['stand', 'idle0'],
  ['stand1', 'idle1'],
  ['stand2', 'idle2'],
  ['stand3', 'idle3'],
  ['run0', 'run0'],
  ['run1', 'run1'],
  ['run2', 'run2'],
  ['run3', 'run3'],
  ['takeoff', 'jumpTakeoff'],
  ['jumpUp', 'jumpUp', { air: true }],
  ['jumpFall', 'jumpFall', { air: true }],
  ['land', 'land'],
  ['bark', 'bark'],
  ['playBow', 'playBall'],
  ['sit', 'sitBark'],
  ['surprise', 'surprised'],
  ['hurt', 'surprised', { air: true }],
  // Colgando de la bolsa (la bolsa la dibuja la escena, arriba).
  ['hang', 'jumpUp', { air: true }],
];

function buildFrames(sprites: ReferenceSprites): SpriteFrame[] {
  const out: SpriteFrame[] = FRAMES.map(([name, src, opts]) => ({
    name,
    raster: sprites.place(src, opts),
    head: sprites.head(src, opts),
  }));
  for (let i = 0; i < BALL_FRAMES; i++) {
    out.push({ name: `ball${i}`, raster: sprites.ball('run1', (-i * 2 * Math.PI) / BALL_FRAMES, BALL_RADIUS) });
  }
  return out;
}

const still = (frame: string): AnimationDef => ({ frames: [frame], timing: { kind: 'fixed', frames: 60 }, loop: true });
const RUN = ['run0', 'run1', 'run2', 'run3'];
const BALL = Array.from({ length: BALL_FRAMES }, (_, i) => `ball${i}`);

export const ALASKA_ANIMATIONS: Readonly<Record<string, AnimationDef>> = {
  idle: { frames: ['stand', 'stand1', 'stand2', 'stand3'], timing: { kind: 'fixed', frames: 28 }, loop: true },
  lookUp: still('surprise'),
  crouch: still('playBow'),
  walk: { frames: RUN, timing: { kind: 'speed', base: 12, min: 4 }, loop: true },
  run: { frames: RUN, timing: { kind: 'speed', base: 10, min: 3 }, loop: true },
  sprint: { frames: RUN, timing: { kind: 'speed', base: 9, min: 2 }, loop: true },
  jumpUp: still('jumpUp'),
  jumpApex: still('jumpFall'),
  jumpFall: still('jumpFall'),
  hang: still('hang'),
  ride: still('sit'),
  ball: { frames: BALL, timing: { kind: 'speed', base: 4, min: 1 }, loop: true },
  spindash: { frames: ['playBow', 'takeoff'], timing: { kind: 'fixed', frames: 3 }, loop: true },
  skid: still('land'),
  push: { frames: ['takeoff', 'playBow'], timing: { kind: 'fixed', frames: 14 }, loop: true },
  balance: { frames: ['stand', 'surprise'], timing: { kind: 'fixed', frames: 12 }, loop: true },
  hurt: still('hurt'),
  // Alaska nunca muere: la animación existe para que el animador sea el mismo.
  death: still('hurt'),
  celebrate: { frames: ['sit', 'bark'], timing: { kind: 'fixed', frames: 14 }, loop: true },
  lie: still('playBow'),
  yawn: { frames: ['playBow', 'bark', 'playBow'], timing: { kind: 'fixed', frames: 30 }, durations: [20, 60, 30], loop: false },
  sleep: { frames: ['playBow', 'playBow'], timing: { kind: 'fixed', frames: 50 }, loop: true },
  /** Alaska no come del tazón de Arenita: se sienta al lado. */
  eat: still('sit'),
  bark: { frames: ['bark', 'stand'], timing: { kind: 'fixed', frames: 6 }, loop: true },
  surprise: still('surprise'),
  parachute: { frames: ['hang'], timing: { kind: 'fixed', frames: 24 }, loop: true },
};

let cached: SheetSpec | null = null;

/** Hoja de sprites de Alaska (se arma una sola vez). */
export function alaskaSheet(): SheetSpec {
  if (!cached) {
    const sprites = new ReferenceSprites(ALASKA_REFERENCE, ALASKA_LAYOUT, 'idle0');
    cached = {
      key: 'alaska',
      ...ALASKA_LAYOUT,
      palette: ALASKA_REFERENCE.palette,
      frames: buildFrames(sprites),
      animations: ALASKA_ANIMATIONS,
    };
  }
  return cached;
}
