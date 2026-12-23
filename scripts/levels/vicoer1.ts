/**
 * Vicoer · Acto 1: las calles del barrio. Veredas de pasto frente a casas de cooperativa, perros
 * tras la reja, mangueras y aspersores en los jardines, una plaza con hamacas, subibajas y
 * arenero, y el tobogán-loop: una loma con el tobogán arriba que baja derecho a un loop. Los
 * juegos llevan a caminos de arriba con premios; abajo siempre se puede seguir.
 */
import { vicoerTileset } from '../../src/art/tiles/vicoer';
import { LevelBuilder } from '../../src/levels/LevelBuilder';
import { addLoop, addLoopSwitchers, croquetaArc, croquetaRow, enemy, onFloor, rowOnGround } from './kit';
import { Profile, type ControlPoint } from './terrain';
import type { MapDraft, StampPlacement, TmjObject } from './tmjWriter';

/** Manguera con chorro de `h` px. */
export const hose = (x: number, floor: number, h = 110, desfase = 0): TmjObject => ({ type: 'manguera', x: x - 8, y: floor - h, width: 16, height: h, props: { desfase } });
/** Perro tras la reja de x0 a x1. */
export const dog = (x0: number, x1: number, floor: number): TmjObject => ({ type: 'perro', x: x0, y: floor - 32, width: x1 - x0, height: 32 });
export const sandpit = (x0: number, x1: number, floor: number): TmjObject => ({ type: 'arenero', x: x0, y: floor - 8, width: x1 - x0, height: 8 });
export const swing = (x: number, floor: number): TmjObject => ({ type: 'hamaca', x, y: floor });
export const seesaw = (x: number, floor: number, abajo: 'izquierda' | 'derecha' = 'izquierda'): TmjObject => ({ type: 'subibaja', x, y: floor, props: { abajo } });
/** Aspersor: centro sobre el piso. */
export const sprinkler = (x: number, floor: number): TmjObject => enemy('aspersor', x, floor - 8);

/**
 * Tobogán-loop: sube a una loma (`top` px sobre el piso) en x0, meseta hasta x1 (ahí va el tobogán),
 * baja derecho y en `loopCx` hay un loop sobre el piso.
 */
/** Largo de la subida de la loma (suave, se sube aunque se llegue despacio). */
export const SLIDE_CLIMB = 380;

export function slideHill(x0: number, x1: number, ground: number, top: number): ControlPoint[] {
  return [
    { x: x0, y: ground },
    { x: x0 + SLIDE_CLIMB, y: ground - top, ease: 'smooth' },
    { x: x1, y: ground - top },
    { x: x1 + 260, y: ground, ease: 'smooth' },
  ];
}

export const VICOER1 = {
  width: 9600,
  height: 1024,
  ground: 720,
  pits: [
    [5300, 5440],
    [8100, 8260],
  ] as [number, number][],
  hill: { x0: 3500, x1: 4080, top: 140 },
  loop: { cx: 4600 },
  goalX: 9300,
} as const;

export function vicoerAct1(): MapDraft {
  const A = VICOER1;
  const G = A.ground;
  const H = A.hill;
  const ground = new Profile(
    [
      { x: 0, y: G },
      { x: 1300, y: G },
      { x: 1500, y: G - 40, ease: 'smooth' },
      { x: 1900, y: G - 40 },
      { x: 2100, y: G, ease: 'smooth' },
      ...slideHill(H.x0, H.x1, G, H.top),
      { x: 6200, y: G },
      { x: 6400, y: G + 40, ease: 'smooth' },
      { x: 7300, y: G + 40 },
      { x: 7500, y: G, ease: 'smooth' },
      { x: A.width, y: G },
    ],
    A.pits,
  );

  const b = new LevelBuilder(A.width, A.height);
  b.columns(0, A.width, ground.at);
  addLoop(b, A.loop.cx, G);
  // Caminos de arriba (se llega con mangueras, hamacas y subibajas): plataformas atravesables.
  const ledges: [number, number, number][] = [
    [1060, 1300, G - 150],
    [2900, 3260, G - 200],
    [5560, 5800, G - 150],
    [6800, 7160, G + 40 - 210],
    [8600, 8840, G - 150],
  ];
  for (const [x0, x1, y] of ledges) b.rect(x0, y, x1, y + 8, 'top');

  const P2 = G + 40;
  const objects: TmjObject[] = [
    { type: 'inicio', x: 96, y: G },
    { type: 'meta', x: A.goalX, y: G },
    ...addLoopSwitchers(A.loop.cx, G),
    // Primera cuadra: un perro tras la reja y la manguera que sube al primer camino de arriba.
    dog(560, 720, G),
    hose(1000, G, 150),
    ...croquetaRow(1080, G - 170, 9, 24),
    onFloor(ground, 'monitor', 1200, { premio: 'croquetas' }, G - 150),
    ...rowOnGround(ground, 200, 8, 32),
    onFloor(ground, 'monitor', 380, { premio: 'collar' }),
    ...rowOnGround(ground, 1500, 10, 40),
    onFloor(ground, 'tazon', 2200),
    // La plaza: arenero, hamacas y subibaja hacia el camino de arriba.
    sandpit(2300, 2520, G),
    swing(2700, G),
    swing(2800, G),
    seesaw(3360, G),
    ...croquetaArc(2560, 2900, G - 40, 120, 7),
    ...croquetaRow(2920, G - 220, 14, 24),
    onFloor(ground, 'monitor', 3200, { premio: 'pantuflas' }, G - 200),
    // El tobogán-loop.
    ...croquetaRow(H.x0 + SLIDE_CLIMB + 20, G - H.top - 20, 6, 30),
    ...rowOnGround(ground, H.x1 + 40, 8, 28, 16),
    ...croquetaRow(A.loop.cx - 40, G - 20, 4),
    onFloor(ground, 'tazon', 5000),
    // Segunda cuadra: perros, mangueras y aspersores.
    dog(4900, 5100, G),
    hose(5500, G, 150, 50),
    ...croquetaRow(5580, G - 170, 9, 24),
    onFloor(ground, 'monitor', 5700, { premio: 'vida' }, G - 150),
    dog(5900, 6100, G),
    ...rowOnGround(ground, 5900, 10, 30),
    // Plaza de abajo.
    sandpit(6500, 6700, P2),
    seesaw(6760, P2, 'derecha'),
    swing(7240, P2),
    ...croquetaRow(6820, P2 - 230, 14, 24),
    onFloor(ground, 'monitor', 7100, { premio: 'collar' }, P2 - 210),
    { type: 'pelota', x: 7400, y: P2 - 160, width: 32, height: 160 },
    onFloor(ground, 'tazon', 7600),
    // Última cuadra.
    dog(7700, 7900, G),
    hose(8500, G, 150, 30),
    ...croquetaRow(8620, G - 170, 9, 24),
    onFloor(ground, 'monitor', 8760, { premio: 'croquetas' }, G - 150),
    ...rowOnGround(ground, 8900, 10, 32),
    // Enemigos.
    sprinkler(820, G),
    enemy('bolsa', 1700, G - 40 - 9),
    enemy('flaco', 2050, G - 9),
    sprinkler(2600, G),
    enemy('gordo', 3100, G - 9),
    enemy('tirador', 3100, G - 200 - 10),
    sprinkler(5220, G),
    enemy('bolsa', 5150, G - 9),
    sprinkler(5650, G),
    enemy('flaco', 6000, G - 9),
    sprinkler(6900, P2),
    enemy('gordo', 7000, P2 - 9),
    enemy('bolsa', 7800, G - 9),
    sprinkler(8400, G),
    enemy('tirador', 8720, G - 150 - 10),
    enemy('flaco', 9000, G - 9),
  ];

  const stamps: StampPlacement[] = [];
  const put = (stamp: string, x: number, layer: 'fondo' | 'frente' = 'fondo') => stamps.push({ stamp, x, floor: ground.floor(x + 8), layer });
  put('casa', 120);
  put('farol', 230);
  put('casaRosa', 520);
  put('cantero', 760);
  put('paraiso', 860);
  put('casa', 1000);
  put('cucha', 1120);
  put('reja', 1380);
  put('cantero', 1430);
  put('casaRosa', 1560);
  put('paraiso', 1980);
  put('farol', 2250);
  put('banco', 2560);
  put('trepador', 3000);
  put('paraiso', 3240);
  put('tobogan', H.x1 - 80);
  put('farol', H.x0 + 240);
  put('paraiso', A.loop.cx + 300);
  put('casa', 4860);
  put('cantero', 5480);
  put('casaRosa', 5600);
  put('casa', 5880);
  put('banco', 6440);
  put('trepador', 7000);
  put('paraiso', 7340);
  put('casaRosa', 7660);
  put('farol', 8000);
  put('casa', 8460);
  put('reja', 8300);
  put('cantero', 8840);
  put('casaRosa', 8980);
  put('paraiso', 9200);
  put('casa', 9380);

  return { name: 'Vicoer · Acto 1', file: 'vicoer-1', zone: 'vicoer', act: 1, builder: b, deco: vicoerTileset(), stamps, objects };
}
