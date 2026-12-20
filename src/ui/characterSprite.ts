import type Phaser from 'phaser';
import type { SheetSpec } from '../art/spritesheet';
import { PlayerAnimator, type AnimSource, type AnimView } from '../entities/player/animator';

/** Adaptador fino: un personaje animado por `PlayerAnimator` dibujado con una imagen de Phaser. */
export class CharacterSprite {
  readonly image: Phaser.GameObjects.Image;
  readonly animator: PlayerAnimator;
  view: AnimView;

  constructor(scene: Phaser.Scene, sheet: SheetSpec, body: AnimSource) {
    this.animator = new PlayerAnimator(sheet.animations);
    this.view = this.animator.step(body);
    this.image = scene.add
      .image(0, 0, sheet.key, this.view.frame)
      .setOrigin(sheet.originX / sheet.frameWidth, sheet.originY / sheet.frameHeight);
  }

  /** Paso de simulación: elige animación y cuadro. */
  step(body: AnimSource, override: string | null = null): void {
    this.animator.override = override;
    this.view = this.animator.step(body);
  }

  /** Dibuja en la posición física (pixel entero; al espejar el origen cae un píxel a la izquierda). */
  render(x: number, y: number): void {
    const v = this.view;
    this.image
      .setFrame(v.frame)
      .setFlipX(v.flipX)
      .setPosition(Math.floor(x) + (v.flipX ? 1 : 0), Math.floor(y))
      .setRotation((-v.rotation * Math.PI) / 180);
  }
}
