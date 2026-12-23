/**
 * Centro · Acto 2: de la avenida al bajo. Calles con más semáforos encadenados, un loop en la
 * rotonda, dos tramos de toldos con balcones arriba, una obra larga con dos carritos y, en la
 * terminal, La Aspiradora en un colectivo blindado. Después, Santi.
 */
import { centroTileset } from '../../src/art/tiles/centro';
import { GAME_WIDTH } from '../../src/config';
import { LevelBuilder } from '../../src/levels/LevelBuilder';
import { awning, cart, crosswalk, looseTiles } from './centro1';
import { addLoop, addLoopSwitchers, croquetaArc, croquetaRow, enemy, onFloor, rowOnGround } from './kit';
import { Profile } from './terrain';
import type { MapDraft, StampPlacement, TmjObject } from './tmjWriter';

export const CENTRO2 = {
  width: 10000,
  height: 1408,
  start: 880,
  street: 1000,
  loop: { cx: 2200, ground: 1000 },
  pit1: { x0: 5000, x1: 5220 },
  pit2: { x0: 5420, x1: 5640 },
  /** La terminal: un ancho de pantalla plano para el colectivo. */
  arena: { x0: 8600, x1: 8600 + GAME_WIDTH, floor: 960 },
  goalX: 9600,
} as const;

export function centroAct2(): MapDraft {
  const A = CENTRO2;
  const s = A.street;
  const ar = A.arena;
  const ground = new Profile(
    [
      { x: 0, y: A.start },
      { x: 500, y: A.start },
      { x: 1400, y: s, ease: 'smooth' },
      { x: 6400, y: s },
      // Subida suave a la terminal.
      { x: 7200, y: ar.floor, ease: 'smooth' },
      { x: A.width, y: ar.floor },
    ],
    [
      [A.pit1.x0, A.pit1.x1],
      [A.pit2.x0, A.pit2.x1],
    ],
  );

  const b = new LevelBuilder(A.width, A.height);
  b.columns(0, A.width, ground.at);
  addLoop(b, A.loop.cx, A.loop.ground);
  const balconies: [number, number, number][] = [
    [3000, 3240, 840],
    [3320, 3600, 820],
    [3680, 3900, 840],
    [6000, 6240, 840],
    [6320, 6560, 820],
  ];
  for (const [x0, x1, y] of balconies) b.rect(x0, y, x1, y + 8, 'top');
  // Entre las dos zanjas, una isla de vereda.

  const objects: TmjObject[] = [
    { type: 'inicio', x: 96, y: A.start },
    { type: 'meta', x: A.goalX, y: ar.floor },
    ...addLoopSwitchers(A.loop.cx, A.loop.ground),
    { type: 'jefe', x: ar.x0, y: ar.floor, width: ar.x1 - ar.x0, height: 32, props: { tipo: 'colectivo' } },
    // Arranque en la avenida.
    ...rowOnGround(ground, 200, 6, 24),
    onFloor(ground, 'monitor', 400, { premio: 'croquetas' }),
    ...rowOnGround(ground, 600, 12, 64, 24),
    onFloor(ground, 'tazon', 1500),
    { type: 'pelota', x: 1560, y: s - 160, width: 32, height: 160 },
    ...croquetaRow(2460, s - 20, 4),
    // Semáforos encadenados.
    crosswalk(2620, 2780, s, 1),
    looseTiles(2800, s, 4),
    crosswalk(2880, 3040, s, -1, 70),
    // Toldos y balcones.
    awning(2940, s - 44),
    ...croquetaRow(3020, 820, 9, 24),
    ...croquetaRow(3340, 800, 10, 24),
    onFloor(ground, 'monitor', 3800, { premio: 'collar' }, 840),
    looseTiles(3200, s, 12),
    crosswalk(3500, 3680, s, 1, 140),
    onFloor(ground, 'tazon', 4100),
    looseTiles(4300, s, 8),
    ...croquetaArc(4300, 4430, s - 20, 50, 5),
    // La obra larga: dos zanjas con carritos.
    onFloor(ground, 'monitor', 4700, { premio: 'pantuflas' }),
    cart(A.pit1.x0 - 16, A.pit1.x1 + 16, s),
    cart(A.pit2.x0 - 16, A.pit2.x1 + 16, s),
    ...croquetaArc(A.pit1.x0, A.pit1.x1, s - 40, 60, 5),
    ...croquetaArc(A.pit2.x0, A.pit2.x1, s - 40, 60, 5),
    onFloor(ground, 'tazon', 5800),
    // Otro tramo de toldos.
    awning(5920, s - 44),
    ...croquetaRow(6020, 820, 9, 24),
    ...croquetaRow(6340, 800, 9, 24),
    onFloor(ground, 'monitor', 6500, { premio: 'vida' }, 820),
    crosswalk(6100, 6280, s, -1, 30),
    looseTiles(6400, s, 6),
    ...rowOnGround(ground, 6700, 10, 48, 24),
    crosswalk(7400, 7580, ar.floor, 1, 60),
    looseTiles(7700, ar.floor, 6),
    // Antes del jefe.
    onFloor(ground, 'monitor', 8200, { premio: 'collar' }),
    onFloor(ground, 'tazon', 8360),
    { type: 'pelota', x: 8000, y: ar.floor - 160, width: 32, height: 160 },
    ...rowOnGround(ground, ar.x1 + 40, 10, 32),
    // Enemigos.
    enemy('bolsa', 700, A.start - 10),
    enemy('paloma', 1200, ground.floor(1200) - 90),
    enemy('rata', 1700, s - 7),
    enemy('bolsa', 2560, s - 10),
    enemy('paloma', 3100, 760),
    enemy('rata', 3300, s - 7),
    enemy('bolsa', 3960, s - 10),
    enemy('paloma', 4500, s - 90),
    enemy('rata', 4840, s - 7),
    enemy('bolsa', 5320, s - 10),
    enemy('paloma', 5900, s - 100),
    enemy('rata', 6620, s - 7),
    enemy('bolsa', 6900, s - 10),
    enemy('paloma', 7300, ground.floor(7300) - 90),
    enemy('bolsa', 7900, ar.floor - 10),
    enemy('rata', 8100, ar.floor - 7),
  ];

  const stamps: StampPlacement[] = [];
  const put = (stamp: string, x: number, layer: 'fondo' | 'frente' = 'fondo') => stamps.push({ stamp, x, floor: ground.floor(x + 8), layer });
  put('farola', 140);
  put('kiosco', 260);
  put('lapacho', 520);
  put('farola', 900);
  put('fresno', 1180);
  put('banco', 1600);
  put('farola', 1720);
  put('lapacho', 2500);
  put('parada', 2800);
  put('buzon', 3100);
  put('bici', 3420);
  put('farola', 3720);
  put('tacho', 3980);
  put('lapacho', 4180);
  put('maceta', 4480);
  put('valla', A.pit1.x0 - 48, 'frente');
  put('valla', A.pit2.x1 + 16, 'frente');
  put('farola', 5300);
  put('kiosco', 5700);
  put('bici', 6040);
  put('farola', 6380);
  put('fresno', 6640);
  put('lapacho', 7000);
  put('parada', 7620);
  put('banco', 7760);
  put('tacho', 8160);
  put('farola', 8440);
  // La terminal: paradas y faroles a los costados de la arena.
  put('parada', ar.x0 + 16);
  put('farola', ar.x0 + 200);
  put('parada', ar.x1 - 32);
  put('lapacho', ar.x1 + 120);
  put('banco', 9300);
  put('farola', 9500);
  put('maceta', 9750);
  for (const [x0, , y] of balconies) stamps.push({ stamp: 'cartel', x: x0 + 8, floor: y + 40, layer: 'fondo' });

  return { name: 'Centro · Acto 2', file: 'centro-2', zone: 'centro', act: 2, builder: b, deco: centroTileset(), stamps, objects };
}
