import { compose, Raster, type Point } from '../pixel/Raster';
import { bandTone, lit, litTone, type Ramp } from '../pixel/shading';
import type { AnimationDef, SheetSpec, SpriteFrame } from '../spritesheet';

/**
 * Enemigos (Costanera: mini aspiradora, mosquito, pescado robot, paloma; Barrancas: rata,
 * chicharra robot), los
 * bichitos que se liberan (mariposa, pajarito) y la nubecita al reventarlos.
 * Mismo estilo que los personajes: contorno oscuro, sombreado suave con luz de arriba a la
 * izquierda y varios tonos por material.
 * Cuadros de 40×40 con origen en el centro (20, 20): los enemigos se ubican por su centro.
 * Todos miran a la izquierda; se espejan para mirar a la derecha.
 */

const PALETTE: number[] = [0x000000];
/** Agrega una rampa de colores a la paleta y devuelve sus índices. */
function ramp(...colors: number[]): Ramp {
  const out: number[] = [];
  for (const c of colors) {
    out.push(PALETTE.length);
    PALETTE.push(c);
  }
  return out;
}
const one = (c: number): number => ramp(c)[0] ?? 0;

const OUTLINE = one(0x1e1418);
const WHITE = one(0xffffff);
const PUPIL = one(0x221820);
const EYE_SHADE = one(0xc9d2e6);
const METAL = ramp(0xf6f8fc, 0xd8dce6, 0xaeb3c2, 0x80859a, 0x585c6e);
const DARK = ramp(0x6a6e80, 0x4a4e5e, 0x33364a, 0x24263a);
const MINT = ramp(0xd6fbef, 0xa6e8d6, 0x72c6b0, 0x4c9888, 0x336e66);
const SCREEN = ramp(0x4a6a86, 0x2c4058, 0x1c2a3e);
const LED = ramp(0xc8fff4, 0x6ff0e0, 0x2fb8b0);
const RED = ramp(0xffa08a, 0xe8503f, 0xb3302f, 0x7c1f2a);
const GREEN = ramp(0xc4ffcc, 0x6fe08a);
const PINK = ramp(0xffe2ea, 0xf7b3c6, 0xd884a0, 0xa65a78, 0x7a3e5a);
const STRIPE = ramp(0x8a5a74, 0x5e3a52);
const WING = ramp(0xf6fcff, 0xdbeef8, 0xb4d2e6);
const BLUE = ramp(0xd2ecff, 0x84c0f0, 0x4f8ed0, 0x3466a8, 0x244878);
const GOLD = ramp(0xfff4b0, 0xffd84a, 0xd8a628, 0x9c741c);
const PIGEON = ramp(0xeeeef8, 0xc4c4d8, 0x9c9cb6, 0x74748e, 0x52526a);
const NECK = ramp(0xb6f4da, 0x74cfae, 0x4f9e98, 0x6a5a9e);
const BAR = ramp(0x3e3e52);
const BEAK = ramp(0xffc27a, 0xf2903f, 0xb8602a);
const LEG = ramp(0xffb2c2, 0xe07a92);
const LILAC = ramp(0xf0e2ff, 0xd0b0f6, 0xa682dc, 0x7858b0);
const YELLOW = ramp(0xfffbd0, 0xffe878, 0xe8b838, 0xa87c24);
const CLOUD = ramp(0xffffff, 0xf0f2fa, 0xd4d8e8, 0xaeb2c8);
const RAT = ramp(0xd8d4dc, 0xaea8b8, 0x88809a, 0x66607a, 0x4a4560);
const RAT_PINK = ramp(0xffd6e0, 0xf4a6b8, 0xd07890);
const CICADA = ramp(0xd8f4a0, 0xa8d86a, 0x78b048, 0x50843a, 0x36602e);
const DUST = ramp(0xf4ead8, 0xd8c8ac);
const ROACH = ramp(0xe8a868, 0xc07840, 0x965428, 0x6c3a1c, 0x4a2614);
const ROACH_LEG = ramp(0x8a5030, 0x5c3420);
const BAG = ramp(0x8a90b4, 0x5c6288, 0x3e4266, 0x2a2d4a, 0x1c1e34);
const TIE = ramp(0xffe070, 0xe0a830);
const FUR_GREY = ramp(0xd4d4e0, 0xa8a8bc, 0x80809a, 0x5c5c76, 0x40405a);
const FUR_ORANGE = ramp(0xffdca8, 0xf4ae68, 0xd88442, 0xa85e2e, 0x743e22);
const FUR_BLACK = ramp(0x74748a, 0x52526a, 0x3a3a4e, 0x2a2a3a, 0x1c1c28);
const CAT_EYE = ramp(0xfff07a, 0xd8c040);
const CAN = ramp(0xf0f4fa, 0xb8c0d0, 0x80889c);
const HOSE_GREEN = ramp(0xc8f4a8, 0x86d26a, 0x4fa64a, 0x357a3e, 0x24563a);
const GRASS = ramp(0x9ee06a, 0x62b048, 0x3a8038);
const WATER = ramp(0xffffff, 0xbfe6fa, 0x6ab4e0, 0x3a7ec0);

const ENEMIES_PALETTE: readonly number[] = PALETTE;

export const ENEMY_FRAME = 40;
const C = 20;

const c = (r: Ramp, i: number): number => r[Math.min(r.length - 1, Math.max(0, i))] ?? 0;
const layer = () => new Raster(ENEMY_FRAME, ENEMY_FRAME);
/** Compone partes (de atrás hacia adelante) con contorno entre ellas y en la silueta. */
const build = (...parts: Raster[]) =>
  compose(
    ENEMY_FRAME,
    ENEMY_FRAME,
    parts.map((p) => ({ layer: p, outline: true })),
    OUTLINE,
  );
/** Detalles que van encima sin contorno propio (ojos, remaches, rayas). */
const overlay = (base: Raster, top: Raster) => base.draw(top);

/** Ojo grande y tierno: blanco sombreado abajo, pupila y brillo. `look` corre la pupila. */
function cuteEye(r: Raster, x: number, y: number, size: number, look = -1): void {
  r.ellipse(x, y, size, size + 0.3, (_px, py) => (py > y + size * 0.45 ? EYE_SHADE : WHITE));
  const px = x + look * size * 0.3;
  r.ellipse(px, y + 0.3, size * 0.62, size * 0.72, PUPIL);
  r.set(Math.round(px - size * 0.3), Math.round(y - size * 0.35), WHITE);
}

// ---------------------------------------------------------------------------
// Mini aspiradora: disco visto de costado, tapa menta con domo, visor con ojos LED,
// paragolpes, ruedas y un cepillo que gira adelante.

const VACUUM_FLOOR = 26; // borde de abajo de la caja de choque (centro + 6)

function vacuumFrame(i: number, turning: boolean): Raster {
  const top = 15;
  const bottom = VACUUM_FLOOR - 2;
  const wheels = layer();
  for (const wx of [12, 28]) {
    wheels.ellipse(wx, bottom, 2.6, 2.4, lit(wx, bottom, 2.6, 2.4, DARK));
    wheels.set(wx + (i === 0 ? -1 : 1), bottom, c(DARK, 0));
  }
  const body = layer();
  // Cápsula aplanada.
  body.fill(4, top + 2, 36, bottom, (x, y) => {
    const dx = x < 9 ? 9 - x : x > 31 ? x - 31 : 0;
    const dy = y < top + 6 ? top + 6 - y : y > bottom - 3 ? y - (bottom - 3) : 0;
    return dx * dx + dy * dy <= 25;
  }, lit(19, top + 6, 17, 9, METAL));
  // Franja oscura en la base.
  body.fill(6, bottom - 2, 34, bottom, (x, y) => body.get(Math.floor(x), Math.floor(y)) !== 0, c(METAL, 3));
  const lid = layer();
  lid.ellipse(21, top + 2, 11, 3.6, lit(19, top, 11, 3.6, MINT));
  lid.ellipse(23, top - 1, 4, 2.2, lit(22, top - 2, 4, 2.2, MINT, 0.2));
  const bumper = layer();
  bumper.fill(3, top + 4, 7, bottom - 2, (x, y) => (x - 7) ** 2 / 16 + (y - (top + bottom) / 2) ** 2 / 16 <= 1, lit(4, top + 6, 4, 6, DARK));
  const face = layer();
  // Visor con dos ojos LED (cian patrullando, rojos al girar).
  face.fill(8, top + 5, 19, top + 10, (x, y) => !((x < 9 || x > 18) && (y < top + 6 || y > top + 9)), (_x, y) => bandTone(y, top + 5, top + 10, SCREEN));
  const eye = turning ? RED : LED;
  for (const ex of [11, 16]) {
    face.ellipse(ex, top + 7.5, 1.4, 1.6, (_x, y) => (y < top + 7 ? c(eye, 0) : c(eye, 1)));
  }
  // Luz de estado arriba y cepillo.
  const extra = layer();
  extra.set(27, top + 5, turning ? c(RED, 1) : c(GREEN, 1));
  extra.set(28, top + 5, turning ? c(RED, 2) : c(GREEN, 0));
  const bristles: Point[] = i === 0 ? [[4, bottom + 1], [6, bottom + 2], [8, bottom + 1]] : [[5, bottom + 2], [7, bottom + 1], [9, bottom + 2]];
  const brush = layer();
  brush.ellipse(6.5, bottom, 2.5, 1.8, lit(6, bottom, 2.5, 1.8, GOLD));
  for (const [x, y] of bristles) brush.set(x, y, c(GOLD, 2));
  return overlay(build(wheels, body, lid, bumper, face, brush), extra);
}

// ---------------------------------------------------------------------------
// Rata: lomo gris redondeado, orejas y cola rosas, hocico con bigotes. Corre en cuatro patas.

const RAT_FLOOR = 26;

function ratFrame(pose: 'sniff0' | 'sniff1' | 'run0' | 'run1' | 'run2' | 'skid'): Raster {
  const run = pose.startsWith('run');
  const skid = pose === 'skid';
  const step = run ? Number(pose.slice(3)) : 0;
  const lean = skid ? 2 : 0;
  const tail = layer();
  const tailY = RAT_FLOOR - 6;
  tail.bezier(
    [
      [30, tailY],
      [34, tailY - 2 + (step % 2) * 2],
      [37, tailY - 6],
      [39, tailY - 4 - (step === 1 ? 2 : 0)],
    ],
    1,
    0.5,
    c(RAT_PINK, 1),
  );
  const legs = layer();
  const feet: readonly (readonly [number, number])[] = run
    ? [
        [[11, 15], [13, 18], [10, 13]][step] ?? [11, 15],
        [[27, 23], [24, 28], [26, 22]][step] ?? [27, 23],
      ].flat().map((x) => [x, RAT_FLOOR] as const)
    : [
        [12, RAT_FLOOR],
        [16, RAT_FLOOR],
        [24, RAT_FLOOR],
        [28, RAT_FLOOR],
      ];
  for (const [fx, fy] of feet) legs.segment([fx + lean, fy - 4], [fx, fy], 1, c(RAT_PINK, 2));
  const body = layer();
  body.ellipse(21 + lean, RAT_FLOOR - 8, 10, 6.5, lit(19 + lean, RAT_FLOOR - 11, 10, 6.5, RAT));
  const head = layer();
  const hx = 10 + lean + (pose === 'sniff1' ? -1 : 0);
  head.ellipse(hx, RAT_FLOOR - 9, 6, 5, lit(hx - 1, RAT_FLOOR - 11, 6, 5, RAT, 0.1));
  head.polygon(
    [
      [hx - 3, RAT_FLOOR - 11],
      [hx - 10, RAT_FLOOR - 7],
      [hx - 3, RAT_FLOOR - 5],
    ],
    (x, y) => litTone(x, y, hx - 5, RAT_FLOOR - 9, 4, 3, RAT, 0.2),
  );
  const ear = layer();
  ear.ellipse(hx + 3, RAT_FLOOR - 15, 3.4, 3.6, lit(hx + 2, RAT_FLOOR - 16, 3.4, 3.6, RAT));
  const face = layer();
  face.ellipse(hx + 3, RAT_FLOOR - 15, 1.6, 1.8, c(RAT_PINK, 1));
  face.set(hx - 10, RAT_FLOOR - 7, c(RAT_PINK, 2));
  face.set(hx - 9, RAT_FLOOR - 8, c(RAT_PINK, 1));
  cuteEye(face, hx - 1, RAT_FLOOR - 10, 1.9);
  // Bigotes.
  for (const dy of [-1, 1]) face.segment([hx - 7, RAT_FLOOR - 7], [hx - 11, RAT_FLOOR - 7 + dy * 2], 0.3, c(RAT, 4));
  const dust = layer();
  if (skid)
    for (const [dx, rad] of [
      [3, 2.5],
      [7, 2],
    ] as const)
      dust.ellipse(dx, RAT_FLOOR - rad, rad, rad, lit(dx, RAT_FLOOR - rad, rad, rad, DUST));
  return overlay(build(tail, legs, body, ear, head, dust), face);
}

// ---------------------------------------------------------------------------
// Gatos secuaces de la banda: mismo títere con otras proporciones y pelaje. Miran a la
// izquierda, con cara de malos (ojos entrecerrados y cejas). El Flaco: gris, finito y con
// pañuelo rojo; el Gordo: naranja atigrado y redondo; el Tirador: negro con pechera blanca y
// gorra amarilla.

const STRAY_FLOOR = 29;
type StrayLook = 'skinny' | 'chubby' | 'thrower';
type StrayPose = 'walk0' | 'walk1' | 'run0' | 'run1' | 'run2' | 'sit' | 'crouch' | 'pant' | 'wind' | 'throw';

const STRAY_LOOK: Record<StrayLook, { fur: Ramp; rx: number; ry: number; leg: number; head: number }> = {
  skinny: { fur: FUR_GREY, rx: 9, ry: 4.5, leg: 7, head: 5 },
  chubby: { fur: FUR_ORANGE, rx: 11, ry: 7.5, leg: 4, head: 5.8 },
  thrower: { fur: FUR_BLACK, rx: 9.5, ry: 5.5, leg: 5, head: 5.5 },
};

function strayFrame(look: StrayLook, pose: StrayPose): Raster {
  const L = STRAY_LOOK[look];
  const F = STRAY_FLOOR;
  const fur = L.fur;
  const sitting = pose === 'sit' || pose === 'pant' || pose === 'wind' || pose === 'throw';
  const run = pose.startsWith('run');
  const step = run ? Number(pose.slice(3)) : pose === 'walk1' ? 1 : 0;
  const low = pose === 'crouch' ? 3 : 0;
  // Cuerpo, cabeza y cola según la pose.
  const bx = sitting ? 23 : 22;
  const by = sitting ? F - 8 : F - L.leg - L.ry + 2 + low;
  const hx = sitting ? 19 : run ? 9 : 11;
  const hy = sitting ? F - 18 : by - L.ry - 1 + low;
  const tail = layer();
  const ty = sitting ? F - 2 : by - 2;
  const wag = pose === 'crouch' ? (step % 2) * 2 : 0;
  tail.bezier(
    sitting
      ? [
          [bx + 5, F - 2],
          [bx + 11, F - 1],
          [bx + 14, F - 6],
          [bx + 12, F - 10],
        ]
      : [
          [bx + L.rx - 1, ty],
          [bx + L.rx + 5, ty - 2],
          [bx + L.rx + 6 + wag, ty - 10],
          [bx + L.rx + 3 + wag, ty - 14],
        ],
    look === 'chubby' ? 2.2 : 1.6,
    1.2,
    (x, y) => litTone(x, y, bx + 10, ty - 8, 8, 8, fur, 0.1),
  );
  const legs = layer();
  if (sitting) {
    legs.segment([bx - 5, F - 8], [bx - 6, F], 1.6, c(fur, 1));
    legs.ellipse(bx + 3, F - 3, 6, 3.5, lit(bx + 2, F - 5, 6, 3.5, fur));
  } else {
    const spread = run ? [6, 2, -2][step] ?? 0 : step ? 2 : -1;
    const top = by + L.ry - 2;
    const pairs: readonly [number, number][] = [
      [bx - L.rx + 3, -spread],
      [bx - L.rx + 6, spread],
      [bx + L.rx - 5, spread],
      [bx + L.rx - 2, -spread],
    ];
    for (const [lx, d] of pairs) legs.segment([lx, top], [lx + d, F - (run && d < 0 ? 2 : 0)], look === 'chubby' ? 1.8 : 1.4, (x) => c(fur, x < bx ? 1 : 2));
  }
  const body = layer();
  if (sitting) body.ellipse(bx, by, 7.5, 8.5, lit(bx - 2, by - 3, 7.5, 8.5, fur));
  else body.ellipse(bx, by, L.rx + (run ? 1 : 0), L.ry - (pose === 'crouch' ? 1 : 0), lit(bx - 3, by - 2, L.rx, L.ry, fur));
  const head = layer();
  const r = L.head;
  head.ellipse(hx, hy, r + 0.5, r, lit(hx - 1, hy - 2, r, r, fur, 0.1));
  const ears = layer();
  for (const ex of [hx - r + 1.5, hx + r - 2]) {
    ears.polygon(
      [
        [ex - 2.5, hy - r + 2],
        [ex, hy - r - 4],
        [ex + 2.5, hy - r + 2],
      ],
      (x, y) => litTone(x, y, ex - 1, hy - r - 2, 3, 3, fur),
    );
  }
  const detail = layer();
  // Ojos entrecerrados de malo, cejas y nariz.
  for (const ex of [hx - 2.5, hx + 1.5]) {
    detail.fill(Math.round(ex) - 1, Math.round(hy) - 1, Math.round(ex) + 1, Math.round(hy), () => true, (_x, y) => (y < hy ? c(CAT_EYE, 0) : c(CAT_EYE, 1)));
    detail.set(Math.round(ex), Math.round(hy), PUPIL);
    detail.segment([ex - 1.5, hy - 2.5 + (ex < hx ? -0.5 : 0.5)], [ex + 1.5, hy - 2 + (ex < hx ? 0.5 : -0.5)], 0.4, PUPIL);
  }
  detail.set(Math.round(hx - 1), Math.round(hy + 2), c(PINK, 2));
  if (pose === 'pant') {
    detail.fill(Math.round(hx - 2), Math.round(hy + 3), Math.round(hx), Math.round(hy + 4), () => true, c(PINK, 1));
    detail.set(Math.round(hx - 1), Math.round(hy + 5), c(PINK, 2));
  }
  // Rayas del atigrado, pañuelo, pechera y gorra.
  if (look === 'chubby') for (let k = -1; k <= 1; k++) detail.segment([bx + k * 5, by - L.ry + 1], [bx + k * 5 + 1, by - L.ry + 4], 0.5, c(fur, 3));
  if (look === 'skinny') detail.fill(Math.round(hx) - 1, Math.round(hy + r - 1), Math.round(hx) + 5, Math.round(hy + r + 1), () => true, (x) => c(RED, x % 2 ? 1 : 2));
  if (look === 'thrower') {
    detail.ellipse(sitting ? bx - 3 : bx - L.rx + 3, sitting ? by - 2 : by + 1, 2.5, 3.5, WHITE);
    detail.fill(Math.round(hx - r), Math.round(hy - r - 1), Math.round(hx + r), Math.round(hy - r + 1), () => true, c(YELLOW, 1));
    detail.fill(Math.round(hx - r - 3), Math.round(hy - r + 1), Math.round(hx - r), Math.round(hy - r + 1), () => true, c(YELLOW, 2));
  }
  const paw = layer();
  if (pose === 'wind' || pose === 'throw') {
    const px = pose === 'wind' ? bx - 1 : hx - 8;
    const py = pose === 'wind' ? hy - 9 : hy + 1;
    paw.segment([bx - 4, by - 3], [px, py], 1.6, c(fur, 1));
    if (pose === 'wind') paw.fill(px - 2, py - 6, px + 2, py - 1, () => true, (x) => c(CAN, x < px ? 0 : 1));
  }
  return overlay(build(tail, legs, body, ears, head, paw), detail);
}

/** Lata que tira el Tirador. */
function canFrame(): Raster {
  const l = layer();
  l.fill(C - 3, C - 4, C + 3, C + 4, () => true, (x, y) => (y === C - 4 || y === C + 4 ? c(CAN, 2) : x < C ? c(CAN, 0) : c(CAN, 1)));
  const d = layer();
  d.fill(C - 3, C - 1, C + 3, C + 1, () => true, (x) => c(RED, x < C ? 1 : 2));
  return overlay(build(l), d);
}

// ---------------------------------------------------------------------------
// Cucaracha: caparazón marrón brillante con la raya del medio, cabecita con ojo tierno, antenas
// largas y seis patitas. Mira a la izquierda; panza abajo en el borde de la caja (y = 25).

const ROACH_BELLY = 25;

function roachFrame(pose: 'crawl0' | 'crawl1' | 'fall'): Raster {
  const step = pose === 'crawl1' ? 1 : 0;
  const fall = pose === 'fall';
  const legs = layer();
  for (let k = 0; k < 3; k++) {
    const lx = 14 + k * 5;
    const swing = (k + step) % 2 === 0 ? -2 : 2;
    if (fall) legs.segment([lx, ROACH_BELLY - 2], [lx + (k - 1) * 2, ROACH_BELLY + 3], 0.5, c(ROACH_LEG, 1));
    else legs.segment([lx, ROACH_BELLY - 2], [lx + swing, ROACH_BELLY], 0.5, c(ROACH_LEG, 1));
  }
  const body = layer();
  body.ellipse(21, ROACH_BELLY - 4, 8.5, 4.2, lit(19, ROACH_BELLY - 7, 8.5, 4.2, ROACH));
  const head = layer();
  head.ellipse(11.5, ROACH_BELLY - 3.5, 3.4, 3, lit(10.5, ROACH_BELLY - 5, 3.4, 3, ROACH, 0.15));
  const antennae = layer();
  const wave = step ? 1 : -1;
  antennae.bezier(
    [
      [10, ROACH_BELLY - 6],
      [7, ROACH_BELLY - 11],
      [3, ROACH_BELLY - 12 + wave],
      [1, ROACH_BELLY - 9 + wave],
    ],
    0.5,
    0.5,
    c(ROACH, 3),
  );
  antennae.bezier(
    [
      [11, ROACH_BELLY - 6],
      [10, ROACH_BELLY - 13],
      [7, ROACH_BELLY - 15 - wave],
      [5, ROACH_BELLY - 14 - wave],
    ],
    0.5,
    0.5,
    c(ROACH, 3),
  );
  const shine = layer();
  // Raya del medio de las alas y brillo.
  shine.segment([14, ROACH_BELLY - 5], [29, ROACH_BELLY - 4], 0.3, c(ROACH, 4));
  shine.segment([16, ROACH_BELLY - 7], [22, ROACH_BELLY - 7.5], 0.3, c(ROACH, 0));
  cuteEye(shine, 10.5, ROACH_BELLY - 4, 1.4);
  return overlay(build(antennae, legs, body, head), shine);
}

// ---------------------------------------------------------------------------
// Bolsa de basura robot: bolsa de consorcio negra y brillosa con el nudo arriba (atado con un
// precinto amarillo) y dos ojos LED enojados. Se achata antes de saltar y se estira en el aire.

const BAG_BOTTOM = 29;

// ---------------------------------------------------------------------------
// Aspersor robot: cabeza verde redonda con boquilla amarilla y dos ojos LED rojos, sobre un caño
// que sale del pasto (mata adelante). Mira a la izquierda; base de la caja en y = 28.

const SPRINKLER_BASE = 28;

function sprinklerFrame(pose: 'idle' | 'rise' | 'spray0' | 'spray1'): Raster {
  const up = pose === 'idle' ? 0 : pose === 'rise' ? 5 : 7;
  const headY = SPRINKLER_BASE - 7 - up;
  const pipe = layer();
  if (up > 0) pipe.fill(C - 2, headY + 3, C + 2, SPRINKLER_BASE, () => true, (x) => c(METAL, x < C ? 1 : 3));
  const head = layer();
  head.ellipse(C, headY, 7, 5, lit(C - 3, headY - 3, 7, 5, HOSE_GREEN, 0.1));
  // Boquilla (gira al regar).
  const nz = pose === 'spray1' ? 1 : -1;
  const nozzle = layer();
  nozzle.fill(C - 2, headY - 9, C + 2, headY - 5, () => true, (x) => c(GOLD, x < C ? 1 : 2));
  nozzle.fill(C - 5 + nz * 2, headY - 10, C + 5 + nz * 2, headY - 9, () => true, c(GOLD, 2));
  const face = layer();
  for (const ex of [C - 4, C + 1]) {
    face.fill(ex, headY - 1, ex + 2, headY, () => true, c(pose === 'idle' ? DARK : RED, 1));
    face.set(ex, headY - 1, c(pose === 'idle' ? DARK : RED, 0));
  }
  face.segment([C - 4, headY + 2], [C + 1, headY + 2], 0.4, c(HOSE_GREEN, 4));
  // Mata de pasto adelante.
  const grass = layer();
  for (let k = -3; k <= 3; k++) {
    const gx = C + k * 2.4;
    const tall = 5 + ((k * 7 + 9) % 3);
    grass.segment([gx, SPRINKLER_BASE], [gx + (k % 2 ? 1 : -1), SPRINKLER_BASE - tall], 0.7, c(GRASS, Math.abs(k) % 3));
  }
  const out = overlay(build(pipe, head, nozzle), face);
  if (pose === 'spray0' || pose === 'spray1') {
    const spray = layer();
    for (let k = -1; k <= 1; k++) spray.segment([C + nz * 2, headY - 11], [C + nz * 2 + k * 5 - 2, headY - 16], 0.5, c(WATER, k === 0 ? 0 : 1));
    out.draw(spray);
  }
  return overlay(out, build(grass));
}

function dropFrame(): Raster {
  const l = layer();
  l.ellipse(C, C + 1, 2.5, 3, (x, y) => (x < C && y < C ? c(WATER, 0) : c(WATER, 1)));
  l.set(C, C - 3, c(WATER, 2));
  return build(l);
}

function bagFrame(pose: 'idle0' | 'idle1' | 'crouch' | 'hop'): Raster {
  const squash = pose === 'crouch' ? 0.75 : pose === 'hop' ? 1.18 : 1;
  const lean = pose === 'idle1' ? 0.6 : 0;
  const ry = 7.5 * squash;
  const rx = 9.5 / Math.sqrt(squash);
  const cy = BAG_BOTTOM - ry;
  const body = layer();
  body.ellipse(C + lean, cy, rx, ry, lit(C - 3 + lean, cy - ry * 0.5, rx, ry, BAG, 0.1));
  const knot = layer();
  const top = cy - ry + 1;
  knot.polygon(
    [
      [C - 3 + lean * 2, top + 1],
      [C - 1 + lean * 2, top - 4],
      [C + 1 + lean * 2, top - 6],
      [C + 3 + lean * 2, top - 3],
      [C + 3 + lean * 2, top + 1],
    ],
    (x) => c(BAG, x < C + lean * 2 ? 1 : 2),
  );
  const face = layer();
  // Precinto, pliegues, brillo y ojos.
  face.fill(Math.round(C - 2 + lean * 2), Math.round(top - 1), Math.round(C + 2 + lean * 2), Math.round(top), () => true, c(TIE, 0));
  face.segment([C + 4 + lean, cy - ry * 0.4], [C + 6 + lean, cy + ry * 0.5], 0.4, c(BAG, 4));
  face.segment([C - 6 + lean, cy - ry * 0.3], [C - 4 + lean, cy - ry * 0.6], 0.4, c(BAG, 0));
  for (const ex of [C - 5, C]) {
    const ey = Math.round(cy - 1);
    face.fill(ex + lean, ey, ex + 2 + lean, ey + 1, () => true, c(RED, 1));
    face.set(Math.round(ex + lean), ey, c(RED, 0));
  }
  face.segment([C - 6 + lean, cy - 3], [C - 3 + lean, cy - 2], 0.4, c(BAG, 4));
  face.segment([C + 3 + lean, cy - 3], [C + 0 + lean, cy - 2], 0.4, c(BAG, 4));
  return overlay(build(knot, body), face);
}

// ---------------------------------------------------------------------------
// Chicharra robot: cuerpo de lata verde con placas, alas transparentes, ojos LED rojos y un
// parlantito en la panza. Vibra antes de chirriar y abre las alas al chirriar.

function cicadaFrame(pose: 'idle' | 'warn0' | 'warn1' | 'chirp'): Raster {
  const ox = pose === 'warn0' ? -1 : pose === 'warn1' ? 1 : 0;
  const open = pose === 'chirp';
  const wings = layer();
  if (open) {
    wings.ellipse(26 + ox, 12, 9, 4, lit(25, 11, 9, 4, WING));
    wings.ellipse(27 + ox, 26, 8, 3.5, lit(26, 25, 8, 3.5, WING, -0.2));
  } else {
    wings.ellipse(27 + ox, 18, 10, 4.5, lit(26, 17, 10, 4.5, WING));
  }
  const legs = layer();
  for (const lx of [16, 20, 24]) legs.segment([lx + ox, 23], [lx + ox - 2, 28], 0.6, c(DARK, 1));
  const body = layer();
  body.ellipse(21 + ox, 20, 9, 5.5, lit(19 + ox, 18, 9, 5.5, CICADA));
  const plates = layer();
  for (const px of [20, 24, 28]) plates.fill(px + ox, 16, px + ox, 24, (x, y) => body.get(Math.floor(x), Math.floor(y)) !== 0, c(CICADA, 3));
  const head = layer();
  head.ellipse(11 + ox, 19, 5.5, 5, lit(10 + ox, 17, 5.5, 5, CICADA, 0.1));
  const face = layer();
  for (const [ex, ey] of [
    [9, 16],
    [13, 15.5],
  ] as const)
    face.ellipse(ex + ox, ey, 1.6, 1.6, (_x, y) => (y < ey ? c(RED, 0) : c(RED, open ? 1 : 2)));
  // Parlantito en la panza.
  face.ellipse(19 + ox, 22, 2, 1.6, open ? c(GOLD, 1) : c(DARK, 1));
  face.set(19 + ox, 22, c(DARK, 3));
  const antenna = layer();
  antenna.segment([10 + ox, 14], [6 + ox, 8], 0.5, c(DARK, 1));
  antenna.set(6 + ox, 8, c(RED, 1));
  return overlay(build(antenna, wings, legs, body, head), overlay(plates, face));
}

// ---------------------------------------------------------------------------
// Mosquito: cabeza con ojo enorme, tórax, panza rayada, alas translúcidas y trompita.

function mosquitoFrame(i: number): Raster {
  const up = i === 0;
  const wings = layer();
  wings.ellipse(22, up ? 9 : 14, 5, up ? 6.5 : 3.5, lit(21, up ? 7 : 13, 5, 6, WING));
  wings.ellipse(27, up ? 11 : 15, 4.2, up ? 5.5 : 3, lit(26, up ? 9 : 14, 4, 5, WING, -0.2));
  const legs = layer();
  for (const [x, k] of [
    [15, -1],
    [19, 0],
    [23, 1],
  ] as const) {
    legs.segment([x, 21], [x + k - 1, 26], 0.5, c(DARK, 1));
    legs.segment([x + k - 1, 26], [x + k * 2, 30], 0.5, c(DARK, 1));
  }
  const belly = layer();
  belly.ellipse(26, 21, 7.5, 4.5, lit(25, 20, 7.5, 4.5, PINK));
  const stripes = layer();
  for (const sx of [23, 26, 29]) stripes.fill(sx, 17, sx, 25, (x, y) => belly.get(Math.floor(x), Math.floor(y)) !== 0, c(STRIPE, sx === 29 ? 1 : 0));
  const thorax = layer();
  thorax.ellipse(18, 19, 4.6, 4.2, lit(17, 18, 4.6, 4.2, PINK, -0.1));
  const head = layer();
  head.ellipse(12, 17, 5.4, 5.2, lit(11, 16, 5.4, 5.2, PINK, 0.1));
  const nose = layer();
  nose.segment([8, 20], [2, 24], 0.7, c(RED, 2));
  nose.set(2, 24, c(RED, 3));
  const face = layer();
  cuteEye(face, 11, 16.2, 2.8);
  return overlay(build(wings, legs, belly, thorax, head, nose), overlay(stripes, face));
}

// ---------------------------------------------------------------------------
// Pescado robot: cuerpo de lata azul con panza de metal, aletas doradas, remaches y cola.
// Dibujado mirando para arriba; al caer se espeja verticalmente.

function fishFrame(up: boolean, i: number): Raster {
  const wag = i === 0 ? -1.5 : 1.5;
  const tail = layer();
  tail.polygon(
    [
      [20, 28],
      [13 + wag, 37],
      [20 + wag * 0.5, 34],
      [27 + wag, 37],
    ],
    lit(20 + wag, 32, 7, 5, GOLD),
  );
  const finL = layer();
  finL.polygon(
    [
      [14, 18],
      [8, 24],
      [14, 25],
    ],
    lit(12, 21, 4, 4, GOLD),
  );
  const finR = layer();
  finR.polygon(
    [
      [26, 18],
      [32, 24],
      [26, 25],
    ],
    lit(28, 21, 4, 4, GOLD, -0.4),
  );
  const body = layer();
  body.ellipse(20, 19, 7.5, 11, lit(19, 18, 7.5, 11, BLUE));
  const belly = layer();
  belly.ellipse(20, 23, 3.6, 5, lit(19, 21, 3.6, 5, METAL, 0.3));
  const detail = layer();
  // Remaches, costura y boquita.
  for (const [x, y] of [
    [15, 22],
    [25, 22],
    [15, 26],
    [25, 26],
  ] as const)
    detail.set(x, y, c(METAL, 1));
  detail.fill(13, 15, 27, 15, (x, y) => body.get(Math.floor(x), Math.floor(y)) !== 0, c(BLUE, 4));
  detail.fill(19, 9, 21, 9, () => true, c(DARK, 2));
  cuteEye(detail, 16.5, 12.5, 2.1, 0);
  cuteEye(detail, 23.5, 12.5, 2.1, 0);
  const fish = overlay(build(tail, finL, finR, body, belly), detail);
  return up ? fish : flipVertical(fish);
}

function flipVertical(src: Raster): Raster {
  const out = new Raster(src.width, src.height);
  for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) out.set(x, src.height - 1 - y, src.get(x, y));
  return out;
}

// ---------------------------------------------------------------------------
// Paloma: gordita, cuello tornasolado, dos barras negras en el ala, patitas rosas.

type PigeonPose = 'perch' | 'warn' | 'dive' | 'fly0' | 'fly1';

function pigeonHead(cx: number, cy: number, puff: number, neckDx = 2.5, neckDy = 5): { neck: Raster; head: Raster; beak: Raster; face: Raster } {
  const neck = layer();
  neck.ellipse(cx + neckDx, cy + neckDy, 4.6 + puff * 0.6, 4.6, (x, y) => (y > cy + neckDy + 1 ? c(NECK, 3) : litTone(x, y, cx + neckDx, cy + neckDy - 1, 4.6, 4.6, NECK)));
  const head = layer();
  head.ellipse(cx, cy, 4.4, 4.2, lit(cx - 1, cy - 1, 4.4, 4.2, PIGEON));
  const beak = layer();
  beak.polygon(
    [
      [cx - 3.5, cy - 0.5],
      [cx - 7.5, cy + 1.2],
      [cx - 3.5, cy + 2],
    ],
    lit(cx - 5, cy + 0.5, 2, 1.2, BEAK),
  );
  beak.set(Math.round(cx - 4), Math.round(cy - 1), WHITE);
  const face = layer();
  face.ellipse(cx - 1.3, cy - 0.5, 1.8, 1.9, (_x, y) => (y > cy ? c(BEAK, 1) : c(BEAK, 0)));
  face.ellipse(cx - 1.5, cy - 0.3, 0.9, 1.1, PUPIL);
  face.set(Math.round(cx - 2), Math.round(cy - 1), WHITE);
  return { neck, head, beak, face };
}

function pigeonFrame(pose: PigeonPose): Raster {
  const puff = pose === 'warn' ? 1.5 : 0;
  if (pose === 'dive') {
    // En picada: cuerpo inclinado hacia abajo-izquierda, alas plegadas hacia atrás.
    const wing = layer();
    wing.polygon(
      [
        [22, 15],
        [35, 8],
        [32, 14],
        [24, 21],
      ],
      lit(28, 13, 6, 5, PIGEON, -0.3),
    );
    const body = layer();
    body.ellipse(21, 20, 8.5, 5.5, lit(20, 18, 8.5, 5.5, PIGEON));
    const bars = layer();
    bars.segment([26, 13], [30, 11], 0.6, c(BAR, 0));
    bars.segment([27, 16], [31, 13], 0.6, c(BAR, 0));
    const { neck, head, beak, face } = pigeonHead(12, 25, 0, 4, -2);
    return overlay(build(wing, body, neck, head, beak), overlay(bars, face));
  }
  const flying = pose === 'fly0' || pose === 'fly1';
  const tail = layer();
  tail.polygon(
    [
      [26, 22],
      [36, 19 + (flying ? -3 : 0)],
      [35, 26],
    ],
    lit(31, 22, 5, 3, PIGEON, -0.5),
  );
  tail.fill(33, 19, 36, 26, (x, y) => tail.get(Math.floor(x), Math.floor(y)) !== 0 && x > 34, c(BAR, 0));
  const legs = layer();
  if (!flying) {
    for (const x of [19, 23]) {
      legs.segment([x, 27], [x, 31], 0.7, c(LEG, 1));
      legs.segment([x - 2, 31], [x + 1, 31], 0.5, c(LEG, 0));
    }
  }
  const body = layer();
  body.ellipse(22, 23, 9 + puff, 6.5 + puff, lit(21, 21, 9 + puff, 6.5 + puff, PIGEON));
  const wing = layer();
  const bars = layer();
  if (flying) {
    const upWing = pose === 'fly0';
    const pts: Point[] = upWing
      ? [
          [18, 20],
          [26, 4],
          [31, 8],
          [28, 21],
        ]
      : [
          [18, 23],
          [29, 34],
          [32, 30],
          [28, 22],
        ];
    wing.polygon(pts, lit(25, upWing ? 12 : 27, 6, 8, PIGEON, -0.2));
    if (upWing) {
      bars.segment([22, 14], [27, 9], 0.6, c(BAR, 0));
      bars.segment([23, 17], [28, 12], 0.6, c(BAR, 0));
    } else {
      bars.segment([23, 27], [28, 31], 0.6, c(BAR, 0));
    }
  } else {
    wing.ellipse(25, 22, 6, 4, lit(24, 21, 6, 4, PIGEON, -0.25));
    bars.segment([22, 22], [29, 22], 0.6, c(BAR, 0));
    bars.segment([23, 24.5], [30, 24.5], 0.6, c(BAR, 0));
  }
  const { neck, head, beak, face } = pigeonHead(13, 14 - puff, puff);
  return overlay(build(tail, legs, body, wing, neck, head, beak), overlay(bars, face));
}

// ---------------------------------------------------------------------------
// Bichitos liberados y nubecita.

function butterflyFrame(i: number): Raster {
  const open = i === 0;
  const w = open ? 5.5 : 2.4;
  const wings = layer();
  for (const s of [-1, 1]) {
    wings.ellipse(C + s * w, C - 3, w, 4.5, lit(C + s * w - 1, C - 4, w, 4.5, LILAC));
    wings.ellipse(C + s * w * 0.8, C + 3, w * 0.75, 3, lit(C + s * w * 0.8, C + 2, w * 0.75, 3, LILAC, -0.3));
  }
  const spots = layer();
  if (open) for (const s of [-1, 1]) spots.ellipse(C + s * 6, C - 3, 1.3, 1.3, c(YELLOW, 1));
  const body = layer();
  body.segment([C, C - 4], [C, C + 5], 0.9, c(DARK, 1));
  body.segment([C, C - 5], [C - 2, C - 8], 0.4, c(DARK, 1));
  body.segment([C, C - 5], [C + 2, C - 8], 0.4, c(DARK, 1));
  return overlay(build(wings, body), spots);
}

function birdFrame(i: number): Raster {
  const wing = layer();
  wing.polygon(
    i === 0
      ? [
          [C, C - 1],
          [C + 4, C - 8],
          [C + 6, C - 1],
        ]
      : [
          [C, C + 1],
          [C + 4, C + 7],
          [C + 6, C],
        ],
    lit(C + 3, C + (i === 0 ? -4 : 3), 3, 4, YELLOW, -0.3),
  );
  const body = layer();
  body.ellipse(C + 1, C + 1, 5, 4, lit(C, C, 5, 4, YELLOW));
  const head = layer();
  head.ellipse(C - 3, C - 3, 3.4, 3.2, lit(C - 4, C - 4, 3.4, 3.2, YELLOW, 0.2));
  const beak = layer();
  beak.polygon(
    [
      [C - 6, C - 3],
      [C - 9, C - 2],
      [C - 6, C - 1],
    ],
    c(BEAK, 1),
  );
  const face = layer();
  face.ellipse(C - 4, C - 3.5, 0.8, 1, PUPIL);
  face.set(C - 3, C - 1, c(PINK, 1));
  return overlay(build(wing, body, head, beak), face);
}

function poofFrame(i: number): Raster {
  const rad = [4, 6, 4][i] ?? 4;
  const spread = [3, 7, 12][i] ?? 12;
  const puffs: Raster[] = [];
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.3;
    const x = C + Math.cos(a) * spread;
    const y = C + Math.sin(a) * spread;
    const r = rad - (k % 3) * 0.5;
    const p = layer();
    p.ellipse(x, y, r, r, lit(x, y, r, r, CLOUD));
    puffs.push(p);
  }
  const center = layer();
  if (i < 2) center.ellipse(C, C, rad + 1, rad + 1, lit(C, C, rad + 1, rad + 1, CLOUD, 0.2));
  return build(...puffs, center);
}

// ---------------------------------------------------------------------------

function buildFrames(): SpriteFrame[] {
  const f: SpriteFrame[] = [];
  for (let i = 0; i < 2; i++) f.push({ name: `vacuum${i}`, raster: vacuumFrame(i, false) });
  f.push({ name: 'vacuumTurn', raster: vacuumFrame(0, true) });
  for (let i = 0; i < 2; i++) f.push({ name: `mosquito${i}`, raster: mosquitoFrame(i) });
  for (let i = 0; i < 2; i++) f.push({ name: `fishUp${i}`, raster: fishFrame(true, i) });
  for (let i = 0; i < 2; i++) f.push({ name: `fishDown${i}`, raster: fishFrame(false, i) });
  for (const p of ['perch', 'warn', 'dive', 'fly0', 'fly1'] as const) f.push({ name: `pigeon_${p}`, raster: pigeonFrame(p) });
  for (const p of ['sniff0', 'sniff1', 'run0', 'run1', 'run2', 'skid'] as const) f.push({ name: `rat_${p}`, raster: ratFrame(p) });
  for (const p of ['idle', 'warn0', 'warn1', 'chirp'] as const) f.push({ name: `cicada_${p}`, raster: cicadaFrame(p) });
  for (const p of ['crawl0', 'crawl1', 'fall'] as const) f.push({ name: `roach_${p}`, raster: roachFrame(p) });
  for (const p of ['idle0', 'idle1', 'crouch', 'hop'] as const) f.push({ name: `bag_${p}`, raster: bagFrame(p) });
  const strayPoses: Record<StrayLook, readonly StrayPose[]> = {
    skinny: ['walk0', 'walk1', 'run0', 'run1', 'run2'],
    chubby: ['sit', 'crouch', 'run0', 'run1', 'run2', 'pant', 'walk0', 'walk1'],
    thrower: ['sit', 'wind', 'throw'],
  };
  for (const look of ['skinny', 'chubby', 'thrower'] as const) for (const p of strayPoses[look]) f.push({ name: `${look}_${p}`, raster: strayFrame(look, p) });
  f.push({ name: 'can', raster: canFrame() });
  f.push({ name: 'drop', raster: dropFrame() });
  for (const p of ['idle', 'rise', 'spray0', 'spray1'] as const) f.push({ name: `sprinkler_${p}`, raster: sprinklerFrame(p) });
  for (let i = 0; i < 2; i++) f.push({ name: `butterfly${i}`, raster: butterflyFrame(i) });
  for (let i = 0; i < 2; i++) f.push({ name: `bird${i}`, raster: birdFrame(i) });
  for (let i = 0; i < 3; i++) f.push({ name: `poof${i}`, raster: poofFrame(i) });
  return f;
}

const loop = (frames: string[], each: number): AnimationDef => ({ frames, timing: { kind: 'fixed', frames: each }, loop: true });

let cached: SheetSpec | null = null;

/** Las animaciones se llaman como el `pose` de cada enemigo. */
export function enemiesSheet(): SheetSpec {
  cached ??= {
    key: 'enemies',
    frameWidth: ENEMY_FRAME,
    frameHeight: ENEMY_FRAME,
    originX: C,
    originY: C,
    palette: ENEMIES_PALETTE,
    frames: buildFrames(),
    animations: {
      vacuum: loop(['vacuum0', 'vacuum1'], 6),
      vacuumTurn: loop(['vacuumTurn'], 60),
      mosquito: loop(['mosquito0', 'mosquito1'], 2),
      fishUp: loop(['fishUp0', 'fishUp1'], 6),
      fishDown: loop(['fishDown0', 'fishDown1'], 6),
      pigeon: loop(['pigeon_perch'], 60),
      pigeonWarn: loop(['pigeon_warn', 'pigeon_perch'], 4),
      pigeonDive: loop(['pigeon_dive'], 60),
      pigeonFly: loop(['pigeon_fly0', 'pigeon_fly1'], 5),
      ratSniff: loop(['rat_sniff0', 'rat_sniff1'], 10),
      ratRun: loop(['rat_run0', 'rat_run1', 'rat_run2'], 4),
      ratSkid: loop(['rat_skid'], 60),
      cicada: loop(['cicada_idle'], 60),
      cicadaWarn: loop(['cicada_warn0', 'cicada_warn1'], 2),
      cicadaChirp: loop(['cicada_chirp', 'cicada_idle'], 3),
      roachCrawl: loop(['roach_crawl0', 'roach_crawl1'], 4),
      roachFall: loop(['roach_fall'], 60),
      sprinklerIdle: loop(['sprinkler_idle'], 60),
      sprinklerRise: loop(['sprinkler_rise', 'sprinkler_idle'], 4),
      sprinklerSpray: loop(['sprinkler_spray0', 'sprinkler_spray1'], 4),
      bagIdle: loop(['bag_idle0', 'bag_idle1'], 14),
      bagCrouch: loop(['bag_crouch'], 60),
      bagHop: loop(['bag_hop'], 60),
      skinnyWalk: loop(['skinny_walk0', 'skinny_walk1'], 8),
      skinnyRun: loop(['skinny_run0', 'skinny_run1', 'skinny_run2'], 4),
      strayFlee: loop(['skinny_run0', 'skinny_run1', 'skinny_run2'], 3),
      chubbySit: loop(['chubby_sit'], 60),
      chubbyCrouch: loop(['chubby_crouch'], 60),
      chubbyRun: loop(['chubby_run0', 'chubby_run1', 'chubby_run2'], 3),
      chubbyPant: loop(['chubby_pant', 'chubby_sit'], 10),
      chubbyWalk: loop(['chubby_walk0', 'chubby_walk1'], 10),
      throwerSit: loop(['thrower_sit'], 60),
      throwerWind: loop(['thrower_wind'], 60),
      throwerThrow: loop(['thrower_throw'], 60),
      butterfly: loop(['butterfly0', 'butterfly1'], 6),
      bird: loop(['bird0', 'bird1'], 5),
      poof: { frames: ['poof0', 'poof1', 'poof2'], timing: { kind: 'fixed', frames: 6 }, loop: false },
    },
  };
  return cached;
}
