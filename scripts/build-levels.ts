/**
 * Genera los actos diseñados por código como mapas de Tiled en public/levels/
 * (más los PNG de sus tilesets, para poder abrirlos y editarlos en Tiled).
 *
 *   npm run levels:build
 *
 * OJO: sobrescribe los .tmj. Si editaste un acto en Tiled, no lo regeneres (o pasá tus
 * cambios al diseño en scripts/levels/ primero).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TILE_SIZE } from '../src/config';
import type { DecoTileset } from '../src/art/tiles/tileset';
import { tutorialAct } from './levels/tutorial';
import { costaneraAct1 } from './levels/costanera1';
import { costaneraAct2 } from './levels/costanera2';
import { barrancasAct1 } from './levels/barrancas1';
import { barrancasAct2 } from './levels/barrancas2';
import { tunelAct1 } from './levels/tunel1';
import { tunelAct2 } from './levels/tunel2';
import { centroAct1 } from './levels/centro1';
import { centroAct2 } from './levels/centro2';
import { techosAct1 } from './levels/techos1';
import { techosAct2 } from './levels/techos2';
import { vicoerAct1 } from './levels/vicoer1';
import { vicoerAct2 } from './levels/vicoer2';
import { casaAct1 } from './levels/casa1';
import { writeTmj } from './levels/tmjWriter';
import { encodePng } from './png';

const outDir = join(process.cwd(), 'public', 'levels');
const tilesetDir = join(outDir, 'tilesets');
mkdirSync(tilesetDir, { recursive: true });

const only = process.argv[2];
const decoWritten = new Set<string>();

for (const draft of [tutorialAct(), costaneraAct1(), costaneraAct2(), barrancasAct1(), barrancasAct2(), tunelAct1(), tunelAct2(), centroAct1(), centroAct2(), techosAct1(), techosAct2(), vicoerAct1(), vicoerAct2(), casaAct1()]) {
  if (only && draft.file !== only) continue;
  const { json, collisionMasks } = writeTmj(draft);
  writeFileSync(join(outDir, `${draft.file}.tmj`), JSON.stringify(json));
  writeFileSync(join(tilesetDir, `colision-${draft.file}.png`), collisionPng(collisionMasks));
  if (!decoWritten.has(draft.deco.name)) {
    writeFileSync(join(tilesetDir, `${draft.deco.name}.png`), decoPng(draft.deco));
    decoWritten.add(draft.deco.name);
  }
  console.log(`${draft.file}: ${collisionMasks.length} tiles de colisión`);
}

/** Tileset de colisión: cada máscara en gris sobre transparente, 16 columnas. */
function collisionPng(masks: Uint8Array[]): Buffer {
  const cols = 16;
  const rows = Math.max(1, Math.ceil(masks.length / cols));
  const w = cols * TILE_SIZE;
  const h = rows * TILE_SIZE;
  const rgba = new Uint8ClampedArray(w * h * 4);
  masks.forEach((m, i) => {
    const ox = (i % cols) * TILE_SIZE;
    const oy = Math.floor(i / cols) * TILE_SIZE;
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) {
        if (!m[y * TILE_SIZE + x]) continue;
        const p = ((oy + y) * w + ox + x) * 4;
        const edge = y === 0 || !m[(y - 1) * TILE_SIZE + x];
        rgba[p] = edge ? 220 : 150;
        rgba[p + 1] = edge ? 220 : 150;
        rgba[p + 2] = edge ? 235 : 170;
        rgba[p + 3] = 200;
      }
  });
  return encodePng(w, h, rgba);
}

function decoPng(ts: DecoTileset): Buffer {
  const w = ts.raster.width;
  const h = ts.raster.height;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const c = ts.raster.data[i] ?? 0;
    if (!c) continue;
    const col = ts.palette[c] ?? 0;
    rgba[i * 4] = (col >> 16) & 255;
    rgba[i * 4 + 1] = (col >> 8) & 255;
    rgba[i * 4 + 2] = col & 255;
    rgba[i * 4 + 3] = 255;
  }
  return encodePng(w, h, rgba);
}
