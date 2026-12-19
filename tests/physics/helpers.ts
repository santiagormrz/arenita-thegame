import { LevelBuilder } from '../../src/levels/LevelBuilder';
import { PHYS } from '../../src/physics/constants';
import { NO_INPUT, PlayerBody, type PhysicsInput } from '../../src/physics/player/PlayerBody';
import { stepPlayer, type PhysicsWorld } from '../../src/physics/player/playerPhysics';

export const input = (over: Partial<PhysicsInput> = {}): PhysicsInput => ({ ...NO_INPUT, ...over });

/** Mundo plano: piso en y = 400 de 0 a 2000, opcionalmente con más formas. */
export function flatWorld(extra?: (b: LevelBuilder) => void): PhysicsWorld {
  const b = new LevelBuilder(2048, 512).rect(0, 400, 2048, 512);
  extra?.(b);
  return { map: b.build(), switchers: [] };
}

/** Jugadora parada sobre el piso plano en x. */
export function standingAt(x: number, floorY = 400): PlayerBody {
  return new PlayerBody(x, restY(floorY));
}

/** Y del centro de la jugadora parada sobre un piso en floorY. */
export function restY(floorY = 400): number {
  return floorY - 1 - PHYS.standHeightRadius;
}

export function run(p: PlayerBody, world: PhysicsWorld, frames: number, inp: PhysicsInput | ((frame: number) => PhysicsInput)) {
  for (let i = 0; i < frames; i++) stepPlayer(p, typeof inp === 'function' ? inp(i) : inp, world);
}
