/**
 * Achica un recorte de pixel art a una escala menor que 1 sin desparejar los píxeles: cada píxel
 * nuevo cubre un área del original y se queda con el color que más ocupa (si el área es casi
 * toda transparente, queda vacío). El contorno tiene prioridad para que el dibujo no pierda su
 * borde oscuro. Puro.
 */

export interface PixelGrid {
  w: number;
  h: number;
  /** Índices de paleta (0 = transparente), fila por fila. */
  pixels: Uint8Array;
}

/** Parte del área que tiene que ser transparente para que el píxel quede vacío. */
const EMPTY_SHARE = 0.5;
/** Parte del área que alcanza de contorno para que el píxel sea contorno. */
const OUTLINE_SHARE = 0.3;

/** Tamaño nuevo de una medida al escalar (al menos 1). */
export function scaledSize(n: number, scale: number): number {
  return Math.max(1, Math.round(n * scale));
}

export function downscaleGrid(src: PixelGrid, scale: number, outline: number): PixelGrid {
  if (scale >= 1) return src;
  const w = scaledSize(src.w, scale);
  const h = scaledSize(src.h, scale);
  const out = new Uint8Array(w * h);
  const sx = src.w / w;
  const sy = src.h / h;
  const weights = new Map<number, number>();
  for (let oy = 0; oy < h; oy++)
    for (let ox = 0; ox < w; ox++) {
      weights.clear();
      const x0 = ox * sx;
      const x1 = x0 + sx;
      const y0 = oy * sy;
      const y1 = y0 + sy;
      let total = 0;
      for (let y = Math.floor(y0); y < Math.ceil(y1); y++) {
        const wy = Math.min(y + 1, y1) - Math.max(y, y0);
        for (let x = Math.floor(x0); x < Math.ceil(x1); x++) {
          const wx = Math.min(x + 1, x1) - Math.max(x, x0);
          const c = src.pixels[y * src.w + x] ?? 0;
          const k = wx * wy;
          weights.set(c, (weights.get(c) ?? 0) + k);
          total += k;
        }
      }
      if ((weights.get(0) ?? 0) > total * EMPTY_SHARE) continue;
      if ((weights.get(outline) ?? 0) >= total * OUTLINE_SHARE) {
        out[oy * w + ox] = outline;
        continue;
      }
      let best = 0;
      let bestW = -1;
      for (const [c, k] of weights)
        if (c !== 0 && k > bestW) {
          best = c;
          bestW = k;
        }
      out[oy * w + ox] = best;
    }
  return { w, h, pixels: out };
}
