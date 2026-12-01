/**
 * Cerrar una batalla con su resultado (`settleBattle`): lo que queda de cada equipo, quien se queda
 * el territorio y la veteranía de los que ganan. Los que pierden y siguen vivos vuelven por donde
 * vinieron o a un territorio suyo de al lado; si no tienen adonde, se pierden. Lo manda un bando de
 * la batalla: con el resultado de la partida jugada o, sin jugarla, con uno calculado.
 */
import type { WarEvent, WarState, WarTeam } from '../model';
import { battleAt, outcomeFits, teamsOfBattle } from '../rules/battle';
import { neighboursOf, ownerOf } from '../rules/world';
import { removeTeam, setOwner } from '../steps';
import type { WarActionDefinition } from './definition';
import { finishTurn } from './turn';

/** Adonde vuelve un equipo que pierde: por donde vino si sigue siendo suyo, si no a uno suyo de al lado. */
function retreatOf(war: WarState, team: WarTeam): string | null {
  const ownHere = (territory: string): boolean => territory !== team.at && ownerOf(war, territory) === team.faction;
  if (team.cameFrom !== null && ownHere(team.cameFrom)) return team.cameFrom;
  return neighboursOf(war, team.at).find(ownHere) ?? null;
}

function retreat(war: WarState, team: WarTeam): WarEvent[] {
  const to = team.faction === null ? null : retreatOf(war, team);
  if (to === null) return lose(war, team);
  const from = team.at;
  team.at = to;
  team.order = null;
  team.cameFrom = null;
  return [{ kind: 'retreated', team: team.id, from, to }];
}

export const settleBattle: WarActionDefinition<'settleBattle'> = {
  phase: 'battles',
  validate(war, faction, action) {
    const battle = battleAt(war, action.territory);
    if (!battle) return 'noBattle';
    const takesPart = battle.holder === faction || teamsOfBattle(war, battle).some((team) => team.faction === faction);
    if (!takesPart) return 'notInBattle';
    return outcomeFits(war, battle, action.outcome) ? null : 'badOutcome';
  },
  apply(war, _faction, { territory, outcome }) {
    const battle = battleAt(war, territory);
    if (!battle) return [];
    const events: WarEvent[] = [{ kind: 'battleSettled', territory, winner: outcome.winner }];
    for (const team of teamsOfBattle(war, battle)) {
      team.units = (outcome.survivors[team.id] ?? []).map((unit) => ({ ...unit }));
      if (team.units.length === 0) events.push(...lose(war, team));
      else if (team.faction === outcome.winner) team.wins += 1;
      else events.push(...retreat(war, team));
    }
    events.push(...setOwner(war, territory, outcome.winner));
    war.battles = war.battles.filter((other) => other !== battle);
    return war.battles.length > 0 ? events : [...events, ...finishTurn(war)];
  },
};

function lose(war: WarState, team: WarTeam): WarEvent[] {
  removeTeam(war, team);
  return [{ kind: 'teamLost', team: team.id }];
}
