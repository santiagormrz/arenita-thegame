import { compose, type Raster, type Point } from '../pixel/Raster';
import { ScaledRaster } from '../pixel/ScaledRaster';
import { CHARACTER_DENSITY } from './density';
import { rotatedEllipse, valueNoise } from '../pixel/shapes';

/**
 * "Títere" de perra de pelo largo dibujado por código, fiel a la referencia de Alaska:
 * negra entera, melena esponjosa en el cuello y el pecho, hocico largo tipo collie,
 * orejas semi-erguidas con la punta caída, patas largas con flecos y cola muy peluda.
 * Coordenadas en píxeles del cuadro, mirando a la derecha.
 */

export const D = {
  clear: 0,
  outline: 1,
  fur: 2,
  furShade: 3,
  furMid: 4,
  furLight: 5,
  eye: 6,
  eyeSpark: 7,
  nose: 8,
  mouth: 9,
  tongue: 10,
  tooth: 11,
} as const;

/** Negro con reflejos grises fríos (para que se lea sobre fondos oscuros). */
export const ALASKA_PALETTE: readonly number[] = [
  0x000000, // transparente
  0x0b0b10, // contorno
  0x2a2a34, // pelaje
  0x1a1a22, // pelaje sombra
  0x40404e, // pelaje medio (mechones)
  0x5e5f70, // reflejos
  0x6b4630, // ojos marrones
  0xd9d4cc, // brillo del ojo
  0x08080b, // nariz
  0x4a1f28, // boca abierta
  0xe0707e, // lengua
  0xf0ece4, // dientes
];

const SHADE: Readonly<Record<number, number>> = {
  [D.fur]: D.furShade,
  [D.furMid]: D.fur,
};

export type DogEyes = 'open' | 'closed' | 'happy' | 'wide' | 'hurt' | 'up';
export type DogMouth = 'closed' | 'open' | 'bark' | 'pant';
export type DogEars = 'up' | 'back';

export interface DogLeg {
  hip: Point;
  foot: Point;
  far?: boolean;
  knee?: Point;
}

export interface DogPose {
  body: { x: number; y: number; rx: number; ry: number; rot?: number };
  head: { x: number; y: number; tilt?: number };
  eyes?: DogEyes;
  mouth?: DogMouth;
  ears?: DogEars;
  legs: readonly DogLeg[];
  tail: readonly [Point, Point, Point, Point];
  tailRadius?: [number, number];
  extra?: (r: Raster) => void;
}

export const DOG_FRAME_W = 56;
export const DOG_FRAME_H = 44;
export const DOG_ORIGIN_X = 28;
export const DOG_ORIGIN_Y = 29;
/** Fila de apoyo de las patas (el contorno cae sobre el piso físico). */
export const DOG_GROUND = 42;

const LEG_RADIUS = 1.4;

/** Pelaje: base negra, reflejos arriba y mechones largos en diagonal. */
function furColor(cy: number, ry: number, seed: number) {
  return (x: number, y: number): number => {
    const ly = y - cy;
    if (ly < -ry * 0.55 && valueNoise(x * 0.45 + seed, y * 0.4) > 0.4) return D.furLight;
    const strand = valueNoise((x + y * 0.6) * 0.3 + seed, (y - x * 0.3) * 0.8);
    if (strand > 0.64) return D.furMid;
    return D.fur;
  };
}

function drawBody(r: Raster, pose: DogPose): void {
  const b = pose.body;
  rotatedEllipse(r, b.x, b.y, b.rx, b.ry * 1.08, b.rot ?? 0, furColor(b.y, b.ry, 3), 0.22, 2);
  // Melena del pecho y el cuello: más esponjosa.
  const rot = b.rot ?? 0;
  const mx = b.x + Math.cos(rot) * b.rx * 0.72 + 1;
  const my = b.y + Math.sin(rot) * b.rx * 0.72 - 1;
  rotatedEllipse(r, mx, my, 6, 7.5, rot, furColor(my, 7.5, 9), 0.28, 5);
}

function drawHead(r: Raster, pose: DogPose): void {
  const { x: hx, y: hy } = pose.head;
  const back = pose.ears === 'back';
  // Orejas caídas y peludas, como en la referencia (al correr se vuelan hacia atrás).
  const earColor = (x: number, y: number) => (valueNoise(x * 0.7 + 31, y * 0.7) > 0.6 ? D.furMid : D.fur);
  if (back) {
    r.bezier([[hx - 2, hy - 4], [hx - 5, hy - 6], [hx - 8, hy - 5], [hx - 10, hy - 3]], 2.2, 1.6, earColor);
  } else {
    r.bezier([[hx - 1.5, hy - 4.5], [hx - 4, hy - 5], [hx - 5.5, hy - 1], [hx - 5, hy + 3]], 2.4, 2, earColor);
  }

  const color = furColor(hy, 5, 13);
  rotatedEllipse(r, hx, hy, 5.6, 5, 0, color, 0.08, 7);
  // Hocico largo.
  r.polygon(
    [
      [hx + 2, hy - 2.2],
      [hx + 9.2, hy + 0.6],
      [hx + 9.2, hy + 2.8],
      [hx + 2, hy + 4],
    ],
    D.fur,
  );
  r.shadeBottom(SHADE);

  const cx = Math.round(hx);
  const cy = Math.round(hy);
  // Nariz.
  r.dot(cx + 9, cy + 1, D.nose);
  r.dot(cx + 9, cy, D.nose);
  r.dot(cx + 8, cy, D.nose);

  // Ojo (de perfil se ve uno).
  const ex = cx + 1;
  const ey = cy - 1;
  switch (pose.eyes ?? 'open') {
    case 'open':
      r.dot(ex, ey, D.eye);
      r.dot(ex + 1, ey, D.eyeSpark);
      r.dot(ex, ey + 1, D.eye);
      r.dot(ex + 1, ey + 1, D.eye);
      break;
    case 'up':
      r.dot(ex, ey - 1, D.eyeSpark);
      r.dot(ex + 1, ey - 1, D.eye);
      r.dot(ex, ey, D.eye);
      r.dot(ex + 1, ey, D.eye);
      break;
    case 'wide':
      // Ojo grande y redondo, con la ceja arriba.
      r.dot(ex - 1, ey - 2, D.furLight);
      r.dot(ex, ey - 2, D.furLight);
      r.dot(ex, ey - 1, D.eyeSpark);
      r.dot(ex + 1, ey - 1, D.eye);
      r.dot(ex, ey, D.eye);
      r.dot(ex + 1, ey, D.eye);
      r.dot(ex, ey + 1, D.eye);
      r.dot(ex + 1, ey + 1, D.eye);
      break;
    case 'closed':
      r.dot(ex - 1, ey + 1, D.furLight);
      r.dot(ex, ey + 1, D.furLight);
      r.dot(ex + 1, ey + 1, D.furLight);
      break;
    case 'happy':
      r.dot(ex - 1, ey + 1, D.furLight);
      r.dot(ex, ey, D.furLight);
      r.dot(ex + 1, ey + 1, D.furLight);
      break;
    case 'hurt':
      r.dot(ex - 1, ey - 1, D.furLight);
      r.dot(ex, ey, D.furLight);
      r.dot(ex - 1, ey + 1, D.furLight);
      break;
  }

  // Boca.
  const mx = cx + 4;
  const my = cy + 3;
  switch (pose.mouth ?? 'closed') {
    case 'closed':
      r.dot(mx, my, D.furShade);
      r.dot(mx + 1, my, D.furShade);
      break;
    case 'pant':
      r.dot(mx, my, D.mouth);
      r.dot(mx + 1, my, D.mouth);
      r.dot(mx + 2, my, D.mouth);
      r.dot(mx + 1, my + 1, D.tongue);
      r.dot(mx + 2, my + 1, D.tongue);
      r.dot(mx + 1, my + 2, D.tongue);
      break;
    case 'open':
    case 'bark':
      for (let x = mx - 1; x <= mx + 4; x++) r.dot(x, my, D.mouth);
      for (let x = mx - 1; x <= mx + 3; x++) r.dot(x, my + 1, D.mouth);
      r.dot(mx + 4, my - 1, D.tooth);
      r.dot(mx, my + 1, D.tongue);
      r.dot(mx + 1, my + 1, D.tongue);
      if (pose.mouth === 'bark') {
        for (let x = mx; x <= mx + 3; x++) r.dot(x, my + 2, D.mouth);
        r.dot(mx + 1, my + 2, D.tongue);
      }
      break;
  }
}

function drawLeg(r: Raster, leg: DogLeg): void {
  const color = leg.far ? D.furShade : D.fur;
  const [fx, fy] = leg.foot;
  const paw: Point = [fx + 0.5, fy - 0.6];
  const upperR = LEG_RADIUS + 0.9; // muslo con flecos
  if (leg.knee) {
    r.segment(leg.hip, leg.knee, upperR, color);
    r.segment(leg.knee, paw, LEG_RADIUS, color);
  } else {
    const mid: Point = [(leg.hip[0] * 2 + paw[0]) / 3, (leg.hip[1] * 2 + paw[1]) / 3];
    r.segment(leg.hip, mid, upperR, color);
    r.segment(mid, paw, LEG_RADIUS, color);
  }
  r.ellipse(paw[0] + 0.8, paw[1] + 0.1, 2, 1.1, color);
  if (!leg.far) {
    // Fleco de pelo atrás de la pata.
    const back: Point = leg.knee ?? [(leg.hip[0] + paw[0]) / 2, (leg.hip[1] + paw[1]) / 2];
    r.dot(Math.round(back[0]) - 2, Math.round(back[1]), D.furMid);
  }
}

function drawTail(r: Raster, pose: DogPose): void {
  const [r0, r1] = pose.tailRadius ?? [3.2, 4.2];
  // Cola muy peluda: más gruesa hacia la punta, con mechones.
  r.bezier(pose.tail, r0, r1, (x, y) => (valueNoise(x * 0.4 + 21, y * 0.4) > 0.62 ? D.furMid : D.fur));
  const tip = pose.tail[3];
  const before = pose.tail[2];
  for (const k of [0.25, 0.5]) {
    const x = Math.round(before[0] + (tip[0] - before[0]) * k + 2);
    const y = Math.round(before[1] + (tip[1] - before[1]) * k);
    r.dot(x, y, D.furMid);
  }
}

/** Rasteriza una pose completa de Alaska. */
export function drawDog(pose: DogPose): Raster {
  const W = DOG_FRAME_W;
  const H = DOG_FRAME_H;
  const farLegs = new ScaledRaster(W, H, CHARACTER_DENSITY);
  const nearLegs = new ScaledRaster(W, H, CHARACTER_DENSITY);
  for (const leg of pose.legs) drawLeg(leg.far ? farLegs : nearLegs, leg);
  farLegs.shadeBottom(SHADE);
  nearLegs.shadeBottom(SHADE);

  const tail = new ScaledRaster(W, H, CHARACTER_DENSITY);
  drawTail(tail, pose);
  tail.shadeBottom(SHADE);

  const body = new ScaledRaster(W, H, CHARACTER_DENSITY);
  drawBody(body, pose);
  body.shadeBottom(SHADE);

  const head = new ScaledRaster(W, H, CHARACTER_DENSITY);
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
    D.outline,
  );
  pose.extra?.(out);
  return out;
}

/** Alaska enroscada (rodar, spin dash): una bola de pelo negro, rotada `turn` octavos. */
export function drawDogBall(turn: number): Raster {
  const r = new ScaledRaster(DOG_FRAME_W, DOG_FRAME_H, CHARACTER_DENSITY);
  const cx = DOG_ORIGIN_X + 0.5;
  const cy = DOG_ORIGIN_Y + 0.5;
  const a = (-turn * Math.PI) / 4;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  rotatedEllipse(
    r,
    cx,
    cy,
    13,
    13,
    0,
    (x, y) => {
      const dx = x - cx;
      const dy = y - cy;
      const u = dx * cos - dy * sin;
      const v = dx * sin + dy * cos;
      if (v < -7 && valueNoise(u * 0.4 + 4, v * 0.4) > 0.35) return D.furLight;
      return valueNoise((u + v * 0.6) * 0.3 + 30, (v - u * 0.3) * 0.8) > 0.64 ? D.furMid : D.fur;
    },
    0.12,
    turn,
  );
  r.shadeBottom(SHADE);
  // Nariz y ojo asomando.
  const spot = (u: number, v: number, color: number) =>
    r.dot(Math.floor(cx + u * cos + v * sin), Math.floor(cy - u * sin + v * cos), color);
  spot(9, -1, D.nose);
  spot(10, -1, D.nose);
  spot(6, -3, D.eye);
  return compose(DOG_FRAME_W, DOG_FRAME_H, [{ layer: r, outline: true }], D.outline);
}
