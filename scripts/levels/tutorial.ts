/**
 * Primeros pasos (tutorial): un tramo corto de la Costanera con un consejo por idea, en orden:
 * correr, saltar, croquetas, robots, bolita, tazón, carga, monitor, resorte, Alaska y Santi.
 * Se termina en un par de minutos; nada castiga mucho (sin pozos ni pinches).
 */
import { costaneraTileset } from '../../src/art/tiles/costanera';
import { LevelBuilder } from '../../src/levels/LevelBuilder';
import { Profile } from './terrain';
import type { MapDraft, StampPlacement, TmjObject } from './tmjWriter';
import { croquetaArc, croquetaRow, enemy, onFloor, rowOnGround } from './kit';

export const TUTORIAL = {
  width: 3584,
  height: 768,
  floor: 512,
  /** Piso bajo, después de la bajada (para rodar). */
  low: 576,
  /** Cajón para saltar. */
  crate: { x0: 592, x1: 656, top: 476 },
  /** Cornisa arriba del resorte. */
  ledge: { x0: 2464, x1: 2656, top: 400 },
  goalX: 3360,
} as const;

/** Un consejo: mientras Arenita está entre x0 y x1 se ve su cartel. */
function tip(texto: string, x0: number, x1: number): TmjObject {
  return { type: 'consejo', x: x0, y: 0, width: x1 - x0, height: 32, props: { texto } };
}

export function tutorialAct(): MapDraft {
  const T = TUTORIAL;
  const ground = new Profile([
    { x: 0, y: T.floor },
    { x: 1296, y: T.floor },
    // Bajada larga y suave: para hacerse bolita y rodar.
    { x: 1680, y: T.low, ease: 'smooth' },
    { x: 2000, y: T.low },
    // Cuesta para subir con la carga.
    { x: 2160, y: T.floor, ease: 'smooth' },
    { x: T.width, y: T.floor },
  ]);

  const b = new LevelBuilder(T.width, T.height);
  b.columns(0, T.width, ground.at);
  b.rect(T.crate.x0, T.crate.top, T.crate.x1, T.floor);
  b.rect(T.ledge.x0, T.ledge.top, T.ledge.x1, T.ledge.top + 8, 'top');

  const objects: TmjObject[] = [
    { type: 'inicio', x: 96, y: T.floor },
    { type: 'meta', x: T.goalX, y: T.floor },
    // Consejos, en el orden en que se juega.
    tip('correr', 0, 300),
    tip('pausa', 300, 440),
    tip('saltar', 440, 760),
    tip('croquetas', 760, 1060),
    tip('enemigo', 1060, 1300),
    tip('bolita', 1300, 1720),
    tip('tazon', 1720, 1880),
    tip('carga', 1880, 2200),
    tip('monitor', 2200, 2380),
    tip('resorte', 2380, 2720),
    tip('alaska', 2720, 3000),
    tip('santi', 3000, T.goalX + 64),
    // Croquetas: arriba del cajón, una fila para juntar, la bajada y la cornisa.
    ...croquetaArc(560, 688, T.crate.top - 16, 28, 4),
    ...croquetaRow(800, T.floor - 20, 8, 28),
    ...rowOnGround(ground, 1360, 6, 56),
    ...croquetaRow(T.ledge.x0 + 24, T.ledge.top - 20, 6, 28),
    // Un robot tranquilo, en llano.
    enemy('aspiradora', 1180, T.floor - 7),
    onFloor(ground, 'tazon', 1800),
    onFloor(ground, 'monitor', 2290, { premio: 'croquetas' }),
    onFloor(ground, 'resorte', 2420),
    ...rowOnGround(ground, 3060, 5, 40),
  ];

  const stamps: StampPlacement[] = [];
  const along = (x0: number, x1: number, step: number, stamp: string, layer: 'fondo' | 'frente' = 'fondo') => {
    for (let x = x0; x < x1; x += step) stamps.push({ stamp, x, floor: ground.floor(x), layer });
  };
  along(0, 560, 32, 'baranda');
  along(64, 560, 192, 'farol');
  stamps.push({ stamp: 'banco', x: 352, floor: T.floor, layer: 'fondo' });
  along(704, 1280, 32, 'baranda');
  stamps.push({ stamp: 'farol', x: 960, floor: T.floor, layer: 'fondo' });
  stamps.push({ stamp: 'lapacho', x: 1520, floor: ground.floor(1560), layer: 'fondo' });
  stamps.push({ stamp: 'arbusto', x: 1900, floor: ground.floor(1916), layer: 'fondo' });
  along(2208, 2440, 32, 'baranda');
  along(2720, T.width, 32, 'baranda');
  along(2752, T.width, 256, 'farol');
  stamps.push({ stamp: 'banco', x: 2880, floor: T.floor, layer: 'fondo' });
  for (const x of [240, 1040, 1960, 2700, 3200]) stamps.push({ stamp: x % 3 ? 'pasto' : 'pasto2', x, floor: ground.floor(x), layer: 'frente' });

  return { name: 'Primeros pasos', file: 'tutorial', zone: 'costanera', act: 1, builder: b, deco: costaneraTileset(), stamps, objects };
}
