import { hash2 } from '../pixel/shapes';
import { compose, Raster } from '../pixel/Raster';
import { lit, litTone, type Ramp } from '../pixel/shading';
import { packTileset, type DecoTileset, type StampDef } from './tileset';
import type { GroundStyle } from './zones';

/**
 * Zona Costanera (Paraná al atardecer): paleta, figuras de decoración para Tiled
 * (baranda, faroles, bancos, lapachos, lancha, muelle…) y estilo del suelo.
 */
const PALETTE: number[] = [0x000000];
/** Agrega una rampa (claro → oscuro) a la paleta y devuelve sus índices. */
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
/** Hierro pintado de blanco (baranda, farol). */
const IRON = ramp(0xffffff, 0xf0ebe4, 0xd6cec6, 0xaea4a0, 0x857a7c);
/** Hierro oscuro (patas, tapa del farol). */
const DARK_IRON = ramp(0x8a8496, 0x625c70, 0x463f54, 0x332c40);
const LAMP = ramp(0xfffbe6, 0xffeaa0, 0xffcf6a, 0xf0a04a);
const WOOD = ramp(0xf0be86, 0xd29a64, 0xae7748, 0x875634, 0x643e28);
const BARK = ramp(0xa8846a, 0x86624e, 0x664838, 0x4a3328);
const PINK = ramp(0xffe0ee, 0xffb8d6, 0xf28cb8, 0xd2669c, 0xa44a7e);
const LEAF = ramp(0xb6dc7a, 0x88b85a, 0x619444, 0x456e36, 0x30502c);
const STONE = ramp(0xf6ecdc, 0xe0cfb8, 0xc2ad94, 0x9c8670, 0x766252);
const HULL = ramp(0xffffff, 0xf2efe8, 0xd2ccc2, 0xa8a196);
const RED = ramp(0xff8a74, 0xe0503f, 0xae3632);
const GLASS = ramp(0x9ad2f0, 0x5a96c8, 0x3a6a98);
const ROPE = ramp(0xe6d09a, 0xb89c66);

export const COSTANERA_PALETTE: readonly number[] = PALETTE;

const T = 16;
/** Compone capas (de atrás hacia adelante) con contorno entre ellas y en la silueta. */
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
/** Caja con luz arriba a la izquierda: brillo en el borde de arriba/izquierda, sombra abajo/derecha. */
const box = (l: Raster, x0: number, y0: number, x1: number, y1: number, rp: Ramp) =>
  l.fill(x0, y0, x1, y1, () => true, (x, y) => {
    if (y < y0 + 1 || x < x0 + 1) return tone(rp, 1);
    if (y > y1 - 1 || x > x1 - 1) return tone(rp, 3);
    return tone(rp, 2);
  });

function baranda(r: Raster): void {
  // Tramo de 32 px de hierro pintado de blanco: dos postes, pasamanos, barrote bajo y volutas.
  const base = r.height - 1;
  const rails = layerOf(r);
  rails.fill(0, base - 23, r.width - 1, base - 20, () => true, (_x, y) => tone(IRON, y - (base - 23)));
  rails.fill(0, base - 12, r.width - 1, base - 11, () => true, (_x, y) => (y === base - 12 ? tone(IRON, 2) : tone(IRON, 3)));
  rails.fill(0, base - 2, r.width - 1, base - 1, () => true, (_x, y) => (y === base - 2 ? tone(IRON, 2) : tone(IRON, 4)));
  const rings = layerOf(r);
  for (const cx of [9, 25]) {
    rings.ellipse(cx, base - 16, 3.6, 3.6, lit(cx, base - 16, 3.6, 3.6, IRON));
    rings.ellipse(cx, base - 16, 1.6, 1.6, 0);
    rings.fill(cx - 0.5, base - 10, cx + 0.5, base - 3, () => true, tone(IRON, 2));
  }
  const posts = layerOf(r);
  for (const x of [1, 17]) posts.fill(x, base - 24, x + 2, base, () => true, (px) => tone(IRON, px < x + 1 ? 1 : px < x + 2 ? 2 : 3));
  build(r, rails, rings, posts);
}

function farol(r: Raster): void {
  const cx = 8;
  const base = r.height - 1;
  const post = layerOf(r);
  post.fill(cx - 4, base - 5, cx + 4, base, () => true, (x, y) => (y < base - 4 ? tone(DARK_IRON, 0) : x < cx ? tone(DARK_IRON, 1) : tone(DARK_IRON, 2)));
  post.fill(cx - 1, 15, cx + 1, base - 5, () => true, (x) => tone(IRON, x < cx ? 1 : x < cx + 1 ? 2 : 3));
  post.fill(cx - 3, base - 30, cx + 3, base - 28, () => true, (x) => tone(IRON, x < cx ? 2 : 3));
  const lantern = layerOf(r);
  // Farol de vidrio iluminado: centro casi blanco, bordes naranja.
  lantern.polygon(
    [
      [cx - 5, 6],
      [cx + 5, 6],
      [cx + 3, 14],
      [cx - 3, 14],
    ],
    (x, y) => {
      const d = Math.abs(x - cx) / 5 + (y - 6) / 20;
      return tone(LAMP, d < 0.25 ? 0 : d < 0.5 ? 1 : d < 0.75 ? 2 : 3);
    },
  );
  const cap = layerOf(r);
  cap.polygon(
    [
      [cx - 6, 5],
      [cx, 1],
      [cx + 6, 5],
    ],
    lit(cx, 3, 6, 2.5, DARK_IRON),
  );
  cap.fill(cx - 3, 14, cx + 3, 15, () => true, tone(DARK_IRON, 1));
  build(r, post, lantern, cap);
}

function banco(r: Raster): void {
  const base = r.height - 1;
  const legs = layerOf(r);
  for (const x of [5, r.width - 8]) {
    legs.fill(x, base - 12, x + 2, base, () => true, (px) => tone(DARK_IRON, px < x + 1 ? 0 : 2));
    legs.fill(x - 1, base - 1, x + 3, base, () => true, tone(DARK_IRON, 2));
  }
  for (const x of [6, r.width - 7]) legs.fill(x, base - 26, x + 1, base - 13, () => true, (px) => tone(DARK_IRON, px < x + 1 ? 1 : 2));
  const slats = layerOf(r);
  box(slats, 2, base - 14, r.width - 3, base - 11, WOOD);
  for (const y of [base - 25, base - 20]) box(slats, 3, y, r.width - 4, y + 3, WOOD);
  // Vetas.
  for (let x = 6; x < r.width - 6; x += 7) {
    slats.set(x, base - 12, tone(WOOD, 3));
    slats.set(x + 3, base - 23, tone(WOOD, 3));
    slats.set(x + 1, base - 18, tone(WOOD, 3));
  }
  build(r, legs, slats);
}

function lapacho(r: Raster): void {
  const cx = r.width / 2;
  const base = r.height - 1;
  const trunk = layerOf(r);
  trunk.segment([cx, base], [cx - 1, base - 42], 3.2, (x, y) => (hash2(x | 0, (y / 3) | 0) > 0.75 ? tone(BARK, 3) : tone(BARK, x < cx - 1.5 ? 0 : x < cx + 0.5 ? 1 : 2)));
  trunk.segment([cx - 1, base - 36], [cx - 15, base - 56], 2, (x) => tone(BARK, x < cx - 8 ? 1 : 2));
  trunk.segment([cx, base - 38], [cx + 16, base - 60], 2, tone(BARK, 2));
  trunk.segment([cx - 1, base - 42], [cx + 2, base - 66], 1.6, tone(BARK, 1));
  // Copa de flores rosas en racimos, cada uno con su luz y su sombra.
  const blobs: [number, number, number][] = [
    [cx - 18, 40, 12],
    [cx + 19, 38, 13],
    [cx, 32, 19],
    [cx - 9, 20, 14],
    [cx + 10, 22, 14],
    [cx, 12, 11],
  ];
  const crown = layerOf(r);
  blobs.forEach(([bx, by, rad]) => {
    const l = crown;
    l.ellipse(bx, by, rad, rad * 0.78, (x, y) => {
      const n = hash2(Math.floor(x / 2), Math.floor(y / 2));
      const t = litTone(x, y, bx - 1, by - 1, rad, rad * 0.78, PINK);
      // Florcitas sueltas más claras y huecos más oscuros.
      if (n > 0.9) return tone(PINK, 0);
      if (n < 0.08) return tone(PINK, 4);
      return t;
    });
  });
  build(r, trunk, crown);
}

function arbusto(r: Raster): void {
  const base = r.height - 1;
  const parts = (
    [
      [9, 7],
      [26, 6],
      [18, 9],
    ] as const
  ).map(([x, rad]) => {
    const l = layerOf(r);
    l.ellipse(x, base - rad + 1, rad, rad, (px, py) => (hash2(px | 0, py | 0) > 0.88 ? tone(LEAF, 0) : litTone(px, py, x - 1, base - rad, rad, rad, LEAF)));
    return l;
  });
  build(r, ...parts);
}

function pasto(variant: number) {
  return (r: Raster): void => {
    const base = r.height - 1;
    for (let i = 0; i < 6; i++) {
      const x = 2 + i * 2 + (variant ? 1 : 0);
      const h = 3 + Math.floor(hash2(i, variant + 3) * 5);
      for (let k = 0; k < h; k++) r.set(x + (k > h / 2 ? (i % 2 ? 1 : -1) : 0), base - k, tone(LEAF, k > h - 2 ? 0 : k > h / 2 ? 1 : 2));
    }
  };
}

function lancha(r: Raster): void {
  const w = r.width;
  const water = r.height - 7;
  const hull = layerOf(r);
  hull.polygon(
    [
      [2, water - 8],
      [w - 2, water - 12],
      [w - 10, water + 5],
      [10, water + 5],
    ],
    (x, y) => {
      if (y > water - 4 && y < water - 1) return tone(RED, x < w / 2 ? 1 : 2);
      if (y <= water - 4) return tone(HULL, y < water - 8 ? 0 : 1);
      return tone(HULL, y > water + 2 ? 3 : 2);
    },
  );
  const cabin = layerOf(r);
  box(cabin, 28, water - 20, 52, water - 9, HULL);
  cabin.fill(28, water - 21, 52, water - 19, () => true, (x) => tone(RED, x < 40 ? 1 : 2));
  const windows = layerOf(r);
  for (const x0 of [31, 38, 45]) windows.fill(x0, water - 16, x0 + 4, water - 12, () => true, (x, y) => tone(GLASS, x + y < x0 + water - 14 ? 0 : 1));
  const rope = layerOf(r);
  rope.segment([4, water - 7], [0, water - 2], 0.6, tone(ROPE, 0));
  build(r, rope, hull, cabin);
  r.draw(windows);
}

function muelle(r: Raster): void {
  const deck = layerOf(r);
  deck.fill(0, 0, r.width - 1, 4, () => true, (x, y) => (x % 8 === 7 ? tone(WOOD, 4) : tone(WOOD, y === 0 ? 0 : y < 3 ? 1 : 3)));
  const post = layerOf(r);
  post.fill(5, 5, 10, r.height - 1, () => true, (x, y) => (hash2(x, (y / 4) | 0) > 0.85 ? tone(WOOD, 4) : tone(WOOD, x < 7 ? 1 : x < 9 ? 2 : 3)));
  build(r, post, deck);
}

function piedras(r: Raster): void {
  const base = r.height - 1;
  const a = layerOf(r);
  a.ellipse(9, base - 3, 8, 5, lit(8, base - 5, 8, 5, STONE));
  const b = layerOf(r);
  b.ellipse(22, base - 2, 6, 4, lit(21, base - 4, 6, 4, STONE, -0.2));
  build(r, a, b);
}

const DEFS: readonly StampDef[] = [
  { name: 'baranda', w: 2, h: 2, draw: baranda },
  { name: 'farol', w: 1, h: 5, draw: farol },
  { name: 'banco', w: 3, h: 2, draw: banco },
  { name: 'lapacho', w: 5, h: 6, draw: lapacho },
  { name: 'arbusto', w: 2, h: 1, draw: arbusto },
  { name: 'pasto', w: 1, h: 1, draw: pasto(0) },
  { name: 'pasto2', w: 1, h: 1, draw: pasto(1) },
  { name: 'lancha', w: 4, h: 2, draw: lancha },
  { name: 'muelle', w: 1, h: 3, draw: muelle },
  { name: 'piedras', w: 2, h: 1, draw: piedras },
];

let cached: DecoTileset | null = null;

/** Tileset de decoración de la Costanera (16 columnas de tiles de 16 px). */
export function costaneraTileset(): DecoTileset {
  cached ??= packTileset('costanera', 16, T, COSTANERA_PALETTE, DEFS);
  return cached;
}

export type CostaneraStamp = (typeof DEFS)[number]['name'];

// ---------------------------------------------------------------------------
// Suelo (se dibuja a partir de la colisión) y fondo.

/** Suelo de la Costanera: vereda de piedra clara sobre la barranca de ladrillo; muelles de madera. */
export const COSTANERA_GROUND: GroundStyle = {
  outline: 0x2b1d2e,
  curb: [0xfff4e2, 0xeedfc8, 0xd6c2a6, 0xb39c82],
  joint: 0x9a8270,
  brick: [0xd48e64, 0xb47050, 0x985a40, 0x7c4734, 0x643829, 0x4c2b23],
  mortar: [0x6e4434, 0x5a372c, 0x482c26, 0x3a2420],
  plank: [0xe8b47e, 0xcc9662, 0xa8764a, 0x7a5032],
};

/** Fondo al atardecer (de arriba hacia abajo y de lejos a cerca). RGB. */
export const COSTANERA_SKY = {
  gradient: [0x3d2e6b, 0x7a4b8e, 0xd66f86, 0xf6a46b, 0xffd28a],
  sun: 0xfff0b0,
  sunGlow: 0xffc778,
  cloud: 0xf7b9a0,
  cloudShade: 0xd98a88,
  /** Islas del otro lado del río. */
  islands: 0x5a4a78,
  islandsLight: 0x6f5a88,
  river: 0x6a6fa8,
  riverLight: 0xf2b38a,
  /** Barranca y árboles cercanos. */
  trees: 0x3f3a5e,
  treesLight: 0x524a70,
  water: 0x4a7fa8,
  /** Fondo del río visto desde abajo del agua (de la superficie hacia el lecho). */
  waterDeep: [0x3b6c98, 0x325d88, 0x2a4f78, 0x234268],
  waterSurface: 0xbfe6ff,
} as const;
