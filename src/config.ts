/** Configuración global del juego. Nada de números mágicos sueltos por el código. */

/** Resolución interna (16:9). Se escala siempre en múltiplos enteros. */
export const GAME_WIDTH = 424;
export const GAME_HEIGHT = 240;

/**
 * El canvas tiene el doble de píxeles que el mundo: la cámara dibuja con zoom 2. El escenario
 * se ve igual (cada píxel del mundo son 2×2), pero los personajes tienen el doble de detalle
 * (se dibujan a 2× y se muestran a escala 0,5).
 */
export const RENDER_SCALE = 2;
export const CANVAS_WIDTH = GAME_WIDTH * RENDER_SCALE;
export const CANVAS_HEIGHT = GAME_HEIGHT * RENDER_SCALE;

/** Frecuencia de la simulación. Todas las velocidades del juego están en px/frame a esta tasa. */
export const SIM_HZ = 60;

/** Pasos de simulación máximos por frame de render (evita la espiral de la muerte tras un tirón). */
export const MAX_STEPS_PER_FRAME = 5;

/** Tamaño de tile de colisión. */
export const TILE_SIZE = 16;

/** Color de fondo por defecto (fuera de los niveles). */
/**
 * Etapa de pruebas: todos los actos se pueden elegir desde el menú sin haber terminado el anterior.
 * El guardado sigue anotando lo terminado; poner en false cuando esté todo probado.
 */
export const UNLOCK_ALL_ACTS = true;

export const BACKGROUND_COLOR = '#101020';
