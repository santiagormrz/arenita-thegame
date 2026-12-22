import type Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import type { Menu, MenuItem } from '../game/menu';
import { pixelText, setPixelText } from './text';

/** Panel de menú centrado, con el mismo estilo que la caja de diálogo. */
const PANEL = { width: 280, rowHeight: 13, pad: 10, titleGap: 18, depth: 40 } as const;
const MAX_ROWS = 12;
const COLORS = {
  panel: 0x1a1430,
  border: 0xffd39a,
  title: 0xffd23f,
  text: 0xffffff,
  selected: 0xffd39a,
  disabled: 0x6a6080,
  detail: 0x9cd8ff,
  sliderOn: 0xffd23f,
  sliderOff: 0x3c3458,
} as const;
const CURSOR_BLINK = 20;
const SLIDER = { cellW: 5, cellH: 6, gap: 1 } as const;

interface Row {
  cursor: Phaser.GameObjects.BitmapText;
  label: Phaser.GameObjects.BitmapText;
  value: Phaser.GameObjects.BitmapText;
}

export class MenuView {
  private readonly panel: Phaser.GameObjects.Rectangle;
  private readonly title: Phaser.GameObjects.BitmapText;
  private readonly footer: Phaser.GameObjects.BitmapText;
  private readonly bars: Phaser.GameObjects.Graphics;
  private readonly rows: Row[] = [];
  /** Centro vertical del panel (por defecto, el de la pantalla). */
  centerY: number = GAME_HEIGHT / 2;

  constructor(scene: Phaser.Scene, depth: number = PANEL.depth) {
    const fixed = <T extends Phaser.GameObjects.Components.ScrollFactor & Phaser.GameObjects.Components.Depth>(o: T, d = 0): T => {
      o.setScrollFactor(0).setDepth(depth + d);
      return o;
    };
    this.panel = fixed(scene.add.rectangle(0, 0, PANEL.width, 10, COLORS.panel, 0.94).setOrigin(0.5, 0).setStrokeStyle(1, COLORS.border));
    this.title = fixed(pixelText(scene, GAME_WIDTH / 2, 0, '', COLORS.title).setOrigin(0.5, 0), 1);
    this.footer = fixed(pixelText(scene, GAME_WIDTH / 2, 0, '', COLORS.disabled).setOrigin(0.5, 0), 1);
    this.bars = fixed(scene.add.graphics(), 1);
    for (let i = 0; i < MAX_ROWS; i++) {
      this.rows.push({
        cursor: fixed(pixelText(scene, 0, 0, '>', COLORS.selected), 1),
        label: fixed(pixelText(scene, 0, 0, ''), 1),
        value: fixed(pixelText(scene, 0, 0, '').setOrigin(1, 0), 1),
      });
    }
    this.hide();
  }

  hide(): void {
    for (const o of [this.panel, this.title, this.footer, this.bars]) o.setVisible(false);
    for (const r of this.rows) for (const o of [r.cursor, r.label, r.value]) o.setVisible(false);
  }

  /** Dibuja el menú (o lo esconde con null). `footer`: una ayuda abajo del panel. */
  render(menu: Menu | null, ticks: number, footer = ''): void {
    if (!menu) {
      this.hide();
      return;
    }
    const items = menu.items.slice(0, MAX_ROWS);
    const height = PANEL.pad * 2 + PANEL.titleGap + items.length * PANEL.rowHeight + (footer ? PANEL.rowHeight : 0);
    const top = Math.round(Math.max(4, Math.min(GAME_HEIGHT - height - 4, this.centerY - height / 2)));
    const left = GAME_WIDTH / 2 - PANEL.width / 2;
    const right = GAME_WIDTH / 2 + PANEL.width / 2;
    this.panel.setVisible(true).setPosition(GAME_WIDTH / 2, top).setSize(PANEL.width, height);
    this.panel.setDisplaySize(PANEL.width, height);
    setPixelText(this.title, menu.title);
    this.title.setVisible(true).setPosition(GAME_WIDTH / 2, top + PANEL.pad);
    setPixelText(this.footer, footer);
    this.footer.setVisible(footer !== '').setPosition(GAME_WIDTH / 2, top + height - PANEL.pad - 8);
    this.bars.clear().setVisible(true);

    this.rows.forEach((row, i) => {
      const it = items[i];
      const show = it !== undefined;
      for (const o of [row.label, row.value]) o.setVisible(show);
      row.cursor.setVisible(false);
      if (!it) return;
      const y = top + PANEL.pad + PANEL.titleGap + i * PANEL.rowHeight;
      const selected = i === menu.cursor;
      const disabled = it.kind === 'action' && it.disabled === true;
      const color = disabled ? COLORS.disabled : selected ? COLORS.selected : COLORS.text;
      row.cursor.setPosition(left + 8, y).setVisible(selected && Math.floor(ticks / CURSOR_BLINK) % 2 === 0);
      setPixelText(row.label, it.label);
      row.label.setPosition(left + 18, y).setTint(color);
      setPixelText(row.value, valueText(it));
      row.value.setPosition(right - 10, y).setTint(disabled ? COLORS.disabled : COLORS.detail);
      if (it.kind === 'slider') this.drawSlider(it.value, it.max, right - 10, y, selected);
    });
  }

  private drawSlider(value: number, max: number, right: number, y: number, selected: boolean): void {
    const w = max * (SLIDER.cellW + SLIDER.gap);
    const x0 = right - w - 18;
    for (let i = 0; i < max; i++) {
      this.bars.fillStyle(i < value ? COLORS.sliderOn : COLORS.sliderOff, selected || i >= value ? 1 : 0.8);
      this.bars.fillRect(x0 + i * (SLIDER.cellW + SLIDER.gap), y + 1, SLIDER.cellW, SLIDER.cellH);
    }
  }
}

function valueText(it: MenuItem): string {
  if (it.kind === 'toggle') return it.value ? 'SÍ' : 'NO';
  if (it.kind === 'slider') return String(it.value);
  return it.detail ?? '';
}
