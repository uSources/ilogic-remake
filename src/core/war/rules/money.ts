/**
 * El dinero de la guerra (decidido, idea 35 de docs/IDEAS.md): cada territorio da presupuesto por
 * turno (las capitales, mucho mas) y cada equipo cuesta mantenimiento. Reabastecer un equipo cuesta
 * la parte de su precio que le falta.
 */
import type { FactionId, WarState, WarTeam } from '../model';
import { strengthShareOf, teamKindOf, teamsOf, territoriesOf, territoryOf } from './world';

/** Los precios se redondean a cientos hacia arriba (como los de la tienda). */
const PRICE_STEP = 100;
const roundedPrice = (amount: number): number => Math.ceil(amount / PRICE_STEP) * PRICE_STEP;

/** Lo que da a un bando cada turno lo que tiene. */
export const incomeOf = (war: WarState, faction: FactionId): number =>
  territoriesOf(war, faction).reduce((sum, territory) => sum + territoryOf(war, territory).income, 0);

const teamUpkeep = (war: WarState, team: WarTeam): number => (team.kind === null ? 0 : teamKindOf(war, team.kind).upkeep);

/** Lo que cuestan cada turno los equipos de un bando. */
export const upkeepOf = (war: WarState, faction: FactionId): number =>
  teamsOf(war, faction).reduce((sum, team) => sum + teamUpkeep(war, team), 0);

/** Lo que cuesta dejar un equipo entero otra vez: la parte de su precio que le falta (0 si esta entero o es una guarnicion). */
export function resupplyPrice(war: WarState, team: WarTeam): number {
  if (team.kind === null) return 0;
  const missing = Math.max(0, 1 - strengthShareOf(war, team));
  return roundedPrice(teamKindOf(war, team.kind).price * missing);
}

export const budgetOf = (war: WarState, faction: FactionId): number =>
  war.factions.find((candidate) => candidate.id === faction)?.budget ?? 0;
