import { hash2 } from '../pixel/shapes';
import { compose, Raster } from '../pixel/Raster';
import { litTone, type Ramp } from '../pixel/shading';
import { packTileset, type DecoTileset, type StampDef } from './tileset';
import type { GroundStyle } from './zones';

/**
 * Zona Casa (el interior, final): paleta, figuras de decoración (sillón, mesa con mantel de
 * globos, alfombra tejida redonda azul y marrón, plato verde y bowl rojo de Alaska, biblioteca,
 * ventana con cortinas, cuadros, planta, lámpara de pie, canasto con ovillos y la puerta de
 * entrada) y estilo del suelo (granito blanco con puntitos negros). Muebles de madera oscura.
 * Es una casa genérica.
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
const WOOD = ramp(0x8a5a3c, 0x6a4028, 0x4e2c1c, 0x361e14);
const FABRIC = ramp(0xb8c8e0, 0x90a4c8, 0x6a80a8, 0x4c5e84);
const CREAM = ramp(0xfff8ec, 0xf0e4cc, 0xd8c8a8, 0xb0a080);
const RUG_BLUE = ramp(0x7aa0d8, 0x4a74b8, 0x2e5090);
const RUG_BROWN = ramp(0xc89a6a, 0x9a6a44, 0x6e4a30);
const GREEN = ramp(0x9ae0a0, 0x4ab070, 0x2a8050, 0x1a5a38);
const RED = ramp(0xff9a82, 0xe8503f, 0xb3302f, 0x7c1f2a);
const YELLOW = ramp(0xfff0a0, 0xffd23f, 0xd8a628);
const PINK = ramp(0xffc8d8, 0xf088a8, 0xc85a80);
const SKY = ramp(0xd8f0ff, 0x9ad0f0, 0x6aa8d8);
const LEAF = ramp(0xb4e07a, 0x7ab84e, 0x4e8a3a, 0x2e5e28);
const METAL = ramp(0xd8dce6, 0xa0a8b8, 0x6a7080);
const BOOKS = [ramp(0xe8503f, 0xb3302f), ramp(0x4a74b8, 0x2e5090), ramp(0xffd23f, 0xd8a628), ramp(0x4ab070, 0x2a8050), ramp(0xc8a6f0, 0x9c76d4)];

export const CASA_PALETTE: readonly number[] = PALETTE;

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
/** Madera con vetas. */
const woodFill = (x0: number, y0: number, x1: number, y1: number) => (x: number, y: number) => {
  if (y === y0 || x === x0) return tone(WOOD, 0);
  if (y === y1 || x === x1) return tone(WOOD, 2);
  return hash2(x >> 2, y) > 0.82 ? tone(WOOD, 2) : tone(WOOD, 1);
};

/** Sillón de tres cuerpos: almohadones celestes y patas de madera. */
function sillon(r: Raster): void {
  const w = r.width;
  const base = r.height - 1;
  const legs = layerOf(r);
  for (const x of [6, w - 10]) legs.fill(x, base - 5, x + 3, base, all, tone(WOOD, 2));
  const frame = layerOf(r);
  frame.fill(2, base - 20, w - 3, base - 5, all, woodFill(2, base - 20, w - 3, base - 5));
  const back = layerOf(r);
  back.fill(6, base - 40, w - 7, base - 18, all, (x, y) => litTone(x, y, 20, base - 40, w, 30, FABRIC, 0.05));
  const arms = layerOf(r);
  for (const x of [1, w - 12]) arms.fill(x, base - 30, x + 10, base - 8, all, (px, py) => litTone(px, py, x + 2, base - 30, 12, 16, FABRIC));
  const seat = layerOf(r);
  const cw = Math.floor((w - 26) / 3);
  for (let k = 0; k < 3; k++) {
    const x0 = 12 + k * cw;
    seat.fill(x0, base - 22, x0 + cw - 2, base - 13, all, (x, y) => litTone(x, y, x0 + 4, base - 22, cw, 10, FABRIC));
  }
  const det = layerOf(r);
  for (let k = 1; k < 3; k++) det.fill(6 + k * Math.floor((w - 12) / 3), base - 38, 6 + k * Math.floor((w - 12) / 3), base - 24, all, tone(FABRIC, 3));
  build(r, legs, frame, back, arms, seat);
  r.draw(det);
}

/** Mesa de madera oscura con el mantel de globos de colores. */
function mesa(r: Raster): void {
  const w = r.width;
  const base = r.height - 1;
  const legs = layerOf(r);
  for (const x of [8, w - 12]) legs.fill(x, base - 30, x + 3, base, all, (px) => tone(WOOD, px === x ? 0 : 2));
  const cloth = layerOf(r);
  cloth.fill(2, base - 36, w - 3, base - 20, all, (x, y) => (y === base - 20 && x % 6 < 3 ? tone(CREAM, 2) : tone(CREAM, y < base - 33 ? 0 : 1)));
  const det = layerOf(r);
  // Globitos con su hilo.
  const colors = [RED, SKY, YELLOW, GREEN, PINK];
  let k = 0;
  for (let x = 8; x < w - 8; x += 11) {
    const y = base - 30 + ((k * 5) % 7);
    const c = colors[k % colors.length] ?? RED;
    det.ellipse(x, y, 3, 4, (px, py) => (px < x && py < y ? tone(c, 0) : tone(c, 1)));
    det.fill(x, y + 4, x, y + 6, all, tone(CREAM, 3));
    k++;
  }
  // Una frutera arriba.
  det.ellipse(w / 2, base - 38, 9, 3, tone(METAL, 1));
  det.ellipse(w / 2 - 4, base - 41, 3, 3, tone(RED, 1));
  det.ellipse(w / 2 + 3, base - 41, 3, 3, tone(YELLOW, 1));
  build(r, legs, cloth);
  r.draw(det);
}

/** Alfombra tejida redonda (vista de costado: una elipse chata) azul y marrón en anillos. */
function alfombra(r: Raster): void {
  const w = r.width;
  const base = r.height - 1;
  const rug = layerOf(r);
  const cx = w / 2;
  const cy = base - 3;
  rug.ellipse(cx, cy, w / 2 - 2, 4, (x, y) => {
    const d = Math.hypot((x - cx) / (w / 2 - 2), (y - cy) / 4);
    const ring = Math.floor(d * 6);
    const rp = ring % 2 === 0 ? RUG_BLUE : RUG_BROWN;
    return tone(rp, y < cy ? 0 : (x + y) % 3 === 0 ? 2 : 1);
  });
  build(r, rug);
}

/** Plato verde y bowl rojo de Alaska. */
function platos(r: Raster): void {
  const base = r.height - 1;
  const l = layerOf(r);
  l.ellipse(12, base - 3, 9, 3, (_x, y) => tone(GREEN, y < base - 3 ? 0 : 2));
  l.fill(5, base - 5, 19, base - 2, all, (x) => tone(GREEN, x < 8 ? 0 : 1));
  l.fill(28, base - 9, 42, base - 1, all, (x, y) => tone(RED, y === base - 9 ? 0 : x < 31 ? 0 : x > 39 ? 2 : 1));
  const det = layerOf(r);
  det.fill(7, base - 6, 17, base - 5, all, (x) => (x % 3 === 0 ? tone(RUG_BROWN, 2) : tone(RUG_BROWN, 1)));
  det.fill(30, base - 9, 40, base - 8, all, tone(SKY, 1));
  build(r, l);
  r.draw(det);
}

/** Biblioteca de madera oscura con libros. */
function biblioteca(r: Raster): void {
  const w = r.width;
  const base = r.height - 1;
  const frame = layerOf(r);
  frame.fill(2, 2, w - 3, base, all, woodFill(2, 2, w - 3, base));
  const det = layerOf(r);
  const shelves = 4;
  const sh = Math.floor((base - 6) / shelves);
  for (let s = 0; s < shelves; s++) {
    const y1 = 4 + (s + 1) * sh - 2;
    const y0 = 4 + s * sh + 1;
    det.fill(5, y0, w - 6, y1, all, tone(WOOD, 3));
    let x = 6;
    let k = s;
    while (x < w - 8) {
      const bw = 3 + Math.floor(hash2(x, s) * 3);
      const bh = sh - 4 - Math.floor(hash2(s, x) * 4);
      const b = BOOKS[k % BOOKS.length] ?? WOOD;
      det.fill(x, y1 - bh, x + bw - 1, y1, all, (px) => (px === x ? tone(b, 0) : tone(b, 1)));
      x += bw + 1;
      k++;
    }
  }
  build(r, frame);
  r.draw(det);
}

/** Ventana con cortinas y el cielo de la tarde. */
function ventana(r: Raster): void {
  const w = r.width;
  const h = r.height;
  const frame = layerOf(r);
  box(frame, 6, 4, w - 7, h - 8, CREAM);
  const glass = layerOf(r);
  glass.fill(9, 7, w - 10, h - 11, all, (_x, y) => tone(SKY, y < h / 3 ? 0 : y < (2 * h) / 3 ? 1 : 2));
  const det = layerOf(r);
  det.fill(w / 2, 7, w / 2, h - 11, all, tone(CREAM, 2));
  det.fill(9, h / 2 - 2, w - 10, h / 2 - 2, all, tone(CREAM, 2));
  const curtains = layerOf(r);
  for (const [x0, x1] of [
    [1, 11],
    [w - 12, w - 2],
  ] as const)
    curtains.fill(x0, 2, x1, h - 4, all, (x) => tone(PINK, x % 4 === 0 ? 2 : 1));
  curtains.fill(2, 1, w - 3, 3, all, tone(WOOD, 1));
  det.fill(4, h - 6, w - 5, h - 5, all, tone(CREAM, 3));
  build(r, frame, glass);
  r.draw(det);
  build(r, curtains);
  r.draw(det);
}

/** Cuadro con un paisaje (el río al atardecer). */
function cuadro(r: Raster): void {
  const w = r.width;
  const h = r.height;
  const frame = layerOf(r);
  frame.fill(3, 4, w - 4, h - 4, all, woodFill(3, 4, w - 4, h - 4));
  const det = layerOf(r);
  det.fill(6, 7, w - 7, h - 7, all, (_x, y) => (y < h / 2 ? tone(YELLOW, 0) : y < h / 2 + 3 ? tone(RED, 0) : tone(RUG_BLUE, 1)));
  det.ellipse(w / 2 + 3, h / 2 - 2, 3, 3, tone(RED, 1));
  build(r, frame);
  r.draw(det);
}

/** Retrato de las tres (dibujito): una gata, una perra negra y un humano. */
function retrato(r: Raster): void {
  const w = r.width;
  const h = r.height;
  const frame = layerOf(r);
  frame.fill(3, 3, w - 4, h - 3, all, (x, y) => (x === 3 || y === 3 ? tone(YELLOW, 0) : tone(YELLOW, 2)));
  const det = layerOf(r);
  det.fill(6, 6, w - 7, h - 6, all, tone(CREAM, 0));
  det.ellipse(10, h - 10, 3, 3, tone(RUG_BROWN, 0));
  det.ellipse(w - 10, h - 10, 3, 3, tone(WOOD, 3));
  det.ellipse(w / 2, 12, 3, 3, tone(RUG_BROWN, 1));
  det.fill(w / 2 - 3, 15, w / 2 + 3, h - 7, all, tone(GREEN, 2));
  build(r, frame);
  r.draw(det);
}

/** Planta en maceta de barro. */
function planta(r: Raster): void {
  const w = r.width;
  const base = r.height - 1;
  const pot = layerOf(r);
  pot.polygon(
    [
      [8, base - 14],
      [w - 9, base - 14],
      [w - 12, base],
      [11, base],
    ],
    (x) => tone(RUG_BROWN, x < w / 2 ? 0 : 1),
  );
  const leaves = layerOf(r);
  for (const [bx, by, rx, ry] of [
    [w / 2, base - 30, 8, 12],
    [w / 2 - 8, base - 22, 7, 5],
    [w / 2 + 8, base - 24, 7, 6],
  ] as const)
    leaves.ellipse(bx, by, rx, ry, (x, y) => litTone(x, y, bx - 2, by - 3, rx, ry, LEAF));
  build(r, leaves, pot);
}

/** Lámpara de pie con pantalla. */
function lampara(r: Raster): void {
  const w = r.width;
  const base = r.height - 1;
  const pole = layerOf(r);
  pole.fill(w / 2 - 1, 22, w / 2, base - 2, all, tone(METAL, 1));
  pole.fill(w / 2 - 7, base - 2, w / 2 + 6, base, all, tone(METAL, 2));
  const shade = layerOf(r);
  shade.polygon(
    [
      [w / 2 - 6, 6],
      [w / 2 + 5, 6],
      [w / 2 + 10, 22],
      [w / 2 - 11, 22],
    ],
    (x) => tone(CREAM, x < w / 2 ? 0 : 2),
  );
  build(r, pole, shade);
}

/** Canasto de mimbre con ovillos de lana. */
function canasto(r: Raster): void {
  const w = r.width;
  const base = r.height - 1;
  const yarn = layerOf(r);
  for (const [x, c] of [
    [10, PINK],
    [w - 11, SKY],
    [w / 2, YELLOW],
  ] as const)
    yarn.ellipse(x, base - 14 - (x === w / 2 ? 3 : 0), 6, 6, (px, py) => ((px + py) % 4 === 0 ? tone(c, 2) : litTone(px, py, x - 2, base - 17, 6, 6, c)));
  const basket = layerOf(r);
  basket.fill(3, base - 12, w - 4, base, all, (x, y) => ((x + y) % 4 < 2 ? tone(RUG_BROWN, 0) : tone(RUG_BROWN, 1)));
  build(r, yarn, basket);
}

/** Puerta de entrada (vista de adentro) con su felpudo. */
function puerta(r: Raster): void {
  const w = r.width;
  const base = r.height - 1;
  const frame = layerOf(r);
  frame.fill(6, 4, w - 7, base - 2, all, (x, y) => (x < 9 || x > w - 10 || y < 7 ? tone(CREAM, 2) : tone(SKY, 2)));
  const door = layerOf(r);
  door.fill(9, 7, w - 10, base - 2, all, woodFill(9, 7, w - 10, base - 2));
  const det = layerOf(r);
  det.fill(14, 14, w - 15, 30, all, tone(WOOD, 2));
  det.fill(14, 38, w - 15, base - 10, all, tone(WOOD, 2));
  det.ellipse(w - 14, base / 2 + 6, 2, 2, tone(YELLOW, 1));
  det.fill(3, base - 2, w - 4, base, all, (x) => (x % 3 === 0 ? tone(RUG_BROWN, 2) : tone(RUG_BROWN, 1)));
  build(r, frame, door);
  r.draw(det);
}

/** Zócalo de madera (una tira baja contra la pared). */
function zocalo(r: Raster): void {
  const base = r.height - 1;
  const l = layerOf(r);
  l.fill(0, base - 5, r.width - 1, base, all, woodFill(0, base - 5, r.width - 1, base));
  build(r, l);
}

const DEFS: readonly StampDef[] = [
  { name: 'sillon', w: 6, h: 3, draw: sillon },
  { name: 'mesa', w: 5, h: 3, draw: mesa },
  { name: 'alfombra', w: 6, h: 1, draw: alfombra },
  { name: 'platos', w: 3, h: 1, draw: platos },
  { name: 'biblioteca', w: 4, h: 6, draw: biblioteca },
  { name: 'ventana', w: 4, h: 4, draw: ventana },
  { name: 'cuadro', w: 3, h: 2, draw: cuadro },
  { name: 'retrato', w: 2, h: 3, draw: retrato },
  { name: 'planta', w: 2, h: 3, draw: planta },
  { name: 'lampara', w: 2, h: 5, draw: lampara },
  { name: 'canasto', w: 2, h: 2, draw: canasto },
  { name: 'puerta', w: 4, h: 6, draw: puerta },
  { name: 'zocalo', w: 4, h: 1, draw: zocalo },
];

let cached: DecoTileset | null = null;

/** Tileset de decoración de la Casa (16 columnas de tiles de 16 px). */
export function casaTileset(): DecoTileset {
  cached ??= packTileset('casa', 16, T, CASA_PALETTE, DEFS);
  return cached;
}

/** Suelo de la Casa: granito blanco con puntitos negros, en placas grandes. */
export const CASA_GROUND: GroundStyle = {
  outline: 0x2b1d2e,
  curb: [0xffffff, 0xf2f2f0, 0xdcdcd8, 0xbcbcb8],
  joint: 0xa8a8a4,
  brick: [0xffffff, 0xf4f4f2, 0xe6e6e2, 0xd2d2ce, 0xbababa, 0xa0a0a4],
  mortar: [0xc8c8c4, 0xb0b0ac, 0x909090, 0x707074],
  plank: [0x8a5a3c, 0x6a4028, 0x4e2c1c, 0x361e14],
  block: { w: 32, h: 16 },
  speckle: 0x2b2b30,
};
