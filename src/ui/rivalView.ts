import type Phaser from 'phaser';
import { bossSheet } from '../art/sprites/boss';
import { FOOT_SINK, frameFeet } from '../art/sprites/feet';
import { RACE } from '../game/gameConstants';
import { rivalFrame, type Rival } from '../game/rival';
import { pixelText, setPixelText } from './text';
import { targetRotation } from '../entities/player/animator';

const DEPTH = 1.5;
const TAUNT_COLOR = 0xff9a7a;

/** El Jefe de la banda en la carrera de los techos, con su cartelito de burla si gana. */
export class RivalView {
  private readonly img: Phaser.GameObjects.Image;
  private readonly taunt: Phaser.GameObjects.BitmapText;
  private readonly feet = frameFeet(bossSheet());

  constructor(scene: Phaser.Scene) {
    this.img = scene.add.image(0, 0, bossSheet().key, 'jefe_idle').setDepth(DEPTH).setVisible(false);
    this.taunt = pixelText(scene, 0, 0, '', TAUNT_COLOR).setOrigin(0.5, 1).setDepth(DEPTH + 1).setVisible(false);
  }

  render(r: Rival | null, ticks: number): void {
    this.img.setVisible(r !== null);
    this.taunt.setVisible(false);
    if (!r) return;
    const p = r.body;
    const frame = rivalFrame(r, ticks);
    this.img.setFrame(frame);
    // Igual que Arenita: el piso está en y + heightRadius + 1.
    this.img.setPosition(Math.round(p.x), Math.round(p.y + p.heightRadius + 1 + FOOT_SINK - (this.feet.get(frame) ?? 0)));
    this.img.setFlipX(r.state === 'running' ? p.xsp >= 0 : false);
    this.img.setRotation(p.grounded ? (-targetRotation(p.angle) * Math.PI) / 180 : 0);
    if (r.won && r.finishedFor < RACE.tauntFrames) {
      setPixelText(this.taunt, '¡Llegué primero, gatita!');
      this.taunt.setPosition(Math.round(p.x), Math.round(p.y - 30)).setVisible(true);
    }
  }
}
