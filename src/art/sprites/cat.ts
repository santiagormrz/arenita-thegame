import { compose, Raster, type Point } from '../pixel/Raster';

/**
 * "Marioneta" de gata dibujada por código: cuerpo, cabeza, patas y cola son formas
 * parametrizadas que se rasterizan y contornean. Cada cuadro de animación es una pose.
 * Coordenadas en píxeles del cuadro, mirando a la derecha.
 */

/** Índices de la paleta de Arenita. */
export const C = {
  clear: 0,
  outline: 1,
  gray: 2,
  grayShade: 3,
  tail: 4,
  tailShade: 5,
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

/** Paleta: gata calicó diluida (gris azulado, crema anaranjado suave y blanco). */
export const ARENITA_PALETTE: readonly number[] = [
  0x000000, // transparente
  0x2a2433, // contorno
  0x8a97b0, // gris azulado
  0x67728e, // gris sombra
  0x4c546a, // cola gris oscura
  0x393f52, // cola sombra
  0xf3c590, // crema anaranjado
  0xd9a068, // crema sombra
  0xf8f5ef, // blanco
  0xd3cdc3, // blanco sombra
  0xc2dc4e, // ojos verde amarillento
  0x17141c, // pupila
  0xf3a08d, // nariz rosa durazno
  0xeaa1a5, // interior de orejas
  0x7a3c44, // boca abierta
  0xfff3b0, // destello
];

const SHADE: Readonly<Record<number, number>> = {
  [C.gray]: C.grayShade,
  [C.cream]: C.creamShade,
  [C.white]: C.whiteShade,
  [C.tail]: C.tailShade,
};

export type Eyes = 'open' | 'closed' | 'happy' | 'hurt' | 'wide' | 'dead' | 'up';
export type Ears = 'up' | 'back';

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
  mouth?: 'none' | 'yawn' | 'smile';
  ears?: Ears;
  legs: readonly Leg[];
  tail: readonly [Point, Point, Point, Point];
  tailRadius?: [number, number];
  /** Dibujo extra encima de todo (líneas de velocidad, etc.). */
  extra?: (r: Raster) => void;
}

export const FRAME_W = 48;
export const FRAME_H = 40;
/** Píxel del cuadro que coincide con el centro físico. */
export const ORIGIN_X = 24;
export const ORIGIN_Y = 22;
/** Fila de apoyo de las patas (= centro + radio de altura físico). */
export const GROUND = 35;

const LEG_RADIUS = 1.15;
/** Largo (px desde la cadera) de la parte gris de las patas traseras: las "medias" blancas empiezan abajo. */
const SOCK_START = 3;
/** Las caderas a la izquierda de esta x son patas traseras. */
const BACK_LEG_MAX_X = 22;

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
    if (ly > ry * 0.2) return C.white; // panza
    if (lx > rx * 0.55 && ly > -ry * 0.35) return C.white; // pecho
    if (((lx - 3) / 4.2) ** 2 + ((ly + 1.6) / 2.6) ** 2 <= 1) return C.cream;
    if (((lx + 5.5) / 3) ** 2 + ((ly + 0.6) / 2.2) ** 2 <= 1) return C.cream;
    return C.gray;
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

function drawHead(r: Raster, pose: CatPose): void {
  const { x: hx, y: hy } = pose.head;
  const back = pose.ears === 'back';
  // Orejas (detrás de la cabeza): la de atrás gris, la de adelante crema.
  const bt: Point = back ? [hx - 8.5, hy - 7] : [hx - 5.5, hy - 10.5];
  const ft: Point = back ? [hx + 1.5, hy - 9.5] : [hx + 5.5, hy - 10.5];
  r.polygon([[hx - 6.5, hy - 1.5], bt, [hx - 0.5, hy - 5]], C.gray);
  r.polygon([[hx - 5.2, hy - 3], [(bt[0] + hx - 5.2) / 2 + 0.3, (bt[1] + hy - 3) / 2 + 0.6], [hx - 2.2, hy - 4.8]], C.pink);
  r.polygon([[hx + 1, hy - 5.2], ft, [hx + 6.8, hy - 1.5]], C.cream);
  r.polygon([[hx + 2.6, hy - 4.6], [(ft[0] + hx + 5) / 2 - 0.2, (ft[1] + hy - 4) / 2 + 0.8], [hx + 5.6, hy - 3]], C.pink);

  const mx = hx + 1;
  r.ellipse(hx, hy, 6.6, 6, (x, y) => {
    const lx = x - hx;
    const ly = y - hy;
    if (((lx - 1.8) / 3.4) ** 2 + ((ly - 3.2) / 2.4) ** 2 <= 1) return C.white; // hocico y mentón
    if (Math.abs(x - mx - 0.5) <= 1 && ly < 1.5 && ly > -5.5) return C.cream; // franja entre los ojos
    return x < mx ? C.gray : C.cream;
  });
  r.shadeBottom(SHADE);

  drawEyes(r, Math.round(hx), Math.round(hy), pose.eyes ?? 'open');

  // Nariz y boca.
  const nx = Math.round(hx) + 2;
  const ny = Math.round(hy) + 1;
  r.set(nx - 1, ny, C.nose);
  r.set(nx, ny, C.nose);
  if (pose.mouth === 'yawn') {
    r.ellipse(nx, ny + 2.6, 1.7, 1.6, C.mouth);
    r.set(nx - 1, ny + 2, C.pink);
  } else if (pose.mouth === 'smile') {
    r.set(nx - 1, ny + 2, C.pupil);
    r.set(nx, ny + 2, C.mouth);
    r.set(nx + 1, ny + 2, C.pupil);
  } else {
    r.set(nx, ny + 1, C.pupil);
  }
}

type Pattern = readonly string[];
const EYE_PATTERNS: Record<Eyes, [Pattern, Pattern]> = {
  open: [
    ['sk', 'ek', 'ee'],
    ['sk', 'ek', 'ee'],
  ],
  up: [
    ['kk', 'es', 'ee'],
    ['kk', 'es', 'ee'],
  ],
  closed: [
    ['..', 'kk', '..'],
    ['..', 'kk', '..'],
  ],
  happy: [
    ['.k.', 'k.k', '...'],
    ['.k.', 'k.k', '...'],
  ],
  hurt: [
    ['k.', '.k', 'k.'],
    ['.k', 'k.', '.k'],
  ],
  wide: [
    ['eee', 'eke', 'eee'],
    ['eee', 'eke', 'eee'],
  ],
  dead: [
    ['k.k', '.k.', 'k.k'],
    ['k.k', '.k.', 'k.k'],
  ],
};
const EYE_COLORS: Record<string, number> = { k: C.pupil, e: C.eye, s: C.white };

function drawEyes(r: Raster, hx: number, hy: number, eyes: Eyes): void {
  const [left, right] = EYE_PATTERNS[eyes];
  const wide = (left[0]?.length ?? 2) === 3;
  const positions: [Pattern, number][] = [
    [left, hx - 3 - (wide ? 1 : 0)],
    [right, hx + 3],
  ];
  for (const [pattern, x0] of positions) {
    pattern.forEach((row, dy) => {
      [...row].forEach((ch, dx) => {
        const color = EYE_COLORS[ch];
        if (color !== undefined) r.set(x0 + dx, hy - 2 + dy, color);
      });
    });
  }
}

function drawLeg(r: Raster, leg: Leg): void {
  const white = leg.far ? C.whiteShade : C.white;
  const gray = leg.far ? C.grayShade : C.gray;
  const back = leg.hip[0] < BACK_LEG_MAX_X;
  const [hx, hy] = leg.hip;
  const color = (x: number, y: number) => (back && Math.hypot(x - hx, y - hy) < SOCK_START ? gray : white);
  const [fx, fy] = leg.foot;
  const paw: Point = [fx + 0.5, fy - 0.6];
  if (leg.knee) {
    r.segment(leg.hip, leg.knee, LEG_RADIUS, color);
    r.segment(leg.knee, paw, LEG_RADIUS, white);
  } else {
    r.segment(leg.hip, paw, LEG_RADIUS, color);
  }
  r.ellipse(paw[0] + 0.6, paw[1] + 0.1, 1.8, 1.1, white);
}

/** Rasteriza una pose completa. */
export function drawCat(pose: CatPose): Raster {
  const W = FRAME_W;
  const H = FRAME_H;
  const farLegs = new Raster(W, H);
  const nearLegs = new Raster(W, H);
  for (const leg of pose.legs) drawLeg(leg.far ? farLegs : nearLegs, leg);
  farLegs.shadeBottom(SHADE);
  nearLegs.shadeBottom(SHADE);

  const tail = new Raster(W, H);
  const [r0, r1] = pose.tailRadius ?? [1.8, 1.2];
  tail.bezier(pose.tail, r0, r1, C.tail);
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

/** Arenita hecha bolita (salto, rodar), rotada `turn` cuartos de vuelta. */
export function drawBall(turn: number, squash = 0): Raster {
  const r = new Raster(FRAME_W, FRAME_H);
  const cx = ORIGIN_X + 0.5;
  const cy = ORIGIN_Y + 0.5 + squash;
  const radius = 13.2;
  const a = (-turn * Math.PI) / 2;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  r.ellipse(cx, cy, radius, radius - squash, (x, y) => {
    const dx = x - cx;
    const dy = y - cy;
    const u = dx * cos - dy * sin;
    const v = dx * sin + dy * cos;
    const d = Math.hypot(u, v);
    const ang = Math.atan2(v, u);
    if (d > radius - 3 && ang > 1.9 && ang < 3.0) return C.tail; // cola enroscada
    if (((u - 2) / 5.5) ** 2 + ((v - 4) / 4.2) ** 2 <= 1) return C.white; // panza
    if (((u + 5) / 4.5) ** 2 + ((v + 5.5) / 3) ** 2 <= 1) return C.cream;
    if (((u - 5) / 3) ** 2 + ((v + 7) / 3) ** 2 <= 1) return C.cream;
    return C.gray;
  });
  // Patitas blancas asomando y la carita escondida.
  const spot = (u: number, v: number, color: number) => r.set(Math.floor(cx + u * cos + v * sin), Math.floor(cy - u * sin + v * cos), color);
  for (const [u, v] of [
    [-2, 7],
    [2, 8],
  ] as const) {
    spot(u, v, C.whiteShade);
    spot(u + 1, v, C.whiteShade);
  }
  spot(7, -2, C.pupil);
  spot(8, -2, C.pupil);
  spot(9, 0, C.nose);
  const out = compose(FRAME_W, FRAME_H, [{ layer: r, outline: false }], C.outline);
  return out;
}
