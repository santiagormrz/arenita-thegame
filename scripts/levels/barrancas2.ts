/**
 * Barrancas · Acto 2: más rápido. Bajadas largas con dos loops, un puente largo que cede sobre
 * el arroyo, una subida de escalones con chicharras en los árboles y, al final, la arena del
 * jefe: una pendiente por la que La Aspiradora baja en una cortadora de pasto gigante. Arriba de
 * la pendiente, Santi.
 */
import { barrancasTileset } from '../../src/art/tiles/barrancas';
import { MOWER } from '../../src/entities/bosses/bossConstants';
import { LevelBuilder } from '../../src/levels/LevelBuilder';
import { stairs } from './barrancas1';
import { addLoop, addLoopSwitchers, croquetaArc, croquetaRow, enemy, onFloor, rowOnGround } from './kit';
import { Profile } from './terrain';
import type { MapDraft, StampPlacement, TmjObject } from './tmjWriter';

export const BARRANCAS2 = {
  width: 10240,
  height: 1600,
  top: 640,
  loop1: { cx: 2240, ground: 1120 },
  loop2: { cx: 6880, ground: 1200 },
  creek: { x0: 3840, x1: 4192 },
  /** Arena del jefe: un ancho de pantalla; llano abajo a la izquierda, pendiente, llano arriba. */
  arena: { x0: 8960, x1: 8960 + 424, floor: 1200, rise: 96 },
  goalX: 9900,
} as const;

export function barrancasAct2(): MapDraft {
  const A = BARRANCAS2;
  const ar = A.arena;
  const ck = A.creek;
  const arenaTop = ar.floor - ar.rise;
  const ground = new Profile(
    [
      { x: 0, y: A.top },
      { x: 600, y: A.top },
      { x: 1600, y: A.loop1.ground, ease: 'smooth' },
      { x: 2600, y: A.loop1.ground },
      { x: 2900, y: 1040, ease: 'smooth' },
      { x: 3300, y: 1080, ease: 'smooth' },
      { x: ck.x0, y: 1080, ease: 'smooth' },
      { x: ck.x1, y: 1080 },
      { x: 4500, y: 1080 },
      // Escalones con árboles.
      ...stairs(4500, 1080, 840, 40, 64),
      { x: 5600, y: 840 },
      // Gran bajada al segundo loop.
      { x: 6400, y: A.loop2.ground, ease: 'smooth' },
      { x: 7300, y: A.loop2.ground },
      { x: 7600, y: 1120, ease: 'smooth' },
      { x: 7900, y: 1200, ease: 'smooth' },
      // Llegada a la arena.
      { x: ar.x0 + MOWER.flatBottom, y: ar.floor },
      { x: ar.x1 - MOWER.flatTop, y: arenaTop },
      { x: A.width, y: arenaTop },
    ],
    [[ck.x0, ck.x1]],
  );

  const b = new LevelBuilder(A.width, A.height);
  b.columns(0, A.width, ground.at);
  addLoop(b, A.loop1.cx, A.loop1.ground);
  addLoop(b, A.loop2.cx, A.loop2.ground);

  const objects: TmjObject[] = [
    { type: 'inicio', x: 96, y: A.top },
    { type: 'meta', x: A.goalX, y: arenaTop },
    ...addLoopSwitchers(A.loop1.cx, A.loop1.ground),
    ...addLoopSwitchers(A.loop2.cx, A.loop2.ground),
    {
      type: 'jefe',
      x: ar.x0,
      y: arenaTop,
      width: ar.x1 - ar.x0,
      height: ar.rise,
      props: { tipo: 'cortadora' },
    },
    // Arranque y primera bajada.
    ...rowOnGround(ground, 200, 6, 24),
    onFloor(ground, 'monitor', 480, { premio: 'croquetas' }),
    ...rowOnGround(ground, 700, 12, 72, 24),
    onFloor(ground, 'tazon', 1700),
    { type: 'pelota', x: 1780, y: A.loop1.ground - 160, width: 32, height: 160 },
    ...croquetaRow(2460, A.loop1.ground - 20, 4),
    // Lomas y el arroyo con el puente largo.
    ...croquetaArc(2800, 3200, 1000, 60, 8),
    onFloor(ground, 'tazon', 3600),
    { type: 'puente', x: ck.x0, y: 1080, width: ck.x1 - ck.x0, height: 6 },
    ...croquetaRow(ck.x0 + 16, 1050, 11, 32),
    onFloor(ground, 'monitor', 4400, { premio: 'collar' }),
    // Escalones.
    ...rowOnGround(ground, 4520, 10, 64, 28),
    onFloor(ground, 'tazon', 5500),
    onFloor(ground, 'monitor', 5440, { premio: 'vida' }),
    // Gran bajada y segundo loop.
    onFloor(ground, 'acelerador', 5580, { dir: 'derecha' }),
    ...rowOnGround(ground, 5700, 10, 64, 24),
    ...croquetaRow(7140, A.loop2.ground - 20, 4),
    onFloor(ground, 'monitor', 7260, { premio: 'pantuflas' }),
    { type: 'pelota', x: 7900, y: 1200 - 160, width: 32, height: 160 },
    ...rowOnGround(ground, 7950, 10, 48),
    // Antes del jefe: tazón (se reaparece acá) y un collar de regalo.
    onFloor(ground, 'tazon', 8760),
    onFloor(ground, 'monitor', 8640, { premio: 'collar' }),
    // Después del jefe, unas croquetas hasta Santi.
    ...rowOnGround(ground, ar.x1 + 40, 10, 32),
    // Enemigos.
    enemy('rata', 420, A.top - 7),
    enemy('chicharra', 1000, ground.floor(1000) - 60),
    enemy('paloma', 1500, ground.floor(1500) - 88),
    enemy('rata', 2650, ground.floor(2650) - 7),
    enemy('mosquito', 3100, 980),
    enemy('rata', 3500, 1073),
    enemy('chicharra', 4300, 1020),
    enemy('chicharra', 4800, ground.floor(4800) - 64),
    enemy('chicharra', 5200, ground.floor(5200) - 64),
    enemy('aspiradora', 5520, 833),
    enemy('paloma', 6200, ground.floor(6200) - 88),
    enemy('rata', 7200, A.loop2.ground - 7),
    enemy('chicharra', 7650, 1060),
    enemy('rata', 8200, ground.floor(8200) - 7),
    enemy('aspiradora', 8500, ground.floor(8500) - 7),
  ];

  const stamps: StampPlacement[] = [];
  const put = (stamp: string, x: number, layer: 'fondo' | 'frente' = 'fondo') => stamps.push({ stamp, x, floor: ground.floor(x + 8), layer });
  for (let x = 0; x < 560; x += 32) put('balaustrada', x);
  put('farol', 120);
  put('banco', 260);
  put('palmera', 900);
  put('arbol', 1240);
  put('arbol', 2620);
  put('palmera', 3000);
  put('cascada', ck.x0 - 40);
  put('cascada', ck.x1 + 8);
  put('piedras', ck.x1 + 48, 'frente');
  put('arbol', 4240);
  put('arbol', 4720);
  put('arbol', 5120);
  put('mirador', 5620);
  put('farol', 5540);
  put('palmera', 6300);
  put('arbol', 7340);
  put('palmera', 7700);
  put('arbol', 8300);
  put('farol', ar.x0 + 16);
  put('farol', ar.x1 - 24);
  for (let x = ar.x1 + 64; x < A.width; x += 32) put('balaustrada', x);
  put('banco', 9700);
  [1100, 1900, 2700, 3400, 4450, 6500, 7400, 8100, 8700].forEach((x, i) => put(['pasto', 'flores', 'pasto2', 'flores2'][i % 4] ?? 'pasto', x, 'frente'));
  put('helecho', 8400, 'frente');

  return { name: 'Barrancas · Acto 2', file: 'barrancas-2', zone: 'barrancas', act: 2, builder: b, deco: barrancasTileset(), stamps, objects };
}
