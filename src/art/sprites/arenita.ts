import type { Point } from '../pixel/Raster';
import type { AnimationDef, SheetSpec, SpriteFrame } from '../spritesheet';
import { ARENITA_PALETTE, C, drawBall, drawCat, FRAME_H, FRAME_W, GROUND, ORIGIN_X, ORIGIN_Y, type CatPose, type Leg } from './cat';

/**
 * Arenita: todas sus poses y animaciones. Mirando a la derecha; la izquierda se espeja en el render.
 * Patas traseras alrededor de x≈15, delanteras x≈29 (los sensores físicos están a ±9 del centro, x=24).
 */

const G = GROUND;
const TAU = Math.PI * 2;

const STAND_TAIL: CatPose['tail'] = [
  [13, 25],
  [5, 25],
  [3, 14],
  [8, 10],
];

function straightLegs(lift = 0): Leg[] {
  return [
    { hip: [17, 29], foot: [17, G], far: true },
    { hip: [31, 29], foot: [31, G], far: true },
    { hip: [14, 29], foot: [14, G - lift] },
    { hip: [28, 29], foot: [28, G] },
  ];
}

const stand = (over: Partial<CatPose> = {}): CatPose => ({
  body: { x: 22, y: 26, rx: 10, ry: 5.5 },
  head: { x: 33, y: 17 },
  legs: straightLegs(),
  tail: STAND_TAIL,
  ...over,
});

/** Pata en un ciclo: avanza levantada y retrocede apoyada. */
function cycleLeg(hip: Point, phase: number, stride: number, lift: number, far: boolean, reach = 0): Leg {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  const fx = hip[0] + reach + s * stride;
  const fy = G - (c > 0 ? c * lift : 0);
  return { hip, foot: [Math.round(fx), Math.round(fy)], far };
}

function walkPose(i: number): CatPose {
  const ph = (i / 8) * TAU;
  const bob = Math.round(0.5 - 0.5 * Math.cos(2 * ph));
  const sway = Math.sin(ph);
  return {
    body: { x: 22, y: 26 + bob, rx: 10, ry: 5.5 },
    head: { x: 33, y: 17 + bob },
    legs: [
      cycleLeg([17, 29 + bob], ph, 3.5, 2.5, true),
      cycleLeg([31, 29 + bob], ph + Math.PI, 3.5, 2.5, true),
      cycleLeg([14, 29 + bob], ph + Math.PI, 3.5, 2.5, false),
      cycleLeg([28, 29 + bob], ph, 3.5, 2.5, false),
    ],
    tail: [
      [13, 25 + bob],
      [5, 25 + bob],
      [3 + sway, 14],
      [8 + sway, 10],
    ],
  };
}

function runPose(i: number): CatPose {
  const ph = (i / 8) * TAU;
  const bob = Math.round(1.2 * Math.sin(2 * ph + 0.6));
  return {
    body: { x: 22, y: 25 + bob, rx: 11, ry: 5 },
    head: { x: 34, y: 17 + bob },
    ears: 'back',
    legs: [
      cycleLeg([17, 27 + bob], ph + Math.PI + 0.5, 6, 4, true),
      cycleLeg([31, 27 + bob], ph + 0.5, 6, 4, true),
      cycleLeg([14, 27 + bob], ph + Math.PI, 6, 4, false),
      cycleLeg([29, 27 + bob], ph, 6, 4, false),
    ],
    tail: [
      [12, 24 + bob],
      [7, 23 + bob],
      [3, 21],
      [0, 18 + Math.round(Math.sin(ph))],
    ],
  };
}

function sprintPose(i: number): CatPose {
  const stretched = i % 2 === 0;
  const bob = stretched ? 0 : 1;
  const legs: Leg[] = stretched
    ? [
        { hip: [16, 27], foot: [8, 31], far: true },
        { hip: [31, 27], foot: [39, 30], far: true },
        { hip: [14, 27], foot: [6, 32] },
        { hip: [29, 27], foot: [38, 32] },
      ]
    : [
        { hip: [16, 28], foot: [22, G - 2], far: true },
        { hip: [31, 28], foot: [26, G - 1], far: true },
        { hip: [14, 28], foot: [20, G] },
        { hip: [29, 28], foot: [24, G - 1] },
      ];
  return {
    body: { x: 22, y: 25 + bob, rx: 12, ry: 4.6 },
    head: { x: 35, y: 19 + bob },
    ears: 'back',
    legs,
    tail: [
      [11, 24],
      [6, 24],
      [2, 23 + (i % 2)],
      [-1, 22],
    ],
    tailRadius: [1.7, 1],
    extra: (r) => {
      // Líneas de velocidad detrás.
      const y0 = 17 + (i % 2) * 2;
      for (const [y, len] of [
        [y0, 5],
        [y0 + 6, 7],
        [y0 + 11, 4],
      ] as const) {
        for (let x = 0; x < len; x++) if (r.get(x, y) === C.clear) r.set(x, y, C.whiteShade);
      }
    },
  };
}

function spindashPose(i: number): CatPose {
  const tips: Point[] = [
    [4, 9],
    [8, 8],
    [1, 12],
  ];
  const tip = tips[i % tips.length] ?? [4, 9];
  return {
    body: { x: 22, y: 29, rx: 10.5, ry: 4.6 },
    head: { x: 33, y: 24 },
    ears: 'back',
    eyes: 'open',
    legs: [
      { hip: [17, 31], foot: [19, G], far: true },
      { hip: [30, 31], foot: [32, G], far: true },
      { hip: [14, 31], foot: [16, G] },
      { hip: [28, 31], foot: [30, G] },
    ],
    tail: [[13, 28], [8, 26], [tip[0] + 1, tip[1] + 6], tip],
    extra: (r) => {
      // Polvo que levanta al cargar.
      const dust: Point[] = i === 0 ? [[6, 34], [9, 33]] : i === 1 ? [[4, 33], [8, 34], [11, 34]] : [[5, 34], [10, 33]];
      for (const [x, y] of dust) {
        r.set(x, y, C.whiteShade);
        r.set(x + 1, y, C.whiteShade);
      }
    },
  };
}

function skidPose(i: number): CatPose {
  const j = i % 2;
  return {
    body: { x: 21, y: 25 + j, rx: 10, ry: 5.5, rot: -0.18 },
    head: { x: 31, y: 15 + j },
    ears: 'back',
    eyes: 'wide',
    legs: [
      { hip: [16, 28], foot: [17, G], far: true },
      { hip: [29, 28], foot: [36, G], far: true },
      { hip: [13, 29], foot: [14, G] },
      { hip: [27, 28], foot: [34, G] },
    ],
    tail: [
      [13, 24],
      [6, 22],
      [5, 12],
      [9, 7],
    ],
    extra: (r) => {
      for (const [x, y] of [
        [38 + j, 34],
        [40, 33 - j],
        [37, 32],
      ] as const) {
        if (r.get(x, y) === C.clear) r.set(x, y, C.whiteShade);
      }
    },
  };
}

function pushPose(i: number): CatPose {
  const step = [0, 2, 4, 2][i % 4] ?? 0;
  return {
    body: { x: 19, y: 26, rx: 10, ry: 5.5, rot: 0.12 },
    head: { x: 27, y: 22 },
    ears: 'back',
    eyes: 'closed',
    legs: [
      { hip: [15, 29], foot: [9 + (4 - step), G], far: true },
      { hip: [27, 28], foot: [33, G - 1], far: true },
      { hip: [13, 29], foot: [8 + step, G] },
      { hip: [25, 29], foot: [32, G] },
    ],
    tail: [
      [11, 25],
      [5, 25],
      [2, 20],
      [3, 15],
    ],
  };
}

function balancePose(i: number): CatPose {
  const wave = i % 2 === 0;
  return {
    body: { x: 19, y: 25, rx: 10, ry: 5.5, rot: -0.15 },
    head: { x: 30, y: 15 },
    eyes: 'wide',
    legs: [
      { hip: [14, 28], foot: [14, G], far: true },
      { hip: [27, 27], foot: wave ? [34, 22] : [35, 25], far: true },
      { hip: [12, 29], foot: [11, G] },
      { hip: [25, 27], foot: wave ? [33, 25] : [32, 21] },
    ],
    tail: [
      [10, 24],
      [4, 22],
      [2, 12],
      [wave ? 6 : 3, 7],
    ],
  };
}

const sitTail: CatPose['tail'] = [
  [13, 33],
  [7, 35],
  [3, 32],
  [6, 28],
];

/** Echada tipo "pancito": patas guardadas. */
function loafPose(yawn: boolean): CatPose {
  return {
    body: { x: 22, y: 30, rx: 11, ry: 5 },
    head: { x: 32, y: yawn ? 21 : 23 },
    eyes: 'closed',
    mouth: yawn ? 'yawn' : 'none',
    legs: [{ hip: [29, 33], foot: [31, G] }],
    tail: sitTail,
  };
}

/** Panza arriba como en el sillón. */
function bellyUpPose(breath: number): CatPose {
  return {
    body: { x: 21, y: 31 - breath * 0.5, rx: 11.5, ry: 4.6 + breath * 0.5, bellyUp: true },
    head: { x: 34, y: 29 },
    eyes: 'closed',
    legs: [
      { hip: [15, 28], foot: [12, 22], far: true },
      { hip: [27, 28], foot: [27, 21], far: true },
      { hip: [17, 28], knee: [15, 24], foot: [17, 22] },
      { hip: [25, 28], knee: [24, 24], foot: [27, 22] },
    ],
    tail: [
      [11, 33],
      [6, 34],
      [2, 34],
      [0, 32],
    ],
  };
}

function hurtPose(): CatPose {
  return {
    body: { x: 22, y: 23, rx: 10, ry: 5.5 },
    head: { x: 32, y: 14 },
    eyes: 'hurt',
    ears: 'back',
    mouth: 'yawn',
    legs: [
      { hip: [17, 26], foot: [12, 32], far: true },
      { hip: [30, 26], foot: [35, 32], far: true },
      { hip: [14, 26], foot: [8, 31] },
      { hip: [28, 26], foot: [34, 31] },
    ],
    tail: [
      [13, 22],
      [6, 20],
      [5, 10],
      [9, 6],
    ],
    tailRadius: [2.3, 1.8],
  };
}

function deathPose(): CatPose {
  return {
    body: { x: 22, y: 25, rx: 10, ry: 5.5, bellyUp: true },
    head: { x: 33, y: 22 },
    eyes: 'dead',
    ears: 'back',
    mouth: 'yawn',
    legs: [
      { hip: [16, 22], foot: [12, 13], far: true },
      { hip: [28, 22], foot: [31, 13], far: true },
      { hip: [18, 22], foot: [16, 12] },
      { hip: [26, 22], foot: [27, 12] },
    ],
    tail: [
      [12, 26],
      [6, 28],
      [3, 24],
      [1, 20],
    ],
  };
}

function celebratePose(i: number): CatPose {
  const up = i % 2 === 0;
  return {
    body: { x: 22, y: 25, rx: 6.5, ry: 8.5 },
    head: { x: 24, y: 12 },
    eyes: 'happy',
    mouth: 'smile',
    legs: [
      { hip: [19, 31], foot: [17, G], far: true },
      { hip: [25, 31], foot: [27, G] },
      { hip: [20, 21], foot: up ? [15, 12] : [14, 17] },
      { hip: [26, 21], foot: up ? [33, 11] : [33, 16] },
    ],
    tail: [
      [18, 31],
      [10, 33],
      [6, 27],
      [8, up ? 20 : 22],
    ],
  };
}

function frame(name: string, pose: CatPose): SpriteFrame {
  return { name, raster: drawCat(pose) };
}

function buildFrames(): SpriteFrame[] {
  const frames: SpriteFrame[] = [
    frame('stand', stand()),
    frame('blink', stand({ eyes: 'closed' })),
    frame('lookUp', stand({ head: { x: 33, y: 15 }, eyes: 'up' })),
    frame(
      'crouch',
      stand({
        body: { x: 22, y: 29, rx: 11, ry: 4.6 },
        head: { x: 34, y: 23 },
        legs: [
          { hip: [17, 31], foot: [18, G], far: true },
          { hip: [31, 31], foot: [32, G], far: true },
          { hip: [14, 31], foot: [15, G] },
          { hip: [28, 31], foot: [29, G] },
        ],
        tail: sitTail,
      }),
    ),
  ];
  for (let i = 0; i < 8; i++) frames.push(frame(`walk${i}`, walkPose(i)));
  for (let i = 0; i < 8; i++) frames.push(frame(`run${i}`, runPose(i)));
  for (let i = 0; i < 4; i++) frames.push(frame(`sprint${i}`, sprintPose(i)));
  for (let i = 0; i < 4; i++) frames.push({ name: `ball${i}`, raster: drawBall(i) });
  for (let i = 0; i < 3; i++) frames.push(frame(`spindash${i}`, spindashPose(i)));
  for (let i = 0; i < 2; i++) frames.push(frame(`skid${i}`, skidPose(i)));
  for (let i = 0; i < 4; i++) frames.push(frame(`push${i}`, pushPose(i)));
  for (let i = 0; i < 2; i++) frames.push(frame(`balance${i}`, balancePose(i)));
  frames.push(frame('hurt', hurtPose()));
  frames.push(frame('death', deathPose()));
  for (let i = 0; i < 2; i++) frames.push(frame(`celebrate${i}`, celebratePose(i)));
  frames.push(frame('loaf', loafPose(false)));
  frames.push(frame('loafYawn', loafPose(true)));
  for (let i = 0; i < 2; i++) frames.push(frame(`sleep${i}`, bellyUpPose(i)));
  return frames;
}

const seq = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}${i}`);

export const ARENITA_ANIMATIONS: Readonly<Record<string, AnimationDef>> = {
  idle: { frames: ['stand', 'blink'], timing: { kind: 'fixed', frames: 150 }, durations: [150, 8], loop: true },
  lookUp: { frames: ['lookUp'], timing: { kind: 'fixed', frames: 60 }, loop: true },
  crouch: { frames: ['crouch'], timing: { kind: 'fixed', frames: 60 }, loop: true },
  walk: { frames: seq('walk', 8), timing: { kind: 'speed', base: 8, min: 1 }, loop: true },
  run: { frames: seq('run', 8), timing: { kind: 'speed', base: 10, min: 1 }, loop: true },
  sprint: { frames: seq('sprint', 4), timing: { kind: 'speed', base: 12, min: 1 }, loop: true },
  ball: { frames: seq('ball', 4), timing: { kind: 'speed', base: 5, min: 1 }, loop: true },
  spindash: { frames: seq('spindash', 3), timing: { kind: 'fixed', frames: 3 }, loop: true },
  skid: { frames: seq('skid', 2), timing: { kind: 'fixed', frames: 4 }, loop: true },
  push: { frames: seq('push', 4), timing: { kind: 'fixed', frames: 10 }, loop: true },
  balance: { frames: seq('balance', 2), timing: { kind: 'fixed', frames: 12 }, loop: true },
  hurt: { frames: ['hurt'], timing: { kind: 'fixed', frames: 60 }, loop: true },
  death: { frames: ['death'], timing: { kind: 'fixed', frames: 60 }, loop: true },
  celebrate: { frames: seq('celebrate', 2), timing: { kind: 'fixed', frames: 12 }, loop: true },
  lie: { frames: ['loaf'], timing: { kind: 'fixed', frames: 60 }, loop: true },
  yawn: { frames: ['loaf', 'loafYawn', 'loaf'], timing: { kind: 'fixed', frames: 30 }, durations: [20, 70, 30], loop: false },
  sleep: { frames: seq('sleep', 2), timing: { kind: 'fixed', frames: 45 }, loop: true },
};

let cached: SheetSpec | null = null;

/** Hoja de sprites de Arenita (se genera una sola vez). */
export function arenitaSheet(): SheetSpec {
  cached ??= {
    key: 'arenita',
    frameWidth: FRAME_W,
    frameHeight: FRAME_H,
    originX: ORIGIN_X,
    originY: ORIGIN_Y,
    palette: ARENITA_PALETTE,
    frames: buildFrames(),
    animations: ARENITA_ANIMATIONS,
  };
  return cached;
}
