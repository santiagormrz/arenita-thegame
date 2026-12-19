import { describe, expect, it } from 'vitest';
import { heightsFromMask, maskFromHeights, widthsFromMask } from '../../src/physics/collision/heightMask';

describe('height masks', () => {
  const ramp = Array.from({ length: 16 }, (_, i) => i + 1);

  it('ida y vuelta height array → máscara → height array', () => {
    expect(heightsFromMask(maskFromHeights(ramp))).toEqual(ramp);
  });

  it('máscara desde arriba (techo) no tiene altura desde abajo salvo columnas llenas', () => {
    const m = maskFromHeights([...Array(15).fill(4), 16], true);
    expect(heightsFromMask(m)).toEqual([...Array(15).fill(0), 16]);
  });

  it('width array de una rampa', () => {
    const w = widthsFromMask(maskFromHeights(ramp));
    expect(w[15]).toBe(16); // fila de abajo, llena
    expect(w[0]).toBe(0); // fila de arriba: solo la última columna, no contigua desde la izquierda
  });

  it('rechaza height arrays de tamaño incorrecto', () => {
    expect(() => maskFromHeights([1, 2, 3])).toThrow();
  });
});
