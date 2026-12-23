/**
 * Techos · Acto 2: más alto y más cables. Techos a distintas alturas, un loop sobre una terraza,
 * cables encadenados y, al final, El Jefe de la banda arriba de un tanque de agua. Después, Santi.
 */
import { techosTileset } from '../../src/art/tiles/techos';
import { GAME_WIDTH } from '../../src/config';
import { LevelBuilder } from '../../src/levels/LevelBuilder';
import { addLoop, addLoopSwitchers, croquetaArc, croquetaRow, enemy, onFloor, rowOnGround } from './kit';
import { Profile } from './terrain';
import { gable, zipline } from './techos1';
import type { MapDraft, StampPlacement, TmjObject } from './tmjWriter';

export const TECHOS2 = {
  width: 10000,
  height: 1024,
  pits: [
    [1600, 1780],
    [3600, 3780],
    [5000, 5200],
    [6400, 6560],
    [7600, 7780],
  ] as [number, number][],
  roofs: [700, 720, 680, 740, 700, 720],
  loop: { cx: 2600, ground: 720 },
  /** El techo del tanque: un ancho de pantalla plano. */
  arena: { x0: 8600, x1: 8600 + GAME_WIDTH, floor: 720 },
  goalX: 9600,
} as const;

export function techosAct2(): MapDraft {
  const A = TECHOS2;
  const ar = A.arena;
  const [r0, r1, r2, r3, r4, r5] = A.roofs;
  const ground = new Profile(
    [
      { x: 0, y: r0 },
      ...gable(900, r0, 200, 60),
      { x: 1600, y: r0 },
      { x: 1780, y: r1 },
      { x: 3600, y: r1 },
      { x: 3780, y: r2 },
      ...gable(4300, r2, 200, 70),
      { x: 5000, y: r2 },
      { x: 5200, y: r3 },
      ...gable(5800, r3, 220, 70),
      { x: 6400, y: r3 },
      { x: 6560, y: r4 },
      ...gable(7100, r4, 200, 60),
      { x: 7600, y: r4 },
      { x: 7780, y: r5 },
      { x: A.width, y: r5 },
    ],
    A.pits,
  );

  const b = new LevelBuilder(A.width, A.height);
  b.columns(0, A.width, ground.at);
  addLoop(b, A.loop.cx, A.loop.ground);
  const sheets: [number, number, number][] = [
    [3100, 3340, r1 - 110],
    [4600, 4840, r2 - 110],
    [6100, 6340, r3 - 110],
    [7900, 8140, r5 - 110],
  ];
  for (const [x0, x1, y] of sheets) b.rect(x0, y, x1, y + 8, 'top');

  const cables = A.pits.map(([p0, p1], i) => zipline(p0 - 180, (A.roofs[i] ?? r0) - 86, p1 + 260, (A.roofs[i + 1] ?? r5) - 40));

  const objects: TmjObject[] = [
    { type: 'inicio', x: 96, y: r0 },
    { type: 'meta', x: A.goalX, y: ar.floor },
    ...addLoopSwitchers(A.loop.cx, A.loop.ground),
    { type: 'jefe', x: ar.x0, y: ar.floor, width: ar.x1 - ar.x0, height: 32, props: { tipo: 'tanque' } },
    ...cables,
    ...A.pits.flatMap(([p0, p1], i) => croquetaRow(p0 - 100, (A.roofs[i] ?? r0) - 70, Math.floor((p1 + 220 - (p0 - 100)) / 40), 40)),
    ...rowOnGround(ground, 220, 8, 24),
    onFloor(ground, 'monitor', 460, { premio: 'croquetas' }),
    ...rowOnGround(ground, 600, 12, 36, 24),
    onFloor(ground, 'tazon', 2000),
    ...croquetaRow(2560, A.loop.ground - 20, 4),
    onFloor(ground, 'monitor', 3220, { premio: 'collar' }, r1 - 110),
    ...croquetaRow(3120, r1 - 130, 9, 24),
    onFloor(ground, 'tazon', 4000),
    ...croquetaArc(4120, 4480, r2 - 80, 60, 8),
    onFloor(ground, 'monitor', 4720, { premio: 'pantuflas' }, r2 - 110),
    ...croquetaRow(4620, r2 - 130, 9, 24),
    { type: 'pelota', x: 5400, y: r3 - 160, width: 32, height: 160 },
    ...rowOnGround(ground, 5500, 12, 40, 24),
    onFloor(ground, 'monitor', 6220, { premio: 'vida' }, r3 - 110),
    ...croquetaRow(6120, r3 - 130, 9, 24),
    onFloor(ground, 'tazon', 6800),
    ...rowOnGround(ground, 6880, 14, 40, 24),
    ...croquetaRow(7920, r5 - 130, 9, 24),
    // Antes del jefe.
    onFloor(ground, 'monitor', 8240, { premio: 'collar' }),
    onFloor(ground, 'tazon', 8400),
    { type: 'pelota', x: 8200, y: ar.floor - 160, width: 32, height: 160 },
    ...rowOnGround(ground, ar.x1 + 40, 10, 32),
    // Enemigos.
    enemy('flaco', 700, r0 - 10),
    enemy('paloma', 1300, r0 - 90),
    enemy('gordo', 2000 + 200, r1 - 10),
    enemy('chicharra', 3000, r1 - 56),
    enemy('tirador', 3220, r1 - 120),
    enemy('flaco', 3900, r2 - 10),
    enemy('gordo', 4600, r2 - 10),
    enemy('tirador', 4720, r2 - 120),
    enemy('paloma', 5400, r3 - 100),
    enemy('flaco', 5900, r3 - 10),
    enemy('chicharra', 6300, r3 - 160),
    enemy('gordo', 6900, r4 - 10),
    enemy('paloma', 7300, r4 - 90),
    enemy('tirador', 8020, r5 - 120),
    enemy('flaco', 8300, r5 - 10),
  ];

  const stamps: StampPlacement[] = [];
  const put = (stamp: string, x: number, layer: 'fondo' | 'frente' = 'fondo') => stamps.push({ stamp, x, floor: ground.floor(x + 8), layer });
  put('antena', 140);
  put('tendedero', 300);
  put('chimenea', 1300);
  put('tanquito', 1460);
  put('parabolica', 1900);
  put('maceta', 2100);
  put('turbina', 2200);
  put('ventana', 3000);
  put('antena', 3500);
  put('tanquito', 3860);
  put('veleta', 4290);
  put('claraboya', 4700);
  put('chimenea', 5300);
  put('tendedero', 6050);
  put('maceta', 6200);
  put('antena', 6620);
  put('turbina', 6700);
  put('tanquito', 7400);
  put('parabolica', 7850);
  put('ventana', 8300);
  // Alrededor del techo del tanque.
  put('antena', ar.x0 - 60);
  put('chimenea', ar.x1 + 40);
  put('tendedero', 9200);
  put('maceta', 9500);
  put('antena', 9800);

  return { name: 'Techos · Acto 2', file: 'techos-2', zone: 'techos', act: 2, builder: b, deco: techosTileset(), stamps, objects };
}
