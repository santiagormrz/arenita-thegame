import { Companion, type CompanionContext, type CompanionEvents } from '../../../src/entities/companion/Companion';
import type { View } from '../../../src/entities/companion/ballEvent';
import { GAME_HEIGHT, GAME_WIDTH } from '../../../src/config';
import { NO_INPUT, type PhysicsInput, type PlayerBody } from '../../../src/physics/player/PlayerBody';
import { stepPlayer, type PhysicsWorld } from '../../../src/physics/player/playerPhysics';
import { standingAt } from '../../physics/helpers';

/** Vista de cámara centrada en Arenita. */
export function viewAround(p: PlayerBody): View {
  return { x: p.x - GAME_WIDTH / 2, y: p.y - GAME_HEIGHT / 2, w: GAME_WIDTH, h: GAME_HEIGHT };
}

/** Arenita + Alaska en un mundo, para avanzar paso a paso. */
export class Duo {
  readonly leader: PlayerBody;
  readonly alaska: Companion;
  ctx: Partial<CompanionContext> = {};
  readonly log: CompanionEvents[] = [];

  constructor(
    readonly world: PhysicsWorld,
    x: number,
    alaskaX = x - 20,
    floorY = 400,
  ) {
    this.leader = standingAt(x, floorY);
    this.alaska = new Companion(alaskaX, standingAt(alaskaX, floorY).y);
  }

  step(leaderInput: PhysicsInput = NO_INPUT, p2: PhysicsInput = NO_INPUT): CompanionEvents {
    stepPlayer(this.leader, leaderInput, this.world);
    const ctx: CompanionContext = {
      view: viewAround(this.leader),
      deathY: 1000,
      bossActive: false,
      chaseActive: false,
      ...this.ctx,
    };
    const ev = this.alaska.step(this.leader, leaderInput, p2, ctx, this.world);
    this.log.push(ev);
    return ev;
  }

  run(frames: number, inp: (f: number) => PhysicsInput = () => NO_INPUT, p2: (f: number) => PhysicsInput = () => NO_INPUT): void {
    for (let f = 0; f < frames; f++) this.step(inp(f), p2(f));
  }

  get gap(): number {
    return this.leader.x - this.alaska.body.x;
  }
}
