import { describe, expect, it } from 'vitest';
import { HALF_VIEWS } from '../src/view3d/systems/battle/battleShots';
import { arrivalHeading, incomingLeg, legAt, newFlightPoint, outgoingLeg, type Point3 } from '../src/view3d/systems/battle/bulletFlight';
import { WEAPON_IDS, WEAPONS, type Weapon } from '../src/view3d/systems/battle/weapons';

const MUZZLE: Point3 = { x: 0.6, y: 0.4, z: -1.2 };
const TARGET: Point3 = { x: -0.3, y: 0.35, z: 0.8 };
/** De tierra a un avion (sube) y al reves (baja). */
const UP = HALF_VIEWS.sky.altitude;
const DOWN = -UP;
const STEPS = [0, 0.25, 0.5, 0.75, 1];

/** El angulo sobre el suelo de una direccion (positivo, hacia arriba). */
const climbOf = (heading: Point3): number => Math.atan2(heading.y, Math.hypot(heading.x, heading.z));
const closeTo = (point: Point3, expected: Point3) => {
  expect(point.x).toBeCloseTo(expected.x);
  expect(point.y).toBeCloseTo(expected.y);
  expect(point.z).toBeCloseTo(expected.z);
};

/** Por donde sale y llega cada disparo de ese arma (la escuadra que dispara mira hacia +x; la que recibe, hacia -x). */
const legsOf = (weapon: Weapon, rise: number) => ({
  outgoing: outgoingLeg(weapon.flight, MUZZLE, 1, rise),
  incoming: incomingLeg(weapon.flight, TARGET, -1, rise),
});

describe('por donde vuela cada disparo', () => {
  it('sale de su boca, hacia el enemigo; llega a su objetivo, desde el enemigo; y nunca se aparta de su carril', () => {
    for (const id of WEAPON_IDS) {
      for (const rise of [0, UP, DOWN]) {
        const { outgoing, incoming } = legsOf(WEAPONS[id], rise);
        closeTo(legAt(outgoing, 0).at, MUZZLE);
        closeTo(legAt(incoming, 1).at, TARGET);
        expect(legAt(outgoing, 1).at.x).toBeGreaterThan(MUZZLE.x);
        expect(legAt(incoming, 0).at.x).toBeLessThan(TARGET.x);
        expect(STEPS.map((step) => legAt(outgoing, step).at.z)).toEqual(STEPS.map(() => MUZZLE.z));
        expect(STEPS.map((step) => legAt(incoming, step).at.z)).toEqual(STEPS.map(() => TARGET.z));
      }
    }
  });

  it('llega yendo hacia donde dice su arma', () => {
    for (const id of WEAPON_IDS) {
      const { flight } = WEAPONS[id];
      const arriving = legAt(incomingLeg(flight, TARGET, -1, UP), 1).heading;
      expect(climbOf(arriving)).toBeCloseTo(climbOf(arrivalHeading(flight, -1, UP)));
    }
  });

  it('lo recto, casi recto entre dos de tierra: sale algo hacia arriba y cae algo al llegar', () => {
    const { outgoing, incoming } = legsOf(WEAPONS.rifle, 0);
    expect(climbOf(legAt(outgoing, 0).heading)).toBeGreaterThan(0);
    expect(climbOf(legAt(incoming, 1).heading)).toBeLessThan(0);
    expect(Math.abs(climbOf(legAt(incoming, 1).heading))).toBeLessThan(0.1);
  });

  it('a un avion, hacia arriba (el antiaereo le llega desde abajo); desde un avion, en picado', () => {
    expect(climbOf(legAt(legsOf(WEAPONS.flak, UP).outgoing, 0).heading)).toBeGreaterThan(0.4);
    expect(climbOf(legAt(legsOf(WEAPONS.flak, UP).incoming, 1).heading)).toBeGreaterThan(0.4);
    expect(climbOf(legAt(legsOf(WEAPONS.machineGun, DOWN).outgoing, 0).heading)).toBeLessThan(-0.4);
    expect(climbOf(legAt(legsOf(WEAPONS.machineGun, DOWN).incoming, 1).heading)).toBeLessThan(-0.4);
  });

  it('el mortero y el obus, en arco: salen hacia arriba y caen desde arriba; el mortero, casi en vertical', () => {
    for (const weapon of [WEAPONS.mortar, WEAPONS.howitzer, WEAPONS.missile]) {
      const { outgoing, incoming } = legsOf(weapon, 0);
      expect(legAt(outgoing, 1).at.y).toBeGreaterThan(MUZZLE.y);
      expect(legAt(incoming, 0).at.y).toBeGreaterThan(TARGET.y);
      expect(climbOf(legAt(incoming, 1).heading)).toBeLessThan(-0.7);
    }
    expect(climbOf(legAt(legsOf(WEAPONS.mortar, 0).outgoing, 0).heading)).toBeGreaterThan(1.2);
  });

  it('las bombas caen: salen hacia abajo y llegan desde arriba, casi en vertical', () => {
    const { outgoing, incoming } = legsOf(WEAPONS.bomb, DOWN);
    expect(legAt(outgoing, 1).at.y).toBeLessThan(MUZZLE.y);
    expect(legAt(incoming, 0).at.y).toBeGreaterThan(TARGET.y);
    expect(climbOf(legAt(incoming, 1).heading)).toBeLessThan(-1.3);
  });

  it('al volar reescribe el mismo punto (no crea uno por fotograma) y da lo mismo que uno nuevo', () => {
    const leg = outgoingLeg(WEAPONS.bazooka.flight, MUZZLE, 1, 0);
    const point = newFlightPoint();
    expect(legAt(leg, 0.4, point)).toBe(point);
    expect(legAt(leg, 0.7, point)).toEqual(legAt(leg, 0.7));
  });

  it('lo que culebrea vuelve a su sitio al empezar y al acabar, y lo que acelera sale despacio', () => {
    const rocket = outgoingLeg(WEAPONS.bazooka.flight, MUZZLE, 1, 0);
    const still = outgoingLeg({ ...WEAPONS.bazooka.flight, wobble: 0 }, MUZZLE, 1, 0);
    closeTo(legAt(rocket, 1).at, legAt(still, 1).at);
    expect(legAt(rocket, 0.25).at.y).not.toBeCloseTo(legAt(still, 0.25).at.y);
    const bullet = outgoingLeg(WEAPONS.rifle.flight, MUZZLE, 1, 0);
    const early = (leg: typeof rocket) => (legAt(leg, 0.25).at.x - MUZZLE.x) / (legAt(leg, 1).at.x - MUZZLE.x);
    expect(early(rocket)).toBeLessThan(early(bullet));
  });
});
