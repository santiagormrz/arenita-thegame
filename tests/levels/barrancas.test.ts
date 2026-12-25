import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { surfaceNear } from '../../scripts/levels/seat';
import { GAME_WIDTH } from '../../src/config';
import { Mower, slopeFloor } from '../../src/entities/bosses/Mower';
import { PlaySession, type GameEvent } from '../../src/game/PlaySession';
import type { Level } from '../../src/levels/Level';
import { loadTiledLevel } from '../../src/levels/tiled/loadTiled';
import { Layer } from '../../src/physics/collision/types';
import { NO_INPUT } from '../../src/physics/player/PlayerBody';
import { input } from '../physics/helpers';

const load = (file: string) => loadTiledLevel(JSON.parse(readFileSync(join(process.cwd(), 'public', 'levels', `${file}.tmj`), 'utf8')));

/** "Bot" simple: corre a la derecha y salta si se traba o si hay un pozo adelante. */
function botRun(level: Level, maxFrames: number): { reached: boolean; deaths: number; x?: number; y?: number } {
  const s = new PlaySession({ ...level, enemies: [], boss: null });
  let stuck = 0;
  let jumpHold = 0;
  let deaths = 0;
  let lastX = s.body.x;
  for (let f = 0; f < maxFrames; f++) {
    const p = s.body;
    if (s.arrival) return { reached: true, deaths };
    stuck = Math.abs(p.x - lastX) < 0.5 ? stuck + 1 : 0;
    lastX = p.x;
    const ahead = p.grounded && !level.map.isSolid(p.x + 40, p.y + 60, Layer.A, 'down') && !level.map.isSolid(p.x + 40, p.y + 200, Layer.A, 'down');
    if (jumpHold === 0 && p.grounded && (stuck > 10 || ahead)) jumpHold = 40;
    const evs: GameEvent[] = s.step({ p1: input({ right: true, jumpPressed: jumpHold === 40, jumpHeld: jumpHold > 0 }), p2: NO_INPUT, fly: false });
    if (jumpHold > 0) jumpHold--;
    if (evs.some((e) => e.type === 'death')) deaths++;
  }
  return { reached: false, deaths, x: s.body.x, y: s.body.y };
}

describe.each(['barrancas-1', 'barrancas-2'])('%s', (file) => {
  const { level, warnings } = load(file);

  it('carga sin avisos, es de la zona Barrancas y tiene meta, tazones, pelota y puentes', () => {
    expect(warnings).toEqual([]);
    expect(level.art?.zone).toBe('barrancas');
    expect(level.goal).toBeTruthy();
    expect(level.objects.filter((o) => o.type === 'bowl').length).toBeGreaterThanOrEqual(3);
    expect(level.ballTriggers.length).toBeGreaterThanOrEqual(1);
    expect(level.ballTriggers.length).toBeLessThanOrEqual(2);
    expect(level.objects.some((o) => o.type === 'bridge')).toBe(true);
    const kinds = new Set(level.enemies.map((e) => e.kind));
    expect(kinds.has('rat') && kinds.has('cicada')).toBe(true);
  });

  it('los objetos de piso están apoyados', () => {
    for (const o of level.objects) {
      if (o.type !== 'bowl' && o.type !== 'monitor' && o.type !== 'spring' && o.type !== 'booster') continue;
      const solid = level.map.isSolid(o.x, o.y + 1, Layer.A, 'down') || level.map.isSolid(o.x, o.y + 1, Layer.B, 'down');
      expect(solid, `${o.type} en x ${o.x}`).toBe(true);
      expect(level.map.isSolid(o.x, o.y - 2, Layer.A, 'up'), `${o.type} enterrado en x ${o.x}`).toBe(false);
      for (const dx of [-8, 8]) {
        const s = surfaceNear(level.map, o.x + dx, o.y, 12);
        expect(s !== null && Math.abs(s - o.y) <= 2, `${o.type} flota en x ${o.x + dx}`).toBe(true);
      }
    }
  });

  it('los puentes cruzan un pozo, al ras del piso de los dos lados', () => {
    for (const o of level.objects) {
      if (o.type !== 'bridge') continue;
      expect(level.map.isSolid(o.x + o.width / 2, o.y + 40, Layer.A, 'down')).toBe(false);
      expect(surfaceNear(level.map, o.x - 4, o.y, 4)).toBe(o.y);
      expect(surfaceNear(level.map, o.x + o.width + 4, o.y, 4)).toBe(o.y);
    }
  });

  it('se puede llegar a Santi corriendo y saltando', () => {
    const r = botRun(level, 60 * 60 * 4);
    expect(r.reached, `murió ${r.deaths} veces, quedó en ${r.x?.toFixed(0)}, ${r.y?.toFixed(0)}`).toBe(true);
  });
});

describe('jefe de Barrancas (acto 2)', () => {
  const { level } = load('barrancas-2');

  it('la arena es una pendiente igual a la que usa la cortadora, antes de Santi', () => {
    const b = level.boss;
    if (!b || b.kind !== 'cortadora' || !level.goal) throw new Error('sin cortadora');
    expect(b.x1 - b.x0).toBe(GAME_WIDTH);
    expect(level.goal.x).toBeGreaterThan(b.x1);
    for (let x = b.x0 + 4; x < b.x1; x += 16) {
      const s = surfaceNear(level.map, x, slopeFloor(b, x), 6);
      expect(s !== null && Math.abs(s - slopeFloor(b, x)) <= 2, `piso en x ${x}`).toBe(true);
    }
  });

  it('se le puede ganar saltando la cortadora y pegándole cuando queda mareada', () => {
    const b = level.boss;
    if (!b) throw new Error('sin jefe');
    const s = new PlaySession({ ...level, enemies: [] });
    s.stats.lives = 99;
    s.body.x = b.x0 - 200;
    s.body.y = b.floor - 20;
    s.cam.snapTo(s.body);
    const home = b.x0 + 80;
    let hold = 0;
    let won = false;
    for (let f = 0; f < 60 * 60 * 4 && !won; f++) {
      const p = s.body;
      const fight = s.bossFight;
      const m = fight?.boss instanceof Mower ? fight.boss : null;
      let right = false;
      let left = false;
      let jump = false;
      if (s.cutscene) jump = f % 2 === 0;
      else if (!fight || fight.state === 'idle') right = true;
      else if (m && m.phase === 'fight') {
        const dx = m.x - p.x;
        if (m.mode === 'crash' && m.invulnerable === 0) {
          // A tiro: se le tira encima a La Aspiradora.
          right = m.pilotX > p.x + 3;
          left = m.pilotX < p.x - 3;
          if (p.grounded && hold === 0 && Math.abs(m.pilotX - p.x) < 40) {
            hold = 30;
            jump = true;
          }
        } else {
          // Esquiva los terrones: se aleja de donde van a caer.
          const landing = m.clumps.map((c) => c.x + c.vx * Math.max(0, (-c.vy * 2) / 0.16)).find((x) => Math.abs(x - p.x) < 48);
          const goal = landing === undefined ? home : landing > p.x ? landing - 80 : landing + 80;
          right = goal > p.x + 3;
          left = goal < p.x - 3;
          // Salta la cortadora que baja, o por encima de ella si le queda en el camino.
          const charging = m.mode === 'charge' && dx > 0 && dx < 40 + Math.abs(m.vx) * 14;
          const inTheWay = m.mode !== 'charge' && Math.abs(dx) < 56 && Math.sign(dx) === Math.sign(goal - p.x);
          if ((charging || inTheWay) && p.grounded && hold === 0) {
            hold = 30;
            jump = true;
          }
        }
      } else {
        right = home > p.x + 3;
        left = home < p.x - 3;
      }
      if (hold > 0) hold--;
      s.step({ p1: input({ right, left, jumpPressed: jump, jumpHeld: hold > 0 || jump }), p2: NO_INPUT, fly: false });
      // Llega con croquetas (como en el juego): un golpe no la mata.
      if (s.stats.croquetas === 0 && !s.body.dead) s.stats.croquetas = 10;
      won = fight?.state === 'open';
    }
    expect(s.bossFight?.boss.hp).toBe(0);
    expect(won).toBe(true);
  });
});
