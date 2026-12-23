import { hash2 } from '../pixel/shapes';
import { compose, Raster } from '../pixel/Raster';
import { lit, litTone, type Ramp } from '../pixel/shading';
import { packTileset, type DecoTileset, type StampDef } from './tileset';
import type { GroundStyle } from './zones';

/**
 * Zona Centro (calles del centro a la tarde): paleta, figuras de decoración para Tiled
 * (lapachos de vereda, faroles, kiosco de diarios, parada de colectivo, buzón, tacho, maceteros,
 * bicicleta, vallas, carteles de negocio…) y estilo del suelo (vereda de baldosas con cordón
 * sobre adoquines).
 */
const PALETTE: number[] = [0x000000];
function ramp(...colors: number[]): Ramp {
  const out: number[] = [];
  for (const c of colors) {
    out.push(PALETTE.length);
    PALETTE.push(c);
  }
  return out;
}
const tone = (r: Ramp, i: number): number => r[Math.max(0, Math.min(r.length - 1, i))] ?? 0;

const OUTLINE = ramp(0x2b1d2e)[0] ?? 1;
const IRON = ramp(0x6a7080, 0x4e5464, 0x383c4a, 0x262834);
const GLOBE = ramp(0xffffff, 0xfff6dc, 0xf0e0b8);
const BARK = ramp(0xa08a76, 0x7c6656, 0x5c4a40, 0x3e322c);
const LAPACHO = ramp(0xffd6ec, 0xf6a6d0, 0xe07ab4, 0xb8568e, 0x8a3e6c);
const LEAF = ramp(0xc4e486, 0x98c862, 0x6ea84a, 0x4e863c, 0x36622e);
const GREEN = ramp(0x8ee0a8, 0x3aa86a, 0x24804e, 0x185c38);
const RED = ramp(0xff9a82, 0xe8503f, 0xb3302f, 0x7c1f2a);
const YELLOW = ramp(0xfff0a0, 0xffd23f, 0xd8a628, 0x8c6a1a);
const BLUE = ramp(0xb8e0ff, 0x5aa0e0, 0x3a6eb0, 0x284c80);
const WHITE = ramp(0xffffff, 0xe8ecf2, 0xc4cad6);
const PAPER = ramp(0xfff8ea, 0xe8dcc6, 0xc4b496);
const STONE = ramp(0xe8e2d6, 0xc8c0b0, 0xa49a88, 0x7c7262);
const WOOD = ramp(0xe0a874, 0xb47c4e, 0x845634, 0x5c3a24);
const ORANGE = ramp(0xffd08a, 0xffa040, 0xd86a2a, 0x9c4a20);

export const CENTRO_PALETTE: readonly number[] = PALETTE;

const T = 16;
const build = (dst: Raster, ...parts: Raster[]) => {
  const out = compose(
    dst.width,
    dst.height,
    parts.map((layer) => ({ layer, outline: true })),
    OUTLINE,
  );
  for (let i = 0; i < out.data.length; i++) dst.data[i] = out.data[i] ?? 0;
};
const layerOf = (r: Raster) => new Raster(r.width, r.height);
const all = () => true;
const box = (l: Raster, x0: number, y0: number, x1: number, y1: number, rp: Ramp) =>
  l.fill(x0, y0, x1, y1, all, (x, y) => {
    if (y < y0 + 1 || x < x0 + 1) return tone(rp, 0);
    if (y > y1 - 1 || x > x1 - 1) return tone(rp, 2);
    return tone(rp, 1);
  });

function foliage(l: Raster, blobs: readonly (readonly [number, number, number])[], rp: Ramp): void {
  for (const [bx, by, rad] of blobs) {
    l.ellipse(bx, by, rad, rad * 0.8, (x, y) => {
      const n = hash2(Math.floor(x / 2), Math.floor(y / 2));
      if (n > 0.9) return tone(rp, 0);
      if (n < 0.07) return tone(rp, 4);
      return litTone(x, y, bx - 1, by - 1, rad, rad * 0.8, rp);
    });
  }
}

/** Lapacho rosado de vereda, con su cantero de hierro. */
function lapacho(r: Raster): void {
  const cx = r.width / 2;
  const base = r.height - 1;
  const trunk = layerOf(r);
  trunk.segment([cx, base - 3], [cx - 1, base - 40], 3, (x) => tone(BARK, x < cx - 1 ? 0 : x < cx + 1 ? 1 : 2));
  trunk.segment([cx - 1, base - 36], [cx - 16, base - 54], 1.8, tone(BARK, 1));
  trunk.segment([cx, base - 38], [cx + 15, base - 56], 1.8, tone(BARK, 2));
  const grate = layerOf(r);
  grate.fill(cx - 12, base - 3, cx + 12, base, all, (x, y) => ((x + y) % 3 === 0 ? tone(IRON, 0) : tone(IRON, 2)));
  const crown = layerOf(r);
  foliage(
    crown,
    [
      [cx - 20, 34, 12],
      [cx + 20, 32, 12],
      [cx - 8, 24, 15],
      [cx + 9, 22, 15],
      [cx, 14, 13],
    ],
    LAPACHO,
  );
  build(r, trunk, crown, grate);
}

/** Árbol de vereda verde (fresno) más chico. */
function fresno(r: Raster): void {
  const cx = r.width / 2;
  const base = r.height - 1;
  const trunk = layerOf(r);
  trunk.segment([cx, base - 3], [cx, base - 34], 2.5, (x) => tone(BARK, x < cx ? 1 : 2));
  const grate = layerOf(r);
  grate.fill(cx - 10, base - 3, cx + 10, base, all, (x, y) => ((x + y) % 3 === 0 ? tone(IRON, 0) : tone(IRON, 2)));
  const crown = layerOf(r);
  foliage(
    crown,
    [
      [cx - 9, 26, 10],
      [cx + 9, 24, 10],
      [cx, 14, 12],
    ],
    LEAF,
  );
  build(r, trunk, crown, grate);
}

/** Farol del centro: columna de hierro con dos brazos y faroles. */
function farola(r: Raster): void {
  const cx = 16;
  const base = r.height - 1;
  const post = layerOf(r);
  post.fill(cx - 3, base - 6, cx + 3, base, all, (x, y) => (y < base - 5 ? tone(IRON, 0) : x < cx ? tone(IRON, 1) : tone(IRON, 2)));
  post.fill(cx - 1, 14, cx + 1, base - 6, all, (x) => tone(IRON, x < cx ? 0 : x < cx + 1 ? 1 : 2));
  post.segment([cx, 16], [cx - 11, 12], 0.9, tone(IRON, 1));
  post.segment([cx, 16], [cx + 11, 12], 0.9, tone(IRON, 1));
  const globes = layerOf(r);
  for (const gx of [cx - 11, cx + 11]) globes.ellipse(gx, 8, 3.6, 4.2, lit(gx, 8, 3.6, 4.2, GLOBE));
  build(r, post, globes);
}

/** Kiosco de diarios y revistas, verde, con la persiana a medio subir. */
function kiosco(r: Raster): void {
  const w = r.width;
  const base = r.height - 1;
  const body = layerOf(r);
  box(body, 4, base - 40, w - 5, base, GREEN);
  const roof = layerOf(r);
  roof.polygon(
    [
      [0, base - 40],
      [8, base - 50],
      [w - 9, base - 50],
      [w - 1, base - 40],
    ],
    (_x, y) => (y < base - 47 ? tone(GREEN, 0) : tone(GREEN, 2)),
  );
  const detail = layerOf(r);
  // Ventana con revistas de colores y diarios colgados.
  detail.fill(8, base - 34, w - 9, base - 18, all, tone(IRON, 3));
  const colors = [RED, YELLOW, BLUE, WHITE, LAPACHO];
  for (let k = 0; k < 8; k++) {
    const x = 10 + k * 6;
    if (x > w - 14) break;
    const rp = colors[k % colors.length] ?? RED;
    detail.fill(x, base - 32, x + 4, base - 24, all, (_x, y) => (y < base - 30 ? tone(rp, 0) : tone(rp, 1)));
  }
  for (let x = 9; x < w - 9; x += 5) detail.fill(x, base - 22, x + 3, base - 19, all, tone(PAPER, 0));
  detail.fill(8, base - 16, w - 9, base - 4, all, (x) => (x % 3 === 0 ? tone(GREEN, 3) : tone(GREEN, 2)));
  build(r, body, roof);
  r.draw(detail);
}

/** Cartel de parada de colectivo (un poste con la placa y los números de las líneas). */
function parada(r: Raster): void {
  const cx = 8;
  const base = r.height - 1;
  const post = layerOf(r);
  post.fill(cx - 1, 14, cx, base, all, (x) => tone(IRON, x < cx ? 0 : 2));
  const sign = layerOf(r);
  box(sign, 1, 2, 14, 18, BLUE);
  const det = layerOf(r);
  // Un colectivito y rayitas de números.
  det.fill(4, 5, 11, 9, all, tone(WHITE, 0));
  det.set(5, 10, tone(IRON, 3));
  det.set(10, 10, tone(IRON, 3));
  for (let k = 0; k < 3; k++) det.fill(4, 12 + k * 2, 4 + 2 + ((k * 3) % 5), 12 + k * 2, all, tone(YELLOW, 1));
  build(r, post, sign);
  r.draw(det);
}

/** Buzón rojo. */
function buzon(r: Raster): void {
  const base = r.height - 1;
  const b = layerOf(r);
  b.fill(3, base - 22, 12, base - 3, all, (x) => tone(RED, x < 6 ? 0 : x < 10 ? 1 : 2));
  b.ellipse(7.5, base - 22, 4.5, 3, lit(6, base - 24, 4.5, 3, RED));
  b.fill(2, base - 3, 13, base, all, tone(RED, 3));
  const d = layerOf(r);
  d.fill(5, base - 18, 10, base - 17, all, tone(IRON, 3));
  d.fill(6, base - 13, 9, base - 10, all, tone(YELLOW, 1));
  build(r, b);
  r.draw(d);
}

/** Tacho de basura de vereda (de chapa, con tapa). */
function tacho(r: Raster): void {
  const base = r.height - 1;
  const b = layerOf(r);
  b.fill(3, base - 18, 12, base, all, (x, y) => (y % 4 === 0 ? tone(IRON, 2) : tone(IRON, x < 6 ? 0 : x < 10 ? 1 : 2)));
  b.fill(2, base - 21, 13, base - 18, all, (_x, y) => tone(IRON, y === base - 21 ? 0 : 2));
  build(r, b);
}

/** Macetero de cemento con una planta. */
function maceta(r: Raster): void {
  const w = r.width;
  const base = r.height - 1;
  const pot = layerOf(r);
  box(pot, 3, base - 12, w - 4, base, STONE);
  const plant = layerOf(r);
  foliage(
    plant,
    [
      [w / 2 - 6, base - 16, 6],
      [w / 2 + 6, base - 17, 6],
      [w / 2, base - 22, 7],
    ],
    LEAF,
  );
  build(r, plant, pot);
}

/** Bicicleta estacionada. */
function bici(r: Raster): void {
  const base = r.height - 1;
  const l = layerOf(r);
  for (const cx of [7, 24]) {
    for (let a = 0; a < 64; a++) {
      const t = (a / 64) * Math.PI * 2;
      l.set(Math.round(cx + Math.cos(t) * 6), Math.round(base - 7 + Math.sin(t) * 6), tone(IRON, 3));
    }
    l.set(cx, base - 7, tone(IRON, 1));
  }
  const frame = layerOf(r);
  frame.segment([7, base - 7], [14, base - 7], 0.7, tone(BLUE, 1));
  frame.segment([14, base - 7], [12, base - 16], 0.7, tone(BLUE, 1));
  frame.segment([12, base - 15], [22, base - 15], 0.7, tone(BLUE, 1));
  frame.segment([22, base - 15], [24, base - 7], 0.7, tone(BLUE, 1));
  frame.segment([22, base - 15], [14, base - 7], 0.7, tone(BLUE, 2));
  frame.segment([7, base - 7], [12, base - 15], 0.7, tone(BLUE, 2));
  frame.fill(10, base - 18, 14, base - 17, all, tone(IRON, 3));
  frame.segment([22, base - 15], [21, base - 19], 0.6, tone(IRON, 2));
  frame.fill(19, base - 20, 24, base - 19, all, tone(IRON, 3));
  r.draw(l);
  r.draw(frame);
}

/** Valla de obra a rayas. */
function valla(r: Raster): void {
  const w = r.width;
  const base = r.height - 1;
  const legs = layerOf(r);
  for (const x of [4, w - 6]) legs.fill(x, base - 16, x + 1, base, all, tone(WOOD, 2));
  const board = layerOf(r);
  board.fill(1, base - 18, w - 2, base - 11, all, (x, y) => (Math.floor((x + (base - y)) / 4) % 2 === 0 ? tone(ORANGE, 1) : tone(WHITE, 0)));
  build(r, legs, board);
}

/** Banco de plaza de madera con patas de hierro. */
function banco(r: Raster): void {
  const base = r.height - 1;
  const legs = layerOf(r);
  for (const x of [5, r.width - 8]) {
    legs.fill(x, base - 12, x + 2, base, all, (px) => tone(IRON, px < x + 1 ? 0 : 2));
    legs.fill(x, base - 24, x + 1, base - 13, all, tone(IRON, 1));
  }
  const slats = layerOf(r);
  box(slats, 2, base - 14, r.width - 3, base - 11, WOOD);
  for (const y of [base - 24, base - 19]) box(slats, 3, y, r.width - 4, y + 3, WOOD);
  build(r, legs, slats);
}

/** Cartel de negocio colgado de la pared (una tijera: peluquería). */
function cartel(r: Raster): void {
  const arm = layerOf(r);
  arm.fill(0, 3, 20, 4, all, tone(IRON, 1));
  const sign = layerOf(r);
  box(sign, 4, 6, 27, 22, YELLOW);
  const det = layerOf(r);
  det.ellipse(11, 17, 2.5, 2.5, tone(IRON, 3));
  det.ellipse(19, 17, 2.5, 2.5, tone(IRON, 3));
  det.ellipse(11, 17, 1.2, 1.2, tone(YELLOW, 1));
  det.ellipse(19, 17, 1.2, 1.2, tone(YELLOW, 1));
  det.segment([12, 15], [21, 9], 0.6, tone(IRON, 3));
  det.segment([18, 15], [9, 9], 0.6, tone(IRON, 3));
  build(r, arm, sign);
  r.draw(det);
}

const DEFS: readonly StampDef[] = [
  { name: 'lapacho', w: 4, h: 5, draw: lapacho },
  { name: 'fresno', w: 3, h: 4, draw: fresno },
  { name: 'kiosco', w: 4, h: 4, draw: kiosco },
  { name: 'farola', w: 2, h: 5, draw: farola },
  { name: 'parada', w: 1, h: 4, draw: parada },
  { name: 'banco', w: 3, h: 2, draw: banco },
  { name: 'cartel', w: 2, h: 2, draw: cartel },
  { name: 'bici', w: 2, h: 2, draw: bici },
  { name: 'valla', w: 2, h: 2, draw: valla },
  { name: 'maceta', w: 2, h: 2, draw: maceta },
  { name: 'buzon', w: 1, h: 2, draw: buzon },
  { name: 'tacho', w: 1, h: 2, draw: tacho },
];

let cached: DecoTileset | null = null;

/** Tileset de decoración del Centro (16 columnas de tiles de 16 px). */
export function centroTileset(): DecoTileset {
  cached ??= packTileset('centro', 16, T, CENTRO_PALETTE, DEFS);
  return cached;
}

/** Suelo del Centro: vereda de baldosas claras con cordón, y abajo adoquines grises. */
export const CENTRO_GROUND: GroundStyle = {
  outline: 0x2b1d2e,
  curb: [0xfaf2e2, 0xe6dac4, 0xc8b89e, 0xa49276],
  joint: 0x9a8a74,
  brick: [0xb8b0b8, 0xa29aa4, 0x8c8490, 0x76707c, 0x605a68, 0x4c4654],
  mortar: [0x5e5866, 0x4e4856, 0x403a48, 0x322e3a],
  plank: [0xe8b47e, 0xcc9662, 0xa8764a, 0x7a5032],
  block: { w: 20, h: 10 },
};
