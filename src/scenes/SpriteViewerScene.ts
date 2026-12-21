import Phaser from 'phaser';
import { alaskaSheet } from '../art/sprites/alaska';
import { arenitaSheet } from '../art/sprites/arenita';
import { enemiesSheet } from '../art/sprites/enemies';
import { objectsSheet } from '../art/sprites/objects';
import { propsSheet } from '../art/sprites/props';
import { santiSheet } from '../art/sprites/santi';
import type { AnimationDef, SheetSpec } from '../art/spritesheet';
import { GAME_HEIGHT, GAME_WIDTH, MAX_STEPS_PER_FRAME, SIM_HZ } from '../config';
import { useWorldCamera } from '../core/scaling';
import { FixedStepLoop } from '../core/FixedStepLoop';
import { services } from '../core/services';
import { frameDuration } from '../entities/player/animator';
import { pixelText } from '../ui/text';
import { SceneKey } from './keys';

/** Hojas que muestra el visor, en orden (↑/↓ cambia). */
const SHEETS: readonly { title: string; make: () => SheetSpec }[] = [
  { title: 'Arenita', make: arenitaSheet },
  { title: 'Alaska', make: alaskaSheet },
  { title: 'Alaska: pelota y bolsa', make: propsSheet },
  { title: 'Objetos del nivel', make: objectsSheet },
  { title: 'Enemigos y bichitos', make: enemiesSheet },
  { title: 'Santi', make: santiSheet },
];

const VIEWER = {
  columns: 6,
  top: 22,
  /** Velocidad de muestra (px/frame) para animaciones que dependen de la velocidad. */
  demoSpeed: { walk: 2, run: 6, sprint: 12, ball: 8 } as Readonly<Record<string, number>>,
  defaultSpeed: 4,
  /** Pausa antes de repetir una animación que no hace loop. */
  restartDelay: 60,
  background: 0x101020,
  cell: 0x1a1a30,
  label: 0xffd39a,
} as const;

interface Cell {
  name: string;
  def: AnimationDef;
  image: Phaser.GameObjects.Image;
  index: number;
  timer: number;
  hold: number;
}

/** Visor de sprites (F3): todas las animaciones de una hoja en bucle. ←/→ espeja, ↑/↓ cambia de hoja. */
export class SpriteViewerScene extends Phaser.Scene {
  private cells: Cell[] = [];
  private loop!: FixedStepLoop;
  private flip = false;
  private sheetIndex = 0;

  constructor() {
    super(SceneKey.SpriteViewer);
  }

  create(): void {
    useWorldCamera(this);
    this.loop = new FixedStepLoop(SIM_HZ, MAX_STEPS_PER_FRAME, () => this.step());
    this.build();
  }

  /** Arma la grilla de la hoja actual. */
  private build(): void {
    this.children.removeAll(true);
    const entry = SHEETS[this.sheetIndex] ?? SHEETS[0];
    if (!entry) return;
    const sheet: SheetSpec = entry.make();
    this.cells = [];
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, VIEWER.background).setOrigin(0, 0);
    pixelText(this, 4, 4, `Visor de sprites · ${entry.title}`, VIEWER.label);
    pixelText(this, 4, 12, 'F3 volver  ←/→ espejar  ↑/↓ hoja', 0x8899bb);

    const names = Object.keys(sheet.animations);
    const rows = Math.ceil(names.length / VIEWER.columns);
    const cw = Math.floor(GAME_WIDTH / VIEWER.columns);
    const ch = Math.floor((GAME_HEIGHT - VIEWER.top) / rows);
    names.forEach((name, i) => {
      const def = sheet.animations[name];
      if (!def) return;
      const x = (i % VIEWER.columns) * cw;
      const y = VIEWER.top + Math.floor(i / VIEWER.columns) * ch;
      this.add.rectangle(x + 1, y + 1, cw - 2, ch - 2, VIEWER.cell).setOrigin(0, 0);
      const image = this.add
        .image(x + cw / 2, y + ch / 2 - 4, sheet.key, def.frames[0])
        .setOrigin(sheet.originX / sheet.frameWidth, sheet.originY / sheet.frameHeight)
        .setScale(1 / (sheet.density ?? 1));
      pixelText(this, x + cw / 2, y + ch - 10, name, 0xc8d0e8).setOrigin(0.5, 0);
      this.cells.push({ name, def, image, index: 0, timer: 0, hold: 0 });
    });
  }

  override update(_time: number, delta: number): void {
    this.loop.advance(delta);
    for (const c of this.cells) {
      const frame = c.def.frames[c.index];
      if (frame !== undefined) c.image.setFrame(frame).setFlipX(this.flip);
    }
  }

  private step(): void {
    const { input } = services();
    input.poll();
    const p1 = input.player(0);
    if (p1.pressed('left')) this.flip = true;
    if (p1.pressed('right')) this.flip = false;
    if (p1.pressed('up') || p1.pressed('down')) {
      const n = SHEETS.length;
      this.sheetIndex = (this.sheetIndex + (p1.pressed('up') ? n - 1 : 1)) % n;
      this.build();
      return;
    }

    for (const c of this.cells) {
      if (c.hold > 0) {
        if (--c.hold === 0) c.index = 0;
        continue;
      }
      const speed = VIEWER.demoSpeed[c.name] ?? VIEWER.defaultSpeed;
      if (++c.timer < frameDuration(c.def, c.index, speed)) continue;
      c.timer = 0;
      if (c.index + 1 < c.def.frames.length) c.index++;
      else if (c.def.loop) c.index = c.def.loopFrom ?? 0;
      else c.hold = VIEWER.restartDelay;
    }
  }
}
