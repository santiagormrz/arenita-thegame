import type { Raster } from './pixel/Raster';

/** Paleta: índice → color 0xRRGGBB. El índice 0 es siempre transparente. */
export type Palette = readonly number[];

export interface SpriteFrame {
  name: string;
  raster: Raster;
  /** Centro de la cabeza en este cuadro (unidades del mundo, relativas al cuadro), para accesorios. */
  head?: readonly [number, number];
}

/** Duración de cada cuadro de una animación, en pasos de simulación. */
export type FrameTiming =
  /** Siempre la misma duración. */
  | { kind: 'fixed'; frames: number }
  /** Más rápido cuanto mayor la velocidad: max(min, floor(base - |velocidad|)). */
  | { kind: 'speed'; base: number; min: number };

export interface AnimationDef {
  frames: readonly string[];
  timing: FrameTiming;
  /** Duración propia por cuadro (pisa a `timing`; útil para parpadeos). */
  durations?: readonly number[];
  /** Al terminar vuelve a `loopFrom` (0 por defecto); si es false queda en el último cuadro. */
  loop: boolean;
  loopFrom?: number;
}

/** Todo lo necesario para dibujar y animar un personaje. */
export interface SheetSpec {
  key: string;
  frameWidth: number;
  frameHeight: number;
  /** Píxel del cuadro que coincide con el centro físico del personaje. */
  originX: number;
  originY: number;
  /** Píxeles del dibujo por píxel del mundo (2 = dibujado a 2×, se muestra a escala 0,5). */
  density?: number;
  palette: Palette;
  frames: readonly SpriteFrame[];
  animations: Readonly<Record<string, AnimationDef>>;
}

export interface FrameRect {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PackedSheet {
  width: number;
  height: number;
  /** RGBA 8 bits por canal. */
  rgba: Uint8ClampedArray;
  frames: FrameRect[];
}

export const SHEET_COLUMNS = 8;

/** Acomoda los cuadros en una grilla de `SHEET_COLUMNS` columnas y los convierte a RGBA. */
export function packSheet(spec: SheetSpec): PackedSheet {
  const { frameWidth: fw, frameHeight: fh } = spec;
  const cols = SHEET_COLUMNS;
  const rows = Math.max(1, Math.ceil(spec.frames.length / cols));
  const width = cols * fw;
  const height = rows * fh;
  const rgba = new Uint8ClampedArray(width * height * 4);
  const frames: FrameRect[] = [];

  spec.frames.forEach((frame, i) => {
    const ox = (i % cols) * fw;
    const oy = Math.floor(i / cols) * fh;
    frames.push({ name: frame.name, x: ox, y: oy, w: fw, h: fh });
    for (let y = 0; y < fh; y++) {
      for (let x = 0; x < fw; x++) {
        const index = frame.raster.get(x, y);
        if (index === 0) continue;
        const color = spec.palette[index];
        if (color === undefined) throw new Error(`Color ${index} fuera de la paleta en ${frame.name}`);
        const p = ((oy + y) * width + ox + x) * 4;
        rgba[p] = (color >> 16) & 0xff;
        rgba[p + 1] = (color >> 8) & 0xff;
        rgba[p + 2] = color & 0xff;
        rgba[p + 3] = 255;
      }
    }
  });

  return { width, height, rgba, frames };
}

/** Verifica que todas las animaciones referencien cuadros existentes. */
export function validateSheet(spec: SheetSpec): string[] {
  const names = new Set(spec.frames.map((f) => f.name));
  const errors: string[] = [];
  if (names.size !== spec.frames.length) errors.push('Nombres de cuadro duplicados');
  for (const [anim, def] of Object.entries(spec.animations)) {
    if (def.frames.length === 0) errors.push(`${anim}: sin cuadros`);
    if (def.durations && def.durations.length !== def.frames.length) errors.push(`${anim}: durations no coincide con frames`);
    for (const f of def.frames) if (!names.has(f)) errors.push(`${anim}: falta el cuadro ${f}`);
  }
  return errors;
}

/**
 * Cuadro de una animación de duración fija a los `t` pasos de empezada (para objetos y
 * enemigos, que no tienen un animador propio). Si no hace loop, queda en el último.
 */
export function frameAt(def: AnimationDef, t: number): string {
  const each = def.timing.kind === 'fixed' ? def.timing.frames : def.timing.base;
  const n = def.frames.length;
  let i = Math.floor(Math.max(0, t) / Math.max(1, each));
  if (i >= n) {
    if (!def.loop) i = n - 1;
    else {
      const from = def.loopFrom ?? 0;
      i = from + ((i - from) % (n - from));
    }
  }
  return def.frames[i] ?? def.frames[0] ?? '';
}
