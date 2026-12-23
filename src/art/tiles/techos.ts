import { hash2 } from '../pixel/shapes';
import { compose, Raster } from '../pixel/Raster';
import { litTone, type Ramp } from '../pixel/shading';
import { packTileset, type DecoTileset, type StampDef } from './tileset';
import type { GroundStyle } from './zones';

/**
 * Zona Techos (de noche): paleta fría de luna, figuras de decoración para Tiled (antenas,
 * parabólica, chimenea, tanque chico, tendedero con ropa, claraboya, turbina de ventilación,
 * macetas, gato de chapa en la veleta…) y estilo del suelo (tejas sobre pared de ladrillo).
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

const OUTLINE = ramp(0x140e22)[0] ?? 1;
const METAL = ramp(0xc8d0e4, 0x98a2bc, 0x6c7692, 0x4a526c, 0x323850);
const BRICK = ramp(0xb07a78, 0x8c5c62, 0x6a4450, 0x4a3040);
const PLASTER = ramp(0xb8bcd4, 0x9498b4, 0x707494, 0x505474);
const TANKC = ramp(0x9aa8c8, 0x7684a8, 0x566286, 0x3c4666);
const GLASS = ramp(0xfff2b0, 0xffd870, 0xe0a848);
const CLOTH_A = ramp(0xff9ab0, 0xd8647e, 0xa04460);
const CLOTH_B = ramp(0x9ae0ff, 0x5aa0d8, 0x3a6aa0);
const CLOTH_C = ramp(0xfff0a0, 0xd8c060, 0xa08a40);
const LEAF = ramp(0x8ccc8a, 0x5c9c6a, 0x3c7052, 0x284c3c);
const POT = ramp(0xd88a6a, 0xa85e4a, 0x7a3e36);
const ROPE = ramp(0xd8d0c0, 0xa49c8c);

export const TECHOS_PALETTE: readonly number[] = PALETTE;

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
/** Caño vertical con brillo a la izquierda. */
const pole = (l: Raster, x: number, y0: number, y1: number, w: number, rp: Ramp) =>
  l.fill(x, y0, x + w - 1, y1, all, (px) => tone(rp, px === x ? 0 : px === x + w - 1 ? 3 : 1));

/** Antena de TV: mástil con varillas cada vez más cortas. */
function antena(r: Raster): void {
  const cx = Math.floor(r.width / 2);
  const base = r.height - 1;
  const l = layerOf(r);
  pole(l, cx - 1, 10, base - 2, 2, METAL);
  l.fill(cx - 4, base - 3, cx + 4, base, all, (x) => tone(METAL, x < cx ? 1 : 3));
  const rods = layerOf(r);
  [
    [14, 13],
    [22, 11],
    [30, 9],
    [38, 7],
    [46, 5],
  ].forEach(([y, hw]) => {
    if (y === undefined || hw === undefined) return;
    rods.segment([cx - hw, y], [cx + hw, y], 0.6, tone(METAL, 1));
    rods.set(cx - hw, y + 1, tone(METAL, 2));
    rods.set(cx + hw, y + 1, tone(METAL, 2));
  });
  // Cable que baja.
  rods.bezier(
    [
      [cx + 1, base - 30],
      [cx + 6, base - 20],
      [cx + 9, base - 10],
      [cx + 12, base],
    ],
    0.4,
    0.4,
    tone(METAL, 4),
  );
  build(r, l);
  r.draw(rods);
}

/** Antena parabólica en su soporte. */
function parabolica(r: Raster): void {
  const base = r.height - 1;
  const arm = layerOf(r);
  pole(arm, 14, base - 12, base, 3, METAL);
  arm.segment([16, base - 14], [22, base - 22], 0.8, tone(METAL, 2));
  const dish = layerOf(r);
  dish.ellipse(12, base - 18, 8, 11, (x, y) => litTone(x, y, 9, base - 23, 8, 11, PLASTER));
  dish.ellipse(14, base - 18, 4, 7, tone(PLASTER, 2));
  const lnb = layerOf(r);
  lnb.segment([14, base - 18], [24, base - 22], 0.6, tone(METAL, 1));
  lnb.fill(23, base - 24, 26, base - 20, all, tone(METAL, 3));
  build(r, arm, dish, lnb);
}

/** Chimenea de ladrillo con sombrerete y un hilo de humo. */
function chimenea(r: Raster): void {
  const base = r.height - 1;
  const w = r.width;
  const body = layerOf(r);
  body.fill(6, base - 26, w - 7, base, all, (x, y) => {
    const row = Math.floor((base - y) / 4);
    const off = row % 2 ? 4 : 0;
    if ((base - y) % 4 === 0 || (x + off) % 8 === 0) return tone(BRICK, 3);
    return tone(BRICK, x < 10 ? 0 : x > w - 11 ? 2 : 1);
  });
  const cap = layerOf(r);
  cap.fill(4, base - 30, w - 5, base - 27, all, (x) => tone(PLASTER, x < 8 ? 0 : 1));
  cap.fill(10, base - 34, w - 11, base - 31, all, tone(METAL, 2));
  build(r, body, cap);
  const smoke = layerOf(r);
  for (const [sx, sy, rad] of [
    [w / 2 + 1, base - 38, 2],
    [w / 2 + 3, base - 43, 2.5],
    [w / 2 + 2, base - 49, 1.8],
  ] as const)
    smoke.ellipse(sx, sy, rad, rad, tone(PLASTER, 1));
  r.draw(smoke);
}

/** Tanque de agua chico sobre una base de ladrillo. */
function tanquito(r: Raster): void {
  const base = r.height - 1;
  const w = r.width;
  const stand = layerOf(r);
  stand.fill(5, base - 10, w - 6, base, all, (x, y) => ((base - y) % 4 === 0 ? tone(BRICK, 3) : tone(BRICK, x < 9 ? 0 : 1)));
  const drum = layerOf(r);
  drum.fill(4, base - 30, w - 5, base - 11, all, (x, y) => ((base - 11 - y) % 7 === 0 ? tone(TANKC, 3) : litTone(x, y, 10, base - 26, 12, 12, TANKC)));
  drum.ellipse(w / 2, base - 30, w / 2 - 4, 3, tone(TANKC, 0));
  build(r, stand, drum);
}

/** Tendedero: dos postes, la soga y ropa colgada (con broches). */
function tendedero(r: Raster): void {
  const base = r.height - 1;
  const w = r.width;
  const posts = layerOf(r);
  pole(posts, 2, base - 28, base, 2, METAL);
  pole(posts, w - 4, base - 28, base, 2, METAL);
  const clothes = layerOf(r);
  const sag = (x: number) => base - 26 + Math.round(Math.sin((x / w) * Math.PI) * 3);
  // Remera, medias y un pantalón.
  const tee = 12;
  clothes.polygon(
    [
      [tee - 6, sag(tee) + 1],
      [tee + 6, sag(tee) + 1],
      [tee + 8, sag(tee) + 5],
      [tee + 5, sag(tee) + 6],
      [tee + 5, sag(tee) + 14],
      [tee - 5, sag(tee) + 14],
      [tee - 5, sag(tee) + 6],
      [tee - 8, sag(tee) + 5],
    ],
    (x, y) => litTone(x, y, tee - 3, sag(tee) + 4, 7, 7, CLOTH_A),
  );
  const sock = 26;
  clothes.fill(sock, sag(sock) + 1, sock + 2, sag(sock) + 9, all, tone(CLOTH_C, 1));
  clothes.fill(sock, sag(sock) + 8, sock + 5, sag(sock) + 10, all, tone(CLOTH_C, 1));
  const pants = 38;
  clothes.fill(pants - 5, sag(pants) + 1, pants + 5, sag(pants) + 5, all, tone(CLOTH_B, 1));
  clothes.fill(pants - 5, sag(pants) + 5, pants - 1, sag(pants) + 17, all, (x) => tone(CLOTH_B, x < pants - 3 ? 0 : 1));
  clothes.fill(pants + 1, sag(pants) + 5, pants + 5, sag(pants) + 17, all, (x) => tone(CLOTH_B, x < pants + 3 ? 1 : 2));
  build(r, posts, clothes);
  const rope = layerOf(r);
  for (let x = 3; x < w - 3; x++) rope.set(x, sag(x), tone(ROPE, 0));
  for (const x of [tee - 4, tee + 4, sock + 1, pants - 3, pants + 3]) rope.set(x, sag(x), tone(CLOTH_C, 0));
  r.draw(rope);
}

/** Claraboya iluminada desde adentro. */
function claraboya(r: Raster): void {
  const base = r.height - 1;
  const w = r.width;
  const frame = layerOf(r);
  frame.polygon(
    [
      [2, base],
      [w / 2, base - 12],
      [w - 3, base],
    ],
    (x, y) => {
      const n = hash2(x, y);
      if ((x + y) % 9 === 0 || Math.abs(x - w / 2) < 1) return tone(METAL, 3);
      return n > 0.92 ? tone(GLASS, 0) : tone(GLASS, (base - y) > 7 ? 1 : 2);
    },
  );
  build(r, frame);
}

/** Turbina de ventilación (la "cebolla" giratoria de chapa). */
function turbina(r: Raster): void {
  const base = r.height - 1;
  const cx = r.width / 2;
  const l = layerOf(r);
  l.fill(cx - 3, base - 6, cx + 2, base, all, (x) => tone(METAL, x < cx ? 1 : 3));
  l.ellipse(cx, base - 13, 7, 7, (x, y) => (Math.floor(x - cx + 8) % 3 === 0 ? tone(METAL, 3) : litTone(x, y, cx - 3, base - 16, 7, 7, METAL)));
  l.fill(cx - 1, base - 22, cx, base - 20, all, tone(METAL, 2));
  build(r, l);
}

/** Maceta con malvón. */
function maceta(r: Raster): void {
  const base = r.height - 1;
  const cx = r.width / 2;
  const pot = layerOf(r);
  pot.polygon(
    [
      [cx - 7, base - 10],
      [cx + 7, base - 10],
      [cx + 5, base],
      [cx - 5, base],
    ],
    (x) => tone(POT, x < cx - 2 ? 0 : x < cx + 3 ? 1 : 2),
  );
  const plant = layerOf(r);
  for (const [bx, by, rad] of [
    [cx - 5, base - 14, 4],
    [cx + 4, base - 15, 4],
    [cx, base - 19, 4.5],
  ] as const)
    plant.ellipse(bx, by, rad, rad * 0.8, (x, y) => litTone(x, y, bx - 1, by - 1, rad, rad, LEAF));
  const flowers = layerOf(r);
  for (const [fx, fy] of [
    [cx - 2, base - 22],
    [cx + 4, base - 19],
    [cx - 6, base - 17],
  ] as const)
    flowers.ellipse(fx, fy, 1.6, 1.6, tone(CLOTH_A, 1));
  build(r, pot, plant);
  r.draw(flowers);
}

/** Veleta con un gallito de chapa. */
function veleta(r: Raster): void {
  const base = r.height - 1;
  const cx = Math.floor(r.width / 2);
  const l = layerOf(r);
  pole(l, cx - 1, 12, base, 2, METAL);
  l.segment([cx - 7, 22], [cx + 7, 22], 0.5, tone(METAL, 2));
  const rooster = layerOf(r);
  rooster.polygon(
    [
      [cx - 7, 9],
      [cx - 3, 3],
      [cx + 1, 6],
      [cx + 7, 2],
      [cx + 6, 9],
      [cx, 12],
    ],
    (x) => tone(METAL, x < cx ? 1 : 2),
  );
  build(r, l, rooster);
}

/** Pared con ventana iluminada (mampara de techo de otra casa). */
function ventana(r: Raster): void {
  const w = r.width;
  const base = r.height - 1;
  const wall = layerOf(r);
  wall.fill(0, base - 30, w - 1, base, all, (x, y) => (hash2(x, y) > 0.94 ? tone(PLASTER, 3) : tone(PLASTER, x < 3 ? 1 : 2)));
  const win = layerOf(r);
  win.fill(7, base - 24, w - 8, base - 8, all, (x, y) => (x === Math.floor(w / 2) || y === base - 16 ? tone(METAL, 3) : tone(GLASS, y < base - 18 ? 0 : 1)));
  build(r, wall, win);
}

const DEFS: readonly StampDef[] = [
  { name: 'antena', w: 2, h: 4, draw: antena },
  { name: 'parabolica', w: 2, h: 2, draw: parabolica },
  { name: 'chimenea', w: 2, h: 4, draw: chimenea },
  { name: 'tanquito', w: 2, h: 3, draw: tanquito },
  { name: 'tendedero', w: 3, h: 3, draw: tendedero },
  { name: 'claraboya', w: 2, h: 1, draw: claraboya },
  { name: 'turbina', w: 1, h: 2, draw: turbina },
  { name: 'maceta', w: 1, h: 2, draw: maceta },
  { name: 'veleta', w: 1, h: 4, draw: veleta },
  { name: 'ventana', w: 2, h: 2, draw: ventana },
];

let cached: DecoTileset | null = null;

/** Tileset de decoración de los Techos (16 columnas de tiles de 16 px). */
export function techosTileset(): DecoTileset {
  cached ??= packTileset('techos', 16, T, TECHOS_PALETTE, DEFS);
  return cached;
}

/** Suelo de los Techos: tejas coloniales a la luz de la luna sobre pared de ladrillo. */
export const TECHOS_GROUND: GroundStyle = {
  outline: 0x140e22,
  curb: [0xe8a088, 0xc06a5a, 0x96484a, 0x6c3240],
  joint: 0x5a2836,
  brick: [0x8c6470, 0x785462, 0x644656, 0x50384a, 0x3e2c3e, 0x2e2032],
  mortar: [0x3a2a3c, 0x302234, 0x261c2c, 0x1e1624],
  plank: [0xb8c0d8, 0x8c96b4, 0x687290, 0x4a526e],
};
