import { describe, expect, it } from 'vitest';
import { ENEMY } from '../../../src/entities/enemies/enemyConstants';
import { EnemyWorld } from '../../../src/entities/enemies/EnemyWorld';
import { MiniVacuum } from '../../../src/entities/enemies/MiniVacuum';
import { Mosquito } from '../../../src/entities/enemies/Mosquito';
import { Pigeon } from '../../../src/entities/enemies/Pigeon';
import { Pool } from '../../../src/entities/enemies/Pool';
import { RobotFish } from '../../../src/entities/enemies/RobotFish';
import { chainPoints } from '../../../src/entities/enemies/scoring';
import type { Enemy, EnemyContext } from '../../../src/entities/enemies/types';
import { LevelBuilder } from '../../../src/levels/LevelBuilder';
import { PlayerBody } from '../../../src/physics/player/PlayerBody';
import { restY } from '../../physics/helpers';

const FLOOR = 400;
const map = new LevelBuilder(2048, 512).rect(0, FLOOR, 2048, 512).rect(600, 300, 640, FLOOR).build();
const ctx = (tx = 5000, ty = 0): EnemyContext => ({ map, target: { x: tx, y: ty } });
const view = { x: 0, y: 0, w: 2048, h: 512 };
const run = (e: Enemy, frames: number, c: EnemyContext = ctx()) => {
  for (let i = 0; i < frames; i++) e.step(c);
};

describe('pool y puntaje', () => {
  it('el pool reutiliza los inactivos', () => {
    const pool = new Pool(() => ({ active: false }));
    const a = pool.acquire();
    pool.acquire();
    expect(pool.items).toHaveLength(2);
    a.active = false;
    expect(pool.acquire()).toBe(a);
    expect(pool.items).toHaveLength(2);
    pool.clear();
    expect(pool.active()).toHaveLength(0);
  });

  it('combo encadenado: 100, 200, 500, 1000 y después 1000', () => {
    expect([0, 1, 2, 3, 4, 9].map(chainPoints)).toEqual([100, 200, 500, 1000, 1000, 1000]);
  });
});

describe('mini aspiradora', () => {
  it('patrulla y da la vuelta con una pausa', () => {
    const v = new MiniVacuum({ kind: 'vacuum', x: 300, y: FLOOR - 7 });
    let minX = 300;
    let maxX = 300;
    let paused = false;
    for (let i = 0; i < 1000; i++) {
      v.step(ctx());
      minX = Math.min(minX, v.x);
      maxX = Math.max(maxX, v.x);
      if (v.pose === 'vacuumTurn') paused = true;
    }
    expect(paused).toBe(true);
    expect(minX).toBeLessThan(300 - ENEMY.vacuum.patrol + 2);
    expect(maxX).toBeGreaterThan(300 + ENEMY.vacuum.patrol - 2);
    expect(v.y).toBe(FLOOR - 7);
  });

  it('se da vuelta en las paredes', () => {
    const v = new MiniVacuum({ kind: 'vacuum', x: 560, y: FLOOR - 7 });
    v.facing = 1;
    run(v, 600);
    expect(v.x).toBeLessThan(600 - ENEMY.vacuum.halfWidth);
  });

  it('aturdida no se mueve', () => {
    const v = new MiniVacuum({ kind: 'vacuum', x: 300, y: FLOOR - 7 });
    v.stun = 30;
    run(v, 30);
    expect(v.x).toBe(300);
  });
});

describe('mosquito', () => {
  it('persigue a Arenita en zigzag cuando se acerca', () => {
    const m = new Mosquito({ kind: 'mosquito', x: 300, y: 300 });
    const ys = new Set<number>();
    for (let i = 0; i < 60; i++) {
      m.step(ctx(380, 300));
      ys.add(Math.round(m.y));
    }
    expect(m.chasing).toBe(true);
    expect(m.x).toBeGreaterThan(330);
    expect(ys.size).toBeGreaterThan(3);
  });

  it('si está lejos se queda en su lugar', () => {
    const m = new Mosquito({ kind: 'mosquito', x: 300, y: 300 });
    run(m, 200, ctx(1000, 300));
    expect(Math.abs(m.x - 300)).toBeLessThan(2);
    expect(Math.abs(m.y - 300)).toBeLessThanOrEqual(ENEMY.mosquito.hoverAmplitude + 1);
  });
});

describe('pescado robot', () => {
  it('salta desde abajo y vuelve a esconderse; escondido no choca', () => {
    const f = new RobotFish({ kind: 'fish', x: 300, y: 460 });
    expect(f.present).toBe(false);
    let top = 460;
    let wasPresent = false;
    for (let i = 0; i < 300; i++) {
      f.step(ctx());
      top = Math.min(top, f.y);
      wasPresent ||= f.present;
    }
    expect(wasPresent).toBe(true);
    expect(top).toBeLessThan(460 - 150);
  });
});

describe('paloma', () => {
  it('avisa, se tira en picada hacia Arenita y se va', () => {
    const p = new Pigeon({ kind: 'pigeon', x: 300, y: 250 });
    run(p, 10, ctx(900, 380));
    expect(p.state).toBe('perch');
    p.step(ctx(340, 380));
    expect(p.state).toBe('warn');
    run(p, ENEMY.pigeon.telegraph, ctx(340, 380));
    expect(p.state).toBe('dive');
    let lowest = 0;
    for (let i = 0; i < 200 && p.state === 'dive'; i++) {
      p.step(ctx(340, 380));
      lowest = Math.max(lowest, p.y);
    }
    expect(lowest).toBeGreaterThanOrEqual(380);
    expect(p.state).toBe('leave');
    run(p, ENEMY.pigeon.leaveFrames);
    expect(p.state).toBe('gone');
    expect(p.present).toBe(false);
  });
});

describe('mundo de enemigos', () => {
  const specs = [
    { kind: 'vacuum' as const, x: 300, y: FLOOR - 7 },
    { kind: 'vacuum' as const, x: 1500, y: FLOOR - 7 },
  ];

  it('culling: solo se mueven los que están cerca de la cámara', () => {
    const w = new EnemyWorld(specs);
    const small = { x: 0, y: 0, w: 424, h: 512 };
    for (let i = 0; i < 60; i++) w.step(ctx(), small);
    expect(w.enemies[0]?.x).not.toBe(300);
    expect(w.enemies[1]?.x).toBe(1500);
  });

  it('Arenita rodando los elimina; caminando la lastiman', () => {
    const w = new EnemyWorld(specs);
    const p = new PlayerBody(300, restY(FLOOR));
    p.grounded = true;
    expect(w.touchLeader(p, false, view).hurtFrom).toBe(300);
    p.rolling = true;
    expect(w.touchLeader(p, false, view).defeated).toHaveLength(1);
    p.rolling = false;
    expect(w.touchLeader(p, true, view).defeated).toHaveLength(1);
  });

  it('cayendo sobre un enemigo rebota para arriba', () => {
    const w = new EnemyWorld(specs);
    const p = new PlayerBody(300, FLOOR - 18);
    p.grounded = false;
    p.jumping = true;
    p.ysp = 5;
    const c = w.touchLeader(p, false, view);
    expect(c.defeated).toHaveLength(1);
    expect(p.ysp).toBe(-5);
  });

  it('al eliminarlo libera un bichito, una nubecita y los puntos', () => {
    const w = new EnemyWorld(specs);
    const e = w.enemies[0];
    if (!e) throw new Error('sin enemigo');
    w.defeat(e, 200);
    expect(e.alive).toBe(false);
    expect(w.critters.active()).toHaveLength(1);
    expect(w.poofs.active()).toHaveLength(1);
    expect(w.popups.active()[0]?.points).toBe(200);
    for (let i = 0; i < ENEMY.critter.lifetime; i++) w.step(ctx(), view);
    expect(w.critters.active()).toHaveLength(0);
    // Muerto no choca.
    const p = new PlayerBody(300, restY(FLOOR));
    expect(w.touchLeader(p, false, view).hurtFrom).toBeNull();
  });

  it('ladrido: aturde a los cercanos, que no lastiman', () => {
    const w = new EnemyWorld(specs);
    expect(w.anyNear(330, FLOOR - 10, 64, view)).toBe(true);
    expect(w.stunNear(330, FLOOR - 10, 64, view)).toBe(1);
    expect(w.anyNear(330, FLOOR - 10, 64, view)).toBe(false);
    const p = new PlayerBody(300, restY(FLOOR));
    expect(w.touchLeader(p, false, view).hurtFrom).toBeNull();
  });

  it('reset los devuelve a todos', () => {
    const w = new EnemyWorld(specs);
    const e = w.enemies[0];
    if (e) w.defeat(e, 100);
    w.reset();
    expect(w.enemies.every((x) => x.alive)).toBe(true);
    expect(w.critters.active()).toHaveLength(0);
  });
});
