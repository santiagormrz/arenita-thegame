/**
 * Costanera · Acto 1 (tutorial): vereda con barandas y faroles, lomadas, un loop,
 * el río con camalotes y burbujas, resortes y rampa, plataformas sobre un pozo y Santi al final.
 */
import { costaneraTileset } from '../../src/art/tiles/costanera';
import { LevelBuilder } from '../../src/levels/LevelBuilder';
import { Profile } from './terrain';
import type { MapDraft, StampPlacement, TmjObject } from './tmjWriter';
import { addLoop, addLoopSwitchers, croquetaArc, croquetaRow, enemy, onFloor, rowOnGround, waterZone } from './kit';

export const ACT1 = {
  width: 8192,
  height: 1280,
  river: { x0: 3520, x1: 4640, surface: 1000, bed: 1168 },
  loop: { cx: 2880, ground: 896 },
  pit: { x0: 6304, x1: 6704 },
  goalX: 7800,
} as const;

export function costaneraAct1(): MapDraft {
  const A = ACT1;
  const r = A.river;
  const ground = new Profile(
    [
      { x: 0, y: 800 },
      { x: 960, y: 800 },
      { x: 1280, y: 880, ease: 'smooth' },
      { x: 1440, y: 848, ease: 'smooth' },
      { x: 1600, y: 880, ease: 'smooth' },
      { x: 1760, y: 848, ease: 'smooth' },
      { x: 1920, y: 880, ease: 'smooth' },
      { x: 2240, y: 800, ease: 'smooth' },
      { x: 2320, y: 800 },
      { x: 2640, y: A.loop.ground },
      { x: 3200, y: A.loop.ground },
      { x: 3360, y: 960, ease: 'smooth' },
      { x: r.x0, y: 960 },
      // Barranca del río y lecho.
      { x: r.x0 + 80, y: r.bed },
      { x: 4400, y: r.bed },
      // Escalones bajo el agua (se suben saltando).
      { x: 4401, y: 1120 },
      { x: 4480, y: 1120 },
      { x: 4481, y: 1072 },
      { x: 4560, y: 1072 },
      { x: 4561, y: 1024 },
      { x: 4640, y: 1024 },
      { x: 4641, y: 976 },
      { x: 4960, y: 912, ease: 'smooth' },
      { x: 5600, y: 912 },
      { x: 6704, y: 912 },
      { x: 7400, y: 960, ease: 'smooth' },
      { x: A.width, y: 960 },
    ],
    [[A.pit.x0, A.pit.x1]],
  );

  const b = new LevelBuilder(A.width, A.height);
  b.columns(0, A.width, ground.at);
  addLoop(b, A.loop.cx, A.loop.ground);
  // Ruta alta de tablones (atravesable) sobre el resorte rojo.
  for (const [x0, x1] of [
    [5040, 5200],
    [5280, 5440],
    [5500, 5620],
  ] as const)
    b.rect(x0, 704, x1, 712, 'top');

  const objects: TmjObject[] = [
    { type: 'inicio', x: 96, y: 800 },
    { type: 'meta', x: A.goalX, y: ground.floor(A.goalX) },
    ...addLoopSwitchers(A.loop.cx, A.loop.ground),
    waterZone(r.x0, r.surface, r.x1, A.height),
    // Vereda inicial.
    ...rowOnGround(ground, 200, 6, 24),
    onFloor(ground, 'monitor', 480, { premio: 'croquetas' }),
    { type: 'pelota', x: 600, y: 640, width: 32, height: 160 },
    ...croquetaArc(1040, 1220, ground.floor(1130) - 24, 50, 6),
    // Lomadas.
    ...rowOnGround(ground, 1300, 8, 40),
    onFloor(ground, 'tazon', 1600),
    ...rowOnGround(ground, 2000, 5, 40),
    // Bajada al loop.
    ...rowOnGround(ground, 2360, 8, 32),
    onFloor(ground, 'tazon', 2672),
    ...croquetaRow(3090, A.loop.ground - 20, 4),
    // Río: camalotes arriba, croquetas y burbujas abajo.
    ...[3600, 3760, 3920, 4080, 4240, 4400].map((x) => ({ type: 'camalote', x, y: r.surface, width: 48, height: 6 })),
    ...croquetaRow(3640, r.surface - 40, 4, 160),
    ...croquetaRow(3700, r.bed - 24, 10, 64),
    onFloor(ground, 'burbujas', 3800),
    onFloor(ground, 'burbujas', 4250),
    onFloor(ground, 'monitor', 4000, { premio: 'collar' }),
    // Después del río.
    onFloor(ground, 'tazon', 4976),
    { type: 'pelota', x: 5120, y: 752, width: 32, height: 160 },
    onFloor(ground, 'monitor', 5024, { premio: 'pantuflas' }),
    onFloor(ground, 'resorte', 5080, { dir: 'arriba', fuerza: 'rojo' }),
    ...croquetaRow(5080, 680, 8, 64),
    onFloor(ground, 'monitor', 5560, { premio: 'vida' }, 704),
    onFloor(ground, 'acelerador', 5680, { dir: 'derecha' }),
    { type: 'rampa', x: 5760, y: 912 - 32, width: 96, height: 32, props: { dir: 'derecha' } },
    { type: 'pinches', x: 5888, y: 912 - 16, width: 160, height: 16 },
    ...croquetaArc(5880, 6080, 860, 90, 8),
    // Pozo con plataformas.
    onFloor(ground, 'tazon', 6180),
    { type: 'plataforma', x: 6360, y: 880, width: 64, height: 8, props: { eje: 'x', amplitud: 40, periodo: 200 } },
    { type: 'plataforma', x: 6540, y: 860, width: 64, height: 8, props: { eje: 'y', amplitud: 36, periodo: 160 } },
    ...croquetaRow(6380, 820, 6, 48),
    // Bajada final y Santi.
    ...rowOnGround(ground, 6800, 10, 48),
    ...rowOnGround(ground, 7500, 5, 32),
    // Enemigos.
    enemy('aspiradora', 760, ground.floor(760) - 7),
    enemy('mosquito', 1700, 790),
    enemy('paloma', 2240, 800 - 80 - 8),
    enemy('aspiradora', 3120, A.loop.ground - 7),
    enemy('pescado', 3700, r.surface + 64),
    enemy('pescado', 4160, r.surface + 64),
    enemy('aspiradora', 5300, 912 - 7),
    enemy('mosquito', 5420, 850),
    enemy('paloma', 6176, 912 - 80 - 8),
    enemy('aspiradora', 7000, ground.floor(7000) - 7),
    enemy('aspiradora', 7350, ground.floor(7350) - 7),
  ];

  const stamps: StampPlacement[] = [];
  const along = (x0: number, x1: number, step: number, stamp: string, layer: 'fondo' | 'frente' = 'fondo') => {
    for (let x = x0; x < x1; x += step) stamps.push({ stamp, x, floor: ground.floor(x), layer });
  };
  along(0, 960, 32, 'baranda');
  along(64, 960, 192, 'farol');
  stamps.push({ stamp: 'banco', x: 320, floor: 800, layer: 'fondo' });
  stamps.push({ stamp: 'banco', x: 704, floor: 800, layer: 'fondo' });
  stamps.push({ stamp: 'lapacho', x: 1460, floor: ground.floor(1500), layer: 'fondo' });
  stamps.push({ stamp: 'farol', x: 2232, floor: 800, layer: 'fondo' });
  along(2320, 2336, 32, 'baranda');
  stamps.push({ stamp: 'lapacho', x: 3260, floor: ground.floor(3300), layer: 'fondo' });
  stamps.push({ stamp: 'lancha', x: 3960, floor: r.surface + 7, layer: 'fondo' });
  for (const x of [3456, 3488]) stamps.push({ stamp: 'piedras', x, floor: 960, layer: 'frente' });
  along(4960, 5600, 32, 'baranda');
  along(4992, 5600, 256, 'farol');
  stamps.push({ stamp: 'banco', x: 5200, floor: 912, layer: 'fondo' });
  stamps.push({ stamp: 'farol', x: 6168, floor: 912, layer: 'fondo' });
  stamps.push({ stamp: 'lapacho', x: 7040, floor: ground.floor(7080), layer: 'fondo' });
  along(7400, 8192, 32, 'baranda');
  for (const x of [1200, 1360, 1680, 3380, 4720, 6800, 7200]) stamps.push({ stamp: x % 3 ? 'pasto' : 'pasto2', x, floor: ground.floor(x), layer: 'frente' });
  stamps.push({ stamp: 'arbusto', x: 1840, floor: ground.floor(1856), layer: 'fondo' });
  stamps.push({ stamp: 'arbusto', x: 6880, floor: ground.floor(6896), layer: 'fondo' });

  return { name: 'Costanera · Acto 1', file: 'costanera-1', zone: 'costanera', act: 1, builder: b, deco: costaneraTileset(), stamps, objects };
}
