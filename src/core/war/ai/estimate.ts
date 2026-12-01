/**
 * Lo que la IA cree que hay en un territorio ajeno: solo lo que sabe (lo que ve, lo que ha pagado por
 * saber) y si no es demasiado viejo (`freshIntelTurns`). De un equipo visto de lejos (una patrulla)
 * sabe cuantas unidades lleva: cuenta cada una como una media de las de los equipos.
 */
import type { SeenTeam, TerritoryId, WarState } from '../model';
import { strengthOfUnits, teamsAt } from '../rules/world';
import type { WarAiContext } from './context';

/** Lo que vale de media una unidad de los equipos de la guerra (para las que no ha visto de cerca). */
function averageUnitStrength(war: WarState): number {
  const types = war.content.teamKinds.list.flatMap((kind) => kind.units);
  const total = types.reduce((sum, type) => sum + (war.content.unitCosts[type] ?? 0), 0);
  return total / Math.max(1, types.length);
}

const seenStrength = (war: WarState, team: SeenTeam): number =>
  team.units ? strengthOfUnits(war, team.units) : team.size * averageUnitStrength(war);

/** La fuerza que cree que hay en un territorio que no es suyo; null si no sabe nada reciente. */
export function knownStrengthAt(ai: WarAiContext, territory: TerritoryId): number | null {
  const intel = ai.view.known[territory];
  if (!intel || intel.turn < ai.war.turn - ai.weights.freshIntelTurns) return null;
  return intel.teams.reduce((sum, team) => sum + seenStrength(ai.war, team), 0);
}

/** Lo suyo que ya esta en un territorio o va hacia el: cuantos equipos y cuanta fuerza. */
export function committedTo(ai: WarAiContext, territory: TerritoryId): { teams: number; strength: number } {
  const ordered = ai.war.teams.filter((team) => team.faction === ai.faction && team.order === territory);
  const teams = [...teamsAt(ai.war, territory).filter((team) => team.faction === ai.faction), ...ordered];
  return {
    teams: teams.length,
    strength: strengthOfUnits(
      ai.war,
      teams.flatMap((team) => team.units),
    ),
  };
}
