import { ActionState } from './actions';
import { defaultBindings, SYSTEM_KEYS, type PlayerBindings } from './bindings';
import { GamepadSource } from './GamepadSource';
import { KeyboardSource } from './KeyboardSource';
import { resolveHeld } from './resolve';

/** Entrada de un jugador: bindings + estado de acciones + contador de inactividad. */
export class PlayerInput {
  readonly state = new ActionState();
  /** Pasos seguidos sin ninguna acción apretada (sirve para devolverle Alaska a la IA). */
  idleSteps = 0;

  constructor(public bindings: PlayerBindings) {}
}

/**
 * Punto único de entrada. Llamar `poll()` exactamente una vez por paso de simulación.
 * Pensado para sumar más fuentes (p. ej. táctil) sin tocar la lógica del juego.
 */
export class InputManager {
  readonly players: [PlayerInput, PlayerInput];

  constructor(
    readonly keyboard: KeyboardSource,
    readonly gamepads: GamepadSource,
    bindings: [PlayerBindings, PlayerBindings] = [defaultBindings(0), defaultBindings(1)],
  ) {
    this.players = [new PlayerInput(bindings[0]), new PlayerInput(bindings[1])];
  }

  /** Crea el manager escuchando el teclado de `window` y la Gamepad API. */
  static createForBrowser(): InputManager {
    let manager: InputManager | null = null;
    const keyboard = new KeyboardSource(window, (code) => manager?.isBoundKey(code) ?? false);
    manager = new InputManager(keyboard, new GamepadSource());
    return manager;
  }

  poll(): void {
    const keys = this.keyboard.poll();
    this.gamepads.poll();
    for (const player of this.players) {
      const pad = this.gamepads.get(player.bindings.padIndex);
      player.state.update(resolveHeld(player.bindings, keys, pad));
      player.idleSteps = player.state.anyHeld() ? 0 : player.idleSteps + 1;
    }
  }

  player(index: 0 | 1): ActionState {
    return this.players[index].state;
  }

  /** Teclas cuyo comportamiento por defecto en el navegador hay que bloquear. */
  isBoundKey(code: string): boolean {
    if (Object.values(SYSTEM_KEYS).some((codes: readonly string[]) => codes.includes(code))) return true;
    return this.players.some((p) => Object.values(p.bindings.keys).some((codes) => codes.includes(code)));
  }

  destroy(): void {
    this.keyboard.destroy();
  }
}
