import type { EnemySpec } from '../../src/entities/enemies/types';
import type { Level } from '../../src/levels/Level';
import { LevelBuilder } from '../../src/levels/LevelBuilder';
import { ObjectWorld, prevState, type ObjectEvent } from '../../src/objects/ObjectWorld';
import type { ObjectSpec } from '../../src/objects/specs';
import type { PhysicsInput, PlayerBody } from '../../src/physics/player/PlayerBody';
import { stepPlayer, type PhysicsWorld } from '../../src/physics/player/playerPhysics';
import { restY } from '../physics/helpers';

export const FLOOR = 400;

/** Piso plano en y = 400 con objetos. */
export class ObjTestWorld {
  readonly objects: ObjectWorld;
  readonly world: PhysicsWorld;
  readonly events: ObjectEvent[] = [];

  constructor(specs: ObjectSpec[], extra?: (b: LevelBuilder) => void) {
    const b = new LevelBuilder(2048, 512).rect(0, FLOOR, 2048, 512);
    extra?.(b);
    this.objects = new ObjectWorld(b.build(), specs);
    this.world = { map: this.objects.map, switchers: [] };
  }

  /** Un paso de Arenita con objetos. */
  step(p: PlayerBody, inp: PhysicsInput): ObjectEvent[] {
    this.objects.stepPlatforms([p]);
    const prev = prevState(p);
    this.objects.focusLeader(p);
    const ev = stepPlayer(p, inp, this.world);
    const out = this.objects.interactLeader(p, prev, ev);
    this.objects.step();
    this.events.push(...out);
    return out;
  }

  run(p: PlayerBody, frames: number, inp: PhysicsInput | ((f: number) => PhysicsInput)): void {
    for (let f = 0; f < frames; f++) this.step(p, typeof inp === 'function' ? inp(f) : inp);
  }

  /** Un paso de Alaska con objetos. */
  stepCompanion(p: PlayerBody, inp: PhysicsInput): ObjectEvent[] {
    const prev = prevState(p);
    this.objects.focusCompanion(p);
    const ev = stepPlayer(p, inp, this.world);
    return this.objects.interactCompanion(p, prev, ev);
  }

  count(type: ObjectEvent['type']): number {
    return this.events.filter((e) => e.type === type).length;
  }
}

/** Nivel plano chico para probar la sesión de juego. */
export function testLevel(objects: ObjectSpec[], extra?: (b: LevelBuilder) => void, enemies: EnemySpec[] = []): Level {
  const b = new LevelBuilder(2048, 512).rect(0, FLOOR, 2048, 512);
  extra?.(b);
  return {
    name: 'Prueba',
    map: b.build(),
    start: { x: 100, y: restY(FLOOR) },
    switchers: [],
    bounds: { left: 0, top: 0, right: 2048, bottom: 512 },
    deathY: 600,
    ballTriggers: [],
    objects,
    enemies,
    water: [],
  };
}
