import Phaser from 'phaser';
import { ALASKA_LAYOUT, alaskaSheet } from '../art/sprites/alaska';
import { ARENITA_LAYOUT, arenitaSheet } from '../art/sprites/arenita';
import { santiSheet } from '../art/sprites/santi';
import { frameAt, type SheetSpec } from '../art/spritesheet';
import { gameAudio, type GameAudio } from '../audio/audio';
import { GAME_HEIGHT, GAME_WIDTH, MAX_STEPS_PER_FRAME, SIM_HZ } from '../config';
import { FixedStepLoop } from '../core/FixedStepLoop';
import { useWorldCamera } from '../core/scaling';
import { services } from '../core/services';
import { Cutscene } from '../game/cutscene';
import { CUTSCENES } from '../game/cutscenes';
import { DialogBox } from '../ui/dialogBox';
import { ParallaxBackground } from '../ui/parallax';
import { SceneKey } from './keys';

const FADE_MS = 600;
/** Piso de granito del living. */
const FLOOR_Y = GAME_HEIGHT - 92;
/** Desde qué paso del guion se hace de noche y se duermen. */
const DUSK_STEP = 5;
/** Oscuridad de la noche (alfa del velo) y cuánto tarda en llegar (frames). */
const DUSK = { alpha: 0.45, frames: 240 } as const;

/** Escena final: las tres en el living, sobre la alfombra; se hace de noche y vienen los créditos. */
export class EndingScene extends Phaser.Scene {
  private loop!: FixedStepLoop;
  private cutscene!: Cutscene;
  private dialog!: DialogBox;
  private audio!: GameAudio;
  private ticks = 0;
  private dusk = 0;
  private leaving = false;
  private santi!: Phaser.GameObjects.Image;
  private arenita!: Phaser.GameObjects.Image;
  private alaska!: Phaser.GameObjects.Image;
  private veil!: Phaser.GameObjects.Rectangle;

  constructor() {
    super(SceneKey.Ending);
  }

  init(): void {
    this.ticks = 0;
    this.dusk = 0;
    this.leaving = false;
  }

  create(): void {
    useWorldCamera(this).setBackgroundColor(0x000000);
    new ParallaxBackground(this, 0, 'casa').update(0, 0);
    this.drawRoom();
    const cx = GAME_WIDTH / 2;
    this.santi = this.figure(santiSheet(), 'serve1', cx + 34, null).setFlipX(true);
    this.alaska = this.figure(alaskaSheet(), 'sit', cx - 62, ALASKA_LAYOUT.ground);
    this.arenita = this.figure(arenitaSheet(), 'sit0', cx - 14, ARENITA_LAYOUT.ground);
    this.veil = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1a1440, 0).setOrigin(0).setDepth(5);
    this.cutscene = new Cutscene(CUTSCENES.finale);
    this.dialog = new DialogBox(this);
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
    this.cutscene.step(p1.pressed('jump'));
    if (this.cutscene.index >= DUSK_STEP) this.dusk = Math.min(1, this.dusk + 1 / DUSK.frames);
    if (this.cutscene.done || p1.pressed('pause')) this.toCredits();
  }

  private toCredits(): void {
    this.leaving = true;
    this.cameras.main.fadeOut(FADE_MS * 2, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(SceneKey.Credits));
  }

  private renderState(): void {
    const sleepy = this.dusk > 0.3;
    const santi = santiSheet();
    const pet = santi.animations['pet'];
    this.santi.setFrame(sleepy || !pet ? 'serve1' : frameAt(pet, this.ticks));
    const cat = arenitaSheet().animations[sleepy ? 'sleep' : 'celebrate'];
    const dog = alaskaSheet().animations[sleepy ? 'sleep' : 'celebrate'];
    // Contentas: cada tanto se mueven; de noche, a dormir.
    if (cat) this.arenita.setFrame(sleepy ? frameAt(cat, this.ticks) : this.ticks % 200 < 30 ? frameAt(cat, this.ticks) : 'sit0');
    if (dog) this.alaska.setFrame(sleepy ? frameAt(dog, this.ticks) : this.ticks % 260 < 24 ? frameAt(dog, this.ticks) : 'sit');
    this.veil.setAlpha(this.dusk * DUSK.alpha);
    this.dialog.render(this.leaving ? null : this.cutscene, this.ticks);
  }

  /** Un personaje con los pies sobre la alfombra (`ground` = fila de los pies; null = el origen ya está en los pies). */
  private figure(sheet: SheetSpec, frame: string, x: number, ground: number | null): Phaser.GameObjects.Image {
    const density = sheet.density ?? 1;
    const oy = ground === null ? sheet.originY / sheet.frameHeight : (ground + 1) / sheet.frameHeight;
    return this.add
      .image(x, FLOOR_Y + 12, sheet.key, frame)
      .setOrigin(sheet.originX / sheet.frameWidth, oy)
      .setScale(1 / density)
      .setDepth(2);
  }

  /** El piso de granito, el sillón de atrás, la alfombra redonda y los platos de Alaska. */
  private drawRoom(): void {
    const g = this.add.graphics().setDepth(1);
    const ink = 0x2b1d2e;
    g.fillStyle(0xf2f2f0, 1).fillRect(0, FLOOR_Y, GAME_WIDTH, GAME_HEIGHT - FLOOR_Y);
    g.fillStyle(ink, 1).fillRect(0, FLOOR_Y, GAME_WIDTH, 1);
    for (let i = 0; i < 260; i++) {
      const x = (i * 97) % GAME_WIDTH;
      const y = FLOOR_Y + 3 + ((i * 53) % (GAME_HEIGHT - FLOOR_Y - 4));
      g.fillStyle(0x2b2b30, 1).fillRect(x, y, 1, 1);
    }
    for (let x = 0; x < GAME_WIDTH; x += 48) g.fillStyle(0xd0d0cc, 1).fillRect(x, FLOOR_Y + 1, 1, GAME_HEIGHT - FLOOR_Y);
    // Sillón contra la pared.
    const sx = GAME_WIDTH / 2 + 60;
    g.fillStyle(ink, 1).fillRoundedRect(sx - 1, FLOOR_Y - 45, 122, 42, 6);
    g.fillStyle(0x90a4c8, 1).fillRoundedRect(sx, FLOOR_Y - 44, 120, 26, 6);
    g.fillStyle(0xb8c8e0, 1).fillRect(sx + 4, FLOOR_Y - 42, 112, 4);
    g.fillStyle(0x6a80a8, 1).fillRoundedRect(sx + 12, FLOOR_Y - 24, 96, 12, 3);
    g.fillStyle(0x6a4028, 1).fillRect(sx + 2, FLOOR_Y - 12, 116, 6).fillRect(sx + 6, FLOOR_Y - 6, 4, 6).fillRect(sx + 110, FLOOR_Y - 6, 4, 6);
    // Alfombra tejida redonda, azul y marrón en anillos.
    const rx = GAME_WIDTH / 2 - 16;
    const ry = FLOOR_Y + 12;
    const rings = [0x4a74b8, 0x9a6a44, 0x4a74b8, 0x9a6a44, 0x7aa0d8];
    g.fillStyle(ink, 1).fillEllipse(rx, ry, 192, 26);
    rings.forEach((c, i) => g.fillStyle(c, 1).fillEllipse(rx, ry, 188 - i * 34, 23 - i * 4.4));
    // Platos de Alaska.
    const px = 46;
    g.fillStyle(ink, 1).fillEllipse(px, FLOOR_Y + 8, 22, 8).fillRect(px + 22, FLOOR_Y, 18, 11);
    g.fillStyle(0x4ab070, 1).fillEllipse(px, FLOOR_Y + 8, 20, 6);
    g.fillStyle(0xe8503f, 1).fillRect(px + 23, FLOOR_Y + 1, 16, 9);
  }
}
