import type { ColorFn } from './Raster';
import { hash2 } from './shapes';

/**
 * Sombreado suave como el de los personajes: luz desde arriba a la izquierda, 4 o 5 tonos por
 * material (`ramp` de claro a oscuro) y el borde de abajo a la derecha más oscuro.
 */
export type Ramp = readonly number[];

/** Dirección de la luz (normalizada): arriba a la izquierda. */
const LIGHT_X = -0.55;
const LIGHT_Y = -0.84;

/**
 * Tono de una forma redondeada con centro (cx, cy) y radios (rx, ry) en el punto (x, y).
 * `bias` aclara (positivo) u oscurece toda la forma.
 */
export function litTone(x: number, y: number, cx: number, cy: number, rx: number, ry: number, ramp: Ramp, bias = 0): number {
  const nx = (x - cx) / Math.max(0.5, rx);
  const ny = (y - cy) / Math.max(0.5, ry);
  // Un poco de ruido en los límites entre tonos: grupos sueltos, como pixel art pintado a mano.
  const jitter = (hash2(Math.floor(x), Math.floor(y)) - 0.5) * 0.22;
  const facing = nx * LIGHT_X + ny * LIGHT_Y + bias + jitter;
  const d = nx * nx + ny * ny;
  const last = ramp.length - 1;
  // Brillo chiquito en la parte más iluminada.
  if (facing > 0.62 && d < 0.55 && ramp.length >= 5) return ramp[0] ?? 0;
  const base = ramp.length >= 5 ? 1 : 0;
  let i: number;
  if (facing > 0.15) i = base;
  else if (facing > -0.35) i = base + 1;
  else i = base + 2;
  // Borde en sombra (luz rebotada no: oscuro, para dar volumen).
  if (d > 0.72 && facing < -0.25) i = last;
  return ramp[Math.min(last, i)] ?? 0;
}

/** `litTone` como función de color para `Raster.ellipse`/`fill`/`polygon`. */
export function lit(cx: number, cy: number, rx: number, ry: number, ramp: Ramp, bias = 0): ColorFn {
  return (x, y) => litTone(x, y, cx, cy, rx, ry, ramp, bias);
}

/** Tono por altura para formas planas (cajas, tablas): arriba claro, abajo oscuro. */
export function bandTone(y: number, top: number, bottom: number, ramp: Ramp): number {
  const t = (y - top) / Math.max(1, bottom - top);
  const n = ramp.length;
  return ramp[Math.min(n - 1, Math.max(0, Math.floor(t * n)))] ?? 0;
}
