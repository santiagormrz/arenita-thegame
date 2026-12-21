import { compose, Raster, type Point } from '../pixel/Raster';
import { hash2 } from '../pixel/shapes';
import type { AnimationDef, SheetSpec, SpriteFrame } from '../spritesheet';

/**
 * Santi, el humano que espera al final de cada acto: pelo largo ondulado castaño oscuro,
 * anteojos redondos oscuros, barba y bigote, expansor negro en la oreja, buzo waffle verde
 * oliva y el tazón de comida. Dibujado a 2× (se muestra a escala 0,5), mirando a la derecha.
 */
export const SANTI_DENSITY = 2;
const W = 72;
const H = 124;
const FLOOR = H - 4;

const P = {
  clear: 0,
  outline: 1,
  skin: 2,
  skinShade: 3,
  hair: 4,
  hairLight: 5,
  hairDark: 6,
  beard: 7,
  glass: 8,
  lens: 9,
  lensLight: 10,
  hoodie: 11,
  hoodieLight: 12,
  hoodieDark: 13,
  pants: 14,
  pantsLight: 15,
  shoe: 16,
  sole: 17,
  stretcher: 18,
  mouth: 19,
  teeth: 20,
} as const;

const SANTI_PALETTE: readonly number[] = [
  0x000000,
  0x22171c, // contorno
  0xe9b58c, // piel
  0xc98b68, // piel sombra
  0x4a2b1b, // pelo
  0x6e4329, // pelo brillo
  0x2f1a11, // pelo sombra
  0x3b2317, // barba
  0x17121a, // marco de los anteojos
  0x3c3440, // vidrio oscuro
  0x8f8296, // reflejo
  0x707b3b, // buzo
  0x8b984c, // buzo luz
  0x525a29, // buzo sombra
  0x25242c, // pantalón
  0x383744, // pantalón luz
  0x3e2c22, // zapatillas
  0x15111a, // suela
  0x0c0a0e, // expansor
  0x7a3a30, // boca
  0xf2ebe2, // dientes
];

interface SantiPose {
  /** Centro de la cabeza, arriba y abajo del buzo, y corrimiento horizontal del cuerpo. */
  headY: number;
  torsoTop: number;
  torsoBottom: number;
  lean: number;
  /** Piernas: cadera, rodilla y pie (cada pierna). */
  legs: readonly { hip: Point; knee: Point; foot: Point }[];
  /** Brazos: hombro, codo y mano. El primero va detrás del cuerpo. */
  arms: readonly { shoulder: Point; elbow: Point; hand: Point }[];
  /** La boca abierta (sonrisa grande / hablando). */
  talk: boolean;
}

function standPose(breath: number, talk = false): SantiPose {
  return {
    headY: 30 - breath,
    torsoTop: 47 - breath,
    torsoBottom: 86,
    lean: 0,
    legs: [
      { hip: [31, 84], knee: [30, 99], foot: [29, 114] },
      { hip: [41, 84], knee: [42, 99], foot: [43, 114] },
    ],
    arms: [
      { shoulder: [25, 53], elbow: [23, 66], hand: [23, 78] },
      { shoulder: [47, 53], elbow: [49, 66], hand: [49, 78] },
    ],
    talk,
  };
}

function wavePose(i: number): SantiPose {
  const tilt = i === 0 ? -3 : 3;
  const stand = standPose(0, true);
  return { ...stand, arms: [stand.arms[0] ?? { shoulder: [25, 53], elbow: [23, 66], hand: [23, 78] }, { shoulder: [47, 53], elbow: [56, 46], hand: [57 + tilt, 32] }] };
}

/** Agachado con una rodilla en el piso; `hand` es la mano de adelante (servir, acariciar). */
function crouchPose(hand: Point, talk: boolean): SantiPose {
  return {
    headY: 54,
    torsoTop: 71,
    torsoBottom: 102,
    lean: 3,
    legs: [
      { hip: [32, 100], knee: [27, 113], foot: [14, 115] },
      { hip: [42, 100], knee: [54, 99], foot: [54, 114] },
    ],
    arms: [
      { shoulder: [30, 77], elbow: [27, 89], hand: [31, 98] },
      { shoulder: [51, 77], elbow: [58, 88], hand },
    ],
    talk,
  };
}

function drawSanti(pose: SantiPose): Raster {
  const cx = 36 + pose.lean;
  const hy = pose.headY;

  // Pelo de atrás: largo hasta los hombros, con las puntas onduladas.
  const backHair = new Raster(W, H);
  backHair.fill(cx - 20, hy - 18, cx + 20, hy + 30, (x, y) => {
    const t = y - hy;
    const wave = Math.sin(t / 2.6 + (x < cx ? 0 : 1.7)) * 1.5;
    const half = t < 0 ? Math.sqrt(Math.max(0, 1 - (t / 17.5) ** 2)) * 17 : 17 + wave + Math.min(1.5, t * 0.08);
    const ends = hy + 26 + Math.sin(x * 0.9) * 2.5;
    return Math.abs(x - cx) <= half && y <= ends;
  }, (x, y) => hairColor(x, y, cx));

  const legs = new Raster(W, H);
  for (const leg of pose.legs) {
    legs.segment(leg.hip, leg.knee, 5.4, (x) => (x < leg.knee[0] - 2.5 ? P.pantsLight : P.pants));
    legs.segment(leg.knee, leg.foot, 4.8, (x) => (x < leg.foot[0] - 2.5 ? P.pantsLight : P.pants));
    const [fx, fy] = leg.foot;
    legs.ellipse(fx + 3, fy + 2, 7, 3.4, (_x, y) => (y > fy + 4.2 ? P.sole : P.shoe));
  }

  const backArm = new Raster(W, H);
  const frontArm = new Raster(W, H);
  pose.arms.forEach((arm, i) => {
    const r = i === 0 ? backArm : frontArm;
    const shade = i === 0 ? P.hoodieDark : P.hoodie;
    r.segment(arm.shoulder, arm.elbow, 4.6, shade);
    r.segment(arm.elbow, arm.hand, 4.2, shade);
    const [hx, hy2] = arm.hand;
    r.ellipse(hx, hy2 + 2, 3.4, 3.2, P.skin);
  });

  // Buzo con capucha, bolsillo canguro y una textura waffle suave.
  const torso = new Raster(W, H);
  const top = pose.torsoTop;
  const bottom = pose.torsoBottom;
  torso.polygon(
    [
      [cx - 10, top],
      [cx + 10, top],
      [cx + 14, top + 6],
      [cx + 14, bottom - 3],
      [cx + 12, bottom],
      [cx - 12, bottom],
      [cx - 14, bottom - 3],
      [cx - 14, top + 6],
    ],
    (x, y) => {
      if (y > bottom - 4) return P.hoodieDark;
      const pocketTop = top + (bottom - top) * 0.58;
      if (y > pocketTop && y < bottom - 5 && Math.abs(x - cx) < 9.5 && (Math.abs(x - cx) > 8.4 || y < pocketTop + 1.2)) return P.hoodieDark;
      const waffle = Math.floor(x) % 4 === 1 && Math.floor(y) % 4 === 1;
      if (x > cx + 9) return P.hoodieDark;
      if (x < cx - 7 && y < top + 16) return waffle ? P.hoodie : P.hoodieLight;
      return waffle ? P.hoodieDark : P.hoodie;
    },
  );
  torso.ellipse(cx, top + 1.5, 9.5, 4, P.hoodieDark);
  torso.segment([cx - 3, top + 4], [cx - 3, top + 12], 0.6, P.hoodieLight);
  torso.segment([cx + 3, top + 4], [cx + 3, top + 11], 0.6, P.hoodieLight);

  // Cabeza grande (estilo chibi) con la oreja y el expansor negro.
  const head = new Raster(W, H);
  head.ellipse(cx, hy, 13.5, 14.5, (x) => (x > cx + 9 ? P.skinShade : P.skin));
  head.ellipse(cx - 13, hy + 2, 2.4, 3.4, P.skinShade);
  head.ellipse(cx - 13.3, hy + 5.5, 2.1, 2.1, P.stretcher);

  // Cara: anteojos redondos oscuros, barba corta, bigote y sonrisa.
  const face = new Raster(W, H);
  const gy = hy + 1;
  for (const ex of [cx - 5.6, cx + 5.6]) {
    face.ellipse(ex, gy, 4.5, 4.2, P.glass);
    face.ellipse(ex, gy, 3.2, 2.9, P.lens);
    face.set(Math.floor(ex - 1.5), Math.floor(gy - 1.4), P.lensLight);
  }
  face.segment([cx - 1.4, gy - 0.6], [cx + 1.4, gy - 0.6], 0.7, P.glass);
  // Patillas y barba por la mandíbula; las mejillas quedan con piel.
  face.fill(cx - 14, hy + 2, cx + 14, hy + 15, (x, y) => {
    const inHead = ((x - cx) / 13.5) ** 2 + ((y - hy) / 14.5) ** 2 <= 1;
    const d = Math.abs(x - cx);
    return inHead && (d > 10.5 || y > hy + 9 - (d > 6 ? (d - 6) * 0.6 : 0));
  }, (x, y) => (hash2(x, y) > 0.78 ? P.hairDark : P.beard));
  face.fill(cx - 5, hy + 6.5, cx + 5, hy + 9, (x, y) => Math.abs(x - cx) < 5.2 - (y - hy - 6.5) * 1.2, P.beard);
  if (pose.talk) {
    face.fill(cx - 4, hy + 8.5, cx + 4, hy + 13, (x, y) => ((x - cx) / 3.8) ** 2 + ((y - hy - 9) / 3) ** 2 <= 1 && y > hy + 8.6, (_x, y) => (y < hy + 10.6 ? P.teeth : P.mouth));
  } else {
    face.segment([cx - 3, hy + 10], [cx + 3, hy + 10], 0.55, P.mouth);
    face.set(Math.floor(cx - 3.5), Math.floor(hy + 9), P.mouth);
    face.set(Math.floor(cx + 3.5), Math.floor(hy + 9), P.mouth);
  }
  face.set(Math.floor(cx), Math.floor(hy + 4.5), P.skinShade);
  face.set(Math.floor(cx + 1), Math.floor(hy + 4.5), P.skinShade);

  // Pelo de adelante: raya al medio, flequillo abierto y mechones que tapan las sienes.
  const frontHair = new Raster(W, H);
  frontHair.fill(cx - 16, hy - 18, cx + 16, hy, (x, y) => {
    const crown = ((x - cx) / 15) ** 2 + ((y - (hy - 2)) / 16) ** 2 <= 1;
    const d = Math.abs(x - cx);
    const line = hy - 9 + d * 0.5 + Math.sin(d * 0.8) * 0.8;
    return crown && (y < line || d < 0.6 ? y < hy - 12 : false) || (crown && y < line && d > 0.9);
  }, (x, y) => hairColor(x, y, cx));
  for (const side of [-1, 1]) {
    frontHair.bezier(
      [
        [cx + side * 9, hy - 9],
        [cx + side * 14, hy - 3],
        [cx + side * 13, hy + 8],
        [cx + side * 16, hy + 17],
      ],
      2.8,
      1.8,
      (x, y) => hairColor(x, y, cx),
    );
  }

  return compose(
    W,
    H,
    [
      { layer: backHair, outline: false },
      { layer: backArm, outline: false },
      { layer: legs, outline: true },
      { layer: torso, outline: true },
      { layer: frontArm, outline: true },
      { layer: head, outline: true },
      { layer: face, outline: false },
      { layer: frontHair, outline: true },
    ],
    P.outline,
  );
}

function hairColor(x: number, y: number, cx: number): number {
  const strand = Math.sin(x * 1.3 + y * 0.35) > 0.55;
  if (x > cx + 9) return strand ? P.hair : P.hairDark;
  if (x < cx - 4 && strand) return P.hairLight;
  return hash2(x, y >> 1) > 0.85 ? P.hairDark : P.hair;
}

/** Donde está la mano de adelante en cada cuadro de servir (px del cuadro), para llevar el tazón. */
export const SANTI_SERVE_HAND: readonly Point[] = [
  [62, 92],
  [64, 106],
];

function buildFrames(): SpriteFrame[] {
  const f: SpriteFrame[] = [];
  for (let i = 0; i < 2; i++) f.push({ name: `idle${i}`, raster: drawSanti(standPose(i)) });
  for (let i = 0; i < 2; i++) f.push({ name: `wave${i}`, raster: drawSanti(wavePose(i)) });
  for (const [i, hand] of SANTI_SERVE_HAND.entries()) f.push({ name: `serve${i}`, raster: drawSanti(crouchPose(hand, true)) });
  for (let i = 0; i < 2; i++) f.push({ name: `pet${i}`, raster: drawSanti(crouchPose([64 + i * 3, 100 - i], false)) });
  return f;
}

const seq = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}${i}`);

export const SANTI_ANIMATIONS: Readonly<Record<string, AnimationDef>> = {
  idle: { frames: seq('idle', 2), timing: { kind: 'fixed', frames: 40 }, loop: true },
  wave: { frames: seq('wave', 2), timing: { kind: 'fixed', frames: 10 }, loop: true },
  serve: { frames: seq('serve', 2), timing: { kind: 'fixed', frames: 35 }, loop: false },
  pet: { frames: seq('pet', 2), timing: { kind: 'fixed', frames: 12 }, loop: true },
};


let cached: SheetSpec | null = null;

export function santiSheet(): SheetSpec {
  cached ??= {
    key: 'santi',
    frameWidth: W,
    frameHeight: H,
    originX: W / 2,
    originY: FLOOR,
    density: SANTI_DENSITY,
    palette: SANTI_PALETTE,
    frames: buildFrames(),
    animations: SANTI_ANIMATIONS,
  };
  return cached;
}
