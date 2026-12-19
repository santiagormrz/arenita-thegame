import { ACTIONS, emptyFlags, type ActionFlags } from './actions';
import type { PlayerBindings } from './bindings';

/** Foto de un gamepad en un instante, sin depender de la Gamepad API. */
export interface PadSnapshot {
  buttons: readonly boolean[];
  axes: readonly number[];
}

/** Traduce teclas mantenidas + estado del gamepad a acciones según los bindings. Pura. */
export function resolveHeld(
  bindings: PlayerBindings,
  keysDown: ReadonlySet<string>,
  pad: PadSnapshot | null,
): ActionFlags {
  const flags = emptyFlags();
  for (const action of ACTIONS) {
    if (bindings.keys[action].some((code) => keysDown.has(code))) {
      flags[action] = true;
      continue;
    }
    if (!pad) continue;
    if (bindings.pad.buttons[action].some((b) => pad.buttons[b] === true)) {
      flags[action] = true;
      continue;
    }
    const axes = bindings.pad.axes[action];
    if (axes?.some(({ axis, sign }) => (pad.axes[axis] ?? 0) * sign >= bindings.pad.deadzone)) {
      flags[action] = true;
    }
  }
  return flags;
}
