import { GID_MASK } from '../../levels/tiled/format';

/**
 * Iluminación de cada zona: un tono de color para toda la escena (se multiplica), el viñeteado de
 * los bordes y el resplandor de las luces de la decoración (faroles, lámparas, ventanas). Puro.
 */

/** Una luz dentro de una figura de decoración: dónde está la bombita, en px desde su esquina. */
export interface LampDef {
  stamp: string;
  points: readonly (readonly [number, number])[];
}

export interface ZoneLighting {
  /** Color que se multiplica sobre la escena (blanco = sin cambio). */
  grade: number;
  /** Oscuridad de las esquinas (alfa del negro en el borde). */
  vignette: number;
  lamps: readonly LampDef[];
  /** Color, radio (px) y alfa del resplandor de las luces. */
  glow: { color: number; radius: number; alpha: number };
}

export const ZONE_LIGHTING: Readonly<Record<string, ZoneLighting>> = {
  // Atardecer: todo un poco más cálido y los faroles ya prendidos.
  costanera: {
    grade: 0xfff0e2,
    vignette: 0.32,
    lamps: [{ stamp: 'farol', points: [[8, 7]] }],
    glow: { color: 0xffb860, radius: 34, alpha: 0.5 },
  },
  // Mediodía: casi sin tono; los faroles apenas.
  barrancas: {
    grade: 0xfffaf0,
    vignette: 0.22,
    lamps: [{ stamp: 'farol', points: [[8, 8]] }],
    glow: { color: 0xfff4c8, radius: 22, alpha: 0.18 },
  },
  // Túnel: frío y en penumbra; las lámparas del techo hacen charcos de luz cálida.
  tunel: {
    grade: 0xd8dcee,
    vignette: 0.42,
    lamps: [{ stamp: 'lampara', points: [[16, 13]] }],
    glow: { color: 0xffd27a, radius: 60, alpha: 0.42 },
  },
  centro: {
    grade: 0xfff8ec,
    vignette: 0.24,
    lamps: [{ stamp: 'farola', points: [[7, 8], [30, 8]] }],
    glow: { color: 0xfff0c0, radius: 22, alpha: 0.18 },
  },
  // Noche en los techos: azulado, con las ventanas y claraboyas encendidas.
  techos: {
    grade: 0xc4c2e6,
    vignette: 0.45,
    lamps: [
      { stamp: 'ventana', points: [[16, 16]] },
      { stamp: 'claraboya', points: [[16, 5]] },
    ],
    glow: { color: 0xffd060, radius: 40, alpha: 0.55 },
  },
  vicoer: {
    grade: 0xfffaf0,
    vignette: 0.22,
    lamps: [{ stamp: 'farol', points: [[21, 10]] }],
    glow: { color: 0xfff0c0, radius: 22, alpha: 0.18 },
  },
  // Casa: tarde adentro, cálido; las lámparas de pie iluminan alrededor.
  casa: {
    grade: 0xfff0dc,
    vignette: 0.34,
    lamps: [{ stamp: 'lampara', points: [[16, 18]] }],
    glow: { color: 0xffe0a0, radius: 64, alpha: 0.5 },
  },
};

export function zoneLighting(zone: string): ZoneLighting | null {
  return ZONE_LIGHTING[zone] ?? null;
}

/** Lo mínimo de un tile de decoración colocado (un `DecoSprite` sirve). */
export interface PlacedTile {
  gid: number;
  x: number;
  y: number;
}

/**
 * Dónde van las luces de un nivel: cada figura de luz se reconoce por su tile de arriba a la
 * izquierda (los actos colocan las figuras enteras y sin espejar).
 */
export function findLights(
  tiles: readonly PlacedTile[],
  tileset: { firstgid: number; columns: number },
  stamps: Readonly<Record<string, { col: number; row: number }>>,
  lamps: readonly LampDef[],
): { x: number; y: number }[] {
  const byTile = new Map<number, LampDef>();
  for (const def of lamps) {
    const st = stamps[def.stamp];
    if (st) byTile.set(st.row * tileset.columns + st.col, def);
  }
  const out: { x: number; y: number }[] = [];
  for (const t of tiles) {
    const def = byTile.get((t.gid & GID_MASK) - tileset.firstgid);
    if (def) for (const [px, py] of def.points) out.push({ x: t.x + px, y: t.y + py });
  }
  return out;
}
