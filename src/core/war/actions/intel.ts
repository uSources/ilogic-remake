/**
 * Pagar por saber (decidido, idea 35 de docs/IDEAS.md): reconocer un territorio da todas sus
 * unidades; espiarlo, ademas, su veteranía y adonde van. Lo que se sabe se apunta con su turno.
 */
import type { FactionId, IntelLevel, TerritoryId, WarEvent, WarRejection, WarState } from '../model';
import { snapshotOf } from '../rules/intel';
import { budgetOf } from '../rules/money';
import { isTerritory, ownerOf } from '../rules/world';
import { pay } from '../steps';
import type { WarActionDefinition } from './definition';

function intelProblem(war: WarState, faction: FactionId, territory: TerritoryId, price: number): WarRejection | null {
  if (!isTerritory(war, territory)) return 'unknownTerritory';
  if (ownerOf(war, territory) === faction) return 'yourTerritory';
  return budgetOf(war, faction) >= price ? null : 'noMoney';
}

function learn(war: WarState, faction: FactionId, territory: TerritoryId, level: IntelLevel, price: number): WarEvent[] {
  pay(war, faction, price);
  const known = (war.intel[faction] ??= {});
  known[territory] = snapshotOf(war, faction, territory, level);
  return [{ kind: 'scouted', faction, territory, level, price }];
}

export const scout: WarActionDefinition<'scout'> = {
  phase: 'orders',
  validate: (war, faction, action) => intelProblem(war, faction, action.territory, war.content.rules.scoutPrice),
  apply: (war, faction, action) => learn(war, faction, action.territory, 'scouted', war.content.rules.scoutPrice),
};

export const spy: WarActionDefinition<'spy'> = {
  phase: 'orders',
  validate: (war, faction, action) => intelProblem(war, faction, action.territory, war.content.rules.spyPrice),
  apply: (war, faction, action) => learn(war, faction, action.territory, 'spied', war.content.rules.spyPrice),
};
