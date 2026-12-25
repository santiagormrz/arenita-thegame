import { describe, expect, it } from 'vitest';
import { GAME } from '../../src/game/gameConstants';
import { PlaySession, type GameEvent, type SessionInput } from '../../src/game/PlaySession';
import { PlayerStats } from '../../src/game/PlayerStats';
import { OBJ } from '../../src/objects/objectConstants';
import { PHYS } from '../../src/physics/constants';
import { NO_INPUT, type PhysicsInput } from '../../src/physics/player/PlayerBody';
import { input } from '../physics/helpers';
import { FLOOR, testLevel } from '../objects/helpers';

const idle: SessionInput = { p1: NO_INPUT, p2: NO_INPUT, fly: false };
const p1 = (i: PhysicsInput): SessionInput => ({ p1: i, p2: NO_INPUT, fly: false });

function run(s: PlaySession, frames: number, inp: SessionInput | ((f: number) => SessionInput) = idle): GameEvent[] {
  const out: GameEvent[] = [];
  for (let f = 0; f < frames; f++) out.push(...s.step(typeof inp === 'function' ? inp(f) : inp));
  return out;
}

const has = (evs: GameEvent[], type: GameEvent['type']) => evs.some((e) => e.type === type);

describe('croquetas y vidas', () => {
  it('cada 100 croquetas, una vida extra', () => {
    const st = new PlayerStats();
    expect(st.addCroquetas(99)).toBe(0);
    expect(st.addCroquetas(1)).toBe(1);
    expect(st.lives).toBe(GAME.startLives + 1);
    expect(st.addCroquetas(250)).toBe(2);
    expect(st.lives).toBe(GAME.startLives + 3);
  });

  it('premios de los monitores', () => {
    const st = new PlayerStats();
    st.applyMonitor('croquetas');
    expect(st.croquetas).toBe(OBJ.monitor.croquetas);
    st.applyMonitor('shield');
    expect(st.shield).toBe(true);
    st.applyMonitor('shoes');
    expect(st.shoes).toBe(OBJ.monitor.shoesFrames);
    st.applyMonitor('invincible');
    expect(st.vulnerable).toBe(false);
    st.applyMonitor('life');
    expect(st.lives).toBe(GAME.startLives + 1);
    expect(st.score).toBe(5 * OBJ.monitor.score);
  });

  it('las pantuflas aceleran a Arenita mientras duran', () => {
    const s = new PlaySession(testLevel([]));
    s.stats.shoes = 10;
    s.step(idle);
    expect(s.body.speedShoes).toBe(true);
    run(s, 12);
    expect(s.body.speedShoes).toBe(false);
  });
});

describe('daño', () => {
  it('con croquetas: las desparrama, sale despedida y queda invulnerable un rato', () => {
    const s = new PlaySession(testLevel([]));
    s.stats.croquetas = 20;
    const ev = s.damage(s.body.x + 10);
    expect(has(ev, 'hurt')).toBe(true);
    expect(s.stats.croquetas).toBe(0);
    expect(s.objects.loose).toHaveLength(20);
    expect(s.body.hurt).toBe(true);
    expect(s.damage(s.body.x)).toEqual([]); // invulnerable
    run(s, GAME.invulnerableFrames + 1);
    expect(s.stats.vulnerable).toBe(true);
    expect(s.body.hurt).toBe(false);
  });

  it('puede recuperar croquetas desparramadas', () => {
    const s = new PlaySession(testLevel([]));
    s.stats.croquetas = 32;
    s.damage(s.body.x + 10);
    run(s, 300, (f) => p1(input({ right: f % 80 < 40, left: f % 80 >= 40 })));
    expect(s.stats.croquetas).toBeGreaterThan(0);
  });

  it('el collar absorbe un golpe sin perder croquetas', () => {
    const s = new PlaySession(testLevel([]));
    s.stats.croquetas = 5;
    s.stats.shield = true;
    const ev = s.damage(s.body.x + 10);
    expect(has(ev, 'shieldLost')).toBe(true);
    expect(s.stats.shield).toBe(false);
    expect(s.stats.croquetas).toBe(5);
  });

  it('invencible no recibe daño', () => {
    const s = new PlaySession(testLevel([]));
    s.stats.invincible = 100;
    expect(s.damage(s.body.x)).toEqual([]);
    expect(s.body.hurt).toBe(false);
  });

  it('los pinches lastiman al caer encima', () => {
    const s = new PlaySession(testLevel([{ type: 'spikes', x: 160, y: FLOOR, width: 48 }]));
    s.stats.croquetas = 3;
    const evs = run(s, 120, (f) => p1(input({ right: f < 20, jumpPressed: f === 0, jumpHeld: f < 20 })));
    expect(has(evs, 'spikes')).toBe(true);
    expect(has(evs, 'hurt')).toBe(true);
  });
});

describe('muerte y reaparición', () => {
  it('sin croquetas muere, pierde una vida y reaparece en el último tazón', () => {
    const s = new PlaySession(testLevel([{ type: 'bowl', x: 300, y: FLOOR }, { type: 'croqueta', x: 500, y: FLOOR - 20 }]));
    run(s, 120, p1(input({ right: true })));
    expect(s.objects.checkpoint?.x).toBe(300);
    const evs = s.damage(s.body.x + 1);
    expect(has(evs, 'death')).toBe(true);
    expect(s.body.dead).toBe(true);
    const after = run(s, GAME.respawnDelay + 2);
    expect(has(after, 'respawn')).toBe(true);
    expect(s.stats.lives).toBe(GAME.startLives - 1);
    expect(s.body.dead).toBe(false);
    expect(s.body.x).toBe(300 + OBJ.bowl.respawnOffset);
    expect(s.body.y).toBe(FLOOR - 1 - PHYS.standHeightRadius);
    expect(s.objects.bowls[0]?.active).toBe(true);
    expect(s.objects.croquetas[0]?.collected).toBe(false);
  });

  it('caer a un pozo es perder una vida', () => {
    const s = new PlaySession(testLevel([]));
    s.body.y = 700;
    s.body.grounded = false;
    const evs = run(s, GAME.respawnDelay + 5);
    expect(has(evs, 'death')).toBe(true);
    expect(has(evs, 'respawn')).toBe(true);
    expect(s.body.x).toBe(100);
  });

  it('sin vidas: fin del juego y vuelve a empezar de cero', () => {
    const s = new PlaySession(testLevel([{ type: 'bowl', x: 300, y: FLOOR }]));
    run(s, 120, p1(input({ right: true })));
    s.stats.lives = 1;
    s.damage(s.body.x);
    const evs = run(s, GAME.respawnDelay + GAME.gameOverFrames + 5);
    expect(has(evs, 'gameOver')).toBe(true);
    expect(has(evs, 'restart')).toBe(true);
    expect(s.stats.lives).toBe(GAME.startLives);
    expect(s.objects.checkpoint).toBeNull();
    expect(s.body.x).toBe(100);
  });
});

describe('comer del tazón', () => {
  it('quieta cerca de un tazón activado come; cualquier input la saca; no da nada', () => {
    const s = new PlaySession(testLevel([{ type: 'bowl', x: 130, y: FLOOR }]));
    run(s, 40, p1(input({ right: true })));
    run(s, 60, p1(input({ left: true })));
    run(s, 200, idle); // que frene
    expect(s.objects.bowls[0]?.active).toBe(true);
    // Volver al lado del tazón.
    s.body.x = 140;
    s.body.facing = 1;
    run(s, OBJ.bowl.eatDelay - 2);
    expect(s.eating).toBe(false);
    const before = { croquetas: s.stats.croquetas, score: s.stats.score, lives: s.stats.lives };
    run(s, 3);
    expect(s.eating).toBe(true);
    expect(s.body.facing).toBe(-1); // mira al tazón
    run(s, 300);
    expect(s.eating).toBe(true);
    expect({ croquetas: s.stats.croquetas, score: s.stats.score, lives: s.stats.lives }).toEqual(before);
    s.step(p1(input({ jumpPressed: true, jumpHeld: true })));
    expect(s.eating).toBe(false);
  });

  it('con el tazón sin activar o lejos de uno activado no come', () => {
    const notActive = new PlaySession(testLevel([{ type: 'bowl', x: 1000, y: FLOOR }]));
    notActive.body.x = 1025; // al lado, sin haber pasado por la zona de activación
    run(notActive, 200);
    expect(notActive.eating).toBe(false);

    const far = new PlaySession(testLevel([{ type: 'bowl', x: 130, y: FLOOR }]));
    run(far, 60, p1(input({ right: true })));
    run(far, 300);
    expect(far.objects.bowls[0]?.active).toBe(true);
    expect(Math.abs(far.body.x - 130)).toBeGreaterThan(OBJ.bowl.eatDistance);
    expect(far.eating).toBe(false);
  });
});

describe('Alaska en la sesión', () => {
  it('junta croquetas (suman a las de Arenita) pero no activa tazones', () => {
    const s = new PlaySession(testLevel([
      { type: 'croqueta', x: 70, y: FLOOR - 20 },
      { type: 'bowl', x: 60, y: FLOOR },
    ]));
    // Arenita a la derecha de todo, Alaska corre por encima de la croqueta y el tazón.
    s.companion.body.x = 20;
    s.companion.body.gsp = 3;
    run(s, 40);
    expect(s.companion.body.x).toBeGreaterThan(70);
    expect(s.objects.croquetas[0]?.collected).toBe(true);
    expect(s.stats.croquetas).toBe(1);
    expect(s.objects.bowls[0]?.active).toBe(false);
  });
});
