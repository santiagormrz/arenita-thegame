import { describe, expect, it } from 'vitest';
import { defaultBindings, PadButton, rebindKey } from '../../../src/core/input/bindings';
import { resolveHeld, type PadSnapshot } from '../../../src/core/input/resolve';

const pad = (buttons: number[] = [], axes: number[] = [0, 0]): PadSnapshot => {
  const b = Array<boolean>(17).fill(false);
  for (const i of buttons) b[i] = true;
  return { buttons: b, axes };
};

describe('resolveHeld', () => {
  const p1 = defaultBindings(0);

  it('teclado: flechas, WASD y saltos', () => {
    expect(resolveHeld(p1, new Set(['ArrowLeft']), null).left).toBe(true);
    expect(resolveHeld(p1, new Set(['KeyD']), null).right).toBe(true);
    for (const code of ['KeyZ', 'Space', 'KeyJ']) {
      expect(resolveHeld(p1, new Set([code]), null).jump).toBe(true);
    }
    expect(resolveHeld(p1, new Set(['Escape']), null).pause).toBe(true);
  });

  it('gamepad: botones y d-pad', () => {
    const r = resolveHeld(p1, new Set(), pad([PadButton.South, PadButton.DpadRight, PadButton.Start]));
    expect(r.jump && r.right && r.pause).toBe(true);
    expect(r.left).toBe(false);
  });

  it('gamepad: stick con zona muerta', () => {
    expect(resolveHeld(p1, new Set(), pad([], [-0.3, 0])).left).toBe(false);
    expect(resolveHeld(p1, new Set(), pad([], [-0.8, 0])).left).toBe(true);
    expect(resolveHeld(p1, new Set(), pad([], [0, 0.9])).down).toBe(true);
  });

  it('jugador 2 no responde a las teclas del jugador 1', () => {
    const p2 = defaultBindings(1);
    expect(resolveHeld(p2, new Set(['ArrowLeft', 'KeyZ']), null).left).toBe(false);
    expect(resolveHeld(p2, new Set(['Numpad4']), null).left).toBe(true);
  });

  it('rebindKey mueve la tecla de acción', () => {
    const b = rebindKey(p1, 'jump', 'KeyA');
    expect(b.keys.jump).toEqual(['KeyA']);
    expect(b.keys.left).toEqual(['ArrowLeft']);
    expect(p1.keys.left).toContain('KeyA'); // el original no se modifica
  });
});
