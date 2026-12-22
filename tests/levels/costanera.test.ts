import { GAME_WIDTH } from '../../src/config';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { surfaceNear } from '../../scripts/levels/seat';
import { HarpoonBoat } from '../../src/entities/bosses/HarpoonBoat';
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
  // Sin enemigos ni jefe: solo el recorrido (al jefe se lo prueba aparte).
  const s = new PlaySession({ ...level, enemies: [], boss: null });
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
      // Sin flotar de un costado: el piso bajo los bordes está a lo sumo a 2 px.
      if (o.type !== 'bubbles') {
        for (const dx of [-8, 8]) {
          const s = surfaceNear(level.map, o.x + dx, o.y, 12);
          expect(s !== null && Math.abs(s - o.y) <= 2, `${o.type} flota en x ${o.x + dx}`).toBe(true);
        }
      }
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

describe('jefe de la Costanera (acto 2)', () => {
  const { level } = load('costanera-2');

  it('la arena está al final, antes de Santi, con agua en el canal', () => {
    const b = level.boss;
    expect(b).toBeTruthy();
    if (!b || !level.goal) return;
    expect(b.x1 - b.x0).toBe(GAME_WIDTH);
    expect(level.goal.x).toBeGreaterThan(b.x1);
    const mid = (b.x0 + b.x1) / 2;
    const surface = b.kind === 'lancha' ? b.surface : NaN;
    expect(level.water.some((z) => mid >= z.x0 && mid < z.x1 && z.top === surface)).toBe(true);
    // Los muelles son piso firme.
    expect(level.map.isSolid(b.x0 + 20, b.floor + 1, Layer.A, 'down')).toBe(true);
    expect(level.map.isSolid(b.x1 - 20, b.floor + 1, Layer.A, 'down')).toBe(true);
  });

  it('se le puede ganar saltando el arpón y saltándole encima', () => {
    const b = level.boss;
    if (!b) throw new Error('sin jefe');
    const s = new PlaySession({ ...level, enemies: [] });
    s.stats.lives = 99;
    // Arranca justo antes de la arena.
    s.body.x = b.x0 - 200;
    s.body.y = b.floor - 20;
    s.cam.snapTo(s.body);
    const pierEdge = b.x0 + 104 - 14;
    let hold = 0;
    let won = false;
    for (let f = 0; f < 60 * 60 * 3 && !won; f++) {
      const p = s.body;
      const fight = s.bossFight;
      const boat = fight?.boss instanceof HarpoonBoat ? fight.boss : null;
      let right = false;
      let left = false;
      let jump = false;
      if (s.cutscene) jump = f % 2 === 0;
      else if (!fight || fight.state === 'idle') {
        // Camina a la arena; salta lo que la traba (el monitor).
        right = true;
        if (p.grounded && hold === 0 && Math.abs(p.gsp) < 0.5 && f > 30) {
          hold = 30;
          jump = true;
        }
      }
      else if (boat && boat.phase !== 'fight') {
        right = p.x < pierEdge - 4;
        left = p.x > pierEdge + 4;
      } else if (boat) {
        const incoming = boat.harpoon === 'fly' && Math.sign(p.x - boat.hx) === boat.hdir && Math.abs(boat.hx - p.x) < 70;
        const dx = boat.pilotX - p.x;
        const chase = boat.invulnerable === 0 && Math.abs(dx) < 100 && boat.harpoon !== 'fly';
        const goal = chase ? boat.pilotX : pierEdge;
        right = goal > p.x + 3;
        left = goal < p.x - 3;
        const wantJump = incoming || (chase && Math.abs(dx) < 48) || (p.underwater && Math.abs(goal - p.x) > 30);
        if (p.grounded && hold === 0 && wantJump) {
          hold = 30;
          jump = true;
        }
      }
      if (hold > 0) hold--;
      s.step({ p1: input({ right, left, jumpPressed: jump, jumpHeld: hold > 0 || jump }), p2: NO_INPUT, fly: false });
      won = fight?.state === 'open';
    }
    expect(s.bossFight?.boss.hp).toBe(0);
    expect(won).toBe(true);
  });
});
