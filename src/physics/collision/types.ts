/** Capa de colisión (para loops con interruptores A/B). */
export const Layer = { A: 0, B: 1 } as const;
export type Layer = (typeof Layer)[keyof typeof Layer];

/** Dirección en la que apunta un sensor (pantalla). */
export type Dir = 'down' | 'right' | 'up' | 'left';

export const DIR_VEC: Readonly<Record<Dir, { x: number; y: number }>> = {
  down: { x: 0, y: 1 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
  left: { x: -1, y: 0 },
};

export function dirFromVec(x: number, y: number): Dir {
  if (y > 0) return 'down';
  if (y < 0) return 'up';
  return x > 0 ? 'right' : 'left';
}

/**
 * Mundo sólido consultable píxel a píxel.
 * `dir` indica la dirección del sensor que pregunta: las plataformas atravesables
 * solo son sólidas para sensores que apuntan hacia abajo.
 */
export interface CollisionMap {
  readonly width: number;
  readonly height: number;
  isSolid(x: number, y: number, layer: Layer, dir: Dir): boolean;
}
