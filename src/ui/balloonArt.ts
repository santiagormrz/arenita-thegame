/**
 * Texturas de la etapa especial dibujadas píxel a píxel: el globo (tela a gajos y canasta),
 * nubes, nubes de tormenta y los ovillos de lana (uno por color).
 */
import type Phaser from 'phaser';

export const YARN_COLORS = [0xe8503f, 0xf09a3a, 0xf2d04a, 0x5ab05a, 0x4a8ad8, 0x9a5ac8, 0xf08ab8] as const;
const INK = 0x2b1d2e;

export const BALLOON_ART = {
  key: 'balloon',
  width: 74,
  height: 106,
  /** Centro de la tela dentro de la textura. */
  cx: 37,
  cy: 35,
  /** Boca de la tela, borde de arriba y de abajo de la canasta (respecto del centro) y su ancho. */
  mouth: 36,
  basketTop: 46,
  basketBottom: 68,
  basketHalf: 26,
} as const;

type Plot = (x: number, y: number, color: number) => void;

function canvas(scene: Phaser.Scene, key: string, w: number, h: number, draw: (plot: Plot) => void): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  const img = tex.context.createImageData(w, h);
  draw((x, y, c) => {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi < 0 || yi < 0 || xi >= w || yi >= h) return;
    const i = (yi * w + xi) * 4;
    img.data[i] = (c >> 16) & 255;
    img.data[i + 1] = (c >> 8) & 255;
    img.data[i + 2] = c & 255;
    img.data[i + 3] = 255;
  });
  tex.context.putImageData(img, 0, 0);
  tex.refresh();
}

const shade = (c: number, k: number): number => {
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return (f((c >> 16) & 255) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255);
};

/** Contorno: pinta de tinta los píxeles vacíos que tocan uno lleno. */
function outlined(w: number, h: number, inside: (x: number, y: number) => number | null, plot: Plot): void {
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? null : inside(x, y));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = at(x, y);
      if (c !== null) plot(x, y, c);
      else if (at(x - 1, y) !== null || at(x + 1, y) !== null || at(x, y - 1) !== null || at(x, y + 1) !== null) plot(x, y, INK);
    }
}

function balloonTexture(scene: Phaser.Scene): void {
  const A = BALLOON_ART;
  const gores = [0xe8603c, 0xfff0d0, 0x3aa0a8, 0xfff0d0];
  const r = 33;
  canvas(scene, A.key, A.width, A.height, (plot) => {
    outlined(
      A.width,
      A.height,
      (x, y) => {
        const dx = x - A.cx;
        const dy = y - A.cy;
        // Tela: un círculo que se afina hacia abajo hasta la boca.
        let half = 0;
        if (dy <= 4) half = Math.sqrt(Math.max(0, r * r - dy * dy));
        else if (dy <= A.mouth - 3) half = Math.sqrt(r * r - 16) * (1 - ((dy - 4) / (A.mouth - 7)) * 0.76);
        if (half > 0 && Math.abs(dx) <= half) {
          const u = dx / half; // -1 a 1
          const gore = Math.floor((u + 1) * 3.99) % gores.length;
          const base = gores[gore] ?? 0xffffff;
          const light = dx < -half * 0.45 && dy < -4 ? 1.12 : dx > half * 0.5 ? 0.78 : 1;
          return shade(base, light);
        }
        // Boca de la tela.
        if (dy > A.mouth - 3 && dy <= A.mouth && Math.abs(dx) <= 7) return 0x8a5a3a;
        // Sogas hasta la canasta.
        const ropeT = (dy - A.mouth) / (A.basketTop - A.mouth);
        if (ropeT >= 0 && ropeT <= 1) {
          const rx = 7 + ropeT * (A.basketHalf - 8);
          if (Math.abs(Math.abs(dx) - rx) < 0.6) return 0x6a4a34;
        }
        // Canasta de mimbre.
        if (dy >= A.basketTop && dy <= A.basketBottom && Math.abs(dx) <= A.basketHalf - (dy > A.basketBottom - 2 ? 1 : 0)) {
          if (dy <= A.basketTop + 1) return 0x9a6a44;
          const weave = (x + (Math.floor(dy / 3) % 2) * 2) % 4 < 2;
          return weave ? 0xc8924e : 0xa87436;
        }
        return null;
      },
      plot,
    );
  });
}

function cloudTexture(scene: Phaser.Scene, key: string, w: number, h: number, light: number, dark: number, outline: boolean): void {
  const puffs = [
    [0.22, 0.62, 0.22],
    [0.42, 0.42, 0.3],
    [0.64, 0.5, 0.26],
    [0.82, 0.66, 0.18],
  ];
  canvas(scene, key, w, h, (plot) => {
    const inside = (x: number, y: number): number | null => {
      if (y > h * 0.86) return null;
      for (const [px = 0, py = 0, pr = 0] of puffs) {
        const dx = x - px * w;
        const dy = y - py * h;
        const rr = pr * w;
        if (dx * dx + dy * dy <= rr * rr) return y > h * 0.62 ? dark : light;
      }
      return null;
    };
    if (outline) outlined(w, h, inside, plot);
    else
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const c = inside(x, y);
          if (c !== null) plot(x, y, c);
        }
  });
}

function yarnTexture(scene: Phaser.Scene, i: number): void {
  const color = YARN_COLORS[i] ?? 0xffffff;
  const s = 17;
  const c = 8;
  canvas(scene, `yarn${i}`, s + 4, s, (plot) => {
    outlined(
      s + 4,
      s,
      (x, y) => {
        const dx = x - c;
        const dy = y - c;
        if (dx * dx + dy * dy <= 6.5 * 6.5) {
          // Vueltas de lana: bandas inclinadas más oscuras.
          const band = Math.floor((dx * 0.8 + dy * 1.1 + 20) / 2.6) % 2 === 0;
          const light = dx < -2 && dy < -2 ? 1.18 : dx > 3 || dy > 3 ? 0.78 : 1;
          return shade(color, (band ? 0.86 : 1) * light);
        }
        // La hebra suelta.
        if (y === c + 5 && x > c + 4 && x < s + 3) return shade(color, 0.86);
        return null;
      },
      plot,
    );
  });
}

/** Crea (una vez) todas las texturas de la etapa especial y los ovillos. */
export function ensureBalloonArt(scene: Phaser.Scene): void {
  balloonTexture(scene);
  cloudTexture(scene, 'sky-cloud', 64, 26, 0xfff4ec, 0xf4d2cc, false);
  cloudTexture(scene, 'storm-cloud', 56, 28, 0x6a6a84, 0x4a4a62, true);
  for (let i = 0; i < YARN_COLORS.length; i++) yarnTexture(scene, i);
}
