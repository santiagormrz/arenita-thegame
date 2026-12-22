import { describe, expect, it } from 'vitest';
import { Cicada } from '../../../src/entities/enemies/Cicada';
import { ENEMY } from '../../../src/entities/enemies/enemyConstants';
import { EnemyWorld } from '../../../src/entities/enemies/EnemyWorld';
import { Rat } from '../../../src/entities/enemies/Rat';
import type { Enemy, EnemyContext } from '../../../src/entities/enemies/types';
import { LevelBuilder } from '../../../src/levels/LevelBuilder';
import { box } from '../../../src/objects/geometry';

const FLOOR = 400;
// Piso con una pared en x 600–640.
const map = new LevelBuilder(2048, 512).rect(0, FLOOR, 2048, 512).rect(600, 300, 640, FLOOR).build();
const ctx = (tx = 5000, ty = FLOOR - 14): EnemyContext => ({ map, target: { x: tx, y: ty } });
const view = { x: 0, y: 0, w: 2048, h: 512 };
const run = (e: Enemy, frames: number, c: EnemyContext = ctx()) => {
  for (let i = 0; i < frames; i++) e.step(c);
};

describe('rata', () => {
  it('olfatea quieta hasta ver a Arenita, sale corriendo hacia ella y sigue el piso', () => {
    const r = new Rat({ kind: 'rat', x: 300, y: FLOOR - 7 });
    run(r, 60);
    expect(r.x).toBe(300);
    expect(r.state).toBe('sniff');
    run(r, 20, ctx(200));
    expect(r.state).toBe('run');
    expect(r.x).toBeLessThan(300 - 20 * ENEMY.rat.speed + 5);
    expect(r.y).toBe(FLOOR - 7);
  });

  it('se pasa de largo, derrapa y da media vuelta', () => {
    const r = new Rat({ kind: 'rat', x: 300, y: FLOOR - 7 });
    const target = ctx(250);
    let skids = 0;
    let wasSkid = false;
    for (let i = 0; i < 300; i++) {
      r.step(target);
      if (r.state === 'skid' && !wasSkid) skids++;
      wasSkid = r.state === 'skid';
    }
    expect(skids).toBeGreaterThanOrEqual(2);
    expect(Math.abs(r.x - 250)).toBeLessThan(ENEMY.rat.overshoot + 40);
  });

  it('no atraviesa paredes ni se aleja más que su correa', () => {
    const r = new Rat({ kind: 'rat', x: 560, y: FLOOR - 7 });
    run(r, 400, ctx(700));
    expect(r.x).toBeLessThanOrEqual(600 - ENEMY.rat.halfWidth - 1);
    const far = new Rat({ kind: 'rat', x: 300, y: FLOOR - 7 });
    run(far, 600, ctx(160));
    expect(Math.abs(far.x - 300)).toBeLessThanOrEqual(ENEMY.rat.leash + ENEMY.rat.skidSpeed * ENEMY.rat.skidFrames);
  });
});

describe('chicharra robot', () => {
  it('avisa vibrando, después larga una onda que crece y descansa', () => {
    const c = new Cicada({ kind: 'cicada', x: 300, y: 300 });
    run(c, 30);
    expect(c.state).toBe('idle');
    const near = ctx(340, 320);
    c.step(near);
    expect(c.state).toBe('warn');
    expect(c.shockwave()).toBeNull();
    run(c, ENEMY.cicada.telegraph, near);
    expect(c.state).toBe('chirp');
    const first = c.shockwave()?.radius ?? 0;
    run(c, 10, near);
    expect(c.shockwave()?.radius ?? 0).toBeGreaterThan(first);
    run(c, ENEMY.cicada.chirpFrames, near);
    expect(c.state).toBe('idle');
    run(c, ENEMY.cicada.rest - 20, near);
    expect(c.state).toBe('idle');
  });

  it('aturdida por el ladrido no chirría; la onda marea a quien toca', () => {
    const w = new EnemyWorld([{ kind: 'cicada', x: 300, y: 300 }]);
    const c = w.enemies[0] as Cicada;
    const near = ctx(330, 300);
    for (let i = 0; i < ENEMY.cicada.telegraph + 20; i++) w.step(near, view);
    expect(c.state).toBe('chirp');
    expect(w.dazes(box(330, 300, 9, 14), view)).toBe(true);
    expect(w.dazes(box(800, 300, 9, 14), view)).toBe(false);
    w.stunNear(300, 300, 50, view);
    expect(w.dazes(box(330, 300, 9, 14), view)).toBe(false);
  });
});
