import Phaser from 'phaser';
import { alaskaSheet } from '../art/sprites/alaska';
import { arenitaSheet } from '../art/sprites/arenita';
import { enemiesSheet } from '../art/sprites/enemies';
import { bossSheet } from '../art/sprites/boss';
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
  { title: 'Jefe: La Aspiradora en lancha', make: bossSheet },
  { title: 'Santi', make: santiSheet },
];

const VIEWER = {
  /** Columnas como máximo (las hojas de cuadros grandes usan menos y se reparten en páginas). */
  maxColumns: 8,
  /** Espacio para el nombre debajo de cada cuadro. */
  labelSpace: 10,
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

interface Page {
  title: string;
  sheet: SheetSpec;
  names: readonly string[];
  cw: number;
  ch: number;
  columns: number;
}

/** Reparte las animaciones de cada hoja en páginas donde los cuadros entran a tamaño real. */
function paginate(): Page[] {
  const pages: Page[] = [];
  for (const entry of SHEETS) {
    const sheet = entry.make();
    const d = sheet.density ?? 1;
    const columns = Math.max(1, Math.min(VIEWER.maxColumns, Math.floor(GAME_WIDTH / (sheet.frameWidth / d))));
    const cw = Math.floor(GAME_WIDTH / columns);
    const rows = Math.max(1, Math.floor((GAME_HEIGHT - VIEWER.top) / (sheet.frameHeight / d + VIEWER.labelSpace)));
    const ch = Math.floor((GAME_HEIGHT - VIEWER.top) / rows);
    const names = Object.keys(sheet.animations);
    const per = columns * rows;
    const count = Math.ceil(names.length / per);
    for (let i = 0; i < count; i++) {
      const title = count > 1 ? `${entry.title} (${i + 1}/${count})` : entry.title;
      pages.push({ title, sheet, names: names.slice(i * per, (i + 1) * per), cw, ch, columns });
    }
  }
  return pages;
}

/** Visor de sprites (F3): todas las animaciones de una hoja en bucle. ←/→ espeja, ↑/↓ cambia de página. */
export class SpriteViewerScene extends Phaser.Scene {
  private cells: Cell[] = [];
  private loop!: FixedStepLoop;
  private flip = false;
  private sheetIndex = 0;
  private pages: Page[] = [];

  constructor() {
    super(SceneKey.SpriteViewer);
  }

  create(): void {
    useWorldCamera(this);
    this.loop = new FixedStepLoop(SIM_HZ, MAX_STEPS_PER_FRAME, () => this.step());
    this.pages = paginate();
    this.build();
  }

  /** Arma la grilla de la hoja actual. */
  private build(): void {
    this.children.removeAll(true);
    const page = this.pages[this.sheetIndex] ?? this.pages[0];
    if (!page) return;
    const { sheet, cw, ch, columns } = page;
    this.cells = [];
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, VIEWER.background).setOrigin(0, 0);
    pixelText(this, 4, 4, `Visor de sprites · ${page.title}`, VIEWER.label);
    pixelText(this, 4, 12, 'F3 volver  ←/→ espejar  ↑/↓ página', 0x8899bb);

    const d = sheet.density ?? 1;
    page.names.forEach((name, i) => {
      const def = sheet.animations[name];
      if (!def) return;
      const x = (i % columns) * cw;
      const y = VIEWER.top + Math.floor(i / columns) * ch;
      this.add.rectangle(x + 1, y + 1, cw - 2, ch - 2, VIEWER.cell).setOrigin(0, 0);
      const image = this.add
        .image(x + cw / 2, y + (ch - VIEWER.labelSpace) / 2, sheet.key, def.frames[0])
        .setScale(1 / d);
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
      const n = this.pages.length;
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
