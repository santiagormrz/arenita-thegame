import type { BossSpec } from '../game/bossFight';
import type { EnemySpec } from '../entities/enemies/types';
import type { LayerSwitcher } from '../objects/LayerSwitcher';
import type { ObjectSpec } from '../objects/specs';
import type { TileCollisionMap } from '../physics/collision/TileCollisionMap';
import type { WaterZone } from '../physics/player/water';
import type { TipSpec } from '../game/tips';

/** Datos de un nivel ya cargado, independientes de Phaser. */
export interface Level {
  name: string;
  map: TileCollisionMap;
  start: { x: number; y: number };
  switchers: LayerSwitcher[];
  /** Límites de la cámara. */
  bounds: { left: number; top: number; right: number; bottom: number };
  /** Caer debajo de esta Y es morir. */
  deathY: number;
  /** X de las zonas que disparan el evento "pelota" de Alaska (en la Fase 7 vienen de Tiled). */
  ballTriggers: number[];
  /** Croquetas, monitores, resortes, tazones, etc. (en la Fase 7 vienen de Tiled). */
  objects: ObjectSpec[];
  /** Enemigos (en la Fase 7 vienen de Tiled). */
  enemies: EnemySpec[];
  /** Zonas de agua (la parte de arriba es la superficie). */
  water: WaterZone[];
  /** Dónde espera Santi: (x, piso). Al tocarlo termina el acto. */
  goal?: { x: number; y: number } | null;
  /** Carrera contra El Jefe de la banda: dónde arranca él (x, piso). */
  race?: { x: number; y: number } | null;
  /** Jefe del acto (arena de un ancho de pantalla), si hay. */
  boss?: BossSpec | null;
  /** Consejos del tutorial (tramos con un cartel arriba de la pantalla). */
  tips?: TipSpec[];
  /** Arte del nivel (solo los niveles de Tiled; el sandbox se dibuja con la colisión). */
  art?: LevelArt | null;
}

/** Una capa de tiles de decoración tal como viene de Tiled (GIDs con bits de espejado). */
export interface DecoLayer {
  name: string;
  depth: 'back' | 'front';
  gids: Uint32Array;
  cols: number;
  rows: number;
}

/** Un tile de decoración en posición libre (objeto-tile de Tiled): (x, y) es su esquina de arriba a la izquierda. */
export interface DecoSprite {
  /** GID con los bits de espejado. */
  gid: number;
  x: number;
  y: number;
  depth: 'back' | 'front';
}

export interface LevelArt {
  /** Zona (paleta, fondo y tileset): por ahora solo 'costanera'. */
  zone: string;
  /** Número de acto dentro de la zona (1 o 2). */
  act: number;
  layers: DecoLayer[];
  /** Figuras sueltas (no en la grilla): así se apoyan bien en las pendientes. */
  sprites: DecoSprite[];
  /** Tileset de decoración (el primero que no es el de colisión). */
  tileset: { name: string; firstgid: number; columns: number; tilecount: number } | null;
}
