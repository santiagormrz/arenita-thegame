import { describe, expect, it } from 'vitest';
import { ActionState, emptyFlags } from '../../../src/core/input/actions';

const flags = (over: Partial<ReturnType<typeof emptyFlags>>) => ({ ...emptyFlags(), ...over });

describe('ActionState', () => {
  it('detecta flancos de subida y bajada una sola vez', () => {
    const s = new ActionState();
    s.update(flags({ jump: true }));
    expect(s.pressed('jump')).toBe(true);
    expect(s.held('jump')).toBe(true);
    s.update(flags({ jump: true }));
    expect(s.pressed('jump')).toBe(false);
    expect(s.held('jump')).toBe(true);
    s.update(flags({}));
    expect(s.released('jump')).toBe(true);
    s.update(flags({}));
    expect(s.released('jump')).toBe(false);
  });

  it('ejes: opuestos se anulan', () => {
    const s = new ActionState();
    s.update(flags({ left: true }));
    expect(s.axisX).toBe(-1);
    s.update(flags({ left: true, right: true }));
    expect(s.axisX).toBe(0);
    s.update(flags({ down: true }));
    expect(s.axisY).toBe(1);
  });

  it('no se ve afectado por mutar el objeto de entrada', () => {
    const s = new ActionState();
    const f = flags({ up: true });
    s.update(f);
    f.up = false;
    expect(s.held('up')).toBe(true);
  });
});
