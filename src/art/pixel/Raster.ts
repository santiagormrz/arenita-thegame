/**
 * Lienzo de píxeles indexados (0 = transparente) para dibujar sprites por código.
 * Las formas se evalúan en el centro de cada píxel. Lógica pura, sin DOM.
 */
export type ColorFn = number | ((x: number, y: number) => number);

export type Point = readonly [number, number];

export class Raster {
  readonly data: Uint8Array;

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.data = new Uint8Array(width * height);
  }

  /** Píxeles reales por unidad de dibujo (1 en un Raster común). */
  get scale(): number {
    return 1;
  }

  /** Un lienzo vacío del mismo tipo y tamaño. */
  blank(): Raster {
    return new Raster(this.width, this.height);
  }

  /** Pinta una unidad de dibujo (en un lienzo escalado, un bloque de scale×scale). */
  dot(x: number, y: number, color: number): void {
    this.set(x, y, color);
  }

  /** Color en una unidad de dibujo. */
  peek(x: number, y: number): number {
    return this.get(x, y);
  }

  get(x: number, y: number): number {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return 0;
    return this.data[y * this.width + x] ?? 0;
  }

  set(x: number, y: number, color: number): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    this.data[y * this.width + x] = color;
  }

  /** Pinta los píxeles donde `inside` es verdadero dentro de la caja. */
  fill(x0: number, y0: number, x1: number, y1: number, inside: (px: number, py: number) => boolean, color: ColorFn): this {
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(this.height - 1, Math.ceil(y1)); y++) {
      for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(this.width - 1, Math.ceil(x1)); x++) {
        const cx = x + 0.5;
        const cy = y + 0.5;
        if (inside(cx, cy)) this.set(x, y, typeof color === 'number' ? color : color(cx, cy));
      }
    }
    return this;
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, color: ColorFn): this {
    return this.fill(cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, color);
  }

  /** Segmento grueso con extremos redondeados. */
  segment(a: Point, b: Point, radius: number, color: ColorFn): this {
    const [ax, ay] = a;
    const [bx, by] = b;
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy || 1;
    return this.fill(
      Math.min(ax, bx) - radius - 1,
      Math.min(ay, by) - radius - 1,
      Math.max(ax, bx) + radius + 1,
      Math.max(ay, by) + radius + 1,
      (x, y) => {
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len2));
        return Math.hypot(x - (ax + dx * t), y - (ay + dy * t)) <= radius;
      },
      color,
    );
  }

  /** Polígono (regla par-impar). */
  polygon(points: readonly Point[], color: ColorFn): this {
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    return this.fill(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (x, y) => pointInPolygon(x, y, points), color);
  }

  /** Curva Bézier cúbica gruesa (radio interpolado de r0 a r1). */
  bezier(p: readonly [Point, Point, Point, Point], r0: number, r1: number, color: ColorFn, steps = 24): this {
    let prev = bezierPoint(p, 0);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const cur = bezierPoint(p, t);
      this.segment(prev, cur, r0 + (r1 - r0) * t, color);
      prev = cur;
    }
    return this;
  }

  /** Copia los píxeles no transparentes de `src` encima de este lienzo. */
  draw(src: Raster): this {
    for (let i = 0; i < src.data.length; i++) {
      const c = src.data[i] ?? 0;
      if (c !== 0) this.data[i] = c;
    }
    return this;
  }

  /** Píxeles transparentes de `this` adyacentes (4 vecinos) a píxeles pintados. */
  ring(): Raster {
    const out = new Raster(this.width, this.height);
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.get(x, y) !== 0) continue;
        if (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1)) out.set(x, y, 1);
      }
    }
    return out;
  }

  /** Reemplaza colores en el borde inferior de la figura (sombra de 1 px). */
  shadeBottom(shadeOf: Readonly<Record<number, number>>): this {
    const copy = this.data.slice();
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const c = copy[y * this.width + x] ?? 0;
        const below = y + 1 < this.height ? (copy[(y + 1) * this.width + x] ?? 0) : 0;
        const shade = shadeOf[c];
        if (c !== 0 && below === 0 && shade !== undefined) this.set(x, y, shade);
      }
    }
    return this;
  }

  /** Espejo horizontal. */
  flipped(): Raster {
    const out = new Raster(this.width, this.height);
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) out.set(this.width - 1 - x, y, this.get(x, y));
    }
    return out;
  }
}

export function pointInPolygon(x: number, y: number, pts: readonly Point[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const pi = pts[i];
    const pj = pts[j];
    if (!pi || !pj) continue;
    const [xi, yi] = pi;
    const [xj, yj] = pj;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function bezierPoint(p: readonly [Point, Point, Point, Point], t: number): Point {
  const u = 1 - t;
  const [a, b, c, d] = p;
  return [
    u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
    u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
  ];
}

/**
 * Compone capas (partes del personaje) con contorno: cada parte con `outline` dibuja
 * su borde por encima de lo anterior (separa una pata del cuerpo), y al final se
 * contornea toda la silueta.
 */
export function compose(width: number, height: number, parts: readonly { layer: Raster; outline: boolean }[], outlineColor: number): Raster {
  // Con capas escaladas, la salida es del mismo tipo (y el contorno queda de 1 píxel real).
  const out = parts[0]?.layer.blank() ?? new Raster(width, height);
  for (const { layer, outline } of parts) {
    if (outline) {
      const ring = layer.ring();
      for (let i = 0; i < ring.data.length; i++) {
        if (ring.data[i] && out.data[i]) out.data[i] = outlineColor;
      }
    }
    out.draw(layer);
  }
  const silhouette = out.ring();
  for (let i = 0; i < silhouette.data.length; i++) {
    if (silhouette.data[i]) out.data[i] = outlineColor;
  }
  return out;
}
