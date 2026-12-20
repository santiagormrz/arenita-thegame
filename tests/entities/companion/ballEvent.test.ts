import { describe, expect, it } from 'vitest';
import { Ball } from '../../../src/entities/companion/Ball';
import { BALL } from '../../../src/entities/companion/ballConstants';
import { BallTriggers, type BallBlockers } from '../../../src/entities/companion/ballEvent';
import { flatWorld, input } from '../../physics/helpers';
import { Duo, viewAround } from './helpers';

const free: BallBlockers = { bossActive: false, chaseActive: false, companionReady: true };

describe('Ball', () => {
  it('pica cada vez más bajo y termina rodando por el piso', () => {
    const { map } = flatWorld();
    const ball = new Ball(100, 300, BALL.speed, 0);
    let bounces = 0;
    let prevVy = 0;
    for (let f = 0; f < 600; f++) {
      ball.step(map);
      if (prevVy > 0 && ball.vy < 0) bounces++;
      prevVy = ball.vy;
    }
    expect(bounces).toBeGreaterThan(2);
    expect(ball.grounded).toBe(true);
    expect(ball.y).toBeCloseTo(400 - 1 - BALL.radius, 0);
  });
  it('rebota en las paredes', () => {
    const { map } = flatWorld((b) => b.rect(200, 300, 216, 400));
    const ball = new Ball(180, 390, BALL.speed, 0);
    for (let f = 0; f < 40; f++) ball.step(map);
    expect(ball.vx).toBeLessThan(0);
    expect(ball.x).toBeLessThan(200);
  });
});

describe('BallTriggers', () => {
  it('cada trigger se dispara una sola vez', () => {
    const t = new BallTriggers([{ x: 100, fired: false }]);
    expect(t.check(90, 110, 0, free)).toBe(true);
    expect(t.check(110, 90, 5000, free)).toBe(false);
    expect(t.check(90, 110, 9000, free)).toBe(false);
  });
  it('respeta la separación mínima y el máximo por acto', () => {
    const t = new BallTriggers([
      { x: 100, fired: false },
      { x: 200, fired: false },
      { x: 300, fired: false },
      { x: 400, fired: false },
    ]);
    expect(t.check(90, 110, 0, free)).toBe(true);
    expect(t.check(190, 210, BALL.minSeparationFrames - 1, free)).toBe(false);
    expect(t.check(290, 310, BALL.minSeparationFrames * 2, free)).toBe(true);
    expect(t.check(390, 410, BALL.minSeparationFrames * 4, free)).toBe(false);
    expect(t.eventsFired).toBe(BALL.maxPerAct);
  });
  it('con jefe, persecución o Alaska no disponible se ignora (y se consume)', () => {
    for (const blocked of [
      { ...free, bossActive: true },
      { ...free, chaseActive: true },
      { ...free, companionReady: false },
    ]) {
      const t = new BallTriggers([{ x: 100, fired: false }]);
      expect(t.check(90, 110, 0, blocked)).toBe(false);
      expect(t.check(90, 110, 9999, free)).toBe(false);
    }
  });
});

function startedDuo() {
  const d = new Duo(flatWorld(), 600);
  d.alaska.startBallEvent(viewAround(d.leader), 1);
  return d;
}

describe('evento pelota', () => {
  it('la pelota entra desde el costado opuesto al avance y Alaska va hacia ella', () => {
    const d = startedDuo();
    const ball = d.alaska.ballEvent?.ball;
    if (!ball) throw new Error('no arrancó el evento');
    expect(ball.x).toBeLessThan(d.leader.x - 200);
    expect(ball.vx).toBeGreaterThan(0);
    const x0 = d.alaska.body.x;
    d.run(60);
    expect(d.alaska.body.x).toBeLessThan(x0 - 20);
  });

  it('juega, se sorprende, suelta la pelota y vuelve a seguir a Arenita', () => {
    const d = startedDuo();
    const phases = new Set<string>();
    let ended = -1;
    for (let f = 0; f < BALL.playFrames + BALL.surpriseFrames + 10; f++) {
      const ev = d.step();
      if (d.alaska.ballEvent) phases.add(d.alaska.ballEvent.phase);
      if (ev.ballEnded && ended < 0) ended = f;
    }
    expect([...phases]).toEqual(['play', 'surprise']);
    expect(ended).toBe(BALL.playFrames + BALL.surpriseFrames - 1);
    expect(d.alaska.mode).toBe('follow');
    expect(d.alaska.looseBall).not.toBeNull();
    d.run(400);
    expect(Math.abs(d.gap)).toBeLessThan(60);
  });

  it('mientras está distraída no ataca ni ladra', () => {
    const d = startedDuo();
    let barked = false;
    for (let f = 0; f < BALL.playFrames; f++) {
      barked ||= d.step().barked;
      d.alaska.body.jumping = true;
      expect(d.alaska.canAttack).toBe(false);
      d.alaska.body.jumping = false;
    }
    expect(barked).toBe(false);
  });

  it('si se aleja demasiado reaparece con la bolsa y el evento termina', () => {
    const d = startedDuo();
    d.step();
    d.alaska.body.y = 5000;
    const ev = d.step();
    expect(ev.respawned).toBe(true);
    expect(ev.ballEnded).toBe(true);
    expect(d.alaska.mode).toBe('respawn');
    expect(d.alaska.ballEvent).toBeNull();
  });

  it('si empieza un jefe o una persecución se cancela al instante', () => {
    for (const key of ['bossActive', 'chaseActive'] as const) {
      const d = startedDuo();
      d.run(10);
      d.ctx[key] = true;
      expect(d.step().ballEnded).toBe(true);
      expect(d.alaska.mode).toBe('follow');
    }
  });

  it('no empieza si Alaska está reapareciendo o la maneja el jugador 2', () => {
    const d = new Duo(flatWorld(), 600);
    d.step(input(), input({ right: true }));
    expect(d.alaska.readyForBall).toBe(false);
    d.alaska.startBallEvent(viewAround(d.leader), 1);
    expect(d.alaska.mode).toBe('player');
    d.alaska.mode = 'respawn';
    expect(d.alaska.readyForBall).toBe(false);
  });

  it('si el jugador 2 toma el control durante el evento, el evento termina', () => {
    const d = startedDuo();
    d.run(5);
    expect(d.step(input(), input({ left: true })).ballEnded).toBe(true);
    expect(d.alaska.mode).toBe('player');
  });

  it('la pelota suelta desaparece al salir de cámara', () => {
    const d = startedDuo();
    d.run(BALL.playFrames + BALL.surpriseFrames + 1);
    expect(d.alaska.looseBall).not.toBeNull();
    d.run(600);
    expect(d.alaska.looseBall).toBeNull();
  });
});

describe('bonus de la pelota', () => {
  it('mientras rebota puede eliminar enemigos (flag)', () => {
    const ball = new Ball(0, 0, 1, -1);
    expect(ball.hitsEnemies).toBe(BALL.killsEnemies);
    ball.grounded = true;
    expect(ball.hitsEnemies).toBe(false);
  });
});
