import { describe, expect, it } from 'vitest';
import { FONT_CELL_H, FONT_GLYPH_H, FONT_GLYPH_W, FONT_GLYPHS, normalizeText } from '../../src/art/font';

describe('fuente pixel', () => {
  it('los glifos miden 5×7 (las minúsculas con cola, 5×8: la cola entra en la celda)', () => {
    for (const [ch, rows] of Object.entries(FONT_GLYPHS)) {
      expect(rows.length === FONT_GLYPH_H || rows.length === FONT_CELL_H, ch).toBe(true);
      for (const row of rows) expect(row.length, ch).toBe(FONT_GLYPH_W);
    }
  });

  it('tiene todas las minúsculas, con tildes, ñ y ü', () => {
    for (const ch of 'abcdefghijklmnñopqrstuvwxyzáéíóúü') expect(FONT_GLYPHS[ch], ch).toBeDefined();
  });

  it('respeta mayúsculas y minúsculas; las mayúsculas acentuadas pierden la tilde', () => {
    expect(normalizeText('¡Llegaste, Arenita!')).toBe('¡Llegaste, Arenita!');
    expect(normalizeText('Acción ¿Mañana? ÁRBOL')).toBe('Acción ¿Mañana? ARBOL');
  });

  it('caracteres desconocidos → espacio, respeta saltos de línea', () => {
    expect(normalizeText('a@b\nc')).toBe('a b\nc');
  });
});
