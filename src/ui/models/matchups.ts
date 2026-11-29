/**
 * Contra que unidades es fuerte una y de cuales tiene que cuidarse, segun lo que se aciertan
 * (`attack.hitChance`). Lo usan la compra de la fabrica y la ficha de cada unidad en Aprender. Puro.
 */
import type { UnitType } from '../../core/content';

/** Contra cuantas unidades se dice que es fuerte o debil, y desde que acierto cuenta. */
export const MATCHUPS_SHOWN = 3;
const GOOD_HIT = 0.5;

/** Lo que acierta `attacker` a `target` (0 si no le puede atacar). */
export const hitOn = (attacker: UnitType, target: UnitType): number => attacker.attack?.hitChance[target.id] ?? 0;

/** Las otras unidades con mas `hit` (al menos GOOD_HIT), de mas a menos. */
function mostHit(units: readonly UnitType[], unitType: UnitType, hit: (other: UnitType) => number): UnitType[] {
  return units
    .filter((other) => other !== unitType && hit(other) >= GOOD_HIT)
    .sort((a, b) => hit(b) - hit(a))
    .slice(0, MATCHUPS_SHOWN);
}

/** Contra que unidades es fuerte: las que mas acierta. */
export const strongAgainst = (units: readonly UnitType[], unitType: UnitType): UnitType[] =>
  mostHit(units, unitType, (target) => hitOn(unitType, target));

/** Contra que unidades es debil: las que mas la aciertan a ella. */
export const weakAgainst = (units: readonly UnitType[], unitType: UnitType): UnitType[] =>
  mostHit(units, unitType, (attacker) => hitOn(attacker, unitType));
