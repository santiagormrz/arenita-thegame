import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PlaySession, type GameEvent } from '../../src/game/PlaySession';
import type { Level } from '../../src/levels/Level';
import { loadTiledLevel } from '../../src/levels/tiled/loadTiled';
import { Layer } from '../../src/physics/collision/types';
import { NO_INPUT } from '../../src/physics/player/PlayerBody';
import { input } from '../physics/helpers';

const load = (file: string) => loadTiledLevel(JSON.parse(readFileSync(join(process.cwd(), 'public', 'levels', `${file}.tmj`), 'utf8')));

/** "Bot" simple: corre a la derecha y salta si se traba o si hay un pozo adelante. */
function botRun(level: Level, maxFrames: number): { reached: boolean; frames: number; deaths: number; x?: number; y?: number } {
  const s = new PlaySession({ ...level, enemies: [] });
  let stuck = 0;
  let jumpHold = 0;
  let deaths = 0;
  let lastX = s.body.x;
  for (let f = 0; f < maxFrames; f++) {
    const p = s.body;
    if (s.arrival) return { reached: true, frames: f, deaths };
    stuck = Math.abs(p.x - lastX) < 0.5 ? stuck + 1 : 0;
    lastX = p.x;
    const ahead = p.grounded && !level.map.isSolid(p.x + 40, p.y + 60, Layer.A, 'down') && !level.map.isSolid(p.x + 40, p.y + 200, Layer.A, 'down');
    if (jumpHold === 0 && p.grounded && (stuck > 10 || ahead)) jumpHold = 40;
    const jumping = jumpHold > 0;
    const evs: GameEvent[] = s.step({ p1: input({ right: true, jumpPressed: jumpHold === 40, jumpHeld: jumping }), p2: NO_INPUT, fly: false });
    if (jumpHold > 0) jumpHold--;
    if (evs.some((e) => e.type === 'death')) deaths++;
  }
  return { reached: false, frames: maxFrames, deaths, x: s.body.x, y: s.body.y };
}

describe.each(['costanera-1', 'costanera-2'])('%s', (file) => {
  const { level, warnings } = load(file);

  it('carga sin avisos y tiene inicio, meta, tazones y pelota', () => {
    expect(warnings).toEqual([]);
    expect(level.goal).toBeTruthy();
    expect(level.objects.filter((o) => o.type === 'bowl').length).toBeGreaterThanOrEqual(3);
    expect(level.ballTriggers.length).toBeGreaterThanOrEqual(1);
    expect(level.ballTriggers.length).toBeLessThanOrEqual(2);
    expect(level.water.length).toBeGreaterThan(0);
  });

  it('los objetos de piso están apoyados', () => {
    for (const o of level.objects) {
      if (o.type !== 'bowl' && o.type !== 'monitor' && o.type !== 'spring' && o.type !== 'booster' && o.type !== 'bubbles') continue;
      const solid = level.map.isSolid(o.x, o.y + 1, Layer.A, 'down') || level.map.isSolid(o.x, o.y + 1, Layer.B, 'down');
      expect(solid, `${o.type} en x ${o.x}`).toBe(true);
      expect(level.map.isSolid(o.x, o.y - 2, Layer.A, 'up'), `${o.type} enterrado en x ${o.x}`).toBe(false);
    }
    if (level.goal) expect(level.map.isSolid(level.goal.x, level.goal.y + 1, Layer.A, 'down')).toBe(true);
  });

  it('los camalotes y burbujeros están en el agua', () => {
    for (const o of level.objects) {
      if (o.type !== 'camalote' && o.type !== 'bubbles') continue;
      expect(level.water.some((z) => o.x >= z.x0 && o.x < z.x1), `${o.type} en x ${o.x}`).toBe(true);
    }
  });

  it('se puede llegar a Santi corriendo y saltando', () => {
    const r = botRun(level, 60 * 60 * 4);
    expect(r.reached, `murió ${r.deaths} veces, quedó en ${r.x?.toFixed(0)}, ${r.y?.toFixed(0)}`).toBe(true);
  });
});
