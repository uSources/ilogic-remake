/**
 * Los pasos con los que cambia la guerra: poner y quitar equipos, cambiar el dueño de un territorio,
 * cobrar y pagar, tirar de los dados. Solo los llaman las acciones de la guerra (war/actions/) y quien
 * prepara una guerra nueva (war/state.ts); quien decide (la IA) no los ve (ESLint).
 */
import type { FactionId, Owner, TerritoryId, WarEvent, WarState, WarTeam, WarUnit } from './model';
import { randomStep } from '../util/random';
import { factionOf } from './rules/world';

/** Lo que hace falta para poner un equipo nuevo. */
export interface NewTeam {
  faction: Owner;
  kind: string | null;
  at: TerritoryId;
  units: WarUnit[];
}

export function addTeam(war: WarState, team: NewTeam): WarTeam {
  const added: WarTeam = { id: war.nextTeamId, ...team, wins: 0, order: null, cameFrom: null };
  war.nextTeamId += 1;
  war.teams.push(added);
  return added;
}

export function removeTeam(war: WarState, team: WarTeam): void {
  war.teams = war.teams.filter((other) => other.id !== team.id);
}

export function setOwner(war: WarState, territory: TerritoryId, owner: Owner): WarEvent[] {
  const before = war.owners[territory] ?? null;
  if (before === owner) return [];
  war.owners[territory] = owner;
  return [{ kind: 'territoryTaken', territory, from: before, to: owner }];
}

export function pay(war: WarState, faction: FactionId, price: number): void {
  factionOf(war, faction).budget -= price;
}

export function earn(war: WarState, faction: FactionId, amount: number): void {
  factionOf(war, faction).budget += amount;
}

/** Una tirada de los dados de la guerra (en [0, 1)): avanza `war.dice`, que se guarda con ella. */
export function rollWarDice(war: WarState): number {
  const step = randomStep(war.dice);
  war.dice = step.next;
  return step.value;
}
