import type Phaser from 'phaser';
import { FONT_CELL_W, wrapText } from '../art/font';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import type { Cutscene, Speaker } from '../game/cutscene';
import { SPEAKER_NAMES } from '../game/cutscenes';
import { pixelText, setPixelText } from './text';

/** Caja de diálogo abajo de la pantalla y carteles a pantalla completa para las escenas cortas. */
const BOX = { margin: 8, height: 50, pad: 7, depth: 30 } as const;
const SPEAKER_COLORS: Readonly<Record<Speaker, number>> = {
  aspiradora: 0x9cf0d0,
  santi: 0x9cd8ff,
  arenita: 0xffd39a,
  alaska: 0xd8c8ff,
  jefe: 0xff9a7a,
  narrador: 0xffffff,
};
const TEXT_COLOR = 0xffffff;
const NARRATOR_COLOR = 0xffe6c0;
const HINT_BLINK = 24;

export class DialogBox {
  private readonly box: Phaser.GameObjects.Rectangle;
  private readonly name: Phaser.GameObjects.BitmapText;
  private readonly text: Phaser.GameObjects.BitmapText;
  private readonly hint: Phaser.GameObjects.BitmapText;
  private readonly shade: Phaser.GameObjects.Rectangle;
  private readonly title: Phaser.GameObjects.BitmapText;
  private readonly subtitle: Phaser.GameObjects.BitmapText;
  /** Texto cortado en renglones de la línea actual (se calcula una vez por línea). */
  private wrapped = '';
  private wrappedFor = -1;
  private readonly maxChars: number;

  constructor(scene: Phaser.Scene) {
    const w = GAME_WIDTH - BOX.margin * 2;
    const top = GAME_HEIGHT - BOX.margin - BOX.height;
    const fixed = <T extends Phaser.GameObjects.Components.ScrollFactor & Phaser.GameObjects.Components.Depth>(o: T, d = 0): T => {
      o.setScrollFactor(0).setDepth(BOX.depth + d);
      return o;
    };
    this.shade = fixed(scene.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x120c20, 0.9).setOrigin(0, 0), -1);
    this.title = fixed(pixelText(scene, GAME_WIDTH / 2, GAME_HEIGHT / 2 - 10, '', 0xffd23f).setOrigin(0.5).setCenterAlign());
    this.subtitle = fixed(pixelText(scene, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 8, '', 0x9cd8ff).setOrigin(0.5).setCenterAlign());
    this.box = fixed(scene.add.rectangle(BOX.margin, top, w, BOX.height, 0x1a1430, 0.88).setOrigin(0, 0).setStrokeStyle(1, 0xffd39a));
    this.name = fixed(pixelText(scene, BOX.margin + BOX.pad, top + BOX.pad, ''), 1);
    this.text = fixed(pixelText(scene, BOX.margin + BOX.pad, top + BOX.pad + 11, '', TEXT_COLOR), 1);
    this.hint = fixed(pixelText(scene, BOX.margin + w - BOX.pad, top + BOX.height - BOX.pad, '>', 0xffd39a).setOrigin(1, 1), 1);
    this.maxChars = Math.floor((w - BOX.pad * 2) / FONT_CELL_W);
    this.hide();
  }

  private hide(): void {
    for (const o of [this.box, this.name, this.text, this.hint, this.shade, this.title, this.subtitle]) o.setVisible(false);
    this.wrappedFor = -1;
  }

  render(c: Cutscene | null, ticks: number): void {
    const step = c?.current ?? null;
    if (!c || !step) {
      this.hide();
      return;
    }
    const isCard = step.kind === 'card';
    this.shade.setVisible(isCard);
    this.title.setVisible(isCard);
    this.subtitle.setVisible(isCard);
    const isLine = step.kind === 'say';
    for (const o of [this.box, this.name, this.text]) o.setVisible(isLine);
    this.hint.setVisible(isLine && c.lineComplete && Math.floor(ticks / HINT_BLINK) % 2 === 0);
    if (step.kind === 'card') {
      setPixelText(this.title, step.title);
      setPixelText(this.subtitle, step.subtitle ?? '');
      return;
    }
    if (step.kind !== 'say') return;
    if (this.wrappedFor !== c.index) {
      this.wrapped = wrapText(step.text, this.maxChars);
      this.wrappedFor = c.index;
      const name = SPEAKER_NAMES[step.speaker];
      setPixelText(this.name, name);
      this.name.setTint(SPEAKER_COLORS[step.speaker]);
      // El narrador no tiene nombre: el texto sube al primer renglón.
      this.text.setY(this.name.y + (name ? 11 : 0));
      this.text.setTint(name ? TEXT_COLOR : NARRATOR_COLOR);
    }
    setPixelText(this.text, this.wrapped.slice(0, c.visibleText.length));
  }
}
