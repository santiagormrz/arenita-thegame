/** Objetos de un nivel tal como se colocan (en la Fase 7 vendrán de Tiled). Coordenadas en px. */

export type MonitorKind = 'croquetas' | 'shield' | 'shoes' | 'invincible' | 'life';

export type ObjectSpec =
  /** Croqueta: (x, y) es el centro. */
  | { type: 'croqueta'; x: number; y: number }
  /** Monitor apoyado en el piso: (x, y) es el centro de la base (y = piso). */
  | { type: 'monitor'; x: number; y: number; kind: MonitorKind }
  /** Resorte apoyado en el piso (up) o contra una pared (left/right = hacia dónde empuja). */
  | { type: 'spring'; x: number; y: number; dir: 'up' | 'left' | 'right'; strength: 'yellow' | 'red' }
  /** Acelerador en el piso: empuja hacia `dir`. */
  | { type: 'booster'; x: number; y: number; dir: 1 | -1 }
  /** Rampa lanzadora: sube de y (piso) hasta y − height a lo largo de width, hacia `dir`. */
  | { type: 'ramp'; x: number; y: number; width: number; height: number; dir: 1 | -1 }
  /** Plataforma móvil atravesable desde abajo: (x, y) borde izquierdo y superior al centro del recorrido. */
  | { type: 'platform'; x: number; y: number; width: number; axis: 'x' | 'y'; amplitude: number; period: number }
  /** Pinches hacia arriba apoyados en el piso. */
  | { type: 'spikes'; x: number; y: number; width: number }
  /** Tazón de Arenita (checkpoint) apoyado en el piso. */
  | { type: 'bowl'; x: number; y: number }
  /** Camalote flotante: (x, y) borde izquierdo y la superficie del agua. Se hunde un poco al pisarlo. */
  | { type: 'camalote'; x: number; y: number; width: number }
  /** Puente de madera que cede: (x, y) borde izquierdo y superior. */
  | { type: 'bridge'; x: number; y: number; width: number }
  /** Burbujero en el fondo del agua: (x, y) = piso. Larga burbujas; las grandes dan aire. */
  | { type: 'bubbles'; x: number; y: number }
  /** Tubo: rectángulo donde se rueda sí o sí hacia `dir`. */
  | { type: 'tube'; x: number; y: number; width: number; height: number; dir: 1 | -1 }
  /** Carril de autos de x a x + width, con el piso en y. `offset` desfasa el primer auto (frames). */
  | { type: 'cars'; x: number; y: number; width: number; dir: 1 | -1; offset: number }
  /** Filtración: grieta del techo en (x, y) y chorro hasta `floor`. */
  | { type: 'leak'; x: number; y: number; floor: number; offset: number }
  /** Baldosa floja: x = borde izquierdo, y = piso. */
  | { type: 'tile'; x: number; y: number }
  /** Senda con semáforo: de x a x + width, y = piso; dir = hacia dónde van los autos. */
  | { type: 'crosswalk'; x: number; y: number; width: number; dir: 1 | -1; offset: number }
  /** Toldo elástico: x = borde izquierdo, y = arriba de la tela. */
  | { type: 'awning'; x: number; y: number; width: number }
  /** Carrito de súper: recorre de x a x + width; y = piso. */
  | { type: 'cart'; x: number; y: number; width: number }
  /** Cable: (x, y) la punta alta, (x1, y1) la baja. */
  | { type: 'zipline'; x: number; y: number; x1: number; y1: number }
  /** Hamaca: (x, y) de donde cuelga. */
  | { type: 'swing'; x: number; y: number }
  /** Subibaja: (x, y) eje y piso; `down` = la punta que toca el piso. */
  | { type: 'seesaw'; x: number; y: number; down: 1 | -1 }
  /** Arenero de x a x + width, piso en y. */
  | { type: 'sandpit'; x: number; y: number; width: number }
  /** Manguera: punta en (x, y = piso), chorro de `height` px. */
  | { type: 'hose'; x: number; y: number; height: number; offset: number }
  /** Perro tras la reja de x a x + width, piso en y. */
  | { type: 'dog'; x: number; y: number; width: number }
  /** Pantufla gigante: camina entre x y x + width (si width es su largo, queda quieta). */
  | { type: 'slipper'; x: number; y: number; width: number; dir: 1 | -1; offset: number };
