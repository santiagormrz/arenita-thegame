import type Phaser from 'phaser';
import { enemiesSheet } from '../art/sprites/enemies';
import { enemyFeetLift } from '../art/sprites/feet';
import { frameAt } from '../art/spritesheet';
import { ENEMY } from '../entities/enemies/enemyConstants';
import type { EnemyWorld } from '../entities/enemies/EnemyWorld';
import { reduceFlashes } from './flashes';
import { pixelText, setPixelText } from './text';

/** Profundidades: enemigos con los personajes; bichitos y puntos delante. */
const DEPTH = { enemy: 1.5, effects: 4 } as const;
/** Aturdido: temblequeo horizontal (px) y un signo de pregunta arriba. */
const STUN_SHAKE = 1;
const POPUP_TINT = 0xfff2c0;
/** Anillos del chirrido. */
const WAVE_COLOR = 0xfff6a8;
const WAVE_DIM = 0xa8d86a;

/**
 * Dibuja los enemigos de un `EnemyWorld` y los efectos que dejan (nubecita, bichito, puntos).
 * Las imágenes se reutilizan: una por enemigo (se rearman al reaparecer) y pools por efecto.
 */
export class EnemyRenderer {
  private builtFrom: readonly unknown[] | null = null;
  private sprites: Phaser.GameObjects.Sprite[] = [];
  private stunMarks: Phaser.GameObjects.BitmapText[] = [];
  private critters: Phaser.GameObjects.Sprite[] = [];
  private poofs: Phaser.GameObjects.Sprite[] = [];
  private cans: Phaser.GameObjects.Sprite[] = [];
  private popups: Phaser.GameObjects.BitmapText[] = [];
  private waves: Phaser.GameObjects.Graphics | null = null;
  private readonly sheet = enemiesSheet();
  private readonly key = this.sheet.key;
  /** Corrimiento de cada cuadro apoyado para que la base toque el piso. */
  private readonly lift = enemyFeetLift(this.sheet);

  constructor(private readonly scene: Phaser.Scene) {}

  render(world: EnemyWorld, ticks: number): void {
    if (world.enemies !== this.builtFrom) this.build(world);

    world.enemies.forEach((e, i) => {
      const s = this.sprites[i];
      const mark = this.stunMarks[i];
      if (!s || !mark) return;
      const visible = e.present;
      s.setVisible(visible);
      mark.setVisible(visible && e.stun > 0);
      if (!visible) return;
      const shake = e.stun > 0 ? (Math.floor(ticks / 3) % 2 === 0 ? STUN_SHAKE : -STUN_SHAKE) : 0;
      // Aturdido: queda quieto en el cuadro actual.
      if (e.stun === 0) s.setFrame(this.frame(e.pose, ticks));
      const angle = e.angle ?? 0;
      const lift = this.lift.get(s.frame.name) ?? 0;
      const r = (angle * Math.PI) / 180;
      const lx = Math.round(-Math.sin(r) * lift);
      const ly = Math.round(Math.cos(r) * lift);
      s.setPosition(Math.round(e.x) + shake + lx, Math.round(e.y) + ly).setFlipX(e.facing > 0).setAngle(angle);
      mark.setPosition(Math.round(e.x), Math.round(e.y) - 10);
    });

    this.syncPool(this.critters, world.critters.active(), (img, c) => {
      img.setFrame(this.frame(c.kind, c.age));
      const fade = c.age > ENEMY.critter.lifetime - 40 && Math.floor(c.age / 3) % 2 === 0;
      img.setPosition(Math.round(c.x), Math.round(c.y)).setFlipX(c.dir > 0).setVisible(!fade);
    });
    this.syncPool(this.poofs, world.poofs.active(), (img, p) => {
      img.setPosition(Math.round(p.x), Math.round(p.y)).setFrame(`poof${Math.min(2, Math.floor((p.age / ENEMY.poof.lifetime) * 3))}`);
    });
    const cans = world.enemies.flatMap((e) => (e.alive ? (e.missiles?.() ?? []) : []));
    this.syncPool(this.cans, cans, (img, m) => {
      if (m.look === 'drop') img.setFrame('drop').setPosition(Math.round(m.x), Math.round(m.y)).setAngle((Math.atan2(m.vy, m.vx) * 180) / Math.PI - 90);
      else img.setFrame('can').setPosition(Math.round(m.x), Math.round(m.y)).setAngle((ticks * 20 * Math.sign(m.vx || 1)) % 360);
    });
    this.syncTextPool(world);
    this.renderWaves(world, ticks);
  }

  /** Chirrido de las chicharras: dos anillos que crecen (finitos y quietos con "reducir destellos"). */
  private renderWaves(world: EnemyWorld, ticks: number): void {
    this.waves ??= this.scene.add.graphics().setDepth(DEPTH.effects);
    const g = this.waves.clear();
    const steady = reduceFlashes();
    for (const e of world.enemies) {
      const w = e.present ? e.shockwave?.() : null;
      if (!w) continue;
      const bright = steady || Math.floor(ticks / 2) % 2 === 0;
      g.lineStyle(2, bright ? WAVE_COLOR : WAVE_DIM, steady ? 0.6 : 0.9).strokeCircle(Math.round(w.x), Math.round(w.y), Math.round(w.radius));
      if (w.radius > 20) g.lineStyle(1, WAVE_DIM, 0.6).strokeCircle(Math.round(w.x), Math.round(w.y), Math.round(w.radius * 0.6));
    }
  }

  private frame(anim: string, t: number): string {
    const def = this.sheet.animations[anim];
    return def ? frameAt(def, t) : (this.sheet.frames[0]?.name ?? '');
  }

  private syncPool<T>(images: Phaser.GameObjects.Sprite[], items: readonly T[], draw: (img: Phaser.GameObjects.Sprite, item: T) => void): void {
    while (images.length < items.length) images.push(this.scene.add.sprite(0, 0, this.key, 'poof0').setDepth(DEPTH.effects));
    images.forEach((img, i) => {
      const item = items[i];
      img.setVisible(item !== undefined);
      if (item !== undefined) draw(img, item);
    });
  }

  private syncTextPool(world: EnemyWorld): void {
    const items = world.popups.active();
    while (this.popups.length < items.length) {
      this.popups.push(pixelText(this.scene, 0, 0, '', POPUP_TINT).setOrigin(0.5, 1).setDepth(DEPTH.effects));
    }
    this.popups.forEach((t, i) => {
      const p = items[i];
      t.setVisible(p !== undefined);
      if (!p) return;
      setPixelText(t, String(p.points));
      t.setPosition(Math.round(p.x), Math.round(p.y));
    });
  }

  private build(world: EnemyWorld): void {
    for (const s of this.sprites) s.destroy();
    for (const m of this.stunMarks) m.destroy();
    this.builtFrom = world.enemies;
    this.sprites = world.enemies.map((e) => this.scene.add.sprite(e.x, e.y, this.key, this.frame(e.pose, 0)).setDepth(DEPTH.enemy));
    this.stunMarks = world.enemies.map(() => pixelText(this.scene, 0, 0, '?', 0xfff07a).setOrigin(0.5, 1).setDepth(DEPTH.effects).setVisible(false));
  }
}
