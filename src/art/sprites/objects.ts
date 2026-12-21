import { compose, Raster, type Point } from '../pixel/Raster';
import type { AnimationDef, SheetSpec, SpriteFrame } from '../spritesheet';

/**
 * Objetos del nivel: croquetas, monitores (bolsitas de alimento con premio), resortes,
 * acelerador, pinches, plataforma, tazón de Arenita y efectos (collar, invencibilidad).
 * Cuadros de 32×32 con origen abajo al centro (16, 32): los objetos de piso se ubican en
 * (x, piso). Los que se ubican por el centro (croquetas, efectos) se dibujan en (16, 16).
 */
const P = {
  clear: 0,
  outline: 1,
  kibble: 2,
  kibbleShade: 3,
  kibbleLight: 4,
  kraft: 5,
  kraftShade: 6,
  kraftDark: 7,
  label: 8,
  red: 9,
  redShade: 10,
  gold: 11,
  goldShade: 12,
  pink: 13,
  pinkShade: 14,
  gray: 15,
  cream: 16,
  eye: 17,
  white: 18,
  metal: 19,
  metalShade: 20,
  metalDark: 21,
  bowl: 22,
  bowlShade: 23,
  blue: 24,
  blueLight: 25,
  plank: 26,
  plankShade: 27,
  spike: 28,
  spikeShade: 29,
  pad: 30,
  grayDark: 31,
} as const;

const OBJECTS_PALETTE: readonly number[] = [
  0x000000, // transparente
  0x2a1c24, // contorno
  0x9a5b2e, // croqueta
  0x6e3f1e, // croqueta sombra
  0xc98a4e, // croqueta brillo
  0xd8b07a, // bolsa de papel
  0xb08850, // bolsa sombra
  0x8a6838, // bolsa pliegues
  0xf5efe7, // etiqueta
  0xe0453c, // rojo
  0xa82c2e, // rojo sombra
  0xffd23f, // dorado
  0xd0a020, // dorado sombra
  0xf4a3b8, // rosa
  0xd07890, // rosa sombra
  0x7d7472, // gris (Arenita)
  0xe2b48d, // crema (Arenita)
  0xa9cf5f, // ojo verde
  0xffffff, // blanco
  0xc6cad6, // metal
  0x8a8e9c, // metal sombra
  0x585c68, // metal oscuro
  0x8fd6c0, // tazón
  0x55a690, // tazón sombra
  0x7fd6ff, // celeste
  0xd4f3ff, // celeste claro
  0xb07a44, // tabla
  0x7a5030, // tabla sombra
  0xdfe3ea, // pinche
  0x8e94a2, // pinche sombra
  0x3c4050, // base del acelerador
  0x544c4b, // gris oscuro (Arenita)
];

export const OBJ_FRAME = 32;
const CX = 16;
/** Centro del cuadro para los objetos que se ubican por el centro. */
const MID = 16;
/** Última fila (apoyada en el piso). */
const FLOOR = 31;

const solid = (r: Raster) => compose(OBJ_FRAME, OBJ_FRAME, [{ layer: r, outline: true }], P.outline);
const blank = () => new Raster(OBJ_FRAME, OBJ_FRAME);
const all = () => true;

// ---------------------------------------------------------------------------
// Croquetas

/** Croqueta con forma de pescadito, girando: `squash` es el ancho aparente (1 = de frente). */
function kibble(r: Raster, cx: number, cy: number, squash: number, scale = 1): void {
  const rx = Math.max(0.6, 3.6 * squash * scale);
  r.ellipse(cx, cy, rx, 2.6 * scale, (x, y) => (y > cy + 0.8 ? P.kibbleShade : x < cx - rx * 0.3 && y < cy ? P.kibbleLight : P.kibble));
  if (squash > 0.5) {
    // Cola del pescadito.
    const tx = cx + rx + 0.5;
    r.polygon(
      [
        [tx - 1, cy],
        [tx + 2 * squash * scale, cy - 2 * scale],
        [tx + 2 * squash * scale, cy + 2 * scale],
      ],
      P.kibble,
    );
    r.set(Math.round(cx - rx * 0.45), Math.round(cy - 0.6), P.outline);
  }
}

function croquetaFrame(i: number): Raster {
  const r = blank();
  kibble(r, MID - 1, MID, [1, 0.6, 0.2, 0.6][i] ?? 1);
  return solid(r);
}

function sparkleFrame(i: number): Raster {
  const r = blank();
  const d = 2 + i * 2;
  const color = i === 2 ? P.gold : P.white;
  for (const [dx, dy] of [
    [0, -d],
    [0, d],
    [-d, 0],
    [d, 0],
  ] as const) r.set(MID + dx, MID + dy, color);
  if (i < 2) r.fill(MID - 1, MID - 1, MID + 1, MID + 1, (x, y) => x === MID || y === MID, P.white);
  return r;
}

// ---------------------------------------------------------------------------
// Monitores: bolsita de alimento de papel con una etiqueta y el premio dibujado.

type Icon = (r: Raster, cx: number, cy: number) => void;

const ICONS: Readonly<Record<string, Icon>> = {
  croquetas: (r, cx, cy) => {
    kibble(r, cx - 2, cy + 1.5, 0.8, 0.7);
    kibble(r, cx + 2, cy + 1.5, 0.8, 0.7);
    kibble(r, cx, cy - 1.5, 0.8, 0.7);
  },
  shield: (r, cx, cy) => {
    // Collar rojo con un cascabel dorado.
    r.fill(cx - 5, cy - 4, cx + 5, cy + 3, (x, y) => {
      const d = ((x - cx) / 5) ** 2 + ((y - cy + 0.5) / 3.6) ** 2;
      return d <= 1 && d >= 0.45;
    }, (_x, y) => (y > cy ? P.redShade : P.red));
    r.ellipse(cx, cy + 3, 1.7, 1.7, (_x, y) => (y > cy + 3 ? P.goldShade : P.gold));
  },
  shoes: (r, cx, cy) => {
    // Pantufla rosa con pompón.
    r.ellipse(cx, cy + 1, 5.5, 2.6, (_x, y) => (y > cy + 2 ? P.pinkShade : P.pink));
    r.ellipse(cx + 2, cy - 1, 2.6, 2, P.pink);
    r.ellipse(cx + 2, cy - 3, 1.4, 1.4, P.white);
  },
  invincible: (r, cx, cy) => {
    const pts: Point[] = [];
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const rad = k % 2 === 0 ? 5.5 : 2.4;
      pts.push([cx + Math.cos(a) * rad, cy + 0.5 + Math.sin(a) * rad]);
    }
    r.polygon(pts, (_x, y) => (y > cy + 1 ? P.goldShade : P.gold));
  },
  life: (r, cx, cy) => {
    // Carita de Arenita: gris con franja crema y ojos verdes.
    r.polygon([[cx - 5, cy - 1], [cx - 4, cy - 5], [cx - 2, cy - 2]], P.grayDark);
    r.polygon([[cx + 5, cy - 1], [cx + 4, cy - 5], [cx + 2, cy - 2]], P.gray);
    r.ellipse(cx, cy + 0.5, 4.6, 3.8, (x, y) => (Math.abs(x - cx) < 1 && y < cy ? P.cream : y > cy + 1.5 ? P.white : x < cx ? P.grayDark : P.gray));
    r.set(cx - 2, cy, P.eye);
    r.set(cx + 2, cy, P.eye);
    r.set(cx, cy + 2, P.pinkShade);
  },
};

const BAG_TOP = 6;

function bag(r: Raster): void {
  // Bolsa con la boca doblada arriba.
  r.fill(4, BAG_TOP, 27, FLOOR - 1, all, (x, y) => {
    if (y <= BAG_TOP + 3) return y === BAG_TOP + 3 ? P.kraftDark : P.kraftShade;
    if (x >= 24) return P.kraftShade;
    if ((x === 9 || x === 22) && y > BAG_TOP + 5) return P.kraftShade;
    return P.kraft;
  });
}

function monitorFrame(kind: string): Raster {
  const r = blank();
  bag(r);
  const icon = ICONS[kind];
  const lx0 = 8;
  const ly0 = 12;
  const lx1 = 23;
  const ly1 = 26;
  const label = new Raster(OBJ_FRAME, OBJ_FRAME);
  label.fill(lx0, ly0, lx1, ly1, all, P.label);
  icon?.(label, (lx0 + lx1) / 2, (ly0 + ly1) / 2);
  return compose(OBJ_FRAME, OBJ_FRAME, [
    { layer: r, outline: true },
    { layer: label, outline: true },
  ], P.outline);
}

function iconFrame(kind: string): Raster {
  const r = blank();
  ICONS[kind]?.(r, MID, MID);
  return solid(r);
}

function monitorBrokenFrame(): Raster {
  const r = blank();
  // Bolsa rota, aplastada y abierta.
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
    (_x, y) => (y > 28 ? P.kraftShade : P.kraft),
  );
  return solid(r);
}

// ---------------------------------------------------------------------------
// Resortes, acelerador, pinches, plataforma

/** Resorte hacia arriba de 28×16: base metálica, espiral y tapa de color. */
function springUpFrame(color: 'yellow' | 'red', open: boolean): Raster {
  const r = blank();
  const cap = color === 'yellow' ? P.gold : P.red;
  const capShade = color === 'yellow' ? P.goldShade : P.redShade;
  const top = open ? FLOOR - 21 : FLOOR - 15;
  r.fill(3, FLOOR - 3, 28, FLOOR, all, (_x, y) => (y === FLOOR ? P.metalDark : P.metalShade));
  for (let y = top + 4; y < FLOOR - 3; y++) {
    const zig = (y - top) % 4 < 2;
    r.fill(zig ? 9 : 11, y, zig ? 21 : 23, y, all, (x) => (x > 18 ? P.metalShade : P.metal));
  }
  r.fill(2, top, 29, top + 3, all, (_x, y) => (y === top + 3 ? capShade : cap));
  return solid(r);
}

/** Resorte lateral de 16×28 que empuja hacia la izquierda: base a la derecha, tapa a la izquierda. */
function springSideFrame(open: boolean): Raster {
  const r = blank();
  const top = FLOOR - 27;
  const capX = open ? 4 : 10;
  r.fill(20, top, 23, FLOOR, all, (x) => (x === 23 ? P.metalDark : P.metalShade));
  for (let x = capX + 4; x < 20; x++) {
    const zig = (x - capX) % 4 < 2;
    r.fill(x, zig ? top + 8 : top + 6, x, zig ? top + 19 : top + 21, all, (_x, y) => (y > top + 16 ? P.metalShade : P.metal));
  }
  r.fill(capX, top - 1, capX + 3, FLOOR, all, (x) => (x === capX + 3 ? P.goldShade : P.gold));
  return solid(r);
}

function boosterFrame(i: number): Raster {
  const r = blank();
  r.fill(0, FLOOR - 7, 31, FLOOR, all, (_x, y) => (y === FLOOR - 7 ? P.metal : P.pad));
  // Tres flechas (chevrones) que se encienden de a una, hacia la derecha.
  for (let k = 0; k < 3; k++) {
    const x0 = 4 + k * 9;
    const lit = k === i;
    const color = lit ? P.white : P.gold;
    for (let d = 0; d < 3; d++) {
      r.set(x0 + d, FLOOR - 6 + d, color);
      r.set(x0 + d, FLOOR - 2 - d, color);
      r.set(x0 + d + 1, FLOOR - 6 + d, color);
      r.set(x0 + d + 1, FLOOR - 2 - d, color);
    }
  }
  return solid(r);
}

/** Dos pinches de 8 px en un tramo de 16 (en el centro del cuadro). */
function spikesFrame(): Raster {
  const r = blank();
  for (let k = 0; k < 2; k++) {
    const x0 = 8 + k * 8;
    r.polygon(
      [
        [x0, FLOOR + 1],
        [x0 + 3.5, FLOOR - 15],
        [x0 + 7.5, FLOOR + 1],
      ],
      (x) => (x > x0 + 4 ? P.spikeShade : P.spike),
    );
  }
  return solid(r);
}

/** Tramo de 16 px de una plataforma de madera de 8 de alto. */
function plankFrame(): Raster {
  const r = blank();
  r.fill(8, FLOOR - 7, 23, FLOOR, all, (x, y) => (y >= FLOOR - 1 ? P.plankShade : x === 15 ? P.plankShade : P.plank));
  return compose(OBJ_FRAME, OBJ_FRAME, [{ layer: r, outline: false }], P.outline);
}

// ---------------------------------------------------------------------------
// Tazón de Arenita

/** Tazón con `level` de 0 (vacío) a 4 (lleno, con montañita de croquetas). */
function bowlFrame(level: number): Raster {
  const r = blank();
  const top = FLOOR - 9;
  const food = new Raster(OBJ_FRAME, OBJ_FRAME);
  if (level > 0) {
    const h = [0, 1.5, 2.5, 3.5, 5][level] ?? 0;
    food.ellipse(CX, top, 4 + level * 1.4, h + 0.5, (x, y) => ((x + y) % 3 === 0 ? P.kibbleShade : (x * 3 + y) % 5 === 0 ? P.kibbleLight : P.kibble));
  }
  // Cuenco: más ancho arriba, con una huellita blanca.
  r.polygon(
    [
      [CX - 12, top],
      [CX + 12, top],
      [CX + 9, FLOOR],
      [CX - 9, FLOOR],
    ],
    (x, y) => (y === top ? P.bowlShade : x > CX + 5 ? P.bowlShade : P.bowl),
  );
  r.ellipse(CX, top + 5, 1.6, 1.3, P.white);
  for (const [dx, dy] of [
    [-2, -2],
    [0, -3],
    [2, -2],
  ] as const) r.set(CX + dx, top + 5 + dy, P.white);
  return compose(OBJ_FRAME, OBJ_FRAME, [
    { layer: food, outline: true },
    { layer: r, outline: true },
  ], P.outline);
}

/** Croqueta cayendo (animación de llenado). */
function fallingKibbleFrame(): Raster {
  const r = blank();
  kibble(r, MID, MID, 0.7, 0.8);
  return solid(r);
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
    r.set(x, y, k % 3 === 0 ? P.white : P.blueLight);
    if (k % 2 === i) r.set(x + 1, y, P.blue);
  }
  return r;
}

/** Estrellita de la invencibilidad. */
function starFrame(i: number): Raster {
  const r = blank();
  const s = [1, 2, 3][i] ?? 1;
  r.fill(MID - s, MID, MID + s, MID, all, P.gold);
  r.fill(MID, MID - s, MID, MID + s, all, P.gold);
  r.set(MID, MID, P.white);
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
  for (let i = 0; i <= 4; i++) f.push({ name: `bowl${i}`, raster: bowlFrame(i) });
  f.push({ name: 'fallingKibble', raster: fallingKibbleFrame() });
  for (let i = 0; i < 2; i++) f.push({ name: `shield${i}`, raster: shieldFrame(i) });
  for (let i = 0; i < 3; i++) f.push({ name: `star${i}`, raster: starFrame(i) });
  return f;
}

const loop = (frames: string[], each: number): AnimationDef => ({ frames, timing: { kind: 'fixed', frames: each }, loop: true });

let cached: SheetSpec | null = null;

export function objectsSheet(): SheetSpec {
  cached ??= {
    key: 'objects',
    frameWidth: OBJ_FRAME,
    frameHeight: OBJ_FRAME,
    originX: CX,
    originY: OBJ_FRAME,
    palette: OBJECTS_PALETTE,
    frames: buildFrames(),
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
  return cached;
}
