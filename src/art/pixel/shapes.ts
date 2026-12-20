import type { Raster } from './Raster';

/** Ruido determinista en [0, 1] por celda entera. */
export function hash2(ix: number, iy: number): number {
  let h = (ix * 374761393 + iy * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** Ruido de valor suave en [0, 1] (interpolado entre celdas). */
export function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const top = hash2(ix, iy) + (hash2(ix + 1, iy) - hash2(ix, iy)) * sx;
  const bottom = hash2(ix, iy + 1) + (hash2(ix + 1, iy + 1) - hash2(ix, iy + 1)) * sx;
  return top + (bottom - top) * sy;
}

/**
 * Elipse rotada `rot` radianes. Con `jag` > 0 el borde se vuelve irregular (pelo largo):
 * el radio varía con el ángulo según un ruido determinista.
 */
export function rotatedEllipse(
  r: Raster,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rot: number,
  color: (x: number, y: number) => number,
  jag = 0,
  seed = 0,
): void {
  const cos = Math.cos(-rot);
  const sin = Math.sin(-rot);
  const m = Math.max(rx, ry) * (1 + jag) + 1;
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
      const d = (lx / rx) ** 2 + (ly / ry) ** 2;
      if (jag === 0) return d <= 1;
      const a = Math.atan2(ly / ry, lx / rx);
      const tuft = valueNoise((a + Math.PI) * 2.6 + seed, seed * 3) - 0.5;
      return d <= (1 + jag * tuft) ** 2;
    },
    color,
  );
}
