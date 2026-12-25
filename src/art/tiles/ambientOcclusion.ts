/**
 * Oclusión ambiental del terreno, horneada al cargar el nivel. Puro: recibe una consulta de
 * "¿es sólido este píxel?" y devuelve, en una grilla gruesa, cuánto oscurecer el aire. Cuanto más
 * encerrado está un punto (rincones, la base de una pared, debajo de una plataforma), más oscuro.
 */

export const AO = {
  /** Lado de cada celda de la grilla (px del mundo). La textura se agranda con filtro suave. */
  cell: 4,
  /** Radio en celdas donde se cuenta cuánto sólido rodea a cada punto. */
  radius: 14,
  /**
   * Parte del entorno sólido desde la que empieza a oscurecer. Encima de un piso plano la mitad
   * de alrededor es sólida (~0,5): queda un degradé suave de unos 30 px; en un rincón, bastante más.
   */
  start: 0.2,
  /** Parte sólida con la que llega al máximo. */
  full: 0.68,
  /** Oscuridad máxima (alfa del negro). */
  maxAlpha: 0.7,
} as const;

export interface OcclusionGrid {
  cols: number;
  rows: number;
  cell: number;
  /** Alfa (0–255) de cada celda, por filas. 0 en las celdas sólidas: ahí va el suelo encima. */
  alpha: Uint8Array;
}

/**
 * `solid(x, y)` en píxeles del mundo. `width`/`height` del nivel en px. Cada celda se considera
 * sólida si lo es su centro; lo que queda afuera del nivel cuenta como aire (los bordes no se
 * oscurecen).
 */
export function computeOcclusion(solid: (x: number, y: number) => boolean, width: number, height: number, opts: Partial<typeof AO> = {}): OcclusionGrid {
  const o = { ...AO, ...opts };
  const cols = Math.ceil(width / o.cell);
  const rows = Math.ceil(height / o.cell);
  const half = o.cell / 2;
  const grid = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) grid[r * cols + c] = solid(c * o.cell + half, r * o.cell + half) ? 1 : 0;

  // Tabla de sumas (summed-area) con borde: cuenta sólidos en cualquier rectángulo en O(1).
  const w = cols + 1;
  const sat = new Uint32Array(w * (rows + 1));
  for (let r = 0; r < rows; r++) {
    let line = 0;
    for (let c = 0; c < cols; c++) {
      line += grid[r * cols + c] ?? 0;
      sat[(r + 1) * w + c + 1] = (sat[r * w + c + 1] ?? 0) + line;
    }
  }
  const sum = (c0: number, r0: number, c1: number, r1: number): number =>
    (sat[r1 * w + c1] ?? 0) - (sat[r0 * w + c1] ?? 0) - (sat[r1 * w + c0] ?? 0) + (sat[r0 * w + c0] ?? 0);

  const alpha = new Uint8Array(cols * rows);
  const R = o.radius;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (grid[r * cols + c]) continue;
      // Ventana alrededor de la celda (siempre del mismo tamaño: afuera del nivel es aire).
      const area = (2 * R + 1) * (2 * R + 1);
      const frac = sum(Math.max(0, c - R), Math.max(0, r - R), Math.min(cols, c + R + 1), Math.min(rows, r + R + 1)) / area;
      const t = Math.min(1, Math.max(0, (frac - o.start) / (o.full - o.start)));
      // Suave al empezar (smoothstep): sin bordes marcados en el degradé.
      alpha[r * cols + c] = Math.round(t * t * (3 - 2 * t) * o.maxAlpha * 255);
    }
  return { cols, rows, cell: o.cell, alpha };
}
