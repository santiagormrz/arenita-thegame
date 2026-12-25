import type { CollisionMap } from '../physics/collision/types';
import type { PlayerBody, StepEvents } from '../physics/player/PlayerBody';
import { waterSurfaceAt, type WaterZone } from '../physics/player/water';
import { Booster } from './Booster';
import { Bridge } from './Bridge';
import { BubbleVent } from './BubbleVent';
import { Camalote } from './Camalote';
import { Bowl } from './Bowl';
import { CarLane } from './CarLane';
import { Leak } from './Leak';
import { Awning } from './Awning';
import { Cart } from './Cart';
import { Zipline } from './Zipline';
import { Swing } from './Swing';
import { Seesaw } from './Seesaw';
import { Sandpit } from './Sandpit';
import { Hose } from './Hose';
import { FenceDog } from './FenceDog';
import { Crosswalk } from './Crosswalk';
import { LooseTile } from './LooseTile';
import { Tube } from './Tube';
import type { LooseCroqueta} from './croquetas';
import { Croqueta, scatterCroquetas } from './croquetas';
import { touchBox, type Box } from './geometry';
import { LaunchRamp } from './LaunchRamp';
import { Monitor } from './Monitor';
import { OBJ } from './objectConstants';
import { MovingPlatform } from './MovingPlatform';
import { Slipper } from './Slipper';
import { ObjectCollisionMap, type Solid } from './ObjectCollisionMap';
import type { MonitorKind, ObjectSpec } from './specs';
import { Spikes } from './Spikes';
import { Spring } from './Spring';

/** Lo que pasó con los objetos en un paso (para el juego, el sonido y el dibujo). */
export type ObjectEvent =
  | { type: 'croqueta'; x: number; y: number }
  | { type: 'monitor'; kind: MonitorKind; x: number; y: number }
  | { type: 'spring' }
  | { type: 'booster' }
  | { type: 'ramp' }
  | { type: 'bowl'; bowl: Bowl }
  | { type: 'spikes'; x: number }
  /** Un tablón de puente empezó a caer. */
  | { type: 'plank'; x: number; y: number }
  /** Entró a un tubo. */
  | { type: 'tube' }
  /** Un auto la atropelló (lastima desde x). */
  | { type: 'car'; x: number }
  /** Bocina de un auto que viene, o chorro de una filtración (en x, y). */
  | { type: 'horn'; x: number; y: number }
  | { type: 'gush'; x: number; y: number }
  /** Una baldosa floja salpicó; un toldo hizo rebotar. */
  | { type: 'tile'; x: number; y: number }
  | { type: 'awning' }
  | { type: 'zipline'; x: number; y: number }
  /** Se subió a una hamaca, rebotó en un subibaja, entró al arenero, chorro de manguera, ladrido. */
  | { type: 'swing' }
  | { type: 'seesaw' }
  | { type: 'sand'; x: number; y: number }
  | { type: 'spray'; x: number; y: number }
  | { type: 'dog'; x: number; y: number }
  | { type: 'slipper'; x: number; y: number };

/** Dónde estaba el personaje antes de su paso físico. */
export interface PrevState {
  x: number;
  y: number;
  grounded: boolean;
}

export function prevState(p: PlayerBody): PrevState {
  return { x: p.x, y: p.y, grounded: p.grounded };
}

/** Todos los objetos de un nivel y su interacción con Arenita y Alaska. Lógica pura. */
export class ObjectWorld {
  croquetas: Croqueta[] = [];
  loose: LooseCroqueta[] = [];
  monitors: Monitor[] = [];
  springs: Spring[] = [];
  boosters: Booster[] = [];
  ramps: LaunchRamp[] = [];
  platforms: MovingPlatform[] = [];
  spikes: Spikes[] = [];
  camalotes: Camalote[] = [];
  vents: BubbleVent[] = [];
  bridges: Bridge[] = [];
  tubes: Tube[] = [];
  cars: CarLane[] = [];
  leaks: Leak[] = [];
  tiles: LooseTile[] = [];
  crosswalks: Crosswalk[] = [];
  awnings: Awning[] = [];
  carts: Cart[] = [];
  ziplines: Zipline[] = [];
  swings: Swing[] = [];
  seesaws: Seesaw[] = [];
  sandpits: Sandpit[] = [];
  hoses: Hose[] = [];
  dogs: FenceDog[] = [];
  slippers: Slipper[] = [];
  readonly bowls: Bowl[] = [];
  /** El último tazón activado (punto de reaparición). */
  checkpoint: Bowl | null = null;
  readonly map: ObjectCollisionMap;
  private solids: Solid[] = [];

  constructor(
    base: CollisionMap,
    private readonly specs: readonly ObjectSpec[],
    private readonly water: readonly WaterZone[] = [],
  ) {
    this.map = new ObjectCollisionMap(base, () => this.solids);
    for (const s of specs) if (s.type === 'bowl') this.bowls.push(new Bowl(s.x, s.y));
    this.reset();
  }

  /** Vuelve a poner croquetas, monitores y demás como al principio. Los tazones quedan como están. */
  reset(): void {
    this.croquetas = [];
    this.loose = [];
    this.monitors = [];
    this.springs = [];
    this.boosters = [];
    this.ramps = [];
    this.platforms = [];
    this.slippers = [];
    this.spikes = [];
    this.camalotes = [];
    this.vents = [];
    this.bridges = [];
    this.tubes = [];
    this.cars = [];
    this.leaks = [];
    this.tiles = [];
    this.crosswalks = [];
    this.awnings = [];
    this.carts = [];
    this.ziplines = [];
    this.swings = [];
    this.seesaws = [];
    this.sandpits = [];
    this.hoses = [];
    this.dogs = [];
    for (const s of this.specs) {
      switch (s.type) {
        case 'croqueta':
          this.croquetas.push(new Croqueta(s.x, s.y));
          break;
        case 'monitor':
          this.monitors.push(new Monitor(s.x, s.y, s.kind));
          break;
        case 'spring':
          this.springs.push(new Spring(s.x, s.y, s.dir, s.strength));
          break;
        case 'booster':
          this.boosters.push(new Booster(s.x, s.y, s.dir));
          break;
        case 'ramp':
          this.ramps.push(new LaunchRamp(s.x, s.y, s.width, s.height, s.dir));
          break;
        case 'platform':
          this.platforms.push(new MovingPlatform(s.x, s.y, s.width, s.axis, s.amplitude, s.period));
          break;
        case 'spikes':
          this.spikes.push(new Spikes(s.x, s.y, s.width));
          break;
        case 'bowl':
          break;
        case 'camalote':
          this.camalotes.push(new Camalote(s.x, s.y, s.width));
          break;
        case 'bridge':
          this.bridges.push(new Bridge(s.x, s.y, s.width));
          break;
        case 'tube':
          this.tubes.push(new Tube(s.x, s.y, s.width, s.height, s.dir));
          break;
        case 'cars':
          this.cars.push(new CarLane(s.x, s.x + s.width, s.y, s.dir, s.offset));
          break;
        case 'leak':
          this.leaks.push(new Leak(s.x, s.y, s.floor, s.offset));
          break;
        case 'tile':
          this.tiles.push(new LooseTile(s.x, s.y));
          break;
        case 'crosswalk':
          this.crosswalks.push(new Crosswalk(s.x, s.x + s.width, s.y, s.dir, s.offset));
          break;
        case 'awning':
          this.awnings.push(new Awning(s.x, s.y, s.width));
          break;
        case 'cart':
          this.carts.push(new Cart(s.x + OBJ.cart.halfWidth, s.x + Math.max(s.width, 2 * OBJ.cart.halfWidth) - OBJ.cart.halfWidth, s.y));
          break;
        case 'zipline':
          this.ziplines.push(new Zipline(s.x, s.y, s.x1, s.y1));
          break;
        case 'swing':
          this.swings.push(new Swing(s.x, s.y));
          break;
        case 'seesaw':
          this.seesaws.push(new Seesaw(s.x, s.y, s.down));
          break;
        case 'sandpit':
          this.sandpits.push(new Sandpit(s.x, s.x + s.width, s.y));
          break;
        case 'hose':
          this.hoses.push(new Hose(s.x, s.y, s.height, s.offset));
          break;
        case 'dog':
          this.dogs.push(new FenceDog(s.x, s.x + s.width, s.y));
          break;
        case 'slipper':
          this.slippers.push(new Slipper(s.x, s.x + s.width, s.y, s.dir, s.offset));
          break;
        case 'bubbles':
          this.vents.push(new BubbleVent(s.x, s.y, waterSurfaceAt(this.water, s.x) ?? s.y - 64));
          break;
      }
    }
    this.solids = [...this.monitors, ...this.springs, ...this.ramps, ...this.platforms, ...this.slippers, ...this.camalotes, ...this.awnings, ...this.carts, ...this.spikes, ...this.bridges.flatMap((b) => b.planks)];
  }

  /** Antes de los pasos físicos: mueve las plataformas y arrastra a quien esté encima. */
  stepPlatforms(riders: readonly PlayerBody[]): ObjectEvent[] {
    const out: ObjectEvent[] = [];
    for (const p of this.platforms) p.step(riders);
    for (const s of this.slippers) {
      s.step(riders);
      if (s.landed) out.push({ type: 'slipper', x: s.x + OBJ.slipper.length / 2, y: s.floor });
    }
    for (const c of this.camalotes) c.step(riders);
    for (const c of this.carts) c.step(riders);
    for (const z of this.ziplines) z.step();
    for (const s of this.swings) s.step();
    for (const b of this.bridges) if (b.step(riders) > 0) out.push({ type: 'plank', x: b.x + b.width / 2, y: b.y });
    return out;
  }

  /** Prepara el mapa para el paso físico de Arenita. */
  focusLeader(p: PlayerBody): void {
    this.map.focus(p.x, p.y, { attacking: p.rolling || p.jumping, companion: false });
  }

  /** Prepara el mapa para el paso físico de Alaska. */
  focusCompanion(p: PlayerBody): void {
    this.map.focus(p.x, p.y, { attacking: false, companion: true });
  }

  /** Después del paso físico de Arenita: junta, rompe, rebota y activa. */
  interactLeader(p: PlayerBody, prev: PrevState, ev: StepEvents): ObjectEvent[] {
    const out: ObjectEvent[] = [];
    if (p.dead) return out;
    const touch = touchBox(p);
    this.collect(touch, out);
    for (const m of this.monitors) if (m.tryBreak(p, touch)) out.push({ type: 'monitor', kind: m.kind, x: m.x, y: m.floorY });
    this.interactMovers(p, prev, ev, out);
    for (const z of this.ziplines) if (z.interact(p)) out.push({ type: 'zipline', x: z.handleX, y: z.handleY });
    for (const s of this.swings) if (s.interact(p)) out.push({ type: 'swing' });
    for (const d of this.dogs) if (d.track(p) === 'bark') out.push({ type: 'dog', x: d.x, y: d.floor });
    for (const s of this.spikes) if (s.hurts(p)) out.push({ type: 'spikes', x: p.x + p.facing });
    for (const c of this.cars) if (c.hurts(touch)) out.push({ type: 'car', x: c.carX });
    for (const c of this.crosswalks) {
      const x = c.hurts(touch);
      if (x !== null) out.push({ type: 'car', x });
    }
    for (const b of this.bowls) {
      if (b.check(prev.x, prev.y, p)) {
        this.checkpoint = b;
        out.push({ type: 'bowl', bowl: b });
      }
    }
    return out;
  }

  /** Después del paso físico de Alaska: junta croquetas y usa resortes, aceleradores y rampas (no rompe cajas). */
  interactCompanion(p: PlayerBody, prev: PrevState, ev: StepEvents): ObjectEvent[] {
    const out: ObjectEvent[] = [];
    if (p.dead) return out;
    this.collect(touchBox(p), out);
    this.interactMovers(p, prev, ev, out);
    return out;
  }

  /** Croquetas del nivel y sueltas que toca esta caja. */
  private collect(touch: Box, out: ObjectEvent[]): void {
    for (const c of this.croquetas) if (c.tryCollect(touch)) out.push({ type: 'croqueta', x: c.x, y: c.y });
    for (const c of this.loose) if (c.tryCollect(touch)) out.push({ type: 'croqueta', x: c.x, y: c.y });
  }

  private interactMovers(p: PlayerBody, prev: PrevState, ev: StepEvents, out: ObjectEvent[]): void {
    for (const s of this.springs) if (s.interact(p, ev)) out.push({ type: 'spring' });
    for (const b of this.boosters) if (b.interact(p)) out.push({ type: 'booster' });
    for (const r of this.ramps) if (r.interact(p, prev.x, prev.grounded)) out.push({ type: 'ramp' });
    for (const t of this.tubes) if (t.interact(p)) out.push({ type: 'tube' });
    for (const l of this.leaks) l.interact(p);
    for (const t of this.tiles) if (t.interact(p)) out.push({ type: 'tile', x: t.x + OBJ.tile.width / 2, y: t.floor });
    for (const a of this.awnings) if (a.interact(p)) out.push({ type: 'awning' });
    for (const s of this.seesaws) if (s.interact(p)) out.push({ type: 'seesaw' });
    for (const s of this.sandpits) if (s.interact(p) === 'enter') out.push({ type: 'sand', x: p.x, y: s.floor });
    for (const h of this.hoses) if (h.interact(p)) out.push({ type: 'spring' });
    for (const d of this.dogs) if (d.interact(p)) out.push({ type: 'dog', x: d.x, y: d.floor });
  }

  /** Desparrama croquetas (al recibir daño). */
  scatter(x: number, y: number, count: number): void {
    this.loose.push(...scatterCroquetas(x, y, count));
  }

  /** Animaciones, autos, filtraciones y croquetas sueltas. Devuelve bocinas y chorros. */
  step(): ObjectEvent[] {
    const out: ObjectEvent[] = [];
    for (const c of this.cars) if (c.step() === 'horn') out.push({ type: 'horn', x: c.entryX, y: c.floor });
    for (const l of this.leaks) if (l.step() === 'gush') out.push({ type: 'gush', x: l.x, y: l.floor });
    for (const c of this.crosswalks) if (c.step() === 'red') out.push({ type: 'horn', x: c.lightX, y: c.floor });
    for (const t of this.tiles) t.step();
    for (const a of this.awnings) a.step();
    for (const s of this.seesaws) s.step();
    for (const h of this.hoses) if (h.step() === 'spray') out.push({ type: 'spray', x: h.x, y: h.floor });
    for (const c of this.loose) c.step(this.map.base);
    this.loose = this.loose.filter((c) => !c.gone);
    for (const m of this.monitors) m.step();
    for (const s of this.springs) s.step();
    for (const b of this.bowls) b.step();
    for (const v of this.vents) v.step();
    return out;
  }
}
