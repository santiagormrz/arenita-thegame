import { COSTANERA_GROUND, costaneraTileset } from './costanera';
import type { DecoTileset } from './tileset';

/** Colores del suelo de una zona (RGB). */
export interface GroundStyle {
  edge: number;
  edgeShade: number;
  fill: number;
  fillLight: number;
  fillDark: number;
  deep: number;
  plank: number;
  plankDark: number;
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
