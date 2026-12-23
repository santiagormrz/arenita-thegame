import { compose, Raster } from '../pixel/Raster';
import { bandTone, lit, litTone, type Ramp } from '../pixel/shading';
import type { AnimationDef, SheetSpec, SpriteFrame } from '../spritesheet';

/**
 * Jefes: La Aspiradora (una aspiradora robot grande, con visor de ojos enojados
 * y cañón de arpones) arriba de una lancha. Mismo estilo que los personajes y los enemigos.
 * Cuadros de 96×48 con origen en el centro (48, 24). Todo mira a la izquierda; se espeja.
 * - `boat`: el casco; el centro del cuadro es el medio de la cubierta.
 * - `pilot*`: La Aspiradora, por su centro.
 * - `harpoon`: el arpón, por su centro (punta a la izquierda).
 */

const PALETTE: number[] = [0x000000];
function ramp(...colors: number[]): Ramp {
  const out: number[] = [];
  for (const col of colors) {
    out.push(PALETTE.length);
    PALETTE.push(col);
  }
  return out;
}
const c = (r: Ramp, i: number): number => r[Math.min(r.length - 1, Math.max(0, i))] ?? 0;

const OUTLINE = c(ramp(0x1e1418), 0);
const WHITE = c(ramp(0xffffff), 0);
const HULL = ramp(0xffffff, 0xeef0f4, 0xd0d4de, 0xa8aebe, 0x7c8296);
const NAVY = ramp(0x4a5a8a, 0x34406a, 0x242c4e, 0x181c36);
const RED = ramp(0xffa08a, 0xe8503f, 0xb3302f, 0x7c1f2a);
const METAL = ramp(0xf6f8fc, 0xd8dce6, 0xaeb3c2, 0x80859a, 0x585c6e);
const DARK = ramp(0x6a6e80, 0x4a4e5e, 0x33364a, 0x24263a);
const LILAC = ramp(0xf0dcff, 0xc8a6f0, 0x9c76d4, 0x7050a8, 0x4e3880);
const SCREEN = ramp(0x4a3a66, 0x2c2244, 0x1c162e);
const EYE = ramp(0xffe0a0, 0xff7a4a, 0xd83a30);
const GOLD = ramp(0xfff4b0, 0xffd84a, 0xd8a628, 0x9c741c);
const SMOKE = ramp(0xd8d8e4, 0xa8a8bc, 0x7c7c94);
const WOOD = ramp(0xe0a874, 0xb47c4e, 0x845634);
const MOWER_RED = ramp(0xffb08a, 0xf06a4a, 0xc8483a, 0x922e2e, 0x641e26);
const BAG = ramp(0xc4e486, 0x8cc05a, 0x5e9640, 0x3e6a32);
const TIRE = ramp(0x5a5a6a, 0x3c3c4a, 0x28283a);
const EARTH = ramp(0xc89068, 0xa06c48, 0x784c34);
const TRUCK_BOX = ramp(0xd8f8ec, 0xa8e8d2, 0x78c8ae, 0x4e9c86, 0x346e60);
const GLASS = ramp(0xd8f0ff, 0x8cc4e8, 0x5a88b8);
const INSIDE = ramp(0x2a2238, 0x1a1626);
const BUS_PAINT = ramp(0xfff2a8, 0xffd84a, 0xf0b030, 0xc8862a, 0x8c5a22);
const CONE = ramp(0xffd08a, 0xffa040, 0xd86a2a, 0x9c4a20);

const BOSS_PALETTE: readonly number[] = PALETTE;

export const BOSS_FRAME_W = 96;
export const BOSS_FRAME_H = 48;
const CX = 48;
const CY = 24;

const layer = () => new Raster(BOSS_FRAME_W, BOSS_FRAME_H);
const build = (...parts: Raster[]) =>
  compose(
    BOSS_FRAME_W,
    BOSS_FRAME_H,
    parts.map((p) => ({ layer: p, outline: true })),
    OUTLINE,
  );

// ---------------------------------------------------------------------------
// La lancha: proa a la izquierda, casco blanco con franja roja, fondo azul y motor atrás.

function boatFrame(): Raster {
  const deck = CY;
  const bottom = CY + 14;
  const motor = layer();
  motor.fill(CX + 34, deck - 7, CX + 42, deck + 9, () => true, lit(CX + 37, deck - 3, 5, 8, DARK));
  motor.fill(CX + 37, deck + 9, CX + 39, bottom + 3, () => true, (x) => c(METAL, x < CX + 38 ? 2 : 4));
  const hull = layer();
  hull.polygon(
    [
      [CX - 44, deck],
      [CX + 36, deck],
      [CX + 35, bottom],
      [CX - 28, bottom],
    ],
    (x, y) => {
      if (y < deck + 1.5) return c(HULL, 0);
      if (y >= deck + 9) return bandTone(y, deck + 9, bottom, NAVY);
      if (y >= deck + 5.5 && y < deck + 8.5) return y < deck + 6.5 ? c(RED, 1) : c(RED, 2);
      return litTone(x, y, CX - 20, deck + 1, 50, 8, HULL, 0.2);
    },
  );
  // Ojo de buey y baranda.
  const detail = layer();
  for (const px of [CX - 12, CX + 4, CX + 20]) {
    detail.ellipse(px, deck + 3.5, 1.6, 1.4, (_x, y) => (y < deck + 3.5 ? c(NAVY, 0) : c(NAVY, 2)));
  }
  const rail = layer();
  for (let x = CX - 36; x <= CX + 30; x += 11) rail.fill(x, deck - 5, x + 1, deck, () => true, (px) => c(METAL, px < x + 1 ? 1 : 3));
  rail.fill(CX - 36, deck - 6, CX + 31, deck - 5, () => true, (_x, y) => c(METAL, y < deck - 5 ? 0 : 2));
  const out = build(motor, rail, hull);
  return out.draw(detail);
}

// ---------------------------------------------------------------------------
// La Aspiradora: disco grande lila (más grande y más mala que las mini), visor con ojos
// naranjas enojados, cejas, cañón de arpones arriba apuntando adelante.

type PilotPose = 'idle' | 'aim' | 'hurt' | 'fly0' | 'fly1';

function pilotFrame(pose: PilotPose): Raster {
  const top = CY - 10;
  const bottom = CY + 12;
  const left = CX - 17;
  const right = CX + 17;
  const tilt = pose === 'hurt' ? 1 : 0;

  const prop = layer();
  if (pose === 'fly0' || pose === 'fly1') {
    prop.fill(CX - 1, top - 9, CX + 1, top - 2, () => true, (x) => c(METAL, x < CX ? 1 : 3));
    const w = pose === 'fly0' ? 14 : 5;
    prop.fill(CX - w, top - 11, CX + w, top - 9, () => true, (_x, y) => c(METAL, y < top - 10 ? 0 : 2));
  }

  const cannon = layer();
  if (pose !== 'fly0' && pose !== 'fly1') {
    const by = top - 1 + tilt;
    cannon.fill(left - 7, by - 2, CX + 2, by + 2, () => true, (_x, y) => bandTone(y, by - 2, by + 2, METAL));
    cannon.fill(CX - 2, by - 3, CX + 6, by + 4, () => true, lit(CX + 1, by - 1, 4, 4, DARK));
    if (pose === 'aim') cannon.fill(left - 9, by - 2, left - 7, by + 2, () => true, (_x, y) => c(y < by ? GOLD : EYE, y < by ? 0 : 1));
    // Punta del arpón cargado.
    else cannon.polygon([[left - 11, by], [left - 7, by - 2.5], [left - 7, by + 2.5]], (x) => c(METAL, x < left - 9 ? 0 : 2));
  }

  const body = layer();
  body.fill(left, top + 4, right, bottom, (x, y) => {
    const dx = x < left + 6 ? left + 6 - x : x > right - 6 ? x - (right - 6) : 0;
    const dy = y < top + 10 ? top + 10 - y : y > bottom - 4 ? y - (bottom - 4) : 0;
    return dx * dx + dy * dy <= 40;
  }, lit(CX - 5, top + 7, 17, 12, LILAC, 0.35));
  body.fill(left + 2, bottom - 3, right - 2, bottom, (x, y) => body.get(Math.floor(x), Math.floor(y)) !== 0, c(LILAC, 4));

  const lid = layer();
  lid.ellipse(CX + 2, top + 5 + tilt, 13, 4.2, lit(CX - 1, top + 3, 13, 4, METAL));
  lid.ellipse(CX + 5, top + 1.5 + tilt, 5, 2.8, lit(CX + 4, top + 0.5, 5, 2.8, METAL, 0.2));

  const bumper = layer();
  bumper.fill(left - 2, top + 8, left + 4, bottom - 3, (x, y) => (x - (left + 4)) ** 2 / 36 + (y - (top + bottom + 5) / 2) ** 2 / 49 <= 1, lit(left, top + 10, 5, 7, DARK));

  const visor = layer();
  const vy0 = top + 9;
  const vy1 = top + 16;
  visor.fill(left + 3, vy0, CX + 4, vy1, (x, y) => !((x < left + 4 || x > CX + 3) && (y < vy0 + 1 || y > vy1 - 1)), (_x, y) => bandTone(y, vy0, vy1, SCREEN));

  const face = layer();
  const eyeY = top + 13;
  for (const ex of [left + 8, left + 16]) {
    if (pose === 'hurt') {
      // Ojos en cruz.
      for (let d = -1.5; d <= 1.5; d += 0.5) {
        face.set(Math.round(ex + d), Math.round(eyeY + d), c(EYE, 1));
        face.set(Math.round(ex + d), Math.round(eyeY - d), c(EYE, 1));
      }
    } else {
      face.ellipse(ex, eyeY, 2, 1.8, (_x, y) => (y < eyeY ? c(EYE, 0) : c(EYE, 1)));
      // Ceja enojada: baja hacia el centro de la cara.
      const inner = ex < left + 12 ? 1 : -1;
      face.segment([ex - 2.5, eyeY - 3 - inner], [ex + 2.5, eyeY - 3 + inner], 0.5, c(EYE, 2));
    }
  }
  // Luces de estado y rejilla.
  face.set(right - 6, top + 11, pose === 'aim' ? c(RED, 1) : c(GOLD, 1));
  face.set(right - 4, top + 11, c(RED, 2));
  for (let x = right - 10; x <= right - 3; x += 2) face.set(x, bottom - 6, c(LILAC, 4));

  const extra = layer();
  if (pose === 'hurt') {
    for (const [sx, sy, r] of [
      [right - 2, top - 2, 2.6],
      [right + 3, top - 7, 2],
      [left + 4, top - 1, 1.8],
    ] as const)
      extra.ellipse(sx, sy, r, r, lit(sx - 0.5, sy - 0.5, r, r, SMOKE));
  }
  return build(prop, cannon, body, lid, bumper, visor, extra).draw(face);
}

// ---------------------------------------------------------------------------
// Arpón: punta de metal a la izquierda, palo de madera, aletas rojas atrás.

function harpoonFrame(): Raster {
  const tip = layer();
  tip.polygon(
    [
      [CX - 12, CY],
      [CX - 6, CY - 3.5],
      [CX - 6, CY + 3.5],
    ],
    (x, y) => c(METAL, y < CY ? (x < CX - 9 ? 0 : 1) : 3),
  );
  const shaft = layer();
  shaft.fill(CX - 6, CY - 1, CX + 10, CY + 1, () => true, (_x, y) => c(WOOD, y < CY - 0.5 ? 0 : y < CY + 0.5 ? 1 : 2));
  const fins = layer();
  fins.polygon(
    [
      [CX + 6, CY - 1],
      [CX + 12, CY - 4],
      [CX + 12, CY + 4],
      [CX + 6, CY + 1],
    ],
    (_x, y) => c(RED, y < CY ? 1 : 2),
  );
  const out = build(fins, shaft, tip);
  out.set(CX - 10, CY - 1, WHITE);
  return out;
}

// ---------------------------------------------------------------------------
// La cortadora de pasto gigante (Barrancas): carcasa roja con las cuchillas adelante, ruedas,
// bolsa de pasto verde atrás y el manubrio. La base (ruedas) queda en CY + 20.

export const MOWER_BASE = 20;

function mowerFrame(i: number): Raster {
  const base = CY + MOWER_BASE;
  const handle = layer();
  handle.segment([CX + 18, base - 22], [CX + 38, base - 40], 1.6, (x) => c(DARK, x < CX + 28 ? 0 : 1));
  handle.fill(CX + 34, base - 43, CX + 44, base - 40, () => true, (_x, y) => c(DARK, y < base - 41 ? 0 : 2));
  const bag = layer();
  bag.fill(CX + 12, base - 24, CX + 34, base - 4, (x, y) => (x - (CX + 23)) ** 2 / 130 + (y - (base - 14)) ** 2 / 120 <= 1, lit(CX + 20, base - 18, 11, 10, BAG));
  const seams = layer();
  for (const sx of [CX + 18, CX + 25]) seams.fill(sx, base - 22, sx, base - 6, (x, y) => bag.get(Math.floor(x), Math.floor(y)) !== 0, c(BAG, 3));
  const deck = layer();
  deck.polygon(
    [
      [CX - 34, base - 6],
      [CX - 30, base - 18],
      [CX - 16, base - 27],
      [CX + 8, base - 28],
      [CX + 18, base - 20],
      [CX + 18, base - 6],
    ],
    (x, y) => (y > base - 9 ? c(MOWER_RED, 3) : litTone(x, y, CX - 12, base - 22, 30, 14, MOWER_RED, 0.1)),
  );
  const stripe = layer();
  stripe.fill(CX - 31, base - 13, CX + 17, base - 11, (x, y) => deck.get(Math.floor(x), Math.floor(y)) !== 0, (_x, y) => (y < base - 12 ? c(GOLD, 1) : c(GOLD, 2)));
  // Cuchillas girando abajo adelante (asoman por debajo de la carcasa).
  const blade = layer();
  blade.ellipse(CX - 26, base - 4, 9, 2.6, (x) => {
    const k = Math.floor((x + i * 3) / 3) % 2;
    return k === 0 ? c(METAL, 0) : c(METAL, 2);
  });
  const wheels = layer();
  for (const [wx, rad] of [
    [CX - 16, 7],
    [CX + 12, 6],
  ] as const) {
    wheels.ellipse(wx, base - rad, rad, rad, lit(wx, base - rad, rad, rad, TIRE));
    wheels.ellipse(wx, base - rad, rad * 0.45, rad * 0.45, lit(wx, base - rad, rad * 0.45, rad * 0.45, METAL));
    const a = (i * Math.PI) / 3;
    wheels.set(Math.round(wx + Math.cos(a) * rad * 0.7), Math.round(base - rad + Math.sin(a) * rad * 0.7), c(TIRE, 0));
  }
  const pipe = layer();
  pipe.fill(CX + 2, base - 34, CX + 5, base - 27, () => true, (x) => c(METAL, x < CX + 3 ? 1 : 3));
  pipe.fill(CX + 1, base - 35, CX + 6, base - 34, () => true, c(DARK, 1));
  return build(handle, bag, pipe, deck, wheels, blade).draw(seams).draw(stripe);
}

/** Terrón de pasto con tierra que escupe la cortadora. */
function clumpFrame(): Raster {
  const dirt = layer();
  dirt.ellipse(CX, CY + 1, 5, 4.5, lit(CX - 1, CY, 5, 4.5, EARTH));
  const grass = layer();
  for (const [dx, h] of [
    [-3, 4],
    [-1, 6],
    [1, 5],
    [3, 4],
  ] as const)
    grass.fill(CX + dx, CY - 3 - h, CX + dx, CY - 2, () => true, (_x, y) => c(BAG, y < CY - 2 - h / 2 ? 0 : 2));
  return build(grass, dirt);
}

// ---------------------------------------------------------------------------
// El camión robot (Túnel): furgón menta con la puerta atrás (a la izquierda), cabina con
// parabrisas, ojos LED y paragolpes. Va del x 8 al 95 del cuadro; las ruedas tocan la última
// fila (CY + 23). `open`: la puerta abierta hacia afuera y el interior oscuro.

export const TRUCK_LEFT = 8;
export const TRUCK_BASE = 23;

function truckFrame(spin: number, open: boolean): Raster {
  const base = CY + TRUCK_BASE;
  const L = TRUCK_LEFT;
  const box = layer();
  box.fill(L, base - 46, L + 62, base - 9, () => true, (x, y) => {
    if (y < base - 44) return c(TRUCK_BOX, 0);
    if (y > base - 12) return c(TRUCK_BOX, 3);
    return litTone(x, y, L + 18, base - 38, 40, 30, TRUCK_BOX, 0.15);
  });
  const cab = layer();
  cab.polygon(
    [
      [L + 64, base - 9],
      [L + 64, base - 34],
      [L + 76, base - 34],
      [L + 86, base - 22],
      [L + 87, base - 9],
    ],
    (x, y) => (y > base - 12 ? c(LILAC, 3) : litTone(x, y, L + 70, base - 30, 20, 20, LILAC, 0.1)),
  );
  const chassis = layer();
  chassis.fill(L - 1, base - 9, L + 88, base - 6, () => true, (_x, y) => c(DARK, y < base - 8 ? 0 : 2));
  const wheels = layer();
  for (const wx of [L + 14, L + 30, L + 74]) {
    wheels.ellipse(wx, base - 6, 6, 6, lit(wx, base - 6, 6, 6, TIRE));
    wheels.ellipse(wx, base - 6, 2.6, 2.6, lit(wx, base - 6, 2.6, 2.6, METAL));
    const a = (spin * Math.PI) / 2;
    wheels.set(Math.round(wx + Math.cos(a) * 4), Math.round(base - 6 + Math.sin(a) * 4), c(TIRE, 0));
    wheels.set(Math.round(wx - Math.cos(a) * 4), Math.round(base - 6 - Math.sin(a) * 4), c(TIRE, 0));
  }
  const detail = layer();
  // Parabrisas con un ojo LED enojado y faro.
  detail.polygon(
    [
      [L + 67, base - 31],
      [L + 75, base - 31],
      [L + 82, base - 23],
      [L + 67, base - 23],
    ],
    (_x, y) => (y < base - 29 ? c(GLASS, 0) : c(GLASS, 1)),
  );
  detail.ellipse(L + 75, base - 26, 2, 1.6, (_x, y) => (y < base - 26 ? c(EYE, 0) : c(EYE, 1)));
  detail.fill(L + 85, base - 17, L + 87, base - 14, () => true, c(GOLD, 0));
  // Franja y el logo: una aspiradora con rayitas.
  detail.fill(L + 2, base - 22, L + 60, base - 20, () => true, (_x, y) => (y < base - 21 ? c(LILAC, 1) : c(LILAC, 2)));
  detail.ellipse(L + 38, base - 33, 6, 4, lit(L + 36, base - 35, 6, 4, LILAC));
  detail.ellipse(L + 38, base - 33, 3, 1.4, c(EYE, 1));
  // Luz de freno (apagada; el dibujo la prende).
  detail.fill(L + 1, base - 16, L + 2, base - 12, () => true, c(RED, 3));
  const door = layer();
  if (open) {
    // El hueco oscuro de la puerta y la hoja abierta hacia afuera.
    detail.fill(L + 2, base - 42, L + 16, base - 12, () => true, (_x, y) => (y < base - 40 ? c(INSIDE, 0) : c(INSIDE, 1)));
    door.fill(L - 8, base - 42, L - 1, base - 12, () => true, (x, y) => (x < L - 6 ? c(TRUCK_BOX, 3) : litTone(x, y, L - 5, base - 36, 4, 16, TRUCK_BOX, 0.2)));
  } else {
    detail.fill(L + 16, base - 42, L + 16, base - 12, () => true, c(TRUCK_BOX, 4));
    detail.fill(L + 13, base - 28, L + 14, base - 26, () => true, c(METAL, 1));
  }
  return build(door, box, cab, chassis, wheels).draw(detail);
}

// ---------------------------------------------------------------------------
// El colectivo blindado (Centro): mira a la derecha (el dibujo lo da vuelta). Va del x 4 al 91;
// las ruedas tocan la última fila. Chapas remachadas, ventanillas con rejas, paragolpes con
// púas, la escotilla en el techo atrás (de ahí asoma La Aspiradora) y el cartel de recorrido.

export const BUS_LEFT = 4;
export const BUS_BASE = 23;

function busFrame(spin: number): Raster {
  const base = CY + BUS_BASE;
  const L = BUS_LEFT;
  const R = L + 87;
  const body = layer();
  body.polygon(
    [
      [L, base - 8],
      [L, base - 40],
      [L + 3, base - 44],
      [R - 6, base - 44],
      [R, base - 38],
      [R, base - 8],
    ],
    (x, y) => {
      if (y < base - 42) return c(BUS_PAINT, 0);
      if (y > base - 12) return c(BUS_PAINT, 3);
      return litTone(x, y, L + 30, base - 36, 60, 30, BUS_PAINT, 0.12);
    },
  );
  const chassis = layer();
  chassis.fill(L - 1, base - 9, R + 2, base - 6, () => true, (_x, y) => c(DARK, y < base - 8 ? 0 : 2));
  const wheels = layer();
  for (const wx of [L + 16, L + 70]) {
    wheels.ellipse(wx, base - 6, 6.5, 6.5, lit(wx, base - 6, 6.5, 6.5, TIRE));
    wheels.ellipse(wx, base - 6, 3, 3, lit(wx, base - 6, 3, 3, METAL));
    const a = (spin * Math.PI) / 2;
    wheels.set(Math.round(wx + Math.cos(a) * 4.5), Math.round(base - 6 + Math.sin(a) * 4.5), c(TIRE, 0));
    wheels.set(Math.round(wx - Math.cos(a) * 4.5), Math.round(base - 6 - Math.sin(a) * 4.5), c(TIRE, 0));
  }
  const hatch = layer();
  hatch.fill(L + 10, base - 47, L + 28, base - 44, () => true, (_x, y) => c(METAL, y === base - 47 ? 1 : 3));
  const detail = layer();
  // Ventanillas con rejas.
  for (let k = 0; k < 4; k++) {
    const wx = L + 6 + k * 15;
    detail.fill(wx, base - 37, wx + 11, base - 26, () => true, (_x, y) => (y < base - 34 ? c(GLASS, 0) : c(GLASS, 2)));
    for (let bx = wx + 3; bx < wx + 11; bx += 4) detail.fill(bx, base - 37, bx, base - 26, () => true, c(DARK, 1));
  }
  // Parabrisas con el ojo LED enojado y el cartel de recorrido arriba.
  detail.polygon(
    [
      [R - 14, base - 37],
      [R - 6, base - 37],
      [R - 2, base - 32],
      [R - 2, base - 25],
      [R - 14, base - 25],
    ],
    (_x, y) => (y < base - 33 ? c(GLASS, 0) : c(GLASS, 1)),
  );
  detail.ellipse(R - 7, base - 30, 2.2, 1.6, (_x, y) => (y < base - 30 ? c(EYE, 0) : c(EYE, 1)));
  detail.fill(R - 15, base - 42, R - 4, base - 39, () => true, c(SCREEN, 1));
  for (let k = 0; k < 4; k++) detail.set(R - 13 + k * 3, base - 41, c(GOLD, 1));
  // Chapas de blindaje remachadas abajo y la franja.
  detail.fill(L + 1, base - 22, R - 1, base - 21, () => true, c(RED, 2));
  for (let x = L + 4; x < R - 2; x += 8) {
    detail.set(x, base - 18, c(METAL, 1));
    detail.set(x, base - 12, c(METAL, 1));
  }
  for (let x = L + 12; x < R - 2; x += 22) detail.fill(x, base - 20, x, base - 10, () => true, c(BUS_PAINT, 4));
  // Puerta de adelante.
  detail.fill(R - 26, base - 24, R - 18, base - 10, () => true, (x) => c(DARK, x === R - 22 ? 3 : 1));
  // Paragolpes con púas, faro y luz de atrás.
  detail.fill(R - 1, base - 13, R + 2, base - 9, () => true, c(METAL, 2));
  for (const py of [base - 13, base - 10]) detail.set(R + 3, py, c(METAL, 0));
  detail.fill(R - 2, base - 19, R - 1, base - 16, () => true, c(GOLD, 0));
  detail.fill(L, base - 19, L + 1, base - 15, () => true, c(RED, 3));
  return build(hatch, body, chassis, wheels).draw(detail);
}

/** Cono de tránsito (lo tira La Aspiradora; el dibujo lo gira). */
function coneFrame(): Raster {
  const cone = layer();
  cone.polygon(
    [
      [CX - 1, CY - 6],
      [CX + 1, CY - 6],
      [CX + 5, CY + 5],
      [CX - 5, CY + 5],
    ],
    (x) => c(CONE, x < CX ? 0 : 2),
  );
  cone.fill(CX - 6, CY + 5, CX + 6, CY + 6, () => true, c(CONE, 3));
  const band = layer();
  band.fill(CX - 3, CY - 1, CX + 3, CY + 1, () => true, c(HULL, 0));
  return build(cone).draw(band);
}

/** Cubierta que tira el camión (la gira el dibujo). */
function tireFrame(): Raster {
  const t = layer();
  t.ellipse(CX, CY, 7, 7, lit(CX, CY, 7, 7, TIRE));
  const hub = layer();
  hub.ellipse(CX, CY, 3, 3, lit(CX - 1, CY - 1, 3, 3, METAL));
  hub.set(CX + 5, CY, c(TIRE, 0));
  hub.set(CX - 5, CY, c(TIRE, 0));
  return build(t).draw(hub);
}

// ---------------------------------------------------------------------------

function buildFrames(): SpriteFrame[] {
  return [
    { name: 'boat', raster: boatFrame() },
    { name: 'pilot', raster: pilotFrame('idle') },
    { name: 'pilotAim', raster: pilotFrame('aim') },
    { name: 'pilotHurt', raster: pilotFrame('hurt') },
    { name: 'pilotFly0', raster: pilotFrame('fly0') },
    { name: 'pilotFly1', raster: pilotFrame('fly1') },
    { name: 'harpoon', raster: harpoonFrame() },
    { name: 'mower0', raster: mowerFrame(0) },
    { name: 'mower1', raster: mowerFrame(1) },
    { name: 'mower2', raster: mowerFrame(2) },
    { name: 'clump', raster: clumpFrame() },
    ...[0, 1].flatMap((i) => [
      { name: `truck${i}`, raster: truckFrame(i, false) },
      { name: `truckOpen${i}`, raster: truckFrame(i, true) },
    ]),
    { name: 'tire', raster: tireFrame() },
    { name: 'bus0', raster: busFrame(0) },
    { name: 'bus1', raster: busFrame(1) },
    { name: 'cone', raster: coneFrame() },
  ];
}

const loop = (frames: string[], each: number): AnimationDef => ({ frames, timing: { kind: 'fixed', frames: each }, loop: true });

let cached: SheetSpec | null = null;

export function bossSheet(): SheetSpec {
  cached ??= {
    key: 'boss',
    frameWidth: BOSS_FRAME_W,
    frameHeight: BOSS_FRAME_H,
    originX: CX,
    originY: CY,
    palette: BOSS_PALETTE,
    frames: buildFrames(),
    animations: {
      boat: loop(['boat'], 60),
      pilot: loop(['pilot', 'pilotAim', 'pilotHurt'], 40),
      fly: loop(['pilotFly0', 'pilotFly1'], 3),
      harpoon: loop(['harpoon'], 60),
      mower: loop(['mower0', 'mower1', 'mower2'], 2),
      clump: loop(['clump'], 60),
      tire: loop(['tire'], 60),
    },
  };
  return cached;
}
