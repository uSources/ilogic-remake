/**
 * [CAMBIO] Los refuerzos de los sectores (el modo frente, docs/PLAN-FRENTE.md y docs/PLAN-PULSOS.md,
 * fase 7): un sector conectado da gratis a quien tiene su corazon la unidad que diga su complejo
 * (complexes.json, "gives" de clase "unit"), para que no haga falta acordarse de sacar unidades.
 * - En cuanto se toma (la ronda en que pasa a ser de otro), sin esperar: el premio de tomarlo.
 * - Despues, cada `every` dias, y solo si ya no sigue viva la que dio: asi no llena el mapa de
 *   unidades sin orden (por eso se descarto la fabrica automatica, docs/IDEAS.md).
 * - Sale junto al corazon con la orden de defenderlo, hasta que le den otra.
 * Un sector cortado (`suppliedSectors`) no da nada: cortar al rival le quita refuerzos.
 */
import { entryOf, type ComplexEffectDef, type ComplexType, type UnitType } from '../content';
import { terrainAt } from '../gameContent';
import { manhattan, posOf } from '../geom';
import type { GameEvent, GameState, MapComplex, Pos, TeamId } from '../model';
import { newUnit } from '../rules/lifecycle';
import { canMoveOn, sectorOwner, unitAt, unitById } from '../rules/queries';
import { sectorGrid, suppliedSectors } from '../rules/sectors';
import { giveStandingOrder } from '../squads/standingOrderSteps';
import { holdingKind } from '../squads/standingOrderTypes';
import { minBy } from '../util/pick';
import type { RuleModule } from './hooks';

declare module './hooks' {
  interface RuleModuleIds {
    sectorReinforcements: true;
  }
}

declare module '../model/events' {
  interface ModuleEvents {
    /** Fin de ronda: un sector da su unidad a quien lo tiene (no es una compra: no cuenta como gasto). */
    reinforcement: { actor: null; team: TeamId; uid: number; unitType: string; at: Pos };
  }
}

type UnitEffect = Extract<ComplexEffectDef, { kind: 'unit' }>;

/** La unidad que da el sector de ese complejo (null si no da ninguna). */
const unitEffectOf = (type: ComplexType): Readonly<UnitEffect> | null =>
  type.gives.find((effect): effect is UnitEffect => effect.kind === 'unit') ?? null;

/** Le toca dar otra a `team`: la anterior era de otro (lo acaba de tomar) o ya no vive y han pasado sus dias. */
function isDue(s: GameState, complex: MapComplex, team: TeamId, effect: Readonly<UnitEffect>): boolean {
  const last = complex.reinforcement;
  if (!last || last.team !== team) return true;
  if (unitById(s, last.uid)?.team === team) return false;
  return s.day - last.day >= effect.every;
}

/** La casilla libre de su sector mas cerca del corazon en la que esa unidad puede estar (null si no hay). */
function freeSpotNearHeart(s: GameState, sector: number, heart: Pos, unitType: UnitType): Pos | null {
  const grid = sectorGrid(s);
  if (!grid) return null;
  const spots = [...grid.cells()]
    .filter(({ pos, value }) => value === sector && !unitAt(s, pos) && canMoveOn(unitType.movement, terrainAt(s, pos)))
    .map(({ pos }) => pos);
  return minBy(spots, (pos) => manhattan(pos, heart));
}

/** El sector da su unidad a `team`, si cabe en algun sitio: la saca, le manda defenderlo y lo apunta. */
function reinforce(s: GameState, complex: MapComplex, sector: number, team: TeamId, effect: Readonly<UnitEffect>): GameEvent[] {
  const unitType = entryOf(s.content.units, effect.unit, 'unidad');
  const spot = freeSpotNearHeart(s, sector, complex.heart, unitType);
  if (!spot) return [];
  const unit = newUnit(s, unitType, team, spot);
  giveStandingOrder(s, team, [unit], holdingKind(), posOf(complex.heart));
  complex.reinforcement = { team, uid: unit.uid, day: s.day };
  return [{ kind: 'reinforcement', actor: null, team, uid: unit.uid, unitType: unit.type, at: posOf(spot) }];
}

/** Lo que da un sector esta ronda (nada si no es de nadie, esta cortado, no da unidades o no le toca). */
function sectorReinforcement(s: GameState, complex: MapComplex, sector: number): GameEvent[] {
  const team = sectorOwner(s, complex);
  if (team === null || !suppliedSectors(s, team).has(sector)) return [];
  const effect = unitEffectOf(entryOf(s.content.complexes, complex.type, 'complejo'));
  if (!effect || !isDue(s, complex, team, effect)) return [];
  return reinforce(s, complex, sector, team, effect);
}

/** Cada sector da lo suyo. */
const reinforceSectors = (s: GameState): GameEvent[] =>
  (s.complexes ?? []).flatMap((complex, sector) => sectorReinforcement(s, complex, sector));

export const SECTOR_REINFORCEMENTS: RuleModule = {
  id: 'sectorReinforcements',
  isOn: () => true,
  // Con el dia nuevo ya empezado: cuenta los dias desde la anterior con el de hoy.
  hooks: { roundPhases: [{ id: 'sectorReinforcements', stage: 'newDay', run: reinforceSectors }] },
};
