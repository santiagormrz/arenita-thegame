import type Phaser from 'phaser';
import type { LayerSwitcher } from '../objects/LayerSwitcher';
import { MODE_DOWN, MODE_FORWARD, modeFromAngle } from '../physics/angles';
import { PHYS } from '../physics/constants';
import type { PlayerBody, SensorDebug } from '../physics/player/PlayerBody';

const SENSOR_COLORS: Record<SensorDebug['name'], number> = {
  A: 0x00ff66,
  B: 0x33ddff,
  C: 0x3388ff,
  D: 0xffee33,
  E: 0xff66cc,
  F: 0xff3344,
};

/** Dibuja hitbox, sensores e interruptores de capa (overlay F1) en coordenadas de mundo. */
export function drawPhysicsDebug(g: Phaser.GameObjects.Graphics, p: PlayerBody, switchers: readonly LayerSwitcher[]): void {
  g.clear();

  for (const s of switchers) {
    g.lineStyle(1, s.right === 0 ? 0xffaa33 : 0x66aaff, 0.8);
    g.lineBetween(s.x + 0.5, s.top, s.x + 0.5, s.bottom);
  }

  // Hitbox en el marco del modo actual.
  const mode = modeFromAngle(p.angle);
  const f = MODE_FORWARD[mode] ?? { x: 1, y: 0 };
  const d = MODE_DOWN[mode] ?? { x: 0, y: 1 };
  const cx = Math.floor(p.x) + 0.5;
  const cy = Math.floor(p.y) + 0.5;
  const corner = (lx: number, ly: number) => ({ x: cx + f.x * lx + d.x * ly, y: cy + f.y * lx + d.y * ly });
  const pts = [
    corner(-p.widthRadius, -p.heightRadius),
    corner(p.widthRadius, -p.heightRadius),
    corner(p.widthRadius, p.heightRadius),
    corner(-p.widthRadius, p.heightRadius),
  ];
  g.lineStyle(1, 0xff00ff, 0.9);
  g.strokePoints(pts, true);

  // Ancho de empuje (paredes).
  g.lineStyle(1, 0xffffff, 0.35);
  const e = corner(-PHYS.pushRadius, 0);
  const fpt = corner(PHYS.pushRadius, 0);
  g.lineBetween(e.x, e.y, fpt.x, fpt.y);

  for (const s of p.sensors) {
    const color = SENSOR_COLORS[s.name];
    const sx = Math.floor(s.x) + 0.5;
    const sy = Math.floor(s.y) + 0.5;
    const alpha = s.active ? 1 : 0.35;
    g.lineStyle(1, color, alpha);
    if (s.hit) {
      g.lineBetween(sx, sy, s.hit.hitX + 0.5, s.hit.hitY + 0.5);
      g.fillStyle(color, alpha);
      g.fillRect(s.hit.hitX, s.hit.hitY, 1, 1);
    } else {
      g.lineBetween(sx, sy, sx + s.dirX * 8, sy + s.dirY * 8);
    }
    g.fillStyle(0xffffff, alpha);
    g.fillRect(Math.floor(s.x), Math.floor(s.y), 1, 1);
  }

  // Centro.
  g.fillStyle(0xffffff, 1);
  g.fillRect(Math.floor(p.x), Math.floor(p.y), 1, 1);
}
