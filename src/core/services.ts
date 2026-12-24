import type { SaveData } from '../game/save';
import type { InputManager } from './input/InputManager';

/** Servicios globales compartidos por todas las escenas. Se inicializan una sola vez en `main.ts`. */
export interface Services {
  input: InputManager;
  /** Progreso, récords y opciones (se guardan con `persist`). */
  profile: { data: SaveData; persist(): void };
  /** Pantalla completa: el navegador solo la deja pedir desde un evento del usuario. */
  fullscreen: {
    toggle(): void;
    active(): boolean;
    /** Con controles táctiles: prende (en el próximo toque) o apaga la pantalla completa. */
    want(on: boolean): void;
  };
  /** Se juega con los controles táctiles (celular o tablet): los textos nombran botones en vez de teclas. */
  touch: { active(): boolean };
  /** Vuelve a calcular el tamaño en pantalla (al cambiar "Píxeles exactos"). */
  display: { refresh(): void };
  /** Estado del overlay de debug (F1). */
  debug: {
    visible: boolean;
    /** Líneas que la escena activa publica cada frame para el overlay. */
    lines: string[];
    /** Modo vuelo libre (F2). */
    fly: boolean;
    /** Pedido de reinicio del nivel (R), lo consume la escena. */
    resetRequested: boolean;
    /** Pedido de ir a la entrada del jefe (F4), lo consume la escena. */
    bossRequested: boolean;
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
