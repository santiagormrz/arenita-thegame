"""
Convierte la hoja de referencia de personajes (docs/referencias/personajes.webp, pixel art
ampliado ~3,48× y comprimido) en sprites del juego:

1. Encuentra la grilla de píxeles original (período y fase) y toma la mediana del centro de
   cada celda: vuelve a la resolución nativa (~295×576).
2. Separa cada cuadro (componentes conexas sobre el fondo claro) y les pone nombre en el
   orden de la hoja.
3. Reduce los colores a una paleta por personaje y alinea cada cuadro al piso de su fila.
4. Escribe src/art/sprites/data/referenceFrames.ts (paleta + índices en base64).

Uso (requiere Pillow, numpy y scipy):
    python3 scripts/reference/extract_characters.py
"""
import base64
import json
import os
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'docs', 'referencias', 'personajes.webp')
OUT = os.path.join(ROOT, 'src', 'art', 'sprites', 'data', 'referenceFrames.ts')

NAMES = {
    'arenita': ['idle0', 'idle1', 'sit0', 'sit1', 'run0', 'run1', 'run2', 'run3',
                'jumpCrouch', 'jumpUp', 'jumpFall', 'land', 'lookAround', 'sneak', 'charge0', 'charge1'],
    'alaska': ['idle0', 'idle1', 'idle2', 'idle3', 'run0', 'run1', 'run2', 'run3',
               'jumpTakeoff', 'jumpUp', 'jumpFall', 'land', 'bark', 'playBall', 'sitBark', 'surprised'],
    'santi': ['idle', 'run', 'jump', 'wave'],
}
HALO_LUMA = 110
COLORS = {'arenita': 48, 'alaska': 32, 'santi': 48}


def grid(sig, p0):
    best = None
    for p in np.arange(p0 - 0.03, p0 + 0.03, 0.001):
        z = (sig * np.exp(2j * np.pi * (np.arange(len(sig)) + 0.5) / p)).sum()
        if best is None or abs(z) > best[0]:
            best = (abs(z), p, np.angle(z))
    _, p, a = best
    return p, (a / (2 * np.pi)) * p % p


def native(img):
    gx = np.abs(np.diff(img, axis=1)).sum(2).sum(0)
    gy = np.abs(np.diff(img, axis=0)).sum(2).sum(1)
    px, ox = grid(gx, 3.476)
    py, oy = grid(gy, 3.476)
    nw, nh = int((img.shape[1] - ox) / px), int((img.shape[0] - oy) / py)
    out = np.zeros((nh, nw, 3), np.uint8)
    for j in range(nh):
        y0 = oy + j * py
        for i in range(nw):
            x0 = ox + i * px
            blk = img[int(round(y0 + 0.9)):int(round(y0 + py - 0.9)), int(round(x0 + 0.9)):int(round(x0 + px - 0.9))]
            out[j, i] = np.median(blk.reshape(-1, 3), axis=0)
    return out


def main():
    img = np.asarray(Image.open(SRC).convert('RGB')).astype(float)
    nat = native(img).astype(int)
    bg = np.median(nat[5:20, 250:290].reshape(-1, 3), axis=0)
    mask = np.abs(nat - bg).sum(2) > 40
    lab, _ = ndimage.label(mask)
    comps = []
    for i, sl in enumerate(ndimage.find_objects(lab)):
        if (lab[sl] == i + 1).sum() > 150:
            comps.append((sl, i + 1))
    # Lo blanco (pecho, medias) se parece al fondo: se recupera todo lo encerrado por el contorno.
    for sl, idx in comps:
        inside = ndimage.binary_fill_holes(lab[sl] == idx)
        region = lab[sl]
        region[inside & (region == 0)] = idx
    # El dibujo tiene contorno oscuro: los píxeles claros del borde son mezcla con el fondo (halo).
    lum = nat.mean(2)
    for _ in range(2):
        filled = lab > 0
        edge = filled & ~ndimage.binary_erosion(filled)
        lab[edge & (lum > HALO_LUMA)] = 0
    # Filas: por el borde de abajo (todos los cuadros de una fila comparten el piso).
    comps.sort(key=lambda c: (c[0][0].stop, c[0][1].start))
    rows = []
    for c in comps:
        if rows and abs(rows[-1][0][0][0].stop - c[0][0].stop) <= 3:
            rows[-1].append(c)
        else:
            rows.append([c])
    flat = [(c, max(cc[0][0].stop for cc in row)) for row in rows for c in sorted(row, key=lambda c: c[0][1].start)]
    order = ['arenita'] * 16 + ['alaska'] * 16 + ['santi'] * 4
    assert len(flat) == len(order), len(flat)

    result = {}
    for who in NAMES:
        items = [(f, base) for f, w in zip(flat, order) if w == who for f, base in [f]]
        crops = []
        for ((sl, idx), base) in items:
            m = lab[sl] == idx
            crops.append((nat[sl], m, sl, base))
        # Paleta del personaje.
        pix = np.concatenate([c[m] for c, m, _, _ in crops]).astype(np.uint8)
        pimg = Image.fromarray(pix.reshape(1, -1, 3))
        q = pimg.quantize(colors=COLORS[who], method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        pal = q.getpalette()[: COLORS[who] * 3]
        palette = [0] + [(pal[i] << 16) | (pal[i + 1] << 8) | pal[i + 2] for i in range(0, len(pal), 3)]
        frames = []
        for name, (c, m, sl, base) in zip(NAMES[who], crops):
            h, w = m.shape
            qi = np.asarray(Image.fromarray(c.astype(np.uint8)).quantize(palette=q, dither=Image.Dither.NONE)).astype(np.uint8) + 1
            qi[~m] = 0
            ys, xs = np.nonzero(m)
            # Ancla horizontal: centro de masa; vertical: piso de la fila (filas debajo del cuadro).
            cx = float(xs.mean())
            below = base - sl[0].stop
            # Cabeza (mirando a la derecha): la cara, arriba a la derecha, sin las orejas.
            right, top = xs.max(), ys.min()
            sel = (xs >= right - 14) & (ys >= top + 5) & (ys <= top + 16)
            head = [float(xs[sel].mean()), float(ys[sel].mean())]
            frames.append({
                'name': name, 'w': int(w), 'h': int(h),
                'cx': round(cx, 2), 'below': int(below),
                'head': [round(head[0], 2), round(head[1], 2)],
                'data': base64.b64encode(qi.tobytes()).decode('ascii'),
            })
        result[who] = {'palette': palette, 'frames': frames}

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w') as f:
        f.write('// Generado por scripts/reference/extract_characters.py a partir de docs/referencias/personajes.webp.\n')
        f.write('// No editar a mano: volvé a correr el script.\n\n')
        f.write('export interface ReferenceFrame {\n  name: string;\n  w: number;\n  h: number;\n')
        f.write('  /** Centro de masa (x) dentro del recorte. */\n  cx: number;\n')
        f.write('  /** Filas entre el borde de abajo del recorte y el piso de su fila. */\n  below: number;\n')
        f.write('  /** Centro aproximado de la cabeza dentro del recorte. */\n  head: readonly [number, number];\n')
        f.write('  /** Índices de paleta (0 = transparente), fila por fila, en base64. */\n  data: string;\n}\n\n')
        f.write('export interface ReferenceSheet {\n  palette: readonly number[];\n  frames: readonly ReferenceFrame[];\n}\n\n')
        for who, sheet in result.items():
            f.write(f'export const {who.upper()}_REFERENCE: ReferenceSheet = {json.dumps(sheet, indent=1)};\n\n')
    print('ok', {k: len(v['frames']) for k, v in result.items()})


if __name__ == '__main__':
    main()
