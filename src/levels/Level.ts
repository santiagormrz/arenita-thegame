import type { EnemySpec } from '../entities/enemies/types';
import type { LayerSwitcher } from '../objects/LayerSwitcher';
import type { ObjectSpec } from '../objects/specs';
import type { TileCollisionMap } from '../physics/collision/TileCollisionMap';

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
}
