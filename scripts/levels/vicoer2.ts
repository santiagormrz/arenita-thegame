/**
 * Vicoer · Acto 2: el corazón del barrio. Más perros, mangueras y aspersores, dos tobogán-loops,
 * hamacas para cruzar por arriba y, al final, la plaza: La Aspiradora con su súper aspiradora (y la
 * banda, que termina adentro de la bolsa). Después, Santi en la puerta de casa.
 */
import { vicoerTileset } from '../../src/art/tiles/vicoer';
import { GAME_WIDTH } from '../../src/config';
import { LevelBuilder } from '../../src/levels/LevelBuilder';
import { addLoop, addLoopSwitchers, croquetaArc, croquetaRow, enemy, onFloor, rowOnGround } from './kit';
import { Profile } from './terrain';
import type { MapDraft, StampPlacement, TmjObject } from './tmjWriter';
import { SLIDE_CLIMB, dog, hose, sandpit, seesaw, slideHill, sprinkler, swing } from './vicoer1';

export const VICOER2 = {
  width: 10000,
  height: 1024,
  ground: 720,
  pits: [
    [2760, 2880],
    [5900, 6060],
  ] as [number, number][],
  hills: [
    { x0: 1000, x1: 1500, top: 120, loop: 2200 },
    { x0: 6600, x1: 7120, top: 150, loop: 7700 },
  ],
  /** La plaza: un ancho de pantalla plano. */
  arena: { x0: 8600, x1: 8600 + GAME_WIDTH, floor: 720 },
  goalX: 9600,
} as const;

export function vicoerAct2(): MapDraft {
  const A = VICOER2;
  const G = A.ground;
  const ar = A.arena;
  const [h0, h1] = A.hills;
  const ground = new Profile(
    [
      { x: 0, y: G },
      ...slideHill(h0.x0, h0.x1, G, h0.top),
      { x: 3600, y: G },
      { x: 3800, y: G - 50, ease: 'smooth' },
      { x: 4700, y: G - 50 },
      { x: 4900, y: G, ease: 'smooth' },
      ...slideHill(h1.x0, h1.x1, G, h1.top),
      { x: A.width, y: G },
    ],
    A.pits,
  );

  const b = new LevelBuilder(A.width, A.height);
  b.columns(0, A.width, ground.at);
  for (const h of A.hills) addLoop(b, h.loop, G);
  const P = G - 50;
  const ledges: [number, number, number][] = [
    [600, 840, G - 150],
    [3100, 3460, G - 200],
    [4200, 4560, P - 200],
    [5400, 5640, G - 150],
    [8100, 8340, G - 150],
  ];
  for (const [x0, x1, y] of ledges) b.rect(x0, y, x1, y + 8, 'top');

  const objects: TmjObject[] = [
    { type: 'inicio', x: 96, y: G },
    { type: 'meta', x: A.goalX, y: G },
    ...A.hills.flatMap((h) => addLoopSwitchers(h.loop, G)),
    { type: 'jefe', x: ar.x0, y: ar.floor, width: ar.x1 - ar.x0, height: 32, props: { tipo: 'plaza' } },
    ...rowOnGround(ground, 200, 8, 32),
    onFloor(ground, 'monitor', 420, { premio: 'croquetas' }),
    hose(540, G, 150),
    ...croquetaRow(620, G - 170, 9, 24),
    onFloor(ground, 'monitor', 760, { premio: 'collar' }, G - 150),
    // Primer tobogán-loop.
    ...croquetaRow(h0.x0 + SLIDE_CLIMB + 20, G - h0.top - 20, 4, 30),
    ...rowOnGround(ground, h0.x1 + 40, 8, 28, 16),
    ...croquetaRow(h0.loop - 40, G - 20, 4),
    onFloor(ground, 'tazon', 2920),
    // Plaza chica: hamacas al camino de arriba.
    sandpit(2950, 3080, G),
    swing(3000, G),
    swing(3540, G),
    ...croquetaRow(3120, G - 220, 14, 24),
    onFloor(ground, 'monitor', 3400, { premio: 'pantuflas' }, G - 200),
    // Loma con jardines.
    hose(3900, P, 120),
    dog(3960, 4160, P),
    seesaw(4640, P, 'derecha'),
    ...croquetaRow(4220, P - 220, 14, 24),
    onFloor(ground, 'monitor', 4500, { premio: 'vida' }, P - 200),
    onFloor(ground, 'tazon', 5000),
    dog(5100, 5300, G),
    hose(5340, G, 150, 40),
    ...croquetaRow(5420, G - 170, 9, 24),
    onFloor(ground, 'monitor', 5560, { premio: 'collar' }, G - 150),
    ...rowOnGround(ground, 6150, 10, 30),
    { type: 'pelota', x: 6300, y: G - 160, width: 32, height: 160 },
    // Segundo tobogán-loop.
    ...croquetaRow(h1.x0 + SLIDE_CLIMB + 20, G - h1.top - 20, 5, 30),
    ...rowOnGround(ground, h1.x1 + 40, 8, 28, 16),
    ...croquetaRow(h1.loop - 40, G - 20, 4),
    onFloor(ground, 'tazon', 7440),
    dog(7950, 8150, G),
    hose(8040, G, 150, 20),
    ...croquetaArc(7980, 8340, G - 150, 40, 8),
    // Antes de la plaza.
    onFloor(ground, 'monitor', 8420, { premio: 'collar' }),
    onFloor(ground, 'tazon', 8500),
    ...rowOnGround(ground, ar.x1 + 40, 10, 32),
    // Enemigos.
    sprinkler(380, G),
    enemy('bolsa', 900, G - 9),
    enemy('flaco', 1900, G - 9),
    sprinkler(2550, G),
    enemy('gordo', 2700, G - 9),
    enemy('tirador', 3300, G - 200 - 10),
    sprinkler(3700, G - 30),
    enemy('bolsa', 4300, P - 9),
    sprinkler(4800, G - 20),
    enemy('flaco', 5200, G - 9),
    enemy('tirador', 5500, G - 150 - 10),
    sprinkler(6200, G),
    enemy('gordo', 6250, G - 9),
    enemy('bolsa', 6480, G - 9),
    enemy('flaco', 8250, G - 9),
  ];

  const stamps: StampPlacement[] = [];
  const put = (stamp: string, x: number, layer: 'fondo' | 'frente' = 'fondo') => stamps.push({ stamp, x, floor: ground.floor(x + 8), layer });
  put('casaRosa', 80);
  put('farol', 300);
  put('casa', 460);
  put('cantero', 880);
  put('farol', h0.x0 + 240);
  put('tobogan', h0.x1 - 80);
  put('paraiso', 1800);
  put('casa', 2200);
  put('cucha', 2340);
  put('banco', 2440);
  put('trepador', 3200);
  put('paraiso', 3460);
  put('casaRosa', 3880);
  put('casa', 4280);
  put('cantero', 4600);
  put('casaRosa', 5080);
  put('paraiso', 5700);
  put('casa', 6120);
  put('reja', 6300);
  put('farol', h1.x0 + 240);
  put('tobogan', h1.x1 - 80);
  put('paraiso', h1.loop + 300);
  put('casaRosa', 7920);
  put('cantero', 8300);
  // La plaza.
  put('farol', ar.x0 + 20);
  put('banco', ar.x0 + 120);
  put('paraiso', ar.x0 + 200);
  put('farol', ar.x1 - 40);
  put('casa', 9300);
  put('cantero', 9420);
  put('casaRosa', 9640);
  put('paraiso', 9860);

  return { name: 'Vicoer · Acto 2', file: 'vicoer-2', zone: 'vicoer', act: 2, builder: b, deco: vicoerTileset(), stamps, objects };
}
