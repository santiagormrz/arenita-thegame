import { describe, expect, it } from 'vitest';
import { Cockroach } from '../../../src/entities/enemies/Cockroach';
import { ENEMY } from '../../../src/entities/enemies/enemyConstants';
import type { EnemyContext } from '../../../src/entities/enemies/types';
import { LevelBuilder } from '../../../src/levels/LevelBuilder';
import { Layer } from '../../../src/physics/collision/types';

const FLOOR = 400;
const CEIL = 200;
// Piso, techo, y una pared (x 600–640) que va del techo al piso con un hueco abajo de 300 a 400.
const map = new LevelBuilder(2048, 512).rect(0, FLOOR, 2048, 512).rect(0, 0, 2048, CEIL).rect(600, CEIL, 640, 300).build();
const far: EnemyContext = { map, target: { x: 5000, y: FLOOR - 14 } };
const run = (e: Cockroach, frames: number, c: EnemyContext = far) => {
  for (let i = 0; i < frames; i++) e.step(c);
};
const touching = (x: number, y: number) => map.isSolid(Math.floor(x), Math.floor(y), Layer.A, 'down');

describe('cucaracha', () => {
  it('se pega al piso y camina dando media vuelta en las puntas de su correa', () => {
    const r = new Cockroach({ kind: 'roach', x: 300, y: FLOOR - 10 });
    run(r, 1);
    expect(r.surface).toBe('floor');
    expect(touching(r.x, r.y + ENEMY.roach.halfHeight + 1)).toBe(true);
    const xs: number[] = [];
    for (let i = 0; i < 1200; i++) {
      r.step(far);
      xs.push(r.x);
    }
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(200);
    expect(Math.max(...xs.map((x) => Math.abs(x - 300)))).toBeLessThanOrEqual(ENEMY.roach.leash + 2);
  });

  it('trepa una pared: sube y baja por ella sin despegarse', () => {
    // Pegada a la cara izquierda de la pared (la pared le queda a la derecha).
    const r = new Cockroach({ kind: 'roach', x: 590, y: 260 });
    run(r, 1);
    expect(r.surface).toBe('wallRight');
    expect(r.angle).toBe(-90);
    const ys: number[] = [];
    for (let i = 0; i < 600; i++) {
      r.step(far);
      ys.push(r.y);
      expect(touching(r.x + ENEMY.roach.halfHeight + 1, r.y)).toBe(true);
    }
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(40);
  });

  it('la del techo camina cabeza abajo y se deja caer cuando Arenita pasa abajo', () => {
    const r = new Cockroach({ kind: 'roach', x: 300, y: CEIL + 8 });
    run(r, 1);
    expect(r.surface).toBe('ceiling');
    expect(r.angle).toBe(180);
    run(r, 5, { map, target: { x: r.x + 4, y: FLOOR - 14 } });
    expect(r.falling).toBe(true);
    run(r, 120);
    expect(r.falling).toBe(false);
    expect(r.surface).toBe('floor');
    expect(Math.abs(r.y - (FLOOR - 1 - ENEMY.roach.halfHeight))).toBeLessThanOrEqual(1);
  });

  it('cerca de Arenita corre más rápido', () => {
    const r = new Cockroach({ kind: 'roach', x: 300, y: FLOOR - 6 });
    run(r, 2);
    const x0 = r.x;
    run(r, 10);
    const slow = Math.abs(r.x - x0);
    const near: EnemyContext = { map, target: { x: r.x + 30, y: r.y } };
    const x1 = r.x;
    run(r, 10, near);
    expect(Math.abs(r.x - x1)).toBeGreaterThan(slow * 1.5);
  });
});
