import { ENEMY } from './enemyConstants';

/** Puntos del enemigo número `index` (0 = el primero) del combo encadenado sin tocar el piso. */
export function chainPoints(index: number): number {
  const table = ENEMY.chainPoints;
  return table[Math.min(index, table.length - 1)] ?? 0;
}
