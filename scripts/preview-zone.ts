/** Vista previa de una zona en PNG (tileset, fondo y suelo): npx tsx scripts/preview-zone.ts barrancas out.png */
import { writeFileSync } from 'node:fs';
import { backdropLayout } from '../src/art/tiles/backdropLayouts';
import { paintGround } from '../src/art/tiles/groundPainter';
import { zoneArt } from '../src/art/tiles/zones';
import { encodePng } from './png';

const [zone = 'barrancas', out = 'zone.png'] = process.argv.slice(2);
const W = 424;
const H = 240;
const art = zoneArt(zone);
const ts = art.tileset();
const layout = backdropLayout(zone);
const width = Math.max(W, ts.raster.width) ;
const height = H + 8 + ts.raster.height;
const rgba = new Uint8ClampedArray(width * height * 4);
const put = (x: number, y: number, c: number) => {
  if (c < 0 || x < 0 || y < 0 || x >= width || y >= height) return;
  const p = (y * width + x) * 4;
  rgba[p] = (c >> 16) & 255;
  rgba[p + 1] = (c >> 8) & 255;
  rgba[p + 2] = c & 255;
  rgba[p + 3] = 255;
};
const sky = layout.sky();
for (let y = 0; y < sky.height; y++) for (let x = 0; x < sky.width; x++) put(x, y, sky.pixels[y * sky.width + x] ?? -1);
for (const b of layout.bands) {
  const img = b.make();
  const x0 = b.factor === 0 ? (b.fixedX ?? W / 2) - img.width / 2 : 0;
  for (let y = 0; y < img.height; y++) for (let x = 0; x < (b.factor === 0 ? img.width : W); x++) put(x0 + x, b.screenY + y, img.pixels[y * img.width + (x % img.width)] ?? -1);
}
// Suelo: una loma y un pozo.
const T = 16;
const cols = Math.ceil(W / T);
const rows = Math.ceil(H / T);
const surf = (x: number) => 176 + Math.round(Math.sin(x / 40) * 14) + (x > 300 ? -24 : 0);
const mask = (c: number, r: number) => {
  const m = new Uint8Array(T * T);
  let any = false;
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const wx = c * T + x;
    if (wx > 230 && wx < 262) continue;
    if (r * T + y >= surf(wx)) { m[y * T + x] = 1; any = true; }
  }
  return any ? m : null;
};
const g = paintGround({ cols, rows, tileSize: T, solid: mask, top: () => null }, art.ground);
for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
  const id = g.data[r]?.[c] ?? -1;
  if (id < 0) continue;
  const tile = g.tiles[id];
  if (!tile) continue;
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) put(c * T + x, r * T + y, tile[y * T + x] ?? -1);
}
// Algunas figuras sobre el suelo.
const drawStamp = (name: string, x0: number, floor: number) => {
  const s = ts.stamps[name];
  if (!s) return;
  for (let y = 0; y < s.h * T; y++) for (let x = 0; x < s.w * T; x++) {
    const c = ts.raster.get(s.col * T + x, s.row * T + y);
    if (c) put(x0 + x, floor - s.h * T + y + 2, ts.palette[c] ?? 0);
  }
};
let x = 4;
for (const name of Object.keys(ts.stamps).slice(0, 6)) {
  const s = ts.stamps[name];
  if (!s) continue;
  if (x + s.w * T > 228 && x < 262) x = 266;
  drawStamp(name, x, surf(x + 4));
  x += s.w * T + 4;
}
for (let y = 0; y < ts.raster.height; y++) for (let xx = 0; xx < ts.raster.width; xx++) {
  const c = ts.raster.get(xx, y);
  put(xx, H + 8 + y, c ? (ts.palette[c] ?? 0) : ((xx >> 3) + (y >> 3)) % 2 ? 0x777777 : 0x999999);
}
writeFileSync(out, encodePng(width, height, rgba));
