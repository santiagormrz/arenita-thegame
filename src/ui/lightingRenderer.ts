import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import type { ZoneLighting } from '../art/fx/zoneLighting';

/**
 * Por encima de todo lo del mundo (agua incluida) y debajo del globo de Santi, el HUD y los carteles:
 * primero el tono de la zona, después el resplandor de las luces (que suma y "atraviesa" el tono),
 * y por último el viñeteado.
 */
export const LIGHT_DEPTH = { grade: 7.6, glow: 7.7, vignette: 7.95 } as const;

const GLOW_KEY = 'fx-glow';
const VIGNETTE_KEY = 'fx-vignette';
/** Lado de la textura del resplandor (px); se escala al radio de cada zona. */
const GLOW_SIZE = 64;

/** Resplandor redondo y suave (blanco; se tiñe con el color de la zona). */
function glowTexture(scene: Phaser.Scene): string {
  if (scene.textures.exists(GLOW_KEY)) return GLOW_KEY;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = GLOW_SIZE;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(GLOW_SIZE / 2, GLOW_SIZE / 2, 0, GLOW_SIZE / 2, GLOW_SIZE / 2, GLOW_SIZE / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.15)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, GLOW_SIZE, GLOW_SIZE);
  }
  scene.textures.addCanvas(GLOW_KEY, canvas)?.setFilter(Phaser.Textures.FilterMode.LINEAR);
  return GLOW_KEY;
}

/** Esquinas oscuras: transparente en el medio, negro hacia los bordes (alfa 1; se regula con `alpha`). */
function vignetteTexture(scene: Phaser.Scene): string {
  if (scene.textures.exists(VIGNETTE_KEY)) return VIGNETTE_KEY;
  const canvas = document.createElement('canvas');
  canvas.width = GAME_WIDTH;
  canvas.height = GAME_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const g = ctx.createRadialGradient(cx, cy, GAME_HEIGHT * 0.45, cx, cy, Math.hypot(cx, cy));
    g.addColorStop(0, 'rgba(10,6,20,0)');
    g.addColorStop(1, 'rgba(10,6,20,1)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  }
  scene.textures.addCanvas(VIGNETTE_KEY, canvas)?.setFilter(Phaser.Textures.FilterMode.LINEAR);
  return VIGNETTE_KEY;
}

interface View {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Luz de la zona: tono, resplandores en las luces de la decoración y viñeteado. */
export class LightingRenderer {
  private readonly glows: Phaser.GameObjects.Image[];
  private readonly radius: number;

  constructor(scene: Phaser.Scene, light: ZoneLighting, points: readonly { x: number; y: number }[]) {
    scene.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, light.grade)
      .setOrigin(0)
      .setScrollFactor(0)
      .setBlendMode(Phaser.BlendModes.MULTIPLY)
      .setDepth(LIGHT_DEPTH.grade);
    const glow = glowTexture(scene);
    this.radius = light.glow.radius;
    this.glows = points.map((p) =>
      scene.add
        .image(p.x, p.y, glow)
        .setScale((light.glow.radius * 2) / GLOW_SIZE)
        .setTint(light.glow.color)
        .setAlpha(light.glow.alpha)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(LIGHT_DEPTH.glow),
    );
    scene.add.image(0, 0, vignetteTexture(scene)).setOrigin(0).setScrollFactor(0).setAlpha(light.vignette).setDepth(LIGHT_DEPTH.vignette);
  }

  /** Solo se dibujan los resplandores que caen en pantalla. */
  render(view: View): void {
    const r = this.radius;
    for (const g of this.glows) g.setVisible(g.x > view.x - r && g.x < view.x + view.width + r && g.y > view.y - r && g.y < view.y + view.height + r);
  }
}
