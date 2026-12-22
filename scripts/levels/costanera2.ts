/**
 * Costanera · Acto 2: más río. Una hondonada para tomar velocidad, un río ancho con camalotes,
 * un loop, y un muelle de hormigón con dos caminos: por arriba (pinches y palomas) o nadando
 * por debajo (croquetas y burbujas). Al final, la arena del jefe: La Aspiradora en lancha con
 * arpón, en un canal entre dos muelles. Después, Santi.
 */
import { costaneraTileset } from '../../src/art/tiles/costanera';
import { LevelBuilder } from '../../src/levels/LevelBuilder';
import { addLoop, addLoopSwitchers, croquetaArc, croquetaRow, enemy, onFloor, rowOnGround, waterZone } from './kit';
import { Profile } from './terrain';
import type { MapDraft, StampPlacement, TmjObject } from './tmjWriter';

export const ACT2 = {
  width: 11264,
  height: 1440,
  river1: { x0: 2560, x1: 4560, surface: 1000, bed: 1200 },
  river2: { x0: 6400, x1: 7824, surface: 1000, bed: 1280 },
  pier: { x0: 6720, x1: 7280, top: 960, bottom: 1120 },
  loop: { cx: 5760, ground: 880 },
  /** Arena del jefe: un ancho de pantalla; muelles a los costados y canal en el medio. */
  arena: { x0: 9856, x1: 9856 + 424, floor: 960, surface: 976, bed: 1000, pier: 104 },
  goalX: 10760,
} as const;

export function costaneraAct2(): MapDraft {
  const A = ACT2;
  const r1 = A.river1;
  const r2 = A.river2;
  const steps = (x0: number, from: number, to: number, height = 48, run = 64) => {
    const pts: { x: number; y: number }[] = [];
    let y = from;
    let x = x0;
    while (y - height >= to - 0.5) {
      y -= height;
      pts.push({ x: x + 1, y }, { x: x + run, y });
      x += run;
    }
    return pts;
  };
  const ground = new Profile([
    { x: 0, y: 800 },
    { x: 800, y: 800 },
    { x: 1200, y: 900, ease: 'smooth' },
    { x: 1500, y: 900 },
    // Hondonada.
    { x: 1800, y: 1080, ease: 'smooth' },
    { x: 2100, y: 900, ease: 'smooth' },
    { x: 2480, y: 900 },
    { x: r1.x0, y: 960, ease: 'smooth' },
    { x: r1.x0 + 80, y: r1.bed },
    { x: 4300, y: r1.bed },
    ...steps(4300, r1.bed, 960),
    { x: 4960, y: 880, ease: 'smooth' },
    { x: 6000, y: 880 },
    { x: 6320, y: 960, ease: 'smooth' },
    { x: r2.x0, y: 960 },
    { x: r2.x0 + 80, y: r2.bed },
    { x: 7500, y: r2.bed },
    ...steps(7500, r2.bed, 960),
    { x: 8240, y: 900, ease: 'smooth' },
    { x: 9000, y: 900 },
    { x: 9600, y: 960, ease: 'smooth' },
    // Canal de la arena, con paredes verticales.
    { x: A.arena.x0 + A.arena.pier, y: 960 },
    { x: A.arena.x0 + A.arena.pier + 1, y: A.arena.bed },
    { x: A.arena.x1 - A.arena.pier - 1, y: A.arena.bed },
    { x: A.arena.x1 - A.arena.pier, y: 960 },
    { x: A.width, y: 960 },
  ]);

  const b = new LevelBuilder(A.width, A.height);
  b.columns(0, A.width, ground.at);
  addLoop(b, A.loop.cx, A.loop.ground);
  b.rect(A.pier.x0, A.pier.top, A.pier.x1, A.pier.bottom);
  for (const [x0, x1] of [
    [5040, 5200],
    [5260, 5400],
  ] as const)
    b.rect(x0, 720, x1, 728, 'top');

  const pierFloor = A.pier.top;
  const objects: TmjObject[] = [
    { type: 'inicio', x: 96, y: 800 },
    { type: 'meta', x: A.goalX, y: ground.floor(A.goalX) },
    waterZone(r1.x0, r1.surface, r1.x1, A.height),
    waterZone(r2.x0, r2.surface, r2.x1, A.height),
    waterZone(A.arena.x0 + A.arena.pier, A.arena.surface, A.arena.x1 - A.arena.pier, A.height),
    {
      type: 'jefe',
      x: A.arena.x0,
      y: A.arena.floor,
      width: A.arena.x1 - A.arena.x0,
      height: A.arena.bed - A.arena.floor,
      props: { tipo: 'lancha', superficie: A.arena.surface },
    },
    ...addLoopSwitchers(A.loop.cx, A.loop.ground),
    // Arranque y hondonada.
    ...rowOnGround(ground, 240, 6, 24),
    onFloor(ground, 'monitor', 560, { premio: 'croquetas' }),
    onFloor(ground, 'acelerador', 1320, { dir: 'derecha' }),
    ...rowOnGround(ground, 1560, 12, 40),
    onFloor(ground, 'tazon', 2240),
    { type: 'pelota', x: 2320, y: 740, width: 32, height: 160 },
    // Río ancho.
    ...[2680, 2840, 3000, 3200, 3360, 3600, 3760, 3920, 4120, 4280].map((x) => ({ type: 'camalote', x, y: r1.surface, width: 48, height: 6 })),
    ...croquetaRow(2720, r1.surface - 40, 10, 160),
    ...croquetaRow(2800, r1.bed - 24, 16, 80),
    onFloor(ground, 'burbujas', 3100),
    onFloor(ground, 'burbujas', 3700),
    onFloor(ground, 'burbujas', 4150),
    onFloor(ground, 'monitor', 3480, { premio: 'vida' }),
    // Después del río: ruta alta y loop.
    onFloor(ground, 'tazon', 4976),
    onFloor(ground, 'resorte', 5020, { dir: 'arriba', fuerza: 'amarillo' }),
    ...croquetaRow(5060, 696, 12, 28),
    onFloor(ground, 'monitor', 5180, { premio: 'collar' }, 720),
    ...rowOnGround(ground, 5420, 4, 32),
    ...croquetaRow(5980, 860, 4),
    // Muelle: arriba pinches y palomas, abajo se nada.
    onFloor(ground, 'tazon', 6340),
    ...[6480, 6600].map((x) => ({ type: 'camalote', x, y: r2.surface, width: 48, height: 6 })),
    { type: 'pinches', x: 6880, y: pierFloor - 16, width: 64, height: 16 },
    { type: 'pinches', x: 7088, y: pierFloor - 16, width: 64, height: 16 },
    ...croquetaArc(6860, 6960, pierFloor - 30, 60, 5),
    ...croquetaArc(7068, 7168, pierFloor - 30, 60, 5),
    ...croquetaRow(6760, r2.bed - 24, 16, 32),
    onFloor(ground, 'burbujas', 6600),
    onFloor(ground, 'burbujas', 7000),
    onFloor(ground, 'monitor', 7200, { premio: 'invencible' }),
    // Recta final.
    onFloor(ground, 'tazon', 8280),
    { type: 'pelota', x: 8360, y: 740, width: 32, height: 160 },
    onFloor(ground, 'acelerador', 8480, { dir: 'derecha' }),
    { type: 'rampa', x: 8600, y: 900 - 32, width: 96, height: 32, props: { dir: 'derecha' } },
    { type: 'pinches', x: 8720, y: 900 - 16, width: 128, height: 16 },
    ...croquetaArc(8720, 8920, 840, 100, 8),
    onFloor(ground, 'monitor', 8960, { premio: 'croquetas' }),
    ...rowOnGround(ground, 9100, 12, 48),
    // Antes del jefe: tazón (se reaparece acá) y un collar de regalo.
    onFloor(ground, 'tazon', 9680),
    onFloor(ground, 'monitor', 9560, { premio: 'collar' }),
    // Después del jefe, unas croquetas hasta Santi.
    ...rowOnGround(ground, A.arena.x1 + 40, 10, 32),
    // Enemigos.
    enemy('aspiradora', 700, 793),
    enemy('mosquito', 1100, 830),
    enemy('aspiradora', 2380, 893),
    enemy('pescado', 2920, r1.surface + 64),
    enemy('pescado', 3290, r1.surface + 64),
    enemy('pescado', 3840, r1.surface + 64),
    enemy('mosquito', 3500, 940),
    enemy('aspiradora', 5300, 873),
    enemy('paloma', 5456, 880 - 80 - 8),
    enemy('mosquito', 6060, 820),
    enemy('paloma', 6800, pierFloor - 8),
    enemy('paloma', 7230, pierFloor - 8),
    enemy('pescado', 6560, r2.surface + 64),
    enemy('mosquito', 8300, 840),
    enemy('aspiradora', 9200, 893),
    enemy('aspiradora', 9450, ground.floor(9450) - 7),
    enemy('paloma', 9520, ground.floor(9520) - 80 - 8),
  ];

  const stamps: StampPlacement[] = [];
  const along = (x0: number, x1: number, step: number, stamp: string, layer: 'fondo' | 'frente' = 'fondo') => {
    for (let x = x0; x < x1; x += step) stamps.push({ stamp, x, floor: ground.floor(x), layer });
  };
  along(0, 800, 32, 'baranda');
  along(64, 800, 192, 'farol');
  stamps.push({ stamp: 'banco', x: 384, floor: 800, layer: 'fondo' });
  stamps.push({ stamp: 'lapacho', x: 1480, floor: 900, layer: 'fondo' });
  stamps.push({ stamp: 'lapacho', x: 2140, floor: 900, layer: 'fondo' });
  stamps.push({ stamp: 'lancha', x: 3500, floor: r1.surface + 7, layer: 'fondo' });
  along(4960, 5440, 32, 'baranda');
  along(4992, 5400, 256, 'farol');
  stamps.push({ stamp: 'farol', x: 5448, floor: 880, layer: 'fondo' });
  for (const x of [6720, 6912, 7104, 7264]) stamps.push({ stamp: 'muelle', x, floor: pierFloor + 48, layer: 'frente' });
  stamps.push({ stamp: 'lancha', x: 7380, floor: r2.surface + 7, layer: 'fondo' });
  along(8240, 9000, 32, 'baranda');
  along(8304, 9000, 256, 'farol');
  stamps.push({ stamp: 'lapacho', x: 9200, floor: ground.floor(9240), layer: 'fondo' });
  along(9600, A.arena.x0 + A.arena.pier - 16, 32, 'baranda');
  stamps.push({ stamp: 'farol', x: A.arena.x0 + 16, floor: 960, layer: 'fondo' });
  stamps.push({ stamp: 'farol', x: A.arena.x1 - 16, floor: 960, layer: 'fondo' });
  along(A.arena.x1 - A.arena.pier + 16, A.width, 32, 'baranda');
  along(A.arena.x1 + 128, A.width, 256, 'farol');
  for (const x of [1000, 1260, 2500, 4560, 6100, 8040, 9640]) stamps.push({ stamp: x % 3 ? 'pasto' : 'pasto2', x, floor: ground.floor(x), layer: 'frente' });
  stamps.push({ stamp: 'piedras', x: 2496, floor: ground.floor(2512), layer: 'frente' });
  stamps.push({ stamp: 'piedras', x: 6336, floor: 960, layer: 'frente' });

  return { name: 'Costanera · Acto 2', file: 'costanera-2', zone: 'costanera', act: 2, builder: b, deco: costaneraTileset(), stamps, objects };
}
