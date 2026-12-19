import { describe, expect, it } from 'vitest';
import { applyLayerSwitchers, type LayerSwitcher } from '../../src/objects/LayerSwitcher';
import { Layer } from '../../src/physics/collision/types';

const sw: LayerSwitcher = { x: 100, top: 0, bottom: 50, left: Layer.B, right: Layer.A };

describe('applyLayerSwitchers', () => {
  it('cambia según el sentido del cruce', () => {
    expect(applyLayerSwitchers([sw], 90, 110, 10, Layer.B, true)).toBe(Layer.A);
    expect(applyLayerSwitchers([sw], 110, 90, 10, Layer.A, true)).toBe(Layer.B);
  });

  it('no actúa sin cruzar ni fuera de su altura', () => {
    expect(applyLayerSwitchers([sw], 90, 95, 10, Layer.B, true)).toBe(Layer.B);
    expect(applyLayerSwitchers([sw], 90, 110, 80, Layer.B, true)).toBe(Layer.B);
  });

  it('groundedOnly ignora el aire', () => {
    const g = { ...sw, groundedOnly: true };
    expect(applyLayerSwitchers([g], 90, 110, 10, Layer.B, false)).toBe(Layer.B);
  });
});
