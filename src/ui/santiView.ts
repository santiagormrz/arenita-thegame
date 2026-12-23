import type Phaser from 'phaser';
import { FOOT_SINK } from '../art/sprites/feet';
import { objectsSheet } from '../art/sprites/objects';
import { SANTI_SERVE_HAND, santiSheet } from '../art/sprites/santi';
import { frameAt } from '../art/spritesheet';
import { ARRIVAL, type Arrival } from '../game/arrival';
import { pixelText } from './text';

/** Santi saluda cuando Arenita está a esta distancia (px). */
const WAVE_DISTANCE = 320;
const SPEECH = '¡Ahí están mis chicas!';
const DEPTH = { santi: 0.5, bowl: 0.6, speech: 8 } as const;
/** Base del globo de diálogo sobre el piso: arriba de la cabeza de Santi (mide 72 px), sin taparle la cara. */
const SPEECH_BOTTOM = 78;

/**
 * Santi en la meta: espera, saluda al verlas llegar, se agacha a servir el tazón y las acaricia.
 * Mira hacia la izquierda (de donde llegan).
 */
export class SantiView {
  private readonly image: Phaser.GameObjects.Image;
  private readonly bowl: Phaser.GameObjects.Image;
  private readonly speech: Phaser.GameObjects.BitmapText;
  private readonly bubble: Phaser.GameObjects.Rectangle;

  constructor(
    scene: Phaser.Scene,
    private readonly x: number,
    private readonly floorY: number,
  ) {
    const sheet = santiSheet();
    this.image = scene.add
      .image(x, floorY + FOOT_SINK, sheet.key, 'idle0')
      .setOrigin(sheet.originX / sheet.frameWidth, sheet.originY / sheet.frameHeight)
      .setScale(1 / (sheet.density ?? 1))
      .setFlipX(true)
      .setDepth(DEPTH.santi);
    const objects = objectsSheet();
    this.bowl = scene.add
      .image(0, 0, objects.key, 'bowl4')
      .setOrigin(objects.originX / objects.frameWidth, objects.originY / objects.frameHeight)
      .setDepth(DEPTH.bowl)
      .setVisible(false);
    this.speech = pixelText(scene, x, floorY - SPEECH_BOTTOM - 2, SPEECH, 0x2a1c24).setOrigin(0.5, 1).setDepth(DEPTH.speech + 1);
    this.bubble = scene.add
      .rectangle(x, floorY - SPEECH_BOTTOM, this.speech.width + 8, this.speech.height + 5, 0xfff6e8)
      .setStrokeStyle(1, 0x2a1c24)
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.speech);
  }

  render(arrival: Arrival | null, leaderX: number, ticks: number): void {
    const sheet = santiSheet();
    let anim = 'idle';
    let t = ticks;
    if (arrival) {
      t = arrival.t;
      if (arrival.phase === 'brake') anim = 'wave';
      else if (arrival.phase === 'serve') anim = 'serve';
      else if (arrival.phase === 'eat') anim = 'serveHold';
      else if (arrival.phase === 'pet') anim = 'pet';
      else anim = 'wave';
    } else if (Math.abs(leaderX - this.x) < WAVE_DISTANCE) anim = 'wave';

    const frame = anim === 'serveHold' ? 'serve1' : frameAt(sheet.animations[anim] ?? { frames: ['idle0'], timing: { kind: 'fixed', frames: 60 }, loop: true }, t);
    this.image.setFrame(frame);

    // Tazón: en la mano mientras lo baja, después en el piso.
    const holding = arrival?.phase === 'serve' && !arrival.bowlDown;
    if (arrival && (holding || arrival.bowlDown)) {
      if (holding) {
        const hand = SANTI_SERVE_HAND[0] ?? [sheet.originX, sheet.originY];
        // El cuadro está espejado: la mano queda a la izquierda del origen.
        this.bowl.setPosition(this.x - (hand[0] - sheet.originX) / (sheet.density ?? 1), this.floorY - (sheet.originY - hand[1]) / (sheet.density ?? 1) + 6);
      } else this.bowl.setPosition(arrival.bowlX, this.floorY);
      // Se vacía mientras Arenita come.
      const eaten = arrival.phase === 'eat' ? Math.floor((arrival.t / ARRIVAL.eatFrames) * 4) : arrival.phase === 'serve' ? 0 : 4;
      this.bowl.setVisible(true).setFrame(`bowl${Math.max(0, 4 - eaten)}`);
    } else this.bowl.setVisible(false);

    const talking = arrival !== null && (arrival.phase === 'serve' || arrival.phase === 'eat');
    this.speech.setVisible(talking);
    this.bubble.setVisible(talking);
  }
}
