import { hash2 } from '../pixel/shapes';
import { compose, Raster } from '../pixel/Raster';
import { lit, litTone, type Ramp } from '../pixel/shading';
import { packTileset, type DecoTileset, type StampDef } from './tileset';
import type { GroundStyle } from './zones';

/**
 * Zona Vicoer (el barrio, a la mañana): paleta, figuras de decoración para Tiled (casas de
 * cooperativa con techo de tejas, rejas, canteros con flores, paraísos, juegos de la plaza —
 * tobogán y trepador —, farol, banco y cucha) y estilo del suelo (pasto de vereda sobre ladrillo).
 * Las casas son genéricas: ninguna es una casa real.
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
const WALL = ramp(0xfff4e0, 0xf6e2c2, 0xe2c8a0, 0xbea07e);
const WALL_PINK = ramp(0xffe6e0, 0xf8c8bc, 0xe4a698, 0xbc8070);
const ROOF = ramp(0xf4a070, 0xd8724a, 0xb05438, 0x80402e);
const BRICK = ramp(0xe89a6e, 0xc87850, 0xa05c3e);
const GLASS = ramp(0xd8f0ff, 0x8cc4e8, 0x5a88b8);
const WOOD = ramp(0xe0a874, 0xb47c4e, 0x845634, 0x5c3a24);
const LEAF = ramp(0xc4e486, 0x98c862, 0x6ea84a, 0x4e863c, 0x36622e);
const BARK = ramp(0xa08a76, 0x7c6656, 0x5c4a40, 0x3e322c);
const LILAC = ramp(0xf0dcff, 0xc8a6f0, 0x9c76d4, 0x7050a8);
const RED = ramp(0xff9a82, 0xe8503f, 0xb3302f, 0x7c1f2a);
const YELLOW = ramp(0xfff0a0, 0xffd23f, 0xd8a628, 0x8c6a1a);
const BLUE = ramp(0xb8e0ff, 0x5aa0e0, 0x3a6eb0, 0x284c80);
const GREEN = ramp(0x8ee0a8, 0x3aa86a, 0x24804e, 0x185c38);
const SOIL = ramp(0xa07050, 0x7c5238, 0x5a3a28);
const GLOBE = ramp(0xffffff, 0xfff6dc, 0xf0e0b8);

export const VICOER_PALETTE: readonly number[] = PALETTE;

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

/** Ventana con reja de barrotes y postigos. */
function window(det: Raster, x0: number, y0: number, w: number, h: number): void {
  det.fill(x0 - 2, y0, x0 - 1, y0 + h, all, tone(GREEN, 2));
  det.fill(x0 + w + 1, y0, x0 + w + 2, y0 + h, all, tone(GREEN, 2));
  det.fill(x0, y0, x0 + w, y0 + h, all, (_x, y) => (y < y0 + h / 3 ? tone(GLASS, 0) : tone(GLASS, 1)));
  for (let x = x0 + 2; x < x0 + w; x += 3) det.fill(x, y0, x, y0 + h, all, tone(IRON, 2));
  det.fill(x0 - 1, y0 + h + 1, x0 + w + 1, y0 + h + 2, all, tone(WALL, 3));
}

/** Casa de cooperativa: una planta, techo de tejas a dos aguas, ventana con reja y puerta. */
function casa(pink: boolean) {
  return (r: Raster): void => {
    const w = r.width;
    const base = r.height - 1;
    const wall = pink ? WALL_PINK : WALL;
    const body = layerOf(r);
    body.fill(6, base - 44, w - 7, base, all, (x, y) => litTone(x, y, 20, base - 40, w, 50, wall, 0.04));
    const roof = layerOf(r);
    roof.polygon(
      [
        [1, base - 42],
        [w / 2, base - 72],
        [w - 2, base - 42],
      ],
      (x, y) => ((y - (base - 72)) % 5 === 0 ? tone(ROOF, 3) : x < w / 2 ? tone(ROOF, 1) : tone(ROOF, 2)),
    );
    const chimney = layerOf(r);
    box(chimney, w - 26, base - 70, w - 19, base - 52, BRICK);
    const det = layerOf(r);
    // Zócalo de ladrillo, ventana enrejada, puerta con escalón y el número de la cooperativa.
    det.fill(7, base - 6, w - 8, base, all, (x, y) => ((x + (y % 2) * 4) % 8 === 0 || y === base - 3 ? tone(BRICK, 2) : tone(BRICK, 1)));
    window(det, 14, base - 34, 22, 16);
    const dx = w - 34;
    det.fill(dx, base - 32, dx + 13, base - 6, all, (x) => tone(WOOD, x < dx + 2 ? 0 : x > dx + 11 ? 2 : 1));
    det.fill(dx + 2, base - 29, dx + 11, base - 24, all, tone(GLASS, 1));
    det.set(dx + 10, base - 18, tone(YELLOW, 1));
    det.fill(dx - 2, base - 6, dx + 15, base - 4, all, tone(WALL, 3));
    det.fill(w / 2 - 4, base - 52, w / 2 + 4, base - 46, all, tone(BLUE, 2));
    det.fill(w / 2 - 2, base - 51, w / 2 + 2, base - 47, all, tone(WALL, 0));
    build(r, chimney, roof, body);
    r.draw(det);
  };
}

/** Reja baja de hierro con lanzas, sobre un murito. */
function reja(r: Raster): void {
  const w = r.width;
  const base = r.height - 1;
  const wall = layerOf(r);
  box(wall, 0, base - 6, w - 1, base, WALL);
  const bars = layerOf(r);
  bars.fill(0, base - 22, w - 1, base - 21, all, tone(IRON, 1));
  bars.fill(0, base - 12, w - 1, base - 11, all, tone(IRON, 2));
  for (let x = 2; x < w - 1; x += 5) {
    bars.fill(x, base - 26, x, base - 6, all, tone(IRON, 1));
    bars.set(x, base - 27, tone(IRON, 0));
  }
  build(r, wall, bars);
}

/** Cantero de jardín con flores de colores. */
function cantero(r: Raster): void {
  const w = r.width;
  const base = r.height - 1;
  const bed = layerOf(r);
  bed.fill(1, base - 4, w - 2, base, all, (x, y) => (y === base - 4 ? tone(BRICK, 0) : (x + y) % 6 === 0 ? tone(SOIL, 2) : tone(SOIL, 1)));
  const plants = layerOf(r);
  foliage(plants, [[6, base - 8, 5], [w / 2, base - 10, 6], [w - 7, base - 8, 5]], LEAF);
  const flowers = layerOf(r);
  const colors = [RED, YELLOW, LILAC, WALL_PINK];
  for (let k = 0; k < 7; k++) {
    const fx = 3 + Math.round((k * (w - 6)) / 6);
    const fy = base - 9 - ((k * 5) % 4) - (k % 2) * 3;
    const col = colors[k % colors.length] ?? RED;
    flowers.fill(fx - 1, fy, fx + 1, fy, all, tone(col, 1));
    flowers.fill(fx, fy - 1, fx, fy + 1, all, tone(col, 1));
    flowers.set(fx, fy, tone(YELLOW, 0));
  }
  build(r, bed, plants);
  r.draw(flowers);
}

/** Paraíso de vereda: tronco torcido y copa ancha y redonda. */
function paraiso(r: Raster): void {
  const cx = r.width / 2;
  const base = r.height - 1;
  const trunk = layerOf(r);
  trunk.segment([cx, base], [cx + 2, base - 30], 3, (x) => tone(BARK, x < cx ? 0 : x < cx + 3 ? 1 : 2));
  trunk.segment([cx + 2, base - 26], [cx - 12, base - 46], 1.8, tone(BARK, 1));
  trunk.segment([cx + 2, base - 28], [cx + 14, base - 48], 1.8, tone(BARK, 2));
  const crown = layerOf(r);
  foliage(
    crown,
    [
      [cx - 16, base - 52, 13],
      [cx + 16, base - 54, 13],
      [cx, base - 62, 15],
      [cx - 4, base - 46, 11],
      [cx + 8, base - 44, 10],
    ],
    LEAF,
  );
  const berries = layerOf(r);
  for (let k = 0; k < 9; k++) berries.set(Math.round(cx - 20 + ((k * 13) % 40)), Math.round(base - 42 - ((k * 7) % 26)), tone(YELLOW, 2));
  build(r, trunk, crown);
  r.draw(berries);
}

/** Tobogán de la plaza: escalera, plataforma con baranda y la bajada. */
function tobogan(r: Raster): void {
  const w = r.width;
  const base = r.height - 1;
  const ladder = layerOf(r);
  for (const x of [6, 14]) ladder.fill(x, base - 44, x + 1, base, all, tone(IRON, 1));
  for (let y = base - 40; y < base; y += 6) ladder.fill(7, y, 13, y, all, tone(IRON, 2));
  const deck = layerOf(r);
  box(deck, 4, base - 46, 22, base - 43, YELLOW);
  deck.fill(4, base - 56, 5, base - 46, all, tone(RED, 1));
  deck.fill(21, base - 56, 22, base - 46, all, tone(RED, 1));
  deck.fill(4, base - 57, 22, base - 56, all, tone(RED, 0));
  const chute = layerOf(r);
  chute.polygon(
    [
      [20, base - 46],
      [26, base - 46],
      [w - 4, base - 6],
      [w - 2, base - 2],
      [w - 12, base - 2],
      [w - 14, base - 6],
    ],
    (x, y) => (x + (base - y) * 0.7 < 30 ? tone(BLUE, 0) : tone(BLUE, 1)),
  );
  build(r, ladder, chute, deck);
}

/** Trepador de caños de colores (un cubo de barras). */
function trepador(r: Raster): void {
  const w = r.width;
  const base = r.height - 1;
  const bars = layerOf(r);
  const cols = [RED, YELLOW, GREEN, BLUE];
  for (let k = 0; k < 4; k++) {
    const x = 3 + Math.round((k * (w - 7)) / 3);
    bars.fill(x, base - 30, x + 1, base, all, tone(cols[k] ?? RED, 1));
  }
  for (let y = base - 30; y < base - 2; y += 9) bars.fill(3, y, w - 4, y + 1, all, tone(cols[(y >> 3) % 4] ?? RED, 0));
  build(r, bars);
}

/** Farol del barrio: poste fino y una lámpara. */
function farol(r: Raster): void {
  const cx = 8;
  const base = r.height - 1;
  const post = layerOf(r);
  post.fill(cx - 1, 12, cx + 1, base, all, (x) => tone(IRON, x < cx ? 0 : x < cx + 1 ? 1 : 2));
  post.segment([cx, 13], [cx + 10, 8], 0.9, tone(IRON, 1));
  const lamp = layerOf(r);
  lamp.ellipse(cx + 11, 10, 4, 3, lit(cx + 11, 9, 4, 3, GLOBE));
  lamp.fill(cx + 7, 6, cx + 15, 7, all, tone(IRON, 2));
  build(r, post, lamp);
}

/** Banco de plaza de cemento pintado. */
function banco(r: Raster): void {
  const base = r.height - 1;
  const legs = layerOf(r);
  for (const x of [5, r.width - 9]) box(legs, x, base - 10, x + 3, base, WALL);
  const seat = layerOf(r);
  box(seat, 2, base - 13, r.width - 3, base - 10, GREEN);
  box(seat, 2, base - 22, r.width - 3, base - 18, GREEN);
  build(r, legs, seat);
}

/** Cucha de madera con techito rojo. */
function cucha(r: Raster): void {
  const w = r.width;
  const base = r.height - 1;
  const body = layerOf(r);
  box(body, 4, base - 16, w - 5, base, WOOD);
  const roof = layerOf(r);
  roof.polygon(
    [
      [1, base - 15],
      [w / 2, base - 27],
      [w - 2, base - 15],
    ],
    (x) => (x < w / 2 ? tone(RED, 1) : tone(RED, 2)),
  );
  const det = layerOf(r);
  det.ellipse(w / 2, base - 5, 5, 6, tone(IRON, 3));
  det.fill(w / 2 - 5, base - 4, w / 2 + 5, base, all, tone(IRON, 3));
  build(r, body, roof);
  r.draw(det);
}

const DEFS: readonly StampDef[] = [
  { name: 'casa', w: 6, h: 5, draw: casa(false) },
  { name: 'casaRosa', w: 6, h: 5, draw: casa(true) },
  { name: 'paraiso', w: 4, h: 5, draw: paraiso },
  { name: 'tobogan', w: 4, h: 4, draw: tobogan },
  { name: 'trepador', w: 3, h: 2, draw: trepador },
  { name: 'reja', w: 3, h: 2, draw: reja },
  { name: 'cantero', w: 2, h: 1, draw: cantero },
  { name: 'farol', w: 2, h: 4, draw: farol },
  { name: 'banco', w: 3, h: 2, draw: banco },
  { name: 'cucha', w: 2, h: 2, draw: cucha },
];

let cached: DecoTileset | null = null;

/** Tileset de decoración de Vicoer (16 columnas de tiles de 16 px). */
export function vicoerTileset(): DecoTileset {
  cached ??= packTileset('vicoer', 16, T, VICOER_PALETTE, DEFS);
  return cached;
}

/** Suelo de Vicoer: pasto de vereda bien cortado, y abajo ladrillo rojo. */
export const VICOER_GROUND: GroundStyle = {
  outline: 0x2b1d2e,
  curb: [0xd4f08a, 0xa8d868, 0x80b850, 0x5e9640],
  joint: 0x5e9640,
  grass: [0xd4f08a, 0xa2d462, 0x74ae48, 0x466a32],
  brick: [0xe89a6e, 0xd0805a, 0xb46848, 0x96543a, 0x78422e, 0x5c3426],
  mortar: [0xf0dcc0, 0xc8b49a, 0x8a6a54, 0x5a4234],
  plank: [0xe8b47e, 0xcc9662, 0xa8764a, 0x7a5032],
};
