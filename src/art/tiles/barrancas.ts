import { hash2 } from '../pixel/shapes';
import { compose, Raster } from '../pixel/Raster';
import { lit, litTone, type Ramp } from '../pixel/shading';
import { packTileset, type DecoTileset, type StampDef } from './tileset';
import type { GroundStyle } from './zones';

/**
 * Zona Barrancas (barrancas y Parque Urquiza a media mañana): paleta, figuras de decoración
 * para Tiled (árboles del parque, palmeras pindó, el mirador, la cascada, faroles, bancos,
 * balaustrada de piedra…) y estilo del suelo (pasto sobre tierra colorada con piedras).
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
/** Hierro verde de parque (faroles, patas de banco). */
const IRON = ramp(0x7fae8a, 0x5a8a6a, 0x3f6a50, 0x2c4c3a);
const GLOBE = ramp(0xffffff, 0xf4f6ee, 0xdce4dc, 0xbac8c0);
const WOOD = ramp(0xf0be86, 0xd29a64, 0xae7748, 0x875634, 0x643e28);
const BARK = ramp(0xb09478, 0x8c6e56, 0x6a5040, 0x4c382c);
const LEAF = ramp(0xc4e486, 0x98c862, 0x6ea84a, 0x4e863c, 0x36622e);
const PALM = ramp(0xb8de7c, 0x88bc58, 0x5e9640, 0x427234);
/** Piedra clara de la balaustrada y el mirador. */
const STONE = ramp(0xfbf4e6, 0xe8dcc6, 0xcab89e, 0xa4907a, 0x7e6a5a);
const ROOF = ramp(0xe08a6a, 0xbe664c, 0x96483a, 0x6e3430);
const WATER = ramp(0xffffff, 0xd6f0fa, 0x9ed2ec, 0x6aaed6, 0x4a88b8);
const FLOWER = ramp(0xffe86a, 0xffc040, 0xe08a2a);
const FLOWER2 = ramp(0xffd6f0, 0xf4a0d0, 0xc86aa8);
const ROCK = ramp(0xd8ccbc, 0xb4a694, 0x8e806e, 0x6a5e52);

export const BARRANCAS_PALETTE: readonly number[] = PALETTE;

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
const box = (l: Raster, x0: number, y0: number, x1: number, y1: number, rp: Ramp) =>
  l.fill(x0, y0, x1, y1, () => true, (x, y) => {
    if (y < y0 + 1 || x < x0 + 1) return tone(rp, 1);
    if (y > y1 - 1 || x > x1 - 1) return tone(rp, 3);
    return tone(rp, 2);
  });

/** Copa de follaje en racimos, cada uno con su luz, hojitas claras y huecos oscuros. */
function foliage(l: Raster, blobs: readonly (readonly [number, number, number])[], rp: Ramp): void {
  for (const [bx, by, rad] of blobs) {
    l.ellipse(bx, by, rad, rad * 0.8, (x, y) => {
      const n = hash2(Math.floor(x / 2), Math.floor(y / 2));
      if (n > 0.91) return tone(rp, 0);
      if (n < 0.07) return tone(rp, 4);
      return litTone(x, y, bx - 1, by - 1, rad, rad * 0.8, rp);
    });
  }
}

/** Árbol grande del parque (timbó): tronco corto y grueso, copa ancha y baja. */
function arbol(r: Raster): void {
  const cx = r.width / 2;
  const base = r.height - 1;
  const trunk = layerOf(r);
  trunk.segment([cx, base], [cx, base - 34], 4.5, (x, y) => (hash2(x | 0, (y / 3) | 0) > 0.78 ? tone(BARK, 3) : tone(BARK, x < cx - 2 ? 0 : x < cx + 1.5 ? 1 : 2)));
  trunk.segment([cx, base - 30], [cx - 22, base - 52], 2.6, (x) => tone(BARK, x < cx - 10 ? 1 : 2));
  trunk.segment([cx, base - 32], [cx + 24, base - 50], 2.6, tone(BARK, 2));
  trunk.fill(cx - 7, base - 2, cx + 7, base, () => true, (x) => tone(BARK, x < cx ? 1 : 3));
  const crown = layerOf(r);
  foliage(
    crown,
    [
      [cx - 30, 44, 14],
      [cx + 30, 42, 15],
      [cx - 14, 36, 18],
      [cx + 14, 34, 18],
      [cx, 26, 20],
      [cx - 20, 22, 12],
      [cx + 20, 20, 12],
    ],
    LEAF,
  );
  build(r, trunk, crown);
}

/** Palmera pindó: tronco anillado y finito, penacho de hojas que caen. */
function palmera(r: Raster): void {
  const cx = r.width / 2;
  const base = r.height - 1;
  const trunk = layerOf(r);
  trunk.bezier(
    [
      [cx + 2, base],
      [cx + 4, base - 30],
      [cx - 3, base - 60],
      [cx, base - 76],
    ],
    2.6,
    1.8,
    (x, y) => (Math.floor(y) % 4 === 0 ? tone(BARK, 3) : tone(BARK, x < cx ? 1 : 2)),
  );
  const fronds = layerOf(r);
  const top: readonly [number, number] = [cx, base - 78];
  for (const [dx, dy, r1] of [
    [-20, 8, 1.8],
    [20, 8, 1.8],
    [-16, -6, 1.6],
    [16, -6, 1.6],
    [-6, -12, 1.5],
    [7, -12, 1.5],
    [-22, 18, 1.4],
    [22, 18, 1.4],
  ] as const) {
    fronds.bezier(
      [
        top,
        [top[0] + dx * 0.4, top[1] + dy - 8],
        [top[0] + dx * 0.9, top[1] + dy - 4],
        [top[0] + dx, top[1] + dy + 6],
      ],
      r1 + 1.2,
      0.6,
      (x, y) => (hash2(x | 0, y | 0) > 0.8 ? tone(PALM, 3) : tone(PALM, y < top[1] + dy ? 1 : 2)),
    );
  }
  fronds.ellipse(top[0], top[1] + 2, 3, 2.5, tone(PALM, 3));
  build(r, trunk, fronds);
}

/** Farol de parque: poste verde con un globo blanco. */
function farol(r: Raster): void {
  const cx = 8;
  const base = r.height - 1;
  const post = layerOf(r);
  post.fill(cx - 4, base - 5, cx + 4, base, () => true, (x, y) => (y < base - 4 ? tone(IRON, 0) : x < cx ? tone(IRON, 1) : tone(IRON, 2)));
  post.fill(cx - 1, 16, cx + 1, base - 5, () => true, (x) => tone(IRON, x < cx ? 1 : x < cx + 1 ? 2 : 3));
  post.fill(cx - 3, 15, cx + 3, 17, () => true, (x) => tone(IRON, x < cx ? 1 : 3));
  const globe = layerOf(r);
  globe.ellipse(cx, 9, 5.5, 6, lit(cx, 9, 5.5, 6, GLOBE));
  const cap = layerOf(r);
  cap.fill(cx - 2, 2, cx + 2, 3, () => true, tone(IRON, 2));
  build(r, post, globe, cap);
}

/** Banco de plaza: listones de madera y patas de hierro verde. */
function banco(r: Raster): void {
  const base = r.height - 1;
  const legs = layerOf(r);
  for (const x of [5, r.width - 8]) {
    legs.fill(x, base - 12, x + 2, base, () => true, (px) => tone(IRON, px < x + 1 ? 0 : 2));
    legs.fill(x - 1, base - 1, x + 3, base, () => true, tone(IRON, 2));
  }
  for (const x of [6, r.width - 7]) legs.fill(x, base - 26, x + 1, base - 13, () => true, (px) => tone(IRON, px < x + 1 ? 1 : 2));
  const slats = layerOf(r);
  box(slats, 2, base - 14, r.width - 3, base - 11, WOOD);
  for (const y of [base - 25, base - 20]) box(slats, 3, y, r.width - 4, y + 3, WOOD);
  for (let x = 6; x < r.width - 6; x += 7) {
    slats.set(x, base - 12, tone(WOOD, 3));
    slats.set(x + 3, base - 23, tone(WOOD, 3));
  }
  build(r, legs, slats);
}

/** Tramo de balaustrada de piedra (32 px): baranda arriba, balaustres torneados, zócalo. */
function balaustrada(r: Raster): void {
  const base = r.height - 1;
  const rail = layerOf(r);
  box(rail, 0, base - 22, r.width - 1, base - 19, STONE);
  box(rail, 0, base - 3, r.width - 1, base, STONE);
  const posts = layerOf(r);
  for (const cx of [4, 12, 20, 28]) {
    posts.ellipse(cx, base - 14, 2.6, 3.2, lit(cx, base - 14, 2.6, 3.2, STONE));
    posts.ellipse(cx, base - 7, 2.2, 2.6, lit(cx, base - 7, 2.2, 2.6, STONE));
    posts.fill(cx - 1, base - 18, cx + 1, base - 4, () => true, (x) => tone(STONE, x < cx ? 1 : 3));
  }
  build(r, posts, rail);
}

/** El mirador: templete de piedra con columnas y cúpula de tejas. */
function mirador(r: Raster): void {
  const w = r.width;
  const cx = w / 2;
  const base = r.height - 1;
  const floor = layerOf(r);
  box(floor, 6, base - 7, w - 7, base, STONE);
  box(floor, 2, base - 3, w - 3, base, STONE);
  const cols = layerOf(r);
  for (const x of [12, 28, w - 29, w - 13]) {
    cols.fill(x - 2, base - 52, x + 2, base - 8, () => true, (px) => tone(STONE, px < x - 1 ? 0 : px < x + 1 ? 1 : 3));
    cols.fill(x - 3, base - 10, x + 3, base - 8, () => true, tone(STONE, 2));
    cols.fill(x - 3, base - 54, x + 3, base - 52, () => true, tone(STONE, 1));
  }
  const top = layerOf(r);
  box(top, 6, base - 60, w - 7, base - 54, STONE);
  const dome = layerOf(r);
  dome.ellipse(cx, base - 60, (w - 18) / 2, 26, (x, y) => {
    if (y > base - 60) return 0;
    const t = litTone(x, y, cx - 4, base - 72, (w - 18) / 2, 26, ROOF);
    return Math.floor(y) % 5 === 0 ? tone(ROOF, 3) : t;
  });
  dome.fill(cx - 1, base - 92, cx + 1, base - 84, () => true, tone(IRON, 2));
  dome.ellipse(cx, base - 93, 2, 2, tone(IRON, 1));
  build(r, floor, cols, top, dome);
}

/** Cascadita que cae de la barranca: chorros a rayas y espuma abajo. */
function cascada(r: Raster): void {
  const w = r.width;
  const base = r.height - 1;
  const fall = layerOf(r);
  fall.fill(4, 0, w - 5, base - 6, () => true, (x, y) => {
    const streak = hash2(x, Math.floor((y + x * 7) / 6));
    if (x < 6 || x > w - 8) return tone(WATER, 3);
    if (streak > 0.82) return tone(WATER, 0);
    if (streak > 0.45) return tone(WATER, 1);
    return tone(WATER, 2);
  });
  const foam = layerOf(r);
  for (const [fx, rad] of [
    [8, 5],
    [16, 6],
    [24, 5],
  ] as const)
    foam.ellipse(fx, base - 4, rad, 4, (x, y) => (hash2(x | 0, y | 0) > 0.6 ? tone(WATER, 0) : tone(WATER, 1)));
  const rocks = layerOf(r);
  rocks.ellipse(2, base - 2, 4, 3, lit(1, base - 3, 4, 3, ROCK));
  rocks.ellipse(w - 3, base - 2, 4, 3, lit(w - 4, base - 3, 4, 3, ROCK));
  build(r, fall, foam, rocks);
}

function helecho(r: Raster): void {
  const base = r.height - 1;
  const l = layerOf(r);
  for (let i = 0; i < 7; i++) {
    const dx = (i - 3) * 4.2;
    l.segment([16, base], [16 + dx, base - 11 + Math.abs(i - 3) * 1.8], 1.6, (x, y) => (hash2(x | 0, y | 0) > 0.75 ? tone(LEAF, 1) : tone(LEAF, i % 2 ? 2 : 3)));
  }
  build(r, l);
}

function flores(variant: number) {
  return (r: Raster): void => {
    const base = r.height - 1;
    const stems = layerOf(r);
    const heads = layerOf(r);
    const rp = variant ? FLOWER2 : FLOWER;
    for (const [x, h] of [
      [4, 7],
      [8, 10],
      [12, 6],
    ] as const) {
      stems.fill(x, base - h, x, base, () => true, tone(LEAF, 3));
      heads.ellipse(x, base - h, 2, 2, (px, py) => tone(rp, px + py < x + base - h ? 0 : 1));
    }
    build(r, stems, heads);
  };
}

function pasto(variant: number) {
  return (r: Raster): void => {
    const base = r.height - 1;
    for (let i = 0; i < 6; i++) {
      const x = 2 + i * 2 + (variant ? 1 : 0);
      const h = 3 + Math.floor(hash2(i, variant + 7) * 6);
      for (let k = 0; k < h; k++) r.set(x + (k > h / 2 ? (i % 2 ? 1 : -1) : 0), base - k, tone(LEAF, k > h - 2 ? 0 : k > h / 2 ? 1 : 3));
    }
  };
}

function piedras(r: Raster): void {
  const base = r.height - 1;
  const a = layerOf(r);
  a.ellipse(10, base - 4, 9, 6, lit(9, base - 6, 9, 6, ROCK));
  const b = layerOf(r);
  b.ellipse(23, base - 3, 6, 4, lit(22, base - 5, 6, 4, ROCK, -0.2));
  build(r, a, b);
}

const DEFS: readonly StampDef[] = [
  { name: 'arbol', w: 6, h: 6, draw: arbol },
  { name: 'palmera', w: 3, h: 6, draw: palmera },
  { name: 'mirador', w: 5, h: 6, draw: mirador },
  { name: 'farol', w: 1, h: 5, draw: farol },
  { name: 'cascada', w: 2, h: 6, draw: cascada },
  { name: 'banco', w: 3, h: 2, draw: banco },
  { name: 'balaustrada', w: 2, h: 2, draw: balaustrada },
  { name: 'helecho', w: 2, h: 1, draw: helecho },
  { name: 'piedras', w: 2, h: 1, draw: piedras },
  { name: 'flores', w: 1, h: 1, draw: flores(0) },
  { name: 'flores2', w: 1, h: 1, draw: flores(1) },
  { name: 'pasto', w: 1, h: 1, draw: pasto(0) },
  { name: 'pasto2', w: 1, h: 1, draw: pasto(1) },
];

let cached: DecoTileset | null = null;

/** Tileset de decoración de Barrancas (16 columnas de tiles de 16 px). */
export function barrancasTileset(): DecoTileset {
  cached ??= packTileset('barrancas', 16, T, BARRANCAS_PALETTE, DEFS);
  return cached;
}

export type BarrancasStamp = (typeof DEFS)[number]['name'];

/** Suelo de Barrancas: pasto arriba, tierra colorada de la barranca con piedras; puentes de madera. */
export const BARRANCAS_GROUND: GroundStyle = {
  outline: 0x2b1d2e,
  curb: [0xc6e47e, 0x9cca5e, 0x76aa48, 0x568a3a],
  joint: 0x568a3a,
  grass: [0xc6e47e, 0x96c65a, 0x6a9e44, 0x3e5a2e],
  brick: [0xe0a070, 0xc88458, 0xaa6a46, 0x8c5438, 0x70422e, 0x543226],
  mortar: [0x7a4a32, 0x643c2a, 0x4e3024, 0x3c2620],
  plank: [0xe8b47e, 0xcc9662, 0xa8764a, 0x7a5032],
  block: { w: 32, h: 14 },
};
