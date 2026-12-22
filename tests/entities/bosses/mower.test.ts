import { describe, expect, it } from 'vitest';
import { BOSS, MOWER } from '../../../src/entities/bosses/bossConstants';
import { Mower, slopeFloor, type SlopeArena } from '../../../src/entities/bosses/Mower';
import { BossFight } from '../../../src/game/bossFight';
import { PlayerBody } from '../../../src/physics/player/PlayerBody';

const A: SlopeArena = { x0: 1000, x1: 1424, floor: 600, rise: 96 };
const low = { x: A.x0 + 40, y: A.floor - 14 };

function fighting(): Mower {
  const m = new Mower(A);
  m.begin();
  for (let i = 0; i < 400 && m.phase === 'intro'; i++) m.step({ target: low });
  m.fight();
  return m;
}

function runUntil(m: Mower, cond: () => boolean, max = 1000, target = low): number {
  for (let i = 0; i < max; i++) {
    if (cond()) return i;
    m.step({ target });
  }
  throw new Error('no pasó');
}

describe('cortadora de pasto (jefe de Barrancas)', () => {
  it('el piso de la arena: llano abajo, pendiente y llano arriba', () => {
    expect(slopeFloor(A, A.x0)).toBe(600);
    expect(slopeFloor(A, A.x0 + MOWER.flatBottom)).toBe(600);
    expect(slopeFloor(A, A.x1)).toBe(504);
    expect(slopeFloor(A, (A.x0 + A.x1) / 2)).toBeLessThan(600);
  });

  it('entra desde la derecha y estaciona arriba', () => {
    const m = new Mower(A);
    expect(m.x).toBeGreaterThan(A.x1);
    m.begin();
    const events = [];
    for (let i = 0; i < 400 && m.phase === 'intro'; i++) events.push(...m.step({ target: low }));
    expect(m.phase).toBe('ready');
    expect(m.x).toBe(m.parkX);
    expect(m.y).toBe(A.floor - A.rise);
    expect(events.some((e) => e.type === 'arrived')).toBe(true);
  });

  it('acelera el motor, baja la pendiente, se estrola, queda mareada y sube marcha atrás', () => {
    const m = fighting();
    expect(m.mode).toBe('rev');
    const revs = runUntil(m, () => m.mode === 'charge');
    expect(revs).toBeGreaterThanOrEqual(MOWER.revFrames - 2);
    runUntil(m, () => m.mode === 'crash');
    expect(m.x).toBeLessThan(A.x0 + MOWER.bodyHalfWidth + BOSS.wallMargin + 20);
    // Frenada no lastima, pero La Aspiradora queda a tiro.
    expect(m.harmBoxes()[0]?.safe).toBe(true);
    expect(m.weakBox()).not.toBeNull();
    runUntil(m, () => m.mode === 'climb');
    runUntil(m, () => m.mode === 'rev');
    expect(m.x).toBe(m.parkX);
  });

  it('bajando, las cuchillas lastiman a quien no salta; atacando se rebota', () => {
    const f = new BossFight({ kind: 'cortadora', x0: A.x0, x1: A.x1, floor: A.floor, rise: A.rise });
    const m = f.boss as Mower;
    m.begin();
    for (let i = 0; i < 400 && m.phase === 'intro'; i++) m.step({ target: low });
    m.fight();
    runUntil(m, () => m.mode === 'charge');
    runUntil(m, () => m.x < (A.x0 + A.x1) / 2);
    const p = new PlayerBody(m.x - 10, m.floorY - 10);
    expect(f.touch(p, false, false).hurtFrom).not.toBeNull();
    p.grounded = false;
    p.ysp = 2;
    expect(f.touch(p, true, false).hurtFrom).toBeNull();
  });

  it('un golpe por choque: pegarle mareada la hace subir; con poca vida escupe terrones', () => {
    const m = fighting();
    runUntil(m, () => m.mode === 'crash');
    expect(m.hit(m.x - 20)).toBe(true);
    expect(m.mode).toBe('climb');
    m.hp = MOWER.clumpHp;
    const events = [];
    for (let i = 0; i < MOWER.clumpEvery + 2; i++) events.push(...m.step({ target: low }));
    expect(events.some((e) => e.type === 'fire')).toBe(true);
    expect(m.clumps.length).toBeGreaterThan(0);
    expect(m.harmBoxes().length).toBeGreaterThan(1);
    // Los terrones caen y se deshacen contra el piso.
    for (let i = 0; i < 200; i++) m.step({ target: low });
    expect(m.clumps.every((c) => c.y < A.floor)).toBe(true);
  });

  it('con poca vida baja más rápido y avisa menos', () => {
    const fresh = fighting();
    const tFresh = runUntil(fresh, () => fresh.mode === 'charge');
    const angry = fighting();
    angry.hp = 1;
    const tAngry = runUntil(angry, () => angry.mode === 'charge');
    expect(tAngry).toBeLessThan(tFresh);
  });

  it('vencida explota y La Aspiradora se va volando', () => {
    const m = fighting();
    m.hp = 1;
    runUntil(m, () => m.mode === 'crash');
    m.hit(m.x);
    expect(m.phase).toBe('defeated');
    const y = m.pilotY;
    runUntil(m, () => m.phase === 'gone', 1000);
    expect(m.pilotY).toBeLessThan(y);
  });
});
