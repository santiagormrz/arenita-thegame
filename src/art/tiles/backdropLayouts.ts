import { GAME_HEIGHT, GAME_WIDTH } from '../../config';
import {
  BARRANCAS_BACKDROP,
  CENTRO_BACKDROP,
  TECHOS_BACKDROP,
  VICOER_BACKDROP,
  barrioBand,
  homeRoomBand,
  homeWallImage,
  santiHouseImage,
  nightSkyImage,
  rooftopsBand,
  facadesBand,
  skylineBand,
  cloudsBand,
  glareImage,
  hillsBand,
  islandsBand,
  lampsBand,
  laneBand,
  tunnelWallBand,
  vaultImage,
  riverBand,
  signBand,
  skyImage,
  treesBand,
  type BackdropImage,
} from './backdrop';

/**
 * Cómo se arma el fondo con parallax de cada zona: el cielo fijo y las bandas que se repiten en x,
 * de atrás hacia adelante. Datos puros; `ParallaxBackground` los sube a Phaser.
 */
export interface BandLayout {
  /** Clave de textura (única entre zonas). */
  key: string;
  /** Fracción del movimiento horizontal de la cámara (0 = fija en pantalla, en `fixedX`). */
  factor: number;
  /** Y en pantalla con la cámara en la altura de referencia. */
  screenY: number;
  /** Fracción vertical (si no, la de la capa). */
  verticalFactor?: number;
  /** X en pantalla del centro de una capa fija. */
  fixedX?: number;
  /**
   * Capa fija que se acerca: su escala va de [desde, hasta] a lo largo de cada acto (índice =
   * acto − 1), con la base apoyada en `screenY`.
   */
  approach?: readonly (readonly [number, number])[];
  make: () => BackdropImage;
}

export interface BackdropLayout {
  skyKey: string;
  sky: () => BackdropImage;
  bands: readonly BandLayout[];
}

/** El sol de la Costanera, bajo y fijo en pantalla. */
const COSTANERA_SUN = { x: Math.round(GAME_WIDTH * 0.7), y: 92 } as const;
const RIVER_Y = 128;

const COSTANERA: BackdropLayout = {
  skyKey: 'bg-sky',
  sky: () => skyImage(GAME_WIDTH, GAME_HEIGHT, COSTANERA_SUN.x, COSTANERA_SUN.y),
  bands: [
    { key: 'bg-clouds', factor: 0.05, screenY: 14, make: () => cloudsBand(480, 76) },
    { key: 'bg-river', factor: 0.18, screenY: RIVER_Y, make: () => riverBand(256, 140) },
    { key: 'bg-glare', factor: 0, screenY: RIVER_Y + 2, verticalFactor: 0.18, fixedX: COSTANERA_SUN.x, make: () => glareImage(64, 60) },
    { key: 'bg-islands', factor: 0.12, screenY: RIVER_Y - 26, make: () => islandsBand(512, 28) },
    { key: 'bg-trees', factor: 0.4, screenY: 150, make: () => treesBand(384, 200, 70) },
  ],
};

/** Barrancas: el sol alto, el río allá abajo con la otra orilla, lomas con tajos de tierra y la arboleda del parque. */
const B = BARRANCAS_BACKDROP;
const BARRANCAS_RIVER_Y = 104;
const BARRANCAS: BackdropLayout = {
  skyKey: 'bg-barrancas-sky',
  sky: () => skyImage(GAME_WIDTH, GAME_HEIGHT, Math.round(GAME_WIDTH * 0.22), 30, B),
  bands: [
    { key: 'bg-barrancas-clouds', factor: 0.04, screenY: 6, make: () => cloudsBand(480, 70, B) },
    { key: 'bg-barrancas-river', factor: 0.1, screenY: BARRANCAS_RIVER_Y, make: () => riverBand(256, 140, B) },
    { key: 'bg-barrancas-islands', factor: 0.07, screenY: BARRANCAS_RIVER_Y - 20, make: () => islandsBand(512, 22, B) },
    { key: 'bg-barrancas-hills', factor: 0.22, screenY: 112, make: () => hillsBand(512, 128, B) },
    // Las letras de PARANÁ en su mirador, una vez cada 1024 px de banda (unos 4600 px de nivel).
    { key: 'bg-barrancas-sign', factor: 0.24, screenY: 76, make: () => signBand(1024, 110, B) },
    { key: 'bg-barrancas-trees', factor: 0.42, screenY: 162, make: () => treesBand(384, 200, 64, B) },
  ],
};

/** Túnel bajo el río: la bóveda oscura, la pared de azulejos, las luces y el carril de enfrente. */
const TUNEL: BackdropLayout = {
  skyKey: 'bg-tunel-vault',
  sky: () => vaultImage(GAME_WIDTH, GAME_HEIGHT),
  bands: [
    { key: 'bg-tunel-wall', factor: 0.3, screenY: 34, make: () => tunnelWallBand(384, 132) },
    { key: 'bg-tunel-lamps', factor: 0.3, screenY: 18, make: () => lampsBand(96, 30) },
    { key: 'bg-tunel-lane', factor: 0.4, screenY: 162, make: () => laneBand(256, 80) },
  ],
};

/** Centro: cielo de tarde, edificios altos a lo lejos y la cuadra de enfrente. */
const C = CENTRO_BACKDROP;
const CENTRO: BackdropLayout = {
  skyKey: 'bg-centro-sky',
  sky: () => skyImage(GAME_WIDTH, GAME_HEIGHT, Math.round(GAME_WIDTH * 0.78), 40, C),
  bands: [
    { key: 'bg-centro-clouds', factor: 0.04, screenY: 10, make: () => cloudsBand(480, 70, C) },
    { key: 'bg-centro-skyline', factor: 0.1, screenY: 20, make: () => skylineBand(512, 100, C) },
    // La cuadra de enfrente: los negocios quedan justo arriba de la vereda.
    { key: 'bg-centro-facades', factor: 0.25, screenY: 24, make: () => facadesBand(576, 110, 240) },
  ],
};

const N = TECHOS_BACKDROP;
const TECHOS: BackdropLayout = {
  skyKey: 'bg-techos-sky',
  sky: () => nightSkyImage(GAME_WIDTH, GAME_HEIGHT, Math.round(GAME_WIDTH * 0.74), 46, N),
  bands: [
    { key: 'bg-techos-clouds', factor: 0.03, screenY: 30, make: () => cloudsBand(480, 60, N) },
    { key: 'bg-techos-skyline', factor: 0.08, screenY: 40, make: () => skylineBand(512, 100, N) },
    { key: 'bg-techos-roofs', factor: 0.22, screenY: 70, make: () => rooftopsBand(576, 170) },
  ],
};

/** Vicoer: mañana de sol, la cuadra de casas de cooperativa y la casa de Santi, cada vez más cerca. */
const V = VICOER_BACKDROP;
const VICOER: BackdropLayout = {
  skyKey: 'bg-vicoer-sky',
  sky: () => skyImage(GAME_WIDTH, GAME_HEIGHT, Math.round(GAME_WIDTH * 0.2), 34, V),
  bands: [
    { key: 'bg-vicoer-clouds', factor: 0.04, screenY: 8, make: () => cloudsBand(480, 70, V) },
    { key: 'bg-vicoer-trees-far', factor: 0.08, screenY: 30, make: () => treesBand(384, 120, 40, V) },
    // La cuadra de enfrente: las casas quedan justo arriba de la vereda.
    { key: 'bg-vicoer-barrio', factor: 0.16, screenY: 54, make: () => barrioBand(512, 160, 72) },
    // La casa de Santi: en el acto 1 se ve chiquita a lo lejos; al final del acto 2, grande.
    { key: 'bg-vicoer-santi', factor: 0, screenY: 132, fixedX: Math.round(GAME_WIDTH * 0.72), verticalFactor: 0.16, approach: [[0.35, 0.6], [0.6, 1]], make: () => santiHouseImage(140, 110) },
  ],
};

/** Casa: la pared blanca del fondo y el living con ventanas a la tarde. */
const CASA: BackdropLayout = {
  skyKey: 'bg-casa-wall',
  sky: () => homeWallImage(GAME_WIDTH, GAME_HEIGHT),
  bands: [{ key: 'bg-casa-room', factor: 0.25, screenY: 0, make: () => homeRoomBand(512, 240) }],
};

const LAYOUTS: Readonly<Record<string, BackdropLayout>> = { costanera: COSTANERA, barrancas: BARRANCAS, tunel: TUNEL, centro: CENTRO, techos: TECHOS, vicoer: VICOER, casa: CASA };

/** Escala de una capa que se acerca, con `progress` (0..1) el avance en el acto. */
export function approachScale(approach: readonly (readonly [number, number])[], act: number, progress: number): number {
  const range = approach[Math.max(0, Math.min(approach.length - 1, act - 1))] ?? [1, 1];
  const p = Math.max(0, Math.min(1, progress));
  return range[0] + (range[1] - range[0]) * p;
}

export function backdropLayout(zone: string): BackdropLayout {
  return LAYOUTS[zone] ?? COSTANERA;
}
