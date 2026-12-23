import { Sprinkler } from './Sprinkler';
import { MiniVacuum } from './MiniVacuum';
import { Mosquito } from './Mosquito';
import { Cicada } from './Cicada';
import { Cockroach } from './Cockroach';
import { Pigeon } from './Pigeon';
import { StrayCat } from './StrayCat';
import { TrashBag } from './TrashBag';
import { Rat } from './Rat';
import { RobotFish } from './RobotFish';
import type { Enemy, EnemySpec } from './types';

export function createEnemy(spec: EnemySpec): Enemy {
  switch (spec.kind) {
    case 'vacuum':
      return new MiniVacuum(spec);
    case 'mosquito':
      return new Mosquito(spec);
    case 'fish':
      return new RobotFish(spec);
    case 'pigeon':
      return new Pigeon(spec);
    case 'rat':
      return new Rat(spec);
    case 'cicada':
      return new Cicada(spec);
    case 'roach':
      return new Cockroach(spec);
    case 'bag':
      return new TrashBag(spec);
    case 'sprinkler':
      return new Sprinkler(spec);
    case 'skinny':
    case 'chubby':
    case 'thrower':
      return new StrayCat(spec.kind, spec);
  }
}
