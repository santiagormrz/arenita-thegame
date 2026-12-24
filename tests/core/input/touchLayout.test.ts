import { describe, expect, it } from 'vitest';
import { emptyFlags } from '../../../src/core/input/actions';
import { controlAt, dpadDirections, touchActions, touchLayout } from '../../../src/core/input/touchLayout';

const W = 844;
const H = 390; // celular acostado
const L = touchLayout(W, H);

describe('touchLayout', () => {
  it('cruz abajo a la izquierda, saltar abajo a la derecha, pausa arriba a la derecha, sin salirse', () => {
    expect(L.dpad.x).toBeLessThan(W / 3);
    expect(L.dpad.y).toBeGreaterThan(H / 2);
    expect(L.jump.x).toBeGreaterThan((W * 2) / 3);
    expect(L.jump.y).toBeGreaterThan(H / 2);
    expect(L.pause.y).toBeLessThan(H / 4);
    for (const c of [L.dpad, L.jump, L.pause]) {
      expect(c.x - c.r).toBeGreaterThanOrEqual(0);
      expect(c.x + c.r).toBeLessThanOrEqual(W);
      expect(c.y - c.r).toBeGreaterThanOrEqual(0);
      expect(c.y + c.r).toBeLessThanOrEqual(H);
    }
  });

  it('cada dedo toma el control donde apoya (y un poco afuera también)', () => {
    expect(controlAt(L, L.dpad.x, L.dpad.y)).toBe('dpad');
    expect(controlAt(L, L.jump.x, L.jump.y)).toBe('jump');
    expect(controlAt(L, L.jump.x + L.jump.r * 1.2, L.jump.y)).toBe('jump');
    expect(controlAt(L, L.pause.x, L.pause.y)).toBe('pause');
    expect(controlAt(L, W / 2, H / 3)).toBeNull();
  });
});

describe('dpadDirections', () => {
  const at = (dx: number, dy: number) => {
    const f = emptyFlags();
    dpadDirections(L.dpad, L.dpad.x + dx * L.dpad.r, L.dpad.y + dy * L.dpad.r, f);
    return (['left', 'right', 'up', 'down'] as const).filter((a) => f[a]);
  };
  it('las cuatro direcciones, diagonales dobles y nada en el centro', () => {
    expect(at(0.8, 0)).toEqual(['right']);
    expect(at(-0.8, 0)).toEqual(['left']);
    expect(at(0, -0.8)).toEqual(['up']);
    expect(at(0, 0.8)).toEqual(['down']);
    expect(at(0.6, 0.6)).toEqual(['right', 'down']);
    expect(at(0.1, 0.1)).toEqual([]);
    // Casi horizontal: solo una dirección, para correr sin agacharse.
    expect(at(0.8, 0.2)).toEqual(['right']);
  });
});

describe('touchActions', () => {
  it('suma los dedos, y un dedo sigue con su control aunque se deslice afuera', () => {
    const f = touchActions(L, [
      { x: L.dpad.x + L.dpad.r * 3, y: L.dpad.y, control: 'dpad' },
      { x: 0, y: 0, control: 'jump' },
      { x: W / 2, y: H / 2, control: null },
    ]);
    expect(f.right).toBe(true);
    expect(f.jump).toBe(true);
    expect(f.left || f.pause || f.down || f.up).toBe(false);
  });
});

describe('tablet', () => {
  it('los botones no crecen más que en un celular', () => {
    const tablet = touchLayout(1194, 834); // 11" acostada
    expect(tablet.dpad.r).toBeLessThanOrEqual(78);
    expect(tablet.jump.r).toBeLessThan(tablet.dpad.r);
    // Pegados a las esquinas igual.
    expect(tablet.dpad.x).toBeLessThan(120);
    expect(tablet.jump.x).toBeGreaterThan(1194 - 120);
  });
});
