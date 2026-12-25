import { describe, expect, it } from 'vitest';
import { SHADOW, contactShadow, groundBelow, tooSteep } from '../../../src/game/fx/contactShadow';

describe('sombra de contacto', () => {
  it('encuentra el piso debajo, o nada si está lejos', () => {
    const solid = (_x: number, y: number): boolean => y >= 100;
    expect(groundBelow(solid, 0, 90)).toBe(100);
    expect(groundBelow(solid, 0, 100 - SHADOW.maxDrop - 5)).toBeNull();
  });

  it('se achica y se aclara con la altura', () => {
    const low = contactShadow(0, 10);
    const high = contactShadow(SHADOW.maxDrop * 0.75, 10);
    expect(low && high).toBeTruthy();
    if (!low || !high) return;
    expect(high.rx).toBeLessThan(low.rx);
    expect(high.alpha).toBeLessThan(low.alpha);
    expect(low.alpha).toBeCloseTo(SHADOW.alpha);
    expect(contactShadow(SHADOW.maxDrop + 1, 10)).toBeNull();
  });

  it('no se dibuja en paredes ni techos, sí en pendientes suaves', () => {
    expect(tooSteep(0)).toBe(false);
    expect(tooSteep(20)).toBe(false);
    expect(tooSteep(340)).toBe(false);
    expect(tooSteep(-20)).toBe(false);
    expect(tooSteep(90)).toBe(true);
    expect(tooSteep(180)).toBe(true);
  });
});
