import type { CollisionMap, Dir, Layer } from '../physics/collision/types';
import type { Box } from './geometry';

/** Quién pregunta: cambia qué objetos son sólidos. */
export interface SolidQuery {
  /** Rodando o saltando: los monitores se rompen en vez de frenarla. */
  attacking: boolean;
  /** Alaska: los monitores no existen para ella. */
  companion: boolean;
}

/** Objeto que ocupa lugar en el mundo físico (monitor, resorte, plataforma, rampa, pinches). */
export interface Solid {
  /** Caja que lo contiene (para descartar rápido). */
  readonly bounds: Box;
  solidAt(x: number, y: number, dir: Dir, q: SolidQuery): boolean;
}

/** Radio alrededor del personaje en el que se consideran los objetos sólidos. */
const FOCUS_RADIUS = 96;

/**
 * Mapa de tiles + objetos sólidos. Antes de mover a cada personaje se fija quién pregunta
 * (`setQuery`) y alrededor de dónde (`focus`), así la consulta por píxel sigue siendo barata.
 */
export class ObjectCollisionMap implements CollisionMap {
  readonly width: number;
  readonly height: number;
  private query: SolidQuery = { attacking: false, companion: false };
  private active: Solid[] = [];

  constructor(
    readonly base: CollisionMap,
    private readonly solids: () => readonly Solid[],
  ) {
    this.width = base.width;
    this.height = base.height;
  }

  /** Prepara las consultas de un personaje en (x, y). */
  focus(x: number, y: number, q: SolidQuery): void {
    this.query = q;
    this.active = this.solids().filter(
      (s) => s.bounds.x0 - FOCUS_RADIUS < x && x < s.bounds.x1 + FOCUS_RADIUS && s.bounds.y0 - FOCUS_RADIUS < y && y < s.bounds.y1 + FOCUS_RADIUS,
    );
  }

  isSolid(x: number, y: number, layer: Layer, dir: Dir): boolean {
    if (this.base.isSolid(x, y, layer, dir)) return true;
    const px = Math.floor(x);
    const py = Math.floor(y);
    for (const s of this.active) {
      const b = s.bounds;
      if (px < b.x0 || px >= b.x1 || py < b.y0 || py >= b.y1) continue;
      if (s.solidAt(px, py, dir, this.query)) return true;
    }
    return false;
  }
}
