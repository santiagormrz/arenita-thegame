import { applyLayerSwitchers, type LayerSwitcher } from '../../objects/LayerSwitcher';
import {
  angleDelta,
  cosDeg,
  Mode,
  MODE_DOWN,
  MODE_FORWARD,
  modeAngle,
  modeFromAngle,
  motionQuadrant,
  normalizeAngle,
  sinDeg,
  type MotionQuadrant,
  type Vec,
} from '../angles';
import { castSensor } from '../collision/sensor';
import { dirFromVec, type CollisionMap } from '../collision/types';
import { PHYS } from '../constants';
import { noEvents, type PhysicsInput, type PlayerBody, type SensorDebug, type StepEvents } from './PlayerBody';

/** Lo que la física necesita del nivel. */
export interface PhysicsWorld {
  map: CollisionMap;
  switchers: readonly LayerSwitcher[];
}

const FLOOR_DOWN: Vec = { x: 0, y: 1 };

/** Valores que cambian con las pantuflas veloces y bajo el agua. */
interface Tuning {
  topSpeed: number;
  acceleration: number;
  deceleration: number;
  friction: number;
  airAcceleration: number;
  rollFriction: number;
  rollDeceleration: number;
  gravity: number;
  jumpForce: number;
  jumpReleaseSpeed: number;
  hurtGravity: number;
  hurtXSpeed: number;
  hurtYSpeed: number;
}

const NORMAL: Tuning = {
  topSpeed: PHYS.topSpeed,
  acceleration: PHYS.acceleration,
  deceleration: PHYS.deceleration,
  friction: PHYS.friction,
  airAcceleration: PHYS.airAcceleration,
  rollFriction: PHYS.rollFriction,
  rollDeceleration: PHYS.rollDeceleration,
  gravity: PHYS.gravity,
  jumpForce: PHYS.jumpForce,
  jumpReleaseSpeed: PHYS.jumpReleaseSpeed,
  hurtGravity: PHYS.hurtGravity,
  hurtXSpeed: PHYS.hurtXSpeed,
  hurtYSpeed: PHYS.hurtYSpeed,
};

const SHOES: Tuning = {
  ...NORMAL,
  topSpeed: PHYS.shoesTopSpeed,
  acceleration: PHYS.shoesAcceleration,
  friction: PHYS.shoesFriction,
  airAcceleration: PHYS.shoesAirAcceleration,
  rollFriction: PHYS.shoesRollFriction,
};

/** Bajo el agua manda el agua (aunque tenga pantuflas). */
const WATER: Tuning = {
  topSpeed: PHYS.waterTopSpeed,
  acceleration: PHYS.waterAcceleration,
  deceleration: PHYS.waterDeceleration,
  friction: PHYS.waterFriction,
  airAcceleration: PHYS.waterAirAcceleration,
  rollFriction: PHYS.waterRollFriction,
  rollDeceleration: PHYS.waterRollDeceleration,
  gravity: PHYS.waterGravity,
  jumpForce: PHYS.waterJumpForce,
  jumpReleaseSpeed: PHYS.waterJumpReleaseSpeed,
  hurtGravity: PHYS.waterHurtGravity,
  hurtXSpeed: PHYS.waterHurtXSpeed,
  hurtYSpeed: PHYS.waterHurtYSpeed,
};

function tuning(p: PlayerBody): Tuning {
  return p.underwater ? WATER : p.speedShoes ? SHOES : NORMAL;
}

/**
 * Avanza un personaje un paso fijo (1/60 s). Física estilo plataformas clásicos de 16 bits:
 * ground speed + ángulo, sensores sobre height masks, modos piso/pared/techo, rodar y spin dash.
 */
export function stepPlayer(p: PlayerBody, input: PhysicsInput, world: PhysicsWorld): StepEvents {
  const ev = noEvents();
  p.sensors = [];
  if (p.dead) {
    deadStep(p);
    return ev;
  }
  if (p.hanging) {
    hangStep(p, input, ev);
    return ev;
  }
  const prevX = p.x;

  if (p.grounded) groundStep(p, input, world, ev);
  else airStep(p, input, world, ev);

  p.layer = applyLayerSwitchers(world.switchers, prevX, p.x, p.y, p.layer, p.grounded);

  if (p.grounded) {
    p.visualAngle = p.angle;
  } else {
    const d = angleDelta(p.visualAngle, 0);
    p.visualAngle = Math.abs(d) <= PHYS.airRotationReturn ? 0 : normalizeAngle(p.visualAngle + Math.sign(d) * PHYS.airRotationReturn);
  }
  return ev;
}

/** Colgada de un cable: solo se suelta saltando (con la velocidad del cable y un salto). */
function hangStep(p: PlayerBody, input: PhysicsInput, ev: StepEvents): void {
  p.visualAngle = 0;
  if (!input.jumpPressed) return;
  p.hanging = false;
  p.jumping = true;
  p.ysp = Math.min(p.ysp, 0) - tuning(p).jumpForce * PHYS.hangJumpFactor;
  ev.jumped = true;
}

/** Muerta: sube y cae atravesando todo. */
function deadStep(p: PlayerBody): void {
  p.y += p.ysp;
  p.ysp = Math.min(p.ysp + tuning(p).gravity, PHYS.maxFallSpeed);
}

/**
 * Recibe daño: sale despedida hacia atrás (lejos de `fromX`), sin control hasta tocar el piso.
 */
export function hurtPlayer(p: PlayerBody, fromX: number): void {
  if (p.dead) return;
  const away = p.x === fromX ? -p.facing : Math.sign(p.x - fromX);
  if (p.rolling) setBall(p, false, FLOOR_DOWN);
  leaveGround(p);
  p.spinrev = 0;
  p.hanging = false;
  p.hurt = true;
  p.sprung = false;
  p.airLocked = false;
  p.controlLock = 0;
  const k = tuning(p);
  p.xsp = away * k.hurtXSpeed;
  p.ysp = -k.hurtYSpeed;
  p.gsp = 0;
}

/** Muere: salta hacia arriba y cae sin colisiones. */
export function killPlayer(p: PlayerBody): void {
  if (p.dead) return;
  if (p.rolling) setBall(p, false, FLOOR_DOWN);
  leaveGround(p);
  p.hurt = p.sprung = p.hanging = false;
  p.dead = true;
  p.xsp = p.gsp = 0;
  p.ysp = -PHYS.deathYSpeed;
}

/**
 * Lanzada por un resorte o rampa: sale al aire con esa velocidad, sin estar "saltando"
 * (no corta el salto al soltar) y de pie, no hecha bolita.
 */
export function launchPlayer(p: PlayerBody, xsp: number, ysp: number): void {
  if (p.dead) return;
  if (p.rolling) setBall(p, false, MODE_DOWN[modeFromAngle(p.angle)] ?? FLOOR_DOWN);
  leaveGround(p);
  p.spinrev = 0;
  p.hurt = false;
  p.hanging = false;
  p.airLocked = false;
  p.controlLock = 0;
  p.sprung = true;
  p.xsp = xsp;
  p.ysp = ysp;
  if (xsp !== 0) p.facing = xsp > 0 ? 1 : -1;
}

/** Empujón horizontal en el piso (resorte lateral, acelerador): fija la ground speed. */
export function pushPlayer(p: PlayerBody, gsp: number, lockFrames: number): void {
  if (p.dead || !p.grounded) return;
  p.gsp = clamp(gsp, -PHYS.maxSpeed, PHYS.maxSpeed);
  p.facing = gsp > 0 ? 1 : -1;
  p.spindashing = false;
  p.spinrev = 0;
  p.controlLock = Math.max(p.controlLock, lockFrames);
}

/** Tubo: en el piso, la hace bolita y la lleva hacia `dir` a por lo menos `minSpeed`. */
export function rollPlayer(p: PlayerBody, minSpeed: number, dir: 1 | -1): void {
  if (p.dead || !p.grounded) return;
  if (!p.rolling) setBall(p, true, MODE_DOWN[modeFromAngle(p.angle)] ?? FLOOR_DOWN);
  p.spindashing = false;
  p.crouching = false;
  p.spinrev = 0;
  if (p.gsp * dir < minSpeed) p.gsp = dir * minSpeed;
  p.facing = dir;
}

/** Modo de vuelo libre (debug): sin colisiones. */
export function flyStep(p: PlayerBody, input: PhysicsInput): void {
  const speed = input.jumpHeld ? PHYS.flyFastSpeed : PHYS.flySpeed;
  const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  p.x += dx * speed;
  p.y += dy * speed;
  if (dx !== 0) p.facing = dx > 0 ? 1 : -1;
  p.xsp = p.ysp = p.gsp = 0;
  p.grounded = false;
  p.angle = p.visualAngle = 0;
  p.jumping = p.spindashing = p.airLocked = false;
  p.hurt = p.dead = p.sprung = false;
  p.sensors = [];
}

// ---------------------------------------------------------------------------
// Suelo

function horizontalInput(input: PhysicsInput): -1 | 0 | 1 {
  if (input.right === input.left) return 0;
  return input.right ? 1 : -1;
}

function groundStep(p: PlayerBody, input: PhysicsInput, world: PhysicsWorld, ev: StepEvents): void {
  const mode = modeFromAngle(p.angle);
  const down = MODE_DOWN[mode] ?? FLOOR_DOWN;
  const sinA = sinDeg(p.angle);
  const cosA = cosDeg(p.angle);
  const dir = horizontalInput(input);
  const k = tuning(p);
  p.skidding = p.pushing = p.balancing = p.lookingUp = p.crouching = false;

  // Spin dash en curso: cargar o soltar.
  if (p.spindashing) {
    if (input.down) {
      p.spinrev -= Math.floor(p.spinrev / 0.125) / 256;
      if (input.jumpPressed) {
        p.spinrev = Math.min(p.spinrev + PHYS.spindashChargeStep, PHYS.spindashMaxRev);
        ev.spindashCharged = true;
      }
      p.gsp = 0;
      groundCollide(p, world, ev);
      return;
    }
    p.spindashing = false;
    p.gsp = p.facing * (PHYS.spindashBase + Math.floor(p.spinrev) / 2);
    p.spinrev = 0;
    ev.spindashReleased = true;
  }

  // Empezar spin dash: agachada (abajo, quieta, en piso) + salto.
  const canCrouch = input.down && dir === 0 && p.gsp === 0 && mode === Mode.Floor && !p.rolling;
  if (canCrouch && input.jumpPressed) {
    p.spindashing = true;
    p.spinrev = 0;
    setBall(p, true, down);
    ev.spindashCharged = true;
    groundCollide(p, world, ev);
    return;
  }

  // Pendientes.
  if (p.rolling) {
    const uphill = Math.sign(p.gsp) === Math.sign(sinA);
    p.gsp -= (uphill ? PHYS.slopeFactorRollUp : PHYS.slopeFactorRollDown) * sinA;
  } else if (p.gsp !== 0 || Math.abs(angleDelta(0, p.angle)) >= PHYS.slopeStandStillAngle) {
    p.gsp -= PHYS.slopeFactor * sinA;
  }

  // Salto.
  if (input.jumpPressed && ceilingClear(p, world, mode)) {
    jump(p, mode, ev);
    return;
  }

  // Aceleración, frenado y fricción.
  const locked = p.controlLock > 0;
  if (p.rolling) {
    if (!locked && dir !== 0 && p.gsp * dir < 0) {
      p.gsp += dir * k.rollDeceleration;
      if (p.gsp * dir > 0) p.gsp = 0;
    }
    p.gsp -= Math.min(Math.abs(p.gsp), k.rollFriction) * Math.sign(p.gsp);
  } else if (!locked && dir !== 0) {
    if (p.gsp * dir < 0) {
      if (Math.abs(p.gsp) >= 4 && mode === Mode.Floor) p.skidding = true;
      p.gsp += dir * k.deceleration;
      if (p.gsp * dir >= 0) p.gsp = dir * PHYS.turnaroundSpeed;
    } else if (Math.abs(p.gsp) < k.topSpeed) {
      p.gsp += dir * k.acceleration;
      if (Math.abs(p.gsp) > k.topSpeed) p.gsp = dir * k.topSpeed;
    }
    if (p.gsp * dir >= 0) p.facing = dir;
  } else {
    p.gsp -= Math.min(Math.abs(p.gsp), k.friction) * Math.sign(p.gsp);
  }

  // Rodar, agacharse, mirar arriba.
  if (!p.rolling) {
    if (input.down && dir === 0 && Math.abs(p.gsp) >= PHYS.rollMinSpeed) {
      setBall(p, true, down);
      ev.startedRoll = true;
    } else if (canCrouch) {
      p.crouching = true;
    } else if (input.up && !input.down && dir === 0 && p.gsp === 0 && mode === Mode.Floor) {
      p.lookingUp = true;
    }
  } else if (Math.abs(p.gsp) < PHYS.rollStopSpeed) {
    setBall(p, false, down);
  }
  p.gsp = clamp(p.gsp, -PHYS.maxSpeed, PHYS.maxSpeed);

  // Sensores de pared (E/F): frenan el movimiento de este paso justo contra la pared.
  let move = p.gsp;
  if (p.gsp !== 0 && cosA > -1e-6) {
    const side = p.gsp > 0 ? 1 : -1;
    const forward = MODE_FORWARD[mode] ?? { x: 1, y: 0 };
    const offset = mode === Mode.Floor && p.angle === 0 ? PHYS.pushFlatOffset : 0;
    const sensor = castLocal(
      p,
      world,
      side > 0 ? 'F' : 'E',
      mode,
      side * PHYS.pushRadius,
      offset,
      { x: forward.x * side, y: forward.y * side },
      p.x + p.gsp * cosA,
      p.y - p.gsp * sinA,
    );
    if (sensor.hit && sensor.hit.distance < 0) {
      sensor.active = true;
      move = side * Math.max(0, Math.abs(p.gsp) + sensor.hit.distance);
      p.gsp = 0;
      ev.hitWall = true;
      if (dir === side) p.pushing = true;
    }
  }

  p.xsp = move * cosA;
  p.ysp = -move * sinA;
  p.x += p.xsp;
  p.y += p.ysp;

  groundCollide(p, world, ev);
  if (!p.grounded) return;

  // Resbalar o caerse de pendientes empinadas, paredes y techo si va lenta.
  if (p.controlLock > 0) {
    p.controlLock--;
  } else if (Math.abs(p.gsp) < PHYS.slipSpeed) {
    const a = normalizeAngle(p.angle);
    if (a >= PHYS.slipAngleMin && a <= 360 - PHYS.slipAngleMin) {
      if (a >= PHYS.fallAngleMin && a <= 360 - PHYS.fallAngleMin) {
        leaveGround(p);
        ev.detached = true;
      } else {
        p.gsp += a < 180 ? -PHYS.slipNudge : PHYS.slipNudge;
      }
      p.controlLock = PHYS.controlLockFrames;
    }
  }
}

/** Sensores de piso A/B: pegarse al suelo, actualizar el ángulo o despegarse. */
function groundCollide(p: PlayerBody, world: PhysicsWorld, ev: StepEvents): void {
  const mode = modeFromAngle(p.angle);
  const down = MODE_DOWN[mode] ?? FLOOR_DOWN;
  const a = castLocal(p, world, 'A', mode, -p.widthRadius, p.heightRadius, down);
  const b = castLocal(p, world, 'B', mode, p.widthRadius, p.heightRadius, down);
  const best = nearest(a, b);

  const speedAlong = mode === Mode.Floor || mode === Mode.Ceiling ? Math.abs(p.xsp) : Math.abs(p.ysp);
  const stick = Math.min(speedAlong + PHYS.groundStickSpeedMargin, PHYS.groundStickMax);

  if (!best?.hit || best.hit.distance > stick) {
    leaveGround(p);
    ev.detached = true;
    return;
  }
  if (best.hit.distance < PHYS.groundSnapMinDistance) return;

  best.active = true;
  // Se apoya al píxel exacto: se descarta el subpíxel en el eje del suelo.
  if (down.x !== 0) p.x = Math.floor(p.x) + down.x * best.hit.distance;
  else p.y = Math.floor(p.y) + down.y * best.hit.distance;

  let angle = best.hit.angle;
  // Un salto de más de 45° en un paso es un borde, no una curva: usar el ángulo cardinal.
  if (Math.abs(angleDelta(p.angle, angle)) > 45) angle = modeAngle(modeFromAngle(angle));
  p.angle = angle;

  // Balanceo en el borde: quieta en piso y uno de los dos sensores sin suelo.
  const missing = (s: SensorDebug) => !s.hit || s.hit.distance > PHYS.groundStickSpeedMargin;
  const flat = Math.abs(angleDelta(0, p.angle)) <= PHYS.balanceMaxAngle;
  p.balancing = mode === Mode.Floor && flat && p.gsp === 0 && missing(a) !== missing(b);
  p.edgeSide = p.balancing ? (missing(b) ? 1 : -1) : 0;
}

function ceilingClear(p: PlayerBody, world: PhysicsWorld, mode: Mode): boolean {
  const up = MODE_DOWN[(mode + 2) % 4] ?? { x: 0, y: -1 };
  const c = castLocal(p, world, 'C', mode, -p.widthRadius, -p.heightRadius, up);
  const d = castLocal(p, world, 'D', mode, p.widthRadius, -p.heightRadius, up);
  const best = nearest(c, d);
  return !best?.hit || best.hit.distance >= PHYS.jumpCeilingClearance;
}

function jump(p: PlayerBody, mode: Mode, ev: StepEvents): void {
  const s = sinDeg(p.angle);
  const c = cosDeg(p.angle);
  const force = tuning(p).jumpForce;
  p.xsp = p.gsp * c - force * s;
  p.ysp = -p.gsp * s - force * c;
  p.airLocked = PHYS.rollJumpLock && p.rolling;
  if (!p.rolling) setBall(p, true, MODE_DOWN[mode] ?? FLOOR_DOWN);
  p.grounded = false;
  p.jumping = true;
  p.angle = 0;
  p.controlLock = 0;
  ev.jumped = true;
}

function leaveGround(p: PlayerBody): void {
  p.grounded = false;
  p.jumping = false;
  p.angle = 0;
  p.spindashing = false;
  p.crouching = p.lookingUp = p.skidding = p.pushing = p.balancing = false;
  p.edgeSide = 0;
}

// ---------------------------------------------------------------------------
// Aire

function airStep(p: PlayerBody, input: PhysicsInput, world: PhysicsWorld, ev: StepEvents): void {
  // Salto variable.
  const k = tuning(p);
  if (p.jumping && !input.jumpHeld && p.ysp < -k.jumpReleaseSpeed) p.ysp = -k.jumpReleaseSpeed;

  // Herida: sin control ni rozamiento del aire.
  const dir = p.hurt ? 0 : horizontalInput(input);
  if (!p.airLocked && dir !== 0) {
    if (p.xsp * dir < k.topSpeed) {
      p.xsp += dir * k.airAcceleration;
      if (p.xsp * dir > k.topSpeed) p.xsp = dir * k.topSpeed;
    }
    p.facing = dir;
  }
  if (!p.hurt && p.ysp < 0 && p.ysp > -PHYS.airDragMinYsp) p.xsp -= Math.trunc(p.xsp / 0.125) / 256;
  p.xsp = clamp(p.xsp, -PHYS.maxSpeed, PHYS.maxSpeed);

  p.x += p.xsp;
  const fell = p.ysp;
  p.y += p.ysp;
  p.ysp = Math.min(p.ysp + (p.hurt ? k.hurtGravity : k.gravity), PHYS.maxFallSpeed);

  airCollide(p, input, world, ev);
  if (!ev.landed) sweepLanding(p, input, world, ev, fell);
}

/**
 * Cayendo rápido, los pies pueden cruzar en un solo paso un piso más fino que la caída (los
 * tablones atravesables miden 8 px y se cae hasta 16 px por paso). Si el paso normal no aterrizó,
 * se mira desde donde estaban los pies antes de moverse: si había una superficie entre esa
 * posición y la nueva, se aterriza en ella.
 */
function sweepLanding(p: PlayerBody, input: PhysicsInput, world: PhysicsWorld, ev: StepEvents, fell: number): void {
  // Más lento que el margen de aterrizaje, el paso normal ya ve cualquier piso que cruce.
  if (fell < PHYS.landingMargin || p.ysp < 0 || p.grounded) return;
  const prevY = p.y - fell;
  const a = castLocal(p, world, 'A', Mode.Floor, -p.widthRadius, p.heightRadius, FLOOR_DOWN, p.x, prevY);
  const b = castLocal(p, world, 'B', Mode.Floor, p.widthRadius, p.heightRadius, FLOOR_DOWN, p.x, prevY);
  const crossed = (s: SensorDebug) => s.hit !== null && s.hit.distance >= 0 && Math.floor(prevY) + s.hit.distance < Math.floor(p.y);
  const best = [a, b].filter(crossed).sort((u, v) => (u.hit?.distance ?? 0) - (v.hit?.distance ?? 0))[0];
  if (!best?.hit) return;
  best.active = true;
  const wasHurt = p.hurt;
  land(p, Math.floor(prevY) + best.hit.distance - Math.floor(p.y), best.hit.angle, motionQuadrant(p.xsp, p.ysp), input);
  ev.landed = true;
  ev.recovered = wasHurt;
}

function airCollide(p: PlayerBody, input: PhysicsInput, world: PhysicsWorld, ev: StepEvents): void {
  const q = motionQuadrant(p.xsp, p.ysp);

  // Paredes.
  for (const side of [1, -1] as const) {
    if ((side > 0 && q === 'left') || (side < 0 && q === 'right')) continue;
    const s = castLocal(p, world, side > 0 ? 'F' : 'E', Mode.Floor, side * PHYS.pushRadius, 0, { x: side, y: 0 });
    if (s.hit && s.hit.distance < 0) {
      s.active = true;
      p.x = Math.floor(p.x) + side * s.hit.distance;
      if (p.xsp * side > 0) p.xsp = 0;
      ev.hitWall = true;
    }
  }

  // Techo.
  if (q !== 'down') {
    const up = { x: 0, y: -1 };
    const c = castLocal(p, world, 'C', Mode.Floor, -p.widthRadius, -p.heightRadius, up);
    const d = castLocal(p, world, 'D', Mode.Floor, p.widthRadius, -p.heightRadius, up);
    const best = nearest(c, d);
    if (best?.hit && best.hit.distance < 0) {
      best.active = true;
      p.y = Math.floor(p.y) - best.hit.distance;
      const a = best.hit.angle;
      const steep = (a >= 91 && a <= 135) || (a >= 225 && a <= 269);
      if (q === 'up' && steep) {
        // Se engancha al techo inclinado y sigue corriendo por él.
        p.angle = a;
        p.gsp = p.ysp * -Math.sign(sinDeg(a));
        landCommon(p, input);
        ev.landed = true;
        return;
      }
      if (p.ysp < 0) p.ysp = 0;
      ev.hitCeiling = true;
    }
  }

  // Piso.
  if (q !== 'up' && p.ysp >= 0) {
    const a = castLocal(p, world, 'A', Mode.Floor, -p.widthRadius, p.heightRadius, FLOOR_DOWN);
    const b = castLocal(p, world, 'B', Mode.Floor, p.widthRadius, p.heightRadius, FLOOR_DOWN);
    const best = nearest(a, b);
    if (best?.hit && best.hit.distance < 0) {
      const limit = -(p.ysp + PHYS.landingMargin);
      const within = (s: SensorDebug) => s.hit !== null && s.hit.distance >= limit;
      const ok = q === 'down' ? within(a) || within(b) : best.hit.distance >= limit;
      if (ok) {
        best.active = true;
        const wasHurt = p.hurt;
        land(p, best.hit.distance, best.hit.angle, q, input);
        ev.landed = true;
        ev.recovered = wasHurt;
      }
    }
  }
}

function land(p: PlayerBody, distance: number, angle: number, q: MotionQuadrant, input: PhysicsInput): void {
  p.y = Math.floor(p.y) + distance;
  p.angle = angle;
  const steepness = Math.abs(angleDelta(0, angle));
  const mostlyHorizontal = q === 'left' || q === 'right';
  if (steepness <= 23 || mostlyHorizontal) {
    p.gsp = p.xsp;
  } else if (steepness <= 45) {
    p.gsp = p.ysp * 0.5 * -Math.sign(sinDeg(angle));
  } else {
    p.gsp = p.ysp * -Math.sign(sinDeg(angle));
  }
  landCommon(p, input);
}

function landCommon(p: PlayerBody, input: PhysicsInput): void {
  const wasJumping = p.jumping;
  p.grounded = true;
  p.jumping = false;
  p.airLocked = false;
  p.sprung = false;
  if (p.hurt) {
    // Al tocar el piso herida, frena en seco y recupera el control.
    p.hurt = false;
    p.gsp = 0;
    p.xsp = 0;
  }
  p.gsp = clamp(p.gsp, -PHYS.maxSpeed, PHYS.maxSpeed);
  // Cae en bolita de un salto → se para. Si venía rodando (se cayó de un borde), sigue rodando.
  const keepRolling = !wasJumping && Math.abs(p.gsp) >= PHYS.rollStopSpeed;
  if (p.rolling && !keepRolling) setBall(p, false, MODE_DOWN[modeFromAngle(p.angle)] ?? FLOOR_DOWN);
  if (!input.down) p.crouching = false;
}

// ---------------------------------------------------------------------------
// Utilidades

/** Cambia entre hitbox de pie y de bolita manteniendo los pies sobre la superficie. */
function setBall(p: PlayerBody, ball: boolean, down: Vec): void {
  const newHr = ball ? PHYS.rollHeightRadius : PHYS.standHeightRadius;
  const delta = p.heightRadius - newHr;
  p.x += down.x * delta;
  p.y += down.y * delta;
  p.heightRadius = newHr;
  p.widthRadius = ball ? PHYS.rollWidthRadius : PHYS.standWidthRadius;
  p.rolling = ball;
}

/** Lanza un sensor desde un punto local (lx adelante, ly abajo) del modo `mode`. */
function castLocal(
  p: PlayerBody,
  world: PhysicsWorld,
  name: SensorDebug['name'],
  mode: Mode,
  lx: number,
  ly: number,
  dirVec: Vec,
  originX = p.x,
  originY = p.y,
): SensorDebug {
  const f = MODE_FORWARD[mode] ?? { x: 1, y: 0 };
  const d = MODE_DOWN[mode] ?? FLOOR_DOWN;
  const x = originX + f.x * lx + d.x * ly;
  const y = originY + f.y * lx + d.y * ly;
  const hit = castSensor(world.map, x, y, dirFromVec(dirVec.x, dirVec.y), p.layer);
  const sensor: SensorDebug = { name, x, y, dirX: dirVec.x, dirY: dirVec.y, hit, active: false };
  p.sensors.push(sensor);
  return sensor;
}

/** El sensor con la superficie más cercana (distancia menor). */
function nearest(a: SensorDebug, b: SensorDebug): SensorDebug | null {
  if (!a.hit) return b.hit ? b : null;
  if (!b.hit) return a;
  return b.hit.distance < a.hit.distance ? b : a;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}
