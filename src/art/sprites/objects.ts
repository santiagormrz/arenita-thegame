import { compose, Raster, type Point } from '../pixel/Raster';
import { lit, litTone, type Ramp } from '../pixel/shading';
import type { AnimationDef, SheetSpec, SpriteFrame } from '../spritesheet';
import { ARENITA_REFERENCE } from './data/referenceFrames';
import { decodeFrame } from './reference';

/**
 * Objetos del nivel: croquetas, monitores (bolsitas de alimento con premio), resortes,
 * acelerador, pinches, plataforma, tazón de Arenita y efectos (collar, invencibilidad).
 * Mismo estilo que los personajes: contorno oscuro, luz de arriba a la izquierda, varios tonos.
 * Cuadros de 32×32 con origen abajo al centro (16, 32): los objetos de piso se ubican en
 * (x, piso). Los que se ubican por el centro (croquetas, efectos) se dibujan en (16, 16).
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
const t = (r: Ramp, i: number): number => r[Math.max(0, Math.min(r.length - 1, i))] ?? 0;

const OUTLINE = t(ramp(0x2a1c24), 0);
const WHITE = t(ramp(0xffffff), 0);
const KIBBLE = ramp(0xe8aa6a, 0xc78448, 0x9c5f30, 0x744222, 0x52301a);
const KRAFT = ramp(0xf4d8a8, 0xe2bd86, 0xc89e66, 0xa67c4c, 0x82603a);
const LABEL = ramp(0xffffff, 0xf6f0e8, 0xe0d6ca);
const RED = ramp(0xff9a82, 0xe8503f, 0xb8302f, 0x82202a);
const GOLD = ramp(0xfff6b8, 0xffd84a, 0xdca628, 0xa47818);
const PINK = ramp(0xffe4ee, 0xf8b4c8, 0xdc84a0, 0xa85a78);
const METAL = ramp(0xf6f8fc, 0xd6dae4, 0xaab0c0, 0x7e8496, 0x585e70);
const PAD = ramp(0x5a6074, 0x444a5e, 0x30354a);
const BOWL = ramp(0xd6fbef, 0xa8ead8, 0x78cdb6, 0x4f9e8c, 0x377468);
const BLUE = ramp(0xe0f8ff, 0x9fe2ff, 0x5ab8f0);
const PLANK = ramp(0xe8b47e, 0xcc9662, 0xa8764a, 0x7a5032);
const SPIKE = ramp(0xffffff, 0xe4e8ee, 0xb4bac6, 0x7e8494);
const CAR = ramp(0xffb0a0, 0xf0604c, 0xc03a34, 0x8a2428);
const GLASS = ramp(0xd8f0ff, 0x8cc4e8, 0x5a88b8);
const TIRE = ramp(0x5a5a66, 0x34343e, 0x1e1e26);
const LAMP = ramp(0xffffe0, 0xffe070);

// La carita de Arenita para el monitor de vida sale de la hoja de referencia.
const ARENITA_COLORS = new Map<number, number>();
function arenitaColor(refIndex: number): number {
  let c = ARENITA_COLORS.get(refIndex);
  if (c === undefined) {
    c = PALETTE.length;
    PALETTE.push(ARENITA_REFERENCE.palette[refIndex] ?? 0);
    ARENITA_COLORS.set(refIndex, c);
  }
  return c;
}

const OBJECTS_PALETTE: readonly number[] = PALETTE;

export const OBJ_FRAME = 32;
const CX = 16;
/** Centro del cuadro para los objetos que se ubican por el centro. */
const MID = 16;
/** Última fila (apoyada en el piso). */
const FLOOR = 31;

const blank = () => new Raster(OBJ_FRAME, OBJ_FRAME);
const all = () => true;
/** Rectángulo píxel por píxel con coordenadas enteras (para bordes y bandas exactas). */
function rect(r: Raster, x0: number, y0: number, x1: number, y1: number, color: (x: number, y: number) => number): void {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) r.set(x, y, color(x, y));
}
/** Compone partes (de atrás hacia adelante) con contorno entre ellas y en la silueta. */
const build = (...parts: Raster[]) =>
  compose(
    OBJ_FRAME,
    OBJ_FRAME,
    parts.map((layer) => ({ layer, outline: true })),
    OUTLINE,
  );

// ---------------------------------------------------------------------------
// Croquetas

/** Croqueta con forma de pescadito, girando: `squash` es el ancho aparente (1 = de frente). */
function kibble(r: Raster, cx: number, cy: number, squash: number, scale = 1): void {
  const rx = Math.max(0.7, 3.8 * squash * scale);
  const ry = 2.8 * scale;
  if (squash > 0.5) {
    const tx = cx + rx - 0.5;
    r.polygon(
      [
        [tx - 1, cy],
        [tx + 2.4 * squash * scale, cy - 2.2 * scale],
        [tx + 2.4 * squash * scale, cy + 2.2 * scale],
      ],
      lit(tx + 1, cy, 2, 2, KIBBLE, 0.1),
    );
  }
  r.ellipse(cx, cy, rx, ry, lit(cx - 0.5, cy - 0.5, rx, ry, KIBBLE, 0.3));
  if (squash > 0.5) r.set(Math.round(cx - rx * 0.45), Math.round(cy - 0.6), t(KIBBLE, 4));
}

function croquetaFrame(i: number): Raster {
  const r = blank();
  kibble(r, MID - 1, MID, [1, 0.6, 0.2, 0.6][i] ?? 1);
  return build(r);
}

function sparkleFrame(i: number): Raster {
  const r = blank();
  const d = 2 + i * 2;
  const color = i === 2 ? t(GOLD, 1) : WHITE;
  for (const [dx, dy] of [
    [0, -d],
    [0, d],
    [-d, 0],
    [d, 0],
  ] as const) {
    r.set(MID + dx, MID + dy, color);
    if (i > 0) r.set(MID + Math.sign(dx) * (d - 1), MID + Math.sign(dy) * (d - 1), t(GOLD, 0));
  }
  if (i < 2) r.fill(MID - 1, MID - 1, MID + 1, MID + 1, (x, y) => x === MID || y === MID, WHITE);
  return r;
}

// ---------------------------------------------------------------------------
// Monitores: bolsita de alimento de papel con una etiqueta y el premio dibujado.

type Icon = (r: Raster, cx: number, cy: number) => void;

const ICONS: Readonly<Record<string, Icon>> = {
  croquetas: (r, cx, cy) => {
    kibble(r, cx - 2.5, cy + 2, 0.8, 0.75);
    kibble(r, cx + 2.5, cy + 2, 0.8, 0.75);
    kibble(r, cx, cy - 1.5, 0.8, 0.75);
  },
  shield: (r, cx, cy) => {
    // Collar rojo con un cascabel dorado.
    r.fill(cx - 6, cy - 5, cx + 6, cy + 3, (x, y) => {
      const d = ((x - cx) / 6) ** 2 + ((y - cy + 1) / 4) ** 2;
      return d <= 1 && d >= 0.45;
    }, lit(cx, cy - 1, 6, 4, RED));
    r.ellipse(cx, cy + 3.5, 2.2, 2.2, lit(cx - 0.5, cy + 3, 2.2, 2.2, GOLD));
    r.set(cx, cy + 4, t(GOLD, 3));
  },
  shoes: (r, cx, cy) => {
    // Pantufla rosa con pompón.
    r.ellipse(cx, cy + 1.5, 6, 3, lit(cx - 1, cy + 0.5, 6, 3, PINK));
    r.ellipse(cx + 2, cy - 0.5, 3, 2.2, lit(cx + 1.5, cy - 1, 3, 2.2, PINK, 0.2));
    r.ellipse(cx + 2, cy - 3, 1.8, 1.8, (_x, y) => (y > cy - 3 ? t(LABEL, 2) : WHITE));
  },
  invincible: (r, cx, cy) => {
    const pts: Point[] = [];
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const rad = k % 2 === 0 ? 6.2 : 2.7;
      pts.push([cx + Math.cos(a) * rad, cy + 0.5 + Math.sin(a) * rad]);
    }
    r.polygon(pts, lit(cx - 0.5, cy, 5, 5, GOLD));
  },
  life: (r, cx, cy) => {
    // La cara de Arenita, tal cual la hoja de referencia.
    const ref = ARENITA_REFERENCE.frames[0];
    if (!ref) return;
    const { pixels } = decodeFrame(ref);
    const W = 16;
    const H = 15;
    const sx = ref.w - W;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const c = pixels[y * ref.w + sx + x] ?? 0;
        if (c) r.set(Math.round(cx - W / 2 + x), Math.round(cy - H / 2 + y), arenitaColor(c));
      }
  },
};

const BAG_TOP = 6;

function bag(r: Raster): void {
  // Bolsa de papel con la boca doblada arriba, pliegues y sombra a la derecha.
  rect(r, 4, BAG_TOP, 27, FLOOR - 1, (x, y) => {
    if (y <= BAG_TOP + 3) return y === BAG_TOP ? t(KRAFT, 0) : y === BAG_TOP + 3 ? t(KRAFT, 4) : t(KRAFT, 2);
    if (x === 4) return t(KRAFT, 0);
    if (x >= 25) return t(KRAFT, x === 27 ? 4 : 3);
    if (x === 9 || x === 22) return t(KRAFT, y > BAG_TOP + 5 ? 3 : 2);
    if (x === 10 || x === 23) return t(KRAFT, 0);
    if (y >= FLOOR - 2) return t(KRAFT, 3);
    return t(KRAFT, (x * 7 + y * 3) % 11 === 0 ? 2 : 1);
  });
}

function monitorFrame(kind: string): Raster {
  const r = blank();
  bag(r);
  const icon = ICONS[kind];
  const lx0 = 7;
  const ly0 = 12;
  const lx1 = 24;
  const ly1 = 27;
  const label = blank();
  rect(label, lx0, ly0, lx1, ly1, (x, y) => (y === ly0 || x === lx0 ? WHITE : y === ly1 || x === lx1 ? t(LABEL, 2) : t(LABEL, 1)));
  const art = blank();
  icon?.(art, (lx0 + lx1 + 1) / 2, (ly0 + ly1 + 1) / 2);
  return build(r, label, art);
}

function iconFrame(kind: string): Raster {
  const r = blank();
  ICONS[kind]?.(r, MID, MID);
  return build(r);
}

function monitorBrokenFrame(): Raster {
  const r = blank();
  // Bolsa rota, aplastada y abierta, con alguna croqueta suelta.
  r.polygon(
    [
      [3, FLOOR],
      [5, 24],
      [9, 27],
      [13, 22],
      [17, 26],
      [22, 21],
      [25, 26],
      [29, 24],
      [29, FLOOR],
    ],
    (x, y) => (y > 29 ? t(KRAFT, 3) : (Math.floor(x) + Math.floor(y)) % 9 === 0 ? t(KRAFT, 2) : y < 25 ? t(KRAFT, 0) : t(KRAFT, 1)),
  );
  const crumbs = blank();
  kibble(crumbs, 11, 28, 0.7, 0.6);
  return build(r, crumbs);
}

// ---------------------------------------------------------------------------
// Resortes, acelerador, pinches, plataforma

/** Resorte hacia arriba de 28×16: base metálica, espiral y tapa de color. */
function springUpFrame(color: 'yellow' | 'red', open: boolean): Raster {
  const cap = color === 'yellow' ? GOLD : RED;
  const top = open ? FLOOR - 21 : FLOOR - 15;
  const base = blank();
  rect(base, 3, FLOOR - 3, 28, FLOOR, (x, y) => t(METAL, y < FLOOR - 2 ? 1 : y > FLOOR - 1 ? 4 : x > 24 ? 3 : 2));
  const coil = blank();
  for (let y = top + 4; y < FLOOR - 3; y++) {
    const zig = (y - top) % 4 < 2;
    const even = (y - top) % 2 === 0;
    rect(coil, zig ? 9 : 11, y, zig ? 21 : 23, y, (x) => t(METAL, even ? (x > 18 ? 2 : 0) : x > 18 ? 4 : 3));
  }
  const capL = blank();
  rect(capL, 2, top, 29, top + 3, (x, y) => t(cap, y < top + 1 ? 0 : y > top + 2 ? 3 : x > 25 ? 2 : 1));
  return build(base, coil, capL);
}

/** Resorte lateral de 16×28 que empuja hacia la izquierda: base a la derecha, tapa a la izquierda. */
function springSideFrame(open: boolean): Raster {
  const top = FLOOR - 27;
  const capX = open ? 4 : 10;
  const base = blank();
  rect(base, 20, top, 23, FLOOR, (x) => t(METAL, x < 21 ? 1 : x > 22 ? 4 : 2));
  const coil = blank();
  for (let x = capX + 4; x < 20; x++) {
    const zig = (x - capX) % 4 < 2;
    const even = (x - capX) % 2 === 0;
    rect(coil, x, zig ? top + 8 : top + 6, x, zig ? top + 19 : top + 21, (_x, y) => t(METAL, even ? (y > top + 16 ? 2 : 0) : y > top + 16 ? 4 : 3));
  }
  const capL = blank();
  rect(capL, capX, top - 1, capX + 3, FLOOR, (x, y) => t(GOLD, x < capX + 1 ? 0 : x > capX + 2 ? 3 : y > FLOOR - 4 ? 2 : 1));
  return build(base, coil, capL);
}

function boosterFrame(i: number): Raster {
  const pad = blank();
  rect(pad, 0, FLOOR - 7, 31, FLOOR, (_x, y) => {
    const row = Math.floor(y);
    if (row === FLOOR - 7) return t(METAL, 1);
    if (row === FLOOR - 6) return t(METAL, 3);
    return t(PAD, row > FLOOR - 2 ? 2 : row > FLOOR - 4 ? 1 : 0);
  });
  // Tres flechas (chevrones) que se encienden de a una, hacia la derecha.
  const arrows = blank();
  for (let k = 0; k < 3; k++) {
    const x0 = 4 + k * 9;
    const on = k === i;
    const color = on ? WHITE : t(GOLD, 2);
    const edge = on ? t(GOLD, 0) : t(GOLD, 3);
    for (let d = 0; d < 3; d++) {
      arrows.set(x0 + d, FLOOR - 5 + d, color);
      arrows.set(x0 + d, FLOOR - 1 - d, color);
      arrows.set(x0 + d + 1, FLOOR - 5 + d, edge);
      arrows.set(x0 + d + 1, FLOOR - 1 - d, edge);
    }
  }
  return build(pad).draw(arrows);
}

/** Dos pinches de 8 px en un tramo de 16 (en el centro del cuadro). */
function spikesFrame(): Raster {
  const parts: Raster[] = [];
  for (let k = 0; k < 2; k++) {
    const x0 = 8 + k * 8;
    const s = blank();
    s.polygon(
      [
        [x0, FLOOR + 1],
        [x0 + 3.5, FLOOR - 15],
        [x0 + 7.5, FLOOR + 1],
      ],
      (x, y) => t(SPIKE, x < x0 + 2.5 ? 0 : x < x0 + 4 ? 1 : y > FLOOR - 4 ? 3 : 2),
    );
    parts.push(s);
  }
  return build(...parts);
}

/** Tramo de 16 px de una plataforma de madera de 8 de alto (sin contorno a los costados: se repite). */
function plankFrame(): Raster {
  const r = blank();
  for (let y = FLOOR - 7; y <= FLOOR; y++)
    for (let x = 8; x <= 23; x++) {
      let c: number;
      if (y === FLOOR - 7 || y === FLOOR) c = OUTLINE;
      else if (x === 15) c = t(PLANK, 3);
      else if (x === 16 || y === FLOOR - 6) c = t(PLANK, 0);
      else if (y >= FLOOR - 2) c = t(PLANK, 3);
      else if ((x === 11 || x === 20) && y === FLOOR - 4) c = t(PLANK, 3);
      else c = t(PLANK, y < FLOOR - 4 ? 1 : 2);
      r.set(x, y, c);
    }
  return r;
}

/** Tablón suelto de un puente que cede (16×6), con contorno propio y dos clavos. */
function bridgePlankFrame(): Raster {
  const r = blank();
  for (let y = FLOOR - 5; y <= FLOOR; y++)
    for (let x = 8; x <= 23; x++) {
      let c: number;
      if (y === FLOOR - 5 || y === FLOOR || x === 8 || x === 23) c = OUTLINE;
      else if (y === FLOOR - 4) c = t(PLANK, 0);
      else if (y === FLOOR - 1) c = t(PLANK, 3);
      else if ((x === 10 || x === 21) && y === FLOOR - 3) c = t(PLANK, 3);
      else if ((x * 7 + y * 3) % 11 === 0) c = t(PLANK, 2);
      else c = t(PLANK, 1);
      r.set(x, y, c);
    }
  return r;
}

// ---------------------------------------------------------------------------
// Auto del túnel (40×18): se dibuja en un lienzo de 64 y se parte en dos cuadros.

/** El auto mirando a la derecha; `spin` gira las ruedas (0..1). */
function carRaster(spin: number): Raster {
  const r = new Raster(OBJ_FRAME * 2, OBJ_FRAME);
  const x0 = 12;
  const x1 = 51;
  // Carrocería con el capó adelante y la luz de atrás.
  rect(r, x0, FLOOR - 11, x1, FLOOR - 3, (x, y) => {
    if (y === FLOOR - 11) return t(CAR, 0);
    if (y >= FLOOR - 4) return t(CAR, 3);
    if (y === FLOOR - 7 && x > x0 + 2 && x < x1 - 2) return t(CAR, 2);
    return t(CAR, 1);
  });
  // Cabina con dos ventanillas.
  rect(r, x0 + 9, FLOOR - 17, x1 - 12, FLOOR - 12, (x, y) => {
    if (y === FLOOR - 17) return t(CAR, 0);
    if (x === x0 + 9 || x === x1 - 12 || x === x0 + 23) return t(CAR, 1);
    return y === FLOOR - 16 ? t(GLASS, 0) : x < x0 + 14 ? t(GLASS, 1) : t(GLASS, 2);
  });
  rect(r, x1 - 1, FLOOR - 10, x1, FLOOR - 8, () => t(LAMP, 0));
  rect(r, x0, FLOOR - 10, x0 + 1, FLOOR - 8, () => t(RED, 1));
  // Ruedas con rayos que giran.
  for (const cx of [x0 + 8, x1 - 8]) {
    for (let y = FLOOR - 6; y <= FLOOR; y++)
      for (let x = cx - 3; x <= cx + 3; x++) {
        const d = (x - cx) ** 2 + (y - (FLOOR - 3)) ** 2;
        if (d > 11) continue;
        const spoke = (x - cx + (spin ? y - (FLOOR - 3) : -(y - (FLOOR - 3)))) === 0;
        r.set(x, y, d < 2 ? t(METAL, 1) : spoke ? t(TIRE, 0) : t(TIRE, 2));
      }
  }
  // Contorno.
  const out = r.blank();
  for (let y = 0; y < r.height; y++)
    for (let x = 0; x < r.width; x++) {
      if (r.get(x, y) !== 0) continue;
      const n = [r.get(x + 1, y), r.get(x - 1, y), r.get(x, y + 1), r.get(x, y - 1)];
      if (n.some((c) => c !== 0 && c !== OUTLINE)) out.set(x, y, OUTLINE);
    }
  for (let y = 0; y < r.height; y++) for (let x = 0; x < r.width; x++) if (out.get(x, y)) r.set(x, y, OUTLINE);
  return r;
}

function half(r: Raster, side: 0 | 1): Raster {
  const h = blank();
  for (let y = 0; y < OBJ_FRAME; y++) for (let x = 0; x < OBJ_FRAME; x++) h.set(x, y, r.get(x + side * OBJ_FRAME, y));
  return h;
}

// ---------------------------------------------------------------------------
// Carrito de súper (32 de ancho): canasta de alambre, manija roja y cuatro rueditas.

function cartFrame(spin: number): Raster {
  const r = blank();
  const top = FLOOR - 22;
  const bottom = FLOOR - 7;
  // Canasta: trapecio de alambre (más ancho arriba), con el borde de arriba más grueso.
  for (let y = top; y <= bottom; y++) {
    const k = (y - top) / (bottom - top);
    const xa = Math.round(1 + k * 3);
    const xb = Math.round(30 - k * 1);
    for (let x = xa; x <= xb; x++) {
      const edge = y <= top + 1 || y === bottom || x === xa || x === xb;
      const grid = (x - xa) % 5 === 0 || (y - top) % 5 === 0;
      if (edge) r.set(x, y, y === top ? t(METAL, 0) : y === top + 1 ? t(METAL, 1) : OUTLINE);
      else if (grid) r.set(x, y, t(METAL, 2));
    }
  }
  // Manija roja atrás (a la izquierda) y la base.
  rect(r, 0, top - 2, 1, top + 1, () => t(RED, 1));
  rect(r, 4, FLOOR - 6, 28, FLOOR - 5, (_x, y) => t(METAL, y === FLOOR - 6 ? 2 : 3));
  // Rueditas.
  for (const cx of [7, 25]) {
    for (let y = FLOOR - 4; y <= FLOOR; y++)
      for (let x = cx - 2; x <= cx + 2; x++) {
        const d = (x - cx) ** 2 + (y - (FLOOR - 2)) ** 2;
        if (d > 5) continue;
        r.set(x, y, d < 1 ? t(METAL, 1) : (x + y + spin) % 2 === 0 ? t(TIRE, 0) : t(TIRE, 2));
      }
  }
  return r;
}

// ---------------------------------------------------------------------------
// Tazón de Arenita

/** Tazón con `level` de 0 (vacío) a 4 (lleno, con montañita de croquetas). */
function bowlFrame(level: number): Raster {
  const top = FLOOR - 9;
  const food = blank();
  if (level > 0) {
    const h = [0, 1.5, 2.5, 3.5, 5][level] ?? 0;
    const rx = 4 + level * 1.4;
    food.ellipse(CX, top, rx, h + 0.5, (x, y) => {
      // Montañita de croquetas sueltas: cada una con su luz.
      const px = Math.floor(x);
      const py = Math.floor(y);
      const local = (px % 3) + (py % 2);
      if (local === 0) return t(KIBBLE, 0);
      if (local === 3 || (Math.floor(px / 3) + Math.floor(py / 2)) % 4 === 0) return t(KIBBLE, 3);
      return litTone(x, y, CX - 1, top - h, rx, h + 1, KIBBLE);
    });
  }
  // Cuenco: más ancho arriba, con una huellita blanca.
  const bowl = blank();
  bowl.polygon(
    [
      [CX - 12, top],
      [CX + 12, top],
      [CX + 9, FLOOR],
      [CX - 9, FLOOR],
    ],
    (x, y) => (y < top + 1 ? t(BOWL, 0) : y < top + 2 ? t(BOWL, 4) : litTone(x, y, CX - 4, top + 2, 12, 9, BOWL)),
  );
  const paw = blank();
  paw.ellipse(CX, top + 5, 1.6, 1.3, WHITE);
  for (const [dx, dy] of [
    [-2, -2],
    [0, -3],
    [2, -2],
  ] as const)
    paw.set(CX + dx, top + 5 + dy, WHITE);
  return build(food, bowl).draw(paw);
}

/** Croqueta cayendo (animación de llenado). */
function fallingKibbleFrame(): Raster {
  const r = blank();
  kibble(r, MID, MID, 0.7, 0.8);
  return build(r);
}

// ---------------------------------------------------------------------------
// Efectos

/** Collar escudo: anillo de destellos celestes alrededor de Arenita (centro del cuadro). */
function shieldFrame(i: number): Raster {
  const r = blank();
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6 + (i * Math.PI) / 12;
    const x = Math.round(MID + Math.cos(a) * 14.5);
    const y = Math.round(MID + Math.sin(a) * 14.5);
    r.set(x, y, k % 3 === 0 ? WHITE : t(BLUE, 1));
    if (k % 2 === i) r.set(x + 1, y, t(BLUE, 2));
    if (k % 3 === 0) r.set(x, y - 1, t(BLUE, 0));
  }
  return r;
}

/** Estrellita de la invencibilidad. */
function starFrame(i: number): Raster {
  const r = blank();
  const s = [1, 2, 3][i] ?? 1;
  r.fill(MID - s, MID, MID + s, MID, all, t(GOLD, 1));
  r.fill(MID, MID - s, MID, MID + s, all, t(GOLD, 1));
  if (s > 1)
    for (const [dx, dy] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as const)
      r.set(MID + dx, MID + dy, t(GOLD, 0));
  r.set(MID, MID, WHITE);
  return r;
}

// ---------------------------------------------------------------------------

export const MONITOR_KINDS = ['croquetas', 'shield', 'shoes', 'invincible', 'life'] as const;

function buildFrames(): SpriteFrame[] {
  const f: SpriteFrame[] = [];
  for (let i = 0; i < 4; i++) f.push({ name: `croqueta${i}`, raster: croquetaFrame(i) });
  for (let i = 0; i < 3; i++) f.push({ name: `sparkle${i}`, raster: sparkleFrame(i) });
  for (const k of MONITOR_KINDS) f.push({ name: `monitor_${k}`, raster: monitorFrame(k) });
  for (const k of MONITOR_KINDS) f.push({ name: `icon_${k}`, raster: iconFrame(k) });
  f.push({ name: 'monitorBroken', raster: monitorBrokenFrame() });
  for (const c of ['yellow', 'red'] as const) {
    f.push({ name: `spring_${c}0`, raster: springUpFrame(c, false) });
    f.push({ name: `spring_${c}1`, raster: springUpFrame(c, true) });
  }
  f.push({ name: 'springSide0', raster: springSideFrame(false) });
  f.push({ name: 'springSide1', raster: springSideFrame(true) });
  for (let i = 0; i < 3; i++) f.push({ name: `booster${i}`, raster: boosterFrame(i) });
  f.push({ name: 'spikes', raster: spikesFrame() });
  f.push({ name: 'plank', raster: plankFrame() });
  f.push({ name: 'bridgePlank', raster: bridgePlankFrame() });
  for (let i = 0; i < 2; i++) {
    const car = carRaster(i);
    f.push({ name: `carBack${i}`, raster: half(car, 0) }, { name: `carFront${i}`, raster: half(car, 1) });
  }
  for (let i = 0; i < 2; i++) f.push({ name: `cart${i}`, raster: cartFrame(i) });
  for (let i = 0; i <= 4; i++) f.push({ name: `bowl${i}`, raster: bowlFrame(i) });
  f.push({ name: 'fallingKibble', raster: fallingKibbleFrame() });
  for (let i = 0; i < 2; i++) f.push({ name: `shield${i}`, raster: shieldFrame(i) });
  for (let i = 0; i < 3; i++) f.push({ name: `star${i}`, raster: starFrame(i) });
  return f;
}

const loop = (frames: string[], each: number): AnimationDef => ({ frames, timing: { kind: 'fixed', frames: each }, loop: true });

let cached: SheetSpec | null = null;

export function objectsSheet(): SheetSpec {
  if (!cached) {
    // Primero los cuadros: el ícono de vida agrega a la paleta los colores de Arenita que usa.
    const frames = buildFrames();
    cached = {
      key: 'objects',
      frameWidth: OBJ_FRAME,
      frameHeight: OBJ_FRAME,
      originX: CX,
      originY: OBJ_FRAME,
      palette: OBJECTS_PALETTE,
      frames,
      animations: {
        croqueta: loop(['croqueta0', 'croqueta1', 'croqueta2', 'croqueta1'], 8),
        sparkle: { frames: ['sparkle0', 'sparkle1', 'sparkle2'], timing: { kind: 'fixed', frames: 5 }, loop: false },
        monitor: loop(MONITOR_KINDS.map((k) => `monitor_${k}`), 40),
        icons: loop(MONITOR_KINDS.map((k) => `icon_${k}`), 40),
        monitorBroken: loop(['monitorBroken'], 60),
        springYellow: loop(['spring_yellow0', 'spring_yellow1'], 20),
        springRed: loop(['spring_red0', 'spring_red1'], 20),
        springSide: loop(['springSide0', 'springSide1'], 20),
        booster: loop(['booster0', 'booster1', 'booster2'], 6),
        spikes: loop(['spikes'], 60),
        plank: loop(['plank'], 60),
        bowl: loop(['bowl0', 'bowl1', 'bowl2', 'bowl3', 'bowl4'], 20),
        shield: loop(['shield0', 'shield1'], 4),
        star: loop(['star0', 'star1', 'star2', 'star1'], 4),
      },
    };
  }
  return cached;
}
