/**
 * Lo que sabe un bando de la guerra (`WarView`), como `PlayerView` en la partida: la guerra sin los
 * equipos de los demas, sin su dinero, sin lo que ellos saben y sin los dados; y aparte, lo que sabe
 * de cada territorio (`known`, war/rules/intel.ts). De quien es cada territorio se ve siempre: se
 * pinta en la isla. Con ella decide la IA de la guerra, que nunca ve la guerra de verdad.
 */
import type { FactionId, Intel, TerritoryId, WarState } from './model';
import { knownTerritories } from './rules/intel';

export interface WarView {
  faction: FactionId;
  /** La guerra tal como la sabe este bando (con las preguntas de las reglas valen igual). */
  state: WarState;
  known: Record<TerritoryId, Intel>;
}

export function warView(war: WarState, faction: FactionId): WarView {
  const ownTeams = war.teams.filter((team) => team.faction === faction);
  const state: WarState = {
    ...war,
    owners: { ...war.owners },
    factions: war.factions.map((other) => ({ ...other, budget: other.id === faction ? other.budget : 0 })),
    teams: ownTeams.map((team) => ({ ...team, units: team.units.map((unit) => ({ ...unit })) })),
    battles: war.battles.filter((battle) => battle.teams.some((id) => ownTeams.some((team) => team.id === id))),
    intel: { [faction]: { ...(war.intel[faction] ?? {}) } },
    dice: 0,
  };
  return { faction, state, known: knownTerritories(war, faction) };
}
