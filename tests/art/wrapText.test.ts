import { describe, expect, it } from 'vitest';
import { wrapText } from '../../src/art/font';

describe('wrapText', () => {
  it('corta por palabras sin pasarse del ancho y sin cambiar el largo', () => {
    const t = 'La Aspiradora se escapó río arriba, rumbo a las Barrancas.';
    const w = wrapText(t, 20);
    expect(w.length).toBe(t.length);
    for (const line of w.split('\n')) expect(line.length).toBeLessThanOrEqual(20);
    expect(w.replace(/\n/g, ' ')).toBe(t);
  });

  it('respeta los saltos que ya había y deja igual lo corto', () => {
    expect(wrapText('Hola\nchicas', 40)).toBe('Hola\nchicas');
    expect(wrapText('¡Guau!', 10)).toBe('¡Guau!');
  });
});
