import Phaser from 'phaser';
import { ALASKA_LAYOUT, alaskaSheet } from '../art/sprites/alaska';
import { ARENITA_LAYOUT, arenitaSheet } from '../art/sprites/arenita';
import { enemiesSheet } from '../art/sprites/enemies';
import { objectsSheet } from '../art/sprites/objects';
import type { SheetSpec } from '../art/spritesheet';
import { gameAudio, type GameAudio } from '../audio/audio';
import { GAME_HEIGHT, GAME_WIDTH, MAX_STEPS_PER_FRAME, SIM_HZ } from '../config';
import { FixedStepLoop } from '../core/FixedStepLoop';
import { useWorldCamera } from '../core/scaling';
import { services } from '../core/services';
import { newRun, type RunCarry } from '../game/run';
import { BALLOON } from '../game/special/balloonConstants';
import { BalloonStage, type BalloonEvent } from '../game/special/BalloonStage';
import { rewardOvillo } from '../game/special/entry';
import { SHAKE } from '../game/fx/fxConstants';
import { ScreenShake } from '../game/fx/ScreenShake';
import { BALLOON_ART, ensureBalloonArt, YARN_COLORS } from '../ui/balloonArt';
import { reduceFlashes } from '../ui/flashes';
import { pixelText, setPixelText } from '../ui/text';
import type { GameSceneData } from './GameScene';
import { SceneKey } from './keys';

export interface SpecialSceneData {
  /** Qué ovillo se juega (0 a 6). */
  index: number;
  carry: RunCarry;
  /** A dónde se sigue después: un acto, la escena final o el título (null). */
  next: string | null;
  ending: boolean;
}

const FADE_MS = 600;
/** Puntos por croqueta del globo y por el ovillo. */
const POINTS = { croqueta: 10, ovillo: 5000 } as const;
const SKY = [0x4a5ab8, 0x6a6ac8, 0x9a74c8, 0xd88ab0, 0xf4a890, 0xf8c494] as const;
const CLOUD_FACTORS = [0.12, 0.3, 0.6] as const;
const CLOUD_WRAP = GAME_WIDTH + 100;
/** Los personajes se paran en el fondo de la canasta: asoman la cabeza y los hombros. */
const RIDER_SINK = -1;
const DEPTH = { sky: 0, clouds: 1, items: 3, balloon: 4, riders: 5, basket: 6, hud: 10 } as const;

interface Falling {
  img: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

/** Etapa especial: el globo sobre el río al atardecer, para ganar un ovillo de lana. */
export class SpecialScene extends Phaser.Scene {
  private data0!: SpecialSceneData;
  private stage!: BalloonStage;
  private loop!: FixedStepLoop;
  private audio!: GameAudio;
  private leaving = false;
  private readonly shake = new ScreenShake();
  private paused = false;
  private clouds: { img: Phaser.GameObjects.Image; x: number; f: number }[] = [];
  private river!: Phaser.GameObjects.TileSprite;
  private croquetas: Phaser.GameObjects.Image[] = [];
  private hazards: Phaser.GameObjects.Image[] = [];
  private bolts!: Phaser.GameObjects.Graphics;
  private balloon!: Phaser.GameObjects.Image;
  private basket!: Phaser.GameObjects.Image;
  private arenita!: Phaser.GameObjects.Image;
  private alaska!: Phaser.GameObjects.Image;
  private flame!: Phaser.GameObjects.Graphics;
  private yarn!: Phaser.GameObjects.Image;
  private falling: Falling[] = [];
  private count!: Phaser.GameObjects.BitmapText;
  private bar!: Phaser.GameObjects.Graphics;
  private banner!: Phaser.GameObjects.BitmapText;
  private sub!: Phaser.GameObjects.BitmapText;

  constructor() {
    super(SceneKey.Special);
  }

  init(data: Partial<SpecialSceneData>): void {
    this.data0 = { index: data.index ?? 0, carry: data.carry ?? newRun(), next: data.next ?? null, ending: data.ending ?? false };
    this.leaving = false;
    this.paused = false;
    this.clouds = [];
    this.croquetas = [];
    this.hazards = [];
    this.falling = [];
  }

  create(): void {
    useWorldCamera(this).setBackgroundColor(SKY[0]);
    ensureBalloonArt(this);
    this.stage = new BalloonStage(this.data0.index);
    this.drawSky();
    const objects = objectsSheet();
    const enemies = enemiesSheet();
    const origin = (s: SheetSpec, img: Phaser.GameObjects.Image) => img.setOrigin(s.originX / s.frameWidth, s.originY / s.frameHeight);
    // Las croquetas y los efectos se dibujan centrados en su cuadro.
    const centered = (img: Phaser.GameObjects.Image) => img.setOrigin(0.5, 0.5);
    this.croquetas = this.stage.course.croquetas.map(() => centered(this.add.image(0, 0, objects.key, 'croqueta0')).setDepth(DEPTH.items));
    this.hazards = this.stage.hazards.map((h) =>
      h.kind === 'bird'
        ? origin(enemies, this.add.image(0, 0, enemies.key, 'pigeon_fly0')).setDepth(DEPTH.items)
        : this.add.image(0, 0, 'storm-cloud').setDepth(DEPTH.items),
    );
    this.bolts = this.add.graphics().setDepth(DEPTH.items);
    const A = BALLOON_ART;
    this.balloon = this.add.image(0, 0, A.key).setOrigin(A.cx / A.width, A.cy / A.height).setDepth(DEPTH.balloon);
    this.basket = this.add
      .image(0, 0, A.key)
      .setOrigin(A.cx / A.width, A.cy / A.height)
      .setCrop(0, A.cy + A.basketTop, A.width, A.height)
      .setDepth(DEPTH.basket);
    this.alaska = this.rider(alaskaSheet(), 'sit', ALASKA_LAYOUT.ground);
    this.arenita = this.rider(arenitaSheet(), 'sit0', ARENITA_LAYOUT.ground);
    this.flame = this.add.graphics().setDepth(DEPTH.balloon);
    this.yarn = this.add.image(0, 0, `yarn${this.stage.course.index}`).setDepth(DEPTH.basket).setVisible(false);

    this.count = pixelText(this, 22, 6, '', 0xffffff).setDepth(DEPTH.hud).setScrollFactor(0).setDropShadow(1, 1, 0x1a0e24, 1);
    centered(this.add.image(12, 10, objects.key, 'croqueta0')).setDepth(DEPTH.hud).setScrollFactor(0);
    this.bar = this.add.graphics().setDepth(DEPTH.hud).setScrollFactor(0);
    this.banner = pixelText(this, GAME_WIDTH / 2, 70, '', 0xffd23f).setOrigin(0.5).setCenterAlign().setDepth(DEPTH.hud).setScrollFactor(0).setDropShadow(1, 1, 0x1a0e24, 1);
    this.sub = pixelText(this, GAME_WIDTH / 2, 88, '', 0xfff6e8).setOrigin(0.5).setCenterAlign().setDepth(DEPTH.hud).setScrollFactor(0).setDropShadow(1, 1, 0x1a0e24, 1);

    this.audio = gameAudio(this.sound instanceof Phaser.Sound.WebAudioSoundManager ? this.sound.context : null);
    this.cameras.main.fadeIn(FADE_MS, 0, 0, 0);
    this.loop = new FixedStepLoop(SIM_HZ, MAX_STEPS_PER_FRAME, () => this.step());
    this.renderState();
  }

  override update(_time: number, delta: number): void {
    this.loop.advance(delta);
    this.renderState();
  }

  private rider(sheet: SheetSpec, frame: string, ground: number): Phaser.GameObjects.Image {
    return this.add
      .image(0, 0, sheet.key, frame)
      .setOrigin(sheet.originX / sheet.frameWidth, (ground + 1) / sheet.frameHeight)
      .setScale(1 / (sheet.density ?? 1))
      .setDepth(DEPTH.riders);
  }

  /** Cielo del atardecer en franjas, nubes en dos capas y el río con la costa allá abajo. */
  private drawSky(): void {
    const g = this.add.graphics().setDepth(DEPTH.sky);
    const band = GAME_HEIGHT / SKY.length;
    SKY.forEach((c, i) => g.fillStyle(c, 1).fillRect(0, Math.floor(i * band), GAME_WIDTH, Math.ceil(band) + 1));
    // Puntitos de transición entre franjas (tramado), como el resto del arte.
    for (let i = 1; i < SKY.length; i++) {
      const y = Math.floor(i * band);
      const c = SKY[i] ?? 0;
      for (let x = (i % 2) * 2; x < GAME_WIDTH; x += 4) g.fillStyle(c, 1).fillRect(x, y - 2, 1, 1).fillRect(x + 2, y - 4, 1, 1);
    }
    if (!this.textures.exists('special-river')) {
      const rg = this.make.graphics({}, false);
      const w = 256;
      rg.fillStyle(0x3a4a7a, 1).fillRect(0, 0, w, 6); // la otra costa, lejos
      for (let x = 0; x < w; x += 6) rg.fillStyle(0x2e3c66, 1).fillRect(x, 2 - ((x * 7) % 3), 4, 4 + ((x * 7) % 3));
      rg.fillStyle(0x7a8ac8, 1).fillRect(0, 6, w, 18); // el río, que refleja el cielo
      for (let x = 0; x < w; x += 16) rg.fillStyle(0xf4b89a, 1).fillRect(x + ((x * 3) % 7), 10 + ((x * 5) % 9), 6, 1);
      rg.generateTexture('special-river', w, 24);
      rg.destroy();
    }
    this.river = this.add.tileSprite(0, GAME_HEIGHT - 24, GAME_WIDTH, 24, 'special-river').setOrigin(0).setDepth(DEPTH.sky);
    // Nubes sueltas en tres capas: las de más lejos, más chicas, transparentes y lentas.
    for (let i = 0; i < 15; i++) {
      const layer = i % 3;
      const f = CLOUD_FACTORS[layer] ?? 0.2;
      const y = 24 + ((i * 53) % 150);
      const img = this.add
        .image(0, y, 'sky-cloud')
        .setAlpha([0.4, 0.6, 0.85][layer] ?? 1)
        .setFlipX(i % 2 === 0)
        .setDepth(DEPTH.clouds);
      this.clouds.push({ img, x: (i * 137) % CLOUD_WRAP, f });
    }
  }

  private step(): void {
    const { input } = services();
    input.poll();
    this.audio.song(this.leaving ? null : 'special');
    if (this.leaving) return;
    const p1 = input.player(0);
    if (p1.pressed('pause')) this.paused = !this.paused;
    this.audio.setDucked(this.paused);
    if (this.paused) return;
    this.shake.enabled = services().profile.data.options.screenShake;
    this.shake.step();
    const events = this.stage.step({ x: p1.axisX, lift: p1.held('jump') || p1.held('up'), sink: p1.held('down') });
    for (const e of events) this.onEvent(e);
    this.stepFalling();
  }

  private onEvent(e: BalloonEvent): void {
    switch (e.type) {
      case 'croqueta':
        this.audio.play('croqueta');
        break;
      case 'hurt':
        this.audio.play('hurt');
        this.shake.kick(SHAKE.hurt);
        for (let i = 0; i < e.lost; i++) this.drop(e.x, e.y + 30, i);
        break;
      case 'quota':
        this.audio.play('tallyDone');
        break;
      case 'ovillo':
        this.audio.play('lifeUp');
        break;
      case 'done':
        this.finish();
        break;
      default:
        break;
    }
  }

  /** Una croqueta que se cae del globo al chocar (solo se ve). */
  private drop(x: number, y: number, i: number): void {
    const objects = objectsSheet();
    const img = this.add.image(0, 0, objects.key, 'croqueta1').setOrigin(0.5).setDepth(DEPTH.items);
    const a = -Math.PI / 2 + ((i % 5) - 2) * 0.45;
    this.falling.push({ img, x, y, vx: Math.cos(a) * (1.5 + (i % 3) * 0.5), vy: Math.sin(a) * 2.5, life: 80 });
  }

  private stepFalling(): void {
    this.falling = this.falling.filter((f) => {
      f.vy += 0.12;
      f.x += f.vx;
      f.y += f.vy;
      if (--f.life > 0) return true;
      f.img.destroy();
      return false;
    });
  }

  private finish(): void {
    const won = this.stage.phase === 'won';
    let carry = { ...this.data0.carry, score: this.data0.carry.score + this.stage.croquetas * POINTS.croqueta };
    if (won) {
      const { profile } = services();
      profile.data.ovillos = Math.min(BALLOON.ovillos, Math.max(profile.data.ovillos, this.data0.index + 1));
      profile.persist();
      carry = rewardOvillo({ ...carry, score: carry.score + POINTS.ovillo });
    }
    this.leaving = true;
    const { next, ending } = this.data0;
    this.cameras.main.fadeOut(FADE_MS, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      if (ending) this.scene.start(SceneKey.Ending);
      else if (next) this.scene.start(SceneKey.Game, { level: next, carry } satisfies GameSceneData);
      else this.scene.start(SceneKey.Title);
    });
  }

  private renderState(): void {
    const s = this.stage;
    const sc = s.scroll;
    const o = this.shake.offset;
    this.cameras.main.setScroll(o.x, o.y);
    for (const c of this.clouds) {
      const x = (((c.x - sc * c.f) % CLOUD_WRAP) + CLOUD_WRAP) % CLOUD_WRAP - 50;
      c.img.setX(Math.round(x));
    }
    this.river.tilePositionX = sc * 0.08;
    const frame = Math.floor(s.ticks / 6) % 4;
    s.course.croquetas.forEach((c, i) => {
      const img = this.croquetas[i];
      if (!img) return;
      const x = c.x - sc;
      img.setVisible(!s.taken[i] && x > -20 && x < GAME_WIDTH + 20).setPosition(Math.round(x), c.y).setFrame(`croqueta${frame}`);
    });
    this.bolts.clear();
    const flashes = reduceFlashes();
    s.hazards.forEach((h, i) => {
      const img = this.hazards[i];
      if (!img) return;
      const x = h.x - sc;
      const on = x > -40 && x < GAME_WIDTH + 40;
      img.setVisible(on).setPosition(Math.round(x), Math.round(h.y));
      if (h.kind === 'bird') img.setFrame(Math.floor(h.t / 8) % 2 === 0 ? 'pigeon_fly0' : 'pigeon_fly1');
      else if (on && h.t % 120 < 10 && !flashes) {
        // Un rayito que baja de la nube cada tanto.
        const bx = Math.round(x) + ((h.t / 120) % 2 < 1 ? -6 : 8);
        this.bolts.lineStyle(1, 0xfff2a0, 1).beginPath().moveTo(bx, h.y + 10).lineTo(bx - 3, h.y + 16).lineTo(bx + 2, h.y + 18).lineTo(bx - 2, h.y + 26).strokePath();
      }
    });
    const bx = Math.round(s.x - sc);
    const by = Math.round(s.y);
    const blink = s.hurt > 0 && Math.floor(s.hurt / 4) % 2 === 0 && !flashes;
    for (const o of [this.balloon, this.basket]) o.setPosition(bx, by).setAlpha(blink ? 0.4 : 1);
    const bob = Math.round(Math.sin(s.ticks / 20));
    const bottom = by + BALLOON_ART.basketBottom;
    this.alaska.setPosition(bx + 1, bottom + RIDER_SINK - 5 + bob);
    this.arenita.setPosition(bx - 11, bottom + RIDER_SINK - bob).setFrame(s.phase === 'won' && Math.floor(s.t / 10) % 2 === 0 ? 'sit1' : 'sit0');

    this.flame.clear();
    if (s.burning) {
      const fy = by + BALLOON_ART.mouth;
      const h = 4 + (s.ticks % 4);
      this.flame.fillStyle(0xffa030, 1).fillTriangle(bx - 3, fy + 4, bx + 3, fy + 4, bx, fy - h);
      this.flame.fillStyle(0xfff2a0, 1).fillTriangle(bx - 1, fy + 4, bx + 1, fy + 4, bx, fy - h + 3);
    }
    for (const f of this.falling) f.img.setPosition(Math.round(f.x - sc), Math.round(f.y));
    const yp = s.ovilloPos;
    this.yarn.setVisible(yp !== null);
    if (yp) this.yarn.setPosition(Math.round(yp.x - sc), Math.round(yp.y));
    this.renderHud();
  }

  private renderHud(): void {
    const s = this.stage;
    const ok = s.croquetas >= s.quota;
    this.count.setText(`${s.croquetas} / ${s.quota}`).setTint(ok ? 0x9cff9c : 0xffffff);
    // Barra del recorrido con un globito, y los ovillos ya ganados a la derecha.
    const g = this.bar.clear();
    const x0 = 120;
    const w = 160;
    g.fillStyle(0x1a0e24, 0.7).fillRect(x0 - 1, 9, w + 2, 5);
    g.fillStyle(0xffd39a, 1).fillRect(x0, 10, Math.round(w * s.progress), 3);
    g.fillStyle(0xe8603c, 1).fillCircle(x0 + Math.round(w * s.progress), 11, 3);
    const owned = services().profile.data.ovillos;
    for (let i = 0; i < BALLOON.ovillos; i++) {
      const cx = GAME_WIDTH - 14 - (BALLOON.ovillos - 1 - i) * 12;
      g.fillStyle(0x1a0e24, 0.7).fillCircle(cx, 11, 5);
      if (i < owned || (i === s.course.index && s.phase === 'won')) g.fillStyle(YARN_COLORS[i] ?? 0xffffff, 1).fillCircle(cx, 11, 4);
    }
    let title = '';
    let sub = '';
    if (s.phase === 'intro') {
      title = 'ETAPA ESPECIAL';
      sub = `Juntá ${s.quota} croquetas para el ovillo`;
    } else if (s.phase === 'ovillo' || s.phase === 'won') {
      title = '¡Un ovillo de lana!';
      sub = owned + (s.phase === 'won' && owned <= s.course.index ? 1 : 0) >= BALLOON.ovillos ? '¡Están los siete!' : '+1 continue';
    } else if (s.phase === 'lost') {
      title = '¡Casi!';
      sub = `Faltaron ${s.quota - s.croquetas} croquetas`;
    } else if (this.paused) title = 'PAUSA';
    if (this.paused && s.phase !== 'fly') title = 'PAUSA';
    setPixelText(this.banner, title);
    this.banner.setVisible(title !== '');
    setPixelText(this.sub, sub);
    this.sub.setVisible(sub !== '' && !this.paused);
  }
}
