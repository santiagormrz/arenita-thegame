/**
 * Túnel · Acto 2: más rápido y más hondo. Bajada a un loop, un tubo largo con dos pozos, un
 * carril doble con pasarelas arriba, la sala de las filtraciones con cucarachas en los pilares,
 * otro loop, un tramo inundado y un tubo que sube hasta la ruta de salida. Ahí, la persecución:
 * La Aspiradora en un camión robot. Después, Santi.
 */
import { tunelTileset } from '../../src/art/tiles/tunel';
import { GAME_WIDTH } from '../../src/config';
import { LevelBuilder } from '../../src/levels/LevelBuilder';
import { addLoop, addLoopSwitchers, croquetaArc, croquetaRow, enemy, onFloor, rowOnGround, waterZone } from './kit';
import { Profile } from './terrain';
import { carLane, fillRoof, lamps, leak, TUBE_HEIGHT, TUNNEL_HEIGHT } from './tunel1';
import type { MapDraft, StampPlacement, TmjObject } from './tmjWriter';

export const TUNEL2 = {
  width: 10800,
  height: 1600,
  loop1: { cx: 2000, ground: 1000 },
  loop2: { cx: 6400, ground: 1040 },
  tube1: { x0: 2500, x1: 3500 },
  tube2: { x0: 7900, x1: 8640 },
  lane: { x0: 3700, x1: 4700, floor: 1000 },
  flood: { x0: 6900, x1: 7600, surface: 960, bed: 1100 },
  /** Arena de la persecución: un ancho de pantalla de ruta recta. */
  arena: { x0: 9400, x1: 9400 + GAME_WIDTH, floor: 800 },
  goalX: 10400,
} as const;

export function tunelAct2(): MapDraft {
  const A = TUNEL2;
  const fl = A.flood;
  const ar = A.arena;
  const ground = new Profile([
    { x: 0, y: 700 },
    { x: 400, y: 700 },
    { x: 1500, y: 1000, ease: 'smooth' },
    { x: 2500, y: 1000 },
    // Tubo largo con dos pozos.
    { x: 2800, y: 1100, ease: 'smooth' },
    { x: 3000, y: 1040, ease: 'smooth' },
    { x: 3250, y: 1120, ease: 'smooth' },
    { x: 3500, y: 1000, ease: 'smooth' },
    { x: 5900, y: 1000 },
    { x: 6100, y: 1040, ease: 'smooth' },
    { x: fl.x0, y: 1040 },
    { x: fl.x0 + 140, y: fl.bed, ease: 'smooth' },
    { x: fl.x1 - 140, y: fl.bed },
    { x: fl.x1, y: 1040, ease: 'smooth' },
    { x: A.tube2.x0, y: 1040 },
    // Tubo que sube a la ruta de salida.
    { x: A.tube2.x1, y: ar.floor, ease: 'smooth' },
    { x: A.width, y: ar.floor },
  ]);
  const floor = (x: number) => ground.at(x) ?? 0;
  const inTube = (x: number) => (x >= A.tube1.x0 && x < A.tube1.x1) || (x >= A.tube2.x0 && x < A.tube2.x1);
  const roof = (x: number): number => {
    if (inTube(x)) return floor(x) - TUBE_HEIGHT;
    if (x >= 1600 && x < 2400) return A.loop1.ground - 340;
    if (x >= 6000 && x < 6800) return A.loop2.ground - 340;
    if (x >= fl.x0 - 100 && x < fl.x1 + 100) return 1040 - TUNNEL_HEIGHT;
    if (x >= A.lane.x0 - 100 && x < A.lane.x1 + 100) return A.lane.floor - 260;
    return floor(x) - TUNNEL_HEIGHT;
  };
  const roofSmooth = (x: number): number => {
    let sum = 0;
    for (let k = -24; k <= 24; k += 8) sum += roof(x + k);
    return Math.min(roof(x), sum / 7);
  };

  const b = new LevelBuilder(A.width, A.height);
  b.columns(0, A.width, ground.at);
  fillRoof(b, 0, A.width, roofSmooth);
  addLoop(b, A.loop1.cx, A.loop1.ground);
  addLoop(b, A.loop2.cx, A.loop2.ground);
  // Pasarelas sobre el carril doble y pilares de la sala de filtraciones.
  for (const [x0, x1] of [
    [3800, 3980],
    [4100, 4280],
    [4400, 4580],
  ] as const)
    b.rect(x0, 900, x1, 908, 'top');
  for (const x of [5050, 5450]) b.rect(x, 930, x + 32, 1000);

  const stamps: StampPlacement[] = [];
  const objects: TmjObject[] = [
    { type: 'inicio', x: 96, y: 700 },
    { type: 'meta', x: A.goalX, y: ar.floor },
    ...addLoopSwitchers(A.loop1.cx, A.loop1.ground),
    ...addLoopSwitchers(A.loop2.cx, A.loop2.ground),
    carLane(A.lane.x0, A.lane.x1, A.lane.floor, -1, 0, stamps),
    carLane(A.lane.x0 + 200, A.lane.x1, A.lane.floor, 1, 110, stamps),
    { type: 'tubo', x: A.tube1.x0, y: 800, width: A.tube1.x1 - A.tube1.x0, height: 400, props: { dir: 'derecha' } },
    { type: 'tubo', x: A.tube2.x0, y: 700, width: A.tube2.x1 - A.tube2.x0, height: 400, props: { dir: 'derecha' } },
    waterZone(fl.x0 + 50, fl.surface, fl.x1 - 50, A.height),
    leak(4950, roof(4950), 1000),
    leak(5250, roof(5250), 1000, 50),
    leak(5650, roof(5650), 1000, 100),
    leak(7250, roof(7250), fl.bed, 20),
    { type: 'jefe', x: ar.x0, y: ar.floor, width: ar.x1 - ar.x0, height: 32, props: { tipo: 'camion' } },
    // Arranque y bajada.
    ...rowOnGround(ground, 200, 6, 24),
    onFloor(ground, 'monitor', 360, { premio: 'croquetas' }),
    ...rowOnGround(ground, 500, 14, 64, 24),
    onFloor(ground, 'tazon', 1560),
    { type: 'pelota', x: 1620, y: 840, width: 32, height: 160 },
    ...croquetaRow(2260, 980, 4),
    // Tubo largo.
    ...rowOnGround(ground, 2540, 15, 64, 16),
    // Carril doble y pasarelas.
    onFloor(ground, 'tazon', 3600),
    ...croquetaRow(3820, 880, 6, 28),
    ...croquetaRow(4120, 880, 6, 28),
    onFloor(ground, 'monitor', 4490, { premio: 'collar' }, 900),
    // Sala de filtraciones.
    ...rowOnGround(ground, 4820, 10, 48),
    ...croquetaArc(5030, 5110, 900, 40, 4),
    ...croquetaArc(5430, 5510, 900, 40, 4),
    onFloor(ground, 'monitor', 5800, { premio: 'pantuflas' }),
    // Segundo loop.
    onFloor(ground, 'tazon', 5860),
    ...croquetaRow(6640, 1020, 4),
    // Inundado.
    ...croquetaRow(fl.x0 + 180, fl.bed - 24, 10, 34),
    onFloor(ground, 'burbujas', fl.x0 + 340),
    onFloor(ground, 'monitor', 7760, { premio: 'vida' }),
    // Tubo que sube.
    ...rowOnGround(ground, 7940, 10, 64, 16),
    // Antes del jefe: tazón (se reaparece acá) y un collar.
    onFloor(ground, 'tazon', 9200),
    onFloor(ground, 'monitor', 9080, { premio: 'collar' }),
    { type: 'pelota', x: 8900, y: ar.floor - 160, width: 32, height: 160 },
    // Después del jefe, hasta Santi.
    ...rowOnGround(ground, ar.x1 + 40, 10, 32),
    // Enemigos.
    enemy('rata', 640, ground.floor(640) - 7),
    enemy('cucaracha', 1300, roofSmooth(1300) + 6),
    enemy('aspiradora', 2420, 993),
    enemy('cucaracha', 3560, 1000 - 6),
    enemy('rata', 4800, 993),
    enemy('cucaracha', 5040, 965),
    enemy('cucaracha', 5300, roof(5300) + 6),
    enemy('cucaracha', 5490, 965),
    enemy('aspiradora', 5900, 993),
    enemy('cucaracha', 6800, roof(6800) + 6),
    enemy('rata', 7700, 1033),
    enemy('cucaracha', 8800, roof(8800) + 6),
    enemy('aspiradora', 9000, ar.floor - 7),
  ];

  lamps(stamps, roofSmooth, floor, 64, A.width);
  const put = (stamp: string, x: number, layer: 'fondo' | 'frente' = 'fondo') => stamps.push({ stamp, x, floor: ground.floor(x + 8), layer });
  put('velocidad', 300);
  put('telefono', 1540);
  put('salida', 2420);
  put('matafuego', 3620);
  put('cono', 3660, 'frente');
  put('telefono', 4760);
  put('matafuego', 5820);
  put('salida', 6800);
  put('telefono', 7780);
  put('velocidad', 8800);
  put('matafuego', 9300);
  for (const x of [ar.x0 + 16, ar.x1 - 48]) put('cono', x, 'frente');
  put('salida', 10200);
  put('telefono', 10500);
  for (const x of [4900, 5600, 7200]) stamps.push({ stamp: 'mancha', x, floor: Math.round(roofSmooth(x + 16)) + 40, layer: 'fondo' });
  for (const x of [1680, 2280, 6080, 6680]) stamps.push({ stamp: 'ventilador', x, floor: Math.round(roof(x)) + 32, layer: 'fondo' });
  for (const x of [ar.x0 + 64, ar.x0 + 256]) stamps.push({ stamp: 'canio', x, floor: ar.floor - 140, layer: 'fondo' });

  return { name: 'Túnel · Acto 2', file: 'tunel-2', zone: 'tunel', act: 2, builder: b, deco: tunelTileset(), stamps, objects };
}
