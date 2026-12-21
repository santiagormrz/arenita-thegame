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

/** Mantiene el canvas escalado en múltiplos enteros al redimensionar o cambiar a pantalla completa. */
export function installIntegerScaling(game: Phaser.Game): () => void {
  const apply = (): void => {
    const zoom = computeIntegerZoom(window.innerWidth, window.innerHeight);
    // El canvas ya tiene RENDER_SCALE píxeles por píxel del mundo.
    const canvasZoom = zoom / RENDER_SCALE;
    if (game.scale.zoom !== canvasZoom) game.scale.setZoom(canvasZoom);
    game.scale.refresh();
  };

  window.addEventListener('resize', apply);
  document.addEventListener('fullscreenchange', apply);
  apply();

  return () => {
    window.removeEventListener('resize', apply);
    document.removeEventListener('fullscreenchange', apply);
  };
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
