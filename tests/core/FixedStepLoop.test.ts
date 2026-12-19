import { describe, expect, it } from 'vitest';
import { FixedStepLoop } from '../../src/core/FixedStepLoop';

describe('FixedStepLoop', () => {
  const make = (max = 5) => {
    const ticks: number[] = [];
    const loop = new FixedStepLoop(60, max, (t) => ticks.push(t));
    return { loop, ticks };
  };

  it('ejecuta un paso por frame a 60 Hz', () => {
    const { loop, ticks } = make();
    for (let i = 0; i < 60; i++) loop.advance(1000 / 60);
    expect(ticks.length).toBe(60);
    expect(ticks[59]).toBe(59);
  });

  it('acumula frames cortos (144 Hz) sin perder pasos', () => {
    const { loop } = make();
    for (let i = 0; i < 144; i++) loop.advance(1000 / 144);
    expect(loop.ticks).toBeGreaterThanOrEqual(59);
    expect(loop.ticks).toBeLessThanOrEqual(60);
  });

  it('ejecuta varios pasos en frames largos (30 Hz)', () => {
    const { loop } = make();
    expect(loop.advance(1000 / 30)).toBe(2);
  });

  it('limita los pasos por frame y descarta el atraso', () => {
    const { loop } = make(5);
    expect(loop.advance(5000)).toBe(5);
    expect(loop.alpha).toBe(0);
    expect(loop.advance(1000 / 60)).toBe(1);
  });

  it('ignora deltas inválidos', () => {
    const { loop } = make();
    expect(loop.advance(-10)).toBe(0);
    expect(loop.advance(Number.NaN)).toBe(0);
  });

  it('alpha queda en [0,1)', () => {
    const { loop } = make();
    loop.advance(25);
    expect(loop.alpha).toBeGreaterThanOrEqual(0);
    expect(loop.alpha).toBeLessThan(1);
  });
});
