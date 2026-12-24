import Phaser from 'phaser';
import { FOOT_SINK } from '../art/sprites/feet';
import { ALASKA_LAYOUT, alaskaSheet } from '../art/sprites/alaska';
import { ARENITA_LAYOUT, arenitaSheet } from '../art/sprites/arenita';
import { frameAt, type SheetSpec } from '../art/spritesheet';
import { gameAudio, type GameAudio } from '../audio/audio';
import { GAME_HEIGHT, GAME_WIDTH, MAX_STEPS_PER_FRAME, SIM_HZ } from '../config';
import { FixedStepLoop } from '../core/FixedStepLoop';
import { useWorldCamera } from '../core/scaling';
import { services } from '../core/services';
import { CREDITS, CreditsRoll, type CreditKind } from '../game/credits';
import { pixelText } from '../ui/text';
import { SceneKey } from './keys';

const FADE_MS = 600;
const PRESS_BLINK = 32;
/** Las dos corren abajo, sobre una franja de vereda que pasa. */
const RUNNER_Y = GAME_HEIGHT - 14;
/** Los renglones aparecen y desaparecen por arriba de las corredoras. */
const TEXT_BOTTOM = GAME_HEIGHT - 56;
const COLORS: Readonly<Record<CreditKind, number>> = { title: 0xffd39a, head: 0x9cd8ff, name: 0xfff6e8, gap: 0 };

/** Créditos: suben los renglones mientras Arenita y Alaska corren abajo. Salto acelera; al final vuelve al título. */
export class CreditsScene extends Phaser.Scene {
  private loop!: FixedStepLoop;
  private roll!: CreditsRoll;
  private lines: Phaser.GameObjects.BitmapText[] = [];
  private press!: Phaser.GameObjects.BitmapText;
  private arenita!: Phaser.GameObjects.Image;
  private alaska!: Phaser.GameObjects.Image;
  private street!: Phaser.GameObjects.Graphics;
  private audio!: GameAudio;
  private ticks = 0;
  private leaving = false;

  constructor() {
    super(SceneKey.Credits);
  }

  init(): void {
    this.ticks = 0;
    this.leaving = false;
    this.lines = [];
  }

  create(): void {
    useWorldCamera(this).setBackgroundColor(0x1a1430);
    this.roll = new CreditsRoll(CREDITS, TEXT_BOTTOM);
    for (const l of CREDITS) {
      const t = pixelText(this, GAME_WIDTH / 2, 0, l.text, COLORS[l.kind]).setOrigin(0.5, 0).setCenterAlign();
      if (l.kind === 'title') t.setScale(2);
      this.lines.push(t);
    }
    this.street = this.add.graphics().setDepth(1);
    this.arenita = this.runner(arenitaSheet(), GAME_WIDTH / 2 + 30, ARENITA_LAYOUT.ground);
    this.alaska = this.runner(alaskaSheet(), GAME_WIDTH / 2 - 30, ALASKA_LAYOUT.ground);
    this.press = pixelText(this, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 28, services().touch.active() ? 'Tocá Saltar' : 'Apretá Saltar', 0xffffff).setOrigin(0.5).setVisible(false);
    this.audio = gameAudio(this.sound instanceof Phaser.Sound.WebAudioSoundManager ? this.sound.context : null);
    this.cameras.main.fadeIn(FADE_MS, 0, 0, 0);
    this.loop = new FixedStepLoop(SIM_HZ, MAX_STEPS_PER_FRAME, () => this.step());
    this.renderState();
  }

  override update(_time: number, delta: number): void {
    this.loop.advance(delta);
    this.renderState();
  }

  private step(): void {
    const { input } = services();
    input.poll();
    this.ticks++;
    this.audio.song(this.leaving ? null : 'ending');
    if (this.leaving) return;
    const p1 = input.player(0);
    this.roll.step(p1.held('jump'));
    if (p1.pressed('pause') || (this.roll.done && p1.pressed('jump'))) {
      this.leaving = true;
      this.cameras.main.fadeOut(FADE_MS, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(SceneKey.Title));
    }
  }

  private renderState(): void {
    this.lines.forEach((t, i) => {
      const y = Math.round(this.roll.lineY(i));
      t.setY(y).setVisible(y > -30 && y < TEXT_BOTTOM);
    });
    this.press.setVisible(this.roll.done && Math.floor(this.ticks / PRESS_BLINK) % 2 === 0);
    // Vereda que pasa y las dos corriendo.
    const g = this.street.clear();
    g.fillStyle(0xf2f2f0, 1).fillRect(0, RUNNER_Y, GAME_WIDTH, GAME_HEIGHT - RUNNER_Y);
    g.fillStyle(0x2b1d2e, 1).fillRect(0, RUNNER_Y, GAME_WIDTH, 1);
    const off = (this.ticks * 3) % 32;
    for (let x = -off; x < GAME_WIDTH; x += 32) g.fillStyle(0xc8c8c4, 1).fillRect(x, RUNNER_Y + 1, 1, GAME_HEIGHT - RUNNER_Y);
    const cat = arenitaSheet().animations['run'];
    const dog = alaskaSheet().animations['run'];
    if (cat) this.arenita.setFrame(frameAt({ ...cat, timing: { kind: 'fixed', frames: 4 } }, this.ticks));
    if (dog) this.alaska.setFrame(frameAt({ ...dog, timing: { kind: 'fixed', frames: 4 } }, this.ticks));
  }

  private runner(sheet: SheetSpec, x: number, ground: number): Phaser.GameObjects.Image {
    const density = sheet.density ?? 1;
    return this.add
      .image(x, RUNNER_Y + 1 + FOOT_SINK, sheet.key, 'stand')
      .setOrigin(sheet.originX / sheet.frameWidth, (ground + 1) / sheet.frameHeight)
      .setScale(1 / density)
      .setDepth(2);
  }
}
