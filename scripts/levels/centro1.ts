/**
 * Centro · Acto 1: la peatonal y las calles del centro a la tarde. Veredas con baldosas flojas
 * que salpican, sendas peatonales con semáforo (en rojo pasan autos), toldos que rebotan hasta
 * los balcones (la ruta alta), una obra con carritos de súper como plataformas, una plaza con un
 * loop y la bajada hasta Santi.
 */
import { centroTileset } from '../../src/art/tiles/centro';
import { LevelBuilder } from '../../src/levels/LevelBuilder';
import { addLoop, addLoopSwitchers, croquetaArc, croquetaRow, enemy, onFloor, rowOnGround } from './kit';
import { Profile } from './terrain';
import type { MapDraft, StampPlacement, TmjObject } from './tmjWriter';

/** Fila de baldosas flojas desde x (n baldosas de 16 px). */
export function looseTiles(x: number, floor: number, n: number): TmjObject {
  return { type: 'baldosa', x, y: floor - 4, width: n * 16, height: 4 };
}

/** Senda peatonal con semáforo de x0 a x1 (los autos vienen de `dir`). */
export function crosswalk(x0: number, x1: number, floor: number, dir: 1 | -1, offset = 0): TmjObject {
  return { type: 'semaforo', x: x0, y: floor - 24, width: x1 - x0, height: 24, props: { dir: dir > 0 ? 'derecha' : 'izquierda', desfase: offset } };
}

/** Toldo que rebota con la parte de arriba en y. */
export function awning(x: number, y: number, width = 48): TmjObject {
  return { type: 'toldo', x, y, width, height: 6 };
}

/** Carrito de súper que va y viene de x0 a x1 sobre el piso `floor`. */
export function cart(x0: number, x1: number, floor: number): TmjObject {
  return { type: 'carrito', x: x0, y: floor - 22, width: x1 - x0, height: 22 };
}

export const CENTRO1 = {
  width: 9600,
  height: 1408,
  street: 1000,
  plaza: 900,
  loop: { cx: 2900, ground: 1000 },
  pit1: { x0: 4720, x1: 4960 },
  pit2: { x0: 7600, x1: 7840 },
  goalX: 9200,
} as const;

export function centroAct1(): MapDraft {
  const A = CENTRO1;
  const s = A.street;
  const p1 = A.pit1;
  const p2 = A.pit2;
  const ground = new Profile(
    [
      { x: 0, y: s },
      { x: 1600, y: s },
      // Plaza un poco más alta, y la bajada al loop.
      { x: 1800, y: A.plaza, ease: 'smooth' },
      { x: 2200, y: A.plaza },
      { x: 2500, y: A.loop.ground, ease: 'smooth' },
      { x: 5600, y: s },
      // Bajada larga hacia el río.
      { x: 6200, y: 1080, ease: 'smooth' },
      { x: A.width, y: 1080 },
    ],
    [
      [p1.x0, p1.x1],
      [p2.x0, p2.x1],
    ],
  );

  const b = new LevelBuilder(A.width, A.height);
  b.columns(0, A.width, ground.at);
  addLoop(b, A.loop.cx, A.loop.ground);
  // Balcones (ruta alta), a los que se llega rebotando en los toldos.
  const balconies: [number, number, number][] = [
    [3500, 3700, 840],
    [3780, 4000, 820],
    [4080, 4400, 820],
    [4480, 4640, 840],
    [6700, 6900, 920],
    [6980, 7300, 900],
  ];
  for (const [x0, x1, y] of balconies) b.rect(x0, y, x1, y + 8, 'top');

  const f2 = 1080;
  const objects: TmjObject[] = [
    { type: 'inicio', x: 96, y: s },
    { type: 'meta', x: A.goalX, y: ground.floor(A.goalX) },
    ...addLoopSwitchers(A.loop.cx, A.loop.ground),
    // La peatonal.
    ...rowOnGround(ground, 220, 6, 24),
    onFloor(ground, 'monitor', 520, { premio: 'croquetas' }),
    looseTiles(700, s, 6),
    ...croquetaRow(700, s - 50, 6, 16),
    crosswalk(1000, 1180, s, 1),
    ...croquetaArc(990, 1190, s - 20, 70, 6),
    looseTiles(1320, s, 4),
    { type: 'pelota', x: 1450, y: s - 160, width: 32, height: 160 },
    // La plaza.
    onFloor(ground, 'tazon', 1900),
    ...rowOnGround(ground, 1960, 8, 28),
    onFloor(ground, 'monitor', 2160, { premio: 'collar' }),
    ...rowOnGround(ground, 2280, 8, 40, 24),
    ...croquetaRow(3150, s - 20, 4),
    // Los negocios: toldos hasta los balcones.
    crosswalk(3240, 3420, s, -1, 40),
    awning(3440, s - 44),
    ...croquetaRow(3520, 820, 7, 24),
    ...croquetaRow(3800, 800, 8, 24),
    onFloor(ground, 'monitor', 4240, { premio: 'pantuflas' }, 820),
    ...croquetaArc(4100, 4380, 800, 50, 8),
    looseTiles(3700, s, 10),
    onFloor(ground, 'monitor', 4100, { premio: 'croquetas' }),
    // La obra: zanja con un carrito.
    onFloor(ground, 'tazon', 4560),
    cart(p1.x0 - 16, p1.x1 + 16, s),
    ...croquetaArc(p1.x0, p1.x1, s - 40, 60, 6),
    looseTiles(5100, s, 5),
    crosswalk(5300, 5480, s, 1, 90),
    // Bajada.
    onFloor(ground, 'acelerador', 5640, { dir: 'derecha' }),
    ...rowOnGround(ground, 5760, 10, 48, 24),
    onFloor(ground, 'tazon', 6400),
    awning(6600, f2 - 44),
    ...croquetaRow(6720, 900, 7, 24),
    onFloor(ground, 'monitor', 7200, { premio: 'vida' }, 900),
    looseTiles(6720, f2, 8),
    crosswalk(7000, 7180, f2, -1, 20),
    // Segunda zanja.
    cart(p2.x0 - 16, p2.x1 + 16, f2),
    ...croquetaArc(p2.x0, p2.x1, f2 - 40, 60, 6),
    onFloor(ground, 'tazon', 8000),
    looseTiles(8200, f2, 6),
    { type: 'pelota', x: 8500, y: f2 - 160, width: 32, height: 160 },
    ...rowOnGround(ground, 8600, 10, 40),
    // Enemigos.
    enemy('paloma', 880, s - 90),
    enemy('bolsa', 1560, s - 10),
    enemy('rata', 2060, A.plaza - 7),
    enemy('paloma', 2400, ground.floor(2400) - 90),
    enemy('bolsa', 3200, s - 10),
    enemy('rata', 3900, s - 7),
    enemy('paloma', 4300, 760),
    enemy('bolsa', 5050, s - 10),
    enemy('rata', 5560, s - 7),
    enemy('paloma', 6200, f2 - 100),
    enemy('bolsa', 6560, f2 - 10),
    enemy('rata', 7400, f2 - 7),
    enemy('bolsa', 8100, f2 - 10),
    enemy('paloma', 8700, f2 - 90),
    enemy('rata', 8900, f2 - 7),
  ];

  const stamps: StampPlacement[] = [];
  const put = (stamp: string, x: number, layer: 'fondo' | 'frente' = 'fondo') => stamps.push({ stamp, x, floor: ground.floor(x + 8), layer });
  put('farola', 160);
  put('kiosco', 300);
  put('lapacho', 560);
  put('farola', 880);
  put('parada', 1220);
  put('banco', 1260);
  put('tacho', 1390);
  put('lapacho', 1640);
  put('farola', 1880);
  put('banco', 2000);
  put('fresno', 2100);
  put('maceta', 2240);
  put('buzon', 3180);
  put('bici', 3600);
  put('farola', 3840);
  put('tacho', 4180);
  put('maceta', 4300);
  put('valla', p1.x0 - 48, 'frente');
  put('valla', p1.x1 + 16, 'frente');
  put('lapacho', 5000);
  put('parada', 5260);
  put('farola', 5560);
  put('fresno', 5900);
  put('kiosco', 6260);
  put('bici', 6480);
  put('farola', 6900);
  put('buzon', 7320);
  put('valla', p2.x0 - 48, 'frente');
  put('valla', p2.x1 + 16, 'frente');
  put('lapacho', 8060);
  put('banco', 8400);
  put('farola', 8620);
  put('fresno', 8800);
  put('maceta', 9000);
  put('farola', 9300);
  // Carteles de negocio colgados abajo de los balcones.
  for (const [x0, , y] of balconies) stamps.push({ stamp: 'cartel', x: x0 + 8, floor: y + 40, layer: 'fondo' });

  return { name: 'Centro · Acto 1', file: 'centro-1', zone: 'centro', act: 1, builder: b, deco: centroTileset(), stamps, objects };
}
