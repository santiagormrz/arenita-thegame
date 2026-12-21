import { describe, expect, it } from 'vitest';
import { FLIP_D, FLIP_H, FLIP_V } from '../../src/levels/tiled/format';
import { loadTiledLevel } from '../../src/levels/tiled/loadTiled';
import { decodeMask, encodeMask, transformMask } from '../../src/levels/tiled/masks';
import { maskFromHeights } from '../../src/physics/collision/heightMask';
import { Layer } from '../../src/physics/collision/types';
import { PHYS } from '../../src/physics/constants';

const FULL = 'ffff'.repeat(16);
/** Rampa que sube a la derecha: altura x+1. */
const RAMP = encodeMask(maskFromHeights(Array.from({ length: 16 }, (_, i) => i + 1)));

function tmj(opts: { layers?: unknown[]; objects?: unknown[]; cols?: number; rows?: number } = {}) {
  const cols = opts.cols ?? 8;
  const rows = opts.rows ?? 6;
  const ground = Array.from({ length: cols * rows }, (_, i) => (Math.floor(i / cols) >= rows - 2 ? 1 : 0));
  return {
    type: 'map',
    orientation: 'orthogonal',
    infinite: false,
    width: cols,
    height: rows,
    tilewidth: 16,
    tileheight: 16,
    properties: [
      { name: 'nombre', type: 'string', value: 'Prueba' },
      { name: 'zona', type: 'string', value: 'costanera' },
    ],
    tilesets: [
      {
        firstgid: 1,
        name: 'colision',
        tilewidth: 16,
        tileheight: 16,
        tilecount: 2,
        columns: 2,
        tiles: [
          { id: 0, properties: [{ name: 'mask', type: 'string', value: FULL }] },
          { id: 1, properties: [{ name: 'mask', type: 'string', value: RAMP }] },
        ],
      },
      { firstgid: 3, name: 'costanera', tilewidth: 16, tileheight: 16, tilecount: 64, columns: 8 },
    ],
    layers: opts.layers ?? [
      { type: 'tilelayer', name: 'colision', width: cols, height: rows, data: ground },
      { type: 'tilelayer', name: 'fondo', width: cols, height: rows, data: ground.map((g) => (g ? 5 : 0)) },
      {
        type: 'objectgroup',
        name: 'objetos',
        objects: opts.objects ?? [
          { id: 1, type: 'inicio', x: 20, y: 64, point: true },
          { id: 2, type: 'meta', x: 100, y: 64, point: true },
          { id: 3, type: 'tazon', x: 60, y: 64, point: true },
          { id: 4, type: 'pelota', x: 40, y: 0, width: 16, height: 64 },
          { id: 5, type: 'enemigo', x: 80, y: 50, point: true, properties: [{ name: 'tipo', type: 'string', value: 'mosquito' }] },
          { id: 6, type: 'monitor', x: 30, y: 64, point: true, properties: [{ name: 'premio', type: 'string', value: 'collar' }] },
          { id: 7, type: 'agua', x: 0, y: 40, width: 128, height: 56 },
          { id: 8, type: 'cambio-capa', x: 64, y: 0, width: 0, height: 96, properties: [{ name: 'derecha', type: 'string', value: 'B' }] },
          { id: 9, type: 'pinches', x: 70, y: 48, width: 32, height: 16 },
        ],
      },
    ],
  };
}

describe('máscaras de Tiled', () => {
  it('codificar y decodificar es ida y vuelta', () => {
    const m = maskFromHeights([3, 5, 7, 9, 11, 13, 15, 16, 16, 15, 13, 11, 9, 7, 5, 3]);
    expect(Array.from(decodeMask(encodeMask(m)))).toEqual(Array.from(m));
    expect(() => decodeMask('xyz')).toThrow();
  });

  it('espejados: horizontal, vertical y diagonal', () => {
    const ramp = decodeMask(RAMP);
    const h = transformMask(ramp, FLIP_H);
    // Rampa que sube a la izquierda: la columna 0 está llena.
    expect(h[15 * 16 + 0]).toBe(1);
    expect(h[0 * 16 + 0]).toBe(1);
    expect(h[0 * 16 + 15]).toBe(0);
    const v = transformMask(ramp, FLIP_V);
    // Techo: la fila de arriba llena, abajo a la izquierda vacío.
    expect(v[0]).toBe(1);
    expect(v[15 * 16]).toBe(0);
    const d = transformMask(ramp, FLIP_D);
    expect(d[15 * 16 + 0]).toBe(ramp[0 * 16 + 15]);
  });
});

describe('cargador de Tiled', () => {
  it('lee colisión, objetos, agua, meta, pelota y arte', () => {
    const { level, warnings } = loadTiledLevel(tmj());
    expect(warnings).toEqual([]);
    expect(level.name).toBe('Prueba');
    expect(level.map.width).toBe(128);
    expect(level.map.isSolid(10, 70, Layer.A, 'down')).toBe(true);
    expect(level.map.isSolid(10, 70, Layer.B, 'down')).toBe(true);
    expect(level.map.isSolid(10, 60, Layer.A, 'down')).toBe(false);
    expect(level.start).toEqual({ x: 20, y: 64 - 1 - PHYS.standHeightRadius });
    expect(level.goal).toEqual({ x: 100, y: 64 });
    expect(level.objects).toContainEqual({ type: 'bowl', x: 60, y: 64 });
    expect(level.objects).toContainEqual({ type: 'monitor', x: 30, y: 64, kind: 'shield' });
    expect(level.objects).toContainEqual({ type: 'spikes', x: 86, y: 64, width: 32 });
    expect(level.ballTriggers).toEqual([48]);
    expect(level.enemies).toEqual([{ kind: 'mosquito', x: 80, y: 50 }]);
    expect(level.water).toEqual([{ x0: 0, x1: 128, top: 40, bottom: 96 }]);
    expect(level.switchers[0]).toMatchObject({ x: 64, left: Layer.A, right: Layer.B });
    expect(level.art?.layers[0]?.depth).toBe('back');
    expect(level.art?.tileset).toEqual({ name: 'costanera', firstgid: 3, columns: 8, tilecount: 64 });
  });

  it('capas A, B y atravesable con tiles espejados', () => {
    const n = 8 * 6;
    const at = (gid: number, cell: number) => Array.from({ length: n }, (_, i) => (i === cell ? gid : 0));
    const level = loadTiledLevel(
      tmj({
        layers: [
          { type: 'tilelayer', name: 'colision-a', data: at(1, 8 * 5 + 0) },
          { type: 'tilelayer', name: 'colision-b', data: at(2 | FLIP_H, 8 * 5 + 1) },
          { type: 'tilelayer', name: 'atravesable', data: at(1, 8 * 5 + 2) },
          { type: 'objectgroup', name: 'o', objects: [{ type: 'inicio', x: 8, y: 80, point: true }] },
        ],
      }),
    ).level;
    expect(level.map.isSolid(5, 85, Layer.A, 'down')).toBe(true);
    expect(level.map.isSolid(5, 85, Layer.B, 'down')).toBe(false);
    // Rampa espejada en B: alta a la izquierda.
    expect(level.map.isSolid(17, 81, Layer.B, 'down')).toBe(true);
    expect(level.map.isSolid(30, 81, Layer.B, 'down')).toBe(false);
    // Atravesable: solo desde arriba.
    expect(level.map.isSolid(37, 85, Layer.A, 'down')).toBe(true);
    expect(level.map.isSolid(37, 85, Layer.A, 'up')).toBe(false);
  });

  it('avisa lo que no entiende y exige el inicio', () => {
    const { warnings } = loadTiledLevel(
      tmj({ objects: [{ type: 'inicio', x: 0, y: 64, point: true }, { type: 'ovni', x: 1, y: 2 }] }),
    );
    expect(warnings.some((w) => w.includes('ovni'))).toBe(true);
    expect(() => loadTiledLevel(tmj({ objects: [] }))).toThrow(/inicio/);
    expect(() => loadTiledLevel({ ...tmj(), tilewidth: 32 })).toThrow();
  });
});
