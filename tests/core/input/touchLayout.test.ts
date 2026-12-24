import { describe, expect, it } from 'vitest';
import { emptyFlags } from '../../../src/core/input/actions';
import {
  controlAt,
  knobOffset,
  stickDirections,
  touchActions,
  touchLayout,
  touchMove,
  touchStart,
} from '../../../src/core/input/touchLayout';

const W = 844;
const H = 390; // celular acostado
const L = touchLayout(W, H);
const R = L.stick.r;

describe('touchLayout', () => {
  it('analógico abajo a la izquierda, saltar abajo a la derecha, pausa arriba a la derecha, sin salirse', () => {
    expect(L.stick.x).toBeLessThan(W / 3);
    expect(L.stick.y).toBeGreaterThan(H / 2);
    expect(L.jump.x).toBeGreaterThan((W * 2) / 3);
    expect(L.jump.y).toBeGreaterThan(H / 2);
    expect(L.pause.y).toBeLessThan(H / 4);
    for (const c of [L.stick, L.jump, L.pause]) {
      expect(c.x - c.r).toBeGreaterThanOrEqual(0);
      expect(c.x + c.r).toBeLessThanOrEqual(W);
      expect(c.y - c.r).toBeGreaterThanOrEqual(0);
      expect(c.y + c.r).toBeLessThanOrEqual(H);
    }
  });

  it('mitad izquierda = analógico, mitad derecha = saltar, y la pausa en su botón', () => {
    expect(controlAt(L, L.stick.x, L.stick.y)).toBe('stick');
    expect(controlAt(L, W * 0.3, H * 0.2)).toBe('stick');
    expect(controlAt(L, L.jump.x, L.jump.y)).toBe('jump');
    expect(controlAt(L, L.jump.x + L.jump.r * 1.2, L.jump.y)).toBe('jump');
    expect(controlAt(L, L.pause.x, L.pause.y)).toBe('pause');
    expect(controlAt(L, W * 0.6, H / 3)).toBe('jump');
    expect(controlAt(L, W * 0.95, H * 0.5)).toBe('jump');
  });
});

describe('analógico flotante', () => {
  it('sobre el aro en reposo, el centro queda en el aro: empujar el borde ya da dirección', () => {
    const p = touchStart(L, L.stick.x + R * 0.8, L.stick.y);
    expect([p.ox, p.oy]).toEqual([L.stick.x, L.stick.y]);
    expect(touchActions(L, [p]).right).toBe(true);
  });

  it('en otro lugar, el aro aparece debajo del dedo y recién da dirección al moverlo', () => {
    const p = touchStart(L, W * 0.3, H * 0.4);
    expect([p.ox, p.oy]).toEqual([W * 0.3, H * 0.4]);
    expect(Object.values(touchActions(L, [p])).some(Boolean)).toBe(false);
    touchMove(L, p, W * 0.3 - R * 0.6, H * 0.4);
    expect(touchActions(L, [p]).left).toBe(true);
  });

  it('si el dedo se pasa del aro, el aro lo sigue: volver para el otro lado es inmediato', () => {
    const p = touchStart(L, L.stick.x, L.stick.y);
    touchMove(L, p, L.stick.x + R * 3, L.stick.y);
    expect(p.ox).toBeCloseTo(L.stick.x + R * 2);
    expect(knobOffset(R, p).dx).toBeCloseTo(R);
    // Un poco para atrás, y ya va a la izquierda.
    touchMove(L, p, p.ox - R * 0.5, L.stick.y);
    const f = touchActions(L, [p]);
    expect(f.left).toBe(true);
    expect(f.right).toBe(false);
  });

  it('la perilla no se pasa del borde', () => {
    const p = { x: 300, y: 0, ox: 0, oy: 0, control: 'stick' as const };
    const off = knobOffset(50, p);
    expect(Math.hypot(off.dx, off.dy)).toBeCloseTo(50);
  });
});

describe('stickDirections', () => {
  const at = (dx: number, dy: number) => {
    const f = emptyFlags();
    stickDirections(R, dx * R, dy * R, f);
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
    const stick = touchStart(L, L.stick.x, L.stick.y);
    touchMove(L, stick, W * 0.9, L.stick.y);
    const f = touchActions(L, [stick, { x: 0, y: 0, ox: 0, oy: 0, control: 'jump' }, { x: W / 2, y: H / 2, ox: 0, oy: 0, control: null }]);
    expect(f.right).toBe(true);
    expect(f.jump).toBe(true);
    expect(f.left || f.pause || f.down || f.up).toBe(false);
  });
});

describe('tablet', () => {
  it('los controles no crecen más que en un celular', () => {
    const tablet = touchLayout(1194, 834); // 11" acostada
    expect(tablet.stick.r).toBeLessThanOrEqual(78);
    expect(tablet.jump.r).toBeLessThan(tablet.stick.r);
    expect(tablet.stick.x).toBeLessThan(120);
    expect(tablet.jump.x).toBeGreaterThan(1194 - 120);
  });
});
