import { describe, expect, it } from 'vitest';
import { ENEMY } from '../../../src/entities/enemies/enemyConstants';
import { EnemyWorld } from '../../../src/entities/enemies/EnemyWorld';
import { StrayCat } from '../../../src/entities/enemies/StrayCat';
import type { EnemyContext } from '../../../src/entities/enemies/types';
import { LevelBuilder } from '../../../src/levels/LevelBuilder';
import { PHYS } from '../../../src/physics/constants';
import { PlayerBody } from '../../../src/physics/player/PlayerBody';

const FLOOR = 400;
const S = ENEMY.stray;
const REST = FLOOR - S.halfHeight - 1;
// Piso con un pozo de 500 a 600 y una cornisa alta (para el Tirador).
const map = new LevelBuilder(2048, 512).rect(0, FLOOR, 500, 512).rect(600, FLOOR, 2048, 512).rect(1200, 300, 1300, 316).build();
const at = (x: number, y = FLOOR - 14): EnemyContext => ({ map, target: { x, y } });

describe('gatos secuaces', () => {
  it('el Flaco patrulla y da la vuelta al borde del pozo, sin caerse', () => {
    const c = new StrayCat('skinny', { kind: 'skinny', x: 440, y: REST });
    c.facing = 1;
    let maxX = c.x;
    for (let i = 0; i < 300; i++) {
      c.step(at(1800));
      maxX = Math.max(maxX, c.x);
    }
    expect(maxX).toBeLessThan(500);
    expect(c.y).toBe(REST);
    expect(c.state).toBe('walk');
  });

  it('el Flaco corre hacia Arenita cuando la ve', () => {
    const c = new StrayCat('skinny', { kind: 'skinny', x: 300, y: REST });
    c.step(at(400));
    expect(c.state).toBe('run');
    expect(c.facing).toBe(1);
    const x0 = c.x;
    c.step(at(400));
    expect(c.x - x0).toBeCloseTo(S.skinnyRun);
  });

  it('el Gordo se agazapa (aviso), embiste, queda cansado y vuelve a su lugar', () => {
    const c = new StrayCat('chubby', { kind: 'chubby', x: 800, y: REST });
    c.step(at(700));
    expect(c.state).toBe('crouch');
    for (let i = 0; i < S.crouch; i++) c.step(at(700));
    expect(c.state).toBe('charge');
    for (let i = 0; i < S.chargeFrames + 2 && c.state === 'charge'; i++) c.step(at(1800));
    expect(c.state).toBe('rest');
    expect(c.x).toBeLessThan(800 - 100);
    for (let i = 0; i < 1000 && c.state !== 'sit'; i++) c.step(at(1800));
    expect(c.x).toBeCloseTo(800, 0);
  });

  it('el Tirador tira latas en arco que lastiman a Arenita aunque salte', () => {
    const c = new StrayCat('thrower', { kind: 'thrower', x: 1250, y: 300 - S.halfHeight - 1 });
    const w = new EnemyWorld([]);
    w.enemies = [c];
    const target = { x: 1150, y: FLOOR - 14 };
    let can = null;
    for (let i = 0; i < 300 && !can; i++) {
      c.step({ map, target });
      can = c.missiles()[0] ?? null;
    }
    expect(can).not.toBeNull();
    expect(can?.vx).toBeLessThan(0);
    // Sigue la lata hasta la altura de Arenita: cae cerca.
    for (let i = 0; i < 200 && (c.missiles()[0]?.y ?? 1e9) < target.y; i++) c.step({ map, target });
    const m = c.missiles()[0];
    expect(m).toBeDefined();
    if (!m) return;
    expect(Math.abs(m.x - target.x)).toBeLessThan(30);
    const p = new PlayerBody(m.x, m.y);
    p.grounded = false;
    p.jumping = true;
    p.heightRadius = PHYS.standHeightRadius;
    const view = { x: 1000, y: 200, w: 424, h: 240 };
    expect(w.touchLeader(p, false, view).hurtFrom).not.toBeNull();
  });
});
