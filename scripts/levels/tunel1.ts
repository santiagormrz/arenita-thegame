/**
 * Túnel · Acto 1: se entra al túnel bajo el río con una bajada larga. Un carril con autos que
 * vienen de frente, un tubo que baja a toda velocidad, la sala de ventilación con un loop, un
 * tramo con filtraciones y cucarachas en el techo, otro carril, un tubo que sube, un tramo
 * inundado y la rampa de salida. Santi espera arriba.
 */
import { tunelTileset } from '../../src/art/tiles/tunel';
import { LevelBuilder } from '../../src/levels/LevelBuilder';
import { addLoop, addLoopSwitchers, croquetaArc, croquetaRow, enemy, onFloor, rowOnGround, waterZone } from './kit';
import { Profile } from './terrain';
import type { MapDraft, StampPlacement, TmjObject } from './tmjWriter';

/** Alto normal del túnel (piso a techo). */
export const TUNNEL_HEIGHT = 128;
/** Alto de un tubo (piso a techo): entra rodando, no parada. */
export const TUBE_HEIGHT = 56;

/** Rellena el techo: todo lo que está arriba de `roof` (si es null, no hay techo ahí). */
export function fillRoof(b: LevelBuilder, x0: number, x1: number, roof: (x: number) => number | null): void {
  b.fill(x0, 0, x1, b.height, (x, y) => {
    const r = roof(x);
    return r !== null && y < r;
  });
}

/** Lámparas colgadas del techo cada `step` px (donde el techo no es tubo). */
export function lamps(stamps: StampPlacement[], roof: (x: number) => number, floor: (x: number) => number, x0: number, x1: number, step = 160): void {
  for (let x = x0; x < x1; x += step) {
    const r = roof(x + 16);
    if (floor(x + 16) - r > TUBE_HEIGHT * 2) stamps.push({ stamp: 'lampara', x, floor: Math.round(r) + 16, layer: 'fondo' });
  }
}

/** Carril de autos con sus dos bocas. */
export function carLane(x0: number, x1: number, floor: number, dir: 1 | -1, offset: number, stamps: StampPlacement[]): TmjObject {
  stamps.push({ stamp: 'boca', x: x0 - 24, floor, layer: 'fondo' }, { stamp: 'boca', x: x1 - 24, floor, layer: 'fondo' });
  return { type: 'autos', x: x0, y: floor - 24, width: x1 - x0, height: 24, props: { dir: dir > 0 ? 'derecha' : 'izquierda', desfase: offset } };
}

export function leak(x: number, roof: number, floor: number, offset = 0): TmjObject {
  return { type: 'filtracion', x: x - 8, y: roof, width: 16, height: floor - roof, props: { desfase: offset } };
}

export const TUNEL1 = {
  width: 9600,
  height: 1600,
  loop: { cx: 4000, ground: 1000 },
  lane1: { x0: 1500, x1: 2200, floor: 900 },
  lane2: { x0: 5600, x1: 6400, floor: 1000 },
  tube1: { x0: 2440, x1: 3260 },
  tube2: { x0: 6640, x1: 7420 },
  flood: { x0: 7700, x1: 8300, surface: 900, bed: 980 },
  goalX: 9300,
} as const;

export function tunelAct1(): MapDraft {
  const A = TUNEL1;
  const fl = A.flood;
  const ground = new Profile([
    { x: 0, y: 600 },
    { x: 500, y: 600 },
    // Bajada de entrada.
    { x: 1300, y: 900, ease: 'smooth' },
    { x: 2400, y: 900 },
    // Tubo 1: baja y vuelve a subir un poco.
    { x: 2900, y: 1060, ease: 'smooth' },
    { x: 3300, y: 1000, ease: 'smooth' },
    { x: 5600, y: 1000 },
    { x: 6600, y: 1000 },
    // Tubo 2: sube.
    { x: 7440, y: 840, ease: 'smooth' },
    { x: fl.x0, y: 840 },
    { x: fl.x0 + 120, y: fl.bed, ease: 'smooth' },
    { x: fl.x1 - 120, y: fl.bed },
    { x: fl.x1, y: 840, ease: 'smooth' },
    { x: 8600, y: 840 },
    // Rampa de salida.
    { x: 9100, y: 640, ease: 'smooth' },
    { x: A.width, y: 640 },
  ]);
  const floor = (x: number) => ground.at(x) ?? 0;
  const inTube = (x: number) => (x >= A.tube1.x0 && x < A.tube1.x1) || (x >= A.tube2.x0 && x < A.tube2.x1);
  const room = (x: number) => x >= 3500 && x < 4500;
  const roof = (x: number): number => {
    if (inTube(x)) return floor(x) - TUBE_HEIGHT;
    if (room(x)) return A.loop.ground - 340;
    if (x >= fl.x0 - 100 && x < fl.x1 + 100) return 840 - TUNNEL_HEIGHT;
    return floor(x) - TUNNEL_HEIGHT;
  };
  // El techo baja y sube suave en las bocas de los tubos y de la sala.
  const roofSmooth = (x: number): number => {
    let sum = 0;
    for (let k = -24; k <= 24; k += 8) sum += roof(x + k);
    return Math.min(roof(x), sum / 7);
  };

  const b = new LevelBuilder(A.width, A.height);
  b.columns(0, A.width, ground.at);
  fillRoof(b, 0, A.width, roofSmooth);
  addLoop(b, A.loop.cx, A.loop.ground);
  // Pilar con cucarachas.
  b.rect(5000, 940, 5032, 1000);
  // Pasarelas sobre el primer carril.
  b.rect(1720, 820, 1860, 828, 'top');
  b.rect(5880, 920, 6040, 928, 'top');

  const stamps: StampPlacement[] = [];
  const objects: TmjObject[] = [
    { type: 'inicio', x: 96, y: 600 },
    { type: 'meta', x: A.goalX, y: 640 },
    ...addLoopSwitchers(A.loop.cx, A.loop.ground),
    carLane(A.lane1.x0, A.lane1.x1, A.lane1.floor, -1, 0, stamps),
    carLane(A.lane2.x0, A.lane2.x1, A.lane2.floor, -1, 120, stamps),
    { type: 'tubo', x: A.tube1.x0, y: 700, width: A.tube1.x1 - A.tube1.x0, height: 400, props: { dir: 'derecha' } },
    { type: 'tubo', x: A.tube2.x0, y: 700, width: A.tube2.x1 - A.tube2.x0, height: 400, props: { dir: 'derecha' } },
    waterZone(fl.x0 + 40, fl.surface, fl.x1 - 40, A.height),
    leak(4700, roof(4700), 1000),
    leak(4950, roof(4950), 1000, 60),
    leak(5250, roof(5250), 1000, 30),
    leak(8000, roof(8000), fl.bed, 40),
    // Entrada.
    ...rowOnGround(ground, 200, 6, 24),
    onFloor(ground, 'monitor', 440, { premio: 'croquetas' }),
    ...rowOnGround(ground, 640, 10, 60, 24),
    onFloor(ground, 'tazon', 1380),
    { type: 'pelota', x: 1440, y: 740, width: 32, height: 160 },
    // Carril 1.
    ...croquetaRow(1740, 800, 5, 28),
    onFloor(ground, 'monitor', 1790, { premio: 'collar' }, 820),
    ...croquetaArc(1560, 1700, 880, 50, 5),
    // Tubo 1 (las croquetas siguen el tubo).
    ...rowOnGround(ground, 2480, 12, 64, 16),
    // Sala del loop.
    onFloor(ground, 'tazon', 3560),
    onFloor(ground, 'acelerador', 3700, { dir: 'derecha' }),
    ...croquetaRow(4240, 980, 4),
    onFloor(ground, 'monitor', 4420, { premio: 'pantuflas' }),
    // Filtraciones.
    ...rowOnGround(ground, 4600, 8, 40),
    ...croquetaArc(4980, 5060, 920, 40, 4),
    onFloor(ground, 'monitor', 5480, { premio: 'vida' }),
    // Carril 2.
    ...croquetaRow(5900, 900, 6, 24),
    onFloor(ground, 'tazon', 6520),
    // Tubo 2.
    ...rowOnGround(ground, 6700, 11, 64, 16),
    // Tramo inundado.
    ...croquetaRow(fl.x0 + 160, fl.bed - 24, 10, 32),
    onFloor(ground, 'burbujas', fl.x0 + 300),
    onFloor(ground, 'monitor', 8460, { premio: 'collar' }),
    // Salida: un acelerador para encarar la rampa.
    onFloor(ground, 'acelerador', 8560, { dir: 'derecha' }),
    ...rowOnGround(ground, 8640, 10, 48),
    onFloor(ground, 'tazon', 9160),
    ...rowOnGround(ground, 9180, 4, 28),
    // Enemigos.
    enemy('rata', 760, ground.floor(760) - 7),
    enemy('aspiradora', 1200, ground.floor(1200) - 7),
    enemy('cucaracha', 2300, 900 - 6),
    enemy('cucaracha', 3420, roof(3420) + 6),
    enemy('rata', 4460, 993),
    enemy('cucaracha', 4820, roof(4820) + 6),
    enemy('cucaracha', 4990, 970),
    enemy('cucaracha', 5150, roof(5150) + 6),
    enemy('aspiradora', 5400, 993),
    enemy('rata', 6540, 993),
    enemy('cucaracha', 7560, 840 - 6),
    enemy('cucaracha', 8100, roof(8100) + 6),
    enemy('rata', 8500, 833),
    enemy('aspiradora', 9000, ground.floor(9000) - 7),
  ];

  lamps(stamps, roofSmooth, floor, 64, A.width);
  const put = (stamp: string, x: number, layer: 'fondo' | 'frente' = 'fondo') => stamps.push({ stamp, x, floor: ground.floor(x + 8), layer });
  for (const x of [0, 32, 64, 96, 128, 160]) put('baranda', 300 + x);
  put('velocidad', 600);
  put('telefono', 1360);
  put('matafuego', 2320);
  put('salida', 2340);
  put('cono', 2380, 'frente');
  put('telefono', 3480);
  put('matafuego', 4480);
  put('cono', 5560, 'frente');
  put('telefono', 6560);
  put('velocidad', 8400);
  put('matafuego', 8560);
  put('salida', 9200);
  for (const x of [4580, 5320, 8020]) stamps.push({ stamp: 'mancha', x, floor: Math.round(roofSmooth(x + 16)) + 40, layer: 'fondo' });
  // Ventiladores en la sala del loop.
  for (const x of [3600, 4300]) stamps.push({ stamp: 'ventilador', x, floor: A.loop.ground - 340 + 32, layer: 'fondo' });
  for (const x of [5680, 6200]) stamps.push({ stamp: 'canio', x, floor: 1000 - 120, layer: 'fondo' });

  return { name: 'Túnel · Acto 1', file: 'tunel-1', zone: 'tunel', act: 1, builder: b, deco: tunelTileset(), stamps, objects };
}
