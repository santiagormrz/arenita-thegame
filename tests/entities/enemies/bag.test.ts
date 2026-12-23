import { describe, expect, it } from 'vitest';
import { ENEMY } from '../../../src/entities/enemies/enemyConstants';
import { TrashBag } from '../../../src/entities/enemies/TrashBag';
import type { EnemyContext } from '../../../src/entities/enemies/types';
import { LevelBuilder } from '../../../src/levels/LevelBuilder';

const FLOOR = 400;
/** Centro de la bolsa apoyada (los sensores la dejan 1 px arriba del piso). */
const REST = FLOOR - ENEMY.bag.halfHeight - 1;
// Piso con un pozo de 500 a 600.
const map = new LevelBuilder(2048, 512).rect(0, FLOOR, 500, 512).rect(600, FLOOR, 2048, 512).build();
const at = (x: number): EnemyContext => ({ map, target: { x, y: FLOOR - 14 } });

describe('bolsa de basura', () => {
  it('quieta si Arenita está lejos', () => {
    const b = new TrashBag({ kind: 'bag', x: 300, y: REST });
    for (let i = 0; i < 100; i++) b.step(at(1500));
    expect(b.state).toBe('idle');
    expect(b.x).toBe(300);
  });

  it('se achata (aviso), salta hacia Arenita, cae al piso y descansa', () => {
    const b = new TrashBag({ kind: 'bag', x: 300, y: REST });
    b.step(at(400));
    expect(b.state).toBe('crouch');
    for (let i = 0; i < ENEMY.bag.crouch; i++) b.step(at(400));
    expect(b.state).toBe('hop');
    let top = b.y;
    for (let i = 0; i < 80 && b.state === 'hop'; i++) {
      b.step(at(400));
      top = Math.min(top, b.y);
    }
    expect(b.state).toBe('rest');
    expect(b.x).toBeGreaterThan(330);
    expect(b.y).toBe(REST);
    expect(top).toBeLessThan(REST - 30);
  });

  it('no salta a un pozo: salta en el lugar', () => {
    const b = new TrashBag({ kind: 'bag', x: 470, y: REST });
    let hopped = false;
    for (let i = 0; i < 300 && !(hopped && b.state === 'rest'); i++) {
      b.step(at(560));
      hopped ||= b.state === 'hop';
    }
    expect(hopped).toBe(true);
    expect(b.x).toBe(470);
    expect(b.y).toBe(REST);
  });
});
