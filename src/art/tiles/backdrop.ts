import { hash2 } from '../pixel/shapes';

/**
 * Capas del fondo de cada zona, como imágenes RGB (−1 = transparente). Cada generador recibe la
 * paleta de la zona (por defecto, la Costanera al atardecer).
 * Las bandas se repiten en x sin costura (todo el ruido y las figuras dan la vuelta en el
 * ancho de la textura). Lógica pura: la escena solo las sube a Phaser.
 */

export interface BackdropImage {
  width: number;
  height: number;
  pixels: Int32Array;
}

/** Colores de un fondo. */
export interface BackdropPalette {
  sky: readonly number[];
  sun: readonly [number, number, number, number];
  cloud: { outline: number; shade: number; body: number; light: number; rim: number };
  islands: { far: number; mid: number; light: number; rim: number };
  river: readonly number[];
  ripple: { light: number; dark: number };
  glare: readonly number[];
  trees: { outline: number; dark: number; mid: number; light: number; rim: number; ground: number; grass: number };
  /** Lomas con barranca (Barrancas). */
  hills?: { outline: number; grass: readonly [number, number, number, number]; cliff: readonly [number, number, number, number] };
  /** Letras grandes del mirador (Barrancas). */
  sign?: { letter: number; shade: number; outline: number; deck: number; deckShade: number; pot: number };
}

/** Colores del fondo de la Costanera al atardecer. */
export const BACKDROP: BackdropPalette = {
  sky: [0x35285f, 0x4a3172, 0x683e86, 0x8e4c8e, 0xb65a8c, 0xd8708a, 0xef8c7e, 0xf8a874, 0xffc47e, 0xffd994],
  sun: [0xfffbe0, 0xfff0b0, 0xffd98a, 0xffc070],
  cloud: { outline: 0xa25f80, shade: 0xc97c8e, body: 0xeea0a0, light: 0xffc8a8, rim: 0xffe4c0 },
  islands: { far: 0x52446f, mid: 0x5e4d7a, light: 0x7a6088, rim: 0xa07890 },
  river: [0xb69ab8, 0x9a88b4, 0x8077aa, 0x6c6aa2, 0x5c5e98, 0x50548c],
  ripple: { light: 0xd8b4c4, dark: 0x464c82 },
  glare: [0xfff4c8, 0xffdc9a, 0xf6b48a],
  trees: { outline: 0x221c38, dark: 0x2c2646, mid: 0x3a3358, light: 0x4c4268, rim: 0x6c5678, ground: 0x302a4c, grass: 0x3c3458 },
};

/** Barrancas y Parque Urquiza a media mañana: cielo celeste, el río allá abajo, lomas verdes. */
export const BARRANCAS_BACKDROP: BackdropPalette = {
  sky: [0x2f63b8, 0x3a6fc4, 0x4a80cc, 0x5a90d4, 0x6ca0dc, 0x7eb0e2, 0x92bee8, 0xa6ccec, 0xbad8f0, 0xd2e6f4],
  sun: [0xffffff, 0xfffbe6, 0xfff2c8, 0xe8f0f4],
  cloud: { outline: 0x7d98c4, shade: 0xffffff, body: 0xf0f5fb, light: 0xdae4f2, rim: 0xbccbe4 },
  islands: { far: 0x5a8a8e, mid: 0x669a94, light: 0x7eae9a, rim: 0x9cc4a4 },
  river: [0xa8c4d4, 0x92b4c8, 0x80a4bc, 0x7094b0, 0x6486a4, 0x5a7a98],
  ripple: { light: 0xd4e6ee, dark: 0x5a7896 },
  glare: [0xffffff, 0xeef6fa, 0xd0e2ee],
  trees: { outline: 0x183026, dark: 0x22442e, mid: 0x2e5a38, light: 0x407444, rim: 0x649a52, ground: 0x2a4e32, grass: 0x36623c },
  hills: { outline: 0x2a3a2e, grass: [0x9cc86a, 0x7cb05a, 0x5f944c, 0x4a7a40], cliff: [0xe6b88a, 0xcc9668, 0xa87450, 0x86583e] },
  sign: { letter: 0xf6f8fa, shade: 0xb4c2cc, outline: 0x4e5e6c, deck: 0xd8d4cc, deckShade: 0xa8a49c, pot: 0xeeeeea },
};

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
export function skyImage(width: number, height: number, sunX: number, sunY: number, pal: BackdropPalette = BACKDROP): BackdropImage {
  const img = image(width, height);
  const g = pal.sky;
  const bands = g.length - 1;
  for (let y = 0; y < height; y++) {
    const t = Math.min(bands - 0.001, (y / (height * 0.6)) * bands);
    const i = Math.floor(t);
    const f = t - i;
    for (let x = 0; x < width; x++) put(img, x, y, (f > bayer(x, y) ? g[i + 1] : g[i]) ?? 0);
  }
  const [core, inner, ring, halo] = pal.sun;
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
export function cloudsBand(width: number, height: number, pal: BackdropPalette = BACKDROP): BackdropImage {
  const img = image(width, height);
  const C = pal.cloud;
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
export function islandsBand(width: number, height: number, pal: BackdropPalette = BACKDROP): BackdropImage {
  const img = image(width, height);
  const I = pal.islands;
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
export function riverBand(width: number, height: number, pal: BackdropPalette = BACKDROP): BackdropImage {
  const img = image(width, height);
  const R = pal.river;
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
      const color = h > 0.9 ? pal.ripple.light : pal.ripple.dark;
      for (let k = 0; k < len; k++) put(img, x + ox + k, y, color);
      if (color === pal.ripple.light) put(img, x + ox + 1, y + 1, pal.ripple.dark);
    }
  }
  return img;
}

/** Brillo del sol en el agua (fijo en pantalla, debajo del sol): rayitas que se abren hacia abajo. */
export function glareImage(width: number, height: number, pal: BackdropPalette = BACKDROP): BackdropImage {
  const img = image(width, height);
  const cx = width / 2;
  for (let y = 0; y < height; y += 2) {
    const spread = 4 + y * 0.35;
    const color = pal.glare[Math.min(2, Math.floor((y / height) * 3))] ?? 0;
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
export function treesBand(width: number, height: number, crownBase: number, pal: BackdropPalette = BACKDROP): BackdropImage {
  const img = image(width, height);
  const T = pal.trees;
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

/**
 * Lomas de la barranca (Barrancas): ondulaciones con pasto, tajos de tierra colorada donde la
 * barranca se cae y algún árbol suelto. Toca el borde de abajo.
 */
export function hillsBand(width: number, height: number, pal: BackdropPalette = BARRANCAS_BACKDROP): BackdropImage {
  const img = image(width, height);
  const H = pal.hills ?? BARRANCAS_BACKDROP.hills;
  if (!H) return img;
  const top = new Float32Array(width);
  for (let x = 0; x < width; x++) top[x] = height * 0.18 + bandNoise(x, 0, 96, width) * height * 0.32 + bandNoise(x, 5, 24, width) * 6;
  const topAt = (x: number) => top[((x % width) + width) % width] ?? height;
  for (let x = 0; x < width; x++) {
    const t = topAt(x);
    // Pendiente local: los tajos de tierra salen donde la loma baja fuerte.
    const slope = topAt(x + 3) - topAt(x - 3);
    const cliffNoise = bandNoise(x, 9, 20, width);
    for (let y = Math.floor(t); y < height; y++) {
      const fromTop = y - t;
      let color: number;
      if (fromTop < 1) color = H.outline;
      else if (fromTop < 3) color = H.grass[0];
      else {
        // Donde la loma cae de golpe, la barranca muestra la tierra colorada debajo del pasto.
        const steep = Math.abs(slope) * (0.6 + cliffNoise);
        const cliff = steep > 2.2 && fromTop < 3 + (steep - 2.2) * 5;
        if (cliff) {
          const band = Math.floor((fromTop + bandNoise(x, 2, 6, width) * 4) / 5) % 3;
          color = H.cliff[band === 0 ? 0 : band === 1 ? 1 : 2] ?? H.cliff[1];
          if (hash2(x >> 1, y) > 0.92) color = H.cliff[3];
        } else {
          const shade = fromTop > height * 0.45 ? 3 : fromTop > height * 0.25 ? 2 : 1;
          // Surcos de pasto tramados cada tanto.
          const furrow = bayer(x, y) > 0.5 && fromTop % 9 < 1 ? 1 : 0;
          color = H.grass[Math.min(3, shade + furrow)] ?? H.grass[2];
          if (hash2(x >> 1, y >> 1) > 0.93) color = H.grass[Math.max(0, shade - 1)] ?? color;
        }
      }
      put(img, x, y, color);
    }
  }
  return img;
}

/** Letras de 7×11 del cartel (los "#" son la letra). */
const SIGN_GLYPHS: Readonly<Record<string, readonly string[]>> = {
  P: ['######.', '##...##', '##...##', '##...##', '##...##', '######.', '##.....', '##.....', '##.....', '##.....', '##.....'],
  A: ['..###..', '.##.##.', '##...##', '##...##', '##...##', '#######', '##...##', '##...##', '##...##', '##...##', '##...##'],
  R: ['######.', '##...##', '##...##', '##...##', '######.', '##.##..', '##..##.', '##..##.', '##...##', '##...##', '##...##'],
  N: ['##...##', '###..##', '###..##', '####.##', '##.####', '##..###', '##..###', '##...##', '##...##', '##...##', '##...##'],
};
/** Tilde de la Á, sobre la letra. */
const SIGN_ACCENT = ['....##.', '...##..'];
export const SIGN_TEXT = 'PARANÁ';
const GLYPH_W = 7;
const GLYPH_H = 11;
const GLYPH_GAP = 2;
/** Cada píxel de letra ocupa 2×2: letras de 14×22, grandes como las del mirador. */
const GLYPH_SCALE = 2;

/**
 * Las letras grandes de PARANÁ en el mirador, sobre una loma con un deck, como se ven desde el
 * parque. Va una sola vez por banda (el resto es transparente), así aparece cada tanto.
 */
export function signBand(width: number, height: number, pal: BackdropPalette = BARRANCAS_BACKDROP): BackdropImage {
  const img = image(width, height);
  const H = pal.hills ?? BARRANCAS_BACKDROP.hills;
  const S = pal.sign ?? BARRANCAS_BACKDROP.sign;
  if (!H || !S) return img;
  const letters = [...SIGN_TEXT];
  const step = (GLYPH_W + GLYPH_GAP) * GLYPH_SCALE;
  const textW = letters.length * step - GLYPH_GAP * GLYPH_SCALE;
  const cx = Math.floor(width / 2);
  const deckY = height - 52;
  const deckHalf = Math.ceil(textW / 2) + 12;
  // La loma: sube suave desde los costados hasta el deck y baja hasta el borde de abajo.
  const knollHalf = deckHalf + 80;
  const knollTop = deckY + 2;
  for (let x = cx - knollHalf; x <= cx + knollHalf; x++) {
    const t = Math.min(1, Math.max(0, (Math.abs(x - cx) - deckHalf) / (knollHalf - deckHalf)));
    const top = knollTop + ((1 - Math.cos(Math.PI * t)) / 2) * (height - knollTop);
    for (let y = Math.floor(top); y < height; y++) {
      const fromTop = y - top;
      // Mismo sombreado que las lomas de atrás (más oscuro cuanto más abajo).
      const shade = fromTop < 1 ? H.outline : fromTop < 3 ? H.grass[0] : (H.grass[y - knollTop > 34 + (bayer(x, y) - 0.5) * 6 ? 2 : 1] ?? H.grass[1]);
      put(img, x, y, hash2(x >> 1, y >> 1) > 0.94 ? (H.grass[2] ?? shade) : shade);
    }
  }
  // El deck de hormigón, con su canto.
  for (let x = cx - deckHalf; x <= cx + deckHalf; x++) {
    put(img, x, deckY - 1, H.outline);
    put(img, x, deckY, S.deck);
    put(img, x, deckY + 1, S.deck);
    put(img, x, deckY + 2, S.deckShade);
    put(img, x, deckY + 3, H.outline);
  }
  for (let y = deckY - 1; y <= deckY + 3; y++) {
    put(img, cx - deckHalf - 1, y, H.outline);
    put(img, cx + deckHalf + 1, y, H.outline);
  }
  // Las letras, con volumen (un canto abajo a la derecha) y contorno.
  const ink = new Set<number>();
  const body = new Set<number>();
  const key = (x: number, y: number) => y * width + (((x % width) + width) % width);
  const top = deckY - 1 - GLYPH_H * GLYPH_SCALE;
  letters.forEach((ch, i) => {
    const base = ch === 'Á' ? 'A' : ch;
    const G = GLYPH_SCALE;
    const rows = [...(ch === 'Á' ? SIGN_ACCENT.map((r, k) => ({ r, y: top + (k - 3) * G })) : []), ...(SIGN_GLYPHS[base] ?? []).map((r, k) => ({ r, y: top + k * G }))];
    const x0 = cx - Math.floor(textW / 2) + i * step;
    for (const { r, y } of rows)
      for (let k = 0; k < r.length; k++) if (r[k] === '#') for (let d = 0; d < G * G; d++) body.add(key(x0 + k * G + (d % G), y + Math.floor(d / G)));
  });
  for (const k of body) {
    const x = k % width;
    const y = Math.floor(k / width);
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [2, 2]] as const) if (!body.has(key(x + dx, y + dy))) ink.add(key(x + dx, y + dy));
  }
  const solid = new Set([...body, ...ink]);
  for (const k of solid) {
    const x = k % width;
    const y = Math.floor(k / width);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
      const n = key(x + dx, y + dy);
      if (!solid.has(n) && y + dy < deckY - 1) put(img, x + dx, y + dy, S.outline);
    }
  }
  for (const k of ink) if (Math.floor(k / width) < deckY - 1) put(img, k % width, Math.floor(k / width), S.shade);
  for (const k of body) put(img, k % width, Math.floor(k / width), S.letter);
  // Una maceta blanca con una planta a la izquierda y matas a los costados.
  const potX = cx - deckHalf - 10;
  const potTop = deckY - 6;
  for (let y = potTop; y < deckY + 2; y++)
    for (let x = potX - 4; x <= potX + 4; x++) {
      const edge = x === potX - 4 || x === potX + 4 || y === deckY + 1;
      put(img, x, y, edge ? S.outline : x > potX + 1 ? S.shade : S.pot);
    }
  const bush = (bx: number, by: number, r: number) => {
    for (let y = by - r; y <= by; y++)
      for (let x = bx - r - 1; x <= bx + r + 1; x++) {
        const d = ((x - bx) / (r + 1)) ** 2 + ((y - by) / r) ** 2;
        if (d > 1) continue;
        put(img, x, y, d > 0.7 ? pal.trees.outline : hash2(x, y) > 0.6 ? pal.trees.light : pal.trees.mid);
      }
  };
  bush(potX, potTop, 4);
  bush(cx + deckHalf + 8, deckY + 1, 4);
  bush(cx + deckHalf + 15, deckY + 3, 3);
  bush(cx - deckHalf - 20, deckY + 3, 3);
  return img;
}

// ---------------------------------------------------------------------------
// Túnel bajo el río: bóveda oscura, pared de azulejos con la franja azul, luces de sodio y el
// carril de enfrente.

/** Colores del túnel. */
export const TUNNEL_BACKDROP = {
  vault: [0x10131c, 0x161a26, 0x1e2332, 0x262c3e, 0x2e364a],
  tile: { light: [0xe6e0cc, 0xcfc8b2, 0xa8a290, 0x7c7868], mortar: [0xb6b09c, 0x9a947f, 0x77725f, 0x57534a] },
  stripe: [0x5a88c8, 0x3e68a6, 0x2c4c80],
  grime: 0x5e5a4c,
  lamp: { core: 0xfff4c8, light: 0xffd07a, glow: 0xe89a48, housing: 0x3a3e4c },
  road: [0x4a4e5c, 0x3c404c, 0x30333e],
  rail: [0xd0d6e0, 0x9aa2b2, 0x646a7c],
  sos: [0xffa040, 0xd86a2a],
} as const;

/** La bóveda: casi negra arriba, un poco más clara abajo (fija en pantalla). */
export function vaultImage(width: number, height: number): BackdropImage {
  const img = image(width, height);
  const g = TUNNEL_BACKDROP.vault;
  const bands = g.length - 1;
  for (let y = 0; y < height; y++) {
    const t = Math.min(bands - 0.001, (y / height) * bands);
    const i = Math.floor(t);
    for (let x = 0; x < width; x++) put(img, x, y, (t - i > bayer(x, y) ? g[i + 1] : g[i]) ?? 0);
  }
  return img;
}

/** Luz de las lámparas (0 a oscuras, 1 justo abajo): una cada `every` px. */
function lampLight(x: number, every: number): number {
  const d = Math.abs(((x % every) + every) % every - every / 2) / (every / 2);
  return 1 - d * d;
}

/**
 * La pared de enfrente: azulejos claros con una franja azul, sucia abajo, iluminada a manchas
 * por las lámparas y con un tablerito naranja de emergencia (SOS) cada tanto.
 */
export function tunnelWallBand(width: number, height: number): BackdropImage {
  const img = image(width, height);
  const P = TUNNEL_BACKDROP;
  const lampEvery = width / 4;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const light = lampLight(x, lampEvery) * (1 - y / (height * 1.6));
      const shade = Math.min(3, Math.max(0, Math.floor((1 - light) * 3.2 + bayer(x, y) * 0.9)));
      const joint = y % 7 === 6 || (x + (Math.floor(y / 7) % 2) * 6) % 12 === 11;
      let c: number = (joint ? P.tile.mortar[shade] : P.tile.light[shade]) ?? 0;
      // Franja azul.
      const sy = y - Math.floor(height * 0.38);
      if (sy >= 0 && sy < 6) c = (P.stripe[Math.min(2, (sy === 0 ? 0 : sy === 5 ? 2 : 1) + (shade > 2 ? 1 : 0))] ?? 0);
      // Mugre abajo (tramada) y chorreaduras.
      const grime = (y - height * 0.7) / (height * 0.3) + (hash2(x >> 2, 3) - 0.5) * 0.4;
      if (grime > bayer(x, y) + 0.2) c = P.grime;
      put(img, x, y, c);
    }
  // Tableritos de emergencia.
  for (let k = 0; k < 2; k++) {
    const x0 = Math.floor(width * (0.27 + k * 0.5));
    const y0 = Math.floor(height * 0.5);
    for (let y = y0; y < y0 + 12; y++)
      for (let x = x0; x < x0 + 10; x++) {
        const edge = x === x0 || y === y0 || x === x0 + 9 || y === y0 + 11;
        put(img, x, y, edge ? P.lamp.housing : (y < y0 + 4 ? P.sos[0] : P.sos[1]));
      }
  }
  return img;
}

/** Fila de lámparas de sodio en el techo con su resplandor. */
export function lampsBand(width: number, height: number): BackdropImage {
  const img = image(width, height);
  const L = TUNNEL_BACKDROP.lamp;
  const cx = width / 2;
  const cy = 5;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const dx = (x - cx) / 26;
      const dy = (y - cy) / 14;
      const d = Math.hypot(dx, dy);
      if (Math.abs(x - cx) <= 12 && y >= 2 && y <= 7) put(img, x, y, y === 2 || y === 7 || Math.abs(x - cx) === 12 ? L.housing : y === 6 ? L.light : L.core);
      else if (y > 7 && d < 1 && bayer(x, y) > 0.35 + d * 0.65) put(img, x, y, d < 0.5 ? L.light : L.glow);
    }
  return img;
}

/** El carril de enfrente: baranda, banquina y el asfalto con la raya amarilla. */
export function laneBand(width: number, height: number): BackdropImage {
  const img = image(width, height);
  const P = TUNNEL_BACKDROP;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      let c: number;
      if (y < 2) c = P.rail[0];
      else if (y < 4) c = P.rail[1];
      else if (y < 12) c = x % 32 < 2 ? P.rail[2] : -1;
      else if (y < 14) c = P.rail[2];
      else {
        const shade = Math.min(2, Math.floor((y - 14) / ((height - 14) / 3)));
        c = P.road[shade] ?? 0;
        if (y === 22 && x % 32 < 16) c = 0xd8b040;
      }
      if (c >= 0) put(img, x, y, c);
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
