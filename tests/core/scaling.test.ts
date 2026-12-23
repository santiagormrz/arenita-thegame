import { describe, expect, it } from 'vitest';
import { computeFitZoom, computeIntegerZoom, computeZoom } from '../../src/core/scaling';

describe('computeIntegerZoom', () => {
  it('1920×1080 → ×4', () => expect(computeIntegerZoom(1920, 1080)).toBe(4));
  it('1366×768 → ×3', () => expect(computeIntegerZoom(1366, 768)).toBe(3));
  it('2560×1440 → ×6', () => expect(computeIntegerZoom(2560, 1440)).toBe(6));
  it('limitado por el alto', () => expect(computeIntegerZoom(3000, 500)).toBe(2));
  it('nunca menor a 1', () => expect(computeIntegerZoom(100, 100)).toBe(1));
});

describe('computeFitZoom', () => {
  it('llena sin deformar: manda el lado que menos entra', () => {
    expect(computeFitZoom(1920, 1080)).toBeCloseTo(1080 / 240);
    expect(computeFitZoom(1912, 955)).toBeCloseTo(955 / 240);
    expect(computeFitZoom(848, 2000)).toBeCloseTo(2);
  });
  it('la opción elige entero o llenar', () => {
    expect(computeZoom(1912, 955, true)).toBe(3);
    expect(computeZoom(1912, 955, false)).toBeCloseTo(955 / 240);
  });
});
