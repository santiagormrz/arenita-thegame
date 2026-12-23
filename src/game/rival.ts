import { Layer } from '../physics/collision/types';
import { NO_INPUT, PlayerBody, type PhysicsInput } from '../physics/player/PlayerBody';
import { stepPlayer, type PhysicsWorld } from '../physics/player/playerPhysics';
import { RACE } from './gameConstants';

export type RivalState = 'waiting' | 'running' | 'finished';

/**
 * El Jefe de la banda corriendo la carrera de los techos: la misma física que Arenita, con una
 * "IA" simple (corre a la derecha y salta si se traba o si hay un pozo adelante). Si le saca
 * mucha ventaja, afloja. No choca con Arenita ni con los objetos (solo el terreno). Si se cae a
 * un pozo vuelve al último lugar firme. Llega cuando cruza `finishX`.
 */
export class Rival {
  readonly body: PlayerBody;
  state: RivalState = 'waiting';
  /** Llegó primero (antes que Arenita). */
  won = false;
  /** Frames desde que llegó (para el cartelito). */
  finishedFor = 0;
  private stuck = 0;
  private hold = 0;
  private lastX: number;
  private safe: { x: number; y: number };
  private fallen = 0;
  private coasting = false;
  private runFrames = 0;

  constructor(
    x: number,
    y: number,
    readonly finishX: number,
  ) {
    this.body = new PlayerBody(x, y);
    this.lastX = x;
    this.safe = { x, y };
  }

  start(): void {
    if (this.state !== 'waiting') return;
    this.state = 'running';
    this.stuck = 0;
    this.runFrames = 0;
    this.lastX = this.body.x;
  }

  /** Arenita llegó primero: él para donde esté. */
  lose(): void {
    if (this.state === 'running') this.state = 'finished';
  }

  step(world: PhysicsWorld, leaderX: number, deathY: number): void {
    const p = this.body;
    if (this.state === 'finished') {
      this.finishedFor++;
      stepPlayer(p, NO_INPUT, world);
      return;
    }
    if (this.state === 'waiting') {
      stepPlayer(p, NO_INPUT, world);
      return;
    }
    // Se cayó: espera y vuelve al último lugar firme.
    if (p.y > deathY || p.dead) {
      if (++this.fallen >= RACE.respawnDelay) {
        p.reset(this.safe.x, this.safe.y);
        this.fallen = 0;
      }
      return;
    }
    if (p.grounded && Math.abs(p.angle) < 1) this.safe = { x: p.x, y: p.y };
    // Afloja si le saca mucha ventaja a Arenita.
    this.coasting = p.x - leaderX > RACE.leadMax;
    stepPlayer(p, this.think(world), world);
    if (p.x >= this.finishX) {
      this.state = 'finished';
      this.won = true;
    }
  }

  /** La entrada de este paso. */
  private think(world: PhysicsWorld): PhysicsInput {
    const p = this.body;
    // Trabado = empujando contra algo, no arrancando ni aflojando.
    this.runFrames++;
    const pushing = !this.coasting && p.grounded && this.runFrames > RACE.stuckGrace;
    this.stuck = pushing && Math.abs(p.x - this.lastX) < 0.5 ? this.stuck + 1 : 0;
    this.lastX = p.x;
    const map = world.map;
    const pit = p.grounded && !map.isSolid(p.x + RACE.pitLookAhead, p.y + 60, Layer.A, 'down') && !map.isSolid(p.x + RACE.pitLookAhead, p.y + 200, Layer.A, 'down');
    const jumpNow = this.hold === 0 && p.grounded && (this.stuck > RACE.stuckFrames || pit);
    if (jumpNow) this.hold = RACE.jumpHold;
    // Con mucha ventaja frena (sin darse vuelta) y después espera.
    const brake = this.coasting && p.grounded && p.gsp > RACE.brakeAbove;
    const input: PhysicsInput = { ...NO_INPUT, right: !this.coasting, left: brake, jumpPressed: jumpNow, jumpHeld: this.hold > 0 };
    if (this.hold > 0) this.hold--;
    return input;
  }

}

/** Cuadro de la hoja del jefe para El Jefe en la carrera (por la pose y lo que corrió). */
export function rivalFrame(r: Rival, ticks: number): string {
  const p = r.body;
  if (r.state === 'finished') return r.won ? (Math.floor(r.finishedFor / 20) % 2 ? 'jefe_taunt' : 'jefe_sit') : 'jefe_sit';
  if (r.state === 'waiting') return 'jefe_idle';
  if (!p.grounded) return 'jefe_jump';
  const speed = Math.abs(p.gsp);
  if (speed < 0.3) return 'jefe_idle';
  // Más rápido, más rápido el ciclo de las patas.
  const each = Math.max(3, Math.round(9 - speed));
  return `jefe_run${Math.floor(ticks / each) % 4}`;
}
