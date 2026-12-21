/**
 * Escribe un mapa de Tiled (.tmj) a partir de un `LevelBuilder` (colisión), capas de
 * decoración y objetos. El resultado se puede abrir y seguir editando en Tiled.
 */
import { TILE_SIZE } from '../../src/config';
import type { DecoTileset } from '../../src/art/tiles/tileset';
import { stampTile } from '../../src/art/tiles/tileset';
import type { LevelBuilder } from '../../src/levels/LevelBuilder';
import { COLLISION_TILESET, MASK_PROPERTY } from '../../src/levels/tiled/format';
import { encodeMask } from '../../src/levels/tiled/masks';

export type PropValue = string | number | boolean;

export interface TmjObject {
  type: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  props?: Record<string, PropValue>;
}

/** Colocar una figura de decoración: (x, piso) es su borde inferior izquierdo. */
export interface StampPlacement {
  stamp: string;
  x: number;
  floor: number;
  layer: 'fondo' | 'frente';
}

export interface MapDraft {
  name: string;
  /** Nombre de archivo (sin extensión): el PNG de su tileset de colisión se llama igual. */
  file: string;
  zone: string;
  act: number;
  builder: LevelBuilder;
  deco: DecoTileset;
  stamps: StampPlacement[];
  objects: TmjObject[];
}

const COLLISION_COLUMNS = 16;

/** Devuelve el JSON del mapa y el raster de máscaras del tileset de colisión (para su PNG). */
export function writeTmj(d: MapDraft): { json: unknown; collisionMasks: Uint8Array[] } {
  const map = d.builder.build();
  const cols = map.cols;
  const rows = map.rows;
  const n = cols * rows;
  const masks = map.tileset.slice(1);
  const colGid = (id: number) => (id === 0 ? 0 : id); // firstgid 1 → id local id-1

  const both: number[] = new Array<number>(n).fill(0);
  const onlyA: number[] = new Array<number>(n).fill(0);
  const onlyB: number[] = new Array<number>(n).fill(0);
  const top: number[] = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    const a = map.planes[0].tiles[i] ?? 0;
    const b = map.planes[1].tiles[i] ?? 0;
    if (a === b) both[i] = colGid(a);
    else {
      onlyA[i] = colGid(a);
      onlyB[i] = colGid(b);
    }
    top[i] = colGid(map.top.tiles[i] ?? 0);
  }

  const decoFirst = 1 + masks.length;
  const decoLayers: Record<'fondo' | 'frente', number[]> = { fondo: new Array<number>(n).fill(0), frente: new Array<number>(n).fill(0) };
  for (const s of d.stamps) {
    const st = d.deco.stamps[s.stamp];
    if (!st) throw new Error(`Figura desconocida: ${s.stamp}`);
    const c0 = Math.round(s.x / TILE_SIZE);
    const r0 = Math.round(s.floor / TILE_SIZE) - st.h;
    for (let dy = 0; dy < st.h; dy++) {
      for (let dx = 0; dx < st.w; dx++) {
        const c = c0 + dx;
        const r = r0 + dy;
        if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
        const local = stampTile(d.deco, st, dx, dy);
        // Solo tiles con algo dibujado.
        if (!tileHasPixels(d.deco, local)) continue;
        decoLayers[s.layer][r * cols + c] = decoFirst + local;
      }
    }
  }

  let nextId = 1;
  const layer = (name: string, data: number[]) => ({ id: nextId++, name, type: 'tilelayer', x: 0, y: 0, width: cols, height: rows, opacity: 1, visible: true, data });
  const prop = (name: string, value: PropValue) => ({ name, type: typeof value === 'number' ? (Number.isInteger(value) ? 'int' : 'float') : typeof value === 'boolean' ? 'bool' : 'string', value });

  const layers: unknown[] = [layer('fondo', decoLayers.fondo), layer('colision', both)];
  if (onlyA.some((v) => v)) layers.push(layer('colision-a', onlyA));
  if (onlyB.some((v) => v)) layers.push(layer('colision-b', onlyB));
  if (top.some((v) => v)) layers.push(layer('atravesable', top));
  layers.push(layer('frente', decoLayers.frente));
  let objId = 1;
  layers.push({
    id: nextId++,
    name: 'objetos',
    type: 'objectgroup',
    draworder: 'topdown',
    opacity: 1,
    visible: true,
    x: 0,
    y: 0,
    objects: d.objects.map((o) => ({
      id: objId++,
      name: '',
      type: o.type,
      x: Math.round(o.x),
      y: Math.round(o.y),
      width: Math.round(o.width ?? 0),
      height: Math.round(o.height ?? 0),
      rotation: 0,
      visible: true,
      ...(o.width === undefined && o.height === undefined ? { point: true } : {}),
      ...(o.props ? { properties: Object.entries(o.props).map(([k, v]) => prop(k, v)) } : {}),
    })),
  });

  const json = {
    compressionlevel: -1,
    type: 'map',
    version: '1.10',
    tiledversion: '1.10.2',
    orientation: 'orthogonal',
    renderorder: 'right-down',
    infinite: false,
    width: cols,
    height: rows,
    tilewidth: TILE_SIZE,
    tileheight: TILE_SIZE,
    nextlayerid: nextId,
    nextobjectid: objId,
    properties: [prop('nombre', d.name), prop('zona', d.zone), prop('acto', d.act)],
    tilesets: [
      {
        firstgid: 1,
        name: COLLISION_TILESET,
        tilewidth: TILE_SIZE,
        tileheight: TILE_SIZE,
        tilecount: masks.length,
        columns: COLLISION_COLUMNS,
        margin: 0,
        spacing: 0,
        image: `tilesets/colision-${d.file}.png`,
        imagewidth: COLLISION_COLUMNS * TILE_SIZE,
        imageheight: Math.max(1, Math.ceil(masks.length / COLLISION_COLUMNS)) * TILE_SIZE,
        tiles: masks.map((m, id) => ({ id, properties: [prop(MASK_PROPERTY, encodeMask(m))] })),
      },
      {
        firstgid: decoFirst,
        name: d.deco.name,
        tilewidth: TILE_SIZE,
        tileheight: TILE_SIZE,
        tilecount: d.deco.columns * d.deco.rows,
        columns: d.deco.columns,
        margin: 0,
        spacing: 0,
        image: `tilesets/${d.deco.name}.png`,
        imagewidth: d.deco.columns * TILE_SIZE,
        imageheight: d.deco.rows * TILE_SIZE,
      },
    ],
    layers,
  };
  return { json, collisionMasks: masks };
}

function tileHasPixels(ts: DecoTileset, local: number): boolean {
  const c = local % ts.columns;
  const r = Math.floor(local / ts.columns);
  for (let y = 0; y < ts.tileSize; y++)
    for (let x = 0; x < ts.tileSize; x++) if (ts.raster.get(c * ts.tileSize + x, r * ts.tileSize + y)) return true;
  return false;
}
