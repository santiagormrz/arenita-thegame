import { compose, Raster } from '../pixel/Raster';
import { lit, type Ramp } from '../pixel/shading';
import { packTileset, type DecoTileset, type StampDef } from './tileset';
import type { GroundStyle } from './zones';

/**
 * Zona Túnel (túnel bajo el río, inspirado en el Subfluvial): paleta, figuras de decoración
 * para Tiled (luces de sodio, ventiladores, carteles, matafuegos, teléfono de emergencia,
 * caños, conos, bocas de carril…) y estilo del suelo (hormigón con cordón y paneles).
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

const OUTLINE = ramp(0x1c1a26)[0] ?? 1;
const STEEL = ramp(0xeef2f8, 0xc8cfdc, 0x9aa3b4, 0x6e7688, 0x4a5062);
const SODIUM = ramp(0xfff6d0, 0xffd27a, 0xe89a48);
const GREEN = ramp(0x8ee0a8, 0x3aa86a, 0x24804e, 0x185c38);
const WHITE = ramp(0xffffff, 0xe8ecf2);
const RED = ramp(0xff9a82, 0xe8503f, 0xb3302f, 0x7c1f2a);
const ORANGE = ramp(0xffd08a, 0xffa040, 0xd86a2a, 0x9c4a20);
const PIPE = ramp(0xb8d4e0, 0x8aaec4, 0x5e86a0, 0x3e6078);
const DARK = ramp(0x2a2e3c, 0x1c1f2a, 0x121420);
const YELLOW = ramp(0xfff0a0, 0xffd23f, 0xd8a628, 0x8c6a1a);
const STAIN = ramp(0x8aa8b4, 0x6a8a98);

export const TUNEL_PALETTE: readonly number[] = PALETTE;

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

/** Dígitos de 3×5 para los carteles. */
const DIGITS: Readonly<Record<string, readonly string[]>> = {
  '4': ['#.#', '#.#', '###', '..#', '..#'],
  '0': ['###', '#.#', '#.#', '#.#', '###'],
};
function digits(l: Raster, text: string, x: number, y: number, color: number): void {
  [...text].forEach((ch, k) => (DIGITS[ch] ?? []).forEach((row, j) => [...row].forEach((p, i) => p === '#' && l.set(x + k * 4 + i, y + j, color))));
}

/** Luz de sodio colgada del techo (se ubica con el "piso" en el borde de abajo: cuelga hacia abajo). */
function lampara(r: Raster): void {
  const w = r.width;
  const hang = layerOf(r);
  for (const x of [6, w - 7]) hang.fill(x, 0, x, 6, all, tone(STEEL, 3));
  const body = layerOf(r);
  box(body, 2, 6, w - 3, 11, STEEL);
  const glow = layerOf(r);
  glow.fill(4, 12, w - 5, 13, all, (_x, y) => (y === 12 ? tone(SODIUM, 0) : tone(SODIUM, 1)));
  build(r, hang, body, glow);
}

/** Ventilador de chorro (jet fan) colgado del techo: un tubo con aspas. */
function ventilador(r: Raster): void {
  const w = r.width;
  const hang = layerOf(r);
  for (const x of [14, w - 15]) hang.fill(x, 0, x + 1, 6, all, tone(STEEL, 3));
  const tube = layerOf(r);
  tube.fill(2, 6, w - 3, 25, (x, y) => (x - 2 < 4 ? (x - 6) ** 2 / 16 + (y - 15.5) ** 2 / 100 <= 1 : true), lit(w / 2 - 8, 10, w / 2, 10, STEEL));
  const fan = layerOf(r);
  fan.ellipse(5, 15.5, 2.6, 8, lit(5, 14, 2.6, 8, DARK));
  for (let k = 0; k < 4; k++) fan.set(5, 9 + k * 4, tone(STEEL, 2));
  const ring = layerOf(r);
  for (const x of [12, w - 13]) ring.fill(x, 6, x + 1, 25, all, tone(STEEL, 3));
  build(r, hang, tube, fan);
  r.draw(ring);
}

/** Cartel verde de salida con flecha, colgado del techo. */
function salida(r: Raster): void {
  const w = r.width;
  const hang = layerOf(r);
  for (const x of [5, w - 6]) hang.fill(x, 0, x, 4, all, tone(STEEL, 3));
  const sign = layerOf(r);
  box(sign, 1, 4, w - 2, 18, GREEN);
  const art = layerOf(r);
  // Flecha y una persona corriendo (simplificada).
  art.fill(5, 10, 16, 12, all, tone(WHITE, 0));
  art.polygon(
    [
      [16, 7],
      [22, 11],
      [16, 15],
    ],
    tone(WHITE, 0),
  );
  art.ellipse(25.5, 8, 1.6, 1.6, tone(WHITE, 0));
  art.segment([25, 10], [24, 14], 0.8, tone(WHITE, 0));
  art.segment([24, 14], [27, 16], 0.6, tone(WHITE, 0));
  art.segment([24, 14], [22, 16], 0.6, tone(WHITE, 0));
  art.segment([25, 11], [28, 12], 0.6, tone(WHITE, 0));
  build(r, hang, sign);
  r.draw(art);
}

/** Cartel de velocidad máxima (40) en un poste. */
function velocidad(r: Raster): void {
  const base = r.height - 1;
  const cx = 8;
  const post = layerOf(r);
  post.fill(cx - 1, 14, cx, base, all, (x) => tone(STEEL, x < cx ? 1 : 3));
  const disc = layerOf(r);
  disc.ellipse(cx - 0.5, 8, 7, 7, tone(RED, 1));
  const face = layerOf(r);
  face.ellipse(cx - 0.5, 8, 5, 5, tone(WHITE, 0));
  digits(face, '40', cx - 4, 6, tone(DARK, 1));
  build(r, post, disc);
  r.draw(face);
}

/** Gabinete de matafuegos rojo en la pared. */
function matafuego(r: Raster): void {
  const base = r.height - 1;
  const cab = layerOf(r);
  box(cab, 2, base - 26, 13, base - 8, RED);
  const ext = layerOf(r);
  ext.fill(5, base - 22, 10, base - 11, all, (x) => tone(RED, x < 7 ? 0 : 2));
  ext.fill(6, base - 24, 9, base - 23, all, tone(DARK, 0));
  ext.fill(7, base - 21, 8, base - 20, all, tone(WHITE, 0));
  build(r, cab);
  r.draw(ext);
}

/** Teléfono de emergencia (SOS): columnita naranja. */
function telefono(r: Raster): void {
  const base = r.height - 1;
  const col = layerOf(r);
  box(col, 3, base - 28, 12, base, ORANGE);
  const det = layerOf(r);
  det.fill(5, base - 24, 10, base - 19, all, tone(DARK, 0));
  det.fill(6, base - 23, 9, base - 21, all, tone(SODIUM, 0));
  det.fill(5, base - 15, 10, base - 14, all, tone(WHITE, 0));
  det.fill(5, base - 12, 10, base - 11, all, tone(WHITE, 0));
  build(r, col);
  r.draw(det);
}

/** Tramo de caño en la pared (32 px), con abrazaderas. */
function canio(r: Raster): void {
  const y = 6;
  const pipe = layerOf(r);
  pipe.fill(0, y, r.width - 1, y + 5, all, (_x, py) => tone(PIPE, py === y ? 0 : py < y + 3 ? 1 : py < y + 5 ? 2 : 3));
  const clamps = layerOf(r);
  for (const x of [6, 22]) clamps.fill(x, y - 1, x + 2, y + 6, all, (px) => tone(STEEL, px === x ? 1 : 3));
  build(r, pipe, clamps);
}

/** Cono naranja con banda reflectiva. */
function cono(r: Raster): void {
  const base = r.height - 1;
  const c = layerOf(r);
  c.polygon(
    [
      [6, base - 13],
      [9, base - 13],
      [12, base - 2],
      [3, base - 2],
    ],
    (x) => tone(ORANGE, x < 7 ? 0 : x < 9 ? 1 : 2),
  );
  c.fill(1, base - 2, 14, base, all, tone(ORANGE, 3));
  const band = layerOf(r);
  band.fill(5, base - 8, 10, base - 7, all, tone(WHITE, 0));
  build(r, c);
  r.draw(band);
}

/** Mancha de humedad en la pared (filtración vieja). */
function mancha(r: Raster): void {
  const m = layerOf(r);
  m.ellipse(16, 8, 10, 6, tone(STAIN, 0));
  m.fill(13, 8, 18, r.height - 3, (x, y) => (x - 15.5) ** 2 < 6 - (y - 8) / 6, tone(STAIN, 0));
  m.ellipse(16, 8, 6, 3, tone(STAIN, 1));
  r.draw(m);
}

/** Boca de un carril lateral: arco oscuro con franjas de peligro (de ahí salen los autos). */
function boca(r: Raster): void {
  const w = r.width;
  const base = r.height - 1;
  const frame = layerOf(r);
  frame.fill(0, 6, w - 1, base, all, (x, y) => {
    const stripe = Math.floor((x + y) / 4) % 2 === 0;
    return y < 12 ? (stripe ? tone(YELLOW, 1) : tone(DARK, 0)) : tone(STEEL, x < 4 ? 1 : x > w - 5 ? 3 : 2);
  });
  const hole = layerOf(r);
  hole.fill(5, 13, w - 6, base, all, (_x, y) => (y < 20 ? tone(DARK, 0) : y < 30 ? tone(DARK, 1) : tone(DARK, 2)));
  build(r, frame);
  r.draw(hole);
}

/** Baranda de hormigón con un pasamanos (32 px), al borde de la vereda. */
function baranda(r: Raster): void {
  const base = r.height - 1;
  const rail = layerOf(r);
  rail.fill(0, base - 18, r.width - 1, base - 16, all, (_x, y) => tone(STEEL, y === base - 18 ? 0 : 2));
  for (const x of [2, 18]) rail.fill(x, base - 16, x + 2, base, all, (px) => tone(STEEL, px === x ? 1 : 3));
  const curb = layerOf(r);
  curb.fill(0, base - 4, r.width - 1, base, all, (x) => (Math.floor(x / 8) % 2 ? tone(YELLOW, 1) : tone(DARK, 0)));
  build(r, rail, curb);
}

const DEFS: readonly StampDef[] = [
  { name: 'ventilador', w: 4, h: 2, draw: ventilador },
  { name: 'salida', w: 2, h: 2, draw: salida },
  { name: 'boca', w: 3, h: 3, draw: boca },
  { name: 'lampara', w: 2, h: 1, draw: lampara },
  { name: 'velocidad', w: 1, h: 3, draw: velocidad },
  { name: 'matafuego', w: 1, h: 2, draw: matafuego },
  { name: 'telefono', w: 1, h: 2, draw: telefono },
  { name: 'canio', w: 2, h: 1, draw: canio },
  { name: 'cono', w: 1, h: 1, draw: cono },
  { name: 'mancha', w: 2, h: 2, draw: mancha },
  { name: 'baranda', w: 2, h: 2, draw: baranda },
];

let cached: DecoTileset | null = null;

/** Tileset de decoración del Túnel (16 columnas de tiles de 16 px). */
export function tunelTileset(): DecoTileset {
  cached ??= packTileset('tunel', 16, T, TUNEL_PALETTE, DEFS);
  return cached;
}

/** Suelo del Túnel: cordón de hormigón con juntas, paneles grises que se oscurecen, rejillas de metal. */
export const TUNEL_GROUND: GroundStyle = {
  outline: 0x1c1a26,
  curb: [0xeef0f4, 0xcdd2da, 0xa4abb8, 0x7c8494],
  joint: 0x5e6474,
  brick: [0xa8b2c0, 0x939daf, 0x7e889c, 0x687286, 0x535c70, 0x40485a],
  mortar: [0x5a6272, 0x4a5262, 0x3c4252, 0x2e3442],
  plank: [0xd6dce6, 0xaab2c0, 0x7e8698, 0x565e70],
  block: { w: 24, h: 12 },
};
