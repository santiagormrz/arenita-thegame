import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { surfaceNear } from '../../scripts/levels/seat';
import { GAME_WIDTH } from '../../src/config';
import { PLAZA } from '../../src/entities/bosses/bossConstants';
import { PlazaVacuum } from '../../src/entities/bosses/PlazaVacuum';
import { PlaySession, type GameEvent } from '../../src/game/PlaySession';
import type { Level } from '../../src/levels/Level';
import { loadTiledLevel } from '../../src/levels/tiled/loadTiled';
import { Layer } from '../../src/physics/collision/types';
import { NO_INPUT } from '../../src/physics/player/PlayerBody';
import { input } from '../physics/helpers';

const load = (file: string) => loadTiledLevel(JSON.parse(readFileSync(join(process.cwd(), 'public', 'levels', `${file}.tmj`), 'utf8')));

/** "Bot" simple: corre a la derecha y salta si se traba, si hay un pozo adelante o si un perro lo empuja. */
function botRun(level: Level, maxFrames: number): { reached: boolean; deaths: number; x?: number; y?: number } {
  const s = new PlaySession({ ...level, enemies: [], boss: null });
  s.stats.lives = 99;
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
    if (jumpHold === 0 && p.grounded && (stuck > 10 || ahead || p.gsp < -1)) jumpHold = 40;
    const evs: GameEvent[] = s.step({ p1: input({ right: true, jumpPressed: jumpHold === 40, jumpHeld: jumpHold > 0 }), p2: NO_INPUT, fly: false });
    if (jumpHold > 0) jumpHold--;
    if (evs.some((e) => e.type === 'death')) deaths++;
  }
  return { reached: false, deaths, x: s.body.x, y: s.body.y };
}

describe.each(['vicoer-1', 'vicoer-2'])('%s', (file) => {
  const { level, warnings } = load(file);

  it('carga sin avisos, es de Vicoer y tiene los juegos de la plaza, perros y aspersores', () => {
    expect(warnings).toEqual([]);
    expect(level.art?.zone).toBe('vicoer');
    expect(level.art?.act).toBe(file === 'vicoer-1' ? 1 : 2);
    expect(level.goal).toBeTruthy();
    expect(level.objects.filter((o) => o.type === 'bowl').length).toBeGreaterThanOrEqual(3);
    const types = new Set(level.objects.map((o) => o.type));
    for (const t of ['swing', 'sandpit', 'hose', 'dog', 'seesaw'] as const) expect(types.has(t), t).toBe(true);
    const kinds = new Set(level.enemies.map((e) => e.kind));
    for (const k of ['sprinkler', 'bag', 'skinny', 'chubby', 'thrower'] as const) expect(kinds.has(k), k).toBe(true);
    expect(level.switchers.length).toBeGreaterThanOrEqual(3);
  });

  it('los objetos de piso están apoyados', () => {
    for (const o of level.objects) {
      if (o.type === 'bowl' || o.type === 'monitor' || o.type === 'seesaw' || o.type === 'hose' || o.type === 'sandpit' || o.type === 'dog') {
        const x = o.type === 'sandpit' || o.type === 'dog' ? o.x + 8 : o.x;
        const solid = level.map.isSolid(x, o.y + 1, Layer.A, 'down') || level.map.isSolid(x, o.y + 1, Layer.B, 'down');
        expect(solid, `${o.type} en x ${o.x}`).toBe(true);
        expect(level.map.isSolid(x, o.y - 2, Layer.A, 'up'), `${o.type} enterrado en x ${o.x}`).toBe(false);
      }
    }
  });

  it('cada manguera llega al camino de arriba que tiene encima', () => {
    for (const o of level.objects) {
      if (o.type !== 'hose') continue;
      // El chorro tira a −lift: sube lift²/(2g) px. Tiene que pasar la plataforma de arriba.
      expect(o.height).toBeGreaterThanOrEqual(110);
    }
  });

  it('se puede llegar a Santi corriendo y saltando', () => {
    const r = botRun(level, 60 * 60 * 4);
    expect(r.reached, `murió ${r.deaths} veces, quedó en ${r.x?.toFixed(0)}, ${r.y?.toFixed(0)}`).toBe(true);
  });
});

describe('jefe de Vicoer (acto 2)', () => {
  const { level } = load('vicoer-2');

  it('la plaza es un tramo plano de un ancho de pantalla, antes de Santi', () => {
    const b = level.boss;
    if (!b || b.kind !== 'plaza' || !level.goal) throw new Error('sin plaza');
    expect(b.x1 - b.x0).toBe(GAME_WIDTH);
    expect(level.goal.x).toBeGreaterThan(b.x1);
    for (let x = b.x0 - 100; x < b.x1 + 100; x += 16) expect(surfaceNear(level.map, x, b.floor, 6), `piso en x ${x}`).toBe(b.floor);
  });

  it('se le gana escapando de la succión, saltando la pelusa y pegándole con la cúpula abierta', () => {
    const b = level.boss;
    if (!b) throw new Error('sin jefe');
    const s = new PlaySession({ ...level, enemies: [] });
    s.stats.lives = 99;
    s.body.x = b.x0 - 150;
    s.body.y = b.floor - 20;
    s.cam.snapTo(s.body);
    let hold = 0;
    let won = false;
    let deaths = 0;
    const events = new Set<string>();
    for (let f = 0; f < 60 * 60 * 6 && !won; f++) {
      const p = s.body;
      const fight = s.bossFight;
      const v = fight?.boss instanceof PlazaVacuum ? fight.boss : null;
      let goal = b.x0 + 120;
      let jump = false;
      let full = false;
      if (s.cutscene) jump = f % 2 === 0;
      else if (v && v.phase === 'fight') {
        const front = v.facing;
        // La punta lejos del cabezal.
        const far = front > 0 ? b.x1 - 30 : b.x0 + 40;
        const edge = v.nozzleX + front * (PLAZA.pullReach + 24);
        const safe = Math.max(b.x0 + 40, Math.min(b.x1 - 30, edge));
        if (v.mode === 'warn' || v.mode === 'suck' || v.mode === 'gulp' || v.mode === 'turn') goal = v.mode === 'turn' ? far : safe;
        else if (v.mode === 'spit') {
          if (v.weakBox()) {
            goal = v.pilotX;
            const dx = Math.abs(v.pilotX - p.x);
            if (p.grounded && hold === 0 && dx < 60 && dx > 20) jump = full = true;
          } else goal = far;
          // Salta las bolas de pelusa que vienen.
          if (v.balls.some((d) => Math.abs(d.x - p.x) < 40 && Math.sign(p.x - d.x) === Math.sign(d.vx)) && p.grounded && hold === 0) jump = true;
        } else if (v.mode === 'drive') {
          // Viene hacia ella: la salta por arriba.
          const dx = p.x - v.x;
          goal = v.x;
          if (Math.sign(dx) === v.facing && Math.abs(dx) < PLAZA.bodyHalfWidth + 50 && p.grounded && hold === 0) jump = full = true;
          if (Math.sign(dx) !== v.facing) goal = v.facing > 0 ? b.x0 + 40 : b.x1 - 30;
        }
      }
      if (jump && !s.cutscene) hold = full ? 24 : 12;
      const right = goal > p.x + 3;
      const left = goal < p.x - 3;
      if (hold > 0) hold--;
      const evs = s.step({ p1: input({ right, left, jumpPressed: jump, jumpHeld: hold > 0 || jump }), p2: NO_INPUT, fly: false });
      for (const e of evs) events.add(e.type);
      if (evs.some((e) => e.type === 'death')) deaths++;
      if (s.stats.croquetas === 0 && !p.dead) s.stats.croquetas = 10;
      won = fight?.state === 'open';
    }
    expect(s.bossFight?.boss.hp, `murió ${deaths} veces`).toBe(0);
    expect(won).toBe(true);
  });
});
