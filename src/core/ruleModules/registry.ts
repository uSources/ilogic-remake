/**
 * Los modulos de reglas del juego y cuales lleva cada partida (`rulesetFor`). Un modulo nuevo es su
 * fichero en esta carpeta (lo que aporta a cada lista: `RuleHooks`) y su entrada en `RULE_MODULES`
 * (o en `MODE_RULE_MODULES`, si es solo de un modo del juego); las reglas que miran esas listas no
 * cambian. Las reglas no importan esto: preguntan a `GameState.ruleset` (ruleset.ts).
 */
import type { GameModeId, MatchSettings, ModuleEventsAreNew } from '../model';
import type { GameMode } from '../modes';
import { ABILITIES } from './abilities';
import { AMBUSH } from './ambush';
import { BOUNTY } from './bounty';
import { BUILDING_INCOME } from './buildingIncome';
import { COMMAND_POINTS } from './commandPoints';
import { ELEVATION } from './elevation';
import { COUNTERATTACK } from './counterattack';
import { CRITICAL } from './critical';
import { FLANK } from './flank';
import { FOREST_HIDES } from './forestHides';
import type { RuleModule, RuleModuleId } from './hooks';
import { resolveRuleset, type Ruleset } from './ruleset';
import { NO_FOG } from './noFog';
import { NO_HEAL_UNDER_FIRE } from './noHealUnderFire';
import { PASS_ALLIES } from './passAllies';
import { RELIEF } from './relief';
import { ROUT } from './rout';
import { SECTOR_REINFORCEMENTS } from './sectorReinforcements';
import { SECTOR_RESERVE } from './sectorReserve';
import { SECTOR_SUPPLY } from './sectorSupply';
import { TERRAIN_COST } from './terrainCost';
import { UPKEEP } from './upkeep';
import { VETERANCY } from './veterancy';
import { WEATHER } from './weather';

/**
 * Todos los modulos, en orden: lo que aportan a una lista va en este orden (en el acierto importa
 * por el redondeo de coma flotante: las partidas de referencia lo notarian).
 */
export const RULE_MODULES: readonly RuleModule[] = [
  ABILITIES,
  VETERANCY,
  FLANK,
  WEATHER,
  BUILDING_INCOME,
  UPKEEP,
  COMMAND_POINTS,
  ROUT,
  NO_HEAL_UNDER_FIRE,
  NO_FOG,
  FOREST_HIDES,
  TERRAIN_COST,
  PASS_ALLIES,
  AMBUSH,
  COUNTERATTACK,
  BOUNTY,
  ELEVATION,
  RELIEF,
  CRITICAL,
];

/**
 * Los modulos que son solo de un modo del juego (GAME_MODES), detras de los de todos. Van aqui y no
 * en el modo (`GameMode.ruleModules`, para los modos de fuera) porque los modulos tiran de las reglas
 * y las reglas leen el modo: GAME_MODES no los puede importar sin un ciclo.
 */
export const MODE_RULE_MODULES: Partial<Record<GameModeId, readonly RuleModule[]>> = {
  front: [SECTOR_RESERVE, SECTOR_SUPPLY, SECTOR_REINFORCEMENTS],
};

/**
 * Los modulos de reglas de una partida de ese modo con esos ajustes: los del juego (RULE_MODULES), los
 * de su modo (MODE_RULE_MODULES) y los que trae el modo (`GameMode.ruleModules`), los que se enchufen
 * con esos ajustes. Se resuelve una vez por partida (newGameState, readSave, changeSettings) y se
 * guarda en `GameState.ruleset`.
 */
export function rulesetFor(mode: GameMode, settings: Readonly<MatchSettings>): Ruleset {
  const modules = [...RULE_MODULES, ...(MODE_RULE_MODULES[mode.id] ?? []), ...(mode.ruleModules ?? [])];
  return resolveRuleset(modules, settings, mode);
}

/**
 * Los modulos del juego que van con estos ajustes. Solo para lo que no tiene partida (la ayuda del
 * menu): con partida, `s.ruleset` (isRuleOn), que sabe tambien de los modulos de su modo.
 */
export const gameModulesFor = (settings: Readonly<MatchSettings>): RuleModuleId[] =>
  RULE_MODULES.filter((module) => module.isOn(settings)).map((module) => module.id);

/** Ningun modulo usa para sus sucesos el tipo de uno de siempre: si alguno lo hiciera, esto no compila. */
export const MODULE_EVENTS_ARE_NEW: ModuleEventsAreNew = true;
