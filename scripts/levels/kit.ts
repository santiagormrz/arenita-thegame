/** Piezas comunes para diseñar actos: loops, filas de croquetas, objetos apoyados en el piso. */
import type { LevelBuilder } from '../../src/levels/LevelBuilder';
import type { Profile } from './terrain';
import type { PropValue, TmjObject } from './tmjWriter';

export const LOOP = { rIn: 128, rOut: 152 } as const;

/** Loop apoyado en un piso plano en `groundY`: mitad izquierda en la capa B, derecha en la A. */
export function addLoop(b: LevelBuilder, cx: number, groundY: number): void {
  const cy = groundY - LOOP.rIn;
  b.ring(cx, cy, LOOP.rIn, LOOP.rOut, (x, y) => (y >= groundY ? null : x < cx ? 'B' : 'A'));
}

/** Los tres cambios de capa de un loop (como en el sandbox). */
export function addLoopSwitchers(cx: number, groundY: number): TmjObject[] {
  const cy = groundY - LOOP.rIn;
  const sw = (x: number, top: number, bottom: number, izquierda: string, derecha: string): TmjObject => ({
    type: 'cambio-capa',
    x,
    y: top,
    width: 0,
    height: bottom - top,
    props: { izquierda, derecha },
  });
  return [
    sw(cx - 200, cy - 40, groundY, 'A', 'A'),
    sw(cx, cy - LOOP.rOut - 40, cy, 'B', 'A'),
    sw(cx + 200, cy - 40, groundY, 'B', 'A'),
  ];
}

/** Objeto de piso (punto en el piso). `floorY` pisa la altura del perfil. */
export function onFloor(ground: Profile, type: string, x: number, props?: Record<string, PropValue>, floorY?: number): TmjObject {
  return { type, x, y: floorY ?? ground.floor(x), ...(props ? { props } : {}) };
}

export function croquetaRow(x0: number, y: number, count: number, step = 24): TmjObject[] {
  return Array.from({ length: count }, (_, i) => ({ type: 'croqueta', x: x0 + i * step, y }));
}

/** Croquetas siguiendo el piso a `lift` px de altura. */
export function rowOnGround(ground: Profile, x0: number, count: number, step: number, lift = 20): TmjObject[] {
  return Array.from({ length: count }, (_, i) => {
    const x = x0 + i * step;
    return { type: 'croqueta', x, y: ground.floor(x) - lift };
  });
}

/** Arco (parábola) de croquetas de x0 a x1, con la cima `rise` px arriba de y. */
export function croquetaArc(x0: number, x1: number, y: number, rise: number, count: number): TmjObject[] {
  return Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0.5 : i / (count - 1);
    return { type: 'croqueta', x: Math.round(x0 + (x1 - x0) * t), y: Math.round(y - rise * 4 * t * (1 - t)) };
  });
}

export function enemy(tipo: string, x: number, y: number): TmjObject {
  return { type: 'enemigo', x, y, props: { tipo } };
}

export function waterZone(x0: number, surface: number, x1: number, bottom: number): TmjObject {
  return { type: 'agua', x: x0, y: surface, width: x1 - x0, height: bottom - surface };
}
