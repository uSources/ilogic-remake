/**
 * Guardar y leer una guerra. Se guarda todo menos el contenido (lo da quien la lee, como en la
 * partida). Solo se lee el formato de ahora (`WAR_SAVE_VERSION`, sin migraciones): una guardada de
 * antes se descarta. Lo que llega de fuera se comprueba pieza a pieza antes de usarlo.
 */
import { findEntry, type WarContent } from '../content';
import { MAX_LIFE } from '../data';
import { isRandomState } from '../util/random';
import { isInt, isObject, isUid } from '../util/validation';
import type { FactionId, Intel, Owner, SeenTeam, TerritoryId, WarBattle, WarFaction, WarPhase, WarState, WarTeam, WarUnit } from './model';
import { WAR_SAVE_VERSION } from './state';

/** Una guerra guardada: todo menos el contenido. */
type SavedWar = Omit<WarState, 'content'>;

export type WarSaveProblem = 'notJson' | 'badVersion' | 'unknownWorld' | 'badShape';
export type ReadWarResult = { ok: true; war: WarState } | { ok: false; error: WarSaveProblem };

export function serializeWar(war: WarState): string {
  const { content: _content, ...saved } = war;
  return JSON.stringify(saved satisfies SavedWar);
}

/** Lo que vale en una guerra de un mundo: sus bandos, sus territorios, los tipos de equipo y de unidad. */
interface SaveContext {
  factions: ReadonlySet<FactionId>;
  territories: ReadonlySet<TerritoryId>;
  content: WarContent;
}

const PHASES: readonly WarPhase[] = ['orders', 'battles', 'over'];
const CONTROLLERS = ['human', 'ai'];
const INTEL_LEVELS = ['patrol', 'scouted', 'spied'];
const MAX_AMOUNT = Number.MAX_SAFE_INTEGER;

const isListOf = <T>(value: unknown, isItem: (item: unknown) => item is T): value is T[] => Array.isArray(value) && value.every(isItem);
const isRecordOf = <T>(value: unknown, isItem: (item: unknown) => item is T): value is Record<string, T> =>
  isObject(value) && !Array.isArray(value) && Object.values(value).every(isItem);
const isOneOf = <T extends string>(value: unknown, options: readonly T[]): value is T =>
  typeof value === 'string' && (options as readonly string[]).includes(value);

const isIn = (value: unknown, members: ReadonlySet<string>): value is string => typeof value === 'string' && members.has(value);

const isUnit = (ctx: SaveContext, value: unknown): value is WarUnit =>
  isObject(value) && typeof value.type === 'string' && Object.hasOwn(ctx.content.unitCosts, value.type) && isInt(value.life, 1, MAX_LIFE);
const isOwner = (ctx: SaveContext, value: unknown): value is Owner => value === null || isIn(value, ctx.factions);
const isPlace = (ctx: SaveContext, value: unknown): value is TerritoryId => isIn(value, ctx.territories);
const isPlaceOrNull = (ctx: SaveContext, value: unknown): value is TerritoryId | null => value === null || isPlace(ctx, value);
const isTeamKind = (ctx: SaveContext, value: unknown): value is string | null =>
  value === null || (typeof value === 'string' && findEntry(ctx.content.teamKinds, value) !== undefined);

function isTeam(ctx: SaveContext, value: unknown): value is WarTeam {
  if (!isObject(value) || !isUid(value.id) || !isOwner(ctx, value.faction) || !isTeamKind(ctx, value.kind)) return false;
  if (!isPlace(ctx, value.at) || !isPlaceOrNull(ctx, value.order) || !isPlaceOrNull(ctx, value.cameFrom)) return false;
  return isInt(value.wins, 0, MAX_AMOUNT) && isListOf(value.units, (unit) => isUnit(ctx, unit));
}

const isFaction = (ctx: SaveContext, value: unknown): value is WarFaction =>
  isObject(value) &&
  isIn(value.id, ctx.factions) &&
  isOneOf(value.controller, CONTROLLERS) &&
  isInt(value.budget, -MAX_AMOUNT, MAX_AMOUNT) &&
  typeof value.ready === 'boolean';

const isBattle = (ctx: SaveContext, value: unknown): value is WarBattle =>
  isObject(value) && isPlace(ctx, value.territory) && isOwner(ctx, value.holder) && isListOf(value.teams, isUid);

function isSeenTeam(ctx: SaveContext, value: unknown): value is SeenTeam {
  if (!isObject(value) || !isOwner(ctx, value.faction) || !isTeamKind(ctx, value.kind) || !isInt(value.size, 0, MAX_AMOUNT)) return false;
  const unitsOk = value.units === null || isListOf(value.units, (unit) => isUnit(ctx, unit));
  return unitsOk && (value.wins === null || isInt(value.wins, 0, MAX_AMOUNT)) && isPlaceOrNull(ctx, value.order);
}

const isIntel = (ctx: SaveContext, value: unknown): value is Intel =>
  isObject(value) &&
  isInt(value.turn, 1, MAX_AMOUNT) &&
  isOneOf(value.level, INTEL_LEVELS) &&
  isListOf(value.teams, (team) => isSeenTeam(ctx, team));

const hasAllKeys = (record: Record<string, unknown>, keys: ReadonlySet<string>): boolean =>
  Object.keys(record).length === keys.size && Object.keys(record).every((key) => keys.has(key));

/** Las piezas de una guerra guardada, cada una con lo que tiene que cumplir. */
function hasWarShape(ctx: SaveContext, saved: Record<string, unknown>): saved is SavedWar {
  const owners = saved.owners;
  const intel = saved.intel;
  if (!isRecordOf(owners, (owner) => isOwner(ctx, owner)) || !hasAllKeys(owners, ctx.territories)) return false;
  if (!isRecordOf(intel, (known) => isRecordOf(known, (entry) => isIntel(ctx, entry))) || !hasAllKeys(intel, ctx.factions)) return false;
  const piecesOk =
    isInt(saved.turn, 1, MAX_AMOUNT) &&
    isOneOf(saved.phase, PHASES) &&
    isListOf(saved.factions, (faction) => isFaction(ctx, faction)) &&
    isListOf(saved.teams, (team) => isTeam(ctx, team)) &&
    isUid(saved.nextTeamId) &&
    isListOf(saved.battles, (battle) => isBattle(ctx, battle)) &&
    isRandomState(saved.dice);
  return piecesOk && (saved.winner === null || isIn(saved.winner, ctx.factions));
}

/** Lo que tiene que cuadrar entre piezas: cada bando una vez y los ids de los equipos por debajo del contador. */
function piecesAgree(saved: SavedWar, ctx: SaveContext): boolean {
  const factionIds = saved.factions.map((faction) => faction.id);
  const sameFactions = factionIds.length === ctx.factions.size && new Set(factionIds).size === ctx.factions.size;
  const teamIds = saved.teams.map((team) => team.id);
  const idsOk = new Set(teamIds).size === teamIds.length && teamIds.every((id) => id < saved.nextTeamId);
  return sameFactions && idsOk;
}

export function readWarSave(json: string, content: WarContent): ReadWarResult {
  const value = parseJson(json);
  if (!isObject(value) || Array.isArray(value)) return { ok: false, error: 'notJson' };
  if (value.version !== WAR_SAVE_VERSION) return { ok: false, error: 'badVersion' };
  const world = typeof value.world === 'string' ? findEntry(content.worlds, value.world) : undefined;
  if (!world) return { ok: false, error: 'unknownWorld' };
  const ctx: SaveContext = {
    factions: new Set(world.factions.map((faction) => faction.id)),
    territories: new Set(world.territories.map((territory) => territory.id)),
    content,
  };
  if (!hasWarShape(ctx, value) || !piecesAgree(value, ctx)) return { ok: false, error: 'badShape' };
  return { ok: true, war: { ...value, content } };
}

function parseJson(json: string): unknown {
  try {
    return JSON.parse(json) as unknown;
  } catch {
    return null;
  }
}
