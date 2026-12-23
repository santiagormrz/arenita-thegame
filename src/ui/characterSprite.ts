import type Phaser from 'phaser';
import { frontPaw } from '../art/sprites/feet';
import { snorkelSheet } from '../art/sprites/snorkel';
import type { SheetSpec } from '../art/spritesheet';
import { PlayerAnimator, type AnimSource, type AnimView } from '../entities/player/animator';

/** Colgada, el cuerpo no queda a plomo: se inclina un poco hacia adelante (radianes). */
const HANG_LEAN = 0.35;

/** Adaptador fino: un personaje animado por `PlayerAnimator` dibujado con una imagen de Phaser. */
export class CharacterSprite {
  readonly image: Phaser.GameObjects.Image;
  readonly animator: PlayerAnimator;
  view: AnimView;
  /** Píxeles del dibujo por píxel del mundo. */
  private readonly density: number;
  /** Centro de la cabeza de cada cuadro, respecto del origen (unidades del mundo). */
  private readonly heads = new Map<string, readonly [number, number]>();
  /** Punta de las patas de adelante de cada cuadro, respecto del origen (de donde cuelga). */
  private readonly grips = new Map<string, readonly [number, number]>();
  private readonly snorkel: Phaser.GameObjects.Image | null;
  /** Grilla del snorkel (su densidad): se ubica en esa grilla para que no tiemble contra la cabeza. */
  private readonly snorkelGrid: number;

  /** `snorkel`: qué antiparras se pone bajo el agua (o ninguna). */
  constructor(scene: Phaser.Scene, sheet: SheetSpec, body: AnimSource, snorkel: 'cat' | 'dog' | null = null) {
    this.animator = new PlayerAnimator(sheet.animations);
    this.view = this.animator.step(body);
    this.density = sheet.density ?? 1;
    this.image = scene.add
      .image(0, 0, sheet.key, this.view.frame)
      .setOrigin(sheet.originX / sheet.frameWidth, sheet.originY / sheet.frameHeight)
      .setScale(1 / this.density);
    for (const f of sheet.frames) {
      const g = frontPaw(f.raster);
      if (g) this.grips.set(f.name, [(g[0] + 0.5) / this.density - sheet.originX / this.density, (g[1] + 0.5) / this.density - sheet.originY / this.density]);
      if (f.head) this.heads.set(f.name, [f.head[0] - sheet.originX / this.density, f.head[1] - sheet.originY / this.density]);
    }
    const sn = snorkelSheet();
    this.snorkelGrid = sn.density ?? 1;
    this.snorkel = snorkel
      ? scene.add
          .image(0, 0, sn.key, snorkel)
          .setOrigin(sn.originX / sn.frameWidth, sn.originY / sn.frameHeight)
          .setScale(1 / (sn.density ?? 1))
          .setVisible(false)
      : null;
  }

  /** Paso de simulación: elige animación y cuadro. */
  step(body: AnimSource, override: string | null = null): void {
    this.animator.override = override;
    this.view = this.animator.step(body);
  }

  /**
   * Dibuja en la posición física (pixel entero; al espejar, el origen cae un píxel del dibujo a la
   * izquierda). `grip`: si va colgada de las patas, de dónde (el dibujo se gira y cuelga de ahí).
   */
  render(x: number, y: number, underwater = false, grip: { x: number; y: number } | null = null): void {
    const v = this.view;
    const paw = this.grips.get(v.frame);
    if (v.animation === 'hang' && grip && paw) {
      this.renderHanging(grip, paw, underwater);
      return;
    }
    // En pendientes, el dibujo baja hasta tocar el piso (a lo largo de su eje rotado).
    const r = (v.rotation * Math.PI) / 180;
    const px = Math.floor(x + Math.sin(r) * v.sink) + (v.flipX ? 1 / this.density : 0);
    const py = Math.floor(y + Math.cos(r) * v.sink);
    const angle = (-v.rotation * Math.PI) / 180;
    this.image.setFrame(v.frame).setFlipX(v.flipX).setPosition(px, py).setRotation(angle);
    this.renderSnorkel(underwater, px, py, angle);
  }

  /** Colgada: el vector origen → patas apunta hacia arriba (un poco adelante) y las patas van en `grip`. */
  private renderHanging(grip: { x: number; y: number }, paw: readonly [number, number], underwater: boolean): void {
    const v = this.view;
    const dir = v.flipX ? -1 : 1;
    const gx = paw[0] * dir;
    const gy = paw[1];
    const target = -Math.PI / 2 + dir * HANG_LEAN;
    const angle = target - Math.atan2(gy, gx);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const px = Math.round(grip.x - (gx * cos - gy * sin)) + (v.flipX ? 1 / this.density : 0);
    const py = Math.round(grip.y - (gx * sin + gy * cos));
    this.image.setFrame(v.frame).setFlipX(v.flipX).setPosition(px, py).setRotation(angle);
    this.renderSnorkel(underwater, px, py, angle);
  }

  /** Redondea a la grilla del snorkel (así la antiparra no salta un píxel según el cuadro). */
  private snap(v: number): number {
    return Math.round(v * this.snorkelGrid) / this.snorkelGrid;
  }

  /** Antiparras y snorkel sobre la cabeza (si el cuadro tiene cabeza a la vista). */
  private renderSnorkel(underwater: boolean, px: number, py: number, angle: number): void {
    if (!this.snorkel) return;
    const head = this.heads.get(this.view.frame);
    const show = underwater && head !== undefined && this.image.visible;
    this.snorkel.setVisible(show);
    if (!show) return;
    const ox = this.view.flipX ? -head[0] : head[0];
    const oy = head[1];
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    this.snorkel
      .setFlipX(this.view.flipX)
      .setRotation(angle)
      .setDepth(this.image.depth + 0.5)
      .setPosition(px + this.snap(ox * cos - oy * sin), py + this.snap(ox * sin + oy * cos));
  }
}
