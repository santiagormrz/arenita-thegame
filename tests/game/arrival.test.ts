import { describe, expect, it } from 'vitest';
import { ARRIVAL, Arrival, croquetaBonus, timeBonus } from '../../src/game/arrival';
import { TALLY } from '../../src/game/gameConstants';

const run = (a: Arrival, frames: number, jumpAt: number[] = []) => {
  const events: string[] = [];
  let points = 0;
  for (let f = 0; f < frames && !a.finished; f++) {
    const r = a.step(true, jumpAt.includes(a.total + 1));
    events.push(...r.events);
    points += r.points;
  }
  return { events, points };
};

describe('bonus de la tabla', () => {
  it('tiempo: escalones', () => {
    expect(timeBonus(25 * 60)).toBe(50000);
    expect(timeBonus(30 * 60)).toBe(50000);
    expect(timeBonus(31 * 60)).toBe(10000);
    expect(timeBonus(100 * 60)).toBe(3000);
    expect(timeBonus(301 * 60)).toBe(0);
  });
  it('croquetas', () => expect(croquetaBonus(37)).toBe(37 * TALLY.croquetaBonus));
});

describe('Arrival', () => {
  it('pasa por todas las fases y cuenta todo el bonus', () => {
    const a = new Arrival(1000, 800, 50 * 60, 12);
    const seen = new Set<string>();
    let points = 0;
    for (let f = 0; f < 5000 && !a.finished; f++) {
      seen.add(a.phase);
      points += a.step(true, false).points;
    }
    expect([...seen]).toEqual(['brake', 'serve', 'eat', 'pet', 'tally', 'done']);
    expect(points).toBe(5000 + 1200);
    expect(a.finished).toBe(true);
  });

  it('sirve el tazón, cruje y avisa el final una sola vez', () => {
    const { events } = run(new Arrival(0, 0, 0, 0), 5000);
    expect(events.filter((e) => e === 'serve')).toHaveLength(1);
    expect(events.filter((e) => e === 'crunch').length).toBeGreaterThan(3);
    expect(events.filter((e) => e === 'finished')).toHaveLength(1);
  });

  it('espera a que Arenita frene (con un tope)', () => {
    const a = new Arrival(0, 0, 0, 0);
    for (let f = 0; f < ARRIVAL.maxBrakeFrames - 1; f++) a.step(false, false);
    expect(a.phase).toBe('brake');
    a.step(false, false);
    expect(a.phase).toBe('serve');
  });

  it('saltar no acelera el primer segundo; después salta a la tabla y la completa', () => {
    const a = new Arrival(0, 0, 20 * 60, 10);
    a.step(true, false);
    a.step(false, true);
    expect(a.phase).toBe('serve');
    for (let f = 0; f < ARRIVAL.skipAfter; f++) a.step(true, false);
    a.step(true, true);
    expect(a.phase).toBe('tally');
    const r = a.step(true, true);
    expect(r.points).toBe(50000 + 1000);
    expect(a.phase).toBe('done');
    expect(a.step(true, true).events).toContain('finished');
  });

  it('el tazón aparece a mitad del servido', () => {
    const a = new Arrival(0, 0, 0, 0);
    expect(a.bowlDown).toBe(false);
    a.step(true, false);
    for (let f = 0; f < ARRIVAL.serveFrames / 2; f++) a.step(true, false);
    expect(a.bowlDown).toBe(true);
  });
});

describe('llegada en la sesión', () => {
  it('al llegar a Santi frena el reloj, se acomoda, come y suma el bonus', async () => {
    const { PlaySession } = await import('../../src/game/PlaySession');
    const { buildSandboxLevel } = await import('../../src/levels/sandbox');
    const { NO_INPUT } = await import('../../src/physics/player/PlayerBody');
    const { input } = await import('../physics/helpers');
    const base = buildSandboxLevel();
    const level = { ...base, enemies: [], objects: [], ballTriggers: [], goal: { x: base.start.x + 600, y: base.start.y + 20 } };
    const s = new PlaySession(level);
    let goalAt = -1;
    const seen = new Set<string>();
    for (let f = 0; f < 3000; f++) {
      const ev = s.step({ p1: s.arrival ? NO_INPUT : input({ right: true }), p2: NO_INPUT, fly: false });
      if (ev.some((e) => e.type === 'goal')) goalAt = s.elapsed;
      if (s.arrival) seen.add(s.arrival.phase);
      if (s.eating) seen.add('eating');
      if (ev.some((e) => e.type === 'arrival' && e.what === 'finished')) break;
    }
    expect(goalAt).toBeGreaterThan(0);
    expect(s.elapsed).toBe(goalAt);
    expect(seen).toContain('eating');
    expect(s.arrival?.phase).toBe('done');
    expect(Math.abs(s.body.x - (level.goal.x - ARRIVAL.stopOffset))).toBeLessThan(3);
    expect(s.stats.score).toBe(50000);
  });
});
