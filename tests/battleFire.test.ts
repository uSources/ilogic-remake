import { describe, expect, it } from 'vitest';
import type { BattleBlow } from '../src/view3d/ports/battle';
import { figuresOf } from '../src/view3d/systems/battle/battleScript';
import { squadSlots, type SquadSlot } from '../src/view3d/systems/battle/battleShots';
import {
  aimPoint,
  blowReactions,
  damagedFigures,
  frontOf,
  missPoint,
  volleyOf,
  type FigureShape,
  type Footprint,
  type GroundOffset,
  type Gunners,
} from '../src/view3d/systems/battle/battleFire';

/** Un golpe que deja con `lifeAfter` a quien tenia `lifeBefore`. */
function blowOf(lifeBefore: number, lifeAfter: number): BattleBlow {
  const damage = lifeBefore - lifeAfter;
  return { from: 'left', damage, lifeBefore, lifeAfter, figuresAfter: figuresOf(lifeAfter), critical: null, hitSound: 'hit_infantry' };
}

const SQUAD_SIZES = Array.from({ length: 10 }, (_, index) => index + 1);
const FACINGS = [1, -1] as const;
/**
 * Formas medidas en los modelos (en lo que mide la figura), mirando hacia +x: el tanque, con el cañon
 * doble que lo alarga por delante y una boca a cada lado; el soldado, con el fusil por delante y a un lado.
 */
/** De abajo arriba, una figura de tierra de una casilla de alto. */
const STATURE = { bottom: 0, top: 1 };
const SHAPES: Record<string, FigureShape> = {
  tank: {
    footprint: { ahead: 0.1, aside: 0, halfLength: 0.5, halfWidth: 0.43 },
    stature: STATURE,
    muzzles: [
      { ahead: 0.6, aside: 0.11 },
      { ahead: 0.6, aside: -0.11 },
    ],
  },
  soldier: {
    footprint: { ahead: 0.21, aside: 0, halfLength: 0.5, halfWidth: 0.325 },
    stature: STATURE,
    muzzles: [{ ahead: 0.69, aside: -0.19 }],
  },
};
const TANK = SHAPES.tank!;
const SOLDIER = SHAPES.soldier!;

/** La misma figura mirando hacia `facing`: lo que tenia a un lado pasa al otro. */
function facingShape(shape: FigureShape, facing: 1 | -1): FigureShape {
  return {
    footprint: { ...shape.footprint, aside: facing * shape.footprint.aside },
    stature: shape.stature,
    muzzles: shape.muzzles.map((muzzle) => ({ ...muzzle, aside: facing * muzzle.aside })),
  };
}

/** Cada escuadra de prueba: de 1 a 10 figuras, de tanques y de soldados, mirando a cada lado. */
const SQUADS = Object.entries(SHAPES).flatMap(([name, base]) =>
  FACINGS.flatMap((facing) => SQUAD_SIZES.map((count) => ({ name, count, facing, shape: facingShape(base, facing) }))),
);

const sideOf = (alive: number, shape: FigureShape, burst = 1): Gunners => ({ alive, shape, burst });

// ---- Por donde van: geometria de la prueba (la escena no la necesita: la formacion ya deja los carriles libres) ----

/** Un punto de la figura que esta en `slot` mirando hacia `facing` (el centro de su caja, una boca de su arma). */
const pointOf = (slot: SquadSlot, offset: GroundOffset, facing: 1 | -1): SquadSlot => ({
  x: slot.x + facing * offset.ahead,
  z: slot.z + offset.aside,
});

/** Si la linea recta que sale de `from` hacia el enemigo (`facing`) toca la caja de una figura (`box`, su centro). */
function lineHitsBox(from: SquadSlot, facing: 1 | -1, box: SquadSlot, footprint: Footprint): boolean {
  const isBeside = Math.abs(box.z - from.z) > footprint.halfWidth;
  const isBehind = facing * (box.x - from.x) + footprint.halfLength < 0;
  return !isBeside && !isBehind;
}

/**
 * Las figuras con otra delante en alguna de sus lineas: la de su centro, la de cada boca de su arma y
 * por las que le llegan las balas (apartadas `arrivals` de su centro).
 */
function blockedFigures(slots: readonly SquadSlot[], shape: FigureShape, facing: 1 | -1, arrivals: readonly number[] = []): number[] {
  const boxes = slots.map((slot) => pointOf(slot, shape.footprint, facing));
  const linesOf = (slot: SquadSlot) => [
    slot,
    ...shape.muzzles.map((muzzle) => pointOf(slot, muzzle, facing)),
    ...arrivals.map((aside) => ({ x: slot.x, z: slot.z + aside })),
  ];
  return slots.flatMap((slot, index) => {
    const isBlocked = boxes.some(
      (box, other) => other !== index && linesOf(slot).some((line) => lineHitsBox(line, facing, box, shape.footprint)),
    );
    return isBlocked ? [index] : [];
  });
}

describe('la escena de combate: quien pierde vida', () => {
  it('las que caen y la que queda tocada, al final de la escuadra', () => {
    expect(damagedFigures(blowOf(100, 55), 10)).toEqual([5, 6, 7, 8, 9]);
    expect(damagedFigures(blowOf(100, 60), 10)).toEqual([6, 7, 8, 9]);
    expect(damagedFigures(blowOf(95, 94), 10)).toEqual([9]);
  });

  it('si el golpe no quita vida, nadie; si la quita entera, todas', () => {
    expect(damagedFigures(blowOf(80, 80), 8)).toEqual([]);
    expect(damagedFigures(blowOf(35, 0), 4)).toEqual([0, 1, 2, 3]);
  });

  it('caen las que pasan de las que le quedan y se sacude la tocada que aguanta; las demas, quietas', () => {
    expect(blowReactions(blowOf(100, 55), 10)).toEqual({ falling: [6, 7, 8, 9], flinching: [5] });
    expect(blowReactions(blowOf(100, 60), 10)).toEqual({ falling: [6, 7, 8, 9], flinching: [] });
    expect(blowReactions(blowOf(80, 80), 8)).toEqual({ falling: [], flinching: [] });
  });
});

describe('la escena de combate: los disparos', () => {
  it('uno por tirador, todos a figuras dañadas, repartidos', () => {
    const shots = volleyOf(blowOf(100, 80), sideOf(10, SOLDIER), sideOf(10, SOLDIER));
    expect(shots).toHaveLength(10);
    expect(new Set(shots.map((shot) => shot.shooter)).size).toBe(10);
    expect(shots.map((shot) => shot.target)).toEqual([8, 9, 8, 9, 8, 9, 8, 9, 8, 9]);
    expect(shots.every((shot) => shot.impact === 'hit' && shot.round === 0)).toBe(true);
  });

  it('con un critico, todos acaban en critico', () => {
    const critical = { ...blowOf(100, 60), critical: 'pincer' as const };
    expect(volleyOf(critical, sideOf(3, SOLDIER), sideOf(10, SOLDIER)).map((shot) => shot.impact)).toEqual(Array(4).fill('critical'));
  });

  it('con mas dañadas que tiradores, otra ronda: cada dañada recibe el suyo y nadie dispara dos veces en una ronda', () => {
    expect(volleyOf(blowOf(100, 60), sideOf(1, SOLDIER), sideOf(10, SOLDIER)).map((shot) => shot.round)).toEqual([0, 1, 2, 3]);
    const shots = volleyOf(blowOf(100, 60), sideOf(3, SOLDIER), sideOf(10, SOLDIER));
    expect(shots.map((shot) => [shot.shooter, shot.round])).toEqual([
      [0, 0],
      [1, 0],
      [2, 0],
      [0, 1],
    ]);
    expect(shots.map((shot) => shot.target).sort()).toEqual([6, 7, 8, 9]);
  });

  it('salen en orden, ronda tras ronda, y solo suena el de la primera figura de cada ronda', () => {
    const shots = volleyOf(blowOf(100, 60), sideOf(3, SOLDIER), sideOf(10, SOLDIER));
    shots.slice(1).forEach((shot, index) => expect(shot.at).toBeGreaterThan(shots[index]!.at));
    expect(shots.map((shot) => shot.isHeard)).toEqual([true, false, false, true]);
  });

  it('si falla, cada tirador el suyo, que no da, repartidos entre las vivas', () => {
    const shots = volleyOf(blowOf(80, 80), sideOf(3, SOLDIER), sideOf(2, SOLDIER));
    expect(shots.map((shot) => [shot.target, shot.impact])).toEqual([
      [0, 'miss'],
      [1, 'miss'],
      [0, 'miss'],
    ]);
  });

  it('sin nadie que dispare o a quien disparar, ninguno', () => {
    expect(volleyOf(blowOf(100, 60), sideOf(0, TANK), sideOf(10, SOLDIER))).toEqual([]);
    expect(volleyOf(blowOf(100, 60), sideOf(10, TANK), sideOf(0, SOLDIER))).toEqual([]);
  });

  it('una bala por boca del arma, una tras otra, que llegan apartadas a lo ancho de su objetivo', () => {
    const [tankShot] = volleyOf(blowOf(100, 90), sideOf(10, TANK), sideOf(10, SOLDIER));
    const [first, second] = tankShot!.bullets;
    expect(tankShot!.bullets).toHaveLength(2);
    expect(second!.delay).toBeGreaterThan(first!.delay);
    expect(first!.aside).toBeGreaterThan(0);
    expect(second!.aside).toBe(-first!.aside);
    const [soldierShot] = volleyOf(blowOf(100, 90), sideOf(10, SOLDIER), sideOf(10, TANK));
    expect(soldierShot!.bullets).toEqual([{ barrel: 0, delay: 0, aside: 0 }]);
  });

  it('una rafaga: cada boca suelta sus balas seguidas, una tras otra, por el mismo sitio', () => {
    const [gunShot] = volleyOf(blowOf(100, 90), sideOf(10, SOLDIER, 3), sideOf(10, TANK));
    const bullets = gunShot!.bullets;
    expect(bullets.map((bullet) => bullet.barrel)).toEqual([0, 0, 0]);
    bullets.slice(1).forEach((bullet, index) => expect(bullet.delay).toBeGreaterThan(bullets[index]!.delay));
    expect(new Set(bullets.map((bullet) => bullet.aside)).size).toBe(1);
    const [tankShot] = volleyOf(blowOf(100, 90), sideOf(10, TANK, 3), sideOf(10, SOLDIER));
    expect(tankShot!.bullets).toHaveLength(6);
  });
});

describe('la escena de combate: por donde van', () => {
  it('al tresbolillo nadie tiene a otra delante: ni al disparar ni por donde le llegan las balas de dos bocas', () => {
    for (const { name, count, facing, shape } of SQUADS) {
      const [shot] = volleyOf(blowOf(100, 90), sideOf(10, TANK), sideOf(count, shape));
      const arrivals = shot!.bullets.map((bullet) => bullet.aside);
      const blocked = blockedFigures(squadSlots(count, shape, facing), shape, facing, arrivals);
      expect({ name, count, facing, blocked }).toEqual({ name, count, facing, blocked: [] });
    }
  });

  it('y las figuras no se pisan', () => {
    for (const { name, count, facing, shape } of SQUADS) {
      const { halfLength, halfWidth } = shape.footprint;
      const boxes = squadSlots(count, shape, facing).map((slot) => pointOf(slot, shape.footprint, facing));
      const touching = boxes.flatMap((box, index) =>
        boxes
          .slice(index + 1)
          .filter((other) => Math.abs(other.x - box.x) < 2 * halfLength && Math.abs(other.z - box.z) < 2 * halfWidth)
          .map(() => index),
      );
      expect({ name, count, facing, touching }).toEqual({ name, count, facing, touching: [] });
    }
  });

  it('la prueba ve a la que tiene otra delante en su carril, tambien por la linea de una boca que va a un lado', () => {
    const slots = [
      { x: 0, z: -0.8 },
      { x: -2, z: 0 },
    ];
    const left = { ahead: 0.6, aside: 0.4 };
    const right = { ahead: 0.6, aside: -0.4 };
    expect(blockedFigures(slots, { ...TANK, muzzles: [left] }, 1)).toEqual([]);
    expect(blockedFigures(slots, { ...TANK, muzzles: [left, right] }, 1)).toEqual([1]);
  });

  it('la cara de delante de la caja va por delante de su sitio', () => {
    expect(frontOf({ x: 2, z: 1 }, TANK.footprint, -1)).toEqual({ x: 1.4, z: 1 });
  });

  it('lo que llega apunta a su carril, a una altura de su modelo (tambien a un avion, que vuela)', () => {
    expect(aimPoint({ x: 2, z: 1 }, TANK, 0.1)).toEqual({ x: 2, y: 0.45, z: 1.1 });
    const plane = { ...TANK, stature: { bottom: 2, top: 3 } };
    expect(aimPoint({ x: 2, z: 1 }, plane, 0).y).toBeCloseTo(2.45);
  });

  it('lo que falla acaba en el suelo delante de su objetivo, en su carril; a uno que vuela, revienta por delante y por encima', () => {
    const slot = { x: 2, z: 1 };
    const ground = missPoint(slot, TANK, -1, 0.1, false);
    expect([ground.x, ground.y, ground.z].map((value) => value.toFixed(3))).toEqual(['0.900', '0.000', '1.100']);
    const air = missPoint(slot, TANK, -1, 0.1, true);
    expect(air.x).toBeLessThan(ground.x);
    expect(air.y).toBeGreaterThan(aimPoint(slot, TANK, 0.1).y);
    expect(air.z).toBe(ground.z);
  });
});
