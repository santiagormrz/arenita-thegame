import { describe, expect, it } from 'vitest';
import { BOSS, GANG } from '../../../src/entities/bosses/bossConstants';
import { GangBoss, type TankArena } from '../../../src/entities/bosses/GangBoss';

const A: TankArena = { x0: 1000, x1: 1424, floor: 600 };
const target = { x: A.x0 + 100, y: A.floor - 14 };
const STAND = A.floor - GANG.halfHeight;

function fighting(): GangBoss {
  const b = new GangBoss(A);
  b.begin();
  for (let i = 0; i < 600 && b.phase === 'intro'; i++) b.step({ target });
  b.fight();
  return b;
}

function runUntil(b: GangBoss, cond: () => boolean, max = 3000, t = target): number {
  for (let i = 0; i < max; i++) {
    if (cond()) return i;
    b.step({ target: t });
  }
  throw new Error('no pasó');
}

describe('El Jefe de la banda (jefe de Techos)', () => {
  it('entra corriendo, trepa al tanque y espera arriba, fuera del alcance de un salto', () => {
    const b = new GangBoss(A);
    expect(b.x).toBeGreaterThan(A.x1);
    b.begin();
    runUntil(b, () => b.phase === 'ready', 600);
    expect(b.x).toBe(b.tankX);
    expect(b.y).toBe(b.tankTop - GANG.halfHeight);
    expect(A.floor - (b.y + GANG.halfHeight)).toBeGreaterThan(96);
    expect(b.weakBox()).toBeNull();
  });

  it('se agazapa, se tira en arco hasta Arenita y queda mareado (ahí se le pega)', () => {
    const b = fighting();
    runUntil(b, () => b.mode === 'crouch');
    runUntil(b, () => b.mode === 'leap');
    let top = b.y;
    runUntil(b, () => {
      top = Math.min(top, b.y);
      return b.mode !== 'leap';
    }, 200);
    expect(b.mode).toBe('dizzy');
    expect(top).toBeLessThan(b.tankTop - GANG.halfHeight);
    expect(b.y).toBe(STAND);
    expect(Math.abs(b.x - target.x)).toBeLessThan(2);
    expect(b.weakBox()).not.toBeNull();
    // Mareado no lastima.
    expect(b.harmBoxes()).toHaveLength(0);
  });

  it('un golpe lo saca del mareo y vuelve a trepar al tanque', () => {
    const b = fighting();
    runUntil(b, () => b.mode === 'dizzy');
    expect(b.hit(target.x)).toBe(true);
    expect(b.hp).toBe(BOSS.hp - 1);
    expect(b.mode).toBe('recover');
    runUntil(b, () => b.mode === 'perch', 400);
    expect(b.x).toBe(b.tankX);
  });

  it('con rabia salta dos veces y con poca vida hace volar tejas al caer', () => {
    const b = fighting();
    b.hp = GANG.tileHp;
    runUntil(b, () => b.mode === 'leap');
    runUntil(b, () => b.mode !== 'leap', 200);
    expect(b.mode).toBe('reland');
    expect(b.tiles).toHaveLength(2);
    expect(b.tiles.map((t) => Math.sign(t.vx)).sort()).toEqual([-1, 1]);
    // El segundo salto va hacia donde está ahora Arenita.
    const far = { x: A.x1 - 80, y: target.y };
    runUntil(b, () => b.mode === 'dizzy', 300, far);
    expect(Math.abs(b.x - far.x)).toBeLessThan(2);
    runUntil(b, () => b.tiles.length === 0, 400, far);
  });

  it('vencido, se va corriendo a la derecha', () => {
    const b = fighting();
    b.hp = 1;
    runUntil(b, () => b.mode === 'dizzy');
    b.hit(target.x);
    expect(b.phase).toBe('defeated');
    runUntil(b, () => b.phase === 'gone', BOSS.defeatFrames + BOSS.escapeFrames + 5);
    expect(b.x).toBeGreaterThan(A.x1);
  });
});
