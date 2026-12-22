/**
 * Barrancas · Acto 1: arranca arriba de la barranca, en el mirador del Parque Urquiza. Una bajada
 * enorme hasta un loop, lomas para tomar vuelo, un barranco con un puente de madera que cede,
 * escalones de piedra para volver a subir, otra bajada larga con dos lomas y Santi abajo, junto
 * al río.
 */
import { barrancasTileset } from '../../src/art/tiles/barrancas';
import { LevelBuilder } from '../../src/levels/LevelBuilder';
import { addLoop, addLoopSwitchers, croquetaArc, croquetaRow, enemy, onFloor, rowOnGround } from './kit';
import { Profile } from './terrain';
import type { MapDraft, StampPlacement, TmjObject } from './tmjWriter';

export const BARRANCAS1 = {
  width: 9600,
  height: 1600,
  top: 640,
  loop: { cx: 2560, ground: 1200 },
  ravine: { x0: 4320, x1: 4544 },
  ravine2: { x0: 6464, x1: 6656 },
  goalX: 9200,
} as const;

/** Escalones de piedra (sube `height` cada `run` px) desde (x0, from) hasta to. */
export function stairs(x0: number, from: number, to: number, height = 32, run = 48): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [];
  let y = from;
  let x = x0;
  while (y - height >= to - 0.5) {
    y -= height;
    pts.push({ x: x + 1, y }, { x: x + run, y });
    x += run;
  }
  return pts;
}

export function barrancasAct1(): MapDraft {
  const A = BARRANCAS1;
  const rv = A.ravine;
  const rv2 = A.ravine2;
  const ground = new Profile(
    [
      { x: 0, y: A.top },
      { x: 900, y: A.top },
      // La gran bajada de la barranca.
      { x: 1300, y: 760, ease: 'smooth' },
      { x: 2100, y: A.loop.ground, ease: 'smooth' },
      { x: 2900, y: A.loop.ground },
      // Lomas.
      { x: 3150, y: 1120, ease: 'smooth' },
      { x: 3400, y: 1200, ease: 'smooth' },
      { x: 3650, y: 1100, ease: 'smooth' },
      { x: 3900, y: 1160, ease: 'smooth' },
      { x: rv.x0, y: 1160, ease: 'smooth' },
      { x: rv.x1, y: 1160 },
      { x: 4900, y: 1160 },
      // Escalones de piedra.
      ...stairs(4900, 1160, 920),
      { x: 5700, y: 920 },
      { x: 6100, y: 960, ease: 'smooth' },
      { x: rv2.x0, y: 960 },
      { x: rv2.x1, y: 960 },
      { x: 6900, y: 960 },
      // Segunda bajada, con dos lomas.
      { x: 7400, y: 1180, ease: 'smooth' },
      { x: 7650, y: 1100, ease: 'smooth' },
      { x: 7900, y: 1220, ease: 'smooth' },
      { x: 8150, y: 1140, ease: 'smooth' },
      { x: 8500, y: 1240, ease: 'smooth' },
      { x: A.width, y: 1240 },
    ],
    [
      [rv.x0, rv.x1],
      [rv2.x0, rv2.x1],
    ],
  );

  const b = new LevelBuilder(A.width, A.height);
  b.columns(0, A.width, ground.at);
  addLoop(b, A.loop.cx, A.loop.ground);
  // Atajo alto de tablones sobre las lomas.
  for (const [x0, x1] of [
    [3220, 3360],
    [3460, 3600],
  ] as const)
    b.rect(x0, 980, x1, 988, 'top');

  const objects: TmjObject[] = [
    { type: 'inicio', x: 96, y: A.top },
    { type: 'meta', x: A.goalX, y: ground.floor(A.goalX) },
    ...addLoopSwitchers(A.loop.cx, A.loop.ground),
    // Mirador.
    ...rowOnGround(ground, 220, 6, 24),
    onFloor(ground, 'monitor', 520, { premio: 'croquetas' }),
    { type: 'pelota', x: 700, y: A.top - 160, width: 32, height: 160 },
    // La bajada.
    ...rowOnGround(ground, 1000, 14, 64, 24),
    onFloor(ground, 'tazon', 2200),
    ...croquetaRow(2790, A.loop.ground - 20, 4),
    // Lomas y atajo alto.
    onFloor(ground, 'resorte', 2860, { dir: 'arriba', fuerza: 'amarillo' }),
    ...croquetaRow(2860, 1100, 4, 0).map((c, i) => ({ ...c, y: 1100 - i * 40 })),
    ...croquetaRow(3240, 960, 6, 24),
    ...croquetaRow(3480, 960, 6, 24),
    onFloor(ground, 'monitor', 3580, { premio: 'collar' }, 980),
    ...croquetaArc(3400, 3650, 1150, 70, 6),
    // Primer barranco: puente que cede.
    onFloor(ground, 'tazon', 4160),
    { type: 'puente', x: rv.x0, y: 1160, width: rv.x1 - rv.x0, height: 6 },
    ...croquetaRow(rv.x0 + 24, 1130, 8, 24),
    // Escalones.
    ...rowOnGround(ground, 4600, 8, 32),
    onFloor(ground, 'monitor', 5640, { premio: 'pantuflas' }),
    ...rowOnGround(ground, 5720, 6, 40),
    // Segundo barranco: otro puente (con un monitor de vida abajo de la ruta alta).
    onFloor(ground, 'tazon', 6300),
    { type: 'puente', x: rv2.x0, y: 960, width: rv2.x1 - rv2.x0, height: 6 },
    ...croquetaArc(rv2.x0 - 20, rv2.x1 + 20, 940, 80, 7),
    onFloor(ground, 'monitor', 6820, { premio: 'vida' }),
    // Bajada final.
    onFloor(ground, 'acelerador', 6860, { dir: 'derecha' }),
    ...rowOnGround(ground, 7100, 18, 64, 24),
    onFloor(ground, 'tazon', 8600),
    { type: 'pelota', x: 8700, y: 1240 - 160, width: 32, height: 160 },
    ...rowOnGround(ground, 8800, 8, 40),
    // Enemigos.
    enemy('rata', 760, A.top - 7),
    enemy('chicharra', 1180, ground.floor(1180) - 56),
    enemy('paloma', 2000, ground.floor(2000) - 88),
    enemy('aspiradora', 2820, A.loop.ground - 7),
    enemy('rata', 3420, ground.floor(3420) - 7),
    enemy('chicharra', 3900, 1100),
    enemy('rata', 4700, 1153),
    enemy('chicharra', 5400, ground.floor(5400) - 60),
    enemy('aspiradora', 5850, ground.floor(5850) - 7),
    enemy('paloma', 6250, 960 - 88),
    enemy('rata', 6780, 953),
    enemy('chicharra', 7660, 1040),
    enemy('rata', 7950, ground.floor(7950) - 7),
    enemy('mosquito', 8300, 1160),
    enemy('rata', 8900, 1233),
  ];

  const stamps: StampPlacement[] = [];
  const put = (stamp: string, x: number, layer: 'fondo' | 'frente' = 'fondo') => stamps.push({ stamp, x, floor: ground.floor(x + 8), layer });
  for (let x = 0; x < 880; x += 32) put('balaustrada', x);
  put('mirador', 280);
  put('farol', 200);
  put('farol', 600);
  put('banco', 640);
  put('arbol', 1500);
  put('palmera', 1840);
  put('arbol', 2900);
  put('helecho', 3060, 'frente');
  put('palmera', 3700);
  put('arbol', 3980);
  put('cascada', rv.x0 - 40);
  put('piedras', rv.x0 - 64, 'frente');
  put('cascada', rv.x1 + 8);
  put('palmera', 4700);
  for (let x = 5700; x < 6080; x += 32) put('balaustrada', x);
  put('farol', 5760);
  put('banco', 5880);
  put('arbol', 6120);
  put('cascada', rv2.x1 + 8);
  put('palmera', 6740);
  put('arbol', 7700);
  put('palmera', 8240);
  put('arbol', 8700);
  put('banco', 9000);
  put('farol', 9100);
  [1060, 1700, 2380, 3300, 4800, 5600, 7200, 7800, 8400, 9300].forEach((x, i) => put(['pasto', 'flores', 'pasto2', 'flores2'][i % 4] ?? 'pasto', x, 'frente'));
  put('helecho', 6000, 'frente');

  return { name: 'Barrancas · Acto 1', file: 'barrancas-1', zone: 'barrancas', act: 1, builder: b, deco: barrancasTileset(), stamps, objects };
}
