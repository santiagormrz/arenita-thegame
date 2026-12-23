import { BARRANCAS_GROUND, barrancasTileset } from './barrancas';
import { COSTANERA_GROUND, costaneraTileset } from './costanera';
import { TUNEL_GROUND, tunelTileset } from './tunel';
import { CENTRO_GROUND, centroTileset } from './centro';
import { TECHOS_GROUND, techosTileset } from './techos';
import { VICOER_GROUND, vicoerTileset } from './vicoer';
import { CASA_GROUND, casaTileset } from './casa';
import type { DecoTileset } from './tileset';

/** Colores del suelo de una zona (RGB). Las rampas van de claro a oscuro. */
export interface GroundStyle {
  /** Contorno de la silueta (el mismo que el de los personajes). */
  outline: number;
  /** Borde de la superficie (vereda): brillo, claro, medio, sombra. */
  curb: readonly [number, number, number, number];
  /** Juntas de la vereda. */
  joint: number;
  /** Ladrillos: 6 tonos de claro a oscuro (la profundidad corre la rampa hacia lo oscuro). */
  brick: readonly number[];
  /** Junta de los ladrillos, de cerca a lejos de la superficie. */
  mortar: readonly number[];
  /** Plataformas atravesables (madera): brillo, claro, medio, oscuro. */
  plank: readonly [number, number, number, number];
  /**
   * Si está, la superficie es pasto (no vereda): brillo, claro, oscuro y el borde de abajo, que
   * queda dentado contra la tierra.
   */
  grass?: readonly [number, number, number, number];
  /** Tamaño de los bloques (si no, ladrillos de 16×8). */
  block?: { w: number; h: number };
  /** Puntitos sueltos sobre la superficie y los bloques (granito). */
  speckle?: number;
}

/** Arte de cada zona: tileset de decoración y colores del suelo. */
export interface ZoneArt {
  tileset: () => DecoTileset;
  ground: GroundStyle;
}

const ZONES: Readonly<Record<string, ZoneArt>> = {
  costanera: { tileset: costaneraTileset, ground: COSTANERA_GROUND },
  barrancas: { tileset: barrancasTileset, ground: BARRANCAS_GROUND },
  tunel: { tileset: tunelTileset, ground: TUNEL_GROUND },
  centro: { tileset: centroTileset, ground: CENTRO_GROUND },
  techos: { tileset: techosTileset, ground: TECHOS_GROUND },
  vicoer: { tileset: vicoerTileset, ground: VICOER_GROUND },
  casa: { tileset: casaTileset, ground: CASA_GROUND },
};

export function zoneArt(zone: string): ZoneArt {
  return ZONES[zone] ?? { tileset: costaneraTileset, ground: COSTANERA_GROUND };
}
