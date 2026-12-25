import Phaser from 'phaser';
import { FOOT_SINK } from '../art/sprites/feet';
import { ALASKA_LAYOUT, alaskaSheet } from '../art/sprites/alaska';
import { ARENITA_LAYOUT, arenitaSheet } from '../art/sprites/arenita';
import type { SheetSpec } from '../art/spritesheet';
import { gameAudio, type GameAudio } from '../audio/audio';
import { BACKGROUND_COLOR, GAME_HEIGHT, GAME_WIDTH, MAX_STEPS_PER_FRAME, SIM_HZ, UNLOCK_ALL_ACTS } from '../config';
import { FixedStepLoop } from '../core/FixedStepLoop';
import { useWorldCamera } from '../core/scaling';
import { services } from '../core/services';
import { formatClock } from '../game/clock';
import { Menu, MenuRepeat, type MenuEvent, type MenuItem } from '../game/menu';
import { newRun } from '../game/run';
import { isUnlocked } from '../game/save';
import { ACT_ORDER, FINAL_ACT, firstPlay, FIRST_LEVEL, levelEntry, SANDBOX_LEVEL, TUTORIAL_LEVEL, ZONES } from '../levels/catalog';
import { ensureBalloonArt, YARN_COLORS } from '../ui/balloonArt';
import { MenuView } from '../ui/menuView';
import { OptionsFlow } from '../ui/optionsFlow';
import { ParallaxBackground } from '../ui/parallax';
import { pixelText } from '../ui/text';
import type { GameSceneData } from './GameScene';
import { SceneKey } from './keys';

/** Cuánto se mueve el fondo por paso (px del mundo). */
const SCROLL_SPEED = 0.6;
/** Y de la cámara del fondo (la misma referencia que en el acto). */
const BACKDROP_Y = 0;
const PRESS_BLINK = 32;
/** Espacio entre las palabras del logo (px). */
const LOGO_GAP = 8;
const FADE_MS = 400;
/** Vereda de ladrillos al pie de la pantalla, donde esperan Arenita y Alaska. */
const GROUND = { y: GAME_HEIGHT - 34, curb: 4, brick: 0x8c4a36, curbColor: 0xf1e2c4, mortar: 0x6e3628 } as const;

type Screen = 'press' | 'main' | 'zones' | 'options';

/** Título: logo, "apretá para empezar", menú principal, elegir acto y opciones. */
export class TitleScene extends Phaser.Scene {
  private loop!: FixedStepLoop;
  private screen: Screen = 'press';
  private ticks = 0;
  private camX = 0;
  private parallax!: ParallaxBackground;
  private press!: Phaser.GameObjects.BitmapText;
  private menuView!: MenuView;
  private main!: Menu;
  private zones!: Menu;
  private options!: OptionsFlow;
  private readonly repeat = new MenuRepeat();
  private audio!: GameAudio;
  private leaving = false;

  constructor() {
    super(SceneKey.Title);
  }

  init(): void {
    this.screen = 'press';
    this.ticks = 0;
    this.leaving = false;
  }

  create(): void {
    useWorldCamera(this).setBackgroundColor(BACKGROUND_COLOR);
    this.parallax = new ParallaxBackground(this, BACKDROP_Y, 'costanera');
    this.drawGround();
    this.character(arenitaSheet(), 'sit0', GAME_WIDTH / 2 + 18, ARENITA_LAYOUT.ground);
    this.character(alaskaSheet(), 'sit', GAME_WIDTH / 2 - 26, ALASKA_LAYOUT.ground);

    const shadow = 0x2a1630;
    const logo = (y: number, text: string, scale: number, color: number) => {
      const back = pixelText(this, GAME_WIDTH / 2 + scale, y + scale, text, shadow).setOrigin(0.5).setScale(scale).setScrollFactor(0);
      const front = pixelText(this, GAME_WIDTH / 2, y, text, color).setOrigin(0.5).setScale(scale).setScrollFactor(0);
      return { back, front, scale, width: front.displayWidth };
    };
    // "ARENITA y ALASKA": las dos son protagonistas (cada nombre con su color), en una línea.
    const words = [logo(44, 'ARENITA', 4, 0xffd39a), logo(48, 'y', 2, 0xfff6e8), logo(44, 'ALASKA', 4, 0xc4cff0)];
    const total = words.reduce((w, t) => w + t.width, 0) + LOGO_GAP * (words.length - 1);
    let left = GAME_WIDTH / 2 - total / 2;
    for (const w of words) {
      const cx = Math.round(left + w.width / 2);
      w.front.setX(cx);
      w.back.setX(cx + w.scale);
      left += w.width + LOGO_GAP;
    }
    logo(78, 'VUELTA A CASA', 2, 0x9cd8ff);
    // Los ovillos de lana ganados (los que faltan, en sombra).
    const ovillos = services().profile.data.ovillos;
    if (ovillos > 0) {
      ensureBalloonArt(this);
      YARN_COLORS.forEach((_, i) => {
        const img = this.add.image(GAME_WIDTH / 2 + (i - 3) * 16, 100, `yarn${i}`).setScrollFactor(0);
        if (i >= ovillos) img.setTint(0x3a2a4a).setAlpha(0.6);
      });
    }
    this.press = pixelText(this, GAME_WIDTH / 2, 124, services().touch.active() ? 'Tocá Saltar' : 'Apretá Enter o Saltar', 0xffffff).setOrigin(0.5).setScrollFactor(0);
    pixelText(this, GAME_WIDTH - 4, GAME_HEIGHT - 10, 'Paraná, Entre Ríos', 0xd8c8e8).setOrigin(1, 0).setScrollFactor(0).setDepth(2);

    this.menuView = new MenuView(this);
    this.main = new Menu('', [
      { kind: 'action', id: 'play', label: 'Jugar' },
      { kind: 'action', id: 'zones', label: 'Elegir acto' },
      { kind: 'action', id: 'options', label: 'Opciones' },
      // Después de terminar el juego, se pueden volver a ver los créditos.
      ...(services().profile.data.records[FINAL_ACT] ? [{ kind: 'action', id: 'credits', label: 'Créditos' } as const] : []),
    ]);
    this.zones = new Menu('Elegir acto', []);
    this.audio = gameAudio(this.sound instanceof Phaser.Sound.WebAudioSoundManager ? this.sound.context : null);
    this.options = new OptionsFlow((e) => this.optionChanged(e));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.options.destroy());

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
    this.camX += SCROLL_SPEED;
    // El tema del título (y los volúmenes de Opciones al instante); al irse, se corta.
    this.audio.song(this.leaving ? null : 'title');
    if (this.leaving) return;
    const p1 = input.player(0);
    const confirm = p1.pressed('jump') || p1.pressed('pause');
    const nav = this.repeat.step({ up: p1.held('up'), down: p1.held('down'), left: p1.held('left'), right: p1.held('right') }, confirm);

    if (this.screen === 'press') {
      if (confirm) {
        this.audio.play('menuSelect');
        this.screen = 'main';
      }
      return;
    }
    if (this.screen === 'options') {
      if (this.options.step(nav)) this.screen = 'main';
      return;
    }
    const menu = this.screen === 'main' ? this.main : this.zones;
    const before = menu.cursor;
    for (const e of menu.step(nav)) if (e.type === 'select') this.select(e.id);
    if (menu.cursor !== before) this.audio.play('menuMove');
  }

  private select(id: string): void {
    this.audio.play('menuSelect');
    if (id === 'play') this.startLevel(firstPlay(services().profile.data.cleared));
    else if (id === 'zones') {
      this.zones.items = this.zoneItems();
      this.zones.cursor = 0;
      this.zones.focus(ACT_ORDER.find((a) => isUnlocked(services().profile.data, ACT_ORDER, a)) ?? FIRST_LEVEL);
      this.screen = 'zones';
    } else if (id === 'options') {
      this.options.start();
      this.screen = 'options';
    } else if (id === 'credits') {
      this.leaving = true;
      this.cameras.main.fadeOut(FADE_MS, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(SceneKey.Credits));
    } else if (id === 'back') this.screen = 'main';
    else if (id === SANDBOX_LEVEL || id === TUTORIAL_LEVEL || ACT_ORDER.includes(id)) this.startLevel(id);
  }

  /** Cada acto de cada zona: bloqueado hasta terminar el anterior (salvo `UNLOCK_ALL_ACTS`); con su mejor tiempo si ya se jugó. */
  private zoneItems(): MenuItem[] {
    const save = services().profile.data;
    const items: MenuItem[] = [];
    const tutorial = save.records[TUTORIAL_LEVEL];
    items.push({ kind: 'action', id: TUTORIAL_LEVEL, label: levelEntry(TUTORIAL_LEVEL).title, detail: tutorial ? formatClock(tutorial.bestTime) : 'Tutorial' });
    for (const zone of ZONES) {
      if (zone.acts.length === 0) {
        items.push({ kind: 'action', id: `zone-${zone.id}`, label: zone.name, disabled: true, detail: 'Muy pronto' });
        continue;
      }
      for (const act of zone.acts) {
        const open = UNLOCK_ALL_ACTS || isUnlocked(save, ACT_ORDER, act);
        const record = save.records[act];
        const detail = !open ? 'Bloqueado' : record ? formatClock(record.bestTime) : 'Nuevo';
        items.push({ kind: 'action', id: act, label: levelEntry(act).title, disabled: !open, detail });
      }
    }
    items.push({ kind: 'action', id: SANDBOX_LEVEL, label: 'Sandbox (pruebas)' });
    items.push({ kind: 'action', id: 'back', label: 'Volver' });
    return items;
  }

  private startLevel(level: string): void {
    this.leaving = true;
    const data: GameSceneData = { level, carry: newRun() };
    this.cameras.main.fadeOut(FADE_MS, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(SceneKey.Game, data));
  }

  private optionChanged(e: MenuEvent): void {
    if (e.id === 'sfx') this.audio.play('menuMove');
  }

  private renderState(): void {
    this.parallax.update(Math.floor(this.camX), BACKDROP_Y);
    this.press.setVisible(this.screen === 'press' && Math.floor(this.ticks / PRESS_BLINK) % 2 === 0);
    this.menuView.centerY = this.screen === 'main' ? 136 : GAME_HEIGHT / 2;
    if (this.screen === 'options') this.menuView.render(this.options.menu, this.ticks, this.options.footer);
    else if (this.screen === 'zones') this.menuView.render(this.zones, this.ticks);
    else if (this.screen === 'main') this.menuView.render(this.main, this.ticks);
    else this.menuView.render(null, this.ticks);
  }

  /** Un personaje quieto con los pies (la fila `ground` del cuadro) sobre la vereda. */
  private character(sheet: SheetSpec, frame: string, x: number, ground: number): void {
    const density = sheet.density ?? 1;
    this.add
      .image(x, GROUND.y + 1 + FOOT_SINK, sheet.key, frame)
      .setOrigin(sheet.originX / sheet.frameWidth, (ground + 1) / sheet.frameHeight)
      .setScale(1 / density)
      .setScrollFactor(0)
      .setDepth(1);
  }

  private drawGround(): void {
    const g = this.add.graphics().setScrollFactor(0).setDepth(0);
    g.fillStyle(GROUND.brick, 1).fillRect(0, GROUND.y, GAME_WIDTH, GAME_HEIGHT - GROUND.y);
    g.fillStyle(GROUND.mortar, 1);
    for (let row = 0; GROUND.y + GROUND.curb + row * 8 < GAME_HEIGHT; row++) {
      const y = GROUND.y + GROUND.curb + row * 8;
      g.fillRect(0, y + 7, GAME_WIDTH, 1);
      for (let x = (row % 2) * 8; x < GAME_WIDTH; x += 16) g.fillRect(x, y, 1, 7);
    }
    g.fillStyle(GROUND.curbColor, 1).fillRect(0, GROUND.y, GAME_WIDTH, GROUND.curb);
  }
}
