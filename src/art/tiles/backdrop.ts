import { hash2 } from '../pixel/shapes';

/**
 * Capas del fondo de la Costanera al atardecer, como imágenes RGB (−1 = transparente).
 * Las bandas se repiten en x sin costura (todo el ruido y las figuras dan la vuelta en el
 * ancho de la textura). Lógica pura: la escena solo las sube a Phaser.
 */

export interface BackdropImage {
  width: number;
  height: number;
  pixels: Int32Array;
}

/** Colores del fondo. */
export const BACKDROP = {
  sky: [0x35285f, 0x4a3172, 0x683e86, 0x8e4c8e, 0xb65a8c, 0xd8708a, 0xef8c7e, 0xf8a874, 0xffc47e, 0xffd994],
  sun: [0xfffbe0, 0xfff0b0, 0xffd98a, 0xffc070],
  cloud: { outline: 0xa25f80, shade: 0xc97c8e, body: 0xeea0a0, light: 0xffc8a8, rim: 0xffe4c0 },
  islands: { far: 0x52446f, mid: 0x5e4d7a, light: 0x7a6088, rim: 0xa07890 },
  river: [0xb69ab8, 0x9a88b4, 0x8077aa, 0x6c6aa2, 0x5c5e98, 0x50548c],
  ripple: { light: 0xd8b4c4, dark: 0x464c82 },
  glare: [0xfff4c8, 0xffdc9a, 0xf6b48a],
  trees: { outline: 0x221c38, dark: 0x2c2646, mid: 0x3a3358, light: 0x4c4268, rim: 0x6c5678, ground: 0x302a4c, grass: 0x3c3458 },
} as const;

function image(width: number, height: number): BackdropImage {
  return { width, height, pixels: new Int32Array(width * height).fill(-1) };
}
function put(img: BackdropImage, x: number, y: number, rgb: number): void {
  if (y < 0 || y >= img.height) return;
  const wx = ((x % img.width) + img.width) % img.width;
  img.pixels[y * img.width + wx] = rgb;
}
function get(img: BackdropImage, x: number, y: number): number {
  if (y < 0 || y >= img.height) return -1;
  const wx = ((x % img.width) + img.width) % img.width;
  return img.pixels[y * img.width + wx] ?? -1;
}

/** Ruido de valor que se repite cada `period` en x. */
export function loopNoise(x: number, y: number, period: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const h = (a: number, b: number) => hash2(((a % period) + period) % period, b);
  const top = h(ix, iy) + (h(ix + 1, iy) - h(ix, iy)) * sx;
  const bottom = h(ix, iy + 1) + (h(ix + 1, iy + 1) - h(ix, iy + 1)) * sx;
  return top + (bottom - top) * sy;
}

/** Ruido con "grano" de `scale` px que se repite exacto en `width`. */
function bandNoise(x: number, y: number, scale: number, width: number): number {
  const period = Math.max(1, Math.round(width / scale));
  return loopNoise((x * period) / width, y, period);
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bayer = (x: number, y: number) => BAYER[(y % 4) * 4 + (x % 4)] ?? 0.5;

/** Distancia horizontal más corta dando la vuelta en `w`. */
const wrapDx = (dx: number, w: number) => ((((dx + w / 2) % w) + w) % w) - w / 2;

// ---------------------------------------------------------------------------

/** Cielo (fijo en pantalla): degradé con tramado y el sol bajo, con halo. */
export function skyImage(width: number, height: number, sunX: number, sunY: number): BackdropImage {
  const img = image(width, height);
  const g = BACKDROP.sky;
  const bands = g.length - 1;
  for (let y = 0; y < height; y++) {
    const t = Math.min(bands - 0.001, (y / (height * 0.6)) * bands);
    const i = Math.floor(t);
    const f = t - i;
    for (let x = 0; x < width; x++) put(img, x, y, (f > bayer(x, y) ? g[i + 1] : g[i]) ?? 0);
  }
  const [core, inner, ring, halo] = BACKDROP.sun;
  for (let y = sunY - 30; y <= sunY + 30; y++)
    for (let x = sunX - 30; x <= sunX + 30; x++) {
      const d = Math.hypot(x - sunX, y - sunY);
      if (d <= 10) put(img, x, y, core);
      else if (d <= 14) put(img, x, y, d < 12.5 || bayer(x, y) > 0.3 ? inner : ring);
      else if (d <= 18 && bayer(x, y) > (d - 14) / 4) put(img, x, y, ring);
      else if (d <= 26 && bayer(x, y) > 0.5 + (d - 18) / 16) put(img, x, y, halo);
    }
  return img;
}

/** Nubes de atardecer: cúmulos de círculos con base plana, iluminados desde abajo por el sol. */
export function cloudsBand(width: number, height: number): BackdropImage {
  const img = image(width, height);
  const C = BACKDROP.cloud;
  const clouds = 7;
  for (let k = 0; k < clouds; k++) {
    const cx = Math.floor((k + hash2(k, 1) * 0.6) * (width / clouds));
    const base = Math.floor(14 + hash2(k, 2) * (height - 26));
    const len = 18 + Math.floor(hash2(k, 3) * 34);
    const puffs: [number, number, number][] = [];
    const n = 3 + Math.floor(len / 10);
    for (let p = 0; p < n; p++) {
      const px = cx - len / 2 + (p + 0.5) * (len / n);
      const r = 4 + hash2(k, p + 10) * (p === Math.floor(n / 2) ? 7 : 4);
      puffs.push([px, base - r * 0.55, r]);
    }
    const inside = (x: number, y: number) => y <= base && puffs.some(([px, py, r]) => wrapDx(x - px, width) ** 2 + (y - py) ** 2 <= r * r);
    for (let y = base - 20; y <= base; y++)
      for (let x = Math.floor(cx - len / 2 - 12); x <= cx + len / 2 + 12; x++) {
        if (!inside(x + 0.5, y + 0.5)) continue;
        const edge = !inside(x + 0.5, y - 0.5) || !inside(x - 0.5, y + 0.5) || !inside(x + 1.5, y + 0.5) || y === base;
        const fromBase = base - y;
        let color: number = C.body;
        if (edge && y !== base) color = C.outline;
        else if (fromBase <= 1) color = C.rim;
        else if (fromBase <= 3) color = bayer(x, y) > 0.4 ? C.light : C.body;
        else if (!inside(x + 0.5, y - 2.5)) color = C.shade;
        else if (hash2(x >> 1, y) > 0.85) color = C.light;
        put(img, x, y, color);
      }
  }
  return img;
}

/** Islas del otro lado del río: monte bajo con copas redondas y el borde tocado por el sol. */
export function islandsBand(width: number, height: number): BackdropImage {
  const img = image(width, height);
  const I = BACKDROP.islands;
  const top = new Float32Array(width);
  for (let x = 0; x < width; x++) {
    let h = 5 + bandNoise(x, 0, 48, width) * 7 + bandNoise(x, 3, 9, width) * 3;
    // Árboles sueltos más altos.
    const t = Math.floor(x / 19);
    if (hash2(t % Math.floor(width / 19), 7) > 0.72) {
      const cx = t * 19 + 9;
      const dx = x - cx;
      if (Math.abs(dx) < 6) h = Math.max(h, 10 + Math.sqrt(36 - dx * dx) * 0.9);
    }
    top[x] = height - h;
  }
  for (let x = 0; x < width; x++)
    for (let y = Math.floor(top[x] ?? height); y < height; y++) {
      const fromTop = y - (top[x] ?? 0);
      let color: number = fromTop < 1 ? I.rim : fromTop < 3 ? I.light : y > height - 4 ? I.far : I.mid;
      if (fromTop >= 3 && hash2(x >> 1, y >> 1) > 0.88) color = I.light;
      put(img, x, y, color);
    }
  return img;
}

/** El río: más claro en el horizonte, con ondas cortas claras y oscuras. */
export function riverBand(width: number, height: number): BackdropImage {
  const img = image(width, height);
  const R = BACKDROP.river;
  for (let y = 0; y < height; y++) {
    const t = Math.min(R.length - 1.001, Math.pow(y / height, 0.7) * (R.length - 1));
    const i = Math.floor(t);
    for (let x = 0; x < width; x++) put(img, x, y, (t - i > bayer(x, y) ? R[i + 1] : R[i]) ?? 0);
  }
  // Ondas: rayitas horizontales, más cortas y juntas cerca del horizonte.
  for (let y = 2; y < height; y += 2 + Math.floor(y / 30)) {
    const len = 2 + Math.floor(y / 20);
    for (let x = 0; x < width; x += len * 3) {
      const h = hash2(Math.floor(x / (len * 3)) % Math.floor(width / (len * 3)), y);
      if (h < 0.68) continue;
      const ox = Math.floor(h * len * 2);
      const color = h > 0.9 ? BACKDROP.ripple.light : BACKDROP.ripple.dark;
      for (let k = 0; k < len; k++) put(img, x + ox + k, y, color);
      if (color === BACKDROP.ripple.light) put(img, x + ox + 1, y + 1, BACKDROP.ripple.dark);
    }
  }
  return img;
}

/** Brillo del sol en el agua (fijo en pantalla, debajo del sol): rayitas que se abren hacia abajo. */
export function glareImage(width: number, height: number): BackdropImage {
  const img = image(width, height);
  const cx = width / 2;
  for (let y = 0; y < height; y += 2) {
    const spread = 4 + y * 0.35;
    const color = BACKDROP.glare[Math.min(2, Math.floor((y / height) * 3))] ?? 0;
    for (let k = 0; k < 3 + Math.floor(y / 12); k++) {
      const h = hash2(k, y);
      if (h < 0.25) continue;
      const len = 2 + Math.floor(hash2(y, k) * (6 - y / height * 3));
      const x0 = Math.round(cx + (h - 0.5) * 2 * spread - len / 2);
      for (let i = 0; i < len; i++) put(img, x0 + i, y, color);
    }
  }
  return img;
}

/** Arboleda de la barranca (la capa más cercana): copas redondas sombreadas sobre la barranca. */
export function treesBand(width: number, height: number, crownBase: number): BackdropImage {
  const img = image(width, height);
  const T = BACKDROP.trees;
  // Copas: círculos repartidos que dan la vuelta.
  const crowns: [number, number, number][] = [];
  const count = Math.floor(width / 11);
  for (let k = 0; k < count; k++) {
    const r = 8 + hash2(k, 21) * 9;
    const x = (k + hash2(k, 22) * 0.8) * (width / count);
    const y = crownBase - r * (0.6 + hash2(k, 23) * 0.9);
    crowns.push([x, y, r]);
  }
  const crownAt = (x: number, y: number): [number, number, number] | null => {
    let best: [number, number, number] | null = null;
    for (const c of crowns) {
      const dx = wrapDx(x - c[0], width);
      if (dx * dx + (y - c[1]) ** 2 <= c[2] * c[2] && (!best || c[1] > best[1])) best = c;
    }
    return best;
  };
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      if (y >= crownBase) {
        // La barranca: pasto oscuro con matitas.
        put(img, x, y, hash2(x >> 1, y >> 1) > 0.9 ? T.grass : T.ground);
        continue;
      }
      const c = crownAt(px, py);
      if (!c) continue;
      const empty = (ax: number, ay: number) => ay < crownBase && !crownAt(ax, ay);
      if (empty(px, py - 1) || empty(px - 1, py) || empty(px + 1, py)) {
        put(img, x, y, T.outline);
        continue;
      }
      // Sombreado por copa (luz arriba), con racimos de hojas.
      const nx = wrapDx(px - c[0], width) / c[2];
      const ny = (py - c[1]) / c[2];
      const leaf = bandNoise(x, y / 3, 3, width) - 0.5;
      const facing = -0.45 * nx - 0.9 * ny + leaf * 0.7;
      // Una copa detrás de otra queda en sombra en el borde de abajo.
      const occluded = crownAt(px, py + 2) !== c && py > c[1];
      let color: number = facing > 0.75 ? T.rim : facing > 0.2 ? T.light : facing > -0.4 ? T.mid : T.dark;
      if (occluded) color = T.dark;
      put(img, x, y, color);
    }
  return img;
}

/** ¿La imagen empalma en x? (la columna 0 sigue a la última sin salto de cobertura). */
export function seamGap(img: BackdropImage): number {
  let diff = 0;
  for (let y = 0; y < img.height; y++) {
    const a = get(img, 0, y) >= 0;
    const b = get(img, img.width - 1, y) >= 0;
    if (a !== b) diff++;
  }
  return diff;
}
