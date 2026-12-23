import type { BossSpec } from '../../game/bossFight';
import { TILE_SIZE } from '../../config';
import type { EnemySpec } from '../../entities/enemies/types';
import type { LayerSwitcher } from '../../objects/LayerSwitcher';
import type { ObjectSpec } from '../../objects/specs';
import { emptyMask, isEmptyMask, maskKey, type TileMask } from '../../physics/collision/heightMask';
import { TileCollisionMap, type TileGrid } from '../../physics/collision/TileCollisionMap';
import { Layer } from '../../physics/collision/types';
import { PHYS } from '../../physics/constants';
import type { WaterZone } from '../../physics/player/water';
import type { TipSpec } from '../../game/tips';
import type { Level, LevelArt, DecoLayer, DecoSprite } from '../Level';
import type { OBJECT_TYPES } from './format';
import { OBJ } from '../../objects/objectConstants';

const TILE_WIDTH = OBJ.tile.width;
import {
  BOSS_NAMES,
  COLLISION_LAYERS,
  COLLISION_TILESET,
  DECO_LAYERS,
  ENEMY_NAMES,
  GID_MASK,
  MASK_PROPERTY,
  MONITOR_PRIZES
} from './format';
import { arr, num, obj, optNum, optStr, props, str, TiledError, type Json } from './json';
import { decodeMask, transformMask, unionMask } from './masks';

export interface LoadResult {
  level: Level;
  /** Cosas que se ignoraron (objetos desconocidos, propiedades raras). */
  warnings: string[];
}

interface TilesetRef {
  name: string;
  firstgid: number;
  tilecount: number;
  columns: number;
  /** Solo el de colisión: máscara por id local. */
  masks: Map<number, TileMask>;
}

/** Y del centro de un personaje parado sobre un piso en `floorY`. */
const standY = (floorY: number) => floorY - 1 - PHYS.standHeightRadius;

/**
 * Convierte un mapa de Tiled (.tmj ya parseado) en un `Level`. Lógica pura: no usa Phaser.
 * Tira `TiledError` si falta algo indispensable (tamaños, inicio, tileset de colisión).
 */
export function loadTiledLevel(data: unknown, fallbackName = 'Nivel'): LoadResult {
  const warnings: string[] = [];
  const map = obj(data, 'mapa');
  if (num(map.tilewidth, 'tilewidth') !== TILE_SIZE || num(map.tileheight, 'tileheight') !== TILE_SIZE) {
    throw new TiledError(`Los tiles tienen que ser de ${TILE_SIZE}×${TILE_SIZE}`);
  }
  if (map.infinite === true) throw new TiledError('Los mapas infinitos no están soportados');
  const cols = num(map.width, 'width');
  const rows = num(map.height, 'height');
  const mapProps = props(map.properties);

  const tilesets = arr(map.tilesets, 'tilesets').map((t, i) => readTileset(obj(t, `tileset ${i}`)));
  const collisionSet = tilesets.find((t) => t.name === COLLISION_TILESET);
  const tilesetOf = (gid: number) => {
    let best: TilesetRef | undefined;
    for (const t of tilesets) if (gid >= t.firstgid && (!best || t.firstgid > best.firstgid)) best = t;
    return best;
  };

  // Colisión: por celda, la unión de las máscaras de cada plano.
  const cells: [TileMask | null, TileMask | null, TileMask | null][] = Array.from({ length: cols * rows }, () => [null, null, null]);
  const decoLayers: DecoLayer[] = [];
  const decoSprites: DecoSprite[] = [];
  const objects: Json[] = [];

  const visit = (layers: unknown[]) => {
    for (const raw of layers) {
      const layer = obj(raw, 'capa');
      const name = optStr(layer.name) ?? '';
      if (layer.type === 'group') {
        visit(arr(layer.layers, `grupo ${name}`));
        continue;
      }
      if (layer.type === 'objectgroup') {
        const depth = (DECO_LAYERS as Record<string, (typeof DECO_LAYERS)[keyof typeof DECO_LAYERS]>)[name];
        for (const o of arr(layer.objects, `objetos de ${name}`)) {
          const ob = obj(o, 'objeto');
          // Objetos-tile en una capa de decoración: figuras en posición libre.
          if (depth) {
            const gid = optNum(ob.gid);
            if (gid === undefined) warnings.push(`La capa "${name}" solo lleva objetos-tile (decoración)`);
            else {
              const h = optNum(ob.height) ?? TILE_SIZE;
              decoSprites.push({ gid, x: num(ob.x, 'x de decoración'), y: num(ob.y, 'y de decoración') - h, depth });
            }
          } else objects.push(ob);
        }
        continue;
      }
      if (layer.type !== 'tilelayer') continue;
      const gids = readTileData(layer, cols, rows, name);
      const planeSpec = (COLLISION_LAYERS as Record<string, (typeof COLLISION_LAYERS)[keyof typeof COLLISION_LAYERS]>)[name];
      if (planeSpec) {
        if (!collisionSet) throw new TiledError(`La capa "${name}" necesita el tileset "${COLLISION_TILESET}"`);
        addCollision(gids, planeSpec, collisionSet, tilesetOf, cells, warnings, name);
        continue;
      }
      const depth = (DECO_LAYERS as Record<string, (typeof DECO_LAYERS)[keyof typeof DECO_LAYERS]>)[name];
      if (depth) decoLayers.push({ name, depth, gids, cols, rows });
      else warnings.push(`Capa "${name}" ignorada (nombres válidos: ${[...Object.keys(COLLISION_LAYERS), ...Object.keys(DECO_LAYERS)].join(', ')})`);
    }
  };
  visit(arr(map.layers, 'layers'));

  const collision = buildCollisionMap(cols, rows, cells);
  const parsed = readObjects(objects, warnings);
  if (!parsed.start) throw new TiledError('Falta el objeto "inicio"');

  const decoSet = tilesets.find((t) => t.name !== COLLISION_TILESET);
  const art: LevelArt = {
    zone: String(mapProps.get('zona') ?? 'costanera'),
    act: Number(mapProps.get('acto') ?? 1),
    layers: decoLayers,
    sprites: decoSprites,
    tileset: decoSet ? { name: decoSet.name, firstgid: decoSet.firstgid, columns: decoSet.columns, tilecount: decoSet.tilecount } : null,
  };

  const width = cols * TILE_SIZE;
  const height = rows * TILE_SIZE;
  const level: Level = {
    name: String(mapProps.get('nombre') ?? fallbackName),
    map: collision,
    start: parsed.start,
    switchers: parsed.switchers,
    bounds: { left: 0, top: 0, right: width, bottom: height },
    deathY: height + 64,
    ballTriggers: parsed.ballTriggers.sort((a, b) => a - b),
    objects: parsed.objects,
    enemies: parsed.enemies,
    water: parsed.water,
    goal: parsed.goal,
    boss: parsed.boss,
    race: parsed.race,
    tips: parsed.tips.sort((a, b) => a.x0 - b.x0),
    art,
  };
  return { level, warnings };
}

function readTileset(t: Json): TilesetRef {
  const name = str(t.name, 'nombre del tileset (los tilesets tienen que estar embebidos en el mapa)');
  const masks = new Map<number, TileMask>();
  if (name === COLLISION_TILESET) {
    for (const tile of Array.isArray(t.tiles) ? t.tiles : []) {
      const tj = obj(tile, 'tile');
      const m = props(tj.properties).get(MASK_PROPERTY);
      if (typeof m === 'string') masks.set(num(tj.id, 'id de tile'), decodeMask(m));
    }
  }
  return { name, firstgid: num(t.firstgid, 'firstgid'), tilecount: optNum(t.tilecount) ?? 0, columns: optNum(t.columns) ?? 1, masks };
}

function readTileData(layer: Json, cols: number, rows: number, name: string): Uint32Array {
  if (layer.encoding !== undefined && layer.encoding !== 'csv') throw new TiledError(`Capa "${name}": usá el formato de capa CSV (sin compresión)`);
  const data = arr(layer.data, `datos de ${name}`);
  if (data.length !== cols * rows) throw new TiledError(`Capa "${name}": tiene ${data.length} tiles y el mapa ${cols * rows}`);
  const out = new Uint32Array(cols * rows);
  data.forEach((g, i) => (out[i] = num(g, `tile de ${name}`) >>> 0));
  return out;
}

const PLANE_INDEX = { both: [0, 1], A: [0], B: [1], top: [2] } as const;

function addCollision(
  gids: Uint32Array,
  spec: keyof typeof PLANE_INDEX,
  set: TilesetRef,
  tilesetOf: (gid: number) => TilesetRef | undefined,
  cells: [TileMask | null, TileMask | null, TileMask | null][],
  warnings: string[],
  layerName: string,
): void {
  const unknown = new Set<number>();
  gids.forEach((raw, i) => {
    const gid = raw & GID_MASK;
    if (gid === 0) return;
    if (tilesetOf(gid) !== set) {
      unknown.add(gid);
      return;
    }
    const base = set.masks.get(gid - set.firstgid);
    if (!base) {
      unknown.add(gid);
      return;
    }
    const mask = transformMask(base, raw & ~GID_MASK);
    const cell = cells[i];
    if (!cell) return;
    for (const p of PLANE_INDEX[spec]) cell[p] = cell[p] ? unionMask(cell[p], mask) : mask;
  });
  if (unknown.size) warnings.push(`Capa "${layerName}": ${unknown.size} tiles sin máscara de colisión (ignorados)`);
}

function buildCollisionMap(cols: number, rows: number, cells: [TileMask | null, TileMask | null, TileMask | null][]): TileCollisionMap {
  const tileset: TileMask[] = [emptyMask()];
  const index = new Map<string, number>([[maskKey(emptyMask()), 0]]);
  const grids: [TileGrid, TileGrid, TileGrid] = [
    { tiles: new Uint16Array(cols * rows) },
    { tiles: new Uint16Array(cols * rows) },
    { tiles: new Uint16Array(cols * rows) },
  ];
  cells.forEach((cell, i) => {
    cell.forEach((mask, g) => {
      if (!mask || isEmptyMask(mask)) return;
      const key = maskKey(mask);
      let id = index.get(key);
      if (id === undefined) {
        id = tileset.length;
        tileset.push(mask);
        index.set(key, id);
      }
      const grid = grids[g];
      if (grid) grid.tiles[i] = id;
    });
  });
  return new TileCollisionMap(cols, rows, tileset, [grids[0], grids[1]], grids[2]);
}

interface ParsedObjects {
  start: { x: number; y: number } | null;
  goal: { x: number; y: number } | null;
  boss: BossSpec | null;
  race: { x: number; y: number } | null;
  objects: ObjectSpec[];
  enemies: EnemySpec[];
  water: WaterZone[];
  switchers: LayerSwitcher[];
  ballTriggers: number[];
  tips: TipSpec[];
}

const layerOf = (v: unknown): Layer => (String(v).toUpperCase() === 'B' ? Layer.B : Layer.A);
const sideOf = (v: unknown, fallback: 1 | -1): 1 | -1 => (v === 'izquierda' ? -1 : v === 'derecha' ? 1 : fallback);

function readObjects(list: Json[], warnings: string[]): ParsedObjects {
  const out: ParsedObjects = { start: null, goal: null, boss: null, race: null, objects: [], enemies: [], water: [], switchers: [], ballTriggers: [], tips: [] };
  for (const o of list) {
    const type = (optStr(o.type) || optStr(o.class) || optStr(o.name) || '').toLowerCase();
    const p = props(o.properties);
    const x = num(o.x, `x de ${type}`);
    const y = num(o.y, `y de ${type}`);
    const w = optNum(o.width) ?? 0;
    const h = optNum(o.height) ?? 0;
    // Los objetos de piso se marcan con un punto en el piso o un rectángulo apoyado (su base).
    const cx = x + w / 2;
    const floor = y + h;
    switch (type as (typeof OBJECT_TYPES)[number]) {
      case 'inicio':
        out.start = { x: cx, y: standY(floor) };
        break;
      case 'meta':
        out.goal = { x: cx, y: floor };
        break;
      case 'croqueta':
        out.objects.push({ type: 'croqueta', x: cx, y: y + h / 2 });
        break;
      case 'monitor': {
        const prize = String(p.get('premio') ?? 'croquetas');
        const kind = (MONITOR_PRIZES as Record<string, (typeof MONITOR_PRIZES)[keyof typeof MONITOR_PRIZES]>)[prize];
        if (!kind) warnings.push(`Monitor con premio desconocido "${prize}"`);
        out.objects.push({ type: 'monitor', x: cx, y: floor, kind: kind ?? 'croquetas' });
        break;
      }
      case 'resorte': {
        const d = String(p.get('dir') ?? 'arriba');
        out.objects.push({
          type: 'spring',
          x: cx,
          y: floor,
          dir: d === 'izquierda' ? 'left' : d === 'derecha' ? 'right' : 'up',
          strength: p.get('fuerza') === 'rojo' ? 'red' : 'yellow',
        });
        break;
      }
      case 'acelerador':
        out.objects.push({ type: 'booster', x: cx, y: floor, dir: sideOf(p.get('dir'), 1) });
        break;
      case 'rampa':
        out.objects.push({ type: 'ramp', x, y: floor, width: w, height: h, dir: sideOf(p.get('dir'), 1) });
        break;
      case 'plataforma':
        out.objects.push({
          type: 'platform',
          x,
          y,
          width: w,
          axis: p.get('eje') === 'y' ? 'y' : 'x',
          amplitude: Number(p.get('amplitud') ?? 64),
          period: Number(p.get('periodo') ?? 240),
        });
        break;
      case 'pinches':
        out.objects.push({ type: 'spikes', x: cx, y: floor, width: w || 32 });
        break;
      case 'tazon':
        out.objects.push({ type: 'bowl', x: cx, y: floor });
        break;
      case 'camalote':
        out.objects.push({ type: 'camalote', x, y, width: w || 48 });
        break;
      case 'puente':
        out.objects.push({ type: 'bridge', x, y, width: w || 96 });
        break;
      case 'tubo':
        out.objects.push({ type: 'tube', x, y, width: w, height: h, dir: sideOf(p.get('dir'), 1) });
        break;
      case 'autos':
        out.objects.push({ type: 'cars', x, y: floor, width: w, dir: sideOf(p.get('dir'), 1), offset: Number(p.get('desfase') ?? 0) });
        break;
      case 'filtracion':
        out.objects.push({ type: 'leak', x: cx, y, floor, offset: Number(p.get('desfase') ?? 0) });
        break;
      case 'baldosa':
        for (let k = 0; k < Math.max(1, Math.round(w / TILE_WIDTH)); k++) out.objects.push({ type: 'tile', x: x + k * TILE_WIDTH, y: floor });
        break;
      case 'semaforo':
        out.objects.push({ type: 'crosswalk', x, y: floor, width: w, dir: sideOf(p.get('dir'), 1), offset: Number(p.get('desfase') ?? 0) });
        break;
      case 'hamaca':
        // Punto en el piso: el asiento queda a `seatClearance` px del piso.
        out.objects.push({ type: 'swing', x: cx, y: floor - OBJ.swing.chain - OBJ.swing.seatClearance });
        break;
      case 'subibaja':
        out.objects.push({ type: 'seesaw', x: cx, y: floor, down: sideOf(p.get('abajo'), -1) });
        break;
      case 'arenero':
        out.objects.push({ type: 'sandpit', x, y: floor, width: w });
        break;
      case 'manguera':
        out.objects.push({ type: 'hose', x: cx, y: floor, height: h || 96, offset: Number(p.get('desfase') ?? 0) });
        break;
      case 'pantufla':
        // Punto: quieta (centrada). Rectángulo: camina a lo ancho.
        if (w > 0) out.objects.push({ type: 'slipper', x, y: floor, width: w, dir: sideOf(p.get('dir'), 1), offset: Number(p.get('desfase') ?? 0) });
        else out.objects.push({ type: 'slipper', x: x - OBJ.slipper.length / 2, y: floor, width: OBJ.slipper.length, dir: 1, offset: 0 });
        break;
      case 'perro':
        out.objects.push({ type: 'dog', x, y: floor, width: w });
        break;
      case 'toldo':
        out.objects.push({ type: 'awning', x, y, width: w || 48 });
        break;
      case 'cable':
        // Del borde de arriba (la punta alta, del lado contrario a `dir`) al de abajo.
        if (sideOf(p.get('dir'), 1) > 0) out.objects.push({ type: 'zipline', x, y, x1: x + w, y1: floor });
        else out.objects.push({ type: 'zipline', x: x + w, y, x1: x, y1: floor });
        break;
      case 'carrito':
        out.objects.push({ type: 'cart', x, y: floor, width: w });
        break;
      case 'burbujas':
        out.objects.push({ type: 'bubbles', x: cx, y: floor });
        break;
      case 'pelota':
        out.ballTriggers.push(Math.round(cx));
        break;
      case 'enemigo': {
        const name = String(p.get('tipo') ?? '');
        const kind = (ENEMY_NAMES as Record<string, (typeof ENEMY_NAMES)[keyof typeof ENEMY_NAMES]>)[name];
        if (kind) out.enemies.push({ kind, x: cx, y: y + h / 2 });
        else warnings.push(`Enemigo desconocido "${name}" (válidos: ${Object.keys(ENEMY_NAMES).join(', ')})`);
        break;
      }
      case 'agua':
        out.water.push({ x0: x, x1: x + w, top: y, bottom: floor });
        break;
      case 'cambio-capa':
        out.switchers.push({ x: cx, top: y, bottom: floor, left: layerOf(p.get('izquierda')), right: layerOf(p.get('derecha')) });
        break;
      case 'carrera':
        // El Jefe de la banda arranca acá (punto en el piso) y corre hasta Santi.
        out.race = { x: cx, y: floor };
        break;
      case 'consejo':
        // Rectángulo: mientras Arenita está entre sus bordes se ve el cartel (`texto` = clave o texto).
        out.tips.push({ x0: x, x1: x + w, id: String(p.get('texto') ?? '') });
        break;
      case 'jefe': {
        // Rectángulo = la arena; su borde de arriba es el piso. `superficie`: y del agua.
        const name = String(p.get('tipo') ?? '');
        if (!(name in BOSS_NAMES)) {
          warnings.push(`Jefe desconocido "${name}" (válidos: ${Object.keys(BOSS_NAMES).join(', ')})`);
          break;
        }
        // Lancha: `superficie` = y del agua. Cortadora: el borde de abajo es el piso del llano de
        // abajo y el de arriba el del llano de arriba (la pendiente va entre los dos). Camión, colectivo y tanque: el
        // borde de arriba es el piso de la ruta, de la calle o del techo.
        if (name === 'camion') out.boss = { kind: 'camion', x0: x, x1: x + w, floor: y };
        else if (name === 'tanque') out.boss = { kind: 'tanque', x0: x, x1: x + w, floor: y };
        else if (name === 'plaza') out.boss = { kind: 'plaza', x0: x, x1: x + w, floor: y };
        else if (name === 'final') out.boss = { kind: 'final', x0: x, x1: x + w, floor: y };
        else if (name === 'colectivo') out.boss = { kind: 'colectivo', x0: x, x1: x + w, floor: y };
        else if (name === 'cortadora') out.boss = { kind: 'cortadora', x0: x, x1: x + w, floor: y + h, rise: h };
        else out.boss = { kind: 'lancha', x0: x, x1: x + w, floor: y, surface: Number(p.get('superficie') ?? y + 16) };
        break;
      }
      default:
        warnings.push(`Objeto de tipo desconocido "${type}" en (${Math.round(x)}, ${Math.round(y)})`);
    }
  }
  return out;
}
