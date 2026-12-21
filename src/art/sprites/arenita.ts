import type { Point, Raster } from '../pixel/Raster';
import { CHARACTER_DENSITY } from './density';
import type { AnimationDef, SheetSpec, SpriteFrame } from '../spritesheet';
import { ARENITA_PALETTE, C, drawBall, drawCat, FRAME_H, FRAME_W, GROUND, ORIGIN_X, ORIGIN_Y, type CatPose, type Leg } from './cat';

/**
 * Arenita: todas sus poses y animaciones, según la hoja de referencia del personaje.
 * Mirando a la derecha; la izquierda se espeja en el render.
 * Cuerpo robusto centrado en x≈20, cabeza adelante (x≈33), patas largas apoyadas en `GROUND`.
 */

const G = GROUND;
const TAU = Math.PI * 2;
const HIP_Y = 28;

const STAND_TAIL: CatPose['tail'] = [
  [10, 24],
  [4, 25],
  [2, 32],
  [6, 34],
];

const BODY: CatPose['body'] = { x: 20, y: 25, rx: 11, ry: 6.2 };

function standLegs(): Leg[] {
  return [
    { hip: [14, HIP_Y], foot: [15, G], far: true },
    { hip: [28, HIP_Y - 1], foot: [29, G], far: true },
    { hip: [12, HIP_Y], foot: [11, G] },
    { hip: [26, HIP_Y - 1], foot: [26, G] },
  ];
}

const stand = (over: Partial<CatPose> = {}): CatPose => ({
  body: BODY,
  head: { x: 33, y: 15 },
  legs: standLegs(),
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
  const hy = HIP_Y + bob;
  return {
    body: { ...BODY, y: BODY.y + bob },
    head: { x: 33, y: 15 + bob },
    legs: [
      cycleLeg([14, hy], ph, 3, 2, true),
      cycleLeg([28, hy - 1], ph + Math.PI, 3, 2, true),
      cycleLeg([12, hy], ph + Math.PI, 3, 2, false),
      cycleLeg([26, hy - 1], ph, 3, 2, false),
    ],
    tail: [
      [10, 24 + bob],
      [4, 25 + bob],
      [2, 31],
      [5 + Math.round(Math.sin(ph)), 33],
    ],
  };
}

/** Trote rápido: patas en diagonal, cola más alta. */
function runPose(i: number): CatPose {
  const ph = (i / 8) * TAU;
  const bob = Math.round(1.2 * Math.sin(2 * ph + 0.6));
  const hy = HIP_Y - 1 + bob;
  return {
    body: { x: 20, y: 24 + bob, rx: 11.5, ry: 5.8 },
    head: { x: 34, y: 15 + bob },
    legs: [
      cycleLeg([14, hy], ph + Math.PI + 0.5, 5, 3, true),
      cycleLeg([28, hy], ph + 0.5, 5, 3, true),
      cycleLeg([12, hy], ph + Math.PI, 5, 3, false),
      cycleLeg([26, hy], ph, 5, 3, false),
    ],
    tail: [
      [9, 22 + bob],
      [3, 20 + bob],
      [1, 14],
      [3, 10 + Math.round(Math.sin(ph))],
    ],
  };
}

/** Galope a fondo: estirada y recogida, como en la referencia. */
function sprintPose(i: number): CatPose {
  const stretched = i % 2 === 0;
  const bob = stretched ? 0 : 1;
  const legs: Leg[] = stretched
    ? [
        { hip: [13, 27], foot: [4, 31], far: true },
        { hip: [29, 26], foot: [39, 30], far: true },
        { hip: [11, 27], foot: [2, 32] },
        { hip: [27, 26], foot: [38, 32] },
      ]
    : [
        { hip: [14, 28], foot: [22, G - 1], far: true },
        { hip: [27, 28], foot: [21, G - 2], far: true },
        { hip: [12, 28], foot: [20, G] },
        { hip: [25, 28], foot: [19, G - 1] },
      ];
  return {
    body: stretched ? { x: 20, y: 24, rx: 12.5, ry: 5.4 } : { x: 20, y: 25, rx: 10.5, ry: 6.2, rot: -0.08 },
    head: { x: stretched ? 35 : 33, y: 16 + bob },
    ears: 'back',
    eyes: 'focus',
    legs,
    tail: [
      [8, 23],
      [3, 21],
      [0, 17 + (i % 2)],
      [-2, 14],
    ],
    tailRadius: [1.8, 1.3],
    extra: (r) => speedLines(r, 14 + (i % 2) * 2),
  };
}

function speedLines(r: Raster, y0: number): void {
  for (const [y, len] of [
    [y0, 3],
    [y0 + 7, 5],
    [y0 + 12, 3],
  ] as const) {
    for (let x = 0; x < len; x++) if (r.peek(x, y) === C.clear) r.dot(x, y, C.whiteShade);
  }
}

/** Salto de gata: se impulsa con las manos arriba, vuela estirada y cae con las manos adelante. */
function jumpPose(phase: 'up' | 'apex' | 'fall'): CatPose {
  switch (phase) {
    case 'up':
      return {
        body: { x: 20, y: 24, rx: 11, ry: 5.8, rot: -0.55 },
        head: { x: 30, y: 11 },
        legs: [
          { hip: [15, 29], foot: [10, 36], far: true },
          { hip: [26, 19], foot: [30, 23], far: true },
          { hip: [13, 29], foot: [8, 35] },
          { hip: [25, 20], foot: [29, 25] },
        ],
        tail: [
          [12, 29],
          [8, 32],
          [4, 34],
          [2, 31],
        ],
      };
    case 'apex':
      return {
        body: { x: 20, y: 23, rx: 12.5, ry: 5.4 },
        head: { x: 34, y: 16 },
        legs: [
          { hip: [12, 25], foot: [4, 28], far: true },
          { hip: [28, 24], foot: [38, 25], far: true },
          { hip: [10, 25], foot: [2, 29] },
          { hip: [27, 25], foot: [37, 27] },
        ],
        tail: [
          [8, 21],
          [3, 19],
          [0, 15],
          [-1, 11],
        ],
      };
    case 'fall':
      return {
        body: { x: 21, y: 22, rx: 11, ry: 5.8, rot: 0.3 },
        head: { x: 33, y: 19 },
        eyes: 'wide',
        legs: [
          { hip: [15, 20], foot: [10, 24], far: true },
          { hip: [27, 25], foot: [31, 33], far: true },
          { hip: [13, 21], foot: [8, 25] },
          { hip: [26, 26], foot: [29, 34] },
        ],
        tail: [
          [11, 18],
          [6, 14],
          [4, 8],
          [7, 4],
        ],
      };
  }
}

/** Agazapada meneando la cola antes de salir disparada (spin dash). */
function spindashPose(i: number): CatPose {
  const wiggle = [0, 1, -1][i % 3] ?? 0;
  const tips: Point[] = [
    [3, 14],
    [7, 12],
    [0, 16],
  ];
  const tip = tips[i % tips.length] ?? [3, 14];
  return {
    body: { x: 19 + wiggle, y: 29, rx: 11, ry: 5, rot: -0.12 },
    head: { x: 33, y: 24 },
    ears: 'back',
    eyes: 'focus',
    legs: [
      { hip: [14 + wiggle, 31], knee: [17, 32], foot: [15, G], far: true },
      { hip: [27, 31], foot: [30, G], far: true },
      { hip: [12 + wiggle, 31], knee: [15, 32], foot: [12, G] },
      { hip: [26, 31], foot: [28, G] },
    ],
    tail: [[9 + wiggle, 27], [5, 25], [tip[0] + 1, tip[1] + 6], tip],
    extra: (r) => {
      const dust: Point[] = i === 0 ? [[5, 34], [8, 33]] : i === 1 ? [[3, 33], [7, 34], [10, 34]] : [[4, 34], [9, 33]];
      for (const [x, y] of dust) {
        if (r.peek(x, y) === C.clear) r.dot(x, y, C.whiteShade);
        if (r.peek(x + 1, y) === C.clear) r.dot(x + 1, y, C.whiteShade);
      }
    },
  };
}

function skidPose(i: number): CatPose {
  const j = i % 2;
  return {
    body: { x: 19, y: 25 + j, rx: 11, ry: 6.2, rot: -0.2 },
    head: { x: 31, y: 13 + j },
    ears: 'back',
    eyes: 'wide',
    mouth: 'open',
    legs: [
      { hip: [13, 28], foot: [13, G], far: true },
      { hip: [27, 26], foot: [35, G], far: true },
      { hip: [11, 29], foot: [10, G] },
      { hip: [25, 27], foot: [33, G] },
    ],
    tail: [
      [9, 22],
      [3, 19],
      [2, 11],
      [6, 6],
    ],
    extra: (r) => {
      for (const [x, y] of [
        [37 + j, 34],
        [39, 33 - j],
        [36, 32],
      ] as const) {
        if (r.peek(x, y) === C.clear) r.dot(x, y, C.whiteShade);
      }
    },
  };
}

function pushPose(i: number): CatPose {
  const step = [0, 2, 4, 2][i % 4] ?? 0;
  return {
    body: { x: 17, y: 26, rx: 11, ry: 6, rot: 0.15 },
    head: { x: 28, y: 22 },
    ears: 'back',
    eyes: 'closed',
    legs: [
      { hip: [11, 28], foot: [5 + (4 - step), G], far: true },
      { hip: [25, 26], foot: [33, G - 3], far: true },
      { hip: [9, 28], foot: [4 + step, G] },
      { hip: [24, 27], foot: [32, G - 1] },
    ],
    tail: [
      [7, 23],
      [2, 23],
      [0, 28],
      [-1, 32],
    ],
  };
}

function balancePose(i: number): CatPose {
  const wave = i % 2 === 0;
  return {
    body: { x: 17, y: 25, rx: 11, ry: 6.2, rot: -0.2 },
    head: { x: 29, y: 13 },
    eyes: 'wide',
    mouth: 'open',
    legs: [
      { hip: [11, 28], foot: [11, G], far: true },
      { hip: [25, 25], foot: wave ? [33, 20] : [34, 23], far: true },
      { hip: [9, 29], foot: [8, G] },
      { hip: [24, 26], foot: wave ? [32, 23] : [31, 19] },
    ],
    tail: [
      [7, 22],
      [1, 19],
      [-1, 11],
      [wave ? 3 : 0, 6],
    ],
  };
}

const sitTail: CatPose['tail'] = [
  [10, 32],
  [5, 35],
  [12, 36],
  [20, 35],
];

/** Echada "pancito", como en la última fila de la referencia. */
function loafPose(yawn: boolean, breath = 0): CatPose {
  return {
    body: { x: 20, y: 29 - breath * 0.5, rx: 12, ry: 5.6 + breath * 0.5 },
    head: { x: 32, y: yawn ? 20 : 22 },
    eyes: 'closed',
    mouth: yawn ? 'yawn' : 'none',
    legs: [
      { hip: [27, 32], foot: [33, G], far: true },
      { hip: [26, 32], foot: [31, G] },
    ],
    tail: sitTail,
  };
}

/** Come del tazón: cola atrás, patas delanteras rectas y la cabeza baja, masticando. */
function eatPose(i: number): CatPose {
  return stand({
    body: { x: 19, y: 27, rx: 11.5, ry: 5.6, rot: 0.12 },
    head: { x: 35, y: 29 + i },
    eyes: 'closed',
    mouth: i === 1 ? 'open' : 'none',
    legs: [
      { hip: [13, 30], foot: [15, G], far: true },
      { hip: [27, 29], foot: [30, G], far: true },
      { hip: [11, 30], foot: [12, G] },
      { hip: [26, 29], foot: [28, G] },
    ],
    tail: sitTail,
  });
}

function sleepPose(breath: number): CatPose {
  return {
    ...loafPose(false, breath),
    head: { x: 31, y: 24 },
    extra: (r) => {
      const zx = 39 + breath;
      const zy = 12 - breath * 2;
      for (const [dx, dy] of [
        [0, 0],
        [1, 0],
        [2, 0],
        [1, 1],
        [0, 2],
        [1, 2],
        [2, 2],
      ] as const) r.dot(zx + dx, zy + dy, C.white);
    },
  };
}

function hurtPose(): CatPose {
  return {
    body: { x: 20, y: 22, rx: 11, ry: 6.2 },
    head: { x: 32, y: 12 },
    eyes: 'hurt',
    ears: 'back',
    mouth: 'open',
    legs: [
      { hip: [14, 25], foot: [9, 31], far: true },
      { hip: [28, 24], foot: [33, 30], far: true },
      { hip: [12, 25], foot: [6, 30] },
      { hip: [26, 24], foot: [32, 29] },
    ],
    tail: [
      [9, 20],
      [3, 17],
      [2, 9],
      [6, 4],
    ],
    tailRadius: [2.5, 2.1],
  };
}

function deathPose(): CatPose {
  return {
    body: { x: 20, y: 26, rx: 11, ry: 6, bellyUp: true },
    head: { x: 33, y: 25 },
    eyes: 'dead',
    ears: 'back',
    mouth: 'open',
    legs: [
      { hip: [14, 22], foot: [11, 13], far: true },
      { hip: [26, 22], foot: [29, 13], far: true },
      { hip: [16, 22], foot: [15, 12] },
      { hip: [24, 22], foot: [24, 12] },
    ],
    tail: [
      [9, 28],
      [4, 30],
      [1, 27],
      [-1, 23],
    ],
  };
}

/** Sentada y contenta (festejo de fin de acto): se para en dos patas y mueve las manos. */
function celebratePose(i: number): CatPose {
  const up = i % 2 === 0;
  return {
    body: { x: 22, y: 26, rx: 7, ry: 9.5, rot: 0.15 },
    head: { x: 25, y: 12 - (up ? 1 : 0) },
    eyes: 'happy',
    mouth: 'smile',
    legs: [
      { hip: [18, 32], foot: [16, G], far: true },
      { hip: [24, 33], foot: [27, G] },
      { hip: [21, 20], foot: up ? [14, 13] : [15, 18] },
      { hip: [27, 20], foot: up ? [34, 12] : [33, 17] },
    ],
    tail: [
      [16, 33],
      [9, 35],
      [4, 31],
      [5, up ? 24 : 26],
    ],
  };
}

function frame(name: string, pose: CatPose): SpriteFrame {
  return { name, raster: drawCat(pose), head: [pose.head.x, pose.head.y] };
}

function buildFrames(): SpriteFrame[] {
  const frames: SpriteFrame[] = [
    frame('stand', stand()),
    frame('blink', stand({ eyes: 'closed' })),
    frame('lookUp', stand({ head: { x: 32, y: 13 }, eyes: 'up' })),
    frame(
      'crouch',
      stand({
        body: { x: 20, y: 29, rx: 12, ry: 5 },
        head: { x: 33, y: 23 },
        legs: [
          { hip: [14, 31], foot: [16, G], far: true },
          { hip: [27, 31], foot: [30, G], far: true },
          { hip: [12, 31], foot: [13, G] },
          { hip: [26, 31], foot: [28, G] },
        ],
        tail: sitTail,
      }),
    ),
  ];
  for (let i = 0; i < 8; i++) frames.push(frame(`walk${i}`, walkPose(i)));
  for (let i = 0; i < 8; i++) frames.push(frame(`run${i}`, runPose(i)));
  for (let i = 0; i < 4; i++) frames.push(frame(`sprint${i}`, sprintPose(i)));
  frames.push(frame('jumpUp', jumpPose('up')));
  frames.push(frame('jumpApex', jumpPose('apex')));
  frames.push(frame('jumpFall', jumpPose('fall')));
  for (let i = 0; i < 8; i++) frames.push({ name: `ball${i}`, raster: drawBall(i) });
  for (let i = 0; i < 3; i++) frames.push(frame(`spindash${i}`, spindashPose(i)));
  for (let i = 0; i < 2; i++) frames.push(frame(`skid${i}`, skidPose(i)));
  for (let i = 0; i < 4; i++) frames.push(frame(`push${i}`, pushPose(i)));
  for (let i = 0; i < 2; i++) frames.push(frame(`balance${i}`, balancePose(i)));
  frames.push(frame('hurt', hurtPose()));
  frames.push(frame('death', deathPose()));
  for (let i = 0; i < 2; i++) frames.push(frame(`celebrate${i}`, celebratePose(i)));
  frames.push(frame('loaf', loafPose(false)));
  frames.push(frame('loafYawn', loafPose(true)));
  for (let i = 0; i < 2; i++) frames.push(frame(`sleep${i}`, sleepPose(i)));
  for (let i = 0; i < 2; i++) frames.push(frame(`eat${i}`, eatPose(i)));
  return frames;
}

const seq = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}${i}`);
const still = (name: string): AnimationDef => ({ frames: [name], timing: { kind: 'fixed', frames: 60 }, loop: true });

export const ARENITA_ANIMATIONS: Readonly<Record<string, AnimationDef>> = {
  idle: { frames: ['stand', 'blink'], timing: { kind: 'fixed', frames: 150 }, durations: [150, 8], loop: true },
  lookUp: still('lookUp'),
  crouch: still('crouch'),
  walk: { frames: seq('walk', 8), timing: { kind: 'speed', base: 8, min: 1 }, loop: true },
  run: { frames: seq('run', 8), timing: { kind: 'speed', base: 10, min: 1 }, loop: true },
  sprint: { frames: seq('sprint', 4), timing: { kind: 'speed', base: 12, min: 1 }, loop: true },
  jumpUp: still('jumpUp'),
  jumpApex: still('jumpApex'),
  jumpFall: still('jumpFall'),
  ball: { frames: seq('ball', 8), timing: { kind: 'speed', base: 4, min: 1 }, loop: true },
  spindash: { frames: seq('spindash', 3), timing: { kind: 'fixed', frames: 3 }, loop: true },
  skid: { frames: seq('skid', 2), timing: { kind: 'fixed', frames: 4 }, loop: true },
  push: { frames: seq('push', 4), timing: { kind: 'fixed', frames: 10 }, loop: true },
  balance: { frames: seq('balance', 2), timing: { kind: 'fixed', frames: 12 }, loop: true },
  hurt: still('hurt'),
  death: still('death'),
  celebrate: { frames: seq('celebrate', 2), timing: { kind: 'fixed', frames: 12 }, loop: true },
  lie: still('loaf'),
  yawn: { frames: ['loaf', 'loafYawn', 'loaf'], timing: { kind: 'fixed', frames: 30 }, durations: [20, 70, 30], loop: false },
  sleep: { frames: seq('sleep', 2), timing: { kind: 'fixed', frames: 45 }, loop: true },
  eat: { frames: seq('eat', 2), timing: { kind: 'fixed', frames: 10 }, loop: true },
};

let cached: SheetSpec | null = null;

/** Hoja de sprites de Arenita (se genera una sola vez). */
export function arenitaSheet(): SheetSpec {
  cached ??= {
    key: 'arenita',
    frameWidth: FRAME_W * CHARACTER_DENSITY,
    frameHeight: FRAME_H * CHARACTER_DENSITY,
    originX: ORIGIN_X * CHARACTER_DENSITY,
    // A 2× el contorno es más fino: se corre medio píxel del mundo para que las patas toquen el piso.
    originY: ORIGIN_Y * CHARACTER_DENSITY - 1,
    density: CHARACTER_DENSITY,
    palette: ARENITA_PALETTE,
    frames: buildFrames(),
    animations: ARENITA_ANIMATIONS,
  };
  return cached;
}
