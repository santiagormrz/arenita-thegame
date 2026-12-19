/** Configuración global del juego. Nada de números mágicos sueltos por el código. */

/** Resolución interna (16:9). Se escala siempre en múltiplos enteros. */
export const GAME_WIDTH = 424;
export const GAME_HEIGHT = 240;

/** Frecuencia de la simulación. Todas las velocidades del juego están en px/frame a esta tasa. */
export const SIM_HZ = 60;

/** Pasos de simulación máximos por frame de render (evita la espiral de la muerte tras un tirón). */
export const MAX_STEPS_PER_FRAME = 5;

/** Tamaño de tile de colisión. */
export const TILE_SIZE = 16;

/** Color de fondo por defecto (fuera de los niveles). */
export const BACKGROUND_COLOR = '#101020';
