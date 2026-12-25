import { describe, expect, it } from 'vitest';
import { BOSS, TRUCK } from '../../../src/entities/bosses/bossConstants';
import { Truck, type ChaseArena } from '../../../src/entities/bosses/Truck';
import { BossFight } from '../../../src/game/bossFight';
import { PHYS } from '../../../src/physics/constants';
import { PlayerBody } from '../../../src/physics/player/PlayerBody';

const A: ChaseArena = { x0: 1000, x1: 1424, floor: 600 };
const target = { x: A.x0 + 80, y: A.floor - 14 };

function fighting(): Truck {
  const t = new Truck(A);
  t.begin();
  for (let i = 0; i < 600 && t.phase === 'intro'; i++) t.step({ target });
  t.fight();
  return t;
}

function runUntil(t: Truck, cond: () => boolean, max = 2000): number {
  for (let i = 0; i < max; i++) {
    if (cond()) return i;
    t.step({ target });
  }
  throw new Error('no pasó');
}

describe('camión robot (jefe del Túnel)', () => {
  it('entra desde atrás mientras la ruta arranca, y se pone adelante', () => {
    const t = new Truck(A);
    expect(t.x).toBeLessThan(A.x0);
    expect(t.scroll).toBe(0);
    t.begin();
    const ev = [];
    for (let i = 0; i < 600 && t.phase === 'intro'; i++) ev.push(...t.step({ target }));
    expect(t.phase).toBe('ready');
    expect(t.x).toBe(t.homeX);
    expect(t.scroll).toBeCloseTo(TRUCK.scroll);
    expect(ev.some((e) => e.type === 'arrived')).toBe(true);
  });

  it('abre la puerta, tira una cubierta que rueda hacia atrás y después La Aspiradora se asoma', () => {
    const t = fighting();
    runUntil(t, () => t.mode === 'door');
    expect(t.weakBox()).toBeNull();
    runUntil(t, () => t.tires.length > 0);
    const x0 = t.tires[0]?.x ?? 0;
    for (let i = 0; i < 10; i++) t.step({ target });
    expect(t.tires[0]?.x ?? x0).toBeLessThan(x0);
    runUntil(t, () => t.mode === 'lean');
    const weak = t.weakBox();
    expect(weak).not.toBeNull();
    // Se le puede pegar desde el piso con un salto (a menos de 60 px de altura).
    if (weak) expect(A.floor - weak.y1).toBeLessThan(60);
    // Las cubiertas se van por la izquierda.
    runUntil(t, () => t.tires.length === 0, 600);
  });

  it('cada tanto frena (aviso), viene marcha atrás hasta el borde y vuelve', () => {
    const t = fighting();
    runUntil(t, () => t.mode === 'brake', 3000);
    expect(t.braking).toBe(true);
    const warn = runUntil(t, () => t.mode === 'reverse');
    expect(warn).toBeGreaterThanOrEqual(TRUCK.brakeFrames - 2);
    runUntil(t, () => t.mode === 'return');
    expect(t.rear).toBeLessThanOrEqual(A.x0 + TRUCK.reverseStop + 1);
    runUntil(t, () => t.mode === 'cruise');
  });

  it('un golpe mientras se asoma le saca vida y la mete adentro; con 5 golpes explota y la ruta frena', () => {
    const t = fighting();
    for (let k = 0; k < BOSS.hp; k++) {
      runUntil(t, () => t.mode === 'lean' && t.invulnerable === 0, 4000);
      expect(t.hit(t.pilotX - 20)).toBe(true);
    }
    expect(t.phase).toBe('defeated');
    runUntil(t, () => t.phase === 'gone', 1000);
    expect(t.scroll).toBe(0);
  });

  it('la ruta arrastra a quien está en la arena, en el piso o saltando (como en una persecución de verdad)', () => {
    const fight = new BossFight({ kind: 'camion', x0: A.x0, x1: A.x1, floor: A.floor });
    fight.state = 'locked';
    fight.boss.begin();
    for (let i = 0; i < 200; i++) fight.boss.step({ target });
    const p = new PlayerBody(1200, A.floor - 1 - PHYS.standHeightRadius);
    p.grounded = true;
    fight.carry(p);
    expect(p.x).toBeLessThan(1200);
    const air = new PlayerBody(1200, A.floor - 60);
    air.grounded = false;
    fight.carry(air);
    expect(air.x).toBeLessThan(1200);
    const outside = new PlayerBody(A.x0 - 20, A.floor - 60);
    fight.carry(outside);
    expect(outside.x).toBe(A.x0 - 20);
    expect(fight.chasing).toBe(true);
  });
});
