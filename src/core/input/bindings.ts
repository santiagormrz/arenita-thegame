import type { Action } from './actions';

/** Botones del mapeo "standard" de la Gamepad API (Xbox / PlayStation). */
export const PadButton = {
  South: 0, // A / Cruz
  East: 1, // B / Círculo
  West: 2, // X / Cuadrado
  North: 3, // Y / Triángulo
  Select: 8,
  Start: 9,
  DpadUp: 12,
  DpadDown: 13,
  DpadLeft: 14,
  DpadRight: 15,
} as const;

/** Dirección de un eje analógico que dispara una acción. */
export interface AxisBinding {
  axis: number;
  sign: -1 | 1;
}

export interface PadBindings {
  buttons: Record<Action, number[]>;
  axes: Partial<Record<Action, AxisBinding[]>>;
  deadzone: number;
}

export interface PlayerBindings {
  /** Códigos `KeyboardEvent.code` (independientes del layout del teclado). */
  keys: Record<Action, string[]>;
  /** Índice del gamepad asignado, o null para ninguno. */
  padIndex: number | null;
  pad: PadBindings;
}

/** Teclas globales que no pertenecen a un jugador. */
export const SYSTEM_KEYS = {
  fullscreen: ['KeyF'],
  debug: ['F1'],
  fly: ['F2'],
  sprites: ['F3'],
  boss: ['F4'],
  reset: ['KeyR'],
  act1: ['Digit1'],
  act2: ['Digit2'],
  act3: ['Digit3'],
  act4: ['Digit4'],
  act5: ['Digit5'],
  act6: ['Digit6'],
  act7: ['Digit7'],
  act8: ['Digit8'],
  act9: ['Digit9'],
  act10: ['Minus'],
  act11: ['Equal'],
  act12: ['BracketLeft'],
  act13: ['BracketRight'],
  special: ['Backslash'],
  sandbox: ['Digit0'],
} as const satisfies Record<string, readonly string[]>;

export type SystemKey = keyof typeof SYSTEM_KEYS;

const DEFAULT_PAD: PadBindings = {
  buttons: {
    left: [PadButton.DpadLeft],
    right: [PadButton.DpadRight],
    up: [PadButton.DpadUp],
    down: [PadButton.DpadDown],
    jump: [PadButton.South, PadButton.East, PadButton.West],
    pause: [PadButton.Start],
  },
  axes: {
    left: [{ axis: 0, sign: -1 }],
    right: [{ axis: 0, sign: 1 }],
    up: [{ axis: 1, sign: -1 }],
    down: [{ axis: 1, sign: 1 }],
  },
  deadzone: 0.5,
};

export function defaultBindings(player: 0 | 1): PlayerBindings {
  if (player === 0) {
    return {
      keys: {
        left: ['ArrowLeft', 'KeyA'],
        right: ['ArrowRight', 'KeyD'],
        up: ['ArrowUp', 'KeyW'],
        down: ['ArrowDown', 'KeyS'],
        jump: ['KeyZ', 'Space', 'KeyJ'],
        pause: ['Enter', 'Escape'],
      },
      padIndex: 0,
      pad: clonePad(DEFAULT_PAD),
    };
  }
  // Jugador 2 (Alaska): gamepad 2 o el teclado numérico.
  return {
    keys: {
      left: ['Numpad4'],
      right: ['Numpad6'],
      up: ['Numpad8'],
      down: ['Numpad5', 'Numpad2'],
      jump: ['Numpad0', 'NumpadEnter'],
      pause: [],
    },
    padIndex: 1,
    pad: clonePad(DEFAULT_PAD),
  };
}

function clonePad(pad: PadBindings): PadBindings {
  return structuredClone(pad);
}

/** Reasigna una acción a una sola tecla, sacándola de cualquier otra acción del mismo jugador. */
export function rebindKey(bindings: PlayerBindings, action: Action, code: string): PlayerBindings {
  const keys = structuredClone(bindings.keys);
  for (const a of Object.keys(keys) as Action[]) {
    keys[a] = keys[a].filter((k) => k !== code);
  }
  keys[action] = [code];
  return { ...bindings, keys };
}

/** Teclas que no se pueden asignar a una acción (las globales: pantalla completa, debug, …). */
export function isReservedKey(code: string): boolean {
  return Object.values(SYSTEM_KEYS).some((codes: readonly string[]) => codes.includes(code));
}

/**
 * Como `rebindKey`, pero ninguna acción queda sin tecla: si la tecla era la única de otra
 * acción, esa acción se queda con las teclas que tenía la que se cambió (intercambio).
 */
export function rebindKeySafe(bindings: PlayerBindings, action: Action, code: string): PlayerBindings {
  const previous = bindings.keys[action].filter((k) => k !== code);
  const next = rebindKey(bindings, action, code);
  for (const a of Object.keys(next.keys) as Action[]) {
    if (a !== action && next.keys[a].length === 0) next.keys[a] = previous.length > 0 ? previous : [...defaultBindings(0).keys[a]].filter((k) => k !== code);
  }
  return next;
}

/** Las teclas de un jugador con las cambiadas en Opciones encima de las por defecto. */
export function withKeyOverrides(bindings: PlayerBindings, overrides: Partial<Record<Action, string[]>>): PlayerBindings {
  const keys = structuredClone(bindings.keys);
  for (const a of Object.keys(overrides) as Action[]) {
    const codes = overrides[a];
    if (codes && codes.length > 0) keys[a] = [...codes];
  }
  return { ...bindings, keys };
}
