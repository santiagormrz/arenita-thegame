import type Phaser from 'phaser';
import { GAME_WIDTH } from '../config';
import { pixelText, setPixelText } from './text';

/** Cartel de entrada al acto: una franja con la zona y el acto que entra y sale de costado (frames). */
const CARD = { enter: 18, hold: 120, leave: 18, y: 62, height: 40, depth: 25 } as const;
const COLORS = { band: 0x1a1430, edge: 0xffd39a, zone: 0xffd39a, act: 0x9cd8ff } as const;

export class TitleCard {
  private readonly band: Phaser.GameObjects.Rectangle;
  private readonly edge: Phaser.GameObjects.Rectangle;
  private readonly zone: Phaser.GameObjects.BitmapText;
  private readonly act: Phaser.GameObjects.BitmapText;

  /** `title`: "Zona · Acto N" (lo que va después del punto medio sale en la segunda línea). */
  constructor(scene: Phaser.Scene, title: string) {
    const [zone = title, act = ''] = title.split('·').map((t) => t.trim());
    const fixed = <T extends Phaser.GameObjects.Components.ScrollFactor & Phaser.GameObjects.Components.Depth>(o: T, d = 0): T => {
      o.setScrollFactor(0).setDepth(CARD.depth + d);
      return o;
    };
    this.band = fixed(scene.add.rectangle(0, CARD.y, GAME_WIDTH, CARD.height, COLORS.band, 0.9).setOrigin(0, 0));
    this.edge = fixed(scene.add.rectangle(0, CARD.y + CARD.height, GAME_WIDTH, 2, COLORS.edge).setOrigin(0, 0));
    this.zone = fixed(pixelText(scene, 0, CARD.y + 6, '', COLORS.zone).setScale(2), 1);
    this.act = fixed(pixelText(scene, 0, CARD.y + 26, '', COLORS.act), 1);
    setPixelText(this.zone, zone);
    setPixelText(this.act, act);
  }

  /** `t`: frames desde que arrancó el acto. */
  render(t: number): void {
    const total = CARD.enter + CARD.hold + CARD.leave;
    const visible = t < total;
    for (const o of [this.band, this.edge, this.zone, this.act]) o.setVisible(visible);
    if (!visible) return;
    // Entra desde la izquierda y sale hacia la derecha (con aceleración suave).
    let offset = 0;
    if (t < CARD.enter) offset = -GAME_WIDTH * (1 - t / CARD.enter) ** 2;
    else if (t >= CARD.enter + CARD.hold) offset = GAME_WIDTH * ((t - CARD.enter - CARD.hold) / CARD.leave) ** 2;
    const x = Math.round(offset);
    this.band.setX(x);
    this.edge.setX(x);
    this.zone.setX(x + 40);
    this.act.setX(x + 40 + Math.round(this.zone.width) - Math.round(this.act.width));
  }
}
