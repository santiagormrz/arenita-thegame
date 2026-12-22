import { describe, expect, it } from 'vitest';
import { GAME_WIDTH } from '../../src/config';
import { BOSS } from '../../src/entities/bosses/bossConstants';
import type { HarpoonBoat } from '../../src/entities/bosses/HarpoonBoat';
import { BossFight, type BossSpec } from '../../src/game/bossFight';
import { PlaySession, type GameEvent, type SessionInput } from '../../src/game/PlaySession';
import type { Level } from '../../src/levels/Level';
import { NO_INPUT, PlayerBody, type PhysicsInput } from '../../src/physics/player/PlayerBody';
import { input } from '../physics/helpers';
import { FLOOR, testLevel } from '../objects/helpers';

const SPEC: BossSpec = { kind: 'lancha', x0: 800, x1: 800 + GAME_WIDTH, floor: FLOOR, surface: FLOOR - 40 };
// (En la prueba el piso es todo macizo: la lancha flota un poco más arriba para que se la pueda saltar.)
const idle: SessionInput = { p1: NO_INPUT, p2: NO_INPUT, fly: false };
const p1 = (i: PhysicsInput): SessionInput => ({ p1: i, p2: NO_INPUT, fly: false });

function bossLevel(ballTriggers: number[] = []): Level {
  return { ...testLevel([]), boss: SPEC, ballTriggers };
}

function run(s: PlaySession, frames: number, inp: SessionInput | ((f: number) => SessionInput) = idle): GameEvent[] {
  const out: GameEvent[] = [];
  for (let f = 0; f < frames; f++) out.push(...s.step(typeof inp === 'function' ? inp(f) : inp));
  return out;
}

const bossWhat = (evs: GameEvent[]) => evs.flatMap((e) => (e.type === 'boss' ? [e.what] : []));

/** Camina a la derecha hasta que se cierra la arena; devuelve los eventos. */
function enterArena(s: PlaySession): GameEvent[] {
  const out: GameEvent[] = [];
  for (let f = 0; f < 900 && !bossWhat(out).includes('start'); f++) out.push(...s.step(p1(input({ right: true }))));
  return out;
}

/** Entra, espera que la lancha salga del agua y pasa el diálogo apretando salto. */
function startFight(s: PlaySession): void {
  enterArena(s);
  for (let f = 0; f < 3000 && s.bossFight?.boss.phase !== 'fight'; f++) s.step(p1(input({ jumpPressed: f % 2 === 0 })));
}

describe('pelea contra el jefe', () => {
  it('al entrar se cierra la arena con la cámara y no se puede salir', () => {
    const s = new PlaySession(bossLevel());
    const ev = enterArena(s);
    expect(bossWhat(ev)).toContain('start');
    expect(s.cam.x).toBe(SPEC.x0);
    expect(s.cam.bounds).toMatchObject({ left: SPEC.x0, right: SPEC.x1 });
    expect(s.bossFight?.active).toBe(true);
    run(s, 240, p1(input({ left: true })));
    expect(s.body.x).toBeGreaterThanOrEqual(SPEC.x0 + BOSS.wallMargin);
    expect(s.cam.x).toBe(SPEC.x0);
  });

  it('la lancha sale del agua, habla (sin control) y después pelea', () => {
    const s = new PlaySession(bossLevel());
    enterArena(s);
    const ev = run(s, 200);
    expect(bossWhat(ev)).toContain('arrived');
    expect(ev).toContainEqual({ type: 'cutscene', id: 'costaneraBossIntro' });
    expect(s.cutscene).not.toBeNull();
    // Durante la escena la entrada no mueve a Arenita.
    const x = s.body.x;
    run(s, 60, p1(input({ right: true })));
    expect(Math.abs(s.body.x - x)).toBeLessThan(1);
    // Con el salto se pasa el diálogo y arranca la pelea.
    const rest = run(s, 400, (f) => p1(input({ jumpPressed: f % 2 === 0 })));
    expect(rest).toContainEqual({ type: 'cutscene', id: null });
    expect(s.bossFight?.boss.phase).toBe('fight');
  });

  it('saltarle encima a La Aspiradora le saca vida; al último golpe da puntos, se escapa y abre la arena', () => {
    const s = new PlaySession(bossLevel());
    startFight(s);
    const b = s.bossFight?.boss;
    if (!b) throw new Error('sin jefe');
    b.hp = 1;
    const score = s.stats.score;
    // Arenita cayendo en salto justo sobre La Aspiradora.
    const p = s.body;
    p.grounded = false;
    p.jumping = true;
    p.x = b.pilotX;
    p.y = b.pilotY - 10;
    p.xsp = 0;
    p.ysp = 3;
    const ev = run(s, 1);
    expect(bossWhat(ev)).toEqual(expect.arrayContaining(['hit', 'defeated']));
    expect(s.stats.score).toBe(score + BOSS.points);
    expect(p.ysp).toBeLessThan(0);
    const after = run(s, BOSS.defeatFrames + BOSS.escapeFrames + 400, (f) => p1(input({ jumpPressed: f % 3 === 0 })));
    expect(after).toContainEqual({ type: 'cutscene', id: 'costaneraBossOutro' });
    expect(bossWhat(after)).toContain('escaped');
    expect(s.bossFight?.state).toBe('open');
    expect(s.cam.bounds.right).toBe(testLevel([]).bounds.right);
    // Ya se puede seguir a la derecha.
    run(s, 300, p1(input({ right: true })));
    expect(s.body.x).toBeGreaterThan(SPEC.x1);
  });

  it('el arpón lastima a Arenita si no salta', () => {
    const s = new PlaySession(bossLevel());
    s.stats.croquetas = 10;
    startFight(s);
    const ev = run(s, 600);
    expect(bossWhat(ev)).toContain('fire');
    expect(ev.some((e) => e.type === 'hurt')).toBe(true);
  });

  it('perder una vida antes de ganar reinicia al jefe y abre la arena', () => {
    const s = new PlaySession(bossLevel());
    startFight(s);
    s.bossFight?.boss.hit(0);
    s.damage(s.body.x);
    expect(s.body.dead).toBe(true);
    run(s, 200);
    expect(s.bossFight?.state).toBe('idle');
    expect(s.bossFight?.boss.phase).toBe('waiting');
    expect(s.bossFight?.boss.hp).toBe(BOSS.hp);
    expect(s.cam.bounds.right).toBe(testLevel([]).bounds.right);
    expect(s.cutscene).toBeNull();
  });

  it('con el jefe en pantalla no hay evento pelota, y el que estaba en curso se corta', () => {
    const s = new PlaySession(bossLevel([SPEC.x0 + 100]));
    run(s, 30);
    s.companion.startBallEvent(s.view, 1);
    expect(s.companion.mode).toBe('ball');
    startFight(s);
    expect(s.companion.mode).not.toBe('ball');
    for (let f = 0; f < 600; f++) {
      s.step(p1(input({ right: f % 120 < 60, left: f % 120 >= 60 })));
      expect(s.companion.mode).not.toBe('ball');
    }
  });
});

describe('contactos con el jefe', () => {
  const fight = () => {
    const f = new BossFight(SPEC);
    f.boss.begin();
    for (let i = 0; i < 200; i++) f.boss.step({ target: { x: SPEC.x0 + 50, y: FLOOR - 14 } });
    f.boss.fight();
    return f;
  };

  it('tocar el casco sin atacar lastima; atacando solo rebota', () => {
    const f = fight();
    const p = new PlayerBody(f.boss.x, (f.boss as HarpoonBoat).deckY + 16);
    expect(f.touch(p, false, false).hurtFrom).not.toBeNull();
    p.grounded = false;
    p.ysp = 2;
    const c = f.touch(p, true, false);
    expect(c.hurtFrom).toBeNull();
    expect(c.hit).toBe(false);
    expect(p.ysp).toBeLessThan(0);
  });

  it('invencible no se lastima con nada', () => {
    const f = fight();
    const p = new PlayerBody(f.boss.x, (f.boss as HarpoonBoat).deckY + 16);
    expect(f.touch(p, true, true).hurtFrom).toBeNull();
  });

  it('a La Aspiradora solo se le pega atacando', () => {
    const f = fight();
    const p = new PlayerBody(f.boss.pilotX, f.boss.pilotY);
    expect(f.touch(p, false, false).hit).toBe(false);
    expect(f.touch(p, true, false).hit).toBe(true);
  });
});
