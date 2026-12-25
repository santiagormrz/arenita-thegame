import Phaser from 'phaser';
import { computeOcclusion } from '../art/tiles/ambientOcclusion';
import type { TileCollisionMap } from '../physics/collision/TileCollisionMap';
import { Layer } from '../physics/collision/types';

/** Entre la decoración de atrás y el suelo: oscurece el aire, no tapa el terreno ni a los personajes. */
export const OCCLUSION_DEPTH = -2.3;

/**
 * Hornea la oclusión ambiental del nivel en una textura chica (una celda por píxel) y la muestra
 * agrandada con filtro suave: el degradé queda liso aunque el resto sea pixel art.
 */
export function renderOcclusion(scene: Phaser.Scene, map: TileCollisionMap, key: string): Phaser.GameObjects.Image | null {
  const grid = computeOcclusion((x, y) => map.isSolid(x, y, Layer.A, 'down'), map.width, map.height);
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const canvas = document.createElement('canvas');
  canvas.width = grid.cols;
  canvas.height = grid.rows;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(grid.cols, grid.rows);
  // Negro con algo de violeta: las sombras quedan del color del ambiente, no grises.
  for (let i = 0; i < grid.alpha.length; i++) {
    img.data[i * 4] = 18;
    img.data[i * 4 + 1] = 10;
    img.data[i * 4 + 2] = 32;
    img.data[i * 4 + 3] = grid.alpha[i] ?? 0;
  }
  ctx.putImageData(img, 0, 0);
  const texture = scene.textures.addCanvas(key, canvas);
  texture?.setFilter(Phaser.Textures.FilterMode.LINEAR);
  return scene.add.image(0, 0, key).setOrigin(0).setScale(grid.cell).setDepth(OCCLUSION_DEPTH);
}
