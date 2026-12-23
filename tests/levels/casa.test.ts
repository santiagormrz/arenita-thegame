import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { surfaceNear } from '../../scripts/levels/seat';
import { GAME_WIDTH } from '../../src/config';
import { FINAL } from '../../src/entities/bosses/bossConstants';
import { GiantVacuum } from '../../src/entities/bosses/GiantVacuum';
import { PlaySession, type GameEvent } from '../../src/game/PlaySession';
import type { Level } from '../../src/levels/Level';
import { loadTiledLevel } from '../../src/levels/tiled/loadTiled';
import { Layer } from '../../src/physics/collision/types';
import { NO_INPUT } from '../../src/physics/player/PlayerBody';
import { input } from '../physics/helpers';

const load = (file: string) => loadTiledLevel(JSON.parse(readFileSync(join(process.cwd(), 'public', 'levels', `${file}.tmj`), 'utf8')));

/** "Bot" simple: corre a la derecha y salta si se traba o si algo la empuja para atrás. */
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
    if (jumpHold === 0 && p.grounded && (stuck > 10 || p.gsp < -1)) jumpHold = 40;
    const evs: GameEvent[] = s.step({ p1: input({ right: true, jumpPressed: jumpHold === 40, jumpHeld: jumpHold > 0 }), p2: NO_INPUT, fly: false });
    if (jumpHold > 0) jumpHold--;
    if (evs.some((e) => e.type === 'death')) deaths++;
  }
  return { reached: false, deaths, x: s.body.x, y: s.body.y };
}

describe('casa-1', () => {
  const { level, warnings } = load('casa-1');

  it('carga sin avisos, es de la Casa y tiene pantuflas y mini aspiradoras', () => {
    expect(warnings).toEqual([]);
    expect(level.art?.zone).toBe('casa');
    expect(level.goal).toBeTruthy();
    expect(level.objects.filter((o) => o.type === 'bowl').length).toBeGreaterThanOrEqual(4);
    const slippers = level.objects.filter((o) => o.type === 'slipper');
    expect(slippers.length).toBeGreaterThanOrEqual(6);
    expect(slippers.some((o) => o.type === 'slipper' && o.width > 72)).toBe(true);
    expect(level.enemies.filter((e) => e.kind === 'vacuum').length).toBeGreaterThanOrEqual(10);
    expect(level.boss?.kind).toBe('final');
  });

  it('los objetos de piso están apoyados', () => {
    for (const o of level.objects) {
      if (o.type === 'bowl' || o.type === 'monitor' || o.type === 'slipper' || o.type === 'spring') {
        const x = o.type === 'slipper' ? o.x + 8 : o.x;
        const solid = level.map.isSolid(x, o.y + 1, Layer.A, 'down') || level.map.isSolid(x, o.y + 1, Layer.B, 'down');
        expect(solid, `${o.type} en x ${o.x}`).toBe(true);
        expect(level.map.isSolid(x, o.y - 2, Layer.A, 'up'), `${o.type} enterrado en x ${o.x}`).toBe(false);
      }
    }
  });

  it('las pantuflas que caminan pisan piso parejo en todo su recorrido', () => {
    for (const o of level.objects) {
      if (o.type !== 'slipper' || o.width <= 72) continue;
      for (let x = o.x; x <= o.x + o.width; x += 16) expect(surfaceNear(level.map, x, o.y, 4), `pantufla en x ${x}`).toBe(o.y);
    }
  });

  it('se puede llegar a Santi corriendo y saltando', () => {
    const r = botRun(level, 60 * 60 * 4);
    expect(r.reached, `murió ${r.deaths} veces, quedó en ${r.x?.toFixed(0)}, ${r.y?.toFixed(0)}`).toBe(true);
  });

  it('el living grande es plano, de un ancho de pantalla, antes de Santi', () => {
    const b = level.boss;
    if (!b || b.kind !== 'final' || !level.goal) throw new Error('sin jefe final');
    expect(b.x1 - b.x0).toBe(GAME_WIDTH);
    expect(level.goal.x).toBeGreaterThan(b.x1);
    for (let x = b.x0 - 100; x < b.x1 + 100; x += 16) expect(surfaceNear(level.map, x, b.floor, 6), `piso en x ${x}`).toBe(b.floor);
  });

  it('se le gana a La Aspiradora gigante en sus tres fases', () => {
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
    let helped = false;
    for (let f = 0; f < 60 * 60 * 8 && !won; f++) {
      const p = s.body;
      const fight = s.bossFight;
      const v = fight?.boss instanceof GiantVacuum ? fight.boss : null;
      let goal = b.x0 + 120;
      let jump = false;
      let full = false;
      if (s.cutscene) jump = f % 2 === 0;
      else if (v && v.phase === 'fight') {
        if (v.helper.state === 'jam') helped = true;
        const mid = (b.x0 + b.x1) / 2;
        // El lado lejos de la máquina.
        const away = v.x < mid ? b.x1 - 30 : b.x0 + 40;
        const edge = v.brushX + v.facing * (FINAL.pullReach + 24);
        const safe = Math.max(b.x0 + 40, Math.min(b.x1 - 30, edge));
        const dx = p.x - v.x;
        if (v.weakBox()) {
          goal = v.pilotX;
          const d = Math.abs(v.pilotX - p.x);
          if (p.grounded && hold === 0 && d < 64 && d > 18) jump = full = true;
        } else if (v.mode === 'warn' || v.mode === 'suck') goal = safe;
        else if (v.mode === 'charge' || v.mode === 'drive' || v.mode === 'rev') {
          // Viene hacia ella: la salta por arriba.
          goal = v.mode === 'rev' ? mid : p.x;
          if (Math.sign(dx) === v.facing && Math.abs(dx) < FINAL.bodyHalfWidth + (v.mode === 'charge' ? 70 : 46) && p.grounded && hold === 0) jump = full = true;
        } else goal = away;
        if (v.balls.some((d) => Math.abs(d.x - p.x) < 40 && Math.sign(p.x - d.x) === Math.sign(d.vx)) && p.grounded && hold === 0) jump = true;
      }
      if (jump && !s.cutscene) hold = full ? 24 : 12;
      const right = goal > p.x + 3;
      const left = goal < p.x - 3;
      if (hold > 0) hold--;
      const evs = s.step({ p1: input({ right, left, jumpPressed: jump, jumpHeld: hold > 0 || jump }), p2: NO_INPUT, fly: false });
      if (evs.some((e) => e.type === 'death')) deaths++;
      if (s.stats.croquetas === 0 && !p.dead) s.stats.croquetas = 10;
      won = fight?.state === 'open';
    }
    expect(s.bossFight?.boss.hp, `murió ${deaths} veces`).toBe(0);
    expect(helped).toBe(true);
    expect(won).toBe(true);
  });
});
