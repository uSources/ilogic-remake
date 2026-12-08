/**
 * Modelo de datos de una partida: solo tipos, sin dependencias. Es la capa de
 * abajo del nucleo: todo lo demas (contenido, reglas, IA, guardado) la importa y ella no importa nada.
 */
export type { Pos } from './geometry';
export type { ControllerKind, TeamId, TeamState } from './team';
export type { DefeatReason, TeamFall } from './defeat';
export type { Unit, UnitTurnState } from './unit';
export type { Building } from './building';
export type { MapComplex, SectorReinforcement } from './complex';
export type {
  StandingOrder,
  StandingOrderKind,
  StandingOrderKinds,
  StandingOrderMoment,
  TurnEndOrder,
  TurnEndOrderKind,
} from './standingOrder';
export type { Squad } from './squad';
export type { UndoableMove } from './undo';
export type { EndReason, GameModeId, MatchResult, VictoryRuleId } from './match';
export type { WeatherState } from './weather';
export type { Objective, ObjectiveGoal, ObjectiveStatus } from './objective';
export type {
  CombatInfo,
  GameEvent,
  GameEventKind,
  AttackEventBase,
  AttackPartsFitEvent,
  IncomeSource,
  IncomeSources,
  CoreGameEvent,
  ModuleEvent,
  ModuleEvents,
  ModuleEventsAreNew,
  GameEventOf,
  Healing,
  SquadChange,
  StandingOrderEnd,
  Interruption,
  InterruptionKind,
  InterruptionKinds,
} from './events';
export type {
  ActionPlan,
  ActionRejection,
  ArmyLimit,
  ArmyLimits,
  ProductionBlock,
  ProductionBlocks,
  ActionResult,
  GameAction,
  GameActionKind,
  GameActionOf,
} from './actions';
export type { BuildingLayoutId, DamageModelId, MatchSettings } from './settings';
export type { TeamStats } from './stats';
export type { GameSetup, GameState, MatchContent, MatchRuleset, SavedGameState } from './state';
export type { Dice, Rng } from './random';
export type { AttackRecord, AttackRecordParts, CriticalKind, DamageModel, Engagement, Fighter } from './combat';
export type { RoundReport, RoundReportParts } from './roundReport';
export type {
  ActionDefinition,
  ActionDispatcher,
  ActionRegistry,
  CompositeActionDefinition,
  CompositeActionKind,
  CompositeActionRegistry,
  PlainActionKind,
  PlainActionRegistry,
} from './actionRegistry';
