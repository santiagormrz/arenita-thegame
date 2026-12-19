import type { InputManager } from './input/InputManager';

/** Servicios globales compartidos por todas las escenas. Se inicializan una sola vez en `main.ts`. */
export interface Services {
  input: InputManager;
  /** Estado del overlay de debug (F1). */
  debug: {
    visible: boolean;
    /** Líneas que la escena activa publica cada frame para el overlay. */
    lines: string[];
  };
}

let current: Services | null = null;

export function setServices(services: Services): void {
  current = services;
}

export function services(): Services {
  if (!current) throw new Error('Servicios no inicializados');
  return current;
}
