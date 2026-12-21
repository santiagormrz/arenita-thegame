import { compose, Raster } from '../pixel/Raster';
import type { AnimationDef, SheetSpec, SpriteFrame } from '../spritesheet';

/**
 * Enemigos de la Zona Costanera (mini aspiradora, mosquito, pescado robot, paloma), los
 * bichitos que se liberan (mariposa, pajarito) y la nubecita al reventarlos.
 * Cuadros de 32×32 con origen en el centro (16, 16): los enemigos se ubican por su centro.
 * Todos miran a la izquierda; se espejan para mirar a la derecha.
 */
const P = {
  clear: 0,
  outline: 1,
  white: 2,
  eye: 3,
  metal: 4,
  metalShade: 5,
  metalDark: 6,
  red: 7,
  redShade: 8,
  green: 9,
  mint: 10,
  mintShade: 11,
  gold: 12,
  goldShade: 13,
  pigeon: 14,
  pigeonShade: 15,
  pigeonDark: 16,
  neck: 17,
  pink: 18,
  orange: 19,
  blue: 20,
  blueShade: 21,
  wing: 22,
  lilac: 23,
  lilacShade: 24,
  cloud: 25,
  cloudShade: 26,
  yellow: 27,
} as const;

const ENEMIES_PALETTE: readonly number[] = [
  0x000000, // transparente
  0x2a1c24, // contorno
  0xffffff, // blanco
  0x2a1c24, // pupila
  0xc6cad6, // metal
  0x8a8e9c, // metal sombra
  0x585c68, // metal oscuro
  0xe0453c, // rojo
  0xa82c2e, // rojo sombra
  0x6fe08a, // luz verde
  0x9fe3d2, // menta
  0x5fb5a2, // menta sombra
  0xffd23f, // dorado
  0xd0a020, // dorado sombra
  0xa8a8c0, // paloma
  0x7c7c98, // paloma sombra
  0x55556e, // paloma oscuro
  0x7fc8a8, // cuello tornasolado
  0xf4a3b8, // rosa
  0xf08a3c, // naranja
  0x6aaee8, // azul
  0x3f7cc0, // azul sombra
  0xe8f6ff, // ala transparente
  0xc7a6f0, // lila (mariposa)
  0x9a78d0, // lila sombra
  0xffffff, // nube
  0xd8dce8, // nube sombra
  0xfff07a, // amarillo
];

export const ENEMY_FRAME = 32;
const C = 16;

const solid = (r: Raster) => compose(ENEMY_FRAME, ENEMY_FRAME, [{ layer: r, outline: true }], P.outline);
const blank = () => new Raster(ENEMY_FRAME, ENEMY_FRAME);

/** Ojo grande y tierno: blanco, pupila y brillo. `look` corre la pupila. */
function cuteEye(r: Raster, x: number, y: number, size: number, look = -1): void {
  r.ellipse(x, y, size, size + 0.4, P.white);
  r.ellipse(x + look * 0.6, y + 0.4, size * 0.6, size * 0.7, P.eye);
  r.set(Math.round(x + look * 0.6 - 0.6), Math.round(y - 0.6), P.white);
}

// ---------------------------------------------------------------------------
// Mini aspiradora: disco de costado con paragolpes, ruedita y luz al frente.

function vacuumFrame(i: number, turning: boolean): Raster {
  const r = blank();
  const top = 13;
  const bottom = 22;
  // Cuerpo: disco visto de costado (cápsula aplanada).
  r.fill(4, top, 28, bottom, (x, y) => {
    const dx = x < 8 ? 8 - x : x > 24 ? x - 24 : 0;
    const dy = y < top + 3 ? top + 3 - y : 0;
    return dx * dx + dy * dy <= 16;
  }, (_x, y) => (y >= bottom - 2 ? P.metalShade : y <= top + 1 ? P.white : P.metal));
  // Tapa de color con domo.
  r.ellipse(16, top + 1, 7, 2.5, (_x, y) => (y < top ? P.mint : P.mintShade));
  // Paragolpes del frente (izquierda).
  r.fill(3, top + 3, 5, bottom - 2, () => true, P.metalDark);
  // Ojo-luz al frente: verde patrullando, roja al girar.
  cuteEye(r, 9, top + 5, 2.2, turning ? 1 : -1);
  r.set(21, top + 4, turning ? P.red : P.green);
  r.set(22, top + 4, turning ? P.redShade : P.green);
  // Ruedita y cepillo que gira.
  r.ellipse(20, bottom + 1, 2, 1.5, P.metalDark);
  const brush = i === 0 ? [[6, bottom], [8, bottom + 1]] : [[7, bottom + 1], [9, bottom]];
  for (const [x, y] of brush) r.set(x ?? 0, y ?? 0, P.gold);
  return solid(r);
}

// ---------------------------------------------------------------------------
// Mosquito: panza redonda, trompita larga, ojos enormes, alas que aletean.

function mosquitoFrame(i: number): Raster {
  const r = blank();
  // Alas (detrás).
  const up = i === 0;
  r.ellipse(18, up ? 9 : 12, 4, up ? 5 : 3, P.wing);
  r.ellipse(22, up ? 10 : 13, 3.5, up ? 4.5 : 2.5, P.wing);
  // Patitas finitas colgando.
  for (const x of [13, 16, 19]) r.segment([x, 19], [x + 1, 24], 0.5, P.metalDark);
  // Panza rayada.
  r.ellipse(19, 17, 5, 3.5, (x) => ((x | 0) % 3 === 0 ? P.metalDark : P.pink));
  // Cabeza con ojos grandes.
  r.ellipse(11, 15, 4.5, 4.5, P.pink);
  cuteEye(r, 10, 14.5, 2.2);
  // Trompita.
  r.segment([7, 17], [2, 19], 0.6, P.red);
  return solid(r);
}

// ---------------------------------------------------------------------------
// Pescado robot: cuerpo de lata con remaches, aleta y cola; boca para arriba al saltar.

function fishFrame(up: boolean, i: number): Raster {
  const r = blank();
  const body = new Raster(ENEMY_FRAME, ENEMY_FRAME);
  // Dibujado vertical (mira para arriba); al caer se espeja verticalmente.
  body.ellipse(16, 15, 6, 9, (x, y) => (x > 18 ? P.blueShade : y < 10 ? P.metal : P.blue));
  // Cola.
  const wag = i === 0 ? -1 : 1;
  body.polygon(
    [
      [16, 22],
      [11 + wag, 29],
      [21 + wag, 29],
    ],
    P.blueShade,
  );
  // Aletas laterales.
  body.polygon(
    [
      [10, 15],
      [6, 19],
      [10, 19],
    ],
    P.gold,
  );
  body.polygon(
    [
      [22, 15],
      [26, 19],
      [22, 19],
    ],
    P.goldShade,
  );
  // Remaches.
  for (const [x, y] of [
    [13, 18],
    [19, 18],
    [16, 20],
  ] as const)
    body.set(x, y, P.metal);
  // Cara: ojos y boquita.
  cuteEye(body, 13, 11, 1.8, 0);
  cuteEye(body, 19, 11, 1.8, 0);
  body.fill(15, 7, 17, 7, () => true, P.metalDark);
  r.draw(up ? body : flipVertical(body));
  return solid(r);
}

function flipVertical(src: Raster): Raster {
  const out = new Raster(src.width, src.height);
  for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) out.set(x, src.height - 1 - y, src.get(x, y));
  return out;
}

// ---------------------------------------------------------------------------
// Paloma: gordita, cuello tornasolado, patitas rosas.

type PigeonPose = 'perch' | 'warn' | 'dive' | 'fly0' | 'fly1';

function pigeonFrame(pose: PigeonPose): Raster {
  const r = blank();
  const puff = pose === 'warn' ? 1.5 : 0;
  if (pose === 'dive') {
    // En picada: cuerpo inclinado hacia abajo-izquierda, alas plegadas.
    r.ellipse(17, 15, 7, 4.5, (_x, y) => (y > 16 ? P.pigeonShade : P.pigeon));
    r.segment([22, 12], [28, 8], 1.5, P.pigeonDark);
    r.segment([13, 17], [9, 20], 2.2, P.neck);
    r.ellipse(9, 20, 3.5, 3.5, P.neck);
    r.ellipse(8, 21, 3, 3, P.pigeon);
    cuteEye(r, 8, 20, 1.4);
    r.polygon(
      [
        [5, 23],
        [3, 26],
        [6, 24],
      ],
      P.orange,
    );
    return solid(r);
  }
  const flying = pose === 'fly0' || pose === 'fly1';
  // Cola.
  r.polygon(
    [
      [22, 18],
      [29, 16 + (flying ? -2 : 0)],
      [28, 21],
    ],
    P.pigeonDark,
  );
  // Patitas.
  if (!flying) {
    r.segment([15, 22], [15, 25], 0.6, P.pink);
    r.segment([18, 22], [18, 25], 0.6, P.pink);
  }
  // Cuerpo redondo.
  r.ellipse(17, 18, 7 + puff, 5 + puff, (_x, y) => (y > 20 ? P.pigeonShade : P.pigeon));
  // Ala.
  if (flying) {
    const up = pose === 'fly0';
    r.polygon(
      up
        ? [
            [15, 16],
            [22, 5],
            [23, 16],
          ]
        : [
            [15, 18],
            [24, 26],
            [23, 17],
          ],
      P.pigeonShade,
    );
  } else {
    r.ellipse(19, 18, 4.5, 3, P.pigeonShade);
    r.fill(17, 19, 22, 19, () => true, P.pigeonDark);
  }
  // Cuello y cabeza.
  r.ellipse(11, 14 - puff * 0.5, 3.5 + puff * 0.5, 3.5, P.neck);
  r.ellipse(10, 11 - puff, 3.5, 3.5, P.pigeon);
  cuteEye(r, 9, 10.5 - puff, 1.5);
  // Pico.
  r.polygon(
    [
      [7, 11 - puff],
      [4, 12 - puff],
      [7, 12.5 - puff],
    ],
    P.orange,
  );
  return solid(r);
}

// ---------------------------------------------------------------------------
// Bichitos liberados y nubecita.

function butterflyFrame(i: number): Raster {
  const r = blank();
  const open = i === 0;
  const w = open ? 4 : 1.8;
  r.ellipse(C - w, C - 2, w, 3, P.lilac);
  r.ellipse(C + w, C - 2, w, 3, P.lilac);
  r.ellipse(C - w * 0.8, C + 2, w * 0.7, 2, P.lilacShade);
  r.ellipse(C + w * 0.8, C + 2, w * 0.7, 2, P.lilacShade);
  r.segment([C, C - 3], [C, C + 3], 0.6, P.metalDark);
  r.set(C - 1, C - 5, P.metalDark);
  r.set(C + 1, C - 5, P.metalDark);
  return solid(r);
}

function birdFrame(i: number): Raster {
  const r = blank();
  r.ellipse(C, C, 3.5, 3, P.yellow);
  r.ellipse(C - 2, C - 2, 2.2, 2.2, P.yellow);
  r.set(C - 3, C - 2, P.eye);
  r.polygon(
    [
      [C - 4, C - 1],
      [C - 6, C],
      [C - 4, C],
    ],
    P.orange,
  );
  r.polygon(
    i === 0
      ? [
          [C, C - 1],
          [C + 3, C - 6],
          [C + 4, C - 1],
        ]
      : [
          [C, C + 1],
          [C + 3, C + 5],
          [C + 4, C],
        ],
    P.gold,
  );
  return solid(r);
}

function poofFrame(i: number): Raster {
  const r = blank();
  const rad = [3, 5, 3][i] ?? 3;
  const spread = [2, 5, 9][i] ?? 9;
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + 0.3;
    r.ellipse(C + Math.cos(a) * spread, C + Math.sin(a) * spread, rad - k * 0.3, rad - k * 0.3, (_x, y) =>
      y > C + Math.sin(a) * spread + 1 ? P.cloudShade : P.cloud,
    );
  }
  return solid(r);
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
      butterfly: loop(['butterfly0', 'butterfly1'], 6),
      bird: loop(['bird0', 'bird1'], 5),
      poof: { frames: ['poof0', 'poof1', 'poof2'], timing: { kind: 'fixed', frames: 6 }, loop: false },
    },
  };
  return cached;
}
