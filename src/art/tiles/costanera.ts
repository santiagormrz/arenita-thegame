import { hash2 } from '../pixel/shapes';
import { compose, Raster } from '../pixel/Raster';
import { packTileset, type DecoTileset, type StampDef } from './tileset';

/**
 * Zona Costanera (Paraná al atardecer): paleta, figuras de decoración para Tiled
 * (baranda, faroles, bancos, lapachos, lancha, muelle…) y estilo del suelo.
 */
export const C = {
  clear: 0,
  outline: 1,
  iron: 2,
  ironLight: 3,
  ironDark: 4,
  lampGlow: 5,
  lampLight: 6,
  wood: 7,
  woodLight: 8,
  woodDark: 9,
  bark: 10,
  barkDark: 11,
  pink: 12,
  pinkLight: 13,
  pinkDark: 14,
  leaf: 15,
  leafDark: 16,
  grass: 17,
  grassLight: 18,
  stone: 19,
  stoneLight: 20,
  stoneDark: 21,
  hull: 22,
  hullShade: 23,
  stripe: 24,
  water: 25,
  rope: 26,
  white: 27,
} as const;

export const COSTANERA_PALETTE: readonly number[] = [
  0x000000, // transparente
  0x2b1d2e, // contorno
  0xe9e4dc, // baranda (hierro pintado de blanco)
  0xffffff, // baranda brillo
  0xb3a9a8, // baranda sombra
  0xffd27a, // luz del farol
  0xfff4c8, // luz brillante
  0x9b6a43, // madera
  0xc28d5c, // madera clara
  0x6b4630, // madera oscura
  0x7a5a48, // corteza
  0x523a30, // corteza oscura
  0xf28cb8, // lapacho
  0xffb8d6, // lapacho claro
  0xc8578d, // lapacho oscuro
  0x6c9a4a, // hoja
  0x47703a, // hoja oscura
  0x7fae4e, // pasto
  0xa8cf67, // pasto claro
  0xc9b29a, // piedra
  0xe3d2bd, // piedra clara
  0x9a8270, // piedra oscura
  0xf4f1ea, // casco de lancha
  0xc9c3ba, // casco sombra
  0xd9503f, // franja roja
  0x4a7fa8, // agua
  0xd8c08a, // soga
  0xffffff, // blanco
];

const T = 16;
const outlined = (r: Raster) => compose(r.width, r.height, [{ layer: r, outline: true }], C.outline);
const copyInto = (dst: Raster, src: Raster) => {
  for (let i = 0; i < src.data.length; i++) dst.data[i] = src.data[i] ?? 0;
};

function baranda(r: Raster): void {
  // Tramo de 32 px: dos postes y dos barrotes horizontales, hierro pintado de blanco.
  const l = new Raster(r.width, r.height);
  const base = r.height - 1;
  for (const x of [1, 17]) l.fill(x, base - 22, x + 2, base, () => true, (px) => (px < x + 1 ? C.ironLight : C.iron));
  l.fill(0, base - 22, r.width - 1, base - 20, () => true, (_x, y) => (y < base - 21 ? C.ironLight : C.iron));
  l.fill(0, base - 12, r.width - 1, base - 11, () => true, C.ironDark);
  // Volutas entre postes.
  for (const cx of [9, 25]) {
    l.ellipse(cx, base - 16, 3, 3, C.iron);
    l.ellipse(cx, base - 16, 1.5, 1.5, 0);
  }
  copyInto(r, outlined(l));
}

function farol(r: Raster): void {
  const l = new Raster(r.width, r.height);
  const cx = 8;
  const base = r.height - 1;
  l.fill(cx - 3, base - 4, cx + 3, base, () => true, C.ironDark);
  l.fill(cx - 1, 14, cx + 1, base - 4, () => true, (x) => (x < cx ? C.ironLight : C.iron));
  // Farol con vidrio iluminado.
  l.polygon(
    [
      [cx - 5, 5],
      [cx + 5, 5],
      [cx + 3, 14],
      [cx - 3, 14],
    ],
    (x, y) => (y < 7 ? C.ironDark : Math.abs(x - cx) < 2 ? C.lampLight : C.lampGlow),
  );
  l.fill(cx - 4, 2, cx + 4, 4, () => true, C.ironDark);
  l.set(cx, 1, C.ironDark);
  copyInto(r, outlined(l));
}

function banco(r: Raster): void {
  const l = new Raster(r.width, r.height);
  const base = r.height - 1;
  // Patas de hierro.
  for (const x of [5, r.width - 8]) l.fill(x, base - 12, x + 2, base, () => true, C.ironDark);
  // Asiento y respaldo de listones.
  l.fill(2, base - 13, r.width - 3, base - 11, () => true, (_x, y) => (y < base - 12 ? C.woodLight : C.wood));
  for (const y of [base - 24, base - 19]) l.fill(3, y, r.width - 4, y + 2, () => true, (_x, py) => (py < y + 1 ? C.woodLight : C.wood));
  for (const x of [6, r.width - 7]) l.fill(x, base - 25, x + 1, base - 13, () => true, C.ironDark);
  copyInto(r, outlined(l));
}

function lapacho(r: Raster): void {
  const l = new Raster(r.width, r.height);
  const cx = r.width / 2;
  const base = r.height - 1;
  // Tronco y ramas.
  l.segment([cx, base], [cx - 1, base - 40], 3, (x) => (x < cx - 1 ? C.bark : C.barkDark));
  l.segment([cx - 1, base - 36], [cx - 14, base - 54], 2, C.bark);
  l.segment([cx, base - 38], [cx + 15, base - 58], 2, C.barkDark);
  // Copa de flores rosas en racimos.
  const blobs: [number, number, number][] = [
    [cx, 30, 20],
    [cx - 18, 40, 13],
    [cx + 19, 38, 14],
    [cx - 8, 20, 14],
    [cx + 10, 22, 14],
  ];
  for (const [bx, by, rad] of blobs) {
    l.ellipse(bx, by, rad, rad * 0.75, (x, y) => {
      const n = hash2(Math.floor(x / 2), Math.floor(y / 2));
      if (y > by + rad * 0.35) return n < 0.5 ? C.pinkDark : C.pink;
      if (y < by - rad * 0.3 && n > 0.45) return C.pinkLight;
      return n < 0.12 ? C.pinkDark : C.pink;
    });
  }
  copyInto(r, outlined(l));
}

function arbusto(r: Raster): void {
  const l = new Raster(r.width, r.height);
  const base = r.height - 1;
  for (const [x, rad] of [
    [9, 7],
    [18, 9],
    [26, 6],
  ] as const)
    l.ellipse(x, base - rad + 1, rad, rad, (px, py) => (py > base - 4 || hash2(Math.floor(px / 2), Math.floor(py / 2)) < 0.25 ? C.leafDark : C.leaf));
  copyInto(r, outlined(l));
}

function pasto(variant: number) {
  return (r: Raster): void => {
    const base = r.height - 1;
    for (let i = 0; i < 6; i++) {
      const x = 2 + i * 2 + (variant ? 1 : 0);
      const h = 3 + Math.floor(hash2(i, variant + 3) * 5);
      for (let k = 0; k < h; k++) r.set(x + (k > h / 2 ? (i % 2 ? 1 : -1) : 0), base - k, k > h - 2 ? C.grassLight : C.grass);
    }
  };
}

function lancha(r: Raster): void {
  const l = new Raster(r.width, r.height);
  const w = r.width;
  const water = r.height - 7;
  // Casco.
  l.polygon(
    [
      [2, water - 8],
      [w - 2, water - 12],
      [w - 10, water + 5],
      [10, water + 5],
    ],
    (_x, y) => (y > water + 1 ? C.hullShade : y > water - 4 && y < water - 1 ? C.stripe : C.hull),
  );
  // Cabina.
  l.fill(28, water - 20, 52, water - 9, () => true, (x, y) => (y < water - 18 ? C.stripe : x > 44 && y < water - 13 ? C.water : C.hull));
  // Soga al muelle.
  l.segment([4, water - 7], [0, water - 2], 0.6, C.rope);
  copyInto(r, outlined(l));
}

function muelle(r: Raster): void {
  const l = new Raster(r.width, r.height);
  l.fill(0, 0, r.width - 1, 3, () => true, (_x, y) => (y === 0 ? C.woodLight : C.wood));
  l.fill(5, 4, 9, r.height - 1, () => true, (x) => (x < 7 ? C.wood : C.woodDark));
  copyInto(r, outlined(l));
}

function piedras(r: Raster): void {
  const l = new Raster(r.width, r.height);
  const base = r.height - 1;
  l.ellipse(9, base - 3, 8, 5, (_x, y) => (y < base - 5 ? C.stoneLight : C.stone));
  l.ellipse(22, base - 2, 6, 4, (_x, y) => (y < base - 3 ? C.stone : C.stoneDark));
  copyInto(r, outlined(l));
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

/** Colores del suelo según la profundidad bajo la superficie (px). RGB. */
export const COSTANERA_GROUND = {
  /** Borde de vereda (piedra clara) y pasto. */
  edge: 0xe8d9c2,
  edgeShade: 0xc8b49a,
  /** Relleno: ladrillo/tierra de la barranca, con un patrón de baldosas. */
  fill: 0xa86a4a,
  fillLight: 0xbd7f58,
  fillDark: 0x86503a,
  deep: 0x6e4232,
  /** Plataformas atravesables: madera. */
  plank: 0xc28d5c,
  plankDark: 0x8a5d3c,
} as const;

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
