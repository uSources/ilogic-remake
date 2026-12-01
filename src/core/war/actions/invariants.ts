/**
 * Lo que queda en orden despues de cualquier accion de la guerra (como las INVARIANTS de la partida):
 * ningun equipo sin unidades y ninguna orden al sitio donde ya esta el equipo. Cada una es una
 * entrada de la lista; `dispatchWar` las repasa todas.
 */
import type { WarEvent, WarState } from '../model';
import { removeTeam } from '../steps';

interface WarInvariant {
  restore(war: WarState): WarEvent[];
}

const NO_EMPTY_TEAMS: WarInvariant = {
  restore(war) {
    const empty = war.teams.filter((team) => team.units.length === 0);
    for (const team of empty) removeTeam(war, team);
    return empty.map((team): WarEvent => ({ kind: 'teamLost', team: team.id }));
  },
};

const NO_ORDERS_TO_HERE: WarInvariant = {
  restore(war) {
    for (const team of war.teams.filter((candidate) => candidate.order === candidate.at)) team.order = null;
    return [];
  },
};

export const WAR_INVARIANTS: readonly WarInvariant[] = [NO_EMPTY_TEAMS, NO_ORDERS_TO_HERE];

export const restoreWarInvariants = (war: WarState): WarEvent[] => WAR_INVARIANTS.flatMap((invariant) => invariant.restore(war));
