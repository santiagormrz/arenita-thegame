import { normalizeAngle } from '../angles';
import { PHYS } from '../constants';
import { DIR_VEC, type CollisionMap, type Dir, type Layer } from './types';

export interface SensorHit {
  /**
   * Distancia desde el píxel del sensor hasta la superficie, en la dirección del sensor.
   * 0 = la superficie empieza justo en el píxel siguiente (apoyado).
   * Negativa = el sensor está dentro de lo sólido (hay que retroceder).
   */
  distance: number;
  /** Ángulo de la superficie (grados, antihorario) visto desde el sensor. */
  angle: number;
  /** Píxel de superficie encontrado (para debug). */
  hitX: number;
  hitY: number;
}

/** Vector "adelante" (90° antihorario visual respecto del sensor) usado para medir el ángulo. */
const FORWARD: Readonly<Record<Dir, { x: number; y: number }>> = {
  down: { x: 1, y: 0 },
  right: { x: 0, y: -1 },
  up: { x: -1, y: 0 },
  left: { x: 0, y: 1 },
};

const CARDINAL: Readonly<Record<Dir, number>> = { down: 0, right: 90, up: 180, left: 270 };

/**
 * Distancia cruda a la superficie desde (x, y) en `dir`, o null si no hay nada en rango.
 * Equivalente a recorrer las height masks: extensión (buscar hacia adelante) y regresión (salir de lo sólido).
 */
export function senseDistance(
  map: CollisionMap,
  x: number,
  y: number,
  dir: Dir,
  layer: Layer,
  maxExtend: number = PHYS.sensorMaxExtend,
  maxRegress: number = PHYS.sensorMaxRegress,
): number | null {
  const px = Math.floor(x);
  const py = Math.floor(y);
  const d = DIR_VEC[dir];
  if (map.isSolid(px, py, layer, dir)) {
    for (let k = 1; k <= maxRegress; k++) {
      if (!map.isSolid(px - d.x * k, py - d.y * k, layer, dir)) return -k;
    }
    return -maxRegress;
  }
  for (let k = 1; k <= maxExtend; k++) {
    if (map.isSolid(px + d.x * k, py + d.y * k, layer, dir)) return k - 1;
  }
  return null;
}

/**
 * Lanza un sensor: distancia a la superficie y su ángulo local.
 * El ángulo se mide con dos muestras laterales (±angleSampleSpread); si una cae en
 * un borde o en una pared, se usa la otra con el centro; si no hay ninguna, el ángulo cardinal.
 */
export function castSensor(map: CollisionMap, x: number, y: number, dir: Dir, layer: Layer): SensorHit | null {
  const distance = senseDistance(map, x, y, dir, layer);
  if (distance === null) return null;

  const d = DIR_VEC[dir];
  const f = FORWARD[dir];
  const px = Math.floor(x);
  const py = Math.floor(y);
  const s = PHYS.angleSampleSpread;
  const maxJump = s * 1.5;

  const sample = (o: number): number | null => {
    const dist = senseDistance(map, px + f.x * o, py + f.y * o, dir, layer);
    if (dist === null || Math.abs(dist - distance) > maxJump) return null;
    return dist;
  };
  const back = sample(-s);
  const front = sample(s);

  // Puntos de superficie en coordenadas locales (o = adelante, depth = hacia la superficie).
  let p0: [number, number] | null = null;
  let p1: [number, number] | null = null;
  if (back !== null && front !== null) {
    p0 = [-s, back];
    p1 = [s, front];
  } else if (front !== null) {
    p0 = [0, distance];
    p1 = [s, front];
  } else if (back !== null) {
    p0 = [-s, back];
    p1 = [0, distance];
  }

  const hitX = px + d.x * (distance + 1);
  const hitY = py + d.y * (distance + 1);

  let angle = CARDINAL[dir];
  if (!p0 || !p1) {
    // Superficie demasiado empinada para medirla con muestras laterales: usar la normal local.
    angle = normalAngle(map, hitX, hitY, layer, dir) ?? angle;
  } else {
    const dO = p1[0] - p0[0];
    const dDepth = p1[1] - p0[1];
    // Vector de superficie en pantalla = f * dO + d * dDepth.
    const vx = f.x * dO + d.x * dDepth;
    const vy = f.y * dO + d.y * dDepth;
    angle = normalizeAngle((Math.atan2(-vy, vx) * 180) / Math.PI);
  }

  return { distance, angle, hitX, hitY };
}

/**
 * Ángulo de la superficie estimado por la normal local: centroide de los píxeles sólidos
 * en una ventana alrededor de (x, y). Funciona en cualquier orientación (incluso vertical).
 */
export function normalAngle(map: CollisionMap, x: number, y: number, layer: Layer, dir: Dir, radius = 5): number | null {
  let sx = 0;
  let sy = 0;
  let n = 0;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (map.isSolid(x + dx, y + dy, layer, dir)) {
        sx += dx;
        sy += dy;
        n++;
      }
    }
  }
  const total = (2 * radius + 1) ** 2;
  if (n === 0 || n === total || (sx === 0 && sy === 0)) return null;
  // La normal apunta desde lo sólido hacia afuera; la superficie va 90° antes.
  const normal = (Math.atan2(sy, -sx) * 180) / Math.PI;
  return normalizeAngle(normal - 90);
}
