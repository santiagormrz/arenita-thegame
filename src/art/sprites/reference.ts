import { downscaleGrid } from './downscale';
import { Raster } from '../pixel/Raster';
import type { ReferenceFrame, ReferenceSheet } from './data/referenceFrames';

/**
 * Hojas de personajes a partir de los cuadros de la referencia (docs/referencias/personajes.webp,
 * extraídos por scripts/reference/extract_characters.py). Todo mirando a la derecha; un píxel
 * de la referencia = un píxel del mundo.
 */

/** Cómo se ubica un cuadro de la referencia dentro del cuadro del juego. */
export interface PlaceOptions {
  /** En el aire: se centra en el cuerpo en vez de apoyarlo en el piso. */
  air?: boolean;
  /** Patas para arriba (caída). */
  flipY?: boolean;
}

export interface ReferenceLayout {
  frameWidth: number;
  frameHeight: number;
  /** Centro físico del personaje en el cuadro. */
  originX: number;
  originY: number;
  /** Primera fila debajo de las patas (piso físico). */
  ground: number;
}

const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Base64 → bytes, sin depender de `atob` ni de `Buffer` (corre igual en el navegador y en Node). */
export function decodeBase64(text: string): Uint8Array {
  const clean = text.replace(/=+$/, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let bits = 0;
  let value = 0;
  let o = 0;
  for (const ch of clean) {
    const v = BASE64.indexOf(ch);
    if (v < 0) throw new Error(`Carácter base64 inválido: ${ch}`);
    value = (value << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[o++] = (value >> bits) & 0xff;
    }
  }
  return out;
}

/** Recorte decodificado: índices de paleta (0 = transparente). */
export interface DecodedFrame {
  readonly ref: ReferenceFrame;
  readonly pixels: Uint8Array;
}

export function decodeFrame(ref: ReferenceFrame): DecodedFrame {
  const pixels = decodeBase64(ref.data);
  if (pixels.length !== ref.w * ref.h) throw new Error(`${ref.name}: ${pixels.length} píxeles, se esperaban ${ref.w * ref.h}`);
  return { ref, pixels };
}

/** El recorte achicado a `scale` (la cabeza y el centro se escalan con él). */
function scaleFrame(f: DecodedFrame, scale: number, outline: number): DecodedFrame {
  if (scale >= 1) return f;
  const g = downscaleGrid({ w: f.ref.w, h: f.ref.h, pixels: f.pixels }, scale, outline);
  const kx = g.w / f.ref.w;
  const ky = g.h / f.ref.h;
  const head: [number, number] = [Math.round(f.ref.head[0] * kx), Math.round(f.ref.head[1] * ky)];
  return { ref: { ...f.ref, w: g.w, h: g.h, cx: f.ref.cx * kx, below: Math.round(f.ref.below * ky), head }, pixels: g.pixels };
}

/** Caja de los píxeles visibles de un recorte. */
function bounds(f: DecodedFrame): { x0: number; y0: number; x1: number; y1: number } {
  const { w, h } = f.ref;
  let x0 = w;
  let y0 = h;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (f.pixels[y * w + x] === 0) continue;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  return { x0, y0, x1, y1 };
}

/**
 * Coloca los cuadros de una hoja de la referencia. El ancla horizontal es la cabeza (lo más
 * estable al correr): cada cuadro se corre para que su cabeza quede a la misma distancia del
 * centro físico que en el cuadro `pivot` (de pie), donde el cuerpo queda centrado.
 */
export class ReferenceSprites {
  private readonly frames = new Map<string, DecodedFrame>();
  /** Distancia horizontal cabeza → centro del cuerpo, medida en el cuadro de pie. */
  private readonly headToCenter: number;

  constructor(
    readonly sheet: ReferenceSheet,
    readonly layout: ReferenceLayout,
    pivot: string,
    /** Escala del dibujo respecto de la referencia (menor que 1 = más chico; ver `downscale.ts`). */
    scale = 1,
  ) {
    const outline = darkest(sheet.palette);
    for (const ref of sheet.frames) this.frames.set(ref.name, scaleFrame(decodeFrame(ref), scale, outline));
    const p = this.get(pivot);
    const b = bounds(p);
    this.headToCenter = p.ref.head[0] - (b.x0 + b.x1 + 1) / 2;
  }

  get(name: string): DecodedFrame {
    const f = this.frames.get(name);
    if (!f) throw new Error(`No hay cuadro ${name} en la referencia`);
    return f;
  }

  /** Esquina superior izquierda del recorte dentro del cuadro del juego. */
  offset(name: string, opts: PlaceOptions = {}): [number, number] {
    const f = this.get(name);
    const { originX, originY, ground } = this.layout;
    const x = Math.round(originX + this.headToCenter - f.ref.head[0]);
    if (opts.air) {
      const b = bounds(f);
      return [x, Math.round(originY - (b.y0 + b.y1 + 1) / 2)];
    }
    // Apoyado: la fila más baja del dibujo (la pata que pisa) queda justo sobre el piso físico.
    return [x, ground - 1 - bounds(f).y1];
  }

  /** El recorte dentro de un cuadro del juego. */
  place(name: string, opts: PlaceOptions = {}): Raster {
    const f = this.get(name);
    const { frameWidth, frameHeight } = this.layout;
    const out = new Raster(frameWidth, frameHeight);
    const [ox, oy] = this.offset(name, opts);
    const { w, h } = f.ref;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const c = f.pixels[y * w + x] ?? 0;
        if (c === 0) continue;
        const sy = opts.flipY ? h - 1 - y : y;
        out.set(ox + x, oy + sy, c);
      }
    return out;
  }

  /** Centro de la cabeza (px del cuadro del juego) cuando el recorte se ubica con `opts`. */
  head(name: string, opts: PlaceOptions = {}): [number, number] {
    const f = this.get(name);
    const [ox, oy] = this.offset(name, opts);
    const hy = opts.flipY ? f.ref.h - 1 - f.ref.head[1] : f.ref.head[1];
    return [ox + f.ref.head[0], oy + hy];
  }

  /**
   * Bolita: un disco de pelaje tomado del lomo de `source`, girado `angle` radianes, con
   * contorno y sombra abajo a la derecha. Así el pelaje (y las manchas) ruedan con el cuerpo.
   */
  ball(source: string, angle: number, radius: number): Raster {
    const f = this.get(source);
    const { frameWidth, frameHeight, originX, originY } = this.layout;
    const out = new Raster(frameWidth, frameHeight);
    const b = bounds(f);
    // Centro del lomo: a media altura del cuerpo, un poco detrás del centro.
    const sx = (b.x0 + b.x1) / 2 - 2;
    const sy = b.y0 + (b.y1 - b.y0) * 0.5;
    const pal = this.sheet.palette;
    const outline = darkest(pal);
    const shade = shadeTable(pal);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const fur = (dx: number, dy: number): number => {
      // El disco cubre más que el lomo: se comprime para tomar solo pelaje.
      const k = 0.55;
      const rx = (dx * cos - dy * sin) * k;
      const ry = (dx * sin + dy * cos) * k;
      for (let grow = 0; grow < 6; grow++) {
        const x = Math.round(sx + rx * (1 + grow * 0.1));
        const y = Math.round(sy + ry * (1 + grow * 0.1));
        if (x >= 0 && y >= 0 && x < f.ref.w && y < f.ref.h) {
          const c = f.pixels[y * f.ref.w + x] ?? 0;
          if (c !== 0 && c !== outline) return c;
        }
      }
      return shade[outline] ?? outline;
    };
    for (let y = 0; y < frameHeight; y++)
      for (let x = 0; x < frameWidth; x++) {
        const dx = x + 0.5 - originX;
        const dy = y + 0.5 - originY;
        const d = Math.hypot(dx, dy);
        if (d > radius) continue;
        if (d > radius - 1.2) {
          out.set(x, y, outline);
          continue;
        }
        const c = fur(dx, dy);
        // Luz de arriba a la izquierda.
        const lit = (dx + dy) / radius;
        out.set(x, y, lit > 0.55 ? (shade[c] ?? c) : c);
      }
    return out;
  }
}

/** Índice del color más oscuro (contorno). */
export function darkest(palette: readonly number[]): number {
  let best = 1;
  let bestLuma = Infinity;
  for (let i = 1; i < palette.length; i++) {
    const l = luma(palette[i] ?? 0);
    if (l < bestLuma) {
      bestLuma = l;
      best = i;
    }
  }
  return best;
}

/** Para cada color, el de la paleta más parecido a una versión ~25 % más oscura. */
export function shadeTable(palette: readonly number[]): number[] {
  const rgb = (c: number): [number, number, number] => [(c >> 16) & 0xff, (c >> 8) & 0xff, c & 0xff];
  return palette.map((c, i) => {
    if (i === 0) return 0;
    const [r, g, b] = rgb(c).map((v) => v * 0.75) as [number, number, number];
    let best = i;
    let bestD = Infinity;
    for (let j = 1; j < palette.length; j++) {
      if (j === i) continue;
      const [r2, g2, b2] = rgb(palette[j] ?? 0);
      const d = (r - r2) ** 2 + (g - g2) ** 2 + (b - b2) ** 2;
      if (d < bestD && luma(palette[j] ?? 0) < luma(c)) {
        bestD = d;
        best = j;
      }
    }
    return best;
  });
}

function luma(c: number): number {
  return 0.299 * ((c >> 16) & 0xff) + 0.587 * ((c >> 8) & 0xff) + 0.114 * (c & 0xff);
}

/**
 * Punto más adelantado (a la derecha) de un cuadro entre dos alturas relativas: sirve para
 * ubicar una mano o el hocico.
 */
export function frontmost(r: Raster, fromY: number, toY: number): [number, number] {
  let best: [number, number] = [0, fromY];
  for (let y = Math.max(0, Math.floor(fromY)); y <= Math.min(r.height - 1, Math.ceil(toY)); y++)
    for (let x = r.width - 1; x > best[0]; x--)
      if (r.get(x, y) !== 0) {
        best = [x, y];
        break;
      }
  return best;
}
