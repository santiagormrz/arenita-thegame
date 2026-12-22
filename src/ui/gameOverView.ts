import type Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import type { GameOverScreen } from '../game/run';
import { pixelText, setPixelText } from './text';

const DEPTH = 45;
const COLORS = { shade: 0x0c0818, title: 0xff8a7a, count: 0xffd23f, text: 0xffffff, hint: 0x9cd8ff } as const;
const HINT_BLINK = 24;

/** "¿Continuar?" con cuenta regresiva, o "Fin del juego". */
export class GameOverView {
  private readonly shade: Phaser.GameObjects.Rectangle;
  private readonly title: Phaser.GameObjects.BitmapText;
  private readonly count: Phaser.GameObjects.BitmapText;
  private readonly info: Phaser.GameObjects.BitmapText;
  private readonly hint: Phaser.GameObjects.BitmapText;

  constructor(scene: Phaser.Scene) {
    const fixed = <T extends Phaser.GameObjects.Components.ScrollFactor & Phaser.GameObjects.Components.Depth>(o: T): T => {
      o.setScrollFactor(0).setDepth(DEPTH);
      return o;
    };
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    this.shade = fixed(scene.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, COLORS.shade, 0.82).setOrigin(0, 0));
    this.title = fixed(pixelText(scene, cx, cy - 40, '', COLORS.title).setOrigin(0.5).setScale(3));
    this.count = fixed(pixelText(scene, cx, cy + 2, '', COLORS.count).setOrigin(0.5).setScale(4));
    this.info = fixed(pixelText(scene, cx, cy + 34, '', COLORS.text).setOrigin(0.5));
    this.hint = fixed(pixelText(scene, cx, cy + 50, '', COLORS.hint).setOrigin(0.5));
  }

  render(g: GameOverScreen | null, ticks: number): void {
    for (const o of [this.shade, this.title, this.count, this.info, this.hint]) o.setVisible(g !== null);
    if (!g) return;
    if (g.offersContinue) {
      setPixelText(this.title, '¿Continuar?');
      setPixelText(this.count, String(g.countdown));
      setPixelText(this.info, g.continues === 1 ? 'Te queda 1 continue' : `Te quedan ${g.continues} continues`);
      setPixelText(this.hint, 'Saltar = sí');
    } else {
      setPixelText(this.title, '¡Fin del juego!');
      setPixelText(this.count, '');
      setPixelText(this.info, 'Arenita y Alaska vuelven a intentarlo');
      setPixelText(this.hint, '');
    }
    this.hint.setVisible(this.hint.visible && Math.floor(ticks / HINT_BLINK) % 2 === 0);
  }
}
