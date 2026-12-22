import { compose, Raster } from '../pixel/Raster';
import { litTone, type Ramp } from '../pixel/shading';
import type { SheetSpec, SpriteFrame } from '../spritesheet';

/** Objetos chicos del evento de Alaska: la pelota, la bolsa-paracaídas y el signo de sorpresa. */
const PALETTE: number[] = [0x000000];
function ramp(...colors: number[]): Ramp {
  const out: number[] = [];
  for (const c of colors) {
    out.push(PALETTE.length);
    PALETTE.push(c);
  }
  return out;
}
const t = (r: Ramp, i: number): number => r[Math.max(0, Math.min(r.length - 1, i))] ?? 0;

const OUTLINE = t(ramp(0x2a1c24), 0);
const RED = ramp(0xffb4a0, 0xf0604a, 0xd03c34, 0xa02a2c, 0x701e26);
const STRIPE = ramp(0xfffbe6, 0xf6e7b8, 0xd8c48c);
const BAG = ramp(0xffffff, 0xf2f2ee, 0xd8dae0, 0xb4b8c4, 0x8e92a2);
const PRINT = ramp(0x8ad48e, 0x5aa86a, 0x3c7a4e);
const MARK = ramp(0xfff6b8, 0xffd84a, 0xdca628, 0xa47818);
const PROPS_PALETTE: readonly number[] = PALETTE;

export const PROP_SIZE = 24;
const C = PROP_SIZE / 2;

const build = (...parts: Raster[]) => compose(PROP_SIZE, PROP_SIZE, parts.map((layer) => ({ layer, outline: true })), OUTLINE);

/** Pelota de goma roja con una franja, girada `turn` cuartos de vuelta. */
function ballFrame(turn: number): Raster {
  const r = new Raster(PROP_SIZE, PROP_SIZE);
  const a = (turn * Math.PI) / 2;
  const R = 5.4;
  r.ellipse(C, C, R, R, (x, y) => {
    const dx = x - C;
    const dy = y - C;
    const u = dx * Math.cos(a) + dy * Math.sin(a);
    const tone = litTone(x, y, C, C, R, R, RED);
    if (Math.abs(u) < 1.1) {
      // La franja toma la luz de la pelota.
      const i = RED.indexOf(tone);
      return t(STRIPE, i <= 1 ? 0 : i >= 3 ? 2 : 1);
    }
    return tone;
  });
  r.set(C - 2, C - 3, t(RED, 0));
  r.set(C - 3, C - 2, t(RED, 0));
  return build(r);
}

/** Bolsa de supermercado inflada como paracaídas; las manijas cuelgan hacia abajo. */
function bagFrame(sway: number): Raster {
  const handles = new Raster(PROP_SIZE, PROP_SIZE);
  handles.segment([C - 6 + sway, 13], [C - 2, 22], 0.7, t(BAG, 3));
  handles.segment([C + 6 + sway, 13], [C + 2, 22], 0.7, t(BAG, 3));
  const r = new Raster(PROP_SIZE, PROP_SIZE);
  const cx = C + sway * 0.5;
  r.ellipse(cx, 8, 9.5, 6.8, (x, y) => {
    // Pliegues verticales del plástico.
    const fold = Math.abs(((x - cx + 20) % 5) - 2.5) < 0.6 && y > 6;
    if (Math.abs(x - cx - 2) < 2.2 && Math.abs(y - 8) < 1.8) return litTone(x, y, cx + 1.5, 7.5, 2.2, 1.8, PRINT);
    const tone = litTone(x, y, cx - 1, 6.5, 9.5, 7.5, BAG, 0.15);
    return fold ? t(BAG, Math.min(4, BAG.indexOf(tone) + 1)) : tone;
  });
  // Borde ondulado de abajo.
  for (let x = Math.round(cx - 9); x <= cx + 9; x += 3) {
    r.set(x, 15, 0);
    r.set(x, 14, t(BAG, 4));
  }
  return build(handles, r);
}

/** Signo de exclamación de la sorpresa. */
function markFrame(): Raster {
  const r = new Raster(PROP_SIZE, PROP_SIZE);
  for (let y = C - 7; y <= C + 2; y++)
    for (let x = C - 1; x <= C + 1; x++) r.set(x, y, t(MARK, x === C - 1 ? 0 : x === C + 1 ? 2 : y > C ? 2 : 1));
  for (let y = C + 4; y <= C + 6; y++)
    for (let x = C - 1; x <= C + 1; x++) r.set(x, y, t(MARK, x === C - 1 && y === C + 4 ? 0 : y === C + 6 || x === C + 1 ? 3 : 1));
  return build(r);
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
