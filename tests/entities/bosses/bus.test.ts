import { describe, expect, it } from 'vitest';
import { BOSS, BUS } from '../../../src/entities/bosses/bossConstants';
import { Bus, type StreetArena } from '../../../src/entities/bosses/Bus';
import { BossFight } from '../../../src/game/bossFight';

const A: StreetArena = { x0: 1000, x1: 1424, floor: 600 };
const target = { x: A.x0 + 150, y: A.floor - 14 };

function fighting(): Bus {
  const b = new Bus(A);
  b.begin();
  for (let i = 0; i < 600 && b.phase === 'intro'; i++) b.step({ target });
  b.fight();
  return b;
}

function runUntil(b: Bus, cond: () => boolean, max = 3000): number {
  for (let i = 0; i < max; i++) {
    if (cond()) return i;
    b.step({ target });
  }
  throw new Error('no pasó');
}

describe('colectivo blindado (jefe del Centro)', () => {
  it('entra por la derecha y estaciona en la punta mirando al centro', () => {
    const b = new Bus(A);
    expect(b.x).toBeGreaterThan(A.x1);
    b.begin();
    runUntil(b, () => b.phase === 'ready', 600);
    expect(b.x).toBe(b.parkX(1));
    expect(b.facing).toBe(-1);
    expect(b.x + BUS.bodyHalfWidth).toBeLessThanOrEqual(A.x1 - BOSS.wallMargin);
  });

  it('estacionado, La Aspiradora asoma por la escotilla de atrás y tira conos hacia Arenita', () => {
    const b = fighting();
    expect(b.weakBox()).toBeNull();
    runUntil(b, () => b.weakBox() !== null);
    expect(b.pilotX).toBeGreaterThan(b.x);
    expect(b.pilotY).toBeLessThan(b.roof);
    runUntil(b, () => b.cones.length > 0);
    const c = b.cones[0];
    expect(c?.vx).toBeLessThan(0);
    runUntil(b, () => b.cones.length === 0, 300);
  });

  it('se mete, bocina (aviso) y embiste hasta la otra punta; frena y da la vuelta', () => {
    const b = fighting();
    runUntil(b, () => b.mode === 'honk');
    expect(b.hatch).toBe(0);
    expect(b.honking).toBe(true);
    runUntil(b, () => b.mode === 'charge');
    runUntil(b, () => b.mode === 'brake', 400);
    expect(b.x).toBe(b.parkX(-1));
    runUntil(b, () => b.mode === 'park');
    expect(b.facing).toBe(1);
    expect(b.pilotX).toBeLessThan(b.x);
  });

  it('un golpe por parada; con 8 golpes explota y se escapa', () => {
    const b = fighting();
    for (let k = 0; k < BOSS.hp; k++) {
      runUntil(b, () => b.weakBox() !== null && b.invulnerable === 0, 5000);
      expect(b.hit(b.pilotX)).toBe(true);
      expect(b.weakBox()).toBeNull();
    }
    expect(b.phase).toBe('defeated');
    runUntil(b, () => b.phase === 'gone', 1000);
  });

  it('BossFight lo crea desde el objeto jefe tipo colectivo', () => {
    const f = new BossFight({ kind: 'colectivo', x0: A.x0, x1: A.x1, floor: A.floor });
    expect(f.boss).toBeInstanceOf(Bus);
    expect(f.chasing).toBe(false);
  });
});
