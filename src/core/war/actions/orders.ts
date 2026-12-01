/**
 * Las ordenes de un turno de guerra: reclutar en el cuartel general, reabastecer, mandar un equipo a
 * un territorio (moverse o atacar) y quitarle la orden.
 */
import { findEntry } from '../../content';
import type { FactionId, WarRejection, WarState, WarTeamId } from '../model';
import { isMobile, pathBetween, type MobileTeam } from '../rules/movement';
import { budgetOf, resupplyPrice } from '../rules/money';
import { suppliedTerritories } from '../rules/supply';
import { holdsCapital } from '../rules/victory';
import { capitalOf, findTeam, freshUnits, isTerritory, teamKindOf } from '../rules/world';
import { addTeam, pay } from '../steps';
import type { WarActionDefinition } from './definition';

/** Por que un equipo no es de este bando para mandarle algo (null = lo es). */
function ownTeamProblem(war: WarState, faction: FactionId, id: WarTeamId): WarRejection | null {
  const team = findTeam(war, id);
  if (!team) return 'unknownTeam';
  return team.faction === faction && isMobile(team) ? null : 'notYourTeam';
}

/** El equipo, que ya se ha comprobado con `ownTeamProblem`. */
function ownTeam(war: WarState, id: WarTeamId): MobileTeam {
  const team = findTeam(war, id);
  if (!team || !isMobile(team)) throw new Error(`El equipo ${id} no es de ningun bando en la guerra`);
  return team;
}

export const recruit: WarActionDefinition<'recruit'> = {
  phase: 'orders',
  validate(war, faction, action) {
    if (!findEntry(war.content.teamKinds, action.teamKind)) return 'unknownTeamKind';
    if (!holdsCapital(war, faction)) return 'capitalLost';
    return budgetOf(war, faction) >= teamKindOf(war, action.teamKind).price ? null : 'noMoney';
  },
  apply(war, faction, action) {
    const kind = teamKindOf(war, action.teamKind);
    const at = capitalOf(war, faction);
    pay(war, faction, kind.price);
    const team = addTeam(war, { faction, kind: kind.id, at, units: freshUnits(kind.units) });
    return [{ kind: 'recruited', faction, team: team.id, teamKind: kind.id, at, price: kind.price }];
  },
};

export const resupply: WarActionDefinition<'resupply'> = {
  phase: 'orders',
  validate(war, faction, action) {
    const problem = ownTeamProblem(war, faction, action.team);
    if (problem) return problem;
    const team = ownTeam(war, action.team);
    if (!suppliedTerritories(war, faction).has(team.at)) return 'notSupplied';
    const price = resupplyPrice(war, team);
    if (price === 0) return 'fullStrength';
    return budgetOf(war, faction) >= price ? null : 'noMoney';
  },
  apply(war, faction, action) {
    const team = ownTeam(war, action.team);
    const price = resupplyPrice(war, team);
    pay(war, faction, price);
    team.units = freshUnits(teamKindOf(war, team.kind).units);
    return [{ kind: 'resupplied', faction, team: team.id, price }];
  },
};

export const order: WarActionDefinition<'order'> = {
  phase: 'orders',
  validate(war, faction, action) {
    const problem = ownTeamProblem(war, faction, action.team);
    if (problem) return problem;
    if (!isTerritory(war, action.to)) return 'unknownTerritory';
    const team = ownTeam(war, action.team);
    if (team.at === action.to) return 'alreadyThere';
    return pathBetween(war, team.at, action.to) ? null : 'unreachable';
  },
  apply(war, faction, action) {
    ownTeam(war, action.team).order = action.to;
    return [{ kind: 'ordered', faction, team: action.team, to: action.to }];
  },
};

export const cancelOrder: WarActionDefinition<'cancelOrder'> = {
  phase: 'orders',
  validate(war, faction, action) {
    return ownTeamProblem(war, faction, action.team) ?? (ownTeam(war, action.team).order === null ? 'noOrder' : null);
  },
  apply(war, faction, action) {
    ownTeam(war, action.team).order = null;
    return [{ kind: 'orderCancelled', faction, team: action.team }];
  },
};
