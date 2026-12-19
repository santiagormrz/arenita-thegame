import { describe, expect, it } from 'vitest';
import { KeyboardSource } from '../../../src/core/input/KeyboardSource';

const key = (type: string, code: string, repeat = false) =>
  Object.assign(new Event(type, { cancelable: true }), { code, repeat });

describe('KeyboardSource', () => {
  it('reporta teclas mantenidas', () => {
    const target = new EventTarget();
    const kb = new KeyboardSource(target);
    target.dispatchEvent(key('keydown', 'KeyZ'));
    expect(kb.poll().has('KeyZ')).toBe(true);
    expect(kb.poll().has('KeyZ')).toBe(true);
    target.dispatchEvent(key('keyup', 'KeyZ'));
    expect(kb.poll().has('KeyZ')).toBe(false);
  });

  it('un toque entre dos pasos se ve durante un paso', () => {
    const target = new EventTarget();
    const kb = new KeyboardSource(target);
    target.dispatchEvent(key('keydown', 'Space'));
    target.dispatchEvent(key('keyup', 'Space'));
    expect(kb.poll().has('Space')).toBe(true);
    expect(kb.poll().has('Space')).toBe(false);
  });

  it('bloquea el comportamiento por defecto solo de las teclas indicadas', () => {
    const target = new EventTarget();
    new KeyboardSource(target, (code) => code === 'ArrowDown');
    const down = key('keydown', 'ArrowDown');
    const other = key('keydown', 'KeyQ');
    target.dispatchEvent(down);
    target.dispatchEvent(other);
    expect(down.defaultPrevented).toBe(true);
    expect(other.defaultPrevented).toBe(false);
  });

  it('blur suelta todo; destroy deja de escuchar', () => {
    const target = new EventTarget();
    const kb = new KeyboardSource(target);
    target.dispatchEvent(key('keydown', 'KeyA'));
    target.dispatchEvent(new Event('blur'));
    expect(kb.poll().size).toBe(0);
    kb.destroy();
    target.dispatchEvent(key('keydown', 'KeyA'));
    expect(kb.poll().size).toBe(0);
  });
});
