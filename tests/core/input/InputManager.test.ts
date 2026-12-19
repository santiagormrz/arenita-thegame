import { describe, expect, it } from 'vitest';
import { GamepadSource, type GamepadProvider } from '../../../src/core/input/GamepadSource';
import { InputManager } from '../../../src/core/input/InputManager';
import { KeyboardSource } from '../../../src/core/input/KeyboardSource';

const key = (type: string, code: string) => Object.assign(new Event(type), { code });

function fakePad(pressed: number[]) {
  return {
    id: 'Pad de prueba',
    connected: true,
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: pressed.includes(i), value: 0, touched: false })),
  };
}

describe('InputManager', () => {
  it('combina teclado y gamepad por jugador', () => {
    const target = new EventTarget();
    let pads: ReturnType<GamepadProvider> = [null, fakePad([0])];
    const input = new InputManager(new KeyboardSource(target), new GamepadSource(() => pads));

    target.dispatchEvent(key('keydown', 'ArrowRight'));
    input.poll();
    expect(input.player(0).held('right')).toBe(true);
    expect(input.player(1).pressed('jump')).toBe(true); // gamepad 2 → jugador 2
    expect(input.gamepads.id(1)).toBe('Pad de prueba');

    pads = [];
    input.poll();
    expect(input.player(1).released('jump')).toBe(true);
  });

  it('cuenta pasos de inactividad', () => {
    const target = new EventTarget();
    const input = new InputManager(new KeyboardSource(target), new GamepadSource(() => []));
    input.poll();
    input.poll();
    expect(input.players[1].idleSteps).toBe(2);
    target.dispatchEvent(key('keydown', 'Numpad6'));
    input.poll();
    expect(input.players[1].idleSteps).toBe(0);
  });

  it('reconoce teclas asignadas y de sistema', () => {
    const input = new InputManager(new KeyboardSource(new EventTarget()), new GamepadSource(() => []));
    expect(input.isBoundKey('ArrowUp')).toBe(true);
    expect(input.isBoundKey('F1')).toBe(true);
    expect(input.isBoundKey('KeyQ')).toBe(false);
  });
});
