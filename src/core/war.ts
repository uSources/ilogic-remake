/**
 * La guerra de la Conquista (idea 35 de docs/IDEAS.md, plan en docs/PLAN-CONQUISTA.md): la fachada
 * de `war/`, lo unico que se importa de fuera del nucleo. Como la partida, solo cambia con acciones
 * (`dispatchWar`); esta fachada da las preguntas, la vista de cada bando, la IA (que solo propone),
 * quien juega por la IA (`advanceWar`) y el guardado. Los pasos que cambian la guerra (war/steps.ts)
 * no salen de aqui.
 *
 * | Modulo | Que va |
 * |---|---|
 * | `model` | los tipos: `WarState`, `WarAction`, `WarEvent`, `WarRejection` |
 * | `rules/world` | el mundo, los territorios, los bandos, los equipos y su fuerza |
 * | `rules/supply` | lo unido a la capital (por donde va el tren y donde se reabastece) |
 * | `rules/movement` | caminos, lo que avanza un equipo en un turno y cuanto tarda |
 * | `rules/money` | ingresos, mantenimiento y reabastecer |
 * | `rules/intel` | lo que sabe cada bando de los equipos de los demas |
 * | `rules/battle` | donde hay batalla y si un resultado cuadra con ella |
 * | `rules/victory` | quien gana |
 * | `steps` | lo que cambia la guerra (solo lo usan las acciones y `newWar`) |
 * | `state` | una guerra nueva |
 * | `actions/` | una entrada por accion (`WAR_ACTIONS`) y `dispatchWar` |
 * | `view` | la guerra vista por un bando (`warView`) |
 * | `ai/` | la IA: la siguiente orden de su bando, de su vista |
 * | `runner` | quien juega por la IA (y, hasta la fase 1, resuelve las batallas a los dados) |
 * | `save` | guardar y leer |
 */
export type {
  BattleOutcome,
  FactionId,
  Intel,
  IntelLevel,
  Owner,
  SeenTeam,
  TerritoryId,
  WarAction,
  WarActionKind,
  WarBattle,
  WarEvent,
  WarFaction,
  WarPhase,
  WarRejection,
  WarResult,
  WarState,
  WarTeam,
  WarTeamId,
  WarUnit,
} from './war/model';
export { newWar, WAR_SAVE_VERSION, type NewWarOptions } from './war/state';
export { dispatchWar, isValidWarAction, warActionProblem } from './war/actions/dispatch';
export {
  capitalOf,
  factionOf,
  findTeam,
  neighboursOf,
  ownerOf,
  starsOf,
  strengthOfUnits,
  strengthShareOf,
  teamKindOf,
  teamsAt,
  teamsOf,
  territoriesOf,
  territoryIds,
  territoryOf,
  worldOf,
} from './war/rules/world';
export { isSupplied, suppliedTerritories } from './war/rules/supply';
export { pathBetween, reachThisTurn, stepsThisTurn, turnsTo, type MoveStep } from './war/rules/movement';
export { budgetOf, incomeOf, resupplyPrice, upkeepOf } from './war/rules/money';
export { knownTerritories } from './war/rules/intel';
export { battleAt, teamsOfBattle } from './war/rules/battle';
export { holdsCapital, warWinner } from './war/rules/victory';
export { warView, type WarView } from './war/view';
export { nextWarAction } from './war/ai/plan';
export { advanceWar } from './war/runner';
export { readWarSave, serializeWar, type ReadWarResult, type WarSaveProblem } from './war/save';
