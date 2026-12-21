/** Ayudas para diseñar el perfil del suelo de un acto por tramos. */

export type Ease = 'line' | 'smooth';

/** Punto de control: en x, la superficie está en y; `ease` dice cómo se llega desde el anterior. */
export interface ControlPoint {
  x: number;
  y: number;
  ease?: Ease;
}

/**
 * Perfil de superficie a partir de puntos de control (de izquierda a derecha).
 * `gaps` son pozos sin suelo [x0, x1).
 */
export class Profile {
  constructor(
    private readonly points: readonly ControlPoint[],
    private readonly gaps: readonly [number, number][] = [],
  ) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      if (a && b && b.x <= a.x) throw new Error(`Puntos de control desordenados en x=${b.x}`);
    }
  }

  /** Superficie en x (null = pozo). */
  at = (x: number): number | null => {
    for (const [g0, g1] of this.gaps) if (x >= g0 && x < g1) return null;
    const pts = this.points;
    const first = pts[0];
    if (!first) return null;
    if (x <= first.x) return first.y;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      if (!a || !b || x > b.x) continue;
      const t = (x - a.x) / (b.x - a.x);
      const k = b.ease === 'smooth' ? (1 - Math.cos(Math.PI * t)) / 2 : t;
      return a.y + (b.y - a.y) * k;
    }
    return pts[pts.length - 1]?.y ?? null;
  };

  /** Superficie redondeada en x (para apoyar objetos); tira si es pozo. */
  floor(x: number): number {
    const y = this.at(x);
    if (y === null) throw new Error(`No hay piso en x=${x}`);
    return Math.round(y);
  }
}
