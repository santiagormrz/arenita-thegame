import { describe, expect, it } from 'vitest';
import { costaneraTileset } from '../../src/art/tiles/costanera';
import { LevelBuilder } from '../../src/levels/LevelBuilder';
import { baseColumns, seatFloor, surfaceNear } from '../../scripts/levels/seat';

describe('apoyar la decoración en el piso', () => {
  // Rampa que baja hacia la derecha: piso en y = 100 + x/2.
  const map = new LevelBuilder(256, 256).columns(0, 256, (x) => 100 + x / 2).build();

  it('encuentra la superficie cerca del piso pedido', () => {
    expect(surfaceNear(map, 40, 110)).toBe(120);
    expect(surfaceNear(map, 40, 200)).toBeNull();
  });

  it('una figura ancha se apoya en el punto más bajo de su base (no flota de ningún lado)', () => {
    const base = [0, 16, 32, 47];
    expect(seatFloor(map, 40, 120, base)).toBe(surfaceNear(map, 87, 140));
  });

  it('sin suelo cerca (agua, el medio de un muelle) queda donde se pidió', () => {
    expect(seatFloor(map, 40, 30, [0, 10])).toBe(30);
  });

  it('la base de una figura son las columnas que tocan abajo', () => {
    const ts = costaneraTileset();
    const bush = ts.stamps.arbusto;
    if (!bush) throw new Error('sin arbusto');
    const base = baseColumns(ts, bush);
    expect(base.length).toBeGreaterThan(8);
    expect(Math.max(...base)).toBeLessThan(bush.w * ts.tileSize);
  });
});
