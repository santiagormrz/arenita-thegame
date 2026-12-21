import { Raster, type ColorFn } from './Raster';

/**
 * Lienzo que se dibuja en unidades lógicas pero rasteriza a `k` píxeles por unidad: las mismas
 * poses salen con el doble de resolución (formas más suaves, contorno más fino). `set`/`get`
 * siguen en píxeles reales (contorno y sombras); `dot`/`peek` trabajan en unidades.
 */
export class ScaledRaster extends Raster {
  constructor(
    readonly logicalWidth: number,
    readonly logicalHeight: number,
    readonly k: number,
  ) {
    super(logicalWidth * k, logicalHeight * k);
  }

  override get scale(): number {
    return this.k;
  }

  override blank(): Raster {
    return new ScaledRaster(this.logicalWidth, this.logicalHeight, this.k);
  }

  override dot(x: number, y: number, color: number): void {
    const x0 = Math.floor(x) * this.k;
    const y0 = Math.floor(y) * this.k;
    for (let j = 0; j < this.k; j++) for (let i = 0; i < this.k; i++) this.set(x0 + i, y0 + j, color);
  }

  override peek(x: number, y: number): number {
    return this.get(Math.floor(x) * this.k, Math.floor(y) * this.k);
  }

  /** Las coordenadas y los colores se evalúan en unidades lógicas (centro de cada píxel real). */
  override fill(x0: number, y0: number, x1: number, y1: number, inside: (px: number, py: number) => boolean, color: ColorFn): this {
    const k = this.k;
    for (let y = Math.max(0, Math.floor(y0 * k)); y <= Math.min(this.height - 1, Math.ceil(y1 * k)); y++) {
      for (let x = Math.max(0, Math.floor(x0 * k)); x <= Math.min(this.width - 1, Math.ceil(x1 * k)); x++) {
        const cx = (x + 0.5) / k;
        const cy = (y + 0.5) / k;
        if (inside(cx, cy)) this.set(x, y, typeof color === 'number' ? color : color(cx, cy));
      }
    }
    return this;
  }
}
