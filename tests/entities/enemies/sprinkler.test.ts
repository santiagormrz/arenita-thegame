import { describe, expect, it } from 'vitest';
import { ENEMY } from '../../../src/entities/enemies/enemyConstants';
import { Sprinkler } from '../../../src/entities/enemies/Sprinkler';
import type { EnemyContext } from '../../../src/entities/enemies/types';
import { LevelBuilder } from '../../../src/levels/LevelBuilder';

const FLOOR = 400;
const S = ENEMY.sprinkler;
const REST = FLOOR - S.halfHeight;
const map = new LevelBuilder(1024, 512).rect(0, FLOOR, 1024, 512).build();
const at = (x: number, y = FLOOR - 14): EnemyContext => ({ map, target: { x, y } });

describe('aspersor', () => {
  it('escondido no hace nada si Arenita está lejos', () => {
    const s = new Sprinkler({ kind: 'sprinkler', x: 300, y: REST });
    for (let i = 0; i < 200; i++) s.step(at(900));
    expect(s.state).toBe('idle');
    expect(s.missiles()).toHaveLength(0);
  });

  it('cuando se acerca sube (aviso), larga una ráfaga en abanico y descansa', () => {
    const s = new Sprinkler({ kind: 'sprinkler', x: 300, y: REST });
    s.step(at(420));
    expect(s.state).toBe('rise');
    for (let i = 0; i < S.rise - 1; i++) s.step(at(420));
    expect(s.missiles()).toHaveLength(0);
    let most = 0;
    const vx: number[] = [];
    for (let i = 0; i < S.burst * S.every + 2; i++) {
      s.step(at(420));
      for (const m of s.missiles()) if (!vx.includes(m.vx)) vx.push(m.vx);
      most = Math.max(most, s.missiles().length);
    }
    expect(s.state).toBe('rest');
    expect(vx).toHaveLength(S.burst);
    // Todas hacia Arenita, abiertas en abanico.
    for (const v of vx) expect(v).toBeGreaterThan(0);
    expect(Math.max(...vx) - Math.min(...vx)).toBeGreaterThan(1);
    expect(most).toBeGreaterThanOrEqual(2);
  });

  it('las gotas caen cerca de donde estaba Arenita y se deshacen en el piso', () => {
    const s = new Sprinkler({ kind: 'sprinkler', x: 300, y: REST });
    let landed: number[] = [];
    let prev = new Map<object, number>();
    for (let i = 0; i < 300; i++) {
      s.step(at(400));
      const now = new Map(s.missiles().map((m) => [m as object, m.x]));
      for (const [m, x] of prev) if (!now.has(m)) landed.push(x);
      prev = now;
    }
    landed = landed.slice(0, S.burst);
    expect(landed.length).toBe(S.burst);
    const mid = landed.reduce((a, b) => a + b, 0) / landed.length;
    expect(Math.abs(mid - 400)).toBeLessThan(40);
  });
});
