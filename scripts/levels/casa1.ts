/**
 * Casa · Acto único (final): adentro de la casa de Santi. El hall con pantuflas para subir a los
 * estantes, la cocina con pantuflas que caminan, una loma con loop, el living con el sillón y la
 * mesa del mantel de globos, el pasillo lleno de mini aspiradoras y, al final, el living grande:
 * La Aspiradora gigante. Después, Santi abre la puerta.
 */
import { casaTileset } from '../../src/art/tiles/casa';
import { GAME_WIDTH } from '../../src/config';
import { LevelBuilder } from '../../src/levels/LevelBuilder';
import { addLoop, addLoopSwitchers, croquetaArc, croquetaRow, enemy, onFloor, rowOnGround } from './kit';
import { Profile } from './terrain';
import type { MapDraft, StampPlacement, TmjObject } from './tmjWriter';

/** Pantufla quieta (centro sobre el piso). */
export const slipper = (x: number, floor: number): TmjObject => ({ type: 'pantufla', x, y: floor });
/** Pantufla que camina de x0 a x1. */
export const walker = (x0: number, x1: number, floor: number, dir: 'derecha' | 'izquierda' = 'derecha', desfase = 0): TmjObject => ({
  type: 'pantufla',
  x: x0,
  y: floor - 32,
  width: x1 - x0,
  height: 32,
  props: { dir, desfase },
});

export const CASA1 = {
  width: 10800,
  height: 1024,
  ground: 720,
  /** Mesada de la cocina (piso más alto). */
  counter: { x0: 2000, x1: 2900, rise: 70 },
  /** Loma con loop. */
  hill: { x0: 3400, x1: 3800, top: 110, loop: 4500 },
  /** Living grande: un ancho de pantalla plano. */
  arena: { x0: 9600, x1: 9600 + GAME_WIDTH, floor: 720 },
  goalX: 10500,
} as const;

const mini = (x: number, floor: number) => enemy('aspiradora', x, floor - 7);

export function casaAct1(): MapDraft {
  const A = CASA1;
  const G = A.ground;
  const C = A.counter;
  const H = A.hill;
  const ar = A.arena;
  const K = G - C.rise;
  const ground = new Profile([
    { x: 0, y: G },
    { x: C.x0, y: G },
    { x: C.x0 + 160, y: K, ease: 'smooth' },
    { x: C.x1, y: K },
    { x: C.x1 + 160, y: G, ease: 'smooth' },
    { x: H.x0, y: G },
    { x: H.x0 + 300, y: G - H.top, ease: 'smooth' },
    { x: H.x1, y: G - H.top },
    { x: H.x1 + 240, y: G, ease: 'smooth' },
    { x: 6400, y: G },
    { x: 6560, y: G - 40, ease: 'smooth' },
    { x: 7400, y: G - 40 },
    { x: 7560, y: G, ease: 'smooth' },
    { x: A.width, y: G },
  ]);
  const P = G - 40;

  const b = new LevelBuilder(A.width, A.height);
  b.columns(0, A.width, ground.at);
  addLoop(b, H.loop, G);
  // Estantes (plataformas de madera atravesables).
  const shelves: [number, number, number][] = [
    [560, 760, G - 120],
    [860, 1100, G - 200],
    [1300, 1520, G - 140],
    [2200, 2500, K - 150],
    [2620, 2860, K - 220],
    [5100, 5420, G - 160],
    [5560, 5860, G - 240],
    [6000, 6260, G - 160],
    [6800, 7080, P - 160],
    [7300, 7560, P - 230],
    [8300, 8560, G - 160],
  ];
  for (const [x0, x1, y] of shelves) b.rect(x0, y, x1, y + 8, 'top');

  const objects: TmjObject[] = [
    { type: 'inicio', x: 96, y: G },
    { type: 'meta', x: A.goalX, y: G },
    ...addLoopSwitchers(H.loop, G),
    { type: 'jefe', x: ar.x0, y: ar.floor, width: ar.x1 - ar.x0, height: 32, props: { tipo: 'final' } },
    // Hall: pantuflas quietas como escalones hasta los estantes.
    ...rowOnGround(ground, 200, 6, 32),
    slipper(470, G),
    ...croquetaRow(580, G - 140, 7, 26),
    onFloor(ground, 'monitor', 1060, { premio: 'collar' }, G - 200),
    ...croquetaRow(880, G - 220, 6, 26),
    walker(1150, 1560, G),
    ...croquetaRow(1320, G - 160, 7, 26),
    onFloor(ground, 'monitor', 1700, { premio: 'croquetas' }),
    // Cocina: la mesada, pantuflas que caminan y cucarachas.
    onFloor(ground, 'tazon', 1900),
    walker(2180, 2640, K),
    ...croquetaRow(2220, K - 170, 10, 26),
    onFloor(ground, 'monitor', 2460, { premio: 'pantuflas' }, K - 150),
    ...croquetaRow(2640, K - 240, 8, 26),
    onFloor(ground, 'monitor', 2830, { premio: 'vida' }, K - 220),
    ...rowOnGround(ground, 3000, 8, 30),
    // Loma con loop.
    ...croquetaRow(H.x0 + 320, G - H.top - 20, 4, 30),
    ...rowOnGround(ground, H.x1 + 40, 8, 28, 16),
    ...croquetaRow(H.loop - 40, G - 20, 4),
    onFloor(ground, 'tazon', 4900),
    // Living: pantuflas que caminan a los estantes, resorte al de arriba.
    walker(5000, 5460, G),
    ...croquetaRow(5120, G - 180, 11, 26),
    onFloor(ground, 'resorte', 5500, { dir: 'arriba', fuerza: 'amarillo' }),
    ...croquetaRow(5580, G - 260, 11, 26),
    onFloor(ground, 'monitor', 5830, { premio: 'collar' }, G - 240),
    walker(5900, 6300, G, 'izquierda', 30),
    ...croquetaRow(6020, G - 180, 9, 26),
    { type: 'pelota', x: 6300, y: G - 160, width: 32, height: 160 },
    // Pasillo: escalón, más pantuflas y muchas mini aspiradoras.
    onFloor(ground, 'tazon', 6700),
    walker(6740, 7120, P),
    ...croquetaRow(6820, P - 180, 10, 26),
    onFloor(ground, 'resorte', 7240, { dir: 'arriba', fuerza: 'amarillo' }),
    ...croquetaRow(7320, P - 250, 9, 26),
    onFloor(ground, 'monitor', 7540, { premio: 'vida' }, P - 230),
    ...rowOnGround(ground, 7700, 12, 30),
    slipper(8100, G),
    walker(8200, 8640, G, 'derecha', 20),
    ...croquetaArc(8300, 8560, G - 180, 40, 8),
    // Antes del living grande.
    onFloor(ground, 'monitor', 9000, { premio: 'collar' }),
    onFloor(ground, 'monitor', 9100, { premio: 'croquetas' }),
    onFloor(ground, 'tazon', 9400),
    ...rowOnGround(ground, ar.x1 + 40, 10, 32),
    // Enemigos.
    mini(700, G),
    mini(1250, G),
    mini(1800, G),
    enemy('cucaracha', 2350, K - 8),
    enemy('cucaracha', 2700, K - 8),
    mini(3100, G),
    mini(4100, G),
    mini(5250, G),
    mini(5700, G),
    mini(6150, G),
    mini(6900, P),
    mini(7400, P),
    mini(7800, G),
    mini(7950, G),
    mini(8400, G),
    mini(8800, G),
  ];

  const stamps: StampPlacement[] = [];
  const put = (stamp: string, x: number, layer: 'fondo' | 'frente' = 'fondo') => stamps.push({ stamp, x, floor: ground.floor(x + 8), layer });
  put('puerta', 20);
  put('planta', 120);
  put('cuadro', 300);
  put('biblioteca', 900);
  put('lampara', 1200);
  put('canasto', 1620);
  put('platos', 1760);
  put('mesa', C.x0 + 240);
  put('planta', C.x0 + 480);
  put('ventana', C.x1 - 120);
  put('platos', 3100);
  put('lampara', H.x0 + 80);
  put('cuadro', H.x0 + 330);
  put('alfombra', H.loop - 48);
  put('sillon', 5200);
  put('retrato', 5700);
  put('biblioteca', 6050);
  put('alfombra', 6100);
  put('planta', 6450);
  put('cuadro', 6900);
  put('lampara', 7250);
  put('canasto', 7700);
  put('biblioteca', 8000);
  put('mesa', 8700);
  put('planta', 9300);
  // El living grande: alfombra redonda, sillón y lámparas.
  put('lampara', ar.x0 + 10);
  put('alfombra', ar.x0 + 160);
  put('lampara', ar.x1 - 40);
  put('platos', 10200);
  put('sillon', 10260, 'fondo');
  put('puerta', A.goalX - 32);
  put('planta', 10700);

  return { name: 'Casa · Acto único', file: 'casa-1', zone: 'casa', act: 1, builder: b, deco: casaTileset(), stamps, objects };
}
