import { describe, expect, it } from 'vitest';
import { FONT_GLYPH_H, FONT_GLYPH_W, FONT_GLYPHS, normalizeText } from '../../src/art/font';

describe('fuente pixel', () => {
  it('todos los glifos miden 5×7', () => {
    for (const [ch, rows] of Object.entries(FONT_GLYPHS)) {
      expect(rows.length, ch).toBe(FONT_GLYPH_H);
      for (const row of rows) expect(row.length, ch).toBe(FONT_GLYPH_W);
    }
  });

  it('normaliza a mayúsculas sin tildes y conserva Ñ ¡ ¿', () => {
    expect(normalizeText('¡Llegaste, Arenita!')).toBe('¡LLEGASTE, ARENITA!');
    expect(normalizeText('Acción ¿Mañana?')).toBe('ACCION ¿MAÑANA?');
  });

  it('caracteres desconocidos → espacio, respeta saltos de línea', () => {
    expect(normalizeText('a@b\nc')).toBe('A B\nC');
  });
});
