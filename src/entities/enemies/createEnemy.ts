import { MiniVacuum } from './MiniVacuum';
import { Mosquito } from './Mosquito';
import { Pigeon } from './Pigeon';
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
  }
}
