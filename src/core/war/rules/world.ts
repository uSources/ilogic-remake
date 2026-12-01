/**
 * Preguntas sobre el mundo de una guerra y sus equipos: de quien es cada cosa, quien es vecino de
 * quien, lo que vale un equipo. Solo preguntan: no cambian la guerra.
 */
import { MAX_LIFE } from '../../data';
import { entryOf, type TeamKindDef, type TerritoryDef, type WorldDef } from '../../content';
import type { DeepReadonly } from '../../util/freeze';
import type { FactionId, Owner, TerritoryId, WarFaction, WarState, WarTeam, WarTeamId, WarUnit } from '../model';

export const worldOf = (war: WarState): DeepReadonly<WorldDef> => entryOf(war.content.worlds, war.world, 'mundo');

export function territoryOf(war: WarState, id: TerritoryId): DeepReadonly<TerritoryDef> {
  const territory = worldOf(war).territories.find((candidate) => candidate.id === id);
  if (!territory) throw new Error(`El territorio "${id}" no existe en el mundo ${war.world}`);
  return territory;
}

export const isTerritory = (war: WarState, value: unknown): value is TerritoryId =>
  typeof value === 'string' && worldOf(war).territories.some((territory) => territory.id === value);

export const territoryIds = (war: WarState): TerritoryId[] => worldOf(war).territories.map((territory) => territory.id);

export const neighboursOf = (war: WarState, id: TerritoryId): readonly TerritoryId[] => territoryOf(war, id).neighbours;

export const areNeighbours = (war: WarState, a: TerritoryId, b: TerritoryId): boolean => neighboursOf(war, a).includes(b);

export const ownerOf = (war: WarState, id: TerritoryId): Owner => war.owners[id] ?? null;

export const findFaction = (war: WarState, id: FactionId): WarFaction | undefined => war.factions.find((faction) => faction.id === id);

export function factionOf(war: WarState, id: FactionId): WarFaction {
  const faction = findFaction(war, id);
  if (!faction) throw new Error(`El bando "${id}" no esta en la guerra`);
  return faction;
}

/** La capital de un bando (la de wars.json: no cambia aunque la pierda). */
export function capitalOf(war: WarState, faction: FactionId): TerritoryId {
  const definition = worldOf(war).factions.find((candidate) => candidate.id === faction);
  if (!definition) throw new Error(`El bando "${faction}" no esta en el mundo ${war.world}`);
  return definition.capital;
}

/** Dos dueños son enemigos si son distintos: los neutrales defienden lo suyo de todos. */
export const areHostile = (a: Owner, b: Owner): boolean => a !== b;

export const teamKindOf = (war: WarState, kind: string): DeepReadonly<TeamKindDef> =>
  entryOf(war.content.teamKinds, kind, 'tipo de equipo');

export const findTeam = (war: WarState, id: WarTeamId): WarTeam | undefined => war.teams.find((team) => team.id === id);

export const teamsAt = (war: WarState, territory: TerritoryId): WarTeam[] => war.teams.filter((team) => team.at === territory);

export const teamsOf = (war: WarState, faction: FactionId): WarTeam[] => war.teams.filter((team) => team.faction === faction);

/** Territorios de un bando. */
export const territoriesOf = (war: WarState, faction: FactionId): TerritoryId[] =>
  territoryIds(war).filter((id) => ownerOf(war, id) === faction);

/** Estrellas de un equipo (0 a las que tenga `starsAt`). */
export const starsOf = (war: WarState, team: Pick<WarTeam, 'wins'>): number =>
  war.content.rules.starsAt.filter((wins) => team.wins >= wins).length;

/** Lo que vale una unidad, por su vida: la fuerza que aporta. */
const unitStrength = (war: WarState, unit: WarUnit): number => ((war.content.unitCosts[unit.type] ?? 0) * unit.life) / MAX_LIFE;

/** La fuerza de unas unidades: lo que valen, por su vida. */
export const strengthOfUnits = (war: WarState, units: readonly WarUnit[]): number =>
  units.reduce((sum, unit) => sum + unitStrength(war, unit), 0);

/** Lo que vale un equipo entero (su tipo, con todas y a toda vida); una guarnicion, lo que tiene. */
export function fullStrengthOf(war: WarState, team: WarTeam): number {
  if (team.kind === null) return strengthOfUnits(war, team.units);
  return strengthOfUnits(war, freshUnits(teamKindOf(war, team.kind).units));
}

/** Que parte de su fuerza le queda (1 = entero). */
export const strengthShareOf = (war: WarState, team: WarTeam): number =>
  strengthOfUnits(war, team.units) / Math.max(1, fullStrengthOf(war, team));

/** Unidades nuevas, a toda vida. */
export const freshUnits = (types: readonly string[]): WarUnit[] => types.map((type) => ({ type, life: MAX_LIFE }));
