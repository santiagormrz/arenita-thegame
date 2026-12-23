/**
 * Formato de los niveles en Tiled (.tmj, JSON). Ver docs/NIVELES.md.
 * Todo lo que el juego entiende de un mapa está nombrado acá.
 */

/** Bits de espejado en los GID de Tiled. */
export const FLIP_H = 0x80000000;
export const FLIP_V = 0x40000000;
export const FLIP_D = 0x20000000;
export const GID_MASK = 0x1fffffff;

/** Nombre del tileset de colisión: cada tile tiene la propiedad `mask` (ver `encodeMask`). */
export const COLLISION_TILESET = 'colision';
export const MASK_PROPERTY = 'mask';

/** Capas de tiles de colisión: en qué plano cae cada una. */
export const COLLISION_LAYERS = {
  colision: 'both',
  'colision-a': 'A',
  'colision-b': 'B',
  atravesable: 'top',
} as const;

/** Capas de tiles de decoración (arte): detrás o delante de los personajes. */
export const DECO_LAYERS = {
  fondo: 'back',
  frente: 'front',
} as const;

export type DecoDepth = (typeof DECO_LAYERS)[keyof typeof DECO_LAYERS];

/** Tipos de objeto (campo `type`/`class` en Tiled). */
export const OBJECT_TYPES = [
  'inicio',
  'meta',
  'croqueta',
  'monitor',
  'resorte',
  'acelerador',
  'rampa',
  'plataforma',
  'pinches',
  'tazon',
  'camalote',
  'burbujas',
  'puente',
  'tubo',
  'autos',
  'filtracion',
  'baldosa',
  'semaforo',
  'toldo',
  'carrito',
  'cable',
  'carrera',
  'hamaca',
  'subibaja',
  'arenero',
  'manguera',
  'perro',
  'pantufla',
  'pelota',
  'enemigo',
  'agua',
  'cambio-capa',
  'jefe',
  'consejo',
] as const;

/** Jefes (propiedad `tipo` del objeto `jefe`). */
export const BOSS_NAMES = { lancha: 'lancha', cortadora: 'cortadora', camion: 'camion', colectivo: 'colectivo', tanque: 'tanque', plaza: 'plaza', final: 'final' } as const;

/** Premios de los monitores (propiedad `premio`). */
export const MONITOR_PRIZES = {
  croquetas: 'croquetas',
  collar: 'shield',
  pantuflas: 'shoes',
  invencible: 'invincible',
  vida: 'life',
} as const;

/** Enemigos (propiedad `tipo` de un objeto `enemigo`). */
export const ENEMY_NAMES = {
  aspiradora: 'vacuum',
  mosquito: 'mosquito',
  pescado: 'fish',
  paloma: 'pigeon',
  rata: 'rat',
  chicharra: 'cicada',
  cucaracha: 'roach',
  bolsa: 'bag',
  flaco: 'skinny',
  gordo: 'chubby',
  tirador: 'thrower',
  aspersor: 'sprinkler',
} as const;
