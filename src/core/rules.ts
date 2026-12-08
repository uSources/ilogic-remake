/**
 * Reglas del juego (portadas de Ilogic.java, Unit.java y Building.java).
 * Funciones sobre GameState, sin nada de la vista, que preguntan y calculan: que puede hacer cada
 * unidad, hasta donde llega, cuanto acierta... Los modulos de `rules/` tienen tambien los pasos que
 * cambian la partida (`advanceCapture`, `mergeInto`, `earn`, `endRound`...), pero esos solo los
 * llaman el `apply` de las acciones (core/actions.ts, `dispatch`), los pasos de ronda y de turno y
 * las `INVARIANTS` (`APPLY_STEPS` en eslint.config.js): esta fachada solo da lo que pregunta (lo
 * comprueba tests/layers.test.ts). Las herramientas y los tests que preparan una partida a mano
 * ponen sus unidades con `newUnit` de core/measure.ts.
 * Las desviaciones respecto al original estan marcadas con [CAMBIO].
 *
 * Este fichero solo reune lo publico de los modulos de `rules/` (uno por tema) para que se pueda
 * importar todo de un sitio, como siempre. Dentro de `src/core`, mejor importar del modulo concreto
 * (menos acoplamiento y sin ciclos). Mapa de modulos (de abajo arriba; cada uno solo usa los de antes):
 *
 * | Modulo | Que va |
 * |---|---|
 * | `queries` | que hay en una casilla, por donde se anda, unidades de un equipo, pasajeros |
 * | `unitTurn` | el turno de cada unidad: que le queda por hacer y como se gasta |
 * | `funds` | el dinero: cobrar, pagar y el tope (lo usan las acciones y el fin de ronda; no sale de aqui) |
 * | `visibility` | vision y niebla |
 * | `capture` | puntos de captura, capturas a medias, capturar, su evento |
 * | `lifecycle` | crear, quitar y limpiar unidades |
 * | `movementProfile` | como se mueve cada tipo: por donde, lo que cuesta cada casilla, lo que puede gastar |
 * | `passage` | lo que hacen las demas unidades: por donde no se pasa, por donde sin pararse, donde hay que pararse (las `passRules` de los modulos; `passBlockers` y `letsAlliesThrough` para medir) |
 * | `movement` | cada paso (`stepAllowed`), alcance (`moveRange`), caminos (`plannedPath`, `validPath`, `approachPath`) y el paso hacia algo (`stepToward`) |
 * | `distance` | pasos por tierra sin limite (`distanceMap`), el origen mas barato de varios (`nearestSources`) y lo que corta el paso al medir (`Blockers`) |
 * | `traverse` | recorrer de verdad un camino (`traverse`, `moveAlong`): lo corta el primer `pathInterruptions` de los modulos (la emboscada); el suceso de mover |
 * | `travel` | viajes de varios turnos (usa `movement`) |
 * | `engagement` | un combate como pregunta: quien, a quien, desde donde y con que vida (`engagement`) |
 * | `weapons` | lo que dice el arma de cada tipo: a que distancias llega y a quien le hace daño |
 * | `attackRecord` | lo que se apunta de un ataque mientras se resuelve (`AttackRecord`) |
 * | `combat` | desde donde y a quien se dispara (`fireOrigins`, `attackTargets`), proteccion, acierto (`HIT_MODIFIERS` y los de los modulos: veterania, flanqueo, clima...), quien contraataca (`counterRules`), tirada |
 * | `forecast` | prevision de combate, zona de amenaza |
 * | `transport` | unir, subir y bajar de transportes |
 * | `supply` | a quien se puede reparar, y repararlas |
 * | `economy` | ingresos, mantenimiento, limite del ejercito, comprar |
 * | `production` | como sacan unidades los edificios: el puerto que elige el modo (`Production`; comprar, `PURCHASE`); la de la partida, `productionOf` de `economy` |
 * | `round` | fin de ronda |
 * | `undo` | los movimientos que se pueden deshacer (`undoableMoves`): apuntarlos, olvidarlos y por que no se puede |
 * | `falls` | si un equipo ha caido y por que (`currentDefeat`, `isDefeated`) y cuando cayo (`fallOf`; lo apunta `recordFalls`, su invariante) |
 * | `invariants` | lo que se deja en orden tras cada accion y cada ronda (`INVARIANTS`, `restoreInvariants`) |
 * | `victory` | como acaba la partida (`VICTORY_RULES`, `matchResult`), derrota de un equipo, puntos, objetivo de mision |
 * | `turnOrder` | quien juega y en que orden (los derrotados ya no) |
 */
export {
  unitById,
  unitAt,
  buildingAt,
  occupancy,
  canWalk,
  isWalkable,
  teamUnits,
  freeSlot,
  cargoUnits,
  movementOf,
  canMoveOn,
  terrainMoveCost,
  isEnemyHq,
  buildingsOf,
} from './rules/queries';
export { canActNow, canMoveNow, canStillAct, canStillFire, canStillMove, isUnitTurnState, UNIT_TURN_STATES } from './rules/unitTurn';
export { visionOf, visibility, visibleFoeAt, visibleFoes, isShownTo, isVisibleFoe, sightOf, type Sight } from './rules/visibility';
export {
  autoCapturers,
  capturePointsOf,
  captureStrength,
  captureProgress,
  canCapture,
  canCaptureAt,
  captureBlockAt,
  captureEvent,
  type CaptureBlock,
  type CaptureProgress,
  type CaptureResult,
} from './rules/capture';
export {
  moveRulesOf,
  stepAllowed,
  moveRange,
  canReach,
  reachableTiles,
  reachableTilesWithCost,
  pathTo,
  validPath,
  stepToward,
  overGroundTo,
  straightTo,
  type Approach,
  plannedPath,
  approachPath,
  type MoveRange,
  type MoveRules,
  type ReachableTile,
  type Step,
  type StepKind,
} from './rules/movement';
export { moveEvent, endsInterrupted, type Traversal } from './rules/traverse';
export {
  distanceMap,
  nearestSources,
  noBlockers,
  terrainEnterCost,
  unitsBlock,
  type Blockers,
  type DistanceMap,
  type EnterCost,
  type NearestSources,
} from './rules/distance';
export { movementProfile, terrainAccess, pathCost, type MovementProfile, type TerrainAccess } from './rules/movementProfile';
export { letsAlliesThrough, passBlockers, surroundingsOf, type Surroundings, type TileOccupancy } from './rules/passage';
export {
  fireOrigins,
  attackTargets,
  attackProblem,
  targetProblem,
  tileProtection,
  hitChance,
  hitModifiersOf,
  expectedDamage,
  canCounter,
  HIT_MODIFIERS,
  criticalOf,
} from './rules/combat';
export { RULE_MODULES, rulesetFor, gameModulesFor } from './ruleModules/registry';
export { isRuleOn, hooksOf, damageModelOf, resolveRuleset, type Ruleset, type HookOf } from './ruleModules/ruleset';
export type {
  CombatStage,
  CombatStep,
  CounterRule,
  HitModifier,
  CoverPiercing,
  IncomePart,
  IncomeRule,
  RoundPhase,
  RoundReportPart,
  RoundStage,
  RuleHooks,
  RuleModule,
  RuleModuleId,
  RuleModuleIds,
  PassRule,
  Passage,
  PathInterruption,
  StopRule,
} from './ruleModules/hooks';
export { RANK_KILLS, rank } from './rules/rank';
export { flankBonusFor } from './ruleModules/flank';
export { abilitiesOf } from './ruleModules/abilities';
export { MELEE_COUNTER } from './ruleModules/counterattack';
export { inAttackRange, canDamage, basePower } from './rules/weapons';
export { fallenIn } from './rules/attackRecord';
export type { AttackRecord, AttackRecordParts, DamageModel, Engagement, Fighter } from './model';
export { engagement, fighterOf, reversed, type EngagementOptions } from './rules/engagement';
export { combatForecast, threatMap, unitThreat, attackZone, type CombatForecast } from './rules/forecast';
export { boundedDistribution, DAMAGE_MODELS, DAMAGE_MODEL_IDS, damageModelFor, SHOT_BY_SHOT, spreadAround } from './damage';
export { mergeTargets, mergeProblem, loadTargets, loadProblem, unloadTiles, unloadProblem } from './rules/transport';
export { canRepair, canSupply } from './rules/supply';
export { isCutOff, sectorGrid, sectorMap, suppliedSectors, type SectorMap } from './rules/sectors';
export { reinforcementDay, sectorUnitOf, type SectorUnit } from './rules/reinforcements';
export { sectorOwner } from './rules/queries';
export {
  commandUsed,
  armyLimit,
  hasFullArmy,
  usesCommandPoints,
  commandPointsCap,
  upkeepOf,
  incomeFrom,
  incomeOf,
  projectedIncome,
  buildingIncome,
  buyOptions,
  canBuyAt,
  buyProblem,
  killReward,
  productionBlock,
  productionOf,
  ARMY_LIMITS,
  type BuyOption,
} from './rules/economy';
export type { ArmyLimitRule } from './ruleModules/hooks';
export type { ArmyLimit, ArmyLimits } from './model';
export { PURCHASE, type Production, type ProductionShortage } from './rules/production';
export type { RoundReport, RoundReportParts } from './model';
export type { WeatherChange } from './weather';
export { unhealable, roundReport, ROUND_PHASES, ROUND_REPORT_PARTS, ROUND_STAGES, roundPhasesOf } from './rules/round';
export { INVARIANTS, type Invariant } from './rules/invariants';
export { lastUndoableMove } from './rules/undo';
export {
  currentDefeat,
  fallenSince,
  fallOf,
  isDefeated,
  isDefeatReason,
  lastFallen,
  lastFallOrder,
  mainFall,
  type FallenTeam,
} from './rules/falls';
export {
  score,
  allianceScore,
  rivalScore,
  dayLimitReached,
  decidingFall,
  isMatchOver,
  isWinner,
  outcomeFor,
  type MatchOutcome,
  matchResult,
  standingTeams,
  objectiveProgress,
  VICTORY_RULES,
  type VictoryRule,
} from './rules/victory';
export { nextTurn, takesTurn, type NextTurn } from './rules/turnOrder';
export { areEnemies, isOnMap, isAlive, canFight, isCapturer, isRangedType } from './util/predicates';
