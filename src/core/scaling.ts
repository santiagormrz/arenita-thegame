import type Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';

/** Mayor zoom entero que entra en el viewport (mínimo 1). */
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
    if (game.scale.zoom !== zoom) game.scale.setZoom(zoom);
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
