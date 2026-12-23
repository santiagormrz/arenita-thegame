import { hash2 } from '../pixel/shapes';
import type { GroundStyle } from './zones';

/**
 * Pinta el suelo de un nivel a partir de su colisión, píxel por píxel en coordenadas del mundo
 * (así los ladrillos y las juntas siguen de un tile al otro), con el estilo de los personajes:
 * contorno oscuro en toda la silueta, borde de vereda con brillo y juntas, ladrillos con luz
 * arriba a la izquierda y sombra abajo, que se oscurecen con la profundidad. Los tiles que salen
 * iguales se pintan una sola vez. Lógica pura (sin Phaser ni DOM).
 */

/** Lo que el pintor necesita saber del mapa. */
export interface GroundSource {
  cols: number;
  rows: number;
  tileSize: number;
  /** Máscara sólida (capas A|B) del tile, o null si está vacío. Índice y*tileSize+x. */
  solid(col: number, row: number): ArrayLike<number> | null;
  /** Máscara de plataforma atravesable del tile, o null. */
  top(col: number, row: number): ArrayLike<number> | null;
}

export interface PaintedGround {
  /** Cada tile distinto: tileSize² colores RGB (-1 = transparente). */
  tiles: Int32Array[];
  /** Índice de tile por celda (fila, columna); -1 = vacío. */
  data: number[][];
}

/** Profundidades (px bajo la superficie) del borde de vereda y del oscurecimiento. */
export const GROUND_BANDS = {
  /** Píxeles de vereda debajo del contorno de la superficie. */
  curb: 5,
  /** Separación de las juntas de la vereda. */
  jointEvery: 24,
  /** Desde acá los ladrillos se oscurecen un tono (con tramado en la transición). */
  shade1: 28,
  shade2: 52,
  shade3: 76,
  transition: 10,
  /** Más profundo que esto todo es igual (los tiles se repiten). */
  cap: 90,
} as const;

const BRICK_W16 = 16;
const BRICK_H8 = 8;
/** Período del patrón de variaciones de ladrillo (en ladrillos), para que se repitan los tiles. */
const BRICK_PERIOD_X = 4;
const BRICK_PERIOD_Y = 4;

export function paintGround(src: GroundSource, style: GroundStyle): PaintedGround {
  const T = src.tileSize;
  const width = src.cols * T;
  const height = src.rows * T;
  const solidMasks: (ArrayLike<number> | null)[] = [];
  const topMasks: (ArrayLike<number> | null)[] = [];
  for (let row = 0; row < src.rows; row++)
    for (let col = 0; col < src.cols; col++) {
      solidMasks.push(src.solid(col, row));
      topMasks.push(src.top(col, row));
    }
  const maskAt = (masks: (ArrayLike<number> | null)[], wx: number, wy: number): number => {
    const m = masks[Math.floor(wy / T) * src.cols + Math.floor(wx / T)];
    return m ? (m[(wy % T) * T + (wx % T)] ?? 0) : 0;
  };
  /** Sólido en el mundo; fuera del mapa a los costados y abajo cuenta como sólido (sin contorno en el borde). */
  const solidAt = (wx: number, wy: number): boolean => {
    if (wy < 0) return false;
    if (wx < 0 || wx >= width || wy >= height) return true;
    return maskAt(solidMasks, wx, wy) !== 0;
  };
  const topAt = (wx: number, wy: number): boolean => wx >= 0 && wy >= 0 && wx < width && wy < height && maskAt(topMasks, wx, wy) !== 0;

  const depth = new Int16Array(width);
  const topDepth = new Int16Array(width);
  const index = new Map<string, number>();
  const tiles: Int32Array[] = [];
  const data: number[][] = [];

  for (let row = 0; row < src.rows; row++) {
    const bufs: (Int32Array | null)[] = [];
    for (let col = 0; col < src.cols; col++) {
      const i = row * src.cols + col;
      bufs.push(solidMasks[i] || topMasks[i] ? new Int32Array(T * T).fill(-1) : null);
    }
    for (let y = 0; y < T; y++) {
      const wy = row * T + y;
      for (let col = 0; col < src.cols; col++) {
        const buf = bufs[col];
        const x0 = col * T;
        if (!buf) {
          depth.fill(0, x0, x0 + T);
          topDepth.fill(0, x0, x0 + T);
          continue;
        }
        for (let x = 0; x < T; x++) {
          const wx = x0 + x;
          let color = -1;
          if (solidAt(wx, wy)) {
            const d = depth[wx] ?? 0;
            color = solidColor(wx, wy, d, solidAt, style);
            depth[wx] = Math.min(GROUND_BANDS.cap, d + 1);
            topDepth[wx] = 0;
          } else {
            depth[wx] = 0;
            if (topAt(wx, wy)) {
              const d = topDepth[wx] ?? 0;
              color = plankColor(wx, wy, d, topAt, style);
              topDepth[wx] = d + 1;
            } else topDepth[wx] = 0;
          }
          buf[y * T + x] = color;
        }
      }
    }
    const line: number[] = [];
    for (const buf of bufs) {
      if (!buf) {
        line.push(-1);
        continue;
      }
      const key = hashTile(buf);
      let id = index.get(key);
      if (id === undefined) {
        id = tiles.length;
        index.set(key, id);
        tiles.push(buf);
      }
      line.push(id);
    }
    data.push(line);
  }
  return { tiles, data };
}

type Sampler = (wx: number, wy: number) => boolean;

function solidColor(wx: number, wy: number, d: number, solidAt: Sampler, s: GroundStyle): number {
  // Contorno: arriba (superficie), abajo (techos) y a los costados (paredes).
  if (d === 0 || !solidAt(wx, wy + 1) || !solidAt(wx - 1, wy) || !solidAt(wx + 1, wy)) return s.outline;
  const B = GROUND_BANDS;
  if (s.grass) {
    // Pasto: matas más largas y más cortas (borde dentado), con hojitas más claras.
    const bottom = grassDepth(wx);
    if (d <= bottom) {
      if (d === 1) return s.grass[0];
      const blade = hash2(wx, 5) > 0.6 && d < bottom - 1;
      if (d >= bottom - 1) return s.grass[2];
      return blade ? s.grass[0] : s.grass[1];
    }
    if (d === bottom + 1) return s.grass[3];
  } else if (d <= B.curb) {
    // Vereda: brillo arriba, sombra abajo, juntas cada tanto y alguna piedrita.
    if (wx % B.jointEvery === 0) return d === 1 ? s.curb[2] : s.joint;
    if (wx % B.jointEvery === 1 && d > 1) return s.curb[0];
    const speck = hash2(wx, wy * 7) > 0.92;
    if (s.speckle !== undefined && d > 1 && hash2(wx & 63, (wy & 63) + 64) > 0.9) return s.speckle;
    if (d === 1) return s.curb[0];
    if (d <= 3) return speck ? s.curb[2] : s.curb[1];
    if (d === 4) return speck ? s.curb[3] : s.curb[2];
    return s.curb[3];
  }
  if (!s.grass && d === B.curb + 1) return s.outline;
  // Paredes: canto iluminado a la izquierda, en sombra a la derecha.
  const leftEdge = !solidAt(wx - 2, wy) || !solidAt(wx - 3, wy);
  const rightEdge = !solidAt(wx + 2, wy) || !solidAt(wx + 3, wy);
  const shift = depthShift(d, wx, wy) + (rightEdge ? 1 : 0) - (leftEdge ? 1 : 0);
  return brickColor(wx, wy, shift, s);
}

/** Profundidad del pasto en la columna `wx` (se repite cada 64 px para que los tiles se repitan). */
export function grassDepth(wx: number): number {
  const clump = Math.floor(wx / 4) % 16;
  return GROUND_BANDS.curb + Math.floor(hash2(clump, 3) * 3);
}

/** Tonos a correr hacia lo oscuro según la profundidad, con tramado en las transiciones. */
function depthShift(d: number, wx: number, wy: number): number {
  const B = GROUND_BANDS;
  const dither = ((wx * 3 + wy * 5) % 4) / 4 + 0.125;
  let shift = 0;
  for (const edge of [B.shade1, B.shade2, B.shade3]) {
    const t = (d - edge) / B.transition;
    if (t >= 1 || (t > 0 && t > dither)) shift++;
  }
  return shift;
}

function brickColor(wx: number, wy: number, shift: number, s: GroundStyle): number {
  const BRICK_W = s.block?.w ?? BRICK_W16;
  const BRICK_H = s.block?.h ?? BRICK_H8;
  const row = Math.floor(wy / BRICK_H);
  const offset = (row % 2) * (BRICK_W / 2);
  const bx = (wx + offset) % BRICK_W;
  const by = wy % BRICK_H;
  const pick = (ramp: readonly number[], i: number) => ramp[Math.max(0, Math.min(ramp.length - 1, i))] ?? 0;
  if (by === BRICK_H - 1 || bx === BRICK_W - 1) return pick(s.mortar, shift);
  // Granito: puntitos sueltos (el patrón se repite cada 64 px).
  if (s.speckle !== undefined && by !== BRICK_H - 1 && bx !== BRICK_W - 1 && hash2(wx & 63, wy & 63) > 0.95) return s.speckle;
  // Cada ladrillo tiene su tono (el patrón se repite cada pocos ladrillos).
  const id = hash2(Math.floor((wx + offset) / BRICK_W) % BRICK_PERIOD_X, row % BRICK_PERIOD_Y);
  let tone = id < 0.25 ? 2 : id > 0.78 ? 0 : 1;
  if (by === 0 || bx === 0) tone -= 1;
  else if (by === BRICK_H - 2 || bx === BRICK_W - 2) tone += 1;
  // Grietas y manchitas sueltas.
  else if (hash2(bx + (id * 97) | 0, by + row % BRICK_PERIOD_Y) > 0.9) tone += 1;
  return pick(s.brick, tone + 1 + shift);
}

function plankColor(wx: number, wy: number, d: number, topAt: Sampler, s: GroundStyle): number {
  if (d === 0 || !topAt(wx, wy + 1) || !topAt(wx - 1, wy) || !topAt(wx + 1, wy)) return s.outline;
  // Tablas de 32 px con una separación y clavos.
  const seam = wx % 32;
  if (seam === 0) return s.outline;
  if (seam === 1) return s.plank[0];
  if ((seam === 4 || seam === 28) && d === 2) return s.plank[3];
  if (d === 1) return s.plank[0];
  if (d === 2) return s.plank[1];
  return hash2(wx >> 2, wy) > 0.8 ? s.plank[3] : s.plank[2];
}

/** Clave de un tile pintado (dos hashes FNV de 32 bits). */
function hashTile(buf: Int32Array): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < buf.length; i++) {
    const v = buf[i] ?? 0;
    h1 = Math.imul(h1 ^ v, 0x01000193);
    h2 = Math.imul(h2 ^ (v + i), 0x5bd1e995) ^ (h2 >>> 15);
  }
  return `${(h1 >>> 0).toString(36)}.${(h2 >>> 0).toString(36)}`;
}
