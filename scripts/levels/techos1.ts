/**
 * Techos · Acto 1: de noche, de techo en techo. Tejados a dos aguas separados por pasillos
 * (pozos), cables tendidos para cruzar por arriba y, desde el arranque, la carrera contra El
 * Jefe de la banda hasta Santi. Sin loops ni caminos que dependan de objetos: El Jefe tiene que
 * poder correr todo el acto por abajo.
 */
import { techosTileset } from '../../src/art/tiles/techos';
import { LevelBuilder } from '../../src/levels/LevelBuilder';
import { croquetaArc, croquetaRow, enemy, onFloor, rowOnGround } from './kit';
import { Profile } from './terrain';
import type { MapDraft, StampPlacement, TmjObject } from './tmjWriter';

/** Cable para deslizarse de (x0, y0) (punta alta) a (x1, y1). */
export function zipline(x0: number, y0: number, x1: number, y1: number): TmjObject {
  return x1 > x0
    ? { type: 'cable', x: x0, y: y0, width: x1 - x0, height: y1 - y0, props: { dir: 'derecha' } }
    : { type: 'cable', x: x1, y: y0, width: x0 - x1, height: y1 - y0, props: { dir: 'izquierda' } };
}

/** Techo a dos aguas: puntos de control (sube y baja) con la cumbrera en `cx`. */
export function gable(cx: number, floor: number, half: number, rise: number): { x: number; y: number; ease?: 'smooth' }[] {
  return [
    { x: cx - half, y: floor },
    { x: cx, y: floor - rise, ease: 'smooth' },
    { x: cx + half, y: floor, ease: 'smooth' },
  ];
}

export const TECHOS1 = {
  width: 9600,
  height: 1024,
  pits: [
    [1400, 1560],
    [3000, 3180],
    [4700, 4860],
    [6400, 6580],
    [8000, 8160],
  ] as [number, number][],
  /** Piso de cada techo (entre pozos). */
  roofs: [700, 740, 700, 760, 720, 740],
  goalX: 9200,
} as const;

export function techosAct1(): MapDraft {
  const A = TECHOS1;
  const [r0, r1, r2, r3, r4, r5] = A.roofs;
  const ground = new Profile(
    [
      { x: 0, y: r0 },
      ...gable(700, r0, 200, 70),
      { x: 1400, y: r0 },
      { x: 1560, y: r1 },
      ...gable(2200, r1, 220, 60),
      { x: 3000, y: r1 },
      { x: 3180, y: r2 },
      ...gable(3700, r2, 180, 50),
      ...gable(4300, r2, 180, 60),
      { x: 4700, y: r2 },
      { x: 4860, y: r3 },
      ...gable(5600, r3, 240, 80),
      { x: 6400, y: r3 },
      { x: 6580, y: r4 },
      ...gable(7200, r4, 200, 60),
      { x: 8000, y: r4 },
      { x: 8160, y: r5 },
      { x: A.width, y: r5 },
    ],
    A.pits,
  );

  const b = new LevelBuilder(A.width, A.height);
  b.columns(0, A.width, ground.at);
  // Chapas (ruta alta) y el balcón del Tirador.
  const sheets: [number, number, number][] = [
    [2600, 2840, r1 - 110],
    [3900, 4100, r2 - 110],
    [6000, 6280, r3 - 110],
    [8400, 8640, r5 - 110],
  ];
  for (const [x0, x1, y] of sheets) b.rect(x0, y, x1, y + 8, 'top');

  // Un cable antes de cada pozo: arranca alto sobre el techo y baja pasando el pozo.
  const cables = A.pits.map(([p0, p1], i) => {
    const before = A.roofs[i] ?? r0;
    const after = A.roofs[i + 1] ?? r5;
    return zipline(p0 - 180, before - 86, p1 + 260, after - 40);
  });

  const objects: TmjObject[] = [
    { type: 'inicio', x: 96, y: r0 },
    { type: 'carrera', x: 180, y: r0 },
    { type: 'meta', x: A.goalX, y: r5 },
    ...cables,
    // Croquetas a lo largo de los cables.
    ...A.pits.flatMap(([p0, p1], i) => croquetaRow(p0 - 100, (A.roofs[i] ?? r0) - 70, Math.floor((p1 + 220 - (p0 - 100)) / 40), 40)),
    ...rowOnGround(ground, 240, 8, 24),
    onFloor(ground, 'monitor', 420, { premio: 'croquetas' }),
    ...rowOnGround(ground, 520, 12, 32, 24),
    onFloor(ground, 'tazon', 1900),
    ...rowOnGround(ground, 1960, 12, 36, 24),
    onFloor(ground, 'monitor', 2720, { premio: 'collar' }, r1 - 110),
    ...croquetaRow(2620, r1 - 130, 9, 24),
    onFloor(ground, 'monitor', 3400, { premio: 'pantuflas' }),
    ...croquetaRow(3920, r2 - 130, 8, 24),
    ...croquetaArc(3520, 3880, r2 - 60, 60, 8),
    onFloor(ground, 'tazon', 5000),
    { type: 'pelota', x: 5100, y: r3 - 160, width: 32, height: 160 },
    ...rowOnGround(ground, 5300, 14, 40, 24),
    onFloor(ground, 'monitor', 6140, { premio: 'vida' }, r3 - 110),
    ...croquetaRow(6020, r3 - 130, 10, 24),
    onFloor(ground, 'tazon', 6800),
    ...rowOnGround(ground, 6900, 14, 40, 24),
    onFloor(ground, 'monitor', 7700, { premio: 'croquetas' }),
    ...croquetaRow(8420, r5 - 130, 9, 24),
    ...rowOnGround(ground, 8700, 10, 36),
    // Enemigos.
    enemy('flaco', 1000, r0 - 10),
    enemy('paloma', 1250, r0 - 90),
    enemy('gordo', 1800, r1 - 10),
    enemy('chicharra', 2500, r1 - 56),
    enemy('tirador', 2720, r1 - 120),
    enemy('flaco', 3400, r2 - 10),
    enemy('paloma', 4000, r2 - 160),
    enemy('gordo', 4560, r2 - 10),
    enemy('flaco', 5100, r3 - 10),
    enemy('chicharra', 5950, r3 - 60),
    enemy('tirador', 6200, r3 - 120),
    enemy('gordo', 6900, r4 - 10),
    enemy('paloma', 7500, r4 - 90),
    enemy('flaco', 7800, r4 - 10),
    enemy('tirador', 8560, r5 - 120),
    enemy('chicharra', 8900, r5 - 56),
  ];

  const stamps: StampPlacement[] = [];
  const put = (stamp: string, x: number, layer: 'fondo' | 'frente' = 'fondo') => stamps.push({ stamp, x, floor: ground.floor(x + 8), layer });
  put('antena', 140);
  put('tanquito', 300);
  put('chimenea', 1100);
  put('tendedero', 1200);
  put('parabolica', 1600);
  put('turbina', 1700);
  put('maceta', 1760);
  put('veleta', 2190);
  put('claraboya', 2500);
  put('antena', 2860);
  put('tanquito', 3260);
  put('ventana', 3440);
  put('chimenea', 4000);
  put('tendedero', 4500);
  put('maceta', 4620);
  put('antena', 4900);
  put('turbina', 5100);
  put('claraboya', 5200);
  put('veleta', 5590);
  put('tanquito', 5950);
  put('parabolica', 6200);
  put('chimenea', 6620);
  put('ventana', 6700);
  put('tendedero', 7500);
  put('maceta', 7700);
  put('antena', 7900);
  put('tanquito', 8250);
  put('claraboya', 8800);
  put('turbina', 9000);
  put('maceta', 9400);
  put('antena', 9500);

  return { name: 'Techos · Acto 1', file: 'techos-1', zone: 'techos', act: 1, builder: b, deco: techosTileset(), stamps, objects };
}
