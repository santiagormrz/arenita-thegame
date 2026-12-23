import type Phaser from 'phaser';
import { GAME_WIDTH } from '../config';
import type { Arrival } from '../game/arrival';
import { formatClock } from '../game/clock';
import { pixelText, setPixelText } from './text';

const COLORS = { title: 0xffd23f, label: 0xffd39a, value: 0xffffff, hint: 0x9cd8ff } as const;
const TOP = 56;
const ROW = 12;
const LEFT = GAME_WIDTH / 2 - 90;
const RIGHT = GAME_WIDTH / 2 + 90;

type Fixed = Phaser.GameObjects.GameObject &
  Phaser.GameObjects.Components.ScrollFactor &
  Phaser.GameObjects.Components.Depth &
  Phaser.GameObjects.Components.Visible;

/** Tabla de puntaje al llegar a Santi: tiempo y bonus que se cuentan hacia el puntaje. */
export class TallyPanel {
  private readonly items: Fixed[] = [];
  private readonly title: Phaser.GameObjects.BitmapText;
  private readonly time: Phaser.GameObjects.BitmapText;
  private readonly timeBonus: Phaser.GameObjects.BitmapText;
  private readonly croquetaBonus: Phaser.GameObjects.BitmapText;
  private readonly score: Phaser.GameObjects.BitmapText;
  private readonly raceLabel: Phaser.GameObjects.BitmapText;
  private readonly race: Phaser.GameObjects.BitmapText;
  private readonly hint: Phaser.GameObjects.BitmapText;

  constructor(scene: Phaser.Scene, levelName: string) {
    const fixed = <T extends Fixed>(o: T): T => {
      o.setScrollFactor(0).setDepth(21);
      this.items.push(o);
      return o;
    };
    fixed(scene.add.rectangle(GAME_WIDTH / 2, TOP - 8, 200, ROW * 8 + 12, 0x1a1430, 0.82).setOrigin(0.5, 0).setStrokeStyle(1, 0xffd39a));
    this.title = fixed(pixelText(scene, GAME_WIDTH / 2, TOP, `${levelName.toUpperCase()}\n¡COMPLETO!`, COLORS.title).setOrigin(0.5, 0).setCenterAlign());
    const label = (row: number, text: string) => fixed(pixelText(scene, LEFT, TOP + ROW * row, text, COLORS.label));
    const value = (row: number) => fixed(pixelText(scene, RIGHT, TOP + ROW * row, '0', COLORS.value).setOrigin(1, 0));
    label(2.5, 'TIEMPO');
    label(3.5, 'BONUS TIEMPO');
    label(4.5, 'BONUS CROQUETAS');
    this.raceLabel = label(5.5, 'BONUS CARRERA');
    label(6.5, 'PUNTOS');
    this.time = value(2.5);
    this.timeBonus = value(3.5);
    this.croquetaBonus = value(4.5);
    this.race = value(5.5);
    this.score = value(6.5);
    this.hint = fixed(pixelText(scene, GAME_WIDTH / 2, TOP + ROW * 8 + 8, 'Saltá para seguir', COLORS.hint).setOrigin(0.5, 0));
    this.setVisible(false);
  }

  render(arrival: Arrival | null, score: number, ticks: number): void {
    const visible = arrival !== null && (arrival.phase === 'tally' || arrival.phase === 'done');
    this.setVisible(visible);
    if (!arrival || !visible) return;
    setPixelText(this.time, formatClock(arrival.timeFrames));
    setPixelText(this.timeBonus, String(arrival.timeLeft));
    setPixelText(this.croquetaBonus, String(arrival.croquetaLeft));
    setPixelText(this.score, String(score));
    // La fila de la carrera solo en el acto que tuvo carrera.
    this.raceLabel.setVisible(arrival.raced);
    this.race.setVisible(arrival.raced);
    setPixelText(this.race, arrival.raceBonus > 0 || arrival.raceLeft > 0 ? String(arrival.raceLeft) : 'PERDIDA');
    this.hint.setVisible(arrival.phase === 'done' && Math.floor(ticks / 30) % 2 === 0);
    this.title.setVisible(true);
  }

  private setVisible(v: boolean): void {
    for (const o of this.items) o.setVisible(v);
  }
}
