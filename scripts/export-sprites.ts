/**
 * Exporta las hojas de sprites generadas por código a PNG + JSON (sprites-export/).
 * Sirven de plantilla para reemplazar el arte: editá el PNG respetando la grilla y
 * copialo a public/sprites/ (ver docs/SPRITES.md).
 *
 *   npm run sprites:export            → PNG en tamaño real
 *   npm run sprites:export -- --scale 6  → además una vista ampliada para revisar
 */
import { santiSheet } from '../src/art/sprites/santi';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { alaskaSheet } from '../src/art/sprites/alaska';
import { arenitaSheet } from '../src/art/sprites/arenita';
import { enemiesSheet } from '../src/art/sprites/enemies';
import { bossSheet } from '../src/art/sprites/boss';
import { objectsSheet } from '../src/art/sprites/objects';
import { propsSheet } from '../src/art/sprites/props';
import { packSheet, validateSheet, type SheetSpec } from '../src/art/spritesheet';
import { encodePng, upscale } from './png';

const SHEETS: SheetSpec[] = [arenitaSheet(), alaskaSheet(), propsSheet(), objectsSheet(), enemiesSheet(), bossSheet(), santiSheet()];
const outDir = join(process.cwd(), 'sprites-export');
const scaleArg = process.argv.indexOf('--scale');
const scale = scaleArg >= 0 ? Number(process.argv[scaleArg + 1] ?? 6) : 0;

mkdirSync(outDir, { recursive: true });
for (const spec of SHEETS) {
  const errors = validateSheet(spec);
  if (errors.length) throw new Error(`${spec.key}: ${errors.join(', ')}`);
  const sheet = packSheet(spec);
  writeFileSync(join(outDir, `${spec.key}.png`), encodePng(sheet.width, sheet.height, sheet.rgba));
  writeFileSync(
    join(outDir, `${spec.key}.json`),
    JSON.stringify(
      {
        key: spec.key,
        frameWidth: spec.frameWidth,
        frameHeight: spec.frameHeight,
        originX: spec.originX,
        originY: spec.originY,
        frames: sheet.frames,
        animations: spec.animations,
      },
      null,
      2,
    ),
  );
  if (scale > 0) {
    const big = upscale(sheet.width, sheet.height, sheet.rgba, scale, [40, 40, 60]);
    writeFileSync(join(outDir, `${spec.key}@${scale}x.png`), encodePng(big.width, big.height, big.rgba));
  }
  console.log(`${spec.key}: ${sheet.frames.length} cuadros → ${outDir}`);
}
