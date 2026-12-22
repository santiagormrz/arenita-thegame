import { describe, expect, it } from 'vitest';
import { Menu, MENU_REPEAT, MenuRepeat, NO_MENU_INPUT, type MenuInput } from '../../src/game/menu';

const press = (k: keyof MenuInput): MenuInput => ({ ...NO_MENU_INPUT, [k]: true });

describe('menú', () => {
  const make = () =>
    new Menu('Prueba', [
      { kind: 'action', id: 'bloqueado', label: 'X', disabled: true },
      { kind: 'action', id: 'jugar', label: 'Jugar' },
      { kind: 'slider', id: 'vol', label: 'Volumen', value: 9, max: 10 },
      { kind: 'toggle', id: 'flash', label: 'Destellos', value: false },
    ]);

  it('arranca en el primer renglón activo y salta los desactivados dando la vuelta', () => {
    const m = make();
    expect(m.current?.id).toBe('jugar');
    m.step(press('up'));
    expect(m.current?.id).toBe('flash');
    m.step(press('down'));
    expect(m.current?.id).toBe('jugar');
  });

  it('confirmar una acción la elige', () => {
    expect(make().step(press('confirm'))).toEqual([{ type: 'select', id: 'jugar' }]);
  });

  it('los deslizadores cambian con izquierda/derecha y respetan los topes', () => {
    const m = make();
    m.focus('vol');
    expect(m.step(press('right'))).toEqual([{ type: 'change', id: 'vol', value: 10 }]);
    expect(m.step(press('right'))).toEqual([]);
    expect(m.step(press('left'))).toEqual([{ type: 'change', id: 'vol', value: 9 }]);
  });

  it('las casillas cambian con confirmar o con los costados', () => {
    const m = make();
    m.focus('flash');
    expect(m.step(press('confirm'))).toEqual([{ type: 'change', id: 'flash', value: true }]);
    expect(m.step(press('left'))).toEqual([{ type: 'change', id: 'flash', value: false }]);
  });

  it('update cambia un renglón sin mover el cursor', () => {
    const m = make();
    m.focus('vol');
    m.update('jugar', { label: 'Seguir' });
    expect(m.items[1]?.label).toBe('Seguir');
    expect(m.current?.id).toBe('vol');
  });
});

describe('repetición en menús', () => {
  it('un toque mueve una vez; mantener repite después de una espera', () => {
    const r = new MenuRepeat();
    const held = { up: false, down: true, left: false, right: false };
    let moves = 0;
    for (let i = 0; i < MENU_REPEAT.delay; i++) if (r.step(held, false).down) moves++;
    expect(moves).toBe(1);
    for (let i = 0; i < MENU_REPEAT.every * 3; i++) if (r.step(held, false).down) moves++;
    expect(moves).toBe(4);
    expect(r.step({ ...held, down: false }, true)).toEqual({ ...NO_MENU_INPUT, confirm: true });
  });
});
