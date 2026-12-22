import { COSTANERA_GROUND, costaneraTileset } from './costanera';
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
}

/** Arte de cada zona: tileset de decoración y colores del suelo. */
export interface ZoneArt {
  tileset: () => DecoTileset;
  ground: GroundStyle;
}

const ZONES: Readonly<Record<string, ZoneArt>> = {
  costanera: { tileset: costaneraTileset, ground: COSTANERA_GROUND },
};

export function zoneArt(zone: string): ZoneArt {
  return ZONES[zone] ?? { tileset: costaneraTileset, ground: COSTANERA_GROUND };
}
