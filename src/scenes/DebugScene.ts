import Phaser from 'phaser';
import { GAME_WIDTH, RENDER_SCALE } from '../config';
import { useWorldCamera } from '../core/scaling';
import { services } from '../core/services';
import { pixelText, setPixelText } from '../ui/text';
import { SceneKey } from './keys';

/** Overlay de debug (F1), corre siempre encima de la escena de juego. */
export class DebugScene extends Phaser.Scene {
  private text!: Phaser.GameObjects.BitmapText;
  private backdrop!: Phaser.GameObjects.Rectangle;

  constructor() {
    super(SceneKey.Debug);
  }

  create(): void {
    useWorldCamera(this);
    this.backdrop = this.add.rectangle(GAME_WIDTH - 2, 2, 10, 10, 0x000000, 0.6).setOrigin(1, 0);
    this.text = pixelText(this, GAME_WIDTH - 4, 4, '', 0x9cff9c).setOrigin(1, 0);
  }

  override update(): void {
    const { debug } = services();
    this.text.setVisible(debug.visible);
    this.backdrop.setVisible(debug.visible);
    if (!debug.visible) return;

    const fps = this.game.loop.actualFps.toFixed(0);
    setPixelText(this.text, [`FPS ${fps}`, `ZOOM ×${this.scale.zoom * RENDER_SCALE}`, ...debug.lines].join('\n'));
    this.backdrop.setSize(this.text.width + 4, this.text.height + 4);
    this.scene.bringToTop();
  }
}
