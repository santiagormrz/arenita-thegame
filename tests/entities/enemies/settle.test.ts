import { describe, expect, it } from 'vitest';
import { ENEMY } from '../../../src/entities/enemies/enemyConstants';
import { settleEnemies } from '../../../src/entities/enemies/settle';
import { LevelBuilder } from '../../../src/levels/LevelBuilder';

describe('enemigos apoyados en el piso', () => {
  const map = new LevelBuilder(512, 320).rect(0, 200, 512, 320).build();

  it('los de piso quedan con el centro a halfHeight del suelo (hundidos o flotando)', () => {
    const out = settleEnemies(
      [
        { kind: 'sprinkler', x: 50, y: 195 },
        { kind: 'chubby', x: 100, y: 180 },
        { kind: 'vacuum', x: 150, y: 193 },
      ],
      map,
    );
    expect(out[0]?.y).toBe(200 - 1 - ENEMY.sprinkler.halfHeight);
    expect(out[1]?.y).toBe(200 - 1 - ENEMY.stray.halfHeight);
    expect(out[2]?.y).toBe(200 - 1 - ENEMY.vacuum.halfHeight);
  });

  it('los que vuelan y los que no tienen piso cerca quedan donde estaban', () => {
    const specs = [
      { kind: 'mosquito', x: 50, y: 150 },
      { kind: 'rat', x: 80, y: 60 },
    ] as const;
    const out = settleEnemies(specs, map);
    expect(out[0]).toEqual(specs[0]);
    expect(out[1]).toEqual(specs[1]);
  });
});
