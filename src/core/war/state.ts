/**
 * Una guerra nueva: el mundo de wars.json con sus bandos, sus territorios, los equipos con los que
 * empieza cada uno y las guarniciones de los neutrales. Es el unico sitio que escribe la forma de un
 * `WarState` desde cero (leer una guardada es war/save.ts).
 */
import { entryOf, type FactionDef, type WarContent, type WorldDef } from '../content';
import type { ControllerKind } from '../model';
import type { DeepReadonly } from '../util/freeze';
import type { FactionId, Owner, TerritoryId, WarState } from './model';
import { freshUnits, teamKindOf } from './rules/world';
import { addTeam } from './steps';

/** La version del formato de las guerras guardadas: solo se lee la de ahora (sin migraciones). */
export const WAR_SAVE_VERSION = 1;

export interface NewWarOptions {
  content: WarContent;
  /** Id del mundo de wars.json. */
  world: string;
  /** La semilla de sus dados. */
  seed: number;
  /** Quien juega cada bando, si no el de wars.json (una guerra de la IA contra si misma, para medir). */
  controllers?: Readonly<Record<FactionId, ControllerKind>>;
}

function startingOwners(world: DeepReadonly<WorldDef>): Record<TerritoryId, Owner> {
  const owners: Record<TerritoryId, Owner> = Object.fromEntries(world.territories.map((territory) => [territory.id, null]));
  for (const faction of world.factions) for (const territory of faction.territories) owners[territory] = faction.id;
  return owners;
}

function placeStartingTeams(war: WarState, faction: DeepReadonly<FactionDef>): void {
  for (const team of faction.teams) {
    addTeam(war, { faction: faction.id, kind: team.kind, at: team.at, units: freshUnits(teamKindOf(war, team.kind).units) });
  }
}

export function newWar({ content, world: worldId, seed, controllers = {} }: NewWarOptions): WarState {
  const world = entryOf(content.worlds, worldId, 'mundo');
  const war: WarState = {
    version: WAR_SAVE_VERSION,
    world: world.id,
    turn: 1,
    phase: 'orders',
    factions: world.factions.map((faction) => ({
      id: faction.id,
      controller: controllers[faction.id] ?? faction.controller,
      budget: faction.budget,
      ready: false,
    })),
    owners: startingOwners(world),
    teams: [],
    nextTeamId: 1,
    battles: [],
    intel: Object.fromEntries(world.factions.map((faction) => [faction.id, {}])),
    dice: seed >>> 0,
    winner: null,
    content,
  };
  for (const faction of world.factions) placeStartingTeams(war, faction);
  for (const garrison of world.garrisons) addTeam(war, { faction: null, kind: null, at: garrison.at, units: freshUnits(garrison.units) });
  return war;
}
