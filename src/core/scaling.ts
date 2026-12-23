import type Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE } from '../config';

/** Mayor zoom entero (en píxeles del mundo) que entra en el viewport (mínimo 1). */
export function computeIntegerZoom(
  viewportWidth: number,
  viewportHeight: number,
  gameWidth = GAME_WIDTH,
  gameHeight = GAME_HEIGHT,
): number {
  const zoom = Math.floor(Math.min(viewportWidth / gameWidth, viewportHeight / gameHeight));
  return Math.max(1, zoom);
}

/**
 * Zoom (en píxeles del mundo) que llena el viewport sin deformar: la pantalla queda entera con
 * bordes solo de un lado si la proporción no coincide. Los píxeles pueden medir 4 o 5 en pantalla.
 */
export function computeFitZoom(
  viewportWidth: number,
  viewportHeight: number,
  gameWidth = GAME_WIDTH,
  gameHeight = GAME_HEIGHT,
): number {
  return Math.max(MIN_FIT_ZOOM, Math.min(viewportWidth / gameWidth, viewportHeight / gameHeight));
}

/** Zoom mínimo al llenar (ventanas muy chicas). */
const MIN_FIT_ZOOM = 0.5;

/** Zoom según la opción: píxeles exactos (múltiplos enteros, con bordes) o llenar la pantalla. */
export function computeZoom(viewportWidth: number, viewportHeight: number, pixelPerfect: boolean): number {
  return pixelPerfect ? computeIntegerZoom(viewportWidth, viewportHeight) : computeFitZoom(viewportWidth, viewportHeight);
}

/**
 * Mantiene el canvas escalado al redimensionar o cambiar a pantalla completa. Devuelve la
 * función que lo recalcula (para cuando cambia la opción).
 */
export function installScaling(game: Phaser.Game, pixelPerfect: () => boolean): () => void {
  const apply = (): void => {
    const zoom = computeZoom(window.innerWidth, window.innerHeight, pixelPerfect());
    // El canvas ya tiene RENDER_SCALE píxeles por píxel del mundo.
    const canvasZoom = zoom / RENDER_SCALE;
    if (game.scale.zoom !== canvasZoom) game.scale.setZoom(canvasZoom);
    game.scale.refresh();
  };

  window.addEventListener('resize', apply);
  document.addEventListener('fullscreenchange', apply);
  apply();
  return apply;
}

/** Cámara de una escena en coordenadas del mundo: zoom RENDER_SCALE desde la esquina. */
export function useWorldCamera(scene: Phaser.Scene): Phaser.Cameras.Scene2D.Camera {
  return scene.cameras.main.setOrigin(0, 0).setZoom(RENDER_SCALE);
}

/**
 * Phaser calcula la vista de la cámara (`worldView`) como si el origen estuviera en el centro;
 * con origen (0, 0) y zoom, el recorte de tiles queda corrido media pantalla. Se compensa
 * ampliando el margen de recorte de cada capa de tiles.
 */
export function fixTileCulling(layer: Phaser.Tilemaps.TilemapLayer, tileSize: number): Phaser.Tilemaps.TilemapLayer {
  layer.setCullPadding(Math.ceil(GAME_WIDTH / 2 / tileSize) + 1, Math.ceil(GAME_HEIGHT / 2 / tileSize) + 1);
  return layer;
}
