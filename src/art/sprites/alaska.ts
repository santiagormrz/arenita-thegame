import type { Point, Raster } from '../pixel/Raster';
import { CHARACTER_DENSITY } from './density';
import type { AnimationDef, SheetSpec, SpriteFrame } from '../spritesheet';
import {
  ALASKA_PALETTE,
  D,
  DOG_FRAME_H,
  DOG_FRAME_W,
  DOG_GROUND,
  DOG_ORIGIN_X,
  DOG_ORIGIN_Y,
  drawDog,
  drawDogBall,
  type DogLeg,
  type DogPose,
} from './dog';

/**
 * Alaska: todas sus poses y animaciones, según la hoja de referencia del personaje.
 * Mirando a la derecha. Tiene las mismas animaciones que Arenita (las elige el mismo
 * animador según la física) más las propias: ladrar, sorpresa y colgada de la bolsa.
 */

const G = DOG_GROUND;
const TAU = Math.PI * 2;
const HIP_Y = 31;

const BODY: DogPose['body'] = { x: 25, y: 27, rx: 12, ry: 6.5 };
const STAND_TAIL: DogPose['tail'] = [
  [14, 25],
  [8, 28],
  [5, 35],
  [7, 40],
];

function standLegs(): DogLeg[] {
  return [
    { hip: [17, HIP_Y], foot: [18, G], far: true },
    { hip: [36, HIP_Y], foot: [37, G], far: true },
    { hip: [14, HIP_Y], foot: [14, G] },
    { hip: [34, HIP_Y], foot: [34, G] },
  ];
}

const stand = (over: Partial<DogPose> = {}): DogPose => ({
  body: BODY,
  head: { x: 42, y: 15 },
  legs: standLegs(),
  tail: STAND_TAIL,
  ...over,
});

function cycleLeg(hip: Point, phase: number, stride: number, lift: number, far: boolean): DogLeg {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  return { hip, foot: [Math.round(hip[0] + s * stride), Math.round(G - (c > 0 ? c * lift : 0))], far };
}

function walkPose(i: number): DogPose {
  const ph = (i / 8) * TAU;
  const bob = Math.round(0.5 - 0.5 * Math.cos(2 * ph));
  const hy = HIP_Y + bob;
  const wag = Math.round(Math.sin(ph) * 2);
  return {
    body: { ...BODY, y: BODY.y + bob },
    head: { x: 42, y: 15 + bob },
    mouth: 'pant',
    legs: [
      cycleLeg([17, hy], ph, 3.5, 2.5, true),
      cycleLeg([36, hy], ph + Math.PI, 3.5, 2.5, true),
      cycleLeg([14, hy], ph + Math.PI, 3.5, 2.5, false),
      cycleLeg([34, hy], ph, 3.5, 2.5, false),
    ],
    tail: [
      [14, 25 + bob],
      [8, 27 + bob],
      [5 + wag, 33],
      [6 + wag, 38],
    ],
  };
}

function runPose(i: number): DogPose {
  const ph = (i / 8) * TAU;
  const bob = Math.round(1.3 * Math.sin(2 * ph + 0.6));
  const hy = HIP_Y - 1 + bob;
  return {
    body: { x: 25, y: 26 + bob, rx: 12.5, ry: 6.2 },
    head: { x: 43, y: 16 + bob },
    mouth: 'pant',
    ears: 'back',
    legs: [
      cycleLeg([17, hy], ph + Math.PI + 0.5, 6, 3.5, true),
      cycleLeg([36, hy], ph + 0.5, 6, 3.5, true),
      cycleLeg([14, hy], ph + Math.PI, 6, 3.5, false),
      cycleLeg([34, hy], ph, 6, 3.5, false),
    ],
    tail: [
      [13, 24 + bob],
      [7, 23 + bob],
      [3, 22],
      [0, 20 + Math.round(Math.sin(ph))],
    ],
  };
}

/** Galope tendido, como en la segunda fila de la referencia. */
function sprintPose(i: number): DogPose {
  const stretched = i % 2 === 0;
  const legs: DogLeg[] = stretched
    ? [
        { hip: [16, 29], foot: [6, 35], far: true },
        { hip: [37, 28], foot: [48, 34], far: true },
        { hip: [14, 29], foot: [4, 37] },
        { hip: [35, 28], foot: [47, 37] },
      ]
    : [
        { hip: [17, 30], foot: [27, G - 2], far: true },
        { hip: [35, 30], foot: [28, G - 1], far: true },
        { hip: [15, 30], foot: [25, G] },
        { hip: [33, 30], foot: [26, G - 1] },
      ];
  return {
    body: stretched ? { x: 25, y: 26, rx: 13.5, ry: 5.8 } : { x: 25, y: 27, rx: 11.5, ry: 6.6, rot: -0.06 },
    head: { x: stretched ? 45 : 42, y: 18 },
    ears: 'back',
    mouth: 'pant',
    legs,
    tail: [
      [12, 25],
      [7, 24],
      [3, 23 + (i % 2)],
      [-1, 22],
    ],
    extra: (r) => speedLines(r, 15 + (i % 2) * 2),
  };
}

function speedLines(r: Raster, y0: number): void {
  for (const [y, len] of [
    [y0, 3],
    [y0 + 8, 5],
    [y0 + 14, 3],
  ] as const) {
    for (let x = 0; x < len; x++) if (r.peek(x, y) === D.clear) r.dot(x, y, D.furLight);
  }
}

function jumpPose(phase: 'up' | 'apex' | 'fall'): DogPose {
  switch (phase) {
    case 'up':
      return {
        body: { x: 25, y: 26, rx: 12, ry: 6.2, rot: -0.5 },
        head: { x: 38, y: 11 },
        ears: 'back',
        mouth: 'pant',
        legs: [
          { hip: [18, 32], foot: [12, 41], far: true },
          { hip: [32, 21], foot: [38, 24], far: true },
          { hip: [16, 32], foot: [10, 40] },
          { hip: [31, 22], foot: [37, 27] },
        ],
        tail: [
          [16, 31],
          [11, 35],
          [7, 38],
          [3, 38],
        ],
      };
    case 'apex':
      return {
        body: { x: 25, y: 26, rx: 13, ry: 6 },
        head: { x: 43, y: 17 },
        mouth: 'pant',
        legs: [
          { hip: [16, 29], foot: [7, 32], far: true },
          { hip: [36, 28], foot: [46, 30], far: true },
          { hip: [14, 29], foot: [5, 34] },
          { hip: [34, 29], foot: [45, 33] },
        ],
        tail: [
          [12, 24],
          [6, 22],
          [2, 19],
          [-1, 17],
        ],
      };
    case 'fall':
      return {
        body: { x: 26, y: 25, rx: 12, ry: 6.2, rot: 0.3 },
        head: { x: 41, y: 20 },
        eyes: 'wide',
        mouth: 'open',
        legs: [
          { hip: [18, 22], foot: [12, 27], far: true },
          { hip: [34, 29], foot: [38, 38], far: true },
          { hip: [16, 23], foot: [10, 28] },
          { hip: [33, 30], foot: [36, 40] },
        ],
        tail: [
          [16, 20],
          [11, 15],
          [9, 9],
          [12, 6],
        ],
      };
  }
}

/** Agachada con la cola en alto, como invitando a jugar (spin dash). */
function spindashPose(i: number): DogPose {
  const wag = [0, 2, -2][i % 3] ?? 0;
  return {
    body: { x: 24, y: 30, rx: 12, ry: 5.6, rot: 0.2 },
    head: { x: 40, y: 27 },
    ears: 'back',
    mouth: 'pant',
    legs: [
      { hip: [17, 30], foot: [16, G], far: true },
      { hip: [33, 35], foot: [42, G], far: true },
      { hip: [15, 31], foot: [13, G] },
      { hip: [32, 36], foot: [40, G] },
    ],
    tail: [
      [15, 26],
      [12, 20],
      [10 + wag, 14],
      [13 + wag, 9],
    ],
    extra: (r) => {
      const dust: Point[] = i === 1 ? [[6, 41], [9, 40], [12, 41]] : [[7, 41], [11, 40]];
      for (const [x, y] of dust) {
        if (r.peek(x, y) === D.clear) r.dot(x, y, D.furLight);
      }
    },
  };
}

function skidPose(i: number): DogPose {
  const j = i % 2;
  return {
    body: { x: 24, y: 27 + j, rx: 12, ry: 6.5, rot: -0.2 },
    head: { x: 39, y: 14 + j },
    ears: 'back',
    eyes: 'wide',
    mouth: 'open',
    legs: [
      { hip: [17, 30], foot: [17, G], far: true },
      { hip: [34, 28], foot: [43, G], far: true },
      { hip: [14, 31], foot: [13, G] },
      { hip: [32, 29], foot: [41, G] },
    ],
    tail: [
      [13, 24],
      [7, 21],
      [6, 14],
      [9, 9],
    ],
  };
}

function pushPose(i: number): DogPose {
  const step = [0, 2, 4, 2][i % 4] ?? 0;
  return {
    body: { x: 22, y: 28, rx: 12, ry: 6.2, rot: 0.15 },
    head: { x: 33, y: 24 },
    ears: 'back',
    eyes: 'closed',
    legs: [
      { hip: [15, 30], foot: [9 + (4 - step), G], far: true },
      { hip: [31, 29], foot: [38, G - 3], far: true },
      { hip: [13, 31], foot: [8 + step, G] },
      { hip: [30, 30], foot: [37, G - 1] },
    ],
    tail: [
      [11, 25],
      [6, 27],
      [3, 33],
      [4, 38],
    ],
  };
}

function balancePose(i: number): DogPose {
  const wave = i % 2 === 0;
  return {
    body: { x: 22, y: 27, rx: 12, ry: 6.5, rot: -0.2 },
    head: { x: 37, y: 14 },
    eyes: 'wide',
    mouth: 'open',
    legs: [
      { hip: [15, 30], foot: [15, G], far: true },
      { hip: [31, 27], foot: wave ? [39, 22] : [40, 26], far: true },
      { hip: [12, 31], foot: [11, G] },
      { hip: [30, 28], foot: wave ? [38, 26] : [37, 21] },
    ],
    tail: [
      [11, 24],
      [5, 21],
      [3, 13],
      [wave ? 7 : 4, 8],
    ],
  };
}

function hurtPose(): DogPose {
  return {
    body: { x: 25, y: 24, rx: 12, ry: 6.5 },
    head: { x: 41, y: 13 },
    eyes: 'hurt',
    ears: 'back',
    mouth: 'open',
    legs: [
      { hip: [18, 27], foot: [12, 35], far: true },
      { hip: [35, 27], foot: [41, 35], far: true },
      { hip: [15, 27], foot: [9, 34] },
      { hip: [33, 27], foot: [40, 34] },
    ],
    tail: [
      [13, 22],
      [7, 19],
      [5, 11],
      [9, 6],
    ],
  };
}

function barkPose(i: number): DogPose {
  return stand({
    head: { x: 42, y: 14 - (i % 2) },
    ears: i % 2 === 0 ? 'up' : 'back',
    mouth: i % 2 === 0 ? 'bark' : 'closed',
    tail: [
      [14, 24],
      [8, 22],
      [5 + (i % 2) * 2, 15],
      [8 + (i % 2) * 2, 10],
    ],
  });
}

/** "¡Ah, Arenita!": dura, orejas paradas, cola arriba. */
function surprisePose(): DogPose {
  return stand({
    head: { x: 42, y: 13 },
    eyes: 'wide',
    mouth: 'open',
    tail: [
      [14, 24],
      [10, 18],
      [9, 11],
      [11, 6],
    ],
  });
}

/** Colgando de la bolsa de supermercado (la bolsa se dibuja aparte, arriba). */
function hangPose(i: number): DogPose {
  const sway = i % 2 === 0 ? 1 : -1;
  return {
    body: { x: 26, y: 24, rx: 12, ry: 6.2, rot: 0.05 * sway },
    head: { x: 42, y: 15 },
    eyes: 'happy',
    mouth: 'pant',
    legs: [
      { hip: [18, 28], foot: [17 + sway, 39], far: true },
      { hip: [35, 28], foot: [36 + sway, 39], far: true },
      { hip: [16, 28], foot: [15 + sway, 40] },
      { hip: [33, 28], foot: [34 + sway, 40] },
    ],
    tail: [
      [15, 24],
      [10, 28],
      [8, 34],
      [9 - sway, 39],
    ],
  };
}

/** Sentada contenta, moviendo la cola (festejo de fin de acto). */
function sitPose(i: number): DogPose {
  const wag = i % 2 === 0 ? -2 : 2;
  return {
    body: { x: 26, y: 29, rx: 8, ry: 10, rot: 0.5 },
    head: { x: 34, y: 13 },
    eyes: 'happy',
    mouth: 'pant',
    legs: [
      { hip: [22, 36], foot: [26, G], far: true },
      { hip: [31, 30], foot: [32, G], far: true },
      { hip: [21, 37], foot: [27, G] },
      { hip: [29, 31], foot: [30, G] },
    ],
    tail: [
      [19, 38],
      [13, 40],
      [8 + wag, 39],
      [5 + wag, 36],
    ],
  };
}

function liePose(eyes: 'open' | 'closed', mouth: 'closed' | 'open' = 'closed', breath = 0): DogPose {
  return {
    body: { x: 25, y: 35 - breath * 0.5, rx: 13, ry: 5.5 + breath * 0.5 },
    head: { x: 40, y: 30 },
    eyes,
    mouth,
    legs: [
      { hip: [34, 38], foot: [45, G], far: true },
      { hip: [33, 39], foot: [44, G] },
    ],
    tail: [
      [13, 36],
      [7, 39],
      [12, 41],
      [20, 41],
    ],
  };
}

function frame(name: string, pose: DogPose): SpriteFrame {
  return { name, raster: drawDog(pose), head: [pose.head.x, pose.head.y] };
}

function buildFrames(): SpriteFrame[] {
  const frames: SpriteFrame[] = [
    frame('stand', stand()),
    frame('blink', stand({ eyes: 'closed' })),
    frame('lookUp', stand({ head: { x: 41, y: 12 }, eyes: 'up' })),
    frame(
      'crouch',
      stand({
        body: { x: 25, y: 32, rx: 13, ry: 5.6 },
        head: { x: 41, y: 26 },
        legs: [
          { hip: [17, 34], foot: [19, G], far: true },
          { hip: [35, 34], foot: [38, G], far: true },
          { hip: [14, 34], foot: [15, G] },
          { hip: [33, 34], foot: [36, G] },
        ],
        tail: [
          [13, 32],
          [8, 36],
          [12, 40],
          [18, 41],
        ],
      }),
    ),
  ];
  for (let i = 0; i < 8; i++) frames.push(frame(`walk${i}`, walkPose(i)));
  for (let i = 0; i < 8; i++) frames.push(frame(`run${i}`, runPose(i)));
  for (let i = 0; i < 4; i++) frames.push(frame(`sprint${i}`, sprintPose(i)));
  frames.push(frame('jumpUp', jumpPose('up')));
  frames.push(frame('jumpApex', jumpPose('apex')));
  frames.push(frame('jumpFall', jumpPose('fall')));
  for (let i = 0; i < 8; i++) frames.push({ name: `ball${i}`, raster: drawDogBall(i) });
  for (let i = 0; i < 3; i++) frames.push(frame(`spindash${i}`, spindashPose(i)));
  for (let i = 0; i < 2; i++) frames.push(frame(`skid${i}`, skidPose(i)));
  for (let i = 0; i < 4; i++) frames.push(frame(`push${i}`, pushPose(i)));
  for (let i = 0; i < 2; i++) frames.push(frame(`balance${i}`, balancePose(i)));
  frames.push(frame('hurt', hurtPose()));
  for (let i = 0; i < 2; i++) frames.push(frame(`bark${i}`, barkPose(i)));
  frames.push(frame('surprise', surprisePose()));
  for (let i = 0; i < 2; i++) frames.push(frame(`hang${i}`, hangPose(i)));
  for (let i = 0; i < 2; i++) frames.push(frame(`sit${i}`, sitPose(i)));
  frames.push(frame('lie', liePose('open')));
  frames.push(frame('lieYawn', liePose('closed', 'open')));
  for (let i = 0; i < 2; i++) frames.push(frame(`sleep${i}`, liePose('closed', 'closed', i)));
  return frames;
}

const seq = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}${i}`);
const still = (name: string): AnimationDef => ({ frames: [name], timing: { kind: 'fixed', frames: 60 }, loop: true });

export const ALASKA_ANIMATIONS: Readonly<Record<string, AnimationDef>> = {
  idle: { frames: ['stand', 'blink'], timing: { kind: 'fixed', frames: 170 }, durations: [170, 8], loop: true },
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
  // Alaska nunca muere: la animación existe para que el animador sea el mismo.
  death: still('hurt'),
  celebrate: { frames: seq('sit', 2), timing: { kind: 'fixed', frames: 10 }, loop: true },
  lie: still('lie'),
  yawn: { frames: ['lie', 'lieYawn', 'lie'], timing: { kind: 'fixed', frames: 30 }, durations: [20, 60, 30], loop: false },
  sleep: { frames: seq('sleep', 2), timing: { kind: 'fixed', frames: 50 }, loop: true },
  /** Alaska no come del tazón de Arenita: se sienta al lado moviendo la cola. */
  eat: { frames: seq('sit', 2), timing: { kind: 'fixed', frames: 10 }, loop: true },
  bark: { frames: seq('bark', 2), timing: { kind: 'fixed', frames: 6 }, loop: true },
  surprise: still('surprise'),
  parachute: { frames: seq('hang', 2), timing: { kind: 'fixed', frames: 24 }, loop: true },
};

let cached: SheetSpec | null = null;

/** Hoja de sprites de Alaska (se genera una sola vez). */
export function alaskaSheet(): SheetSpec {
  cached ??= {
    key: 'alaska',
    frameWidth: DOG_FRAME_W * CHARACTER_DENSITY,
    frameHeight: DOG_FRAME_H * CHARACTER_DENSITY,
    originX: DOG_ORIGIN_X * CHARACTER_DENSITY,
    originY: DOG_ORIGIN_Y * CHARACTER_DENSITY,
    density: CHARACTER_DENSITY,
    palette: ALASKA_PALETTE,
    frames: buildFrames(),
    animations: ALASKA_ANIMATIONS,
  };
  return cached;
}
