import type { Layer } from '../physics/collision/types';

/**
 * Interruptor de capa vertical: al cruzar la línea x (dentro de [top, bottom])
 * cambia la capa de colisión según el lado hacia el que se cruzó.
 */
export interface LayerSwitcher {
  x: number;
  top: number;
  bottom: number;
  /** Capa al cruzar hacia la izquierda. */
  left: Layer;
  /** Capa al cruzar hacia la derecha. */
  right: Layer;
  /** Si es verdadero, solo actúa con el personaje en el suelo. */
  groundedOnly?: boolean;
}

/** Devuelve la capa resultante tras moverse de `prevX` a `x` a la altura `y`. */
export function applyLayerSwitchers(
  switchers: readonly LayerSwitcher[],
  prevX: number,
  x: number,
  y: number,
  layer: Layer,
  grounded: boolean,
): Layer {
  let result = layer;
  for (const s of switchers) {
    if (y < s.top || y > s.bottom) continue;
    if (s.groundedOnly && !grounded) continue;
    if (prevX < s.x && x >= s.x) result = s.right;
    else if (prevX >= s.x && x < s.x) result = s.left;
  }
  return result;
}
