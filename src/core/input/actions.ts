/** Acciones abstractas de un jugador. La lógica del juego solo conoce esto, nunca teclas ni botones. */
export const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'pause'] as const;
export type Action = (typeof ACTIONS)[number];

export type ActionFlags = Record<Action, boolean>;

export function emptyFlags(): ActionFlags {
  return { left: false, right: false, up: false, down: false, jump: false, pause: false };
}

/**
 * Estado de acciones de un jugador, actualizado una vez por paso fijo.
 * Calcula flancos (pressed/released) entre pasos consecutivos.
 */
export class ActionState {
  private current: ActionFlags = emptyFlags();
  private previous: ActionFlags = emptyFlags();

  /** Carga el estado mantenido de este paso. */
  update(held: Readonly<ActionFlags>): void {
    this.previous = this.current;
    this.current = { ...held };
  }

  held(action: Action): boolean {
    return this.current[action];
  }

  /** Verdadero solo en el paso en que la acción pasó de suelta a apretada. */
  pressed(action: Action): boolean {
    return this.current[action] && !this.previous[action];
  }

  /** Verdadero solo en el paso en que la acción pasó de apretada a suelta. */
  released(action: Action): boolean {
    return !this.current[action] && this.previous[action];
  }

  /** Eje horizontal: -1 izquierda, 1 derecha, 0 ninguno o ambos. */
  get axisX(): -1 | 0 | 1 {
    return axis(this.current.left, this.current.right);
  }

  /** Eje vertical: -1 arriba, 1 abajo, 0 ninguno o ambos. */
  get axisY(): -1 | 0 | 1 {
    return axis(this.current.up, this.current.down);
  }

  anyHeld(): boolean {
    return Object.values(this.current).some(Boolean);
  }

  snapshot(): Readonly<ActionFlags> {
    return { ...this.current };
  }

  reset(): void {
    this.current = emptyFlags();
    this.previous = emptyFlags();
  }
}

function axis(negative: boolean, positive: boolean): -1 | 0 | 1 {
  if (negative === positive) return 0;
  return negative ? -1 : 1;
}
