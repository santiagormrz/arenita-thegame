import { Layer, type CollisionMap } from '../../physics/collision/types';
import { senseDistance } from '../../physics/collision/sensor';
import { ENEMY } from './enemyConstants';
import type { EnemyKind, EnemySpec } from './types';

/** Mitad del alto de los enemigos que andan (o esperan) apoyados en el piso. */
const GROUNDED: Partial<Readonly<Record<EnemyKind, number>>> = {
  vacuum: ENEMY.vacuum.halfHeight,
  rat: ENEMY.rat.halfHeight,
  bag: ENEMY.bag.halfHeight,
  skinny: ENEMY.stray.halfHeight,
  chubby: ENEMY.stray.halfHeight,
  thrower: ENEMY.stray.halfHeight,
  sprinkler: ENEMY.sprinkler.halfHeight,
};

/** Cuánto se busca el piso arriba y abajo del lugar marcado en el mapa. */
const SETTLE_REACH = 16;

/**
 * Apoya en el piso a los enemigos de suelo: el centro queda a `halfHeight` de la superficie
 * (la fila `y + halfHeight` es aire y la de abajo es piso), como cuando caminan. Así no
 * quedan hundidos ni flotando aunque el mapa los marque un par de píxeles corridos.
 */
export function settleEnemies(specs: readonly EnemySpec[], map: CollisionMap): EnemySpec[] {
  return specs.map((s) => {
    const hh = GROUNDED[s.kind];
    if (hh === undefined) return s;
    const under = senseDistance(map, s.x, s.y + hh, 'down', Layer.A, SETTLE_REACH, SETTLE_REACH);
    return under === null ? s : { ...s, y: Math.floor(s.y) + under };
  });
}
