import { compose, Raster, type Point } from '../pixel/Raster';

/**
 * "Títere" de gata dibujado por código, fiel a la referencia de Arenita: calicó diluida de
 * proporciones reales (cuerpo robusto, patas largas con medias blancas, babero blanco, cola
 * anillada). Cada parte es una forma parametrizada que se rasteriza y contornea; cada cuadro
 * de animación es una pose. Coordenadas en píxeles del cuadro, mirando a la derecha.
 */

/** Índices de la paleta de Arenita. */
export const C = {
  clear: 0,
  outline: 1,
  gray: 2,
  grayShade: 3,
  grayDark: 4,
  tailTip: 5,
  cream: 6,
  creamShade: 7,
  white: 8,
  whiteShade: 9,
  eye: 10,
  pupil: 11,
  nose: 12,
  pink: 13,
  mouth: 14,
  spark: 15,
} as const;

/** Paleta tomada de la referencia: gris cálido, gris oscuro, durazno apagado y blanco. */
export const ARENITA_PALETTE: readonly number[] = [
  0x000000, // transparente
  0x30262a, // contorno
  0x7d7472, // gris
  0x645c5a, // gris sombra
  0x544c4b, // gris oscuro (manchas)
  0x3f3838, // punta de la cola
  0xe2b48d, // durazno
  0xc79470, // durazno sombra
  0xf5efe7, // blanco
  0xd6cdc4, // blanco sombra
  0xa9cf5f, // ojos verdes
  0x1f1a1c, // pupila
  0xe39a95, // nariz
  0xeaa7a6, // interior de orejas
  0x7a3c44, // boca abierta
  0xffffff, // brillo
];

const SHADE: Readonly<Record<number, number>> = {
  [C.gray]: C.grayShade,
  [C.grayDark]: C.tailTip,
  [C.cream]: C.creamShade,
  [C.white]: C.whiteShade,
};

export type Eyes = 'open' | 'closed' | 'happy' | 'hurt' | 'wide' | 'dead' | 'up' | 'focus';
export type Ears = 'up' | 'back';
export type Mouth = 'none' | 'open' | 'yawn' | 'smile';

export interface Leg {
  hip: Point;
  foot: Point;
  /** Pata del lado lejano (se dibuja detrás del cuerpo, más oscura). */
  far?: boolean;
  /** Rodilla opcional (pata doblada). */
  knee?: Point;
}

export interface CatPose {
  body: { x: number; y: number; rx: number; ry: number; rot?: number; bellyUp?: boolean };
  head: { x: number; y: number };
  eyes?: Eyes;
  mouth?: Mouth;
  ears?: Ears;
  legs: readonly Leg[];
  tail: readonly [Point, Point, Point, Point];
  tailRadius?: [number, number];
  /** Dibujo extra encima de todo (líneas de velocidad, polvo, etc.). */
  extra?: (r: Raster) => void;
}

export const FRAME_W = 48;
export const FRAME_H = 40;
/** Píxel del cuadro que coincide con el centro físico. */
export const ORIGIN_X = 24;
export const ORIGIN_Y = 22;
/** Fila de apoyo de las patas (el contorno cae una fila más abajo, sobre el piso físico). */
export const GROUND = 35;

const HEAD_RX = 6.3;
const HEAD_RY = 5.6;
const LEG_RADIUS = 1.25;
/** Desde esta distancia a la pata (px) empieza la media blanca. */
const SOCK_LENGTH = 3.2;

// ---------------------------------------------------------------------------
// Manchas: ruido de valor determinista en coordenadas locales del cuerpo, así cada
// mancha acompaña al cuerpo en todas las poses.

function hash(ix: number, iy: number): number {
  let h = (ix * 374761393 + iy * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const top = hash(ix, iy) + (hash(ix + 1, iy) - hash(ix, iy)) * sx;
  const bottom = hash(ix, iy + 1) + (hash(ix + 1, iy + 1) - hash(ix, iy + 1)) * sx;
  return top + (bottom - top) * sy;
}

/** Color del pelaje calicó en un punto local: manchas grandes durazno y gris oscuro sobre gris. */
function calico(lx: number, ly: number, seed = 0): number {
  const n = valueNoise(lx / 3.4 + 11 + seed, ly / 2.6 + 5) * 0.75 + valueNoise(lx / 1.6 + 40 + seed, ly / 1.6) * 0.25;
  if (n > 0.6) return C.cream;
  if (n < 0.36) return C.grayDark;
  return C.gray;
}

// ---------------------------------------------------------------------------
// Cuerpo

function bodyColor(pose: CatPose['body']) {
  const { x: bx, y: by, rx, ry, rot = 0, bellyUp = false } = pose;
  const cos = Math.cos(-rot);
  const sin = Math.sin(-rot);
  return (x: number, y: number): number => {
    const dx = x - bx;
    const dy = y - by;
    const lx = dx * cos - dy * sin;
    let ly = dx * sin + dy * cos;
    if (bellyUp) ly = -ly;
    if (ly > ry * 0.55) return C.white; // panza
    if (lx > rx * 0.55 && ly > -ry * 0.55) return C.white; // pecho (babero)
    return calico(lx, ly);
  };
}

function rotatedEllipse(r: Raster, cx: number, cy: number, rx: number, ry: number, rot: number, color: (x: number, y: number) => number): void {
  const cos = Math.cos(-rot);
  const sin = Math.sin(-rot);
  const m = Math.max(rx, ry) + 1;
  r.fill(
    cx - m,
    cy - m,
    cx + m,
    cy + m,
    (x, y) => {
      const dx = x - cx;
      const dy = y - cy;
      const lx = dx * cos - dy * sin;
      const ly = dx * sin + dy * cos;
      return (lx / rx) ** 2 + (ly / ry) ** 2 <= 1;
    },
    color,
  );
}

// ---------------------------------------------------------------------------
// Cabeza

function drawEars(r: Raster, hx: number, hy: number, back: boolean): void {
  const ear = (base0: Point, tip: Point, base1: Point) => {
    r.polygon([base0, tip, base1], C.gray);
    const k = 0.45;
    const cx = (base0[0] + base1[0] + tip[0]) / 3;
    const cy = (base0[1] + base1[1] + tip[1]) / 3;
    const inner = (p: Point): Point => [cx + (p[0] - cx) * k + 0.3, cy + (p[1] - cy) * k + 0.6];
    r.polygon([inner(base0), inner(tip), inner(base1)], C.pink);
  };
  if (back) {
    ear([hx - 5.5, hy - 2.5], [hx - 9, hy - 6.5], [hx - 1.5, hy - 5]);
    ear([hx + 0.5, hy - 5.5], [hx - 2, hy - 10], [hx + 4.5, hy - 4]);
  } else {
    ear([hx - 5.5, hy - 2.5], [hx - 4.5, hy - 10.5], [hx - 1, hy - 5.2]);
    ear([hx + 0.8, hy - 5.4], [hx + 3.5, hy - 11], [hx + 5.6, hy - 2.6]);
  }
}

function drawHead(r: Raster, pose: CatPose): void {
  const { x: hx, y: hy } = pose.head;
  drawEars(r, hx, hy, pose.ears === 'back');

  // Hocico (sale un poco hacia adelante) y cabeza gris con la franja durazno y el mentón blanco.
  const face = (x: number, y: number): number => {
    const lx = x - hx;
    const ly = y - hy;
    if (((lx - 3.2) / 3.4) ** 2 + ((ly - 2.6) / 2.4) ** 2 <= 1) return C.white; // hocico
    if (ly > 3.2) return C.white; // mentón
    if (lx > -1.2 && lx < 1.4 && ly < 1.5) return C.cream; // franja entre los ojos
    if (lx < -2.6 && ly > -1 && ly < 2.5) return C.cream; // mancha de la mejilla
    if (lx > 3 && ly < -1.5) return C.grayDark;
    return C.gray;
  };
  r.ellipse(hx, hy, HEAD_RX, HEAD_RY, face);
  r.ellipse(hx + 3.6, hy + 2.4, 2.8, 2.1, face);
  r.shadeBottom(SHADE);

  const cx = Math.round(hx);
  const cy = Math.round(hy);
  drawEyes(r, cx, cy, pose.eyes ?? 'open');

  // Nariz y boca, adelante del hocico.
  const nx = cx + 5;
  const ny = cy + 1;
  r.set(nx, ny, C.nose);
  r.set(nx - 1, ny, C.nose);
  switch (pose.mouth ?? 'none') {
    case 'none':
      r.set(nx - 1, ny + 2, C.whiteShade);
      break;
    case 'smile':
      r.set(nx - 2, ny + 2, C.pupil);
      r.set(nx - 1, ny + 3, C.pupil);
      r.set(nx, ny + 2, C.pupil);
      break;
    case 'open':
      r.ellipse(nx - 1, ny + 2.6, 1.1, 1.2, C.mouth);
      break;
    case 'yawn':
      r.ellipse(nx - 1, ny + 3, 1.6, 2, C.mouth);
      r.set(nx - 1, ny + 4, C.pink);
      break;
  }
}

type Pattern = readonly string[];
/** Ojos almendrados de 3×2 (k contorno/pupila, e iris, s brillo, w blanco). Ojo de atrás y de adelante. */
const EYE_PATTERNS: Record<Eyes, [Pattern, Pattern]> = {
  open: [
    ['kk.', 'ek.'],
    ['.kk', 'sek'],
  ],
  focus: [
    ['kk.', 'kk.'],
    ['kkk', 'sek'],
  ],
  up: [
    ['ek.', 'kk.'],
    ['sek', '.kk'],
  ],
  closed: [
    ['...', 'kk.'],
    ['...', 'kkk'],
  ],
  happy: [
    ['.k.', 'k..'],
    ['.k.', 'k.k'],
  ],
  hurt: [
    ['k..', '.k.'],
    ['k.k', '.k.'],
  ],
  wide: [
    ['kk.', 'wk.'],
    ['kkk', 'wkw'],
  ],
  dead: [
    ['k.', '.k'],
    ['k.k', '.k.'],
  ],
};
const EYE_COLORS: Record<string, number> = { k: C.pupil, e: C.eye, s: C.spark, w: C.white };

function drawEyes(r: Raster, hx: number, hy: number, eyes: Eyes): void {
  const [far, near] = EYE_PATTERNS[eyes];
  const positions: [Pattern, number][] = [
    [far, hx - 2],
    [near, hx + 2],
  ];
  for (const [pattern, x0] of positions) {
    pattern.forEach((row, dy) => {
      [...row].forEach((ch, dx) => {
        const color = EYE_COLORS[ch];
        if (color !== undefined) r.set(x0 + dx, hy - 1 + dy, color);
      });
    });
  }
}

// ---------------------------------------------------------------------------
// Patas y cola

function drawLeg(r: Raster, leg: Leg, back: boolean): void {
  const [fx, fy] = leg.foot;
  const paw: Point = [fx + 0.5, fy - 0.6];
  const upper = back ? C.gray : C.cream;
  const color = (x: number, y: number): number => {
    const sock = Math.hypot(x - paw[0], y - paw[1]) < SOCK_LENGTH;
    if (sock) return leg.far ? C.whiteShade : C.white;
    return leg.far ? (back ? C.grayShade : C.creamShade) : upper;
  };
  if (leg.knee) {
    r.segment(leg.hip, leg.knee, LEG_RADIUS + 0.4, color);
    r.segment(leg.knee, paw, LEG_RADIUS, color);
  } else {
    r.segment(leg.hip, paw, LEG_RADIUS, color);
  }
  r.ellipse(paw[0] + 0.6, paw[1] + 0.1, 1.7, 1.1, leg.far ? C.whiteShade : C.white);
}

function tailColor(tip: Point) {
  return (x: number, y: number): number => {
    if (Math.hypot(x - tip[0], y - tip[1]) < 2.6) return C.tailTip;
    return calico(x * 1.4, y * 1.4, 7) === C.cream ? C.cream : C.gray;
  };
}

/** Rasteriza una pose completa. Las patas con cadera detrás del centro del cuerpo son las traseras. */
export function drawCat(pose: CatPose): Raster {
  const W = FRAME_W;
  const H = FRAME_H;
  const farLegs = new Raster(W, H);
  const nearLegs = new Raster(W, H);
  const backX = pose.body.x;
  for (const leg of pose.legs) drawLeg(leg.far ? farLegs : nearLegs, leg, leg.hip[0] < backX);
  farLegs.shadeBottom(SHADE);
  nearLegs.shadeBottom(SHADE);

  const tail = new Raster(W, H);
  const [r0, r1] = pose.tailRadius ?? [1.9, 1.4];
  tail.bezier(pose.tail, r0, r1, tailColor(pose.tail[3]));
  tail.shadeBottom(SHADE);

  const body = new Raster(W, H);
  const b = pose.body;
  rotatedEllipse(body, b.x, b.y, b.rx, b.ry, b.rot ?? 0, bodyColor(b));
  body.shadeBottom(SHADE);

  const head = new Raster(W, H);
  drawHead(head, pose);

  const out = compose(
    W,
    H,
    [
      { layer: farLegs, outline: true },
      { layer: tail, outline: true },
      { layer: body, outline: true },
      { layer: nearLegs, outline: true },
      { layer: head, outline: true },
    ],
    C.outline,
  );
  pose.extra?.(out);
  return out;
}

/** Arenita enroscada (rodar, spin dash), rotada `turn` octavos de vuelta. */
export function drawBall(turn: number): Raster {
  const r = new Raster(FRAME_W, FRAME_H);
  const cx = ORIGIN_X + 0.5;
  const cy = ORIGIN_Y + 0.5;
  const radius = 12.6;
  const a = (-turn * Math.PI) / 4;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const toFrame = (u: number, v: number): Point => [cx + u * cos + v * sin, cy - u * sin + v * cos];

  // Orejas asomando.
  const ears = new Raster(FRAME_W, FRAME_H);
  ears.polygon([toFrame(2, -11), toFrame(5.5, -15.5), toFrame(8, -8.5)], C.gray);
  ears.polygon([toFrame(-3, -12), toFrame(-1.5, -16.5), toFrame(2.5, -12)], C.gray);

  r.ellipse(cx, cy, radius, radius, (x, y) => {
    const dx = x - cx;
    const dy = y - cy;
    const u = dx * cos - dy * sin;
    const v = dx * sin + dy * cos;
    const d = Math.hypot(u, v);
    const ang = Math.atan2(v, u);
    if (d > radius - 3.5 && ang > 1.4 && ang < 2.9) return ang > 2.6 ? C.tailTip : C.gray; // cola enroscada
    if (((u - 4) / 4.5) ** 2 + ((v + 1.5) / 4) ** 2 <= 1) return v > 0.5 ? C.white : C.gray; // carita escondida
    if (((u + 1) / 4) ** 2 + ((v - 8) / 2) ** 2 <= 1) return C.white; // patitas
    return calico(u, v);
  });
  r.shadeBottom(SHADE);
  const spot = (u: number, v: number, color: number) => {
    const [x, y] = toFrame(u, v);
    r.set(Math.floor(x), Math.floor(y), color);
  };
  spot(3, -2, C.pupil);
  spot(4, -2, C.pupil);
  spot(7, -2, C.pupil);
  spot(8, 0, C.nose);
  return compose(
    FRAME_W,
    FRAME_H,
    [
      { layer: ears, outline: true },
      { layer: r, outline: true },
    ],
    C.outline,
  );
}
