import type { AnimationDef, SheetSpec, SpriteFrame } from '../spritesheet';
import { ARENITA_REFERENCE } from './data/referenceFrames';
import { ReferenceSprites, type PlaceOptions } from './reference';

/**
 * Arenita: gata calicó diluida. Los cuadros salen de la hoja de referencia
 * (docs/referencias/personajes.webp); acá solo se ubican sobre el cuerpo físico y se arman
 * las animaciones que pide el animador. Mira a la derecha.
 */

/**
 * Arenita se dibuja más chica que la referencia: es una gata al lado de una perra grande y de
 * Santi. Al 75 % mide unos 30 px de alto, lo mismo que su cuerpo físico.
 */
export const ARENITA_SCALE = 0.75;

export const ARENITA_LAYOUT = { frameWidth: 72, frameHeight: 56, originX: 36, originY: 30, ground: 45 } as const;

const BALL_FRAMES = 8;
/** La bolita llega hasta el piso (`ground`), igual que las patas. */
const BALL_RADIUS = ARENITA_LAYOUT.ground - ARENITA_LAYOUT.originY;

/** Cuadro del juego ← cuadro de la referencia (y cómo se ubica). */
const FRAMES: readonly (readonly [string, string, PlaceOptions?])[] = [
  ['stand', 'idle0'],
  ['stand1', 'idle1'],
  ['sit0', 'sit0'],
  ['sit1', 'sit1'],
  ['run0', 'run0'],
  ['run1', 'run1'],
  ['run2', 'run2'],
  ['run3', 'run3'],
  ['takeoff', 'jumpCrouch'],
  ['jumpUp', 'jumpUp', { air: true }],
  ['jumpFall', 'jumpFall', { air: true }],
  ['land', 'land'],
  ['skid', 'lookAround'],
  ['sneak', 'sneak'],
  ['crouch0', 'charge0'],
  ['crouch1', 'charge1'],
  ['hurt', 'land', { air: true }],
  ['death', 'jumpUp', { air: true, flipY: true }],
];

function buildFrames(sprites: ReferenceSprites): SpriteFrame[] {
  const out: SpriteFrame[] = FRAMES.map(([name, src, opts]) => ({
    name,
    raster: sprites.place(src, opts),
    head: sprites.head(src, opts),
  }));
  for (let i = 0; i < BALL_FRAMES; i++) {
    out.push({ name: `ball${i}`, raster: sprites.ball('sneak', (-i * 2 * Math.PI) / BALL_FRAMES, BALL_RADIUS) });
  }
  return out;
}

const still = (frame: string): AnimationDef => ({ frames: [frame], timing: { kind: 'fixed', frames: 60 }, loop: true });
const RUN = ['run0', 'run1', 'run2', 'run3'];
const BALL = Array.from({ length: BALL_FRAMES }, (_, i) => `ball${i}`);

export const ARENITA_ANIMATIONS: Readonly<Record<string, AnimationDef>> = {
  idle: { frames: ['stand', 'stand1'], timing: { kind: 'fixed', frames: 90 }, durations: [150, 40], loop: true },
  lookUp: still('sit1'),
  crouch: still('crouch0'),
  walk: { frames: RUN, timing: { kind: 'speed', base: 12, min: 4 }, loop: true },
  run: { frames: RUN, timing: { kind: 'speed', base: 10, min: 3 }, loop: true },
  sprint: { frames: RUN, timing: { kind: 'speed', base: 9, min: 2 }, loop: true },
  jumpUp: still('jumpUp'),
  jumpApex: still('jumpFall'),
  jumpFall: still('jumpFall'),
  hang: still('jumpUp'),
  ride: still('sit0'),
  ball: { frames: BALL, timing: { kind: 'speed', base: 4, min: 1 }, loop: true },
  spindash: { frames: ['crouch0', 'crouch1'], timing: { kind: 'fixed', frames: 3 }, loop: true },
  skid: still('skid'),
  push: { frames: ['sneak', 'takeoff'], timing: { kind: 'fixed', frames: 14 }, loop: true },
  balance: { frames: ['takeoff', 'land'], timing: { kind: 'fixed', frames: 12 }, loop: true },
  hurt: still('hurt'),
  death: still('death'),
  celebrate: { frames: ['sit0', 'sit1'], timing: { kind: 'fixed', frames: 14 }, loop: true },
  lie: still('crouch1'),
  yawn: { frames: ['crouch1', 'sit0', 'crouch1'], timing: { kind: 'fixed', frames: 30 }, durations: [20, 70, 30], loop: false },
  sleep: { frames: ['crouch1', 'crouch0'], timing: { kind: 'fixed', frames: 45 }, loop: true },
  eat: { frames: ['crouch0', 'crouch1'], timing: { kind: 'fixed', frames: 10 }, loop: true },
};

let cached: SheetSpec | null = null;

/** Hoja de sprites de Arenita (se arma una sola vez). */
export function arenitaSheet(): SheetSpec {
  if (!cached) {
    const sprites = new ReferenceSprites(ARENITA_REFERENCE, ARENITA_LAYOUT, 'idle0', ARENITA_SCALE);
    cached = {
      key: 'arenita',
      ...ARENITA_LAYOUT,
      palette: ARENITA_REFERENCE.palette,
      frames: buildFrames(sprites),
      animations: ARENITA_ANIMATIONS,
    };
  }
  return cached;
}
