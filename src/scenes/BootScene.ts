import Phaser from 'phaser';
import { registerPixelFont } from '../art/registerFont';
import { SceneKey } from './keys';

/** Genera los recursos por código y arranca el juego. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SceneKey.Boot);
  }

  create(): void {
    registerPixelFont(this);
    this.scene.launch(SceneKey.Debug);
    this.scene.start(SceneKey.Sandbox);
  }
}
